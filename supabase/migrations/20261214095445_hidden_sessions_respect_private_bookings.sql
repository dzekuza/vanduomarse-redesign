-- A sauna session can no longer be saved over a private sauna booking, whatever its visibility. Until now only
-- published sessions were checked, and the admin form starts a new session as hidden, so staff could create one over
-- a booking. The window is unchanged: the session plus the hour before it (private.guard_sauna_session, ADR-0162).
--
-- Publishing always checks again, because a private booking can still be made while a session is hidden.

create or replace function private.enforce_published_sauna_event_slot()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_slot tsrange;
begin
  -- Serialize publication with changes to a program that supplies its duration.
  if new.duration_minutes is null and new.program_id is not null then
    perform 1 from public.sauna_programs p where p.id = new.program_id for share;
  end if;

  v_slot := private.sauna_event_slot(new.date, new.start_time, new.duration_minutes, new.program_id);
  -- Same or less time in the same or fewer saunas reserves nothing new, unless the session is being published.
  if tg_op = 'UPDATE' and old.category = 'pirtis' and (old.published or not new.published)
    and v_slot <@ private.sauna_event_slot(old.date, old.start_time, old.duration_minutes, old.program_id)
    and new.sauna_ids <@ old.sauna_ids then
    return new;
  end if;

  perform private.guard_sauna_session(v_slot, new.sauna_ids);
  return new;
end;
$$;

revoke execute on function private.enforce_published_sauna_event_slot() from public, anon, authenticated;

drop trigger events_published_sauna_slot on public.events;
create trigger events_published_sauna_slot
  after insert or update of published, category, date, start_time, duration_minutes, program_id, sauna_ids on public.events
  for each row when (new.category = 'pirtis')
  execute function private.enforce_published_sauna_event_slot();
