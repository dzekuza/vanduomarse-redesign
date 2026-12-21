-- A pirtininkas hears about bookings on the sauna sessions they created (ADR-0183).

-- For the SMS; staff rows are read by their owner and by owners only.
alter table public.staff
  add column phone text check (phone is null or phone ~ '^\+[0-9]{9,15}$');

-- Who created a sauna session. A separate table: anon reads events, so account ids must not sit on that row.
create table public.event_creators (
  event_id uuid primary key references public.events (id) on delete cascade,
  staff_id uuid not null references public.staff (user_id) on delete cascade
);

comment on table public.event_creators is 'Staff account that created each sauna session; written by a trigger, read by the server only (ADR-0183).';

alter table public.event_creators enable row level security;
revoke all on public.event_creators from anon, authenticated;

create function private.record_event_creator()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.event_creators (event_id, staff_id)
  select new.id, s.user_id from public.staff s where s.user_id = (select auth.uid())
  on conflict do nothing;
  return null;
end;
$$;

revoke execute on function private.record_event_creator() from public, anon, authenticated;

create trigger events_record_creator after insert on public.events
  for each row when (new.category = 'pirtis') execute function private.record_event_creator();

-- A bell row for one person: only they see it.
alter table public.staff_notifications
  add column staff_id uuid references public.staff (user_id) on delete cascade;

alter policy "staff read notifications they may see" on public.staff_notifications
  using (
    (select private.is_staff())
    and case
      when staff_id is null then exists (select 1 from unnest(permissions) p where (select private.has_permission(p)))
      else staff_id = (select auth.uid())
    end
  );
