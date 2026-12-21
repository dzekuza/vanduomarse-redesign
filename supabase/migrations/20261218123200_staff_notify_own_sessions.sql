-- A Pirtininkas chooses whether SMS and e-mail about bookings on their own sessions reach them (ADR-0192).
-- The bell row is always kept. Default on, as it was before the choice existed (ADR-0183).

alter table public.staff add column notify_own_sessions boolean not null default true;

drop function public.save_own_profile(text, text, text, boolean);

create function public.save_own_profile(p_name text, p_bio text, p_phone text, p_listed boolean default null, p_notify boolean default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select private.has_permission('pirtis')) then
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

revoke execute on function public.save_own_profile(text, text, text, boolean, boolean) from public, anon;
grant execute on function public.save_own_profile(text, text, text, boolean, boolean) to authenticated;
