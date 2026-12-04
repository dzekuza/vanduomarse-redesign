-- Staff profiles, and pirtininkai taken from staff accounts (ADR-0174).
--
-- Staff get a profile (photo, description). A role can be marked "its people are pirtininkai"
-- (staff_roles.is_sauna_master). `sauna_masters` stays the public, bookable record: events,
-- booking RPCs (p_master_id) and history keep their ids. A row is linked to a staff account in
-- `sauna_master_staff`; while linked, its name, description and photo come from the staff profile,
-- and it can only be offered while that person is active and in a pirtininkai role. Rows not yet
-- linked (typed in by hand before this) keep working as before until they are linked.
--
-- Additive: nothing the deployed app reads or writes changes meaning.

alter table public.staff
  add column bio text not null default '' check (char_length(bio) <= 600),
  add column photo_path text check (photo_path is null or photo_path ~ '^[a-z0-9-]+\.(webp|jpg|png|avif)$');

alter table public.staff_roles
  add column is_sauna_master boolean not null default false;

alter table public.sauna_masters
  add column photo_path text check (photo_path is null or photo_path ~ '^[a-z0-9-]+\.(webp|jpg|png|avif)$');

-- The description now comes from the staff profile: same limit on both.
alter table public.sauna_masters drop constraint sauna_masters_description_check;
alter table public.sauna_masters add constraint sauna_masters_description_check check (length(description) <= 600);

comment on column public.staff.photo_path is 'Object path in the public staff-photos bucket (a random name, never the user id).';
comment on column public.staff_roles.is_sauna_master is 'People with this role are pirtininkai: their profile can be offered on the sauna pages.';

-- ---------------------------------------------------------------------------
-- Link: which staff account a pirtininkas record belongs to
-- ---------------------------------------------------------------------------

-- A separate staff-only table: anon reads sauna_masters, so the account id must not sit on that row.
create table public.sauna_master_staff (
  master_id text primary key references public.sauna_masters (id) on delete restrict,
  user_id uuid not null unique references public.staff (user_id) on delete cascade,
  created_at timestamptz not null default now()
);

comment on table public.sauna_master_staff is 'Which staff account each pirtininkas record belongs to; staff only (ADR-0174).';

alter table public.sauna_master_staff enable row level security;

create policy "pirtis or owner reads master links" on public.sauna_master_staff
  for select to authenticated using ((select private.has_permission('pirtis')));
create policy "owner inserts master links" on public.sauna_master_staff
  for insert to authenticated with check ((select private.is_owner()));
create policy "owner deletes master links" on public.sauna_master_staff
  for delete to authenticated using ((select private.is_owner()));

revoke all on public.sauna_master_staff from anon, authenticated;
grant select, insert, delete on public.sauna_master_staff to authenticated;

-- ---------------------------------------------------------------------------
-- Keeping linked rows in step with the staff profile
-- ---------------------------------------------------------------------------

-- Security definer: a pirtis editor updating price or visibility cannot read other staff rows.
create function private.sauna_master_apply_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  p record;
begin
  select s.display_name, s.bio, s.photo_path, (s.active and r.is_sauna_master) as eligible
    into p
    from public.sauna_master_staff l
    join public.staff s on s.user_id = l.user_id
    join public.staff_roles r on r.id = s.role_id
   where l.master_id = new.id;
  if found then
    if length(btrim(p.display_name)) >= 2 then
      new.name := btrim(left(btrim(p.display_name), 60));
    end if;
    new.description := p.bio;
    new.photo_path := p.photo_path;
    if not p.eligible then
      new.active := false;
    end if;
  end if;
  return new;
end;
$$;

create trigger sauna_masters_apply_profile before insert or update on public.sauna_masters
  for each row execute function private.sauna_master_apply_profile();

-- Touching the linked row runs the trigger above.
create function private.sync_staff_sauna_master()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.sauna_masters m set updated_at = now()
    from public.sauna_master_staff l
   where l.master_id = m.id and l.user_id = new.user_id;
  return null;
end;
$$;

create trigger staff_sync_sauna_master after update of display_name, bio, photo_path, role_id, active on public.staff
  for each row execute function private.sync_staff_sauna_master();

