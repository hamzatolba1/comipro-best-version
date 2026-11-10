begin;

alter table public.recruitment_members
  drop constraint if exists membership_number_required;

create or replace function public.recruitment_register_from_auth() returns trigger
language plpgsql security definer set search_path='' as $$
declare application jsonb := new.raw_user_meta_data->'recruitment';
begin
  if application is not null then
    if not public.portal_registration_enabled() or not public.portal_accepts_applications() then
      raise exception 'portal_closed' using errcode='42501';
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
      nullif(upper(btrim(application->>'membership_number')),''),
      coalesce(application->>'language','fr'),
      'pending'
    );
    insert into public.recruitment_email_outbox(member_id,kind) values(new.id,'registration');
  end if;
  return new;
end $$;

create or replace function public.recruitment_apply(application jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare previous public.recruitment_members; requested_number text;
begin
  if auth.uid() is null or not public.account_enabled(auth.uid()) then
    raise exception 'access_denied' using errcode='42501';
  end if;
  requested_number := nullif(upper(btrim(application->>'membership_number')),'');
  if requested_number is not null and requested_number !~ '^[A-Z0-9-]{3,40}$' then
    raise exception 'invalid_membership_number' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('membership:'||auth.uid()::text,0));
  select * into previous from public.recruitment_members where user_id=auth.uid() for update;
  if found then
    if (previous.full_name,previous.username,previous.city,previous.phone,previous.membership_number,previous.language)
      is distinct from (application->>'full_name',lower(application->>'username'),application->>'city',application->>'phone',requested_number,coalesce(application->>'language','fr'))
    then raise exception 'membership_conflict' using errcode='23505'; end if;
    return;
  end if;
  if not public.portal_registration_enabled() or not public.portal_accepts_applications() then
    raise exception 'portal_closed' using errcode='42501';
  end if;
  insert into public.recruitment_members(
    user_id,full_name,username,city,phone,email,membership_number,language,status
  ) select auth.uid(),application->>'full_name',lower(application->>'username'),application->>'city',application->>'phone',lower(u.email),requested_number,coalesce(application->>'language','fr'),'pending'
    from auth.users u where u.id=auth.uid();
  insert into public.recruitment_email_outbox(member_id,kind) values(auth.uid(),'registration');
end $$;

create or replace function public.review_membership_request(
  member uuid,
  expected text,
  decision text,
  note text,
  member_number text
) returns void
language plpgsql security definer set search_path='' as $$
declare current_status text; normalized_number text;
begin
  if decision='active' then
    if not public.has_permission('portal.settings.manage') then
      raise exception 'access_denied' using errcode='42501';
    end if;
  elsif not public.has_permission('members.update') then
    raise exception 'access_denied' using errcode='42501';
  end if;

  select status into current_status
    from public.recruitment_members where user_id=member for update;
  if current_status is null then raise exception 'member_not_found' using errcode='P0002'; end if;
  if current_status is distinct from expected then raise exception 'status_conflict' using errcode='40001'; end if;

  if decision='active' then
    normalized_number := upper(nullif(btrim(coalesce(member_number,'')),''));
    if normalized_number is null then raise exception 'membership_number_required' using errcode='23514'; end if;
    if normalized_number !~ '^[A-Z0-9-]{3,40}$' then raise exception 'invalid_membership_number' using errcode='22023'; end if;
    if not exists(select 1 from auth.users where id=member and email_confirmed_at is not null) then
      raise exception 'verified_membership_required' using errcode='23514';
    end if;
    if exists(select 1 from public.recruitment_members where membership_number=normalized_number and user_id<>member) then
      raise exception 'membership_number_conflict' using errcode='23505';
    end if;
    update public.recruitment_members set membership_number=normalized_number where user_id=member;
  end if;

  perform public.recruitment_review(member,decision,note);
end $$;

revoke all on function public.review_membership_request(uuid,text,text,text,text) from public,anon;
grant execute on function public.review_membership_request(uuid,text,text,text,text) to authenticated;
notify pgrst,'reload schema';
commit;
