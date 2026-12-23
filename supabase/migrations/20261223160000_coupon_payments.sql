-- Vanduo Marse: a gift coupon pays for an online booking (ADR-0206).
--
-- The checkout has one code field for discount codes and gift coupons. A discount code still lowers a request's price (ADR-0036);
-- a gift coupon is money, so it works like points (ADR-0122): the requests keep their totals and payments.amount (the cash
-- Stripe charges) goes down. Unlike the older p_coupon of the booking functions, which only lowers the price and leaves the
-- balance for staff to deduct, the balance is really taken here, so one coupon cannot pay twice.
--
--  - redeem_coupon_on_payment takes the balance while the payment is open (one coupon_redemptions row per payment).
--  - A payment that expires or fails gives it back; one paid after that takes it again, or is flagged for review.
--  - Refunds: the cash share goes back to the card and the matching share back to the coupon. A payment the coupon covered in
--    full has no Stripe charge: refund_request_to_coupon returns it all to the coupon.
--
-- Safe to run before the new code is deployed: it only adds, and the replaced functions act the same without a coupon.

alter table public.payments
  add column coupon_id uuid references public.coupons (id) on delete restrict,
  add column coupon_discount numeric(10, 2) not null default 0 check (coupon_discount >= 0);

comment on column public.payments.coupon_discount is
  'Euros a gift coupon paid. payments.amount is the cash charge after it (0 when the coupon covered everything); the requests keep their gross totals.';

create index payments_coupon_idx on public.payments (coupon_id) where coupon_id is not null;

-- Nothing to charge is allowed only when a coupon paid for it.
alter table public.payments drop constraint payments_amount_check;
alter table public.payments add constraint payments_amount_check check (amount > 0 or (amount = 0 and coupon_discount > 0));

alter table public.coupon_redemptions
  add column payment_id uuid references public.payments (id) on delete set null,
  add column returned numeric(10, 2) not null default 0,
  add constraint coupon_redemptions_returned_range check (returned >= 0 and returned <= amount);

comment on column public.coupon_redemptions.returned is
  'Euros of this redemption given back to the coupon (the payment failed or was refunded). What was really spent is amount - returned.';

create unique index coupon_redemptions_payment_uidx on public.coupon_redemptions (payment_id) where payment_id is not null;

-- ---------------------------------------------------------------------------
-- Redeem
-- ---------------------------------------------------------------------------

-- The part of a payment a coupon of this service may pay for. Quads and other events need a coupon for any service.
create function private.coupon_covered_total(p_payment uuid, p_service public.coupon_service)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(x.total), 0)
  from (
    select b.total, case b.kind when 'pirtis' then 'pirtis' else 'miegas' end as service
      from public.bookings b where b.payment_id = p_payment
    union all
    select q.total, 'kita' from public.quad_rentals q where q.payment_id = p_payment
    union all
    select t.total, case when e.program_id is not null then 'pirtis' else 'kita' end
      from public.event_tickets t join public.events e on e.id = t.event_id where t.payment_id = p_payment
  ) x
  where p_service::text = 'visi' or x.service = p_service::text;
$$;
revoke execute on function private.coupon_covered_total(uuid, public.coupon_service) from public, anon, authenticated;

-- Pays an open payment of this account with a gift coupon: as much as the balance and the covered requests allow. Safe to repeat
-- (a payment takes one coupon). When the rest would fall under Stripe's 0.50 EUR minimum, the coupon pays a little less so that
-- the rest is exactly 0.50. Runs before points. Raises (nothing is taken) when the coupon cannot be used.
create function public.redeem_coupon_on_payment(p_payment_id uuid, p_user uuid, p_code text)
returns table (coupon_discount numeric, amount numeric)
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.payments;
  c public.coupons;
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  v_covered numeric;
  v_off numeric;
