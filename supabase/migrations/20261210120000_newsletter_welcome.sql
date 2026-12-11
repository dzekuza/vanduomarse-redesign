-- Vanduo Marse: thank-you e-mail and admin notification for new newsletter subscribers (ADR-0177).
--
-- `newsletter_welcomes` remembers who was already greeted, so each address gets one e-mail and one bell row
-- however often it is submitted or seen by the cron. It holds a SHA-256 of the address, not the address.
-- Server only (service role): RLS on, no policies.

create table public.newsletter_welcomes (
  email_hash text primary key check (email_hash ~ '^[0-9a-f]{64}$'),
  source text not null check (source in ('footer', 'popup')),
  created_at timestamptz not null default now()
);

create index newsletter_welcomes_created_idx on public.newsletter_welcomes (created_at);

alter table public.newsletter_welcomes enable row level security;
revoke all on public.newsletter_welcomes from anon, authenticated;

alter table public.staff_notifications drop constraint staff_notifications_kind_check;
alter table public.staff_notifications add constraint staff_notifications_kind_check
  check (kind in ('uzklausa', 'mokejimas', 'mokejimas_patikrinti', 'dvigubas', 'atsaukta', 'prenumerata'));
