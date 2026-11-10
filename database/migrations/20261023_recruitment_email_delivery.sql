begin;

alter table public.recruitment_email_outbox add column if not exists template_data jsonb;
alter table public.recruitment_email_outbox add column if not exists provider_payload jsonb;
alter table public.recruitment_email_outbox add column if not exists terminal boolean not null default false;
alter table public.recruitment_email_outbox add column if not exists delivery_updated_at timestamptz;
create unique index if not exists recruitment_email_provider_unique on public.recruitment_email_outbox(provider_id) where provider_id is not null;

-- An old successful HTTP request is not evidence of delivery; never resend it for tracking alone.
update public.recruitment_email_outbox set delivery_status='unknown',terminal=true,last_error=coalesce(last_error,'legacy_delivery_untracked')
where status='sent' and provider_id is null and delivery_status='pending';

create or replace function public.recruitment_email_snapshot(member uuid,application uuid,email_kind text) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('version',1,'kind',email_kind,'email',m.email,'full_name',m.full_name,'language',m.language,'status',m.status,'public_reply','')
    from public.recruitment_members m where m.user_id=member and application is null
  union all
  select jsonb_build_object('version',1,'kind',email_kind,'email',a.email,'full_name',a.full_name,'language',a.language,'status',a.status,'public_reply',a.public_reply)
    from public.portal_applications a where a.id=application and member is null;
$$;
revoke all on function public.recruitment_email_snapshot(uuid,uuid,text) from public,anon,authenticated;

-- Historical ambiguous sends have no reproducible request. Do not automatically send them again.
update public.recruitment_email_outbox set terminal=true,status='failed',delivery_status='unknown',last_error='legacy_payload_unavailable'
where attempts>0 and template_data is null and provider_payload is null and status<>'sent' and not terminal;
update public.recruitment_email_outbox set template_data=public.recruitment_email_snapshot(member_id,application_id,kind) where template_data is null;
update public.recruitment_email_outbox set terminal=true,status='failed',last_error='snapshot_unavailable' where template_data is null and status<>'sent';

create or replace function public.guard_recruitment_email_snapshot() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if tg_op='INSERT' then
    new.template_data:=public.recruitment_email_snapshot(new.member_id,new.application_id,new.kind);
    if new.template_data is null then raise exception 'snapshot_unavailable' using errcode='23514'; end if;
  else
    if (new.member_id,new.application_id,new.kind,new.template_data) is distinct from (old.member_id,old.application_id,old.kind,old.template_data)
      or (old.provider_payload is not null and new.provider_payload is distinct from old.provider_payload)
    then raise exception 'immutable_email_payload' using errcode='23514'; end if;
  end if;
  return new;
end $$;
drop trigger if exists guard_recruitment_email_snapshot on public.recruitment_email_outbox;
create trigger guard_recruitment_email_snapshot before insert or update on public.recruitment_email_outbox for each row execute function public.guard_recruitment_email_snapshot();

-- Keep message bodies/recipients private to the worker; the operational list exposes identifiers and safe diagnostics only.
revoke select on public.recruitment_email_outbox from anon,authenticated;
grant select(id,member_id,application_id,kind,status,delivery_status,attempts,terminal,last_error,created_at,sent_at,first_attempt_at,next_attempt_at,provider_id) on public.recruitment_email_outbox to authenticated;
drop policy if exists recruitment_outbox_read on public.recruitment_email_outbox;
drop policy if exists portal_email_read on public.recruitment_email_outbox;
create policy portal_email_read on public.recruitment_email_outbox for select to authenticated using(public.has_permission('email.manage'));

create table if not exists public.recruitment_email_events (
  event_id text primary key check(length(event_id) between 1 and 200),provider_id text not null check(length(provider_id) between 1 and 200),
  event_type text not null check(event_type in ('email.sent','email.delivered','email.delivery_delayed','email.bounced','email.complained','email.failed','email.suppressed')),
  occurred_at timestamptz not null,received_at timestamptz not null default now()
);
create index if not exists recruitment_email_events_provider on public.recruitment_email_events(provider_id);
alter table public.recruitment_email_events enable row level security;
revoke all on public.recruitment_email_events from public,anon,authenticated;
grant all on public.recruitment_email_events to service_role;

create or replace function public.apply_recruitment_email_events(target uuid) returns void
language plpgsql security definer set search_path='' as $$
declare event public.recruitment_email_events; delivery text;
begin
  select e.* into event from public.recruitment_email_events e join public.recruitment_email_outbox o on o.provider_id=e.provider_id where o.id=target
    order by case e.event_type when 'email.complained' then 7 when 'email.bounced' then 6 when 'email.failed' then 5 when 'email.suppressed' then 5 when 'email.delivered' then 4 when 'email.delivery_delayed' then 3 else 2 end desc,e.occurred_at desc limit 1;
  if not found then return; end if;
  delivery:=case event.event_type when 'email.delivery_delayed' then 'delayed' when 'email.suppressed' then 'failed' else split_part(event.event_type,'.',2) end;
  update public.recruitment_email_outbox set delivery_status=delivery,delivery_updated_at=event.occurred_at,terminal=true where id=target;
end $$;
revoke all on function public.apply_recruitment_email_events(uuid) from public,anon,authenticated;

create or replace function public.record_recruitment_email_event(event_id text,provider_id text,event_type text,occurred_at timestamptz) returns void
language plpgsql security definer set search_path='' as $$
declare previous public.recruitment_email_events; target uuid;
begin
  insert into public.recruitment_email_events(event_id,provider_id,event_type,occurred_at) values(event_id,provider_id,event_type,occurred_at) on conflict do nothing;
  select * into previous from public.recruitment_email_events e where e.event_id=record_recruitment_email_event.event_id;
  if (previous.provider_id,previous.event_type,previous.occurred_at) is distinct from (provider_id,event_type,occurred_at) then raise exception 'event_conflict' using errcode='23505'; end if;
  select o.id into target from public.recruitment_email_outbox o where o.provider_id=record_recruitment_email_event.provider_id for update;
  if target is not null then perform public.apply_recruitment_email_events(target); end if;
