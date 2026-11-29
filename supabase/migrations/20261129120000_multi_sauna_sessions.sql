-- Vanduo Marse: a sauna session in several saunas, and one staff reservation of several saunas (ADR-0144).
--
-- Until now a session's sauna was only its place text ("Malkinė pirtis" or "Malkinė pirtis · attendant") and the
-- database assumed every session ran in the main sauna ('pirtis-marse'). Now:
--
-- * `events.sauna_ids text[]` lists the saunas a session (category 'pirtis') uses. A trigger keeps it valid: duplicates
--   and blanks are dropped, every id must be a sauna, other categories are always empty. A session written without ids
--   (an older app, `materialize_sauna_events()` templates) gets them from its place name, else the main sauna, the old
--   rule. `place` stays the readable label ("Malkinė pirtis + Suomiška sauna"); the app builds it.
-- * Existing sessions are backfilled from their place name the same way.
-- * Every rule that kept a session and private bookings apart now applies to EACH of the session's saunas:
--   `enforce_sauna_block_free` (no private booking during a published session), `enforce_session_clear` (no private
--   booking during a session with places, or the hour after it; live since 2026-11-13 as migration
--   `session_blocks_private_sauna`, whose file never reached main: the function and trigger are recreated here),
--   `sauna_taken` (the public start-time grid, now including that hour after), and the guard that refuses to publish a
--   session over an existing private booking.
-- * `create_staff_sauna_bookings` inserts several private sauna bookings (one row per sauna) and their extras in one
--   transaction, so a conflict in any sauna leaves none of them behind. It runs as the caller: staff need the
--   `rezervacijos` permission through the existing RLS policies.
--
-- Additive: one new column with a default, new functions, replaced function bodies with the same signatures, and the
-- events trigger re-created with one more column. `private.published_sauna_slots` and `private.guard_sauna_event_slot`
-- are no longer called and are left in place (deprecated) in case anything outside this repo still calls them.

-- ---------------------------------------------------------------------------
-- events.sauna_ids
-- ---------------------------------------------------------------------------

alter table public.events add column sauna_ids text[] not null default '{}';

comment on column public.events.sauna_ids is
  'Saunas (public.saunas.id) a sauna session (category pirtis) uses; empty for other categories. Kept valid by trigger events_sauna_ids. place is the readable label.';

create index events_sauna_ids_idx on public.events using gin (sauna_ids) where category = 'pirtis';

-- Saunas whose name is in a place label: "A", "A · attendant" or "A + B · attendant" (case and spaces ignored).
create function private.saunas_named(p_place text)
returns text[]
language sql
stable
set search_path = ''
as $$
  select coalesce(array_agg(s.id order by s.sort_order, s.created_at), '{}')
  from public.saunas s
  where lower(btrim(s.name)) in (
    select lower(btrim(part))
    from unnest(string_to_array(split_part(coalesce(p_place, ''), ' · ', 1), ' + ')) as part
  );
$$;

revoke execute on function private.saunas_named(text) from public, anon, authenticated;

create function private.normalize_event_sauna_ids()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_missing text;
begin
  if new.category <> 'pirtis' then
    new.sauna_ids := '{}';
    return new;
  end if;

  -- Without blanks and duplicates, in the order given.
  new.sauna_ids := coalesce((
    select array_agg(d.id order by d.pos)
    from (
      select u.id, min(u.pos) as pos
      from unnest(new.sauna_ids) with ordinality as u(id, pos)
      where btrim(coalesce(u.id, '')) <> ''
      group by u.id
    ) as d
  ), '{}');

  -- Written without saunas (an older app, a template): from the place name, else the main sauna (the old rule).
  if cardinality(new.sauna_ids) = 0 then
    new.sauna_ids := private.saunas_named(new.place);
  end if;
  if cardinality(new.sauna_ids) = 0 and exists (select 1 from public.saunas where id = 'pirtis-marse') then
    new.sauna_ids := array['pirtis-marse'];
  end if;

  if cardinality(new.sauna_ids) > 20 then
    raise exception 'Too many saunas' using errcode = '23514', hint = 'sauna_missing';
  end if;
  select u.id into v_missing
  from unnest(new.sauna_ids) as u(id)
  where not exists (select 1 from public.saunas s where s.id = u.id)
  limit 1;
  if found then
    raise exception 'Unknown sauna %', v_missing using errcode = '23503', hint = 'sauna_missing';
  end if;
  return new;
