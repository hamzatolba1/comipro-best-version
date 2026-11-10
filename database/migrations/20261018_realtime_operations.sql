begin;

-- A database owner may bootstrap the first administrator without disabling the role guard.
-- PostgREST sessions (including service_role) are not database-owner sessions.
create or replace function public.prevent_client_role_changes() returns trigger
language plpgsql security definer set search_path=public,pg_temp as $$
declare owner_session boolean := session_user in ('postgres','supabase_admin')
  and coalesce(current_setting('role',true),'none') in ('none','postgres','supabase_admin');
begin
  if (old.role is distinct from new.role or old.blocked is distinct from new.blocked)
    and not owner_session and not public.is_admin(auth.uid()) then
    raise exception 'Only admins can change user roles or block users' using errcode='42501';
  end if;
  new.updated_at=now();
  return new;
end $$;

alter table public.messages add column if not exists request_key uuid;
create unique index if not exists messages_sender_request_idx on public.messages(sender_id,request_key) where request_key is not null;
create index if not exists messages_history_idx on public.messages(order_id,created_at desc,id desc);
create index if not exists messages_unread_idx on public.messages(order_id,sender_id) where not read;
create index if not exists order_events_history_idx on public.order_events(order_id,created_at desc);
create index if not exists profiles_directory_idx on public.profiles(role,created_at desc,id);

create or replace function public.can_message_order(target uuid) returns boolean
language sql stable security definer set search_path=public,pg_temp as $$
  select public.account_enabled(auth.uid()) and exists(
    select 1 from public.orders o left join public.services s on s.id=o.service_id
    where o.id=target and (o.user_id=auth.uid() or s.user_id=auth.uid() or public.is_admin())
  );
$$;
revoke all on function public.can_message_order(uuid) from public;
grant execute on function public.can_message_order(uuid) to authenticated;

create or replace function public.send_order_message(target uuid,content text,retry_key uuid) returns public.messages
language plpgsql security definer set search_path=public,pg_temp as $$
declare saved public.messages;
begin
  if not public.can_message_order(target) then raise exception 'conversation_forbidden' using errcode='42501'; end if;
  if retry_key is null or content is null or length(trim(content)) not between 1 and 5000 then
    raise exception 'invalid_message' using errcode='22023';
  end if;
  insert into public.messages(order_id,sender_id,body,read,request_key)
    values(target,auth.uid(),trim(content),false,retry_key)
    on conflict(sender_id,request_key) where request_key is not null do nothing returning * into saved;
  if saved.id is null then
    select * into saved from public.messages where sender_id=auth.uid() and request_key=retry_key;
    if saved.order_id is distinct from target or saved.body is distinct from trim(content) then
      raise exception 'message_conflict' using errcode='23505';
    end if;
    return saved;
  end if;
  return saved;
end $$;
revoke all on function public.send_order_message(uuid,text,uuid) from public;
grant execute on function public.send_order_message(uuid,text,uuid) to authenticated;
-- Keep the older client's INSERT/read-column contract; validate it at the database boundary too.
create or replace function public.guard_message_insert() returns trigger
language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if auth.uid() is not null and
    (new.sender_id is distinct from auth.uid() or not public.can_message_order(new.order_id)) then
    raise exception 'conversation_forbidden' using errcode='42501';
  end if;
  if new.body is null or length(trim(new.body)) not between 1 and 5000 then
    raise exception 'invalid_message' using errcode='22023';
  end if;
  new.body=trim(new.body); new.created_at=clock_timestamp(); new.read=false;
  return new;
end $$;
revoke all on function public.guard_message_insert() from public;
drop trigger if exists guard_message_insert on public.messages;
create trigger guard_message_insert before insert on public.messages for each row execute function public.guard_message_insert();

create or replace function public.notify_order_message() returns trigger
language plpgsql security definer set search_path=public,pg_temp as $$
declare owner_id uuid; admin_sender boolean;
begin
  -- Order creation already emits its own notices; do not re-notify for the nested welcome insert.
  if pg_trigger_depth()>1 then return new; end if;
  select user_id into owner_id from public.orders where id=new.order_id;
  admin_sender=public.is_admin(new.sender_id);
  insert into public.notifications(user_id,audience,type,title,body,href,metadata)
    values(case when admin_sender then owner_id else null end,
      case when admin_sender then 'client' else 'admin' end,
      'order_message','New order message','A new message is available in your conversation.',
      case when admin_sender then '/dashboard/messages?order=' else '/admin/messages?order=' end || new.order_id::text,
      jsonb_build_object('order_id',new.order_id,'message_id',new.id));
  return new;
end $$;
revoke all on function public.notify_order_message() from public;
drop trigger if exists notify_order_message on public.messages;
create trigger notify_order_message after insert on public.messages for each row execute function public.notify_order_message();

drop policy if exists "users can mark order messages read" on public.messages;
create policy "users can mark order messages read" on public.messages for update to authenticated
  using (sender_id<>auth.uid() and public.can_message_order(order_id))
  with check (sender_id<>auth.uid() and public.can_message_order(order_id));

create or replace function public.mark_order_messages_read(target uuid,through_id uuid) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
declare cutoff public.messages;
begin
  if not public.can_message_order(target) then raise exception 'conversation_forbidden' using errcode='42501'; end if;
  select * into cutoff from public.messages where id=through_id and order_id=target;
  if not found then raise exception 'invalid_message' using errcode='22023'; end if;
  update public.messages m set read=true where m.order_id=target and not m.read
    and (m.created_at,m.id) <= (cutoff.created_at,cutoff.id)
    and case when public.is_admin() then not public.is_admin(m.sender_id) else m.sender_id<>auth.uid() end;
end $$;
revoke all on function public.mark_order_messages_read(uuid,uuid) from public;
grant execute on function public.mark_order_messages_read(uuid,uuid) to authenticated;

create or replace function public.order_unread_counts(targets uuid[]) returns table(order_id uuid,unread bigint)
language sql stable security definer set search_path=public,pg_temp as $$
  select m.order_id,count(*) from public.messages m
  where cardinality(targets)<=100 and m.order_id=any(targets) and not m.read
    and public.can_message_order(m.order_id)
    and case when public.is_admin() then not public.is_admin(m.sender_id) else m.sender_id<>auth.uid() end
  group by m.order_id;
$$;
revoke all on function public.order_unread_counts(uuid[]) from public;
grant execute on function public.order_unread_counts(uuid[]) to authenticated;

-- Do not create a second publication or include DELETE events/private row replicas.
do $$
declare entity text;
begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime') then
    foreach entity in array array['orders','order_events','messages','notifications'] loop
      if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=entity) then
        execute format('alter publication supabase_realtime add table public.%I',entity);
      end if;
    end loop;
  end if;
end $$;
commit;
