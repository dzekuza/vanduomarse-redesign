-- Referral links (ADR-0213): a customer shares /kvietimas/<code>; when a new customer's first online payment through it is paid,
-- the sharer earns points. Additive: nothing changes for orders without a code.

alter table public.loyalty_settings
  add column referral_points_per_euro numeric(8, 2) not null default 5
    check (referral_points_per_euro >= 0 and referral_points_per_euro <= 1000);
grant update (referral_points_per_euro) on public.loyalty_settings to authenticated;

alter table public.points_ledger drop constraint points_ledger_kind_check;
alter table public.points_ledger add constraint points_ledger_kind_check
  check (kind in ('earn', 'admin', 'redeem', 'release', 'clawback', 'return', 'referral'));

-- One code per customer. Read and written only by the functions below.
create table public.referral_codes (
  rider_id uuid primary key references public.riders(id) on delete cascade,
  code text not null unique check (code ~ '^[0-9A-F]{10}$'),
  created_at timestamptz not null default now()
);
alter table public.referral_codes enable row level security;
revoke all on public.referral_codes from anon, authenticated;

-- One reward per invited customer, ever.
create table public.referral_rewards (
  referred_rider_id uuid primary key references public.riders(id) on delete cascade,
  referrer_rider_id uuid not null references public.riders(id) on delete cascade,
  source_kind text not null check (source_kind in ('payment', 'plan_order')),
  source_id uuid not null,
  points integer not null check (points > 0),
  created_at timestamptz not null default now(),
  unique (source_kind, source_id)
);
create index referral_rewards_referrer_idx on public.referral_rewards (referrer_rider_id);
alter table public.referral_rewards enable row level security;
revoke all on public.referral_rewards from anon, authenticated;

alter table public.payments add column referrer_rider_id uuid references public.riders(id) on delete set null;
alter table public.rider_plan_orders add column referrer_rider_id uuid references public.riders(id) on delete set null;

-- The signed-in customer's code, created on first request. A new account without a customer record gets one. Null when the
-- account is matched only through a second phone or a record awaiting review: those points would land on someone else's record.
create function public.my_referral_code()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  u auth.users;
  v_phone text;
  v_email text;
  v_digits text;
  v_rider uuid;
  v_code text;
begin
  select * into u from auth.users where id = (select auth.uid());
  if not found then
    raise exception 'Sign in first' using errcode = '42501', hint = 'forbidden';
  end if;
  v_digits := case when u.phone_confirmed_at is not null then regexp_replace(coalesce(u.phone, ''), '\D', '', 'g') else '' end;
  v_phone := case when length(v_digits) >= 9 then '+' || v_digits end;
  v_email := case when u.email_confirmed_at is not null then nullif(btrim(u.email), '') end;
  if v_phone is null and v_email is null then
    return null;
  end if;
  perform pg_advisory_xact_lock(hashtext('referral:' || u.id::text));

  select r.id into v_rider from public.riders r
   where not r.needs_review
     and (lower(r.email) = lower(v_email) or (v_phone is not null and private.normalize_phone(r.phone) = v_digits))
   order by r.created_at limit 1;
  if v_rider is null then
    if private.find_rider(v_phone, v_email) is not null then
      return null;
    end if;
    v_rider := private.find_or_create_rider(u.raw_user_meta_data ->> 'full_name', v_phone, v_email);
  end if;

  insert into public.referral_codes (rider_id, code)
  values (v_rider, upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)))
  on conflict (rider_id) do nothing;
  select c.code into v_code from public.referral_codes c where c.rider_id = v_rider;
  return v_code;
end;
$$;
revoke execute on function public.my_referral_code() from public, anon;
grant execute on function public.my_referral_code() to authenticated;

