-- Vanduo Marse (ADR-0171, PR review): the purge of old misses filters on `created_at` alone, which
-- the (ip_hash, created_at) index cannot serve.
create index coupon_check_misses_created_idx on private.coupon_check_misses (created_at);
