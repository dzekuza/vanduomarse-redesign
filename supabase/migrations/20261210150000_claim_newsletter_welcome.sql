-- Vanduo Marse: check the hourly welcome e-mail limit and claim the address in one step (ADR-0180).
-- Counting in the app first let simultaneous signups all pass the limit. The lock makes callers take turns.

create function public.claim_newsletter_welcome(p_hash text, p_source text, p_limit integer) returns boolean
language plpgsql set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('public.newsletter_welcomes'));
  if (select count(*) from public.newsletter_welcomes where created_at >= now() - interval '1 hour') >= p_limit then
    return false;
  end if;
  insert into public.newsletter_welcomes (email_hash, source) values (p_hash, p_source) on conflict do nothing;
  return found;
end;
$$;

revoke execute on function public.claim_newsletter_welcome(text, text, integer) from public, anon, authenticated;
grant execute on function public.claim_newsletter_welcome(text, text, integer) to service_role;
