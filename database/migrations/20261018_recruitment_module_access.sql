begin;

-- Supports installing recruitment without replaying unrelated platform migrations.
do $bootstrap$ begin
  if to_regprocedure('public.account_enabled(uuid)') is null then
    execute $fn$create function public.account_enabled(account uuid) returns boolean
      language sql stable security definer set search_path = '' as $body$
      select exists(select 1 from public.profiles where id=account and not blocked);
      $body$$fn$;
    revoke all on function public.account_enabled(uuid) from public;
    grant execute on function public.account_enabled(uuid) to authenticated;
  end if;
end $bootstrap$;

revoke all on public.recruitment_settings, public.recruitment_members,
  public.recruitment_journeys, public.recruitment_leads, public.recruitment_audit,
  public.recruitment_email_outbox from anon, authenticated;
grant select on public.recruitment_settings to anon, authenticated;
grant update(content) on public.recruitment_settings to authenticated;
grant select on public.recruitment_members, public.recruitment_leads,
  public.recruitment_audit, public.recruitment_email_outbox to authenticated;
grant update(status, notes) on public.recruitment_leads to authenticated;
grant all on public.recruitment_settings, public.recruitment_members,
  public.recruitment_journeys, public.recruitment_leads, public.recruitment_audit,
  public.recruitment_email_outbox to service_role;

commit;
