-- Pamokos (vandenlenčių pamokos): a lesson is an event of category `akademija`, created on /admin/pamokos.
-- Staff with `apyrankes` (the Vandenlentės pages) manage those events and the instructors who lead them.

create table public.lesson_instructors (
  id text primary key check (id ~ '^[a-z0-9-]+$' and length(id) <= 60),
  name text not null check (length(btrim(name)) between 2 and 60),
  active boolean not null default true,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.lesson_instructors is 'Instructors (instruktoriai) who lead vandenlenčių pamokos; edited in /admin/pamokos.';

create trigger lesson_instructors_updated_at before update on public.lesson_instructors
  for each row execute function public.set_updated_at();

alter table public.lesson_instructors enable row level security;

create policy "pamokos instructors read" on public.lesson_instructors
  for select to authenticated using ((select private.has_any_permission(array['apyrankes', 'renginiai'])));
create policy "pamokos instructors insert" on public.lesson_instructors
  for insert to authenticated with check ((select private.has_permission('apyrankes')));
create policy "pamokos instructors update" on public.lesson_instructors
  for update to authenticated using ((select private.has_permission('apyrankes'))) with check ((select private.has_permission('apyrankes')));
create policy "pamokos instructors delete" on public.lesson_instructors
  for delete to authenticated using ((select private.has_permission('apyrankes')));

grant select, insert, update, delete on public.lesson_instructors to authenticated;

-- The instructor leading a lesson; removing an instructor leaves their lessons without one.
alter table public.events
  add column instructor_id text references public.lesson_instructors (id) on delete set null,
  add constraint events_instructor_only_lessons check (instructor_id is null or category = 'akademija');

create index events_instructor_idx on public.events (instructor_id) where instructor_id is not null;

-- `apyrankes` staff manage lessons (events of category akademija), but cannot book an event space with them.
create policy "pamokos events read" on public.events
  for select to authenticated
  using (category = 'akademija' and (select private.has_permission('apyrankes')));

create policy "pamokos events insert" on public.events
  for insert to authenticated
  with check (category = 'akademija' and space_id is null and (select private.has_permission('apyrankes')));

create policy "pamokos events update" on public.events
  for update to authenticated
  using (category = 'akademija' and (select private.has_permission('apyrankes')))
  with check (category = 'akademija' and space_id is null and (select private.has_permission('apyrankes')));

create policy "pamokos events delete" on public.events
  for delete to authenticated
  using (category = 'akademija' and (select private.has_permission('apyrankes')));
