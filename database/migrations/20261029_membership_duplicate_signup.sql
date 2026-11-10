begin;

create or replace function public.recruitment_register_from_auth() returns trigger
language plpgsql security definer set search_path='' as $$
declare
  application jsonb := new.raw_user_meta_data->'recruitment';
  requested_number text;
begin
  if application is not null then
    if not public.portal_registration_enabled() or not public.portal_accepts_applications() then
      raise exception 'portal_closed' using errcode='42501';
    end if;

    requested_number := nullif(upper(btrim(application->>'membership_number')), '');
    if requested_number is not null then
      perform pg_advisory_xact_lock(hashtextextended('membership-number:' || requested_number, 0));
      if exists (
        select 1 from public.recruitment_members where membership_number = requested_number
      ) then
        requested_number := null;
      end if;
    end if;

    insert into public.recruitment_members(
      user_id,full_name,username,city,phone,email,membership_number,language,status
    ) values (
      new.id,
      application->>'full_name',
      lower(application->>'username'),
      application->>'city',
      application->>'phone',
      lower(new.email),
      requested_number,
      coalesce(application->>'language','fr'),
      'pending'
    );
    insert into public.recruitment_email_outbox(member_id,kind) values(new.id,'registration');
  end if;
  return new;
end $$;

create or replace function public.recruitment_apply(application jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  previous public.recruitment_members;
  requested_number text;
begin
  if auth.uid() is null or not public.account_enabled(auth.uid()) then
    raise exception 'access_denied' using errcode='42501';
  end if;

  requested_number := nullif(upper(btrim(application->>'membership_number')), '');
  if requested_number is not null and requested_number !~ '^[A-Z0-9-]{3,40}$' then
    raise exception 'invalid_membership_number' using errcode='22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('membership:' || auth.uid()::text, 0));
  select * into previous from public.recruitment_members where user_id=auth.uid() for update;
  if found then
    if (previous.full_name,previous.username,previous.city,previous.phone,previous.language)
      is distinct from (application->>'full_name',lower(application->>'username'),application->>'city',application->>'phone',coalesce(application->>'language','fr'))
    then raise exception 'membership_conflict' using errcode='23505'; end if;
    return;
  end if;

  if not public.portal_registration_enabled() or not public.portal_accepts_applications() then
    raise exception 'portal_closed' using errcode='42501';
  end if;

  if requested_number is not null then
    perform pg_advisory_xact_lock(hashtextextended('membership-number:' || requested_number, 0));
    if exists (
      select 1 from public.recruitment_members where membership_number = requested_number
    ) then
      requested_number := null;
    end if;
  end if;

  insert into public.recruitment_members(
    user_id,full_name,username,city,phone,email,membership_number,language,status
  ) select auth.uid(),application->>'full_name',lower(application->>'username'),application->>'city',application->>'phone',lower(u.email),requested_number,coalesce(application->>'language','fr'),'pending'
    from auth.users u where u.id=auth.uid();
  insert into public.recruitment_email_outbox(member_id,kind) values(auth.uid(),'registration');
end $$;

notify pgrst,'reload schema';
commit;