end;
$$;

revoke execute on function private.normalize_event_sauna_ids() from public, anon, authenticated;

create trigger events_sauna_ids
  before insert or update of category, place, sauna_ids on public.events
  for each row execute function private.normalize_event_sauna_ids();

-- Backfill (before the publish guard below learns about sauna_ids, so old overlaps are not re-checked).
update public.events set sauna_ids = private.saunas_named(place) where category = 'pirtis';

-- A sauna renamed (id) or removed: its sessions follow. A session left with no sauna falls back as above.
create function private.follow_sauna_id_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    update public.events set sauna_ids = array_remove(sauna_ids, old.id) where old.id = any (sauna_ids);
    return old;
  end if;
  if new.id <> old.id then
    update public.events set sauna_ids = array_replace(sauna_ids, old.id, new.id) where old.id = any (sauna_ids);
  end if;
  return new;
end;
$$;

revoke execute on function private.follow_sauna_id_change() from public, anon, authenticated;

create trigger saunas_follow_events
  after update of id or delete on public.saunas
  for each row execute function private.follow_sauna_id_change();

-- ---------------------------------------------------------------------------
-- Session time per sauna
-- ---------------------------------------------------------------------------

-- Published sessions touching [p_from, p_to], one row per sauna they use. `slot` is the session itself; `blocks` adds
-- the hour after a session with places (cleaning; live migration session_blocks_private_sauna), the window a private booking of that sauna must avoid.
create function private.sauna_session_slots(p_from date, p_to date)
returns table (sauna_id text, slot tsrange, blocks tsrange)
language sql
stable
set search_path = ''
as $$
  select sid, x.slot,
         case when e.capacity is null then x.slot
              else tsrange(lower(x.slot), upper(x.slot) + interval '60 minutes', '[)') end
  from public.events e
  cross join lateral (select private.sauna_event_slot(e.date, e.start_time, e.duration_minutes, e.program_id) as slot) as x
  cross join lateral unnest(e.sauna_ids) as sid
  where e.published and e.category = 'pirtis'
    -- A smallint duration can run into the 23rd day after its start date.
    and e.date between p_from - 23 and p_to
    and tsrange(lower(x.slot), upper(x.slot) + interval '60 minutes', '[)')
      && tsrange(p_from::timestamp, (p_to + 1)::timestamp, '[)');
$$;

revoke execute on function private.sauna_session_slots(date, date) from public, anon, authenticated;

comment on function private.published_sauna_slots(date, date) is
  'Deprecated (20261129120000): assumed every session ran in pirtis-marse. Use private.sauna_session_slots().';
comment on function private.guard_sauna_event_slot(tsrange) is
  'Deprecated (20261129120000): checked pirtis-marse only. Use private.guard_sauna_session().';

-- ---------------------------------------------------------------------------
-- Private bookings: closed hours, published sessions (from 20261104190000, per sauna now)
-- ---------------------------------------------------------------------------

create or replace function public.enforce_sauna_block_free()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hour smallint;
begin
  if new.kind <> 'pirtis' or new.status = 'atsaukta' then
    return new;
  end if;

  perform pg_advisory_xact_lock(hashtext('sauna:' || new.sauna_id || ':' || new.date));

  select b.hour into v_hour
  from public.sauna_blocks b
  where b.sauna_id = new.sauna_id
    and b.date = new.date
    and b.hour >= new.start_hour
    and b.hour < new.start_hour + new.hours
  order by b.hour
  limit 1;

  if found then
    raise exception 'Sauna hour %:00 on % is closed', v_hour, new.date
      using errcode = '23P01', hint = 'sauna_blocked';
  end if;

  -- A status change on an existing live slot does not reserve new time.
  if tg_op = 'UPDATE' and old.kind = 'pirtis' and old.status <> 'atsaukta'
    and (old.sauna_id, old.date, old.start_hour, old.hours)
      = (new.sauna_id, new.date, new.start_hour, new.hours) then
    return new;
  end if;

  if exists (
    select 1
    from private.sauna_session_slots(new.date, new.date) as session
    where session.sauna_id = new.sauna_id
      and session.slot && tsrange(
        new.date + make_interval(hours => new.start_hour),
        new.date + make_interval(hours => new.start_hour + new.hours),
        '[)'
      )
  ) then
    raise exception 'Published sauna session overlaps the booking'
      using errcode = '23P01', hint = 'sauna_session';
  end if;
  return new;
