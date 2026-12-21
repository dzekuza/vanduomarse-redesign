-- ADR-0162: every published sauna session, with or without places, keeps its saunas free of private bookings for the
-- hour before it starts (preparation). The hour after stays as before: only sessions with places get it.
--
-- `blocks` is what private bookings must avoid (enforce_session_clear) and what sauna_taken shows as taken, so both
-- pick the lead up from here. guard_sauna_session refuses to publish a session that would start within the hour after
-- an existing booking ends.

create or replace function private.sauna_session_slots(p_from date, p_to date)
returns table (sauna_id text, slot tsrange, blocks tsrange)
language sql
stable
set search_path = ''
as $$
  select sid, x.slot,
         tsrange(
           lower(x.slot) - interval '60 minutes',
           case when e.capacity is null then upper(x.slot) else upper(x.slot) + interval '60 minutes' end,
           '[)'
         )
  from public.events e
  cross join lateral (select private.sauna_event_slot(e.date, e.start_time, e.duration_minutes, e.program_id) as slot) as x
  cross join lateral unnest(e.sauna_ids) as sid
  where e.published and e.category = 'pirtis'
    -- A smallint duration can run into the 23rd day after its start date; the lead of a session just after midnight
    -- reaches into the day before p_from... p_to + 1.
    and e.date between p_from - 23 and p_to + 1
    and tsrange(lower(x.slot) - interval '60 minutes', upper(x.slot) + interval '60 minutes', '[)')
      && tsrange(p_from::timestamp, (p_to + 1)::timestamp, '[)');
$$;

revoke execute on function private.sauna_session_slots(date, date) from public, anon, authenticated;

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

  if exists (
    select 1
    from public.bookings b
    where b.kind = 'pirtis' and b.status <> 'atsaukta' and b.sauna_id = any (p_saunas)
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
