-- Sirvoy booking number on each external block (ADR-0153).
--
-- Sirvoy's room iCal feed names every event "Booking 26860" (SUMMARY). Staff need that number to find the booking
-- in Sirvoy when a room on the admin calendar looks wrong (for example a cancellation they expected to see).
-- Additive: one nullable column, sync_external_blocks re-created with the same signature and grants.

alter table public.external_blocks
  add column booking_no text check (booking_no ~ '^[0-9]{1,12}$');

comment on column public.external_blocks.booking_no is 'Sirvoy booking number read from the feed event SUMMARY ("Booking 26860"); null when the event has none (a closure).';

-- Replace one room's blocks with what its feed lists, in one transaction. p_blocks: [{uid, starts_on, nights, booking_no?}].
create or replace function public.sync_external_blocks(p_calendar uuid, p_blocks jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if jsonb_typeof(p_blocks) <> 'array' or jsonb_array_length(p_blocks) > 3000 then
    raise exception 'Invalid block list' using errcode = '22023';
  end if;
  if not exists (select 1 from public.external_calendars where id = p_calendar and active) then
    raise exception 'Unknown calendar' using errcode = '23503', hint = 'calendar_missing';
  end if;

  delete from public.external_blocks b
  where b.calendar_id = p_calendar
    and not exists (
      select 1 from jsonb_to_recordset(p_blocks) as x (uid text, starts_on date, nights integer) where x.uid = b.uid
    );

  insert into public.external_blocks (calendar_id, uid, starts_on, nights, booking_no)
  select p_calendar, x.uid, x.starts_on, x.nights::smallint,
         case when x.booking_no ~ '^[0-9]{1,12}$' then x.booking_no end
  from jsonb_to_recordset(p_blocks) as x (uid text, starts_on date, nights integer, booking_no text)
  on conflict (calendar_id, uid) do update
    set starts_on = excluded.starts_on, nights = excluded.nights, booking_no = excluded.booking_no;

  v_count := jsonb_array_length(p_blocks);
  update public.external_calendars set last_synced_at = now(), last_error = null where id = p_calendar;
  return v_count;
end;
$$;

revoke execute on function public.sync_external_blocks(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.sync_external_blocks(uuid, jsonb) to service_role;
