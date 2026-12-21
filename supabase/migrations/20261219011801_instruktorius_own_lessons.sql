-- An Instruktorius (the `instruktorius` page without `apyrankes`) runs their own group lessons: they read, create,
-- edit and delete only lessons (events of category `akademija`) led by the instructor record linked to their account
-- (lesson_instructors.user_id). Same idea as the Pirtininkas (ADR-0189); the policies are additive.

-- The linked instructor record of the signed-in account.
create function private.own_instructor_id()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select i.id from public.lesson_instructors i where i.user_id = (select auth.uid());
$$;

revoke execute on function private.own_instructor_id() from public, anon;
grant execute on function private.own_instructor_id() to authenticated;

-- An instructor sees their own record (name, active) and nobody else's.
create policy "instruktorius own instructor read" on public.lesson_instructors
  for select to authenticated
  using (user_id = (select auth.uid()) and (select private.has_permission('instruktorius')));

-- Their own lessons: read, create, change and delete, never in an event space.
create policy "instruktorius lessons read" on public.events
  for select to authenticated
  using (category = 'akademija' and instructor_id is not null and instructor_id = (select private.own_instructor_id()) and (select private.has_permission('instruktorius')));

create policy "instruktorius lessons insert" on public.events
  for insert to authenticated
  with check (category = 'akademija' and space_id is null and instructor_id is not null and instructor_id = (select private.own_instructor_id()) and (select private.has_permission('instruktorius')));

create policy "instruktorius lessons update" on public.events
  for update to authenticated
  using (category = 'akademija' and instructor_id is not null and instructor_id = (select private.own_instructor_id()) and (select private.has_permission('instruktorius')))
  with check (category = 'akademija' and space_id is null and instructor_id is not null and instructor_id = (select private.own_instructor_id()) and (select private.has_permission('instruktorius')));

create policy "instruktorius lessons delete" on public.events
  for delete to authenticated
  using (category = 'akademija' and instructor_id is not null and instructor_id = (select private.own_instructor_id()) and (select private.has_permission('instruktorius')));
