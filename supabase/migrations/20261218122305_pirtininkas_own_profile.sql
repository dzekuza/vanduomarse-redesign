-- A Pirtininkas edits their own profile and reads the reviews of their own sessions (ADR-0190).
-- Staff rows, photos and reviews are otherwise owner-only (or `klientai`), so each step is a narrow function.

-- Name, description, SMS number, and whether customers see them as a pirtininkas. Only the caller's own row.
create function public.save_own_profile(p_name text, p_bio text, p_phone text, p_listed boolean default null)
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
     set display_name = btrim(p_name), bio = btrim(p_bio), phone = nullif(btrim(p_phone), '')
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

-- Points the caller's profile at an uploaded photo (null removes it); returns the replaced path.
create function public.set_own_photo(p_path text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old text;
begin
  if not (select private.has_permission('pirtis')) then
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

-- Whether a stored photo is still shown anywhere; staff rows are hidden from non-owners, so this reads them itself.
create function private.photo_in_use(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.staff s where s.photo_path = p_name)
      or exists (select 1 from public.sauna_masters m where m.photo_path = p_name);
$$;

create policy "pirtis uploads staff photos" on storage.objects
  for insert to authenticated with check (bucket_id = 'staff-photos' and (select private.has_permission('pirtis')));
create policy "pirtis deletes unused staff photos" on storage.objects
  for delete to authenticated using (bucket_id = 'staff-photos' and (select private.has_permission('pirtis')) and not (select private.photo_in_use(name)));

-- Answered reviews of the tickets sold for the caller's own sessions; first name only, no contact details.
create function public.my_sauna_reviews()
returns table (id uuid, visit_date date, rating smallint, comment text, customer text, session_title text, submitted_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, r.visit_date, r.rating, r.comment, split_part(btrim(r.customer_name), ' ', 1), e.title, r.submitted_at
    from public.reviews r
    join public.event_tickets t on r.source = 'ticket' and t.id = r.source_id
    join public.events e on e.id = t.event_id and e.category = 'pirtis'
    join public.sauna_master_staff l on l.master_id = e.sauna_master_id
   where l.user_id = (select auth.uid())
     and r.submitted_at is not null
     and (select private.has_permission('pirtis'))
   order by r.submitted_at desc
   limit 200;
$$;

revoke execute on function public.save_own_profile(text, text, text, boolean), public.set_own_photo(text), private.photo_in_use(text), public.my_sauna_reviews() from public, anon;
grant execute on function public.save_own_profile(text, text, text, boolean), public.set_own_photo(text), private.photo_in_use(text), public.my_sauna_reviews() to authenticated;
