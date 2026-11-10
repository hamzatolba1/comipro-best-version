begin;

-- Public signup is open, but every new member remains pending until a Super Admin approves them.
update public.recruitment_settings
set content = jsonb_set(
  coalesce(content, '{}'::jsonb),
  '{portal}',
  coalesce(content->'portal', '{}'::jsonb) || jsonb_build_object(
    'open', true,
    'accept_applications', true,
    'registration_enabled', true,
    'maintenance', false,
    'manual_approval', true,
    'privacy_contact', 'ettolbahamza2@gmail.com',
    'maintenance_message', jsonb_build_object(
      'fr', 'Les inscriptions sont ouvertes. Chaque demande est examinée et doit être approuvée par un Super Admin avant l’accès à l’espace membres.',
      'ar', 'التسجيل مفتوح. تتم مراجعة كل طلب، ولا يمكن دخول مساحة الأعضاء إلا بعد موافقة المسؤول الأعلى.'
    )
  ),
  true
), updated_at = now()
where id = true;

create or replace function public.enforce_manual_membership_approval() returns trigger
language plpgsql set search_path='' as $$
begin
  if new.content#>>'{portal,manual_approval}' is distinct from 'true' then
    raise exception 'manual_approval_required' using errcode='42501';
  end if;
  return new;
end $$;
drop trigger if exists enforce_manual_membership_approval on public.recruitment_settings;
create trigger enforce_manual_membership_approval
before insert or update of content on public.recruitment_settings
for each row execute function public.enforce_manual_membership_approval();

create or replace function public.recruitment_review(member uuid,decision text,note text) returns void
language plpgsql security definer set search_path='' as $$
declare previous public.recruitment_members;
begin
  if decision='active' then
    if not public.has_permission('portal.settings.manage') then raise exception 'access_denied' using errcode='42501'; end if;
  elsif not public.has_permission('members.update') then
    raise exception 'access_denied' using errcode='42501';
  end if;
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

create or replace function public.review_portal_application(target uuid,expected text,decision text,reply text,notes text) returns void
language plpgsql security definer set search_path='' as $$
declare item public.portal_applications;
begin
  if decision='approved' then
    if not public.has_permission('portal.settings.manage') then raise exception 'access_denied' using errcode='42501'; end if;
  elsif not public.has_permission('members.update') then
    raise exception 'access_denied' using errcode='42501';
  end if;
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

notify pgrst,'reload schema';
commit;
