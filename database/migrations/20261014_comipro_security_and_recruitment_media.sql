begin;
alter table public.orders alter column status set default 'submitted';
revoke update on public.messages,public.notifications from authenticated;
grant update(read) on public.messages,public.notifications to authenticated;
create or replace function public.disabled_service_slugs() returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(slug),array[]::text[]) from public.service_catalog where not enabled;
$$;
revoke all on function public.disabled_service_slugs() from public;
grant execute on function public.disabled_service_slugs() to anon,authenticated;
drop policy if exists "user can insert their own profile" on public.profiles;
create policy "user can insert their own profile" on public.profiles for insert to authenticated
  with check(auth.uid()=id and role='client' and not blocked);

create table if not exists public.saved_services (
  user_id uuid not null references auth.users(id) on delete cascade,
  service_slug text not null check(service_slug ~ '^[a-z0-9-]{1,100}$'),
  created_at timestamptz not null default now(), primary key(user_id,service_slug)
);
alter table public.saved_services enable row level security;
drop policy if exists saved_services_owner on public.saved_services;
create policy saved_services_owner on public.saved_services for all to authenticated
  using(user_id=auth.uid()) with check(user_id=auth.uid());
grant select,insert,delete on public.saved_services to authenticated;

alter table public.support_tickets add column if not exists description text not null default '' check(char_length(description)<=5000);
alter table public.support_tickets add column if not exists reply text not null default '' check(char_length(reply)<=5000);
drop policy if exists "users can manage support tickets" on public.support_tickets;
create policy "users can manage support tickets" on public.support_tickets for all to authenticated
  using(user_id=auth.uid()) with check(user_id=auth.uid() and (order_id is null or exists(select 1 from public.orders where orders.id=order_id and orders.user_id=auth.uid())));
revoke insert,update on public.support_tickets from authenticated;
grant insert(user_id,order_id,subject,description,priority),update(subject,description,priority) on public.support_tickets to authenticated;
create or replace function public.notify_support_ticket() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications(audience,type,title,body,href,metadata)
    values('admin','support_ticket','New support ticket','A client needs support.','/admin/support',jsonb_build_object('ticket_id',new.id));
  return new;
end; $$;
revoke all on function public.notify_support_ticket() from public;
drop trigger if exists notify_support_ticket on public.support_tickets;
create trigger notify_support_ticket after insert on public.support_tickets for each row execute function public.notify_support_ticket();
create or replace function public.respond_to_support(ticket uuid, response text, state text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin(auth.uid()) then raise exception 'admin_required'; end if;
  if state not in ('open','pending','resolved','closed') or char_length(response)>5000 then raise exception 'invalid_response'; end if;
  update public.support_tickets set reply=response,status=state,updated_at=now(),last_message_at=now() where id=ticket;
  if not found then raise exception 'ticket_not_found'; end if;
  insert into public.admin_activity_logs(admin_id,action,entity_type,entity_id) values(auth.uid(),'support.reply','support_ticket',ticket::text);
  insert into public.notifications(user_id,type,title,body,href) select user_id,'support_reply','Support reply','Your support ticket has been updated.','/dashboard/support' from public.support_tickets where id=ticket;
end; $$;
revoke all on function public.respond_to_support(uuid,text,text) from public;
grant execute on function public.respond_to_support(uuid,text,text) to authenticated;

create or replace function public.account_enabled(account uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.profiles where id=account and not blocked);
$$;
revoke all on function public.account_enabled(uuid) from public;
grant execute on function public.account_enabled(uuid) to authenticated;
do $$
declare entity text;
begin
  foreach entity in array array['services','orders','messages','order_events','notifications','support_tickets','uploads','saved_services'] loop
    execute format('drop policy if exists account_must_be_enabled on public.%I',entity);
    execute format('create policy account_must_be_enabled on public.%I as restrictive for all to authenticated using (public.account_enabled(auth.uid())) with check (public.account_enabled(auth.uid()))',entity);
  end loop;
end; $$;

create or replace function public.notify_new_order() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.messages(order_id,sender_id,body)
    values(new.id,new.user_id,left('Order created for '||coalesce(new.service_title,'Service')||'. Requirements: '||coalesce(new.requirements,''),5000));
  insert into public.order_events(order_id,actor_id,event_type,to_status,note)
    values(new.id,new.user_id,'order_created',new.status,'Order submitted for review.');
  insert into public.notifications(user_id,audience,type,title,body,href,metadata)
    values(new.user_id,'client','order_created','Order created',coalesce(new.service_title,'Service')||' was submitted for review.','/dashboard/orders',jsonb_build_object('order_id',new.id,'order_reference',new.order_reference)),
    (null,'admin','new_order','New client order',coalesce(new.service_title,'Service')||' needs review.','/admin/orders',jsonb_build_object('order_id',new.id));
  return new;
end; $$;
revoke all on function public.notify_new_order() from public;
drop trigger if exists notify_new_order on public.orders;
create trigger notify_new_order after insert on public.orders for each row execute function public.notify_new_order();

drop policy if exists "anyone can create contact submissions" on public.contact_submissions;
create or replace function public.submit_contact(payload jsonb, actor uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare reference uuid;
begin
  if payload->>'consent' is distinct from 'true' or length(payload->>'name')<2 or length(payload->>'message')<10 then raise exception 'invalid_contact'; end if;
  insert into public.contact_submissions(user_id,name,email,company,subject,message,consent)
  values(actor,payload->>'name',payload->>'email',nullif(payload->>'company',''),payload->>'subject',payload->>'message',true) returning id into reference;
  insert into public.notifications(audience,type,title,body,href,metadata)
  values('admin','contact_submission','New contact message','A visitor submitted a contact request.','/admin/notifications',jsonb_build_object('contact_submission_id',reference));
  return reference;
end; $$;
revoke all on function public.submit_contact(jsonb,uuid) from public,anon,authenticated;
grant execute on function public.submit_contact(jsonb,uuid) to service_role;

create or replace function public.recruitment_sync_email() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email is distinct from old.email then
    update public.recruitment_members set email=lower(new.email) where user_id=new.id;
  end if;
  return new;
end; $$;
revoke all on function public.recruitment_sync_email() from public;
drop trigger if exists recruitment_auth_email on auth.users;
create trigger recruitment_auth_email after update of email on auth.users for each row execute function public.recruitment_sync_email();

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('recruitment-media','recruitment-media',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do nothing;
drop policy if exists recruitment_media_read on storage.objects;
drop policy if exists recruitment_media_insert on storage.objects;
drop policy if exists recruitment_media_delete on storage.objects;
create policy recruitment_media_read on storage.objects for select to anon,authenticated
  using(bucket_id='recruitment-media');
create policy recruitment_media_insert on storage.objects for insert to authenticated
  with check(bucket_id='recruitment-media' and public.is_admin(auth.uid()));
create policy recruitment_media_delete on storage.objects for delete to authenticated
  using(bucket_id='recruitment-media' and public.is_admin(auth.uid()));
commit;
