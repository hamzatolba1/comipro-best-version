begin;

alter table public.profiles add column if not exists recruitment_can_update boolean not null default false;
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check(role in ('client','recruitment_manager','admin','super_admin'));

create or replace function public.is_admin(user_id uuid default auth.uid()) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.profiles where id=user_id and role in ('admin','super_admin') and not blocked);
$$;
create or replace function public.is_super_admin(account uuid default auth.uid()) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.profiles where id=account and role='super_admin' and not blocked);
$$;
create or replace function public.can_read_recruitment() returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.profiles where id=auth.uid() and not blocked
    and role in ('super_admin','admin','recruitment_manager'));
$$;
create or replace function public.can_update_recruitment() returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.profiles where id=auth.uid() and not blocked
    and (role in ('super_admin','admin') or (role='recruitment_manager' and recruitment_can_update)));
$$;
revoke all on function public.is_super_admin(uuid),public.can_read_recruitment(),public.can_update_recruitment() from public;
grant execute on function public.is_super_admin(uuid),public.can_read_recruitment(),public.can_update_recruitment() to authenticated;

create or replace function public.prevent_client_role_changes() returns trigger
language plpgsql security definer set search_path='' as $$
declare
  owner_session boolean := session_user in ('postgres','supabase_admin')
    and coalesce(current_setting('role',true),'none') in ('none','postgres','supabase_admin');
  privileged_change boolean;
  auth_cascade boolean := false;
begin
  if tg_op='INSERT' then
    if not owner_session and (new.role<>'client' or new.blocked or new.recruitment_can_update) then
      raise exception 'Only admins with owner permission can assign access' using errcode='42501';
    end if;
    return new;
  end if;
  privileged_change := tg_op='DELETE';
  if tg_op='UPDATE' then
    privileged_change := old.role is distinct from new.role or old.blocked is distinct from new.blocked
      or old.recruitment_can_update is distinct from new.recruitment_can_update;
  end if;
  if privileged_change then
    -- Serialize account-access changes, including direct REST writes and cascaded deletions.
    perform pg_advisory_xact_lock(774291361);
    if tg_op='DELETE' then
      auth_cascade := not exists(select 1 from auth.users where id=old.id);
    end if;
    if not owner_session and not auth_cascade and not public.is_super_admin() then
      if tg_op<>'UPDATE' then raise exception 'Only admins with owner permission can assign access' using errcode='42501'; end if;
      if not public.is_admin() or old.role<>'client' or new.role<>old.role
        or new.recruitment_can_update is distinct from old.recruitment_can_update then
        raise exception 'Only admins with owner permission can assign access' using errcode='42501';
      end if;
    end if;
    if old.role='super_admin' and not old.blocked then
      if tg_op='DELETE' or new.role<>'super_admin' or new.blocked then
        if not exists(select 1 from public.profiles where role='super_admin' and not blocked and id<>old.id) then
          raise exception 'last_super_admin' using errcode='23514';
        end if;
      end if;
    end if;
  end if;
  if tg_op='DELETE' then return old; end if;
  if new.role<>'recruitment_manager' then new.recruitment_can_update=false; end if;
  new.updated_at=now();
  return new;
end $$;
revoke all on function public.prevent_client_role_changes() from public;
drop trigger if exists prevent_client_role_changes on public.profiles;
create trigger prevent_client_role_changes before insert or update or delete on public.profiles
  for each row execute function public.prevent_client_role_changes();

create or replace function public.change_account_access(
  target uuid, expected_role text, expected_blocked boolean, expected_recruitment_write boolean,
  next_role text, next_blocked boolean, next_recruitment_write boolean
) returns public.profiles
language plpgsql security definer set search_path='' as $$
declare account public.profiles;
begin
  if not public.is_admin() then raise exception 'access_denied' using errcode='42501'; end if;
  perform pg_advisory_xact_lock(774291361);
  select * into account from public.profiles where id=target for update;
  if not found then raise exception 'account_not_found' using errcode='P0002'; end if;
  if account.role is distinct from expected_role or account.blocked is distinct from expected_blocked
    or account.recruitment_can_update is distinct from expected_recruitment_write then
    raise exception 'access_conflict' using errcode='40001';
  end if;
  if next_role not in ('client','admin','super_admin','recruitment_manager') or next_role is null
    or next_blocked is null or next_recruitment_write is null then raise exception 'invalid_access' using errcode='22023'; end if;
  if not public.is_super_admin() and (account.role<>'client' or next_role<>account.role
    or next_recruitment_write is distinct from account.recruitment_can_update) then
    raise exception 'access_denied' using errcode='42501';
  end if;
  update public.profiles set role=next_role,blocked=next_blocked,
    recruitment_can_update=case when next_role='recruitment_manager' then next_recruitment_write else false end where id=target returning * into account;
  return account;
