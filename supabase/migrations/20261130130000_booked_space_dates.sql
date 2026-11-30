-- The public celebration calendar (/sventes) and the event calculator must see which event spaces are already taken
-- (ADR-0161). Staff hires (space_bookings) and events held in a space (events.space_id) are staff-only under RLS, so this
-- anon-safe function returns only the day and the space id: no customer, price, time or note.
--
-- A space counts as taken on day D when a live hire or a space event overlaps D 08:00 to D+1 00:00, so a party that
-- runs past midnight (until 02:00) does not take the next day. A whole-park hire or event takes every space.

create function public.booked_space_dates(p_from date, p_to date)
returns table (booked_date date, space_id text)
language sql
stable
security definer
set search_path = ''
as $$
  with bounds as (
    select greatest(p_from, (now() at time zone 'Europe/Vilnius')::date) as first_day,
           least(p_to, (now() at time zone 'Europe/Vilnius')::date + 400) as last_day
  ),
  days as (
    select d::date as day
    from bounds, generate_series(bounds.first_day, bounds.last_day, interval '1 day') d
  ),
  taken as (
    select b.spaces, (b.date + b.start_time) as starts, (coalesce(b.end_date, b.date) + b.end_time) as ends
    from public.space_bookings b, bounds
    where b.status <> 'atsaukta'
      and coalesce(b.end_date, b.date) >= bounds.first_day
      and b.date <= bounds.last_day
    union all
    select array[e.space_id], (e.date + e.start_time), (e.date + e.start_time + make_interval(mins => e.duration_minutes))
    from public.events e, bounds
    where e.space_id is not null
      and e.duration_minutes is not null
      and e.date between bounds.first_day - 1 and bounds.last_day
  ),
  per_day as (
    select distinct d.day, unnest(t.spaces) as space_id
    from days d
    join taken t on t.starts < (d.day + 1)::timestamp and (d.day + time '08:00') < t.ends
  )
  select p.day, s.id
  from per_day p
  join public.spaces s
    on s.id = p.space_id
    or exists (select 1 from public.spaces w where w.id = p.space_id and w.whole_park)
  group by p.day, s.id
  order by p.day, s.id;
$$;

revoke execute on function public.booked_space_dates(date, date) from public;
grant execute on function public.booked_space_dates(date, date) to anon, authenticated;
