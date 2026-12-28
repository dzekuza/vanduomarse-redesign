-- Vanduo Marse: gift coupons pay a reservation at checkout (ADR-0209).
--
-- Like points (ADR-0122), a coupon is a way of paying a payment, not a change to the requests: payments.amount is the cash
-- Stripe charges, payments.coupon_discount what the coupon paid, and the requests keep their gross totals.
--  - redeem_coupon_on_payment() spends the balance. A coupon that covers everything settles the payment there (amount 0).
--  - A payment that expires or fails gives the money back to the coupon; one paid late takes it again.
--  - Cancelling a paid request gives its share back to the coupon, whoever cancels it.
--  - begin_request_refund() refunds only a request's cash share.

alter table public.payments
  add column coupon_id uuid references public.coupons (id) on delete set null,
  add column coupon_discount numeric(10, 2) not null default 0 check (coupon_discount >= 0);

comment on column public.payments.coupon_discount is
  'Euros a gift coupon paid. payments.amount is the cash charge after it (0 when the coupon paid everything).';

alter table public.payments drop constraint payments_amount_check;
alter table public.payments add constraint payments_amount_check
  check (amount > 0 or (amount = 0 and coupon_discount > 0));

-- A redemption made by a payment; a negative amount is money returned to the coupon.
alter table public.coupon_redemptions
  add column payment_id uuid references public.payments (id),
  add column request_id uuid;
alter table public.coupon_redemptions drop constraint coupon_redemptions_amount_check;
alter table public.coupon_redemptions add constraint coupon_redemptions_amount_check
  check (amount > 0 or (amount < 0 and payment_id is not null));

create index coupon_redemptions_payment_idx on public.coupon_redemptions (payment_id) where payment_id is not null;

create or replace function public.apply_coupon_redemption()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  c public.coupons;
begin
  -- Staff write redemptions directly (/admin/kuponai); only the functions below may link a payment or return money.
  if current_user = 'authenticated' and (new.payment_id is not null or new.request_id is not null or new.amount <= 0) then
    raise exception 'Redemption fields cannot be set' using errcode = '42501';
  end if;

  select * into c from public.coupons where id = new.coupon_id for update;

  if new.amount < 0 then
    -- A return: an expired or cancelled coupon gets its balance back too, but is never reopened.
    update public.coupons
       set balance = least(balance - new.amount, face_value),
           status = case when status = 'panaudotas' then 'aktyvus'::public.coupon_status else status end
     where id = c.id;
    return new;
  end if;

  if c.status <> 'aktyvus' then
    raise exception 'Coupon is not active' using errcode = '23514', hint = 'coupon_inactive';
  end if;
  if c.expires_at is not null and c.expires_at < current_date then
    raise exception 'Coupon has expired' using errcode = '23514', hint = 'coupon_expired';
  end if;
  if new.amount > c.balance then
    raise exception 'Amount exceeds the coupon balance' using errcode = '23514', hint = 'coupon_balance';
  end if;

  update public.coupons
     set balance = balance - new.amount,
         status = case when balance - new.amount = 0 then 'panaudotas'::public.coupon_status else status end
   where id = c.id;
  return new;
end;
$$;

-- Spends a coupon on the account's new, still unpaid payment. It covers the requests of its service ('visi' covers all).
-- The cash left is either 0 (the payment is settled and confirmed here) or at least 0.50 EUR, Stripe's minimum.
create function public.redeem_coupon_on_payment(p_payment_id uuid, p_user uuid, p_code text)
returns table (coupon_discount numeric, amount numeric, paid boolean, phone text, refs text[])
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.payments;
  c public.coupons;
  v_eligible numeric;
  v_use numeric;