end $$;
revoke all on function public.change_account_access(uuid,text,boolean,boolean,text,boolean,boolean) from public;
grant execute on function public.change_account_access(uuid,text,boolean,boolean,text,boolean,boolean) to authenticated;

create or replace function public.audit_account_access() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if old.role is distinct from new.role or old.blocked is distinct from new.blocked
    or old.recruitment_can_update is distinct from new.recruitment_can_update then
    insert into public.admin_activity_logs(admin_id,action,entity_type,entity_id,metadata)
    values(auth.uid(),'user.access_update','profile',new.id::text,jsonb_build_object(
      'previous_role',old.role,'role',new.role,'blocked',new.blocked,'recruitment_can_update',new.recruitment_can_update));
  end if;
  return new;
end $$;
revoke all on function public.audit_account_access() from public;
drop trigger if exists audit_account_access on public.profiles;
create trigger audit_account_access after update on public.profiles for each row execute function public.audit_account_access();

drop policy if exists applications_admin_read on public.recruitment_applications;
create policy applications_admin_read on public.recruitment_applications for select to authenticated using(public.can_read_recruitment());
drop policy if exists applications_history_admin_read on public.recruitment_application_history;
create policy applications_history_admin_read on public.recruitment_application_history for select to authenticated using(public.can_read_recruitment());
drop policy if exists recruitment_staff_read on public.recruitment_leads;
create policy recruitment_staff_read on public.recruitment_leads for select to authenticated using(public.can_read_recruitment());
drop policy if exists recruitment_staff_update on public.recruitment_leads;
create policy recruitment_staff_update on public.recruitment_leads for update to authenticated
  using(public.can_update_recruitment()) with check(public.can_update_recruitment());
drop policy if exists recruitment_write_permission on public.recruitment_leads;
create policy recruitment_write_permission on public.recruitment_leads as restrictive for update to authenticated
  using(public.can_update_recruitment() or (public.recruitment_active(auth.uid()) and not exists(
    select 1 from public.profiles where id=auth.uid() and role='recruitment_manager')))
  with check(public.can_update_recruitment() or (public.recruitment_active(auth.uid()) and not exists(
    select 1 from public.profiles where id=auth.uid() and role='recruitment_manager')));

create or replace function public.update_recruitment_application(application_id_value uuid,expected_status_value text,status_value text,notes_value text)
returns uuid language plpgsql security definer set search_path='' as $$
declare current_row public.recruitment_applications;
begin
  if not public.can_update_recruitment() then raise exception 'unauthorized' using errcode='42501'; end if;
  if notes_value is null or length(notes_value)>5000 then raise exception 'invalid_notes' using errcode='22023'; end if;
  select * into current_row from public.recruitment_applications where id=application_id_value for update;
  if not found then raise exception 'not_found'; end if;
  if current_row.status is distinct from expected_status_value then raise exception 'status_conflict'; end if;
  update public.recruitment_applications set status=status_value,notes=notes_value,updated_at=now() where id=application_id_value;
  if current_row.status is distinct from status_value or current_row.notes is distinct from notes_value then
    insert into public.recruitment_application_history(application_id,actor_id,old_status,new_status,notes_changed)
    values(application_id_value,auth.uid(),current_row.status,status_value,current_row.notes is distinct from notes_value);
  end if;
  return application_id_value;
end $$;

create or replace function public.notify_recruitment_application() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  insert into public.notifications(audience,type,title,body,href,metadata)
  values('admin','recruitment_application','New candidature','A public candidature is ready for review.',
    '/admin/recruitment/applications',jsonb_build_object('application_id',new.id));
  return new;
end $$;
revoke all on function public.notify_recruitment_application() from public;
drop trigger if exists notify_recruitment_application on public.recruitment_applications;
create trigger notify_recruitment_application after insert on public.recruitment_applications
  for each row execute function public.notify_recruitment_application();

create index if not exists recruitment_applications_city_idx on public.recruitment_applications(city);
do $$
declare entity text;
begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime') then
    foreach entity in array array['recruitment_applications','recruitment_leads','recruitment_members','profiles'] loop
      if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=entity) then
        execute format('alter publication supabase_realtime add table public.%I',entity);
      end if;
    end loop;
  end if;
end $$;
notify pgrst,'reload schema';
commit;
