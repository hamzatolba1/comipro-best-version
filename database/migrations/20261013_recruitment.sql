begin;
create extension if not exists pgcrypto;

create table public.recruitment_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 120),
  username text not null unique check (username ~ '^[a-z][a-z0-9_]{2,29}$'),
  city text not null check (char_length(city) between 2 and 100),
  phone text not null check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  email text not null unique check (email = lower(email)),
  membership_number text not null unique check (membership_number ~ '^[A-Z0-9-]{3,40}$'),
  status text not null default 'pending' check (status in ('pending','active','rejected','suspended')),
  referral_slug text not null unique default encode(gen_random_bytes(18), 'hex'),
  language text not null default 'fr' check (language in ('ar','fr')),
  created_at timestamptz not null default now(), approved_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz, decision_note text not null default ''
);
create table public.recruitment_settings (
  id boolean primary key default true check (id),
  content jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  check (coalesce(content->>'published','false') <> 'true' or
    (coalesce(length(content->>'video_url'),0) > 10 and coalesce(length(content->>'privacy_contact'),0) > 3
     and coalesce(length(content->>'consent_version'),0) > 0 and coalesce(length(content->'consent'->>'ar'),0) > 10
     and coalesce(length(content->'consent'->>'fr'),0) > 10))
);
insert into public.recruitment_settings(id) values(true);
create table public.recruitment_journeys (
  token_hash text primary key check (token_hash ~ '^[a-f0-9]{64}$'),
  member_id uuid not null references public.recruitment_members(user_id) on delete cascade,
  interest text check (interest in ('products','opportunity','both')),
  expires_at timestamptz not null default now() + interval '24 hours',
  created_at timestamptz not null default now()
);
create table public.recruitment_leads (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.recruitment_members(user_id) on delete restrict,
  submission_hash text not null unique,
  full_name text not null check (char_length(full_name) between 2 and 120),
  phone text not null check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  city text not null check (char_length(city) between 2 and 100),
  country text not null check (char_length(country) between 2 and 100),
  email text check (email is null or email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  interest text not null check (interest in ('products','opportunity','both')),
  status text not null default 'new' check (status in ('new','contacted','follow_up','joined','not_interested')),
  notes text not null default '' check (char_length(notes) <= 5000),
  duplicate_suspect boolean not null default false,
  language text not null check (language in ('ar','fr')),
  consent_at timestamptz not null default now(), consent_version text not null, consent_text text not null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.recruitment_audit (
  id uuid primary key default gen_random_uuid(), actor_id uuid references auth.users(id) on delete set null,
  action text not null, entity_id uuid, metadata jsonb not null default '{}', created_at timestamptz not null default now()
);
create table public.recruitment_email_outbox (
  id uuid primary key default gen_random_uuid(), member_id uuid not null references public.recruitment_members(user_id) on delete cascade,
  kind text not null check (kind in ('registration','approved')), status text not null default 'pending'
    check (status in ('pending','processing','sent','failed')),
  attempts integer not null default 0, last_error text, next_attempt_at timestamptz not null default now(),
  created_at timestamptz not null default now(), sent_at timestamptz
);
create index recruitment_leads_member_date on public.recruitment_leads(member_id,created_at desc);
create index recruitment_leads_phone on public.recruitment_leads(phone);
create index recruitment_leads_filters on public.recruitment_leads(interest,status,created_at desc);
create index recruitment_members_status on public.recruitment_members(status,created_at desc);
create index recruitment_journeys_expiry on public.recruitment_journeys(expires_at);
create index recruitment_email_pending on public.recruitment_email_outbox(status,next_attempt_at);

alter table public.recruitment_members enable row level security;
alter table public.recruitment_settings enable row level security;
alter table public.recruitment_journeys enable row level security;
alter table public.recruitment_leads enable row level security;
alter table public.recruitment_audit enable row level security;
alter table public.recruitment_email_outbox enable row level security;

create function public.recruitment_active(member uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.recruitment_members m join public.profiles p on p.id=m.user_id
    where m.user_id=member and m.status='active' and not p.blocked);
$$;
create policy recruitment_member_read on public.recruitment_members for select to authenticated
  using (user_id=auth.uid() or public.is_admin(auth.uid()));
create policy recruitment_settings_read on public.recruitment_settings for select to anon,authenticated using(true);
create policy recruitment_settings_admin on public.recruitment_settings for update to authenticated
  using(public.is_admin(auth.uid())) with check(public.is_admin(auth.uid()));
create policy recruitment_lead_read on public.recruitment_leads for select to authenticated
  using(public.is_admin(auth.uid()) or (member_id=auth.uid() and public.recruitment_active(auth.uid())));
create policy recruitment_lead_update on public.recruitment_leads for update to authenticated
  using(public.is_admin(auth.uid()) or (member_id=auth.uid() and public.recruitment_active(auth.uid())))
  with check(public.is_admin(auth.uid()) or (member_id=auth.uid() and public.recruitment_active(auth.uid())));
create policy recruitment_audit_read on public.recruitment_audit for select to authenticated using(public.is_admin(auth.uid()));
create policy recruitment_outbox_read on public.recruitment_email_outbox for select to authenticated using(public.is_admin(auth.uid()));

-- No direct writes to applications, journeys, attribution, consent, or outbox.
revoke all on public.recruitment_members, public.recruitment_journeys, public.recruitment_leads,
  public.recruitment_audit, public.recruitment_email_outbox, public.recruitment_settings from anon,authenticated;
grant select on public.recruitment_settings to anon,authenticated;
grant update(content) on public.recruitment_settings to authenticated;
grant select on public.recruitment_members,public.recruitment_leads,public.recruitment_audit,public.recruitment_email_outbox to authenticated;
grant update(status,notes) on public.recruitment_leads to authenticated;
grant all on public.recruitment_members,public.recruitment_journeys,public.recruitment_leads,
  public.recruitment_audit,public.recruitment_email_outbox,public.recruitment_settings to service_role;

create function public.recruitment_register_from_auth() returns trigger
language plpgsql security definer set search_path = '' as $$
declare application jsonb := new.raw_user_meta_data->'recruitment';
begin
  if application is not null then
    insert into public.recruitment_members(user_id,full_name,username,city,phone,email,membership_number,language)
    values(new.id, application->>'full_name', lower(application->>'username'), application->>'city',
      application->>'phone', lower(new.email), upper(application->>'membership_number'), coalesce(application->>'language','fr'));
    insert into public.recruitment_email_outbox(member_id,kind) values(new.id,'registration');
  end if;
  return new;
end; $$;
create trigger recruitment_auth_application after insert on auth.users for each row execute function public.recruitment_register_from_auth();

create function public.recruitment_apply(application jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'authentication_required'; end if;
  if not exists(select 1 from public.profiles where id=auth.uid() and not blocked) then raise exception 'access_denied'; end if;
  insert into public.recruitment_members(user_id,full_name,username,city,phone,email,membership_number,language)
  select auth.uid(),application->>'full_name',lower(application->>'username'),application->>'city',application->>'phone',
    lower(u.email),upper(application->>'membership_number'),coalesce(application->>'language','fr') from auth.users u where u.id=auth.uid();
  insert into public.recruitment_email_outbox(member_id,kind) values(auth.uid(),'registration');
end; $$;

create function public.recruitment_review(member uuid, decision text, note text) returns void
language plpgsql security definer set search_path = '' as $$
declare previous text;
begin
  if not public.is_admin(auth.uid()) then raise exception 'admin_required'; end if;
  if decision not in ('active','rejected','suspended','pending') or char_length(note)>2000 then raise exception 'invalid_decision'; end if;
  select status into previous from public.recruitment_members where user_id=member for update;
  if previous is null then raise exception 'member_not_found'; end if;
  update public.recruitment_members set status=decision, reviewed_by=auth.uid(), reviewed_at=now(), decision_note=note,
    approved_at=case when decision='active' then coalesce(approved_at,now()) else approved_at end where user_id=member;
  insert into public.recruitment_audit(actor_id,action,entity_id,metadata)
    values(auth.uid(),'member.'||decision,member,jsonb_build_object('previous',previous,'note',note));
  if decision='active' and previous <> 'active' then
    insert into public.recruitment_email_outbox(member_id,kind) values(member,'approved');
  end if;
end; $$;

create function public.recruitment_begin(slug text, token text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare member uuid;
begin
  select user_id into member from public.recruitment_members where referral_slug=slug and public.recruitment_active(user_id);
  if member is null then return false; end if;
  if not exists(select 1 from public.recruitment_settings where content->>'published'='true') then return false; end if;
  insert into public.recruitment_journeys(token_hash,member_id) values(token,member);
  return true;
end; $$;
create function public.recruitment_journey_info(token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('interest',j.interest,'submitted',exists(select 1 from public.recruitment_leads where submission_hash=token))
  from public.recruitment_journeys j where j.token_hash=token and j.expires_at>now() and public.recruitment_active(j.member_id);
$$;
create function public.recruitment_choose(token text, choice text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if choice not in ('products','opportunity','both') then raise exception 'invalid_interest'; end if;
  update public.recruitment_journeys set interest=choice where token_hash=token and expires_at>now()
    and public.recruitment_active(member_id) and interest is null;
  return found;
end; $$;
create function public.recruitment_submit(token text, payload jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare journey public.recruitment_journeys; content jsonb; result uuid; duplicate boolean;
begin
  select * into journey from public.recruitment_journeys where token_hash=token for update;
  if journey.token_hash is null or journey.expires_at<=now() or not public.recruitment_active(journey.member_id) then raise exception 'referral_expired'; end if;
  select id into result from public.recruitment_leads where submission_hash=token;
  if result is not null then return result; end if;
  if journey.interest is null or payload->>'consent' is distinct from 'true' then raise exception 'interest_and_consent_required'; end if;
  select s.content into content from public.recruitment_settings s where id=true;
  if content->>'published' is distinct from 'true' then raise exception 'platform_unavailable'; end if;
  perform pg_advisory_xact_lock(hashtextextended(payload->>'phone',0));
  select exists(select 1 from public.recruitment_leads where phone=payload->>'phone') into duplicate;
  insert into public.recruitment_leads(member_id,submission_hash,full_name,phone,city,country,email,interest,
    language,consent_version,consent_text,duplicate_suspect)
  values(journey.member_id,token,payload->>'full_name',payload->>'phone',payload->>'city',payload->>'country',
    nullif(payload->>'email',''),journey.interest,payload->>'language',content->>'consent_version',
    content->'consent'->>(payload->>'language'),duplicate) returning id into result;
  return result;
end; $$;

create function public.recruitment_audit_lead() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.updated_at=now();
  insert into public.recruitment_audit(actor_id,action,entity_id,metadata)
    values(auth.uid(),'lead.follow_up',new.id,jsonb_build_object('previous',old.status,'status',new.status));
  return new;
end; $$;
create trigger recruitment_lead_changes before update on public.recruitment_leads for each row execute function public.recruitment_audit_lead();
create function public.recruitment_audit_settings() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.updated_at=now();
  insert into public.recruitment_audit(actor_id,action) values(auth.uid(),'settings.update');
  return new;
end; $$;
create trigger recruitment_settings_changes before update on public.recruitment_settings for each row execute function public.recruitment_audit_settings();

create function public.recruitment_correct(lead uuid, correction jsonb, erase boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin(auth.uid()) then raise exception 'admin_required'; end if;
  if erase then
    delete from public.recruitment_leads where id=lead;
  else
    update public.recruitment_leads set full_name=correction->>'full_name', phone=correction->>'phone',
      city=correction->>'city',country=correction->>'country',email=nullif(correction->>'email','') where id=lead;
  end if;
  if not found then raise exception 'lead_not_found'; end if;
  insert into public.recruitment_audit(actor_id,action,entity_id) values(auth.uid(),case when erase then 'lead.erase' else 'lead.correct' end,lead);
end; $$;

create function public.recruitment_summary(since timestamptz, until_date timestamptz) returns jsonb
language sql stable security invoker set search_path = '' as $$
  with scope as (select * from public.recruitment_leads where created_at >= since and created_at < until_date),
  interest_counts as (select interest as label,count(*) as total from scope group by interest),
  status_counts as (select status as label,count(*) as total from scope group by status),
  city_counts as (select city as label,count(*) as total from scope group by city order by total desc limit 20),
  country_counts as (select country as label,count(*) as total from scope group by country order by total desc limit 20),
  member_counts as (select m.full_name as label,count(*) as total from scope s join public.recruitment_members m on m.user_id=s.member_id group by m.user_id,m.full_name order by total desc limit 20),
  daily_counts as (select to_char(created_at at time zone 'UTC','YYYY-MM-DD') as label,count(*) as total from scope group by label order by label)
  select jsonb_build_object('total',(select count(*) from scope),'new',(select count(*) from scope where status='new'),
    'contacted',(select count(*) from scope where status='contacted'),'follow_up',(select count(*) from scope where status='follow_up'),
    'active_members',(select count(*) from public.recruitment_members where status='active'),
    'interest',coalesce((select jsonb_agg(interest_counts) from interest_counts),'[]'),
    'status',coalesce((select jsonb_agg(status_counts) from status_counts),'[]'),
    'city',coalesce((select jsonb_agg(city_counts) from city_counts),'[]'),
    'country',coalesce((select jsonb_agg(country_counts) from country_counts),'[]'),
    'member',coalesce((select jsonb_agg(member_counts) from member_counts),'[]'),
    'daily',coalesce((select jsonb_agg(daily_counts) from daily_counts),'[]'));
$$;
create function public.recruitment_record_export() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin(auth.uid()) and not public.recruitment_active(auth.uid()) then raise exception 'access_denied'; end if;
  insert into public.recruitment_audit(actor_id,action) values(auth.uid(),'leads.export');
end; $$;
create function public.recruitment_claim_emails() returns setof public.recruitment_email_outbox
language sql security definer set search_path = '' as $$
  update public.recruitment_email_outbox set status='processing', attempts=attempts+1, next_attempt_at=now()+interval '5 minutes'
  where id in (select id from public.recruitment_email_outbox
    where status in ('pending','failed','processing') and next_attempt_at<=now() and attempts<5
    order by created_at for update skip locked limit 10) returning *;
$$;

-- Restrict every definer function explicitly; trigger functions are not callable RPCs.
revoke all on function public.recruitment_register_from_auth(),public.recruitment_audit_lead(),public.recruitment_audit_settings() from public;
revoke all on function public.recruitment_summary(timestamptz,timestamptz),public.recruitment_record_export() from public;
revoke all on function public.recruitment_claim_emails() from public,anon,authenticated;
grant execute on function public.recruitment_claim_emails() to service_role;
grant execute on function public.recruitment_summary(timestamptz,timestamptz),public.recruitment_record_export() to authenticated;
revoke all on function public.recruitment_apply(jsonb),public.recruitment_review(uuid,text,text),public.recruitment_correct(uuid,jsonb,boolean),public.recruitment_active(uuid) from public;
grant execute on function public.recruitment_apply(jsonb),public.recruitment_review(uuid,text,text),public.recruitment_correct(uuid,jsonb,boolean),public.recruitment_active(uuid) to authenticated;
grant execute on function public.recruitment_active(uuid) to service_role;
revoke all on function public.recruitment_begin(text,text),public.recruitment_journey_info(text),public.recruitment_choose(text,text),public.recruitment_submit(text,jsonb) from public;
grant execute on function public.recruitment_begin(text,text),public.recruitment_journey_info(text),public.recruitment_choose(text,text),public.recruitment_submit(text,jsonb) to service_role;
commit;
