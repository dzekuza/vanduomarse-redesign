-- Vanduo Marse: "Bendruomenės įspūdžiai", the community photo wall (/bendruomenes-ispudziai, ADR-0205).
--
-- A wall is a canvas of 120 x 64 cells. A signed-in customer picks a size and a free spot for a photo; it holds
-- the spot at once and becomes public when staff with the `klientai` page approve it. The next wall opens when
-- the last one is three quarters full. Rows are written only through the functions below.
-- The numbers here (canvas, sizes, limits) mirror lib/community-wall.ts.

create table public.community_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  author_name text not null check (char_length(author_name) between 1 and 40),
  caption text not null default '' check (char_length(caption) <= 140),
  wall int not null check (wall between 1 and 1000),
  grid_col int not null check (grid_col >= 0 and grid_col % 8 = 0),
  grid_row int not null check (grid_row >= 0 and grid_row % 8 = 0),
  grid_w int not null,
  grid_h int not null,
  -- "<user id>/<random uuid>.<ext>" in the public `community-photos` bucket.
  image_path text not null unique check (image_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(webp|jpg)$'),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  check ((grid_w, grid_h) in ((8, 8), (16, 8), (8, 16), (16, 16), (24, 16))),
  check (grid_col + grid_w <= 120 and grid_row + grid_h <= 64),
  -- Two photos can never share a cell, whoever clicks first.
  constraint community_photos_no_overlap exclude using gist (
    int4range(wall, wall, '[]') with &&,
    int4range(grid_col, grid_col + grid_w) with &&,
    int4range(grid_row, grid_row + grid_h) with &&
  )
);

create index community_photos_user_idx on public.community_photos (user_id);

comment on table public.community_photos is
  'Community photo wall. Public once approved_at is set. Written only through place_community_photo / approve_community_photo.';

alter table public.community_photos enable row level security;

create policy "anyone reads approved community photos" on public.community_photos
  for select to anon, authenticated using (approved_at is not null);
create policy "member reads own community photos" on public.community_photos
  for select to authenticated using (user_id = (select auth.uid()));
create policy "staff read community photos" on public.community_photos
  for select to authenticated using ((select private.has_permission('klientai')));
create policy "member deletes own community photos" on public.community_photos
  for delete to authenticated using (user_id = (select auth.uid()));
create policy "staff delete community photos" on public.community_photos
  for delete to authenticated using ((select private.has_permission('klientai')));

-- Who posted is not public: `user_id` is left out of the readable columns.
revoke all on public.community_photos from anon, authenticated;
grant select (id, author_name, caption, wall, grid_col, grid_row, grid_w, grid_h, image_path, approved_at, created_at)
  on public.community_photos to anon, authenticated;
grant delete on public.community_photos to authenticated;

-- ---------------------------------------------------------------------------
-- Functions
-- ---------------------------------------------------------------------------

-- Spots held by photos still waiting for approval: only their place, nothing about the photo.
create function public.community_wall_held()
returns table (wall int, grid_col int, grid_row int, grid_w int, grid_h int)
language sql stable security definer set search_path = ''
as $$
  select p.wall, p.grid_col, p.grid_row, p.grid_w, p.grid_h
  from public.community_photos p where p.approved_at is null;
$$;

-- The signed-in member's own photos, waiting ones included.
create function public.my_community_photos()
returns table (id uuid, author_name text, caption text, wall int, grid_col int, grid_row int, grid_w int, grid_h int, image_path text, approved_at timestamptz, created_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.author_name, p.caption, p.wall, p.grid_col, p.grid_row, p.grid_w, p.grid_h, p.image_path, p.approved_at, p.created_at
  from public.community_photos p where p.user_id = (select auth.uid()) order by p.created_at desc;
$$;

-- Takes a spot for the signed-in member and returns the row with the path to upload the photo to.
create function public.place_community_photo(p_author text, p_caption text, p_wall int, p_col int, p_row int, p_w int, p_h int, p_ext text)
returns table (id uuid, image_path text)
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  -- One placement at a time per member, so parallel requests cannot pass the limit.
  perform pg_advisory_xact_lock(hashtextextended('community_photos:' || v_user::text, 0));
  if (select count(*) from public.community_photos p where p.user_id = v_user) >= 3 then
    raise exception 'photo limit' using errcode = '23514', hint = 'community_limit';
  end if;
  if p_wall > 1
    and not exists (select 1 from public.community_photos p where p.wall >= p_wall)
    and coalesce((select sum(p.grid_w * p.grid_h) from public.community_photos p where p.wall = p_wall - 1), 0) < 120 * 64 * 3 / 4
  then
    raise exception 'wall not open' using errcode = '23514', hint = 'community_wall_closed';
  end if;
  return query
    insert into public.community_photos as c (user_id, author_name, caption, wall, grid_col, grid_row, grid_w, grid_h, image_path)
    values (v_user, btrim(p_author), btrim(p_caption), p_wall, p_col, p_row, p_w, p_h, v_user::text || '/' || gen_random_uuid()::text || '.' || p_ext)
    returning c.id, c.image_path;
end;
$$;

create function public.approve_community_photo(p_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not (select private.has_permission('klientai')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  update public.community_photos p set approved_at = coalesce(p.approved_at, now())
  where p.id = p_id
    and exists (select 1 from storage.objects o where o.bucket_id = 'community-photos' and o.name = p.image_path);
  if not found then
    raise exception 'photo missing' using errcode = 'P0002';
  end if;
end;
$$;

revoke execute on function public.community_wall_held() from public;
revoke execute on function public.my_community_photos() from public, anon;
revoke execute on function public.place_community_photo(text, text, int, int, int, int, int, text) from public, anon;
revoke execute on function public.approve_community_photo(uuid) from public, anon;
grant execute on function public.community_wall_held() to anon, authenticated;
grant execute on function public.my_community_photos() to authenticated;
grant execute on function public.place_community_photo(text, text, int, int, int, int, int, text) to authenticated;
grant execute on function public.approve_community_photo(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Files: public bucket with random names. A waiting photo's address is known only to its member and staff.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('community-photos', 'community-photos', true, 4194304, array['image/jpeg', 'image/webp'])
on conflict (id) do nothing;

-- Upload only to the path of an own row that still waits, so an approved photo cannot be swapped.
create policy "member community photo upload" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'community-photos'
    and (storage.foldername(objects.name))[1] = (select auth.uid())::text
    and exists (select 1 from public.community_photos p where p.image_path = objects.name and p.approved_at is null)
  );
create policy "community photo files read" on storage.objects
  for select to authenticated using (
    bucket_id = 'community-photos'
    and ((storage.foldername(objects.name))[1] = (select auth.uid())::text or (select private.has_permission('klientai')))
  );
-- The row goes first: while it exists its file stays, so a photo cannot be replaced during review.
create policy "community photo files delete" on storage.objects
  for delete to authenticated using (
    bucket_id = 'community-photos'
    and ((storage.foldername(objects.name))[1] = (select auth.uid())::text or (select private.has_permission('klientai')))
    and not exists (select 1 from public.community_photos p where p.image_path = objects.name)
  );