-- The server marks an unpaid order with who invited the buyer. An unknown code does nothing.
create function public.attach_referral(p_code text, p_payment_id uuid default null, p_order_id uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_referrer uuid;
begin
  select c.rider_id into v_referrer from public.referral_codes c where c.code = upper(p_code);
  if v_referrer is null then
    return;
  end if;
  update public.payments set referrer_rider_id = v_referrer where id = p_payment_id and status = 'laukia';
  update public.rider_plan_orders set referrer_rider_id = v_referrer where id = p_order_id and status = 'laukia_apmokejimo';
end;
$$;
revoke execute on function public.attach_referral(text, uuid, uuid) from public, anon, authenticated;
grant execute on function public.attach_referral(text, uuid, uuid) to service_role;

-- Pays the sharer, if this is the invited customer's first purchase and they are not the sharer under another record.
create function private.reward_referral(
  p_referrer uuid, p_buyer uuid, p_phone text, p_email text, p_cash numeric,
  p_source_kind text, p_source_id uuid, p_own_purchase uuid default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.loyalty_settings;
  ref public.riders;
  v_points integer;
begin
  select * into s from public.loyalty_settings where id;
  if not s.enabled or p_referrer is null or p_buyer is null or p_buyer = p_referrer then
    return;
  end if;
  v_points := floor(p_cash * s.referral_points_per_euro);
  if v_points <= 0 then
    return;
  end if;
  select * into ref from public.riders where id = p_referrer;
  if not found
     or (private.norm_phone(p_phone) <> '' and private.norm_phone(p_phone) in (private.norm_phone(ref.phone), private.norm_phone(ref.phone2)))
     or (nullif(btrim(coalesce(p_email, '')), '') is not null and lower(btrim(p_email)) = lower(btrim(coalesce(ref.email, '')))) then
    return;
  end if;
  -- A new customer only: no other paid order online and nothing bought at the till.
  if exists (
       select 1 from public.payments p
        where p.status in ('apmoketa', 'grazinta') and not (p_source_kind = 'payment' and p.id = p_source_id)
          and (exists (select 1 from public.bookings b where b.payment_id = p.id and b.rider_id = p_buyer)
            or exists (select 1 from public.quad_rentals q where q.payment_id = p.id and q.rider_id = p_buyer)
            or exists (select 1 from public.event_tickets t where t.payment_id = p.id and t.rider_id = p_buyer)))
     or exists (select 1 from public.rider_plan_orders o
                 where o.rider_id = p_buyer and o.paid_at is not null and not (p_source_kind = 'plan_order' and o.id = p_source_id))
     or exists (select 1 from public.purchases x where x.rider_id = p_buyer and x.id is distinct from p_own_purchase) then
    return;
  end if;

  insert into public.referral_rewards (referred_rider_id, referrer_rider_id, source_kind, source_id, points)
  values (p_buyer, p_referrer, p_source_kind, p_source_id, v_points)
  on conflict do nothing;
  if found then
    perform private.apply_points(p_referrer, v_points, 'referral', 'Draugo pirkinys', p_source_kind, p_source_id, null);
  end if;
end;
$$;
revoke execute on function private.reward_referral(uuid, uuid, text, text, numeric, text, uuid, uuid) from public, anon, authenticated;

create function private.reward_payment_referral()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_buyer uuid;
begin
  select x.rider_id into v_buyer from (
    select b.rider_id from public.bookings b where b.payment_id = new.id and b.rider_id is not null
    union all
    select q.rider_id from public.quad_rentals q where q.payment_id = new.id and q.rider_id is not null
    union all
    select t.rider_id from public.event_tickets t where t.payment_id = new.id and t.rider_id is not null
  ) x limit 1;
  perform private.reward_referral(new.referrer_rider_id, v_buyer, new.customer_phone, new.customer_email, new.amount, 'payment', new.id);
  return new;
end;
$$;
revoke execute on function private.reward_payment_referral() from public, anon, authenticated;

create trigger payments_reward_referral
  after update of status on public.payments
  for each row
  when (old.status is distinct from 'apmoketa' and new.status = 'apmoketa' and new.referrer_rider_id is not null
        and not new.needs_review and not new.staff_created)
  execute function private.reward_payment_referral();

create function private.reward_plan_order_referral()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.riders;
begin
  select * into r from public.riders where id = new.rider_id;
  perform private.reward_referral(new.referrer_rider_id, new.rider_id, r.phone, r.email, new.price, 'plan_order', new.id, new.purchase_id);
  return new;
end;
$$;
revoke execute on function private.reward_plan_order_referral() from public, anon, authenticated;

create trigger rider_plan_orders_reward_referral
  after update of status on public.rider_plan_orders
  for each row
  when (old.status is distinct from 'apmoketa' and new.status = 'apmoketa' and new.referrer_rider_id is not null)
  execute function private.reward_plan_order_referral();

-- A refunded order takes the sharer's points back in the same proportion, never more than they still hold.
create function private.claw_back_referral(p_source_kind text, p_source_id uuid, p_kept numeric)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  w public.referral_rewards;
  v_taken integer;
  v_balance integer;
  v_take integer;
begin
  select * into w from public.referral_rewards x where x.source_kind = p_source_kind and x.source_id = p_source_id;
  if not found then
    return;
  end if;
  perform pg_advisory_xact_lock(hashtext('points:' || w.referrer_rider_id::text));
  select coalesce(-sum(c.delta), 0) into v_taken from public.points_ledger c
   where c.kind = 'clawback' and c.source_kind = 'referral_refund' and c.parent_source_id = p_source_id;
  select points_balance into v_balance from public.riders where id = w.referrer_rider_id;
  v_take := least(w.points - floor(w.points * p_kept)::integer - v_taken, v_balance);
  if v_take > 0 then
    insert into public.points_ledger (rider_id, delta, kind, reason, source_kind, source_id, parent_source_id, balance_after)
    values (w.referrer_rider_id, -v_take, 'clawback', 'Draugo pinigų grąžinimas', 'referral_refund',
            md5(p_source_id::text || ':referral:' || v_taken::text)::uuid, p_source_id, v_balance - v_take)
    on conflict do nothing;
    if found then
      perform set_config('app.points_write', 'on', true);
      update public.riders set points_balance = v_balance - v_take where id = w.referrer_rider_id;
      perform set_config('app.points_write', 'off', true);
    end if;
  end if;
end;
$$;
revoke execute on function private.claw_back_referral(text, uuid, numeric) from public, anon, authenticated;

create function private.claw_back_payment_referral()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.claw_back_referral('payment', new.id,
    case when new.status = 'grazinta' or new.amount <= 0 then 0
         else greatest(new.amount - coalesce(new.refunded, 0), 0) / new.amount end);
  return new;
end;
$$;
revoke execute on function private.claw_back_payment_referral() from public, anon, authenticated;

create trigger payments_claw_back_referral
  after update of refunded, status on public.payments
  for each row
  when (new.refunded is distinct from old.refunded or (new.status = 'grazinta' and old.status is distinct from 'grazinta'))
  execute function private.claw_back_payment_referral();

create function private.claw_back_plan_order_referral()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.claw_back_referral('plan_order', new.id, 0);
  return new;
end;
$$;
revoke execute on function private.claw_back_plan_order_referral() from public, anon, authenticated;

create trigger rider_plan_orders_claw_back_referral
  after update of status on public.rider_plan_orders
  for each row
  when (old.status = 'apmoketa' and new.status = 'atsauktas')
  execute function private.claw_back_plan_order_referral();
