-- The Pirtininkas role (page permission `pirtis`) sees a calendar of sauna sessions and private sauna bookings so
-- they can check availability. Bookings stay unreadable for that role (they hold customer contact data), so the
-- calendar reads this function instead: only when, which sauna and how long, never who or how much (ADR-0186).
-- Sauna sessions (events of category pirtis) are already readable through "pirtis sauna events read".

create or replace function public.pirtis_calendar_bookings()
returns table (id uuid, sauna_id text, date date, start_hour smallint, hours smallint, status public.booking_status)
language sql
stable
security definer
set search_path = ''
as $$
  select b.id, b.sauna_id, b.date, b.start_hour, b.hours, b.status
  from public.bookings b
  where b.kind = 'pirtis'
    and b.status <> 'atsaukta'
    and b.date >= current_date - 7
    and (select private.has_permission('pirtis'))
  order by b.date, b.start_hour;
$$;

revoke execute on function public.pirtis_calendar_bookings() from public, anon;
grant execute on function public.pirtis_calendar_bookings() to authenticated;
