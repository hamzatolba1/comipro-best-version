begin;

-- Only an explicitly broad administrator retains legacy, platform-wide authority.
-- Module-only admins use has_permission(), never their role name alone.
create or replace function public.is_admin(user_id uuid default auth.uid()) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.profiles p where p.id=user_id and not p.blocked and (
    p.role='super_admin' or (p.role='admin' and exists(select 1 from public.account_permissions g where g.user_id=p.id and g.permission='platform.manage'))));
$$;

create or replace function public.clear_departing_admin_permissions() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if old.role='admin' and new.role<>'admin' then delete from public.account_permissions where user_id=new.id; end if;
  return new;
end $$;
revoke all on function public.clear_departing_admin_permissions() from public;
drop trigger if exists clear_departing_admin_permissions on public.profiles;
create trigger clear_departing_admin_permissions after update of role on public.profiles for each row execute function public.clear_departing_admin_permissions();

alter table public.recruitment_applications add column if not exists language text not null default 'fr' check(language in ('fr','ar'));
create or replace function public.submit_recruitment_application(submission_hash_value text,payload_hash_value text,details jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid; existing_hash text;
begin
  if details->>'consent' is distinct from 'true' then raise exception 'consent_required' using errcode='22023'; end if;
  insert into public.recruitment_applications(submission_hash,payload_hash,full_name,phone,email,city,category,experience,motivation,language,consent_version,consent_text)
  values(submission_hash_value,payload_hash_value,details->>'full_name',details->>'phone',coalesce(details->>'email',''),details->>'city',details->>'category',coalesce(details->>'experience',''),coalesce(details->>'motivation',''),coalesce(details->>'language','fr'),details->>'consent_version',details->>'consent_text')
  on conflict(submission_hash) do nothing returning id into result;
  if result is null then
    select id,payload_hash into result,existing_hash from public.recruitment_applications where submission_hash=submission_hash_value;
    if existing_hash is distinct from payload_hash_value then raise exception 'submission_conflict' using errcode='23505'; end if;
  else insert into public.recruitment_application_history(application_id,new_status) values(result,'new'); end if;
  return result;
end $$;

do $$begin
  if not exists(select 1 from pg_constraint where conname='membership_number_required' and conrelid='public.recruitment_members'::regclass) then
    alter table public.recruitment_members add constraint membership_number_required check(membership_number is not null) not valid;
  end if;
end $$;

create or replace function public.recruitment_active(member uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.recruitment_members m join public.profiles p on p.id=m.user_id join auth.users u on u.id=m.user_id
    where m.user_id=member and m.status='active' and m.membership_number is not null and not p.blocked and u.email_confirmed_at is not null);
$$;

create or replace function public.recruitment_register_from_auth() returns trigger
language plpgsql security definer set search_path='' as $$
declare application jsonb:=new.raw_user_meta_data->'recruitment';
begin
  if application is not null then
    if not public.portal_registration_enabled() or not public.portal_accepts_applications() then raise exception 'portal_closed' using errcode='42501'; end if;
    if nullif(upper(application->>'membership_number'),'') is null then raise exception 'membership_number_required' using errcode='23514'; end if;
    insert into public.recruitment_members(user_id,full_name,username,city,phone,email,membership_number,language,status)
    values(new.id,application->>'full_name',lower(application->>'username'),application->>'city',application->>'phone',lower(new.email),upper(application->>'membership_number'),coalesce(application->>'language','fr'),'pending');
    insert into public.recruitment_email_outbox(member_id,kind) values(new.id,'registration');
  end if;
  return new;
end $$;

create or replace function public.recruitment_apply(application jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare previous public.recruitment_members;
begin
  if auth.uid() is null or not public.account_enabled(auth.uid()) then raise exception 'access_denied' using errcode='42501'; end if;
  if nullif(upper(application->>'membership_number'),'') is null then raise exception 'membership_number_required' using errcode='23514'; end if;
  perform pg_advisory_xact_lock(hashtextextended('membership:'||auth.uid()::text,0));
  select * into previous from public.recruitment_members where user_id=auth.uid() for update;
  if found then
    if (previous.full_name,previous.username,previous.city,previous.phone,previous.membership_number,previous.language)
      is distinct from (application->>'full_name',lower(application->>'username'),application->>'city',application->>'phone',upper(application->>'membership_number'),coalesce(application->>'language','fr'))
    then raise exception 'membership_conflict' using errcode='23505'; end if;
    return;
  end if;
  if not public.portal_registration_enabled() or not public.portal_accepts_applications() then raise exception 'portal_closed' using errcode='42501'; end if;
  insert into public.recruitment_members(user_id,full_name,username,city,phone,email,membership_number,language,status)
    select auth.uid(),application->>'full_name',lower(application->>'username'),application->>'city',application->>'phone',lower(u.email),upper(application->>'membership_number'),coalesce(application->>'language','fr'),'pending' from auth.users u where u.id=auth.uid();
  insert into public.recruitment_email_outbox(member_id,kind) values(auth.uid(),'registration');
end $$;

drop policy if exists recruitment_member_read on public.recruitment_members;
create policy recruitment_member_read on public.recruitment_members for select to authenticated using(
  public.has_permission('members.read') or (user_id=auth.uid() and public.account_enabled(auth.uid())));
drop policy if exists recruitment_lead_read on public.recruitment_leads;
drop policy if exists recruitment_staff_read on public.recruitment_leads;
create policy recruitment_lead_read on public.recruitment_leads for select to authenticated using(
  public.has_permission('members.read') or (member_id=auth.uid() and public.recruitment_active(auth.uid())));
drop policy if exists recruitment_lead_update on public.recruitment_leads;
drop policy if exists recruitment_staff_update on public.recruitment_leads;
drop policy if exists recruitment_write_permission on public.recruitment_leads;
create policy recruitment_lead_update on public.recruitment_leads for update to authenticated using(
  public.has_permission('members.update') or (member_id=auth.uid() and public.recruitment_active(auth.uid()))) with check(
  public.has_permission('members.update') or (member_id=auth.uid() and public.recruitment_active(auth.uid())));
drop policy if exists recruitment_audit_read on public.recruitment_audit;
create policy recruitment_audit_read on public.recruitment_audit for select to authenticated using(public.has_permission('members.read'));

-- The unfinished opportunities application foundation is also membership data, not career candidatures.
drop policy if exists portal_applications_staff_read on public.portal_applications;
create policy portal_applications_staff_read on public.portal_applications for select to authenticated using(public.has_permission('members.read'));
drop policy if exists portal_history_read on public.portal_application_history;
create policy portal_history_read on public.portal_application_history for select to authenticated using(public.has_permission('members.read'));

create or replace function public.review_portal_application(target uuid,expected text,decision text,reply text,notes text) returns void
language plpgsql security definer set search_path='' as $$
declare item public.portal_applications;
begin
  if not public.has_permission('members.update') then raise exception 'access_denied' using errcode='42501'; end if;
  if decision not in ('pending','reviewing','information_requested','approved','rejected') or length(reply)>2000 or length(notes)>5000 or reply is null or notes is null then raise exception 'invalid_review' using errcode='22023'; end if;
  select * into item from public.portal_applications where id=target for update;
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  if item.status is distinct from expected then raise exception 'status_conflict' using errcode='40001'; end if;
  if item.claimed_by is not null and item.status is distinct from decision then raise exception 'use_member_management' using errcode='23514'; end if;
  if item.status=decision and item.public_reply=reply and item.internal_notes=notes then return; end if;
  update public.portal_applications set status=decision,public_reply=reply,internal_notes=notes,updated_at=now() where id=target;
  insert into public.portal_application_history(application_id,actor_id,old_status,new_status) values(target,auth.uid(),item.status,decision);
  insert into public.admin_activity_logs(admin_id,action,entity_type,entity_id,metadata) values(auth.uid(),'portal.application_review','portal_application',target::text,jsonb_build_object('previous',item.status,'status',decision));
  if item.status is distinct from decision or item.public_reply is distinct from reply then insert into public.recruitment_email_outbox(application_id,kind) values(target,'application_review'); end if;
end $$;

create or replace function public.recruitment_review(member uuid,decision text,note text) returns void
language plpgsql security definer set search_path='' as $$
declare previous public.recruitment_members;
begin
  if not public.has_permission('members.update') then raise exception 'access_denied' using errcode='42501'; end if;
  if decision is null or decision not in ('active','rejected','suspended','pending') or note is null or length(note) not between 3 and 2000 then raise exception 'invalid_decision' using errcode='22023'; end if;
  select * into previous from public.recruitment_members where user_id=member for update;
  if not found then raise exception 'member_not_found' using errcode='P0002'; end if;
  if decision='active' and (previous.membership_number is null or not exists(select 1 from auth.users where id=member and email_confirmed_at is not null)) then raise exception 'verified_membership_required' using errcode='23514'; end if;
  if previous.status=decision and previous.decision_note=note then return; end if;
  update public.recruitment_members set status=decision,reviewed_by=auth.uid(),reviewed_at=now(),decision_note=note,
    approved_at=case when decision='active' then coalesce(approved_at,now()) else approved_at end where user_id=member;
  insert into public.recruitment_audit(actor_id,action,entity_id,metadata) values(auth.uid(),'member.'||decision,member,jsonb_build_object('previous',previous.status,'note',note));
  if decision='active' and previous.status<>'active' then insert into public.recruitment_email_outbox(member_id,kind) values(member,'approved'); end if;
end $$;

-- The earlier, unfinished portal foundation must not bypass this manual-membership policy.
create or replace function public.claim_portal_application(claim text) returns uuid
language plpgsql security definer set search_path='' as $$
declare item public.portal_applications; verified_email text; reviewer uuid;
begin
  if auth.uid() is null or not public.account_enabled(auth.uid()) then raise exception 'access_denied' using errcode='42501'; end if;
  if not public.portal_registration_enabled() then raise exception 'portal_closed' using errcode='42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended('membership:'||auth.uid()::text,0));
  select lower(email) into verified_email from auth.users where id=auth.uid() and email_confirmed_at is not null;
  select * into item from public.portal_applications where claim_hash=claim for update;
  if not found or item.email is distinct from verified_email then raise exception 'verified_account_required' using errcode='42501'; end if;
  if item.status<>'approved' then raise exception 'approval_required' using errcode='42501'; end if;
  if item.claimed_by=auth.uid() then return auth.uid(); end if;
  select actor_id into reviewer from public.portal_application_history where application_id=item.id and new_status='approved' and actor_id is not null order by created_at desc limit 1;
  if reviewer is null then raise exception 'manual_review_required' using errcode='42501'; end if;
  if item.membership_number is null then raise exception 'membership_number_required' using errcode='23514'; end if;
  if item.claimed_by is not null then raise exception 'already_claimed' using errcode='23505'; end if;
  if exists(select 1 from public.recruitment_members where user_id=auth.uid()) then raise exception 'membership_exists' using errcode='23505'; end if;
  insert into public.recruitment_members(user_id,full_name,username,city,phone,email,membership_number,language,status,approved_at,reviewed_at,reviewed_by)
    values(auth.uid(),item.full_name,item.username,item.city,item.phone,item.email,item.membership_number,item.language,'active',now(),now(),reviewer);
  update public.portal_applications set claimed_by=auth.uid(),updated_at=now() where id=item.id;
  insert into public.recruitment_email_outbox(member_id,kind) values(auth.uid(),'approved');
  insert into public.admin_activity_logs(admin_id,action,entity_type,entity_id) values(auth.uid(),'portal.membership_claim','portal_application',item.id::text);
  insert into public.notifications(user_id,audience,type,title,body,href) values(auth.uid(),'client','membership_active','Membership activated','Your membership is active.','/recruitment/dashboard');
  return auth.uid();
end $$;

create or replace function public.review_membership_request(member uuid,expected text,decision text,note text) returns void
language plpgsql security definer set search_path='' as $$
declare current_status text;
begin
  if not public.has_permission('members.update') then raise exception 'access_denied' using errcode='42501'; end if;
  select status into current_status from public.recruitment_members where user_id=member for update;
  if current_status is distinct from expected then raise exception 'status_conflict' using errcode='40001'; end if;
  perform public.recruitment_review(member,decision,note);
end $$;
revoke all on function public.review_membership_request(uuid,text,text,text) from public,anon;
grant execute on function public.review_membership_request(uuid,text,text,text) to authenticated;

create or replace function public.recruitment_correct(lead uuid,correction jsonb,erase boolean default false) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not public.has_permission('members.update') then raise exception 'access_denied' using errcode='42501'; end if;
  if erase then delete from public.recruitment_leads where id=lead;
  else update public.recruitment_leads set full_name=correction->>'full_name',phone=correction->>'phone',city=correction->>'city',country=correction->>'country',email=nullif(correction->>'email','') where id=lead;
  end if;
  if not found then raise exception 'lead_not_found' using errcode='P0002'; end if;
  insert into public.recruitment_audit(actor_id,action,entity_id) values(auth.uid(),case when erase then 'lead.erase' else 'lead.correct' end,lead);
end $$;
create or replace function public.recruitment_record_export() returns void
language plpgsql security definer set search_path='' as $$
begin
  if not public.has_permission('members.read') and not public.recruitment_active(auth.uid()) then raise exception 'access_denied' using errcode='42501'; end if;
  insert into public.recruitment_audit(actor_id,action) values(auth.uid(),'leads.export');
end $$;

notify pgrst,'reload schema';
commit;
