-- Long description of an event ("Platus aprašymas"), shown in the sauna session popup below the short blurb.
-- Additive: existing rows get '' and keep showing only their blurb.

alter table public.events
  add column description text not null default '',
  add constraint events_description_length check (char_length(description) <= 4000);

comment on column public.events.description is
  'Long description (Platus aprašymas), shown in the session details popup below the short blurb; '''' = none.';
