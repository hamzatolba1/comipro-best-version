begin;

-- Older installations created these tables before their final schema extensions.
alter table public.services add column if not exists image_url text;
alter table public.services add column if not exists updated_at timestamptz default now();

drop trigger if exists prevent_client_role_changes on public.profiles;
create trigger prevent_client_role_changes before update on public.profiles
  for each row execute function public.prevent_client_role_changes();

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path=public,pg_temp as $$
begin
  new.updated_at=now();
  return new;
end $$;
revoke all on function public.touch_updated_at() from public;
drop trigger if exists touch_service_catalog_updated_at on public.service_catalog;
create trigger touch_service_catalog_updated_at before update on public.service_catalog
  for each row execute function public.touch_updated_at();
drop trigger if exists touch_support_tickets_updated_at on public.support_tickets;
create trigger touch_support_tickets_updated_at before update on public.support_tickets
  for each row execute function public.touch_updated_at();

drop policy if exists "users can update their notifications" on public.notifications;
create policy "users can update their notifications" on public.notifications
  for update to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());

-- Privileges complement RLS; client mutations remain scoped by policies and guards.
grant select,insert,update on public.profiles,public.services,public.orders to authenticated;
grant delete on public.services to authenticated;
grant select,insert on public.messages to authenticated;
grant select on public.notifications,public.support_tickets,public.order_events,
  public.uploads,public.email_logs,public.admin_activity_logs,public.contact_submissions to authenticated;
grant select,insert,update,delete on public.service_catalog to authenticated;
grant insert on public.admin_activity_logs to authenticated;
grant update(read) on public.messages,public.notifications to authenticated;
grant select on public.services,public.service_catalog to anon;
grant all on public.contact_submissions,public.recruitment_applications,
  public.recruitment_application_history to service_role;

notify pgrst,'reload schema';
commit;
