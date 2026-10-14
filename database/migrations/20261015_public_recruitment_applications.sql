begin;

create table public.recruitment_applications (
  id uuid primary key default gen_random_uuid(),
  submission_hash text not null unique check(length(submission_hash)=64),
  payload_hash text not null check(length(payload_hash)=64),
  full_name text not null check(length(full_name) between 2 and 120),
  phone text not null check(phone ~ '^\+[1-9][0-9]{7,14}$'),
  email text not null default '' check(length(email)<=254),
  city text not null check(length(city) between 2 and 100),
  category text not null check(category in ('digital','field','commercial','spontaneous')),
  experience text not null default '' check(length(experience)<=4000),
  motivation text not null default '' check(length(motivation)<=4000),
  status text not null default 'new' check(status in ('new','reviewing','shortlisted','accepted','rejected')),
  notes text not null default '' check(length(notes)<=5000),
  consent_at timestamptz not null default now(),
  consent_version text not null,
  consent_text text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index recruitment_applications_created_idx on public.recruitment_applications(created_at desc,id);
create index recruitment_applications_status_idx on public.recruitment_applications(status,created_at desc);
create index recruitment_applications_category_idx on public.recruitment_applications(category,created_at desc);
create table public.recruitment_application_history (
  id bigint generated always as identity primary key,
  application_id uuid not null references public.recruitment_applications(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  old_status text, new_status text not null,
  notes_changed boolean not null default false,
  created_at timestamptz not null default now()
);
create index recruitment_application_history_parent_idx on public.recruitment_application_history(application_id,created_at desc);
alter table public.recruitment_applications enable row level security;
alter table public.recruitment_application_history enable row level security;
revoke all on public.recruitment_applications, public.recruitment_application_history from anon,authenticated;
grant select on public.recruitment_applications,public.recruitment_application_history to authenticated;
create policy applications_admin_read on public.recruitment_applications for select to authenticated using(public.is_admin(auth.uid()) and public.account_enabled(auth.uid()));
create policy applications_history_admin_read on public.recruitment_application_history for select to authenticated using(public.is_admin(auth.uid()) and public.account_enabled(auth.uid()));

create function public.submit_recruitment_application(submission_hash_value text,payload_hash_value text,details jsonb)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare result uuid; existing_hash text;
begin
  if details->>'consent' is distinct from 'true' then raise exception 'consent_required'; end if;
  insert into public.recruitment_applications(submission_hash,payload_hash,full_name,phone,email,city,category,experience,motivation,consent_version,consent_text)
  values(submission_hash_value,payload_hash_value,details->>'full_name',details->>'phone',coalesce(details->>'email',''),details->>'city',details->>'category',coalesce(details->>'experience',''),coalesce(details->>'motivation',''),details->>'consent_version',details->>'consent_text')
  on conflict(submission_hash) do nothing returning id into result;
  if result is null then
    select id,payload_hash into result,existing_hash from public.recruitment_applications where submission_hash=submission_hash_value;
    if existing_hash is distinct from payload_hash_value then raise exception 'submission_conflict'; end if;
  else
    insert into public.recruitment_application_history(application_id,new_status) values(result,'new');
  end if;
  return result;
end $$;
revoke all on function public.submit_recruitment_application(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.submit_recruitment_application(text,text,jsonb) to service_role;

create function public.update_recruitment_application(application_id_value uuid,expected_status_value text,status_value text,notes_value text)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare current_row public.recruitment_applications;
begin
  if not public.is_admin(auth.uid()) or not public.account_enabled(auth.uid()) then raise exception 'unauthorized'; end if;
  select * into current_row from public.recruitment_applications where id=application_id_value for update;
  if current_row.id is null then raise exception 'not_found'; end if;
  if current_row.status is distinct from expected_status_value then raise exception 'status_conflict'; end if;
  update public.recruitment_applications set status=status_value,notes=notes_value,updated_at=now() where id=application_id_value;
  if current_row.status is distinct from status_value or current_row.notes is distinct from notes_value then
    insert into public.recruitment_application_history(application_id,actor_id,old_status,new_status,notes_changed)
    values(application_id_value,auth.uid(),current_row.status,status_value,current_row.notes is distinct from notes_value);
  end if;
  return application_id_value;
end $$;
revoke all on function public.update_recruitment_application(uuid,text,text,text) from public,anon;
grant execute on function public.update_recruitment_application(uuid,text,text,text) to authenticated;
commit;