create function private.sync_role_sauna_masters()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.sauna_masters m set updated_at = now()
    from public.sauna_master_staff l
    join public.staff s on s.user_id = l.user_id
   where l.master_id = m.id and s.role_id = new.id;
  return null;
end;
$$;

create trigger staff_roles_sync_sauna_masters after update of is_sauna_master on public.staff_roles
  for each row when (old.is_sauna_master is distinct from new.is_sauna_master)
  execute function private.sync_role_sauna_masters();

-- A removed account (or link) leaves the record for history, no longer offered.
create function private.hide_unlinked_sauna_master()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.sauna_masters set active = false where id = old.master_id;
  return null;
end;
$$;

create trigger sauna_master_staff_hide after delete on public.sauna_master_staff
  for each row execute function private.hide_unlinked_sauna_master();

revoke execute on function private.sauna_master_apply_profile() from public, anon, authenticated;
revoke execute on function private.sync_staff_sauna_master() from public, anon, authenticated;
revoke execute on function private.sync_role_sauna_masters() from public, anon, authenticated;
revoke execute on function private.hide_unlinked_sauna_master() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- One save for a staff profile and its pirtininkas settings
-- ---------------------------------------------------------------------------

-- Security invoker: row level security decides (only an owner can update staff and add links).
-- p_price null = leave pirtininkas settings alone. p_master_id links an existing unlinked record
-- the first time; null then creates a new one. Returns the linked record's id, if any.
create function public.save_staff_profile(
  p_user uuid,
  p_name text,
  p_bio text,
  p_price numeric default null,
  p_min_hours smallint default null,
  p_listed boolean default null,
  p_master_id text default null
)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_master text;
begin
  if not (select private.is_owner()) then
    raise exception 'Only an owner edits staff profiles' using errcode = '42501';
  end if;
  update public.staff set display_name = btrim(p_name), bio = btrim(p_bio) where user_id = p_user;
  if not found then
    raise exception 'No such staff member' using errcode = '23514', hint = 'no_staff';
  end if;

  select master_id into v_master from public.sauna_master_staff where user_id = p_user;
  if p_price is null then
    return v_master;
  end if;

  if not exists (
    select 1 from public.staff s join public.staff_roles r on r.id = s.role_id
     where s.user_id = p_user and r.is_sauna_master
  ) then
    raise exception 'The role is not a pirtininkai role' using errcode = '23514', hint = 'not_sauna_master';
  end if;

  if v_master is null then
    if p_master_id is not null then
      if not exists (select 1 from public.sauna_masters where id = p_master_id)
         or exists (select 1 from public.sauna_master_staff where master_id = p_master_id) then
        raise exception 'The record is missing or already linked' using errcode = '23514', hint = 'master_taken';
      end if;
      v_master := p_master_id;
    else
      v_master := 'pirtininkas-' || gen_random_uuid()::text;
      insert into public.sauna_masters (id, name, price, min_hours, active, sort_order)
      values (v_master, btrim(left(btrim(p_name), 60)), p_price, coalesce(p_min_hours, 3), false,
              (select coalesce(max(sort_order), -1) + 1 from public.sauna_masters));
    end if;
    insert into public.sauna_master_staff (master_id, user_id) values (v_master, p_user);
  end if;

  update public.sauna_masters
     set price = p_price, min_hours = coalesce(p_min_hours, min_hours), active = coalesce(p_listed, active)
   where id = v_master;
  return v_master;
end;
$$;

revoke execute on function public.save_staff_profile(uuid, text, text, numeric, smallint, boolean, text) from public, anon;
grant execute on function public.save_staff_profile(uuid, text, text, numeric, smallint, boolean, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Profile photos
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('staff-photos', 'staff-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;

create policy "owner reads staff photos" on storage.objects
  for select to authenticated using (bucket_id = 'staff-photos' and (select private.is_owner()));
create policy "owner uploads staff photos" on storage.objects
  for insert to authenticated with check (bucket_id = 'staff-photos' and (select private.is_owner()));
create policy "owner deletes staff photos" on storage.objects
  for delete to authenticated using (bucket_id = 'staff-photos' and (select private.is_owner()));