end $$;
revoke all on function public.record_recruitment_email_event(text,text,text,timestamptz) from public,anon,authenticated;
grant execute on function public.record_recruitment_email_event(text,text,text,timestamptz) to service_role;

create or replace function public.recruitment_claim_emails() returns setof public.recruitment_email_outbox
language plpgsql security definer set search_path='' as $$
begin
  update public.recruitment_email_outbox set terminal=true,status='failed',last_error='retry_window_exhausted'
    where not terminal and status in ('pending','failed','processing') and (attempts>=5 or first_attempt_at<=now()-interval '23 hours')
    and (status<>'processing' or processing_started_at<now()-interval '5 minutes');
  return query with jobs as (
    select id from public.recruitment_email_outbox where not terminal and template_data is not null and attempts<5
      and (first_attempt_at is null or first_attempt_at>now()-interval '23 hours')
      and ((status in ('pending','failed') and next_attempt_at<=now()) or (status='processing' and processing_started_at<now()-interval '5 minutes'))
      order by created_at for update skip locked limit 5
  ) update public.recruitment_email_outbox o set status='processing',attempts=attempts+1,processing_started_at=now(),first_attempt_at=coalesce(first_attempt_at,now()) from jobs where o.id=jobs.id returning o.*;
end $$;
revoke all on function public.recruitment_claim_emails() from public,anon,authenticated;
grant execute on function public.recruitment_claim_emails() to service_role;

create or replace function public.prepare_recruitment_email(target uuid,attempt integer,payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare job public.recruitment_email_outbox; recipient text;
begin
  select * into job from public.recruitment_email_outbox where id=target for update;
  if not found or job.status<>'processing' or job.attempts<>attempt or job.terminal then return null; end if;
  if job.application_id is not null then
    select email into recipient from public.portal_applications where id=job.application_id;
  else
    select lower(u.email) into recipient from auth.users u join public.profiles p on p.id=u.id join public.recruitment_members m on m.user_id=u.id
      where u.id=job.member_id and not p.blocked and lower(u.email)=lower(m.email);
  end if;
  if recipient is distinct from job.template_data->>'email' then
    update public.recruitment_email_outbox set status='failed',terminal=true,delivery_status='cancelled',last_error='recipient_changed' where id=target;
    return null;
  end if;
  if job.provider_payload is not null then return job.provider_payload; end if;
  if payload->>'to' is distinct from recipient or jsonb_typeof(payload->'html') is distinct from 'string' or length(payload->>'html')>32000
    or jsonb_typeof(payload->'subject') is distinct from 'string' or jsonb_typeof(payload->'from') is distinct from 'string'
  then raise exception 'invalid_email_payload' using errcode='22023'; end if;
  update public.recruitment_email_outbox set provider_payload=payload where id=target;
  return payload;
end $$;
revoke all on function public.prepare_recruitment_email(uuid,integer,jsonb) from public,anon,authenticated;
grant execute on function public.prepare_recruitment_email(uuid,integer,jsonb) to service_role;

create or replace function public.finish_recruitment_email(target uuid,attempt integer,accepted_id text,failure text,retryable boolean) returns boolean
language plpgsql security definer set search_path='' as $$
declare job public.recruitment_email_outbox;
begin
  select * into job from public.recruitment_email_outbox where id=target for update;
  if not found or job.status<>'processing' or job.attempts<>attempt or job.terminal then return false; end if;
  if accepted_id is not null then
    if job.provider_payload is null or length(accepted_id) not between 1 and 200 then raise exception 'invalid_acceptance' using errcode='22023'; end if;
    update public.recruitment_email_outbox set status='sent',sent_at=now(),provider_id=accepted_id,delivery_status='accepted',last_error=null,terminal=true where id=target;
    perform public.apply_recruitment_email_events(target);
  else
    if failure is null or failure !~ '^(provider_http_[0-9]{3}|provider_invalid_response|provider_unavailable|snapshot_invalid)$' then raise exception 'invalid_failure' using errcode='22023'; end if;
    update public.recruitment_email_outbox set status='failed',last_error=failure,terminal=not retryable or attempts>=5,
      delivery_status=case when retryable then 'unknown' else 'failed' end,next_attempt_at=now()+make_interval(secs=>least(3600,60*power(2,attempts))::integer) where id=target;
  end if;
  return true;
end $$;
revoke all on function public.finish_recruitment_email(uuid,integer,text,text,boolean) from public,anon,authenticated;
grant execute on function public.finish_recruitment_email(uuid,integer,text,text,boolean) to service_role;

create or replace function public.retry_recruitment_email(target uuid,expected_attempts integer) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not public.has_permission('email.manage') then raise exception 'access_denied' using errcode='42501'; end if;
  update public.recruitment_email_outbox set next_attempt_at=now() where id=target and status='failed' and not terminal and attempts=expected_attempts and attempts<5
    and (first_attempt_at is null or first_attempt_at>now()-interval '23 hours');
  if not found then raise exception 'retry_unavailable' using errcode='40001'; end if;
  insert into public.admin_activity_logs(admin_id,action,entity_type,entity_id) values(auth.uid(),'email.retry_requested','email_job',target::text);
end $$;
revoke all on function public.retry_recruitment_email(uuid,integer) from public,anon,authenticated;
grant execute on function public.retry_recruitment_email(uuid,integer) to authenticated;

notify pgrst,'reload schema';
commit;
