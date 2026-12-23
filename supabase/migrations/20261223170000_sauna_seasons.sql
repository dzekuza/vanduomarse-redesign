-- Seasons and a booking end date for saunas, like the cabins have (ADR-0207).
--
-- * `sauna_seasons`: date ranges (both ends inclusive) with their own weekday and Fri-Sun price tables. A day inside
--   several seasons takes the shortest one (a tie: the later start), a day outside all of them the sauna's own tables.
-- * `saunas.last_bookable_on`: the last day the website sells (INCLUSIVE). Null = the default window, or the end of the
--   sauna's last season when that is later, so adding a February-June season opens the calendar until June.
-- * Every server-side price already goes through private.sauna_prices(); only that function learns about seasons.
-- * The two website booking functions swap their fixed 120-day limit for private.sauna_last_day(). Staff bookings are
--   inserted directly and are not limited.
-- Additive: nothing changes until a season or a date is saved. Apply before deploying the app that reads it.

create table public.sauna_seasons (
  id uuid primary key default gen_random_uuid(),
  sauna_id text not null references public.saunas (id) on update cascade on delete cascade,
  starts_on date not null,
  ends_on date not null,
  weekday_prices jsonb not null,
  weekend_prices jsonb not null,
  created_at timestamptz not null default now(),
  constraint sauna_seasons_range check (ends_on >= starts_on),
  constraint sauna_seasons_weekday_prices check (jsonb_typeof(weekday_prices) = 'object' and weekday_prices <> '{}'::jsonb),
  constraint sauna_seasons_weekend_prices check (jsonb_typeof(weekend_prices) = 'object' and weekend_prices <> '{}'::jsonb),
  constraint sauna_seasons_unique_range unique (sauna_id, starts_on, ends_on)
);

comment on table public.sauna_seasons is 'Date ranges (both ends inclusive) with their own prices per session length for a sauna; days outside every range use the tables on saunas.';

alter table public.sauna_seasons enable row level security;

-- Prices are public, like the saunas; the same staff who edit saunas edit them.
create policy "public read sauna seasons" on public.sauna_seasons
  for select to anon, authenticated using (true);
create policy "pirtis sauna seasons insert" on public.sauna_seasons
  for insert to authenticated with check ((select private.manages_saunas()));
create policy "pirtis sauna seasons update" on public.sauna_seasons
  for update to authenticated using ((select private.manages_saunas())) with check ((select private.manages_saunas()));
create policy "pirtis sauna seasons delete" on public.sauna_seasons
  for delete to authenticated using ((select private.manages_saunas()));

revoke all on public.sauna_seasons from anon, authenticated;
grant select on public.sauna_seasons to anon, authenticated;
grant insert, update, delete on public.sauna_seasons to authenticated;

alter table public.saunas add column last_bookable_on date;
comment on column public.saunas.last_bookable_on is 'Inclusive: the last day the website sells. Null = the default window, or the end of the last season when later. Staff bookings ignore it.';

-- Price table of a day. Fri-Sun use the weekend table (ISO weekday 5-7). Mirrors pricesFor() in lib/sauna.ts.
create or replace function private.sauna_prices(s public.saunas, p_date date)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select case when extract(isodow from p_date) >= 5
              then coalesce(x.weekend_prices, s.weekend_prices)
              else coalesce(x.weekday_prices, s.weekday_prices) end
  from (select 1) as one
  left join lateral (
    select t.weekday_prices, t.weekend_prices
    from public.sauna_seasons t
    where t.sauna_id = s.id and p_date between t.starts_on and t.ends_on
    order by t.ends_on - t.starts_on, t.starts_on desc
    limit 1
  ) as x on true;
$$;

-- Last day the website may book. The app offers at most 350 days and, by default, 60; see saunaLastDay() in lib/sauna.ts.
create function private.sauna_last_day(s public.saunas, p_today date)
returns date
language sql
stable
set search_path = ''
as $$
  select least(
    p_today + 365,
    coalesce(
      s.last_bookable_on,
      greatest(p_today + 120, (select max(t.ends_on) from public.sauna_seasons t where t.sauna_id = s.id))
    )
  );
$$;

revoke execute on function private.sauna_last_day(public.saunas, date) from public, anon, authenticated;

-- Replace all seasons of one sauna in one transaction, so nobody sees half a set. Runs as the caller: RLS decides.
create function public.save_sauna_seasons(p_sauna_id text, p_seasons jsonb)
returns void
language plpgsql
set search_path = ''
as $$
begin
  delete from public.sauna_seasons where sauna_id = p_sauna_id;
  insert into public.sauna_seasons (id, sauna_id, starts_on, ends_on, weekday_prices, weekend_prices)
  select x.id, p_sauna_id, x.starts_on, x.ends_on, x.weekday_prices, x.weekend_prices
  from jsonb_to_recordset(coalesce(p_seasons, '[]'::jsonb)) as x(
    id uuid, starts_on date, ends_on date, weekday_prices jsonb, weekend_prices jsonb
  );
end;
$$;

revoke execute on function public.save_sauna_seasons(text, jsonb) from public, anon;
grant execute on function public.save_sauna_seasons(text, jsonb) to authenticated;

-- The two website booking functions, re-created from their live definition with only the date limit changed. (An older
-- create_sauna_booking overload only forwards to the current one and has no limit of its own.)
do $$
declare
  v_name text;
  v_fn regprocedure;
  v_def text;
  v_changed integer;
begin
  foreach v_name in array array['create_sauna_booking', 'create_program_booking'] loop
    v_changed := 0;
    for v_fn in
      select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = v_name
    loop
      v_def := pg_get_functiondef(v_fn);
      if position('p_date > v_now::date + 120' in v_def) > 0 then
        execute replace(v_def, 'p_date > v_now::date + 120', 'p_date > private.sauna_last_day(s, v_now::date)');
        v_changed := v_changed + 1;
      end if;
    end loop;
    if v_changed <> 1 then
      raise exception '%: expected one function with the date limit, changed %', v_name, v_changed;
    end if;
  end loop;
end;
$$;
