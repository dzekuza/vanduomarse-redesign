-- ADR-0211, step 2 of 2. Apply only when the code that files tickets with the service role is deployed.
-- A browser can no longer create an unpaid ticket (and hold a seat) by calling the database directly.

revoke execute on function public.create_event_ticket(uuid, smallint, text, text, text, uuid) from public, anon, authenticated;
revoke execute on function public.create_program_ticket(uuid, smallint, smallint, text, text, text, text, uuid) from public, anon, authenticated;
