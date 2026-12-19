-- An Instruktorius gets "Mano profilis" like a Pirtininkas (ADR-0190): the own-profile and own-photo functions and the
-- staff-photos upload rules accept the `instruktorius` permission as well as `pirtis`. Each still touches only the caller's own row.
create or replace function public.save_own_profile(p_name text, p_bio text, p_phone text, p_listed boolean default null, p_notify boolean default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select private.has_any_permission(array['pirtis', 'instruktorius'])) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  if char_length(btrim(p_name)) not between 2 and 60 or char_length(btrim(p_bio)) > 600 then
    raise exception 'Invalid profile' using errcode = '23514';
  end if;
  update public.staff
     set display_name = btrim(p_name), bio = btrim(p_bio), phone = nullif(btrim(p_phone), ''),
         notify_own_sessions = coalesce(p_notify, notify_own_sessions)
   where user_id = (select auth.uid()) and active;
  if not found then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  if p_listed is not null then
    update public.sauna_masters m set active = p_listed
      from public.sauna_master_staff l
     where l.master_id = m.id and l.user_id = (select auth.uid());
  end if;
end;
$$;

create or replace function public.set_own_photo(p_path text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old text;
begin
  if not (select private.has_any_permission(array['pirtis', 'instruktorius'])) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  select photo_path into v_old from public.staff where user_id = (select auth.uid()) and active;
  if not found then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  update public.staff set photo_path = p_path where user_id = (select auth.uid());
  return v_old;
end;
$$;

create policy "instruktorius uploads staff photos" on storage.objects
  for insert to authenticated with check (bucket_id = 'staff-photos' and (select private.has_permission('instruktorius')));
create policy "instruktorius deletes unused staff photos" on storage.objects
  for delete to authenticated using (bucket_id = 'staff-photos' and (select private.has_permission('instruktorius')) and not (select private.photo_in_use(name)));
