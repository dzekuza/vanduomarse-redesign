-- Only an owner links or unlinks a login on an instructor record (the app already refuses others; this makes the database say the same).
create function private.guard_instructor_user_link()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Contexts without a signed-in user (account removal cascades, migrations) pass.
  if (tg_op = 'INSERT' and new.user_id is not null) or (tg_op = 'UPDATE' and new.user_id is distinct from old.user_id) then
    if (select auth.uid()) is not null and not (select private.is_owner()) then
      raise exception 'Only an owner can link a login to an instructor' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function private.guard_instructor_user_link() from public, anon;

create trigger lesson_instructors_link_owner_only
  before insert or update on public.lesson_instructors
  for each row execute function private.guard_instructor_user_link();
