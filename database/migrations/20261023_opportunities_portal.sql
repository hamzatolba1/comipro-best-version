begin;

create table if not exists public.account_permissions (
  user_id uuid not null references public.profiles(id) on delete cascade,
  permission text not null check(permission in ('platform.manage','overview.read','orders.manage','customers.read','messages.manage','services.manage','accounts.manage','recruitment.read','recruitment.update','members.read','members.update','opportunities.manage','portal.settings.manage','email.manage','notifications.manage','uploads.manage','analytics.read','audit.read','system.read')),
  granted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(), primary key(user_id,permission)
);
alter table public.account_permissions enable row level security;
revoke all on public.account_permissions from public,anon,authenticated;
grant select on public.account_permissions to authenticated;
grant all on public.account_permissions to service_role;
drop policy if exists account_permissions_read on public.account_permissions;
create policy account_permissions_read on public.account_permissions for select to authenticated using(user_id=auth.uid() or public.is_super_admin());

-- Seed legacy access once, never on a repeat migration after an intentionally narrower grant.
create table if not exists public.platform_migration_log(version text primary key,applied_at timestamptz not null default now());
alter table public.platform_migration_log enable row level security;
revoke all on public.platform_migration_log from public,anon,authenticated;
with first_install as (insert into public.platform_migration_log(version) values('20261023_legacy_admin_permissions') on conflict do nothing returning version)
insert into public.account_permissions(user_id,permission)
select id,'platform.manage' from public.profiles where role='admin' and exists(select 1 from first_install) on conflict do nothing;

create or replace function public.has_permission(requested text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.profiles p where p.id=auth.uid() and not p.blocked and (
    p.role='super_admin' or (p.role='recruitment_manager' and (requested='recruitment.read' or (requested='recruitment.update' and p.recruitment_can_update)))
    or (p.role='admin' and exists(select 1 from public.account_permissions g where g.user_id=p.id
      and (g.permission=requested or (g.permission='platform.manage' and requested not in ('portal.settings.manage','system.read')))))));
$$;
revoke all on function public.has_permission(text) from public;
grant execute on function public.has_permission(text) to anon,authenticated;
create or replace function public.my_permissions() returns setof text
language sql stable security definer set search_path='' as $$
  select v from unnest(array['platform.manage','overview.read','orders.manage','customers.read','messages.manage','services.manage','accounts.manage','recruitment.read','recruitment.update','members.read','members.update','opportunities.manage','portal.settings.manage','email.manage','notifications.manage','uploads.manage','analytics.read','audit.read','system.read']) v where public.has_permission(v);
$$;
revoke all on function public.my_permissions() from public;
grant execute on function public.my_permissions() to authenticated;

create or replace function public.set_account_permissions(target uuid,expected text[],desired text[]) returns void
language plpgsql security definer set search_path='' as $$
declare current_grants text[];
begin
  if not public.is_super_admin() then raise exception 'access_denied' using errcode='42501'; end if;
  perform pg_advisory_xact_lock(774291361);
  if not exists(select 1 from public.profiles where id=target and role='admin') then raise exception 'admin_required' using errcode='22023'; end if;
  select coalesce(array_agg(permission order by permission),'{}') into current_grants from public.account_permissions where user_id=target;
  if current_grants is distinct from array(select distinct v from unnest(expected) v order by v) then raise exception 'access_conflict' using errcode='40001'; end if;
  delete from public.account_permissions where user_id=target;
  insert into public.account_permissions(user_id,permission,granted_by) select target,v,auth.uid() from (select distinct unnest(desired) v) p;
  update public.profiles set updated_at=now() where id=target;
  insert into public.admin_activity_logs(admin_id,action,entity_type,entity_id,metadata)
  values(auth.uid(),'user.permissions_update','profile',target::text,jsonb_build_object('permissions',desired));
end $$;
revoke all on function public.set_account_permissions(uuid,text[],text[]) from public;
grant execute on function public.set_account_permissions(uuid,text[],text[]) to authenticated;
create or replace function public.can_read_recruitment() returns boolean language sql stable security definer set search_path='' as $$select public.has_permission('recruitment.read')$$;
create or replace function public.can_update_recruitment() returns boolean language sql stable security definer set search_path='' as $$select public.has_permission('recruitment.update')$$;

update public.recruitment_settings set content=content||jsonb_build_object('portal',jsonb_build_object(
  'open',false,'accept_applications',false,'registration_enabled',false,'maintenance',false,'manual_approval',true,
  'privacy_contact',coalesce(content->>'privacy_contact',''),
  'maintenance_message',jsonb_build_object('fr','Les nouvelles demandes sont actuellement fermées. Les membres peuvent consulter leur compte.','ar','طلبات العضوية الجديدة مغلقة حاليًا. يمكن للأعضاء الاطلاع على حساباتهم.')))
