-- Vanduo Marse: `check_coupon` is server-only (ADR-0171). Visitors go through the app, which calls
-- `check_coupon_limited`. APPLY ONLY AFTER that code is deployed: the older code calls `check_coupon`
-- as anon and would stop validating coupons.

revoke execute on function public.check_coupon(text) from public, anon, authenticated;
grant execute on function public.check_coupon(text) to service_role;
