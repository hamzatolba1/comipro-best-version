begin;
alter table public.contact_submissions add column if not exists phone text;
alter table public.contact_submissions add column if not exists country text;
alter table public.contact_submissions add column if not exists inquiry_type text;
alter table public.contact_submissions add column if not exists request_key uuid;
alter table public.contact_submissions add column if not exists request_hash text;
create unique index if not exists contact_request_key_idx on public.contact_submissions(request_key) where request_key is not null;
create index if not exists contact_status_created_idx on public.contact_submissions(status,created_at desc);
create or replace function public.submit_contact(payload jsonb, actor uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare reference uuid; retry_key uuid; payload_digest text; previous_digest text;
begin
  if payload->>'consent' is distinct from 'true' or length(payload->>'name')<2 or length(payload->>'message')<10 then raise exception 'invalid_contact'; end if;
  retry_key=nullif(payload->>'request_key','')::uuid;
  payload_digest=encode(sha256(convert_to((payload-'request_key')::text||coalesce(actor::text,''),'UTF8')),'hex');
  insert into public.contact_submissions(user_id,name,email,phone,country,inquiry_type,company,subject,message,consent,request_key,request_hash)
  values(actor,payload->>'name',payload->>'email',payload->>'phone',payload->>'country',payload->>'inquiry_type',nullif(payload->>'company',''),payload->>'subject',payload->>'message',true,retry_key,payload_digest)
    on conflict(request_key) where request_key is not null do nothing returning id into reference;
  if reference is null then
    select id,request_hash into reference,previous_digest from public.contact_submissions where request_key=retry_key;
    if previous_digest is distinct from payload_digest then raise exception 'submission_conflict' using errcode='23505'; end if;
  else
    insert into public.notifications(audience,type,title,body,href,metadata)
    values('admin','contact_submission','New contact message','A visitor submitted a contact request.','/admin/support#contact-inbox',jsonb_build_object('contact_submission_id',reference));
  end if;
  return reference;
end $$;
revoke all on function public.submit_contact(jsonb,uuid) from public,anon,authenticated;
grant execute on function public.submit_contact(jsonb,uuid) to service_role;
create or replace function public.review_contact_submission(target uuid, expected_state text, next_state text) returns public.contact_submissions
language plpgsql security definer set search_path='' as $$
declare current_row public.contact_submissions;
begin
  if not public.is_admin() then raise exception 'admin_required' using errcode='42501'; end if;
  select * into current_row from public.contact_submissions where id=target for update;
  if not found then raise exception 'not_found'; end if;
  if current_row.status is distinct from expected_state then raise exception 'status_conflict' using errcode='40001'; end if;
  update public.contact_submissions set status=next_state where id=target returning * into current_row;
  insert into public.admin_activity_logs(admin_id,action,entity_type,entity_id,metadata)
  values(auth.uid(),'contact.status_update','contact',target::text,jsonb_build_object('from',expected_state,'to',next_state));
  return current_row;
end $$;
revoke all on function public.review_contact_submission(uuid,text,text) from public;
grant execute on function public.review_contact_submission(uuid,text,text) to authenticated;
create or replace function public.admin_order_status_counts() returns table(status text,total bigint)
language plpgsql stable security definer set search_path='' as $$
begin
  if not public.is_admin() then raise exception 'admin_required' using errcode='42501'; end if;
  return query select o.status,count(*) from public.orders o group by o.status;
end $$;
revoke all on function public.admin_order_status_counts() from public;
grant execute on function public.admin_order_status_counts() to authenticated;
do $$
begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime') and not exists(
    select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='contact_submissions') then
    alter publication supabase_realtime add table public.contact_submissions;
  end if;
end $$;
notify pgrst,'reload schema';
commit;
