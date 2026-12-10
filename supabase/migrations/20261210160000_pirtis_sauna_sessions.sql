-- Staff with `pirtis` create and manage sauna sessions (events of category pirtis) on /admin/pirtis,
-- as `keturraciai` does for its tours. Without this only `renginiai` could write them (ADR-0182).

create policy "pirtis sauna events read" on public.events
  for select to authenticated
  using (category = 'pirtis' and (select private.has_permission('pirtis')));

create policy "pirtis sauna events insert" on public.events
  for insert to authenticated
  with check (category = 'pirtis' and (select private.has_permission('pirtis')));

create policy "pirtis sauna events update" on public.events
  for update to authenticated
  using (category = 'pirtis' and (select private.has_permission('pirtis')))
  with check (category = 'pirtis' and (select private.has_permission('pirtis')));

create policy "pirtis sauna events delete" on public.events
  for delete to authenticated
  using (category = 'pirtis' and (select private.has_permission('pirtis')));
