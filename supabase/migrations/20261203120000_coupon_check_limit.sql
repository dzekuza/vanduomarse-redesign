-- Vanduo Marse: a per-visitor limit on gift coupon checks (ADR-0171).
-- `check_coupon` is open to anon and cannot be limited per visitor, so the server now calls
-- `check_coupon_limited` with a hashed IP (service role only, so a caller cannot choose the key).
-- Only misses count: 10 unknown or unusable codes in 10 minutes, then every check is refused
-- until the oldest miss ages out. This file only adds; `check_coupon` is closed to anon in the
-- next migration, once the code that calls the new function is deployed.

create table private.coupon_check_misses (
  id uuid primary key default gen_random_uuid(),
  ip_hash text not null check (char_length(ip_hash) between 16 and 128),
  created_at timestamptz not null default now()
);

alter table private.coupon_check_misses enable row level security;
revoke all on table private.coupon_check_misses from public, anon, authenticated;

create index coupon_check_misses_ip_idx on private.coupon_check_misses (ip_hash, created_at desc);

create function public.check_coupon_limited(p_code text, p_ip_hash text)
returns table (balance numeric, service public.coupon_service, expires_at date, product_name text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_window constant interval := interval '10 minutes';
  v_max constant integer := 10;
begin
  -- One check at a time per visitor, so a parallel burst cannot slip past the count.
  perform pg_advisory_xact_lock(hashtextextended('couponcheck:' || p_ip_hash, 0));

  if (select count(*) from private.coupon_check_misses m
       where m.ip_hash = p_ip_hash and m.created_at > now() - v_window) >= v_max then
    raise exception 'Too many coupon checks' using errcode = '54000', hint = 'too_many_checks';
  end if;

  return query select c.balance, c.service, c.expires_at, c.product_name from public.check_coupon(p_code) c;

  if not found then
    insert into private.coupon_check_misses (ip_hash) values (p_ip_hash);
    delete from private.coupon_check_misses m where m.created_at < now() - interval '1 day';
  end if;
end;
$$;

revoke execute on function public.check_coupon_limited(text, text) from public, anon, authenticated;
grant execute on function public.check_coupon_limited(text, text) to service_role;
