-- An instructor created with "Naujas instruktorius" also gets a login: link the record to its staff account.
alter table public.lesson_instructors
  add column user_id uuid unique references public.staff (user_id) on delete set null;

comment on column public.lesson_instructors.user_id is 'The staff account (login) of the instructor; null for a record without a login. A removed account leaves the record for history.';
