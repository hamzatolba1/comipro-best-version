begin;

alter table public.recruitment_members
  drop constraint if exists recruitment_members_language_check,
  add constraint recruitment_members_language_check check (language in ('ar', 'en', 'fr'));

alter table public.recruitment_leads
  drop constraint if exists recruitment_leads_language_check,
  add constraint recruitment_leads_language_check check (language in ('ar', 'en', 'fr'));

alter table public.recruitment_applications
  drop constraint if exists recruitment_applications_language_check,
  add constraint recruitment_applications_language_check check (language in ('ar', 'en', 'fr'));

alter table public.portal_applications
  drop constraint if exists portal_applications_language_check,
  add constraint portal_applications_language_check check (language in ('ar', 'en', 'fr'));

commit;
