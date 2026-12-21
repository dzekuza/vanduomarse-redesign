-- Sauna staff must not book an event space through a session: the sauna form never sets one (ADR-0182).

alter policy "pirtis sauna events insert" on public.events
  with check (category = 'pirtis' and space_id is null and (select private.has_permission('pirtis')));

alter policy "pirtis sauna events update" on public.events
  with check (category = 'pirtis' and space_id is null and (select private.has_permission('pirtis')));