begin
  select * into p from public.payments x where x.id = p_payment_id for update;
  if not found or p_user is null or p.user_id is distinct from p_user or p.status <> 'laukia' then
    raise exception 'Payment is not open' using errcode = '23514', hint = 'payment_exists';
  end if;
  select * into c from public.coupons x where x.code = v_code for update;
  if p.coupon_id is not null and p.coupon_id = c.id then
    return query select p.coupon_discount, p.amount;
    return;
  end if;
  if p.coupon_id is not null or p.points_spent > 0 or p.stripe_session_id is not null then
    raise exception 'Payment is already priced' using errcode = '23514', hint = 'payment_exists';
  end if;
  if c.id is null or c.status <> 'aktyvus' or c.balance <= 0 or (c.expires_at is not null and c.expires_at < current_date) then
    raise exception 'Coupon is not usable' using errcode = '23514', hint = 'coupon_invalid';
  end if;

  v_covered := private.coupon_covered_total(p.id, c.service);
  if v_covered <= 0 then
    raise exception 'Coupon is for another service' using errcode = '23514', hint = 'coupon_service';
  end if;
  v_off := least(c.balance, v_covered, p.amount);
  if p.amount - v_off > 0 and p.amount - v_off < 0.50 then
    v_off := p.amount - 0.50;
  end if;
  if v_off <= 0 then
    raise exception 'Nothing to pay with the coupon' using errcode = '23514', hint = 'coupon_invalid';
  end if;

  -- The insert trigger checks the coupon again and takes the balance.
  insert into public.coupon_redemptions (coupon_id, amount, note, payment_id)
  values (c.id, v_off, left('Internetu: ' || array_to_string(private.payment_refs(p.id), ', '), 200), p.id);
  update public.payments x
     set coupon_id = c.id, coupon_discount = v_off, amount = x.amount - v_off
   where x.id = p.id
   returning * into p;
  return query select p.coupon_discount, p.amount;