where not(content ? 'portal');

create or replace function public.portal_accepts_applications() returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.recruitment_settings where content#>>'{portal,open}'='true'
    and content#>>'{portal,accept_applications}'='true' and content#>>'{portal,maintenance}'='false');
$$;
create or replace function public.portal_registration_enabled() returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.recruitment_settings where content#>>'{portal,open}'='true' and content#>>'{portal,registration_enabled}'='true' and content#>>'{portal,maintenance}'='false');
$$;
revoke all on function public.portal_accepts_applications(),public.portal_registration_enabled() from public;
grant execute on function public.portal_accepts_applications(),public.portal_registration_enabled() to anon,authenticated,service_role;

create or replace function public.guard_portal_settings() returns trigger
language plpgsql security definer set search_path='' as $$
declare cfg jsonb:=new.content->'portal'; owner_session boolean:=session_user in ('postgres','supabase_admin') and coalesce(current_setting('role',true),'none') in ('none','postgres','supabase_admin'); k text;
begin
  if old.content->'portal' is distinct from cfg then
    if not owner_session and not public.has_permission('portal.settings.manage') then raise exception 'portal_settings_required' using errcode='42501'; end if;
    foreach k in array array['open','accept_applications','registration_enabled','maintenance','manual_approval'] loop
      if jsonb_typeof(cfg->k) is distinct from 'boolean' then raise exception 'invalid_portal_configuration' using errcode='22023'; end if;
    end loop;
    if cfg->>'open'='true' and coalesce(cfg->>'privacy_contact','') !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then raise exception 'privacy_contact_required' using errcode='22023'; end if;
    if coalesce(length(cfg#>>'{maintenance_message,fr}'),0) not between 2 and 12000 or coalesce(length(cfg#>>'{maintenance_message,ar}'),0) not between 2 and 12000 then raise exception 'invalid_maintenance_message' using errcode='22023'; end if;
    insert into public.admin_activity_logs(admin_id,action,entity_type,metadata) values(auth.uid(),'portal.settings_update','portal',jsonb_build_object('open',cfg->'open','maintenance',cfg->'maintenance','manual_approval',cfg->'manual_approval'));
  end if;
  return new;
end $$;
drop trigger if exists guard_portal_settings on public.recruitment_settings;
create trigger guard_portal_settings before update on public.recruitment_settings for each row execute function public.guard_portal_settings();
create or replace function public.save_portal_configuration(expected timestamptz,cfg jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare current_row public.recruitment_settings;
begin
  if not public.has_permission('portal.settings.manage') then raise exception 'access_denied' using errcode='42501'; end if;
  select * into current_row from public.recruitment_settings where id=true for update;
  if current_row.updated_at is distinct from expected then raise exception 'configuration_conflict' using errcode='40001'; end if;
  update public.recruitment_settings set content=jsonb_set(content,'{portal}',cfg),updated_at=now() where id=true;
end $$;
revoke all on function public.save_portal_configuration(timestamptz,jsonb) from public;
grant execute on function public.save_portal_configuration(timestamptz,jsonb) to authenticated;

-- Referral editing must not overwrite newer portal configuration sent by another administrator.
create or replace function public.save_referral_configuration(payload jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare current_content jsonb;
begin
  if not public.has_permission('opportunities.manage') then raise exception 'access_denied' using errcode='42501'; end if;
  if payload is null or jsonb_typeof(payload) <> 'object' or payload ? 'portal' then raise exception 'invalid_settings' using errcode='22023'; end if;
  select content into current_content from public.recruitment_settings where id=true for update;
  update public.recruitment_settings set content=payload||jsonb_build_object('portal',current_content->'portal'),updated_at=now() where id=true;
end $$;
revoke all on function public.save_referral_configuration(jsonb) from public;
grant execute on function public.save_referral_configuration(jsonb) to authenticated;

create table if not exists public.portal_applications (
  id uuid primary key default gen_random_uuid(), submission_hash text not null unique check(submission_hash ~ '^[a-f0-9]{64}$'),
  claim_hash text not null unique check(claim_hash ~ '^[a-f0-9]{64}$'), payload_hash text not null,
  full_name text not null check(length(full_name) between 2 and 120), email text not null check(email=lower(email) and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  phone text not null check(phone ~ '^\+[1-9][0-9]{7,14}$'), city text not null check(length(city) between 2 and 100),country text not null check(length(country) between 2 and 100),
  username text not null check(username ~ '^[a-z][a-z0-9_]{2,29}$'),membership_number text,
  message text not null default '' check(length(message)<=4000),language text not null check(language in ('fr','ar')),
  status text not null default 'pending' check(status in ('pending','reviewing','information_requested','approved','rejected')),
  public_reply text not null default '' check(length(public_reply)<=2000),internal_notes text not null default '' check(length(internal_notes)<=5000),
  claimed_by uuid references auth.users(id) on delete set null,consent_at timestamptz not null default now(),consent_version text not null,
  created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create index if not exists portal_applications_status_date on public.portal_applications(status,created_at desc);
create index if not exists portal_applications_email on public.portal_applications(email);
alter table public.portal_applications enable row level security;
revoke all on public.portal_applications from public,anon,authenticated;
grant select on public.portal_applications to authenticated;
grant all on public.portal_applications to service_role;
drop policy if exists portal_applications_staff_read on public.portal_applications;
create policy portal_applications_staff_read on public.portal_applications for select to authenticated using(public.has_permission('recruitment.read'));

create table if not exists public.portal_application_history (
  id uuid primary key default gen_random_uuid(),application_id uuid not null references public.portal_applications(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,old_status text,new_status text not null,created_at timestamptz not null default now()
);
alter table public.portal_application_history enable row level security;
revoke all on public.portal_application_history from public,anon,authenticated;
grant select on public.portal_application_history to authenticated;
grant all on public.portal_application_history to service_role;
drop policy if exists portal_history_read on public.portal_application_history;
create policy portal_history_read on public.portal_application_history for select to authenticated using(public.has_permission('recruitment.read'));

alter table public.recruitment_members alter column membership_number drop not null;
alter table public.recruitment_email_outbox alter column member_id drop not null;
alter table public.recruitment_email_outbox add column if not exists application_id uuid references public.portal_applications(id) on delete cascade;
alter table public.recruitment_email_outbox add column if not exists provider_id text;
alter table public.recruitment_email_outbox add column if not exists delivery_status text not null default 'pending';
alter table public.recruitment_email_outbox add column if not exists processing_started_at timestamptz;
alter table public.recruitment_email_outbox add column if not exists first_attempt_at timestamptz;
alter table public.recruitment_email_outbox drop constraint if exists recruitment_email_outbox_kind_check;
alter table public.recruitment_email_outbox add constraint recruitment_email_outbox_kind_check check(kind in ('registration','approved','application_received','application_review'));

create or replace function public.submit_portal_application(submission text,claim text,digest text,payload jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare reference uuid; previous_hash text; initial_status text;
begin
  select id,payload_hash into reference,previous_hash from public.portal_applications where submission_hash=submission;
  if reference is not null then
    if previous_hash is distinct from digest then raise exception 'submission_conflict' using errcode='23505'; end if;
    return reference;
  end if;
  if not public.portal_accepts_applications() then raise exception 'portal_closed' using errcode='42501'; end if;
  if payload->>'consent' is distinct from 'true' then raise exception 'consent_required' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(submission,0));
  select case when content#>>'{portal,manual_approval}'='false' then 'approved' else 'pending' end into initial_status from public.recruitment_settings where id=true;
  insert into public.portal_applications(submission_hash,claim_hash,payload_hash,full_name,email,phone,city,country,username,membership_number,message,language,status,consent_version)
  values(submission,claim,digest,payload->>'full_name',lower(payload->>'email'),payload->>'phone',payload->>'city',payload->>'country',payload->>'username',nullif(payload->>'membership_number',''),payload->>'message',payload->>'language',initial_status,'comipro-membership-2026-10-23')
  on conflict(submission_hash) do nothing returning id into reference;
  if reference is null then
    select id,payload_hash into reference,previous_hash from public.portal_applications where submission_hash=submission;
    if previous_hash is distinct from digest then raise exception 'submission_conflict' using errcode='23505'; end if;
    return reference;
  end if;
  insert into public.portal_application_history(application_id,new_status) values(reference,initial_status);
  insert into public.recruitment_email_outbox(application_id,kind) values(reference,'application_received');
  insert into public.notifications(audience,type,title,body,href,metadata) values('admin','portal_application','New membership application','A membership application is ready for review.','/admin/recruitment?tab=portal',jsonb_build_object('portal_application_id',reference));
  return reference;
end $$;
revoke all on function public.submit_portal_application(text,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.submit_portal_application(text,text,text,jsonb) to service_role;
create or replace function public.portal_application_status(claim text) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('reference',id,'status',status,'public_reply',public_reply,'created_at',created_at,'updated_at',updated_at,'claimed',claimed_by is not null)
  from public.portal_applications where claim_hash=claim;
$$;
revoke all on function public.portal_application_status(text) from public,anon,authenticated;
grant execute on function public.portal_application_status(text) to service_role;
create or replace function public.review_portal_application(target uuid,expected text,decision text,reply text,notes text) returns void
language plpgsql security definer set search_path='' as $$
declare item public.portal_applications;
begin
  if not public.has_permission('recruitment.update') then raise exception 'access_denied' using errcode='42501'; end if;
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
revoke all on function public.review_portal_application(uuid,text,text,text,text) from public;
grant execute on function public.review_portal_application(uuid,text,text,text,text) to authenticated;
create or replace function public.claim_portal_application(claim text) returns uuid
language plpgsql security definer set search_path='' as $$
declare item public.portal_applications; verified_email text;
begin
  if auth.uid() is null or not exists(select 1 from public.profiles where id=auth.uid() and not blocked) then raise exception 'access_denied' using errcode='42501'; end if;
  if not public.portal_registration_enabled() then raise exception 'portal_closed' using errcode='42501'; end if;
  select lower(email) into verified_email from auth.users where id=auth.uid() and email_confirmed_at is not null;
  select * into item from public.portal_applications where claim_hash=claim for update;
  if not found or item.email is distinct from verified_email then raise exception 'verified_account_required' using errcode='42501'; end if;
  if item.status<>'approved' then raise exception 'approval_required' using errcode='42501'; end if;
  if item.claimed_by=auth.uid() then return auth.uid(); end if;
  if item.claimed_by is not null then raise exception 'already_claimed' using errcode='23505'; end if;
  if exists(select 1 from public.recruitment_members where user_id=auth.uid()) then raise exception 'membership_exists' using errcode='23505'; end if;
  insert into public.recruitment_members(user_id,full_name,username,city,phone,email,membership_number,language,status,approved_at,reviewed_at)
  values(auth.uid(),item.full_name,item.username,item.city,item.phone,item.email,item.membership_number,item.language,'active',now(),now());
  update public.portal_applications set claimed_by=auth.uid(),updated_at=now() where id=item.id;
  insert into public.recruitment_email_outbox(member_id,kind) values(auth.uid(),'approved');
  insert into public.admin_activity_logs(admin_id,action,entity_type,entity_id) values(auth.uid(),'portal.membership_claim','portal_application',item.id::text);
  insert into public.notifications(user_id,audience,type,title,body,href) values(auth.uid(),'client','membership_active','Membership activated','Your membership is active.','/recruitment/dashboard');
  return auth.uid();
end $$;
revoke all on function public.claim_portal_application(text) from public;
grant execute on function public.claim_portal_application(text) to authenticated;

-- Guard both legacy entry points, including direct Auth metadata inserts.
create or replace function public.guard_member_registration() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.raw_user_meta_data->'recruitment' is not null and (not public.portal_registration_enabled() or not public.portal_accepts_applications()) then raise exception 'portal_closed' using errcode='42501'; end if;
  return new;
end $$;
drop trigger if exists guard_member_registration on auth.users;
create trigger guard_member_registration before insert on auth.users for each row execute function public.guard_member_registration();
create or replace function public.recruitment_apply(application jsonb) returns void language plpgsql security definer set search_path='' as $$
begin
  if not public.portal_registration_enabled() or not public.portal_accepts_applications() then raise exception 'portal_closed' using errcode='42501'; end if;
  if auth.uid() is null or not exists(select 1 from public.profiles where id=auth.uid() and not blocked) then raise exception 'access_denied' using errcode='42501'; end if;
  insert into public.recruitment_members(user_id,full_name,username,city,phone,email,membership_number,language)
  select auth.uid(),application->>'full_name',lower(application->>'username'),application->>'city',application->>'phone',lower(u.email),nullif(upper(application->>'membership_number'),''),coalesce(application->>'language','fr') from auth.users u where u.id=auth.uid();
  insert into public.recruitment_email_outbox(member_id,kind) values(auth.uid(),'registration');
end $$;

create table if not exists public.portal_contents (
  id uuid primary key default gen_random_uuid(),kind text not null check(kind in ('opportunity','announcement','product','resource')),
  title jsonb not null,body jsonb not null,visibility text not null check(visibility in ('public','members')),
  status text not null default 'draft' check(status in ('draft','published','archived')),
  file_path text not null default '' check(file_path='' or visibility='members'),
  created_by uuid references auth.users(id) on delete set null,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
  check(length(title->>'fr') between 2 and 12000 and length(title->>'ar') between 2 and 12000 and length(body->>'fr') between 2 and 12000 and length(body->>'ar') between 2 and 12000)
);
create index if not exists portal_contents_published on public.portal_contents(status,visibility,created_at desc);
create or replace function public.portal_member_access() returns boolean language sql stable security definer set search_path='' as $$
  select public.recruitment_active(auth.uid()) and exists(select 1 from public.recruitment_settings where content#>>'{portal,open}'='true' and content#>>'{portal,maintenance}'='false');
$$;
revoke all on function public.portal_member_access() from public;
grant execute on function public.portal_member_access() to anon,authenticated;
alter table public.portal_contents enable row level security;
revoke all on public.portal_contents from public,anon,authenticated;
grant select on public.portal_contents to anon,authenticated;
grant all on public.portal_contents to service_role;
drop policy if exists portal_content_read on public.portal_contents;
create policy portal_content_read on public.portal_contents for select to anon,authenticated using(
  public.has_permission('opportunities.manage') or (status='published' and (
    visibility='public' or public.portal_member_access())));
create or replace function public.save_portal_content(target uuid,expected timestamptz,payload jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare reference uuid;
begin
  if not public.has_permission('opportunities.manage') then raise exception 'access_denied' using errcode='42501'; end if;
  if target is null then
    insert into public.portal_contents(kind,title,body,visibility,status,file_path,created_by) values(payload->>'kind',payload->'title',payload->'body',payload->>'visibility',payload->>'status',coalesce(payload->>'file_path',''),auth.uid()) returning id into reference;
  else
    perform 1 from public.portal_contents where id=target and updated_at=expected for update;
    if not found then raise exception 'content_conflict' using errcode='40001'; end if;
    update public.portal_contents set kind=payload->>'kind',title=payload->'title',body=payload->'body',visibility=payload->>'visibility',status=payload->>'status',file_path=coalesce(payload->>'file_path',''),updated_at=now() where id=target returning id into reference;
  end if;
  insert into public.admin_activity_logs(admin_id,action,entity_type,entity_id,metadata) values(auth.uid(),'portal.content_save','portal_content',reference::text,jsonb_build_object('status',payload->>'status','visibility',payload->>'visibility'));
  return reference;
end $$;
revoke all on function public.save_portal_content(uuid,timestamptz,jsonb) from public;
grant execute on function public.save_portal_content(uuid,timestamptz,jsonb) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('portal-resources','portal-resources',false,10485760,array['application/pdf','image/png','image/jpeg','image/webp','application/zip']) on conflict(id) do nothing;
drop policy if exists portal_resource_upload on storage.objects;
create policy portal_resource_upload on storage.objects for insert to authenticated with check(bucket_id='portal-resources' and public.has_permission('opportunities.manage') and split_part(name,'/',1)=auth.uid()::text);
drop policy if exists portal_resource_read on storage.objects;
create policy portal_resource_read on storage.objects for select to authenticated using(bucket_id='portal-resources' and (public.has_permission('opportunities.manage') or (public.portal_member_access() and exists(select 1 from public.portal_contents c where c.file_path=name and c.visibility='members' and c.status='published'))));

create or replace function public.recruitment_claim_emails() returns setof public.recruitment_email_outbox
language plpgsql security definer set search_path='' as $$
begin
  return query with jobs as (
    select id from public.recruitment_email_outbox where attempts<5 and (first_attempt_at is null or first_attempt_at>now()-interval '23 hours')
      and ((status in ('pending','failed') and next_attempt_at<=now()) or (status='processing' and processing_started_at<now()-interval '5 minutes'))
      order by created_at for update skip locked limit 20
  ) update public.recruitment_email_outbox o set status='processing',attempts=attempts+1,processing_started_at=now(),first_attempt_at=coalesce(first_attempt_at,now()) from jobs where o.id=jobs.id returning o.*;
end $$;
revoke all on function public.recruitment_claim_emails() from public,anon,authenticated;
grant execute on function public.recruitment_claim_emails() to service_role;
drop policy if exists portal_email_read on public.recruitment_email_outbox;
create policy portal_email_read on public.recruitment_email_outbox for select to authenticated using(public.has_permission('email.manage'));

do $$declare entity text;begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime') then
    foreach entity in array array['portal_applications','portal_contents'] loop
      if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=entity) then execute format('alter publication supabase_realtime add table public.%I',entity); end if;
    end loop;
  end if;
end $$;
notify pgrst,'reload schema';
commit;
