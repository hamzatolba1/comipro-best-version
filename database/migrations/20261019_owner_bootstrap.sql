begin;
-- Apply after the RBAC-aware application is deployed; preserve existing admin access during rollout.
update public.profiles p set role='super_admin'
where p.id='d005c4e6-fef7-42d7-92a5-02f56e4572d5' and p.role='admin' and not p.blocked
  and exists(select 1 from auth.users u where u.id=p.id and lower(u.email)='ettolbahamza2@gmail.com' and u.email_confirmed_at is not null);
notify pgrst,'reload schema';
commit;