begin
  select * into p from public.payments x where x.id = p_payment_id for update;
  if not found or p.user_id is distinct from p_user or p.status <> 'laukia'
     or p.coupon_discount > 0 or p.points_spent > 0 or p.stripe_session_id is not null then
    raise exception 'Payment cannot take a coupon' using errcode = '23514', hint = 'coupon_payment';
  end if;

  select * into c from public.coupons x
   where x.code = upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'))
   for update;
  if not found or c.status <> 'aktyvus' or c.balance <= 0 or (c.expires_at is not null and c.expires_at < current_date) then
    raise exception 'Coupon is not valid' using errcode = '23514', hint = 'coupon_invalid';
  end if;

  select coalesce(sum(i.total), 0) into v_eligible from (
    select b.total, case when b.kind = 'pirtis' then 'pirtis' else 'miegas' end as service
      from public.bookings b where b.payment_id = p.id
    union all
    select q.total, 'keturraciai' from public.quad_rentals q where q.payment_id = p.id
    union all
    select t.total, 'pirtis' from public.event_tickets t where t.payment_id = p.id
  ) i
  where c.service::text = 'visi' or c.service::text = i.service;

  v_use := least(c.balance, v_eligible, p.amount);
  if p.amount - v_use > 0 and p.amount - v_use < 0.50 then
    v_use := p.amount - 0.50;
  end if;
  if v_use <= 0 then
    raise exception 'Coupon does not cover these requests' using errcode = '23514', hint = 'coupon_service';
  end if;

  insert into public.coupon_redemptions (coupon_id, amount, note, payment_id)
  values (c.id, v_use, 'Rezervacija internetu', p.id);

  if p.amount = v_use then
    update public.payments x
       set coupon_id = c.id, coupon_discount = v_use, amount = 0, status = 'apmoketa', paid_at = now()
     where x.id = p.id
     returning * into p;
    update public.bookings b set status = 'patvirtinta' where b.payment_id = p.id and b.status = 'laukia';
    update public.quad_rentals q set status = 'patvirtinta' where q.payment_id = p.id and q.status = 'laukia';
    update public.event_tickets t set status = 'patvirtinta' where t.payment_id = p.id and t.status = 'laukia';
  else
    update public.payments x
       set coupon_id = c.id, coupon_discount = v_use, amount = p.amount - v_use
     where x.id = p.id
     returning * into p;
  end if;

  return query select p.coupon_discount, p.amount, p.status = 'apmoketa', p.customer_phone, private.payment_refs(p.id);
end;
$$;
revoke execute on function public.redeem_coupon_on_payment(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.redeem_coupon_on_payment(uuid, uuid, text) to service_role;

create function private.payment_coupon_lifecycle()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.coupon_discount <= 0 or new.coupon_id is null then
    return new;
  end if;
  if old.status = 'laukia' and new.status in ('pasibaige', 'nepavyko') then
    insert into public.coupon_redemptions (coupon_id, amount, note, payment_id)
    values (new.coupon_id, -new.coupon_discount, 'Grąžinta: mokėjimas neįvyko', new.id);
  elsif old.status in ('pasibaige', 'nepavyko') and new.status = 'apmoketa' then
    begin
      insert into public.coupon_redemptions (coupon_id, amount, note, payment_id)
      values (new.coupon_id, new.coupon_discount, 'Vėlai apmokėta rezervacija', new.id);
    exception when others then
      new.needs_review := true;
    end;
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

-- A paid request that is cancelled gives its share back to the coupon; one brought back takes it again.
create function private.request_coupon_share()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.payments;
  v_share numeric;
  v_returned numeric;
  v_net numeric;
begin
  select * into p from public.payments x where x.id = new.payment_id for update;
  -- An unpaid payment returns everything by itself (payment_coupon_lifecycle).
  if not found or p.coupon_discount <= 0 or p.coupon_id is null or p.status not in ('apmoketa', 'grazinta') then
    return new;
  end if;

  select coalesce(sum(x.amount), 0) into v_net
    from public.coupon_redemptions x where x.payment_id = p.id and x.request_id = new.id;

  if new.status = 'atsaukta' and v_net >= 0 then
    select coalesce(-sum(x.amount), 0) into v_returned
      from public.coupon_redemptions x where x.payment_id = p.id and x.request_id is not null;
    v_share := least(
      round(new.total * p.coupon_discount / (p.amount + p.points_discount + p.coupon_discount), 2),
      p.coupon_discount - v_returned);
    if v_share > 0 then
      insert into public.coupon_redemptions (coupon_id, amount, note, payment_id, request_id)
      values (p.coupon_id, -v_share, 'Grąžinta: atšaukta ' || new.reference, p.id, new.id);
    end if;
  elsif old.status = 'atsaukta' and new.status <> 'atsaukta' and v_net < 0 then
    insert into public.coupon_redemptions (coupon_id, amount, note, payment_id, request_id)
    values (p.coupon_id, -v_net, 'Atkurta rezervacija ' || new.reference, p.id, new.id);
  end if;
  return new;
end;
$$;
revoke execute on function private.request_coupon_share() from public, anon, authenticated;

create trigger bookings_coupon_share after update of status on public.bookings
  for each row when (new.payment_id is not null and old.status is distinct from new.status)
  execute function private.request_coupon_share();
create trigger quad_rentals_coupon_share after update of status on public.quad_rentals
  for each row when (new.payment_id is not null and old.status is distinct from new.status)
  execute function private.request_coupon_share();
create trigger event_tickets_coupon_share after update of status on public.event_tickets
  for each row when (new.payment_id is not null and old.status is distinct from new.status)
  execute function private.request_coupon_share();

-- Same as 20261119170000, except the share: what a coupon paid is not refunded in cash either.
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
  v_share := case when p.points_discount + p.coupon_discount > 0
                  then round(v_total * p.amount / (p.amount + p.points_discount + p.coupon_discount), 2)
                  else v_total end;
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
