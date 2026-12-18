-- The saunas share one attendant and one changing room, so only one of them can be used at a time: a private booking
-- or a published sauna session in either sauna keeps both saunas closed to private bookings for the same hours.
-- Until now the overlap rules were per sauna (bookings_no_sauna_overlap, enforce_session_clear, guard_sauna_session,
-- sauna_taken), so the panoramic and the wood-fired sauna could be booked for the same hour.
--
-- Closed hours (public.sauna_blocks) stay per sauna: staff closing one sauna for repairs does not close the other.
-- Sessions with several saunas stay as they are; two sessions are still only checked against private bookings.
--
-- Additive and non-retroactive: a trigger instead of widening the exclusion constraint, because the constraint would
-- be refused while two live bookings already overlap across saunas (22 and 23 Dec 2026). Those rows stay; only new
-- bookings and changes to a booking's slot or status are checked. The per-sauna constraint stays too.

-- ---------------------------------------------------------------------------
-- Private bookings: no live booking in any other sauna at the same hours
-- ---------------------------------------------------------------------------

create or replace function private.enforce_one_sauna_at_a_time()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.kind <> 'pirtis' or new.status = 'atsaukta' or new.start_hour is null or new.hours is null then
    return new;
  end if;
  -- A live booking whose time did not change (a note, a payment, a move to the other sauna) is not checked again.
  if tg_op = 'UPDATE' and old.status <> 'atsaukta'
     and (old.kind, old.date, old.start_hour, old.hours)
       is not distinct from (new.kind, new.date, new.start_hour, new.hours) then
    return new;
  end if;

  -- One lock per day for every sauna, so two bookings for different saunas are checked one after the other.
  perform pg_advisory_xact_lock(hashtext('sauna-any:' || new.date));

  if exists (
    select 1
    from public.bookings b
    where b.kind = 'pirtis' and b.status <> 'atsaukta' and b.id <> new.id
      and b.date = new.date
      and int4range(b.start_hour, b.start_hour + b.hours) && int4range(new.start_hour, new.start_hour + new.hours)
  ) then
    raise exception 'Another sauna is booked at this time on %', new.date
      using errcode = '23P01', hint = 'sauna_other';
  end if;
  return new;
end;
$$;

revoke execute on function private.enforce_one_sauna_at_a_time() from public, anon, authenticated;

drop trigger if exists bookings_one_sauna_at_a_time on public.bookings;
create trigger bookings_one_sauna_at_a_time
  before insert or update of kind, date, start_hour, hours, status on public.bookings
  for each row execute function private.enforce_one_sauna_at_a_time();

-- ---------------------------------------------------------------------------
-- Private booking over a public session: a session in either sauna blocks the other too
-- ---------------------------------------------------------------------------

create or replace function public.enforce_session_clear()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_start timestamp;
  v_end timestamp;
begin
  if new.kind <> 'pirtis' or new.status = 'atsaukta' or new.sauna_id is null then
    return new;
  end if;
  -- An unchanged slot of a live booking (a status change, a note) is not checked again.
  if tg_op = 'UPDATE' and old.status <> 'atsaukta'
     and (old.kind, old.sauna_id, old.date, old.start_hour, old.hours)
       is not distinct from (new.kind, new.sauna_id, new.date, new.start_hour, new.hours) then
    return new;
  end if;

  v_start := new.date + make_interval(hours => new.start_hour::int);
  v_end := new.date + make_interval(hours => (new.start_hour + new.hours)::int);

  -- A session in any sauna counts: the saunas are used one at a time.
  if exists (
    select 1
    from private.sauna_session_slots(new.date - 1, new.date + 1) as session
    where session.blocks && tsrange(v_start, v_end, '[)')
  ) then
    raise exception 'A public session runs at this time on %', new.date
      using errcode = '23P01', hint = 'session_overlap';
  end if;
  return new;
end;
$$;

revoke execute on function public.enforce_session_clear() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Publishing a session over a private booking: a booking in either sauna counts
-- ---------------------------------------------------------------------------

create or replace function private.guard_sauna_session(p_slot tsrange, p_saunas text[])
returns void
language plpgsql
set search_path = ''
as $$
declare
  -- The session plus the hour before it (ADR-0162).
  v_window tsrange := tsrange(lower(p_slot) - interval '60 minutes', upper(p_slot), '[)');
  v_first date := lower(v_window)::date;
  v_last date := (upper(p_slot) - interval '1 microsecond')::date;
  v_sauna text;
  v_day date;
begin
  -- Same lock keys as enforce_sauna_block_free, in one fixed order.
  for v_sauna in select distinct s from unnest(p_saunas) as s order by 1 loop
    for v_day in
      select day::date from generate_series(v_first::timestamp, v_last::timestamp, interval '1 day') as day
    loop
      perform pg_advisory_xact_lock(hashtext('sauna:' || v_sauna || ':' || v_day));
    end loop;
  end loop;
  -- And the all-saunas lock of enforce_one_sauna_at_a_time.
  for v_day in
    select day::date from generate_series(v_first::timestamp, v_last::timestamp, interval '1 day') as day
  loop
    perform pg_advisory_xact_lock(hashtext('sauna-any:' || v_day));
  end loop;

  if exists (
    select 1
    from public.bookings b
    where b.kind = 'pirtis' and b.status <> 'atsaukta'
      and b.date between v_first and v_last
      and v_window && tsrange(
        b.date + make_interval(hours => b.start_hour),
        b.date + make_interval(hours => b.start_hour + b.hours),
        '[)'
      )
  ) then
    raise exception 'Published sauna session overlaps an existing booking'
      using errcode = '23P01', hint = 'sauna_session';
  end if;
end;
$$;

revoke execute on function private.guard_sauna_session(tsrange, text[]) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Public start-time grid: hours taken by a booking or session in either sauna are taken in both
-- ---------------------------------------------------------------------------

create or replace function public.sauna_taken(p_from date, p_to date)
returns table (sauna_id text, day date, hour smallint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_to < p_from or p_to - p_from > 370 then
    raise exception 'Range must be 0-370 days' using errcode = '22023';
  end if;

  return query
    with shared as (
      select b.date as d, h::smallint as hr
      from public.bookings b
      join public.saunas sa on sa.id = b.sauna_id
      cross join lateral generate_series(
        greatest(0, b.start_hour - sa.turnaround_hours),
        least(23, b.start_hour + b.hours - 1 + sa.turnaround_hours)
      ) as h
      where b.kind = 'pirtis' and b.status <> 'atsaukta' and b.date between p_from and p_to
      union
      select occupied.hour_start::date, extract(hour from occupied.hour_start)::smallint
      from private.sauna_session_slots(p_from, p_to) as session
      cross join lateral generate_series(
        greatest(date_trunc('hour', lower(session.blocks)), p_from::timestamp),
        least(date_trunc('hour', upper(session.blocks) - interval '1 microsecond'), p_to + interval '23 hours'),
        interval '1 hour'
      ) as occupied(hour_start)
    )
    select sa.id, shared.d, shared.hr
    from public.saunas sa
    cross join shared
    union
    select s.sauna_id, s.date, s.hour
    from public.sauna_blocks s
    where s.date between p_from and p_to
    order by 1, 2, 3;
end;
$$;

comment on function public.sauna_taken is
  'Taken hours per sauna and day: closed hours of that sauna, plus every booking and published session of any sauna (the saunas are used one at a time; includes the turnaround and the hours around a session). No customer data.';
