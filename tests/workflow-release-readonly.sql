begin;
set local statement_timeout='30s';

do $verify$
begin
  if (select count(*) from public.platform_migration_log where version like '20261023_%.sql:%')<>3 then
    raise exception 'release_receipts_missing';
  end if;
  if not exists(select 1 from public.profiles where lower(email)='ettolbahamza2@gmail.com' and role='super_admin' and not blocked) then
    raise exception 'owner_access_missing';
  end if;
end $verify$;

select set_config('request.jwt.claim.sub',(select id::text from public.profiles where lower(email)='ettolbahamza2@gmail.com'),true);
set local role authenticated;
do $verify$
begin
  if not public.is_super_admin() or not public.is_admin() or not public.has_permission('members.update') or not public.has_permission('recruitment.update') then
    raise exception 'owner_permission_failure';
  end if;
  perform user_id from public.recruitment_members;
  perform id from public.recruitment_applications;
end $verify$;
reset role;

select set_config('request.jwt.claim.sub',(select id::text from public.profiles where role='recruitment_manager' and not blocked limit 1),true);
set local role authenticated;
do $verify$
begin
  if not public.has_permission('recruitment.read') or public.is_admin() or public.has_permission('members.read') then
    raise exception 'reviewer_separation_failure';
  end if;
  if exists(select 1 from public.recruitment_members where user_id<>auth.uid()) or exists(select 1 from public.recruitment_leads where member_id<>auth.uid()) then
    raise exception 'reviewer_private_membership_exposure';
  end if;
end $verify$;
reset role;

select set_config('request.jwt.claim.sub','',true);
set local role anon;
do $verify$
begin
  if public.has_permission('members.read') or public.has_permission('recruitment.read') then
    raise exception 'anonymous_staff_permission';
  end if;
  begin
    perform id from public.recruitment_applications;
    raise exception 'anonymous_career_read_allowed';
  exception when insufficient_privilege then null;
  end;
end $verify$;
reset role;
rollback;
select 'read_only_role_checks_ok' as release_verification;