end;
$$;

-- Live-only until now (migration session_blocks_private_sauna, 2026-11-13): a session with places blocks private
-- bookings while it runs and for an hour after. It now applies to each of the session's saunas, not only the main one.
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

  if exists (
    select 1
    from private.sauna_session_slots(new.date - 1, new.date + 1) as session
    where session.sauna_id = new.sauna_id
      and session.blocks && tsrange(v_start, v_end, '[)')
  ) then
    raise exception 'A public session runs at this time on %', new.date
      using errcode = '23P01', hint = 'session_overlap';
  end if;
  return new;
end;
$$;

revoke execute on function public.enforce_session_clear() from public, anon, authenticated;

drop trigger if exists bookings_session_clear on public.bookings;
create trigger bookings_session_clear
  before insert or update of kind, sauna_id, date, start_hour, hours, status on public.bookings
  for each row execute function public.enforce_session_clear();

-- ---------------------------------------------------------------------------
-- Public availability (from 20261111182918; sessions per sauna, with the hour after)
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
    select b.sauna_id, b.date, h::smallint
    from public.bookings b
    join public.saunas sa on sa.id = b.sauna_id
    cross join lateral generate_series(
      greatest(0, b.start_hour - sa.turnaround_hours),
      least(23, b.start_hour + b.hours - 1 + sa.turnaround_hours)
    ) as h
    where b.kind = 'pirtis' and b.status <> 'atsaukta' and b.date between p_from and p_to
    union
    select s.sauna_id, s.date, s.hour
    from public.sauna_blocks s
    where s.date between p_from and p_to
    union
    select session.sauna_id, occupied.hour_start::date, extract(hour from occupied.hour_start)::smallint
    from private.sauna_session_slots(p_from, p_to) as session
    cross join lateral generate_series(
      greatest(date_trunc('hour', lower(session.blocks)), p_from::timestamp),
      least(date_trunc('hour', upper(session.blocks) - interval '1 microsecond'), p_to + interval '23 hours'),
      interval '1 hour'
    ) as occupied(hour_start)
    order by 1, 2, 3;
end;
$$;

comment on function public.sauna_taken is
  'Booked or closed hours per sauna and day, including the saunas of published sauna sessions (and the hour after a session with places). No customer data.';

-- ---------------------------------------------------------------------------
-- Publishing a session over an existing private booking (from 20261104190000, per sauna now)
-- ---------------------------------------------------------------------------

