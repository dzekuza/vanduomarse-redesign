-- Vanduo Marse: remember that the customer cancelled a request themselves, so the admin keeps showing it (ADR-0178).
-- Set by `cancelMyRequest` (/paskyra). Past cancellations are filled in from the bell's rows (kept 60 days).

alter table public.bookings add column cancelled_by_customer boolean not null default false;
alter table public.quad_rentals add column cancelled_by_customer boolean not null default false;
alter table public.event_tickets add column cancelled_by_customer boolean not null default false;

update public.bookings t set cancelled_by_customer = true
  where t.status = 'atsaukta' and exists (select 1 from public.staff_notifications n where n.kind = 'atsaukta' and n.reference = t.reference);
update public.quad_rentals t set cancelled_by_customer = true
  where t.status = 'atsaukta' and exists (select 1 from public.staff_notifications n where n.kind = 'atsaukta' and n.reference = t.reference);
update public.event_tickets t set cancelled_by_customer = true
  where t.status = 'atsaukta' and exists (select 1 from public.staff_notifications n where n.kind = 'atsaukta' and n.reference = t.reference);
