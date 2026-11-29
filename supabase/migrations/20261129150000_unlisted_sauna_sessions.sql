-- Link-only sauna sessions (ADR-0152).
--
-- A session marked `unlisted` stays published, so it blocks its saunas and sells tickets exactly like any other
-- published session (every booking RPC is security definer and checks `published`), but the public never sees it in a
-- listing: anon (and staff without an events permission) read only listed published rows. The visitor who holds the
-- link (`/rezervacija?veikla=pirtis&seansas=<id>`) loads it by id through `shared_sauna_session`; the event id is a
-- random uuid and is not exposed by any public read (`sauna_taken` returns hours only).

alter table public.events add column unlisted boolean not null default false;

comment on column public.events.unlisted is
  'Published but left out of every public listing; opened only through its own link (shared_sauna_session).';

-- anon: published and listed only.
drop policy "anon read published events" on public.events;
create policy "anon read published events" on public.events
  for select to anon using (published and not unlisted);

-- signed-in visitors (customers): the same; staff with an events permission still read everything.
drop policy "renginiai events read" on public.events;
create policy "renginiai events read" on public.events
  for select to authenticated
  using ((published and not unlisted) or (select private.has_any_permission(array['renginiai', 'keturraciai', 'apzvalga'])));

-- The one way to read an unlisted session: by its id, while it is published and not over.
create function public.shared_sauna_session(p_id uuid)
returns setof public.events
language sql
stable
security definer
set search_path = ''
as $$
  select e.*
    from public.events e
   where e.id = p_id
     and e.unlisted
     and e.published
     and e.category = 'pirtis'
     and e.capacity is not null
     and e.date >= (now() at time zone 'Europe/Vilnius')::date;
$$;

revoke execute on function public.shared_sauna_session(uuid) from public;
grant execute on function public.shared_sauna_session(uuid) to anon, authenticated;