create function private.guard_sauna_session(p_slot tsrange, p_saunas text[])
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_first date := lower(p_slot)::date;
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
      and p_slot && tsrange(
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

create or replace function private.enforce_published_sauna_event_slot()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_slot tsrange;
begin
  -- Serialize publication with changes to a program that supplies its duration.
  if new.duration_minutes is null and new.program_id is not null then
    perform 1 from public.sauna_programs p where p.id = new.program_id for share;
  end if;

  v_slot := private.sauna_event_slot(new.date, new.start_time, new.duration_minutes, new.program_id);
  -- Same or less time in the same or fewer saunas reserves nothing new.
  if tg_op = 'UPDATE' and old.published and old.category = 'pirtis'
    and v_slot <@ private.sauna_event_slot(old.date, old.start_time, old.duration_minutes, old.program_id)
    and new.sauna_ids <@ old.sauna_ids then
    return new;
  end if;

  perform private.guard_sauna_session(v_slot, new.sauna_ids);
  return new;
end;
$$;

-- Re-created to also fire when a published session's saunas change.
drop trigger events_published_sauna_slot on public.events;
create trigger events_published_sauna_slot
  after insert or update of published, category, date, start_time, duration_minutes, program_id, sauna_ids on public.events
  for each row when (new.published and new.category = 'pirtis')
  execute function private.enforce_published_sauna_event_slot();

create or replace function private.enforce_published_sauna_program_duration()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old_duration integer := case when old.kind = 'session' then old.duration_minutes else 60 end;
  v_new_duration integer := case when new.kind = 'session' then new.duration_minutes else 60 end;
  v_session record;
begin
  if v_new_duration <= v_old_duration then
    return new;
  end if;

  for v_session in
    select private.sauna_event_slot(e.date, e.start_time, e.duration_minutes, e.program_id) as slot, e.sauna_ids
    from public.events e
    where e.published and e.category = 'pirtis' and e.program_id = new.id and e.duration_minutes is null
    order by e.date, e.start_time
  loop
    perform private.guard_sauna_session(v_session.slot, v_session.sauna_ids);
  end loop;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Several private saunas in one staff reservation
-- ---------------------------------------------------------------------------

-- p_bookings: a JSON array of 1-10 objects, one per sauna, each with sauna_id, customer_name, customer_phone,
-- customer_email, date, start_hour, hours, guests, total, status, source, note, payment_method, paid_at,
-- discount_code_id, discount_code, discount_amount and extras (an array of booking_extras rows without booking_id).
-- Prices come from the caller (the staff server action prices each sauna with lib/sauna.ts). The rows are inserted in
-- order in one transaction: a closed hour, a session or another booking in any sauna raises and nothing is kept.
create function public.create_staff_sauna_bookings(p_bookings jsonb)
returns table (id uuid, reference text)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_row jsonb;
  v_id uuid;
  v_reference text;
begin
  if jsonb_typeof(p_bookings) is distinct from 'array'
    or jsonb_array_length(p_bookings) not between 1 and 10 then
    raise exception 'Invalid booking list' using errcode = '22023';
  end if;
  -- RLS checks the same on every insert; this gives one clear refusal first.
  if not (select private.has_permission('rezervacijos')) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;

  for v_row in select value from jsonb_array_elements(p_bookings) loop
    insert into public.bookings (
      kind, sauna_id, customer_name, customer_phone, customer_email, date, start_hour, hours, guests, total, status,
      source, note, payment_method, paid_at, discount_code_id, discount_code, discount_amount
    ) values (
      'pirtis',
      v_row ->> 'sauna_id',
      v_row ->> 'customer_name',
      nullif(v_row ->> 'customer_phone', ''),
      nullif(v_row ->> 'customer_email', ''),
      (v_row ->> 'date')::date,
      (v_row ->> 'start_hour')::smallint,
      (v_row ->> 'hours')::smallint,
      (v_row ->> 'guests')::smallint,
      (v_row ->> 'total')::numeric,
      (v_row ->> 'status')::public.booking_status,
      (v_row ->> 'source')::public.booking_source,
      nullif(v_row ->> 'note', ''),
      nullif(v_row ->> 'payment_method', ''),
      (v_row ->> 'paid_at')::timestamptz,
      (v_row ->> 'discount_code_id')::uuid,
      v_row ->> 'discount_code',
      coalesce((v_row ->> 'discount_amount')::numeric, 0)
    )
    returning bookings.id, bookings.reference into v_id, v_reference;

    insert into public.booking_extras (booking_id, upsell_id, name, unit, unit_price, quantity, line_total)
    select v_id, x ->> 'upsell_id', x ->> 'name', (x ->> 'unit')::public.upsell_unit, (x ->> 'unit_price')::numeric,
           (x ->> 'quantity')::smallint, (x ->> 'line_total')::numeric
    from jsonb_array_elements(coalesce(v_row -> 'extras', '[]'::jsonb)) as x;

    id := v_id;
    reference := v_reference;
    return next;
  end loop;
end;
$$;

comment on function public.create_staff_sauna_bookings(jsonb) is
  'Staff reservation of several private saunas at once (one bookings row per sauna, same customer and time), all or nothing. Runs as the caller (RLS: rezervacijos).';

revoke execute on function public.create_staff_sauna_bookings(jsonb) from public, anon;
grant execute on function public.create_staff_sauna_bookings(jsonb) to authenticated;
