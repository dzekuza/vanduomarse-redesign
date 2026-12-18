-- A Pirtininkas (the `pirtis` page without booking access, ADR-0186) runs their own sauna sessions and nothing else
-- on the sauna page (ADR-0189). The app already refuses the rest; these policies make the database say the same, so a
-- direct API call with their login fails too.

-- Same rule as `hasSaunaCalendarOnly` in lib/admin/permissions.ts: pirtis, not an owner, no booking calendar.
create function private.is_pirtininkas()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select private.has_permission('pirtis'))
    and not (select private.is_owner())
    and not exists (
      select 1 from public.staff s join public.staff_roles r on r.id = s.role_id
      where s.user_id = (select auth.uid()) and s.active and r.permissions && array['rezervacijos', 'uzimtumas']
    );
$$;

-- `pirtis` staff who may change the sauna settings: everyone with the page except a Pirtininkas.
create function private.manages_saunas()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select private.has_permission('pirtis')) and not (select private.is_pirtininkas());
$$;

-- A session may be changed by a Pirtininkas only when its pirtininkas record is linked to their account.
create function private.may_edit_sauna_session(master_id text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select private.has_permission('pirtis'))
    and (
      not (select private.is_pirtininkas())
      or exists (select 1 from public.sauna_master_staff l where l.master_id = may_edit_sauna_session.master_id and l.user_id = (select auth.uid()))
    );
$$;

revoke execute on function private.is_pirtininkas(), private.manages_saunas(), private.may_edit_sauna_session(text) from public, anon;
grant execute on function private.is_pirtininkas(), private.manages_saunas(), private.may_edit_sauna_session(text) to authenticated;

-- Sauna settings: owner and `pirtis` roles with booking access, not a Pirtininkas.
alter policy "pirtis saunas insert" on public.saunas with check ((select private.manages_saunas()));
alter policy "pirtis saunas update" on public.saunas using ((select private.manages_saunas())) with check ((select private.manages_saunas()));
alter policy "pirtis saunas delete" on public.saunas using ((select private.manages_saunas()));

alter policy "pirtis upsells insert" on public.sauna_upsells with check ((select private.manages_saunas()));
alter policy "pirtis upsells update" on public.sauna_upsells using ((select private.manages_saunas())) with check ((select private.manages_saunas()));
alter policy "pirtis upsells delete" on public.sauna_upsells using ((select private.manages_saunas()));

alter policy "pirtis sauna upsell links insert" on public.sauna_upsell_links with check ((select private.manages_saunas()));
alter policy "pirtis sauna upsell links delete" on public.sauna_upsell_links using ((select private.manages_saunas()));

alter policy "pirtis sauna programs insert" on public.sauna_programs with check ((select private.manages_saunas()));
alter policy "pirtis sauna programs update" on public.sauna_programs using ((select private.manages_saunas())) with check ((select private.manages_saunas()));
alter policy "pirtis sauna programs delete" on public.sauna_programs using ((select private.manages_saunas()));

alter policy "pirtis masters insert" on public.sauna_masters with check ((select private.manages_saunas()));
alter policy "pirtis masters update" on public.sauna_masters using ((select private.manages_saunas())) with check ((select private.manages_saunas()));
alter policy "pirtis masters delete" on public.sauna_masters using ((select private.manages_saunas()));

alter policy "pirtis sauna settings update" on public.sauna_settings using ((select private.manages_saunas())) with check ((select private.manages_saunas()));

alter policy "pirtis sauna photos insert" on storage.objects with check (bucket_id = 'sauna-photos' and (select private.manages_saunas()));
alter policy "pirtis sauna photos update" on storage.objects using (bucket_id = 'sauna-photos' and (select private.manages_saunas())) with check (bucket_id = 'sauna-photos' and (select private.manages_saunas()));
alter policy "pirtis sauna photos delete" on storage.objects using (bucket_id = 'sauna-photos' and (select private.manages_saunas()));

-- Sauna sessions: a Pirtininkas creates, edits and deletes only sessions led by their own pirtininkas record.
alter policy "pirtis sauna events insert" on public.events
  with check (category = 'pirtis' and space_id is null and (select private.may_edit_sauna_session(sauna_master_id)));
alter policy "pirtis sauna events update" on public.events
  using (category = 'pirtis' and (select private.may_edit_sauna_session(sauna_master_id)))
  with check (category = 'pirtis' and space_id is null and (select private.may_edit_sauna_session(sauna_master_id)));
alter policy "pirtis sauna events delete" on public.events
  using (category = 'pirtis' and (select private.may_edit_sauna_session(sauna_master_id)));