end;
$$;
revoke execute on function public.redeem_coupon_on_payment(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.redeem_coupon_on_payment(uuid, uuid, text) to service_role;

-- ---------------------------------------------------------------------------
-- Give back, take again, return on refund
-- ---------------------------------------------------------------------------

-- Brings what a payment gave back to its coupon up to p_target euros (cumulative, so a repeat changes nothing). False when the
-- coupon was cancelled meanwhile: the balance is back, but nobody can spend it, so staff must look.
create function private.return_payment_coupon(p_payment uuid, p_target numeric)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.coupons;
  r public.coupon_redemptions;
  v_give numeric;
begin
  -- Coupon first, then its redemption: the same order as a redemption.
  select x.* into c from public.coupons x
   where x.id = (select y.coupon_id from public.coupon_redemptions y where y.payment_id = p_payment) for update;
  if not found then
    return true;
  end if;
  select * into r from public.coupon_redemptions x where x.payment_id = p_payment for update;
  v_give := least(p_target, r.amount) - r.returned;
  if v_give <= 0 then
    return true;
  end if;
  update public.coupon_redemptions set returned = returned + v_give where id = r.id;
  update public.coupons
     set balance = balance + v_give,
         status = case when status = 'panaudotas' then 'aktyvus'::public.coupon_status else status end
   where id = c.id;
  return c.status <> 'atsauktas';
end;
$$;
revoke execute on function private.return_payment_coupon(uuid, numeric) from public, anon, authenticated;

create function private.payment_coupon_lifecycle()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.coupons;
begin
  if new.coupon_id is null or new.coupon_discount <= 0 then
    return new;
  end if;
  if old.status = 'laukia' and new.status in ('pasibaige', 'nepavyko') then
    if not private.return_payment_coupon(new.id, new.coupon_discount) then
      new.needs_review := true;
    end if;
  elsif old.status in ('pasibaige', 'nepavyko') and new.status = 'apmoketa' then
    -- Paid after the coupon was given back: take it again if it is still there.
    select * into c from public.coupons x where x.id = new.coupon_id for update;
    if c.status = 'aktyvus' and c.balance >= new.coupon_discount then
      update public.coupon_redemptions set returned = 0 where payment_id = new.id;
      update public.coupons
         set balance = balance - new.coupon_discount,
             status = case when balance - new.coupon_discount = 0 then 'panaudotas'::public.coupon_status else status end
       where id = c.id;
    else
      new.needs_review := true;
    end if;
  end if;
  return new;
end;
$$;
revoke execute on function private.payment_coupon_lifecycle() from public, anon, authenticated;

create trigger payments_coupon_lifecycle
  before update of status on public.payments
  for each row
  when (old.status is distinct from new.status)
  execute function private.payment_coupon_lifecycle();

-- Cash refunded: the matching share of the coupon comes back, like spent points.
create function private.return_coupon_on_refund()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.coupon_id is null or new.coupon_discount <= 0 or new.amount <= 0 then
    return new;
  end if;
  if not private.return_payment_coupon(
    new.id,
    case when new.status = 'grazinta' then new.coupon_discount else round(new.coupon_discount * least(new.refunded / new.amount, 1), 2) end
  ) then
    update public.payments set needs_review = true where id = new.id;
  end if;
  return new;
end;
$$;
revoke execute on function private.return_coupon_on_refund() from public, anon, authenticated;

create trigger payments_return_coupon
  after update of refunded, status on public.payments
  for each row
  when (new.refunded is distinct from old.refunded or (new.status = 'grazinta' and old.status is distinct from 'grazinta'))
  execute function private.return_coupon_on_refund();

-- ---------------------------------------------------------------------------
-- Refunding a request
-- ---------------------------------------------------------------------------

-- A request whose payment the coupon covered in full: its price goes back to the coupon, no Stripe refund. Null when the payment
-- had a cash charge (begin_request_refund handles that one and the trigger above returns the coupon share).
create function public.refund_request_to_coupon(p_kind text, p_id uuid, p_staff uuid)
returns numeric
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pid uuid;
  v_total numeric;
  v_ref text;
  v_taken numeric;
  v_due numeric;
  v_ok boolean;
  p public.payments;
begin
  if p_kind = 'booking' then
    select b.payment_id, b.total, b.reference into v_pid, v_total, v_ref from public.bookings b where b.id = p_id;
  elsif p_kind = 'rental' then
    select q.payment_id, q.total, q.reference into v_pid, v_total, v_ref from public.quad_rentals q where q.id = p_id;
  elsif p_kind = 'ticket' then
    select t.payment_id, t.total, t.reference into v_pid, v_total, v_ref from public.event_tickets t where t.id = p_id;
  end if;
  if v_pid is null then
    return null;
  end if;
  select * into p from public.payments x where x.id = v_pid for update;
  if p.coupon_id is null or p.amount > 0 then
    return null;
  end if;
  if exists (select 1 from public.request_refunds x where x.kind = p_kind and x.request_id = p_id) then
    raise exception 'Request already refunded' using errcode = '23514', hint = 'already_refunded';
  end if;
  if p.status <> 'apmoketa' then
    raise exception 'Payment is not paid' using errcode = '23514', hint = 'not_paid';
  end if;

  select coalesce(sum(x.amount), 0) into v_taken from public.request_refunds x where x.payment_id = v_pid;
  v_due := least(v_total, p.coupon_discount - v_taken);
  if v_due <= 0 then
    raise exception 'Nothing left to refund' using errcode = '23514', hint = 'nothing_to_refund';
  end if;
  insert into public.request_refunds (payment_id, kind, request_id, reference, amount, status, refunded_by)
  values (v_pid, p_kind, p_id, v_ref, v_due, 'done', p_staff);
  v_ok := private.return_payment_coupon(v_pid, v_taken + v_due);
  update public.payments x
     set status = case when v_taken + v_due >= x.coupon_discount then 'grazinta' else x.status end,
         needs_review = x.needs_review or not v_ok
   where x.id = v_pid;
  return v_due;
end;
$$;
revoke execute on function public.refund_request_to_coupon(text, uuid, uuid) from public, anon, authenticated;
grant execute on function public.refund_request_to_coupon(text, uuid, uuid) to service_role;

-- Same as the version from 20261119170000, except that the cash share also leaves out what a coupon paid.
create or replace function public.begin_request_refund(p_kind text, p_id uuid, p_staff uuid)
returns table (refund_id uuid, reference text, payment_intent text, amount numeric, resumed boolean, created_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pid uuid;
  v_total numeric;
  v_ref text;
  p public.payments;
  r public.request_refunds;
  v_taken numeric;
  v_other numeric;
  v_share numeric;
  v_cap numeric;
begin
  if p_kind = 'booking' then
    select b.payment_id, b.total, b.reference into v_pid, v_total, v_ref from public.bookings b where b.id = p_id;
  elsif p_kind = 'rental' then
    select q.payment_id, q.total, q.reference into v_pid, v_total, v_ref from public.quad_rentals q where q.id = p_id;
  elsif p_kind = 'ticket' then
    select t.payment_id, t.total, t.reference into v_pid, v_total, v_ref from public.event_tickets t where t.id = p_id;
  else
    raise exception 'Unknown request kind' using errcode = '23514', hint = 'not_paid_online';
  end if;
  if not found or v_pid is null then
    raise exception 'Request was not paid online' using errcode = '23514', hint = 'not_paid_online';
  end if;

  select * into p from public.payments x where x.id = v_pid for update;

  select * into r from public.request_refunds x where x.kind = p_kind and x.request_id = p_id;
  if found then
    if r.status = 'done' then
      raise exception 'Request already refunded' using errcode = '23514', hint = 'already_refunded';
    end if;
    return query select r.id, r.reference, p.stripe_payment_intent_id, r.amount, true, r.created_at;
    return;
  end if;

  if p.status <> 'apmoketa' or p.stripe_payment_intent_id is null then
    raise exception 'Payment is not paid' using errcode = '23514', hint = 'not_paid';
  end if;

  select coalesce(sum(x.amount), 0) into v_taken from public.request_refunds x where x.payment_id = v_pid;
  v_other := p.points_discount + p.coupon_discount;
  v_share := case when v_other > 0 then round(v_total * p.amount / (p.amount + v_other), 2) else v_total end;
  v_cap := least(v_share, p.amount - greatest(p.refunded, v_taken));
  if v_cap <= 0 then
    raise exception 'Nothing left to refund' using errcode = '23514', hint = 'nothing_to_refund';
  end if;

  insert into public.request_refunds (payment_id, kind, request_id, reference, amount, refunded_by)
  values (v_pid, p_kind, p_id, v_ref, v_cap, p_staff)
  returning * into r;

  return query select r.id, r.reference, p.stripe_payment_intent_id, r.amount, false, r.created_at;
end;
$$;
revoke execute on function public.begin_request_refund(text, uuid, uuid) from public, anon, authenticated;
grant execute on function public.begin_request_refund(text, uuid, uuid) to service_role;

-- Same as the version from 20261112202138, except that what came back to the coupon does not count as spent.
create or replace function public.begin_coupon_refund(p_coupon uuid, p_staff uuid)
returns table (refund_id uuid, payment_intent text, amount numeric, reference text, resumed boolean, created_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.coupons;
  r public.coupon_refunds;
  v_spent numeric;
  v_amount numeric;
begin
  select * into c from public.coupons where id = p_coupon for update;
  if not found then
    raise exception 'Unknown coupon' using errcode = 'P0002', hint = 'unknown';
  end if;
  if c.status <> 'atsauktas' then
    raise exception 'Coupon is not cancelled' using errcode = '23514', hint = 'not_cancelled';
  end if;
  if c.stripe_payment_intent_id is null or c.paid_amount is null then
    raise exception 'Not paid online' using errcode = '23514', hint = 'not_paid_online';
  end if;

  select * into r from public.coupon_refunds x where x.coupon_id = c.id;
  if found then
    if r.status = 'done' then
      raise exception 'Already refunded' using errcode = '23514', hint = 'already_refunded';
    end if;
    return query select r.id, c.stripe_payment_intent_id, r.amount, c.reference, true, r.created_at;
    return;
  end if;

  select coalesce(sum(x.amount - x.returned), 0) into v_spent from public.coupon_redemptions x where x.coupon_id = c.id;
  v_amount := round(c.paid_amount * greatest(c.face_value - v_spent, 0) / c.face_value, 2);
  if v_amount < 0.01 then
    raise exception 'Nothing to refund' using errcode = '23514', hint = 'nothing_to_refund';
  end if;

  insert into public.coupon_refunds (coupon_id, amount, refunded_by) values (c.id, v_amount, p_staff) returning * into r;
  return query select r.id, c.stripe_payment_intent_id, r.amount, c.reference, false, r.created_at;
end;
$$;
revoke execute on function public.begin_coupon_refund(uuid, uuid) from public, anon, authenticated;
grant execute on function public.begin_coupon_refund(uuid, uuid) to service_role;

-- ---------------------------------------------------------------------------
-- Staff still redeem by hand, but only the functions above may tie a redemption to a payment
-- ---------------------------------------------------------------------------

create function private.coupon_redemptions_guard_payment()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.role()) = 'authenticated' and (new.payment_id is not null or new.returned <> 0) then
    raise exception 'Payment redemptions are made by the checkout' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke execute on function private.coupon_redemptions_guard_payment() from public, anon, authenticated;

create trigger coupon_redemptions_guard_payment before insert on public.coupon_redemptions
  for each row execute function private.coupon_redemptions_guard_payment();
