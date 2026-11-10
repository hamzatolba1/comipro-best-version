begin;

create or replace function public.admin_dashboard_snapshot(
  p_from timestamptz,
  p_until timestamptz,
  p_previous_from timestamptz,
  p_previous_until timestamptz,
  p_search text default ''
) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  result jsonb;
  needle text := lower(trim(coalesce(p_search, '')));
  first_local_day date;
  last_local_day date;
begin
  if auth.uid() is null or not public.is_admin(auth.uid()) then
    raise exception 'admin_required' using errcode = '42501';
  end if;
  if p_from is null or p_until is null or p_from >= p_until
     or p_previous_from is null or p_previous_until is null or p_previous_from >= p_previous_until
     or p_until - p_from > interval '367 days' or length(needle) > 100 then
    raise exception 'invalid_dashboard_range' using errcode = '22023';
  end if;

  first_local_day := (p_from at time zone 'Africa/Casablanca')::date;
  last_local_day := ((p_until - interval '1 microsecond') at time zone 'Africa/Casablanca')::date;

  with days as (
    select generate_series(first_local_day, last_local_day, interval '1 day')::date as day
  ),
  order_daily as (
    select (o.created_at at time zone 'Africa/Casablanca')::date as day, count(*)::bigint as total
    from public.orders o where o.created_at >= p_from and o.created_at < p_until group by 1
  ),
  customer_daily as (
    select (p.created_at at time zone 'Africa/Casablanca')::date as day, count(*)::bigint as total
    from public.profiles p where p.role = 'client' and p.created_at >= p_from and p.created_at < p_until group by 1
  ),
  member_daily as (
    select (m.created_at at time zone 'Africa/Casablanca')::date as day, count(*)::bigint as total
    from public.recruitment_members m where m.created_at >= p_from and m.created_at < p_until group by 1
  ),
  membership_application_daily as (
    select (a.created_at at time zone 'Africa/Casablanca')::date as day, count(*)::bigint as total
    from public.portal_applications a where a.created_at >= p_from and a.created_at < p_until group by 1
  ),
  career_application_daily as (
    select (a.created_at at time zone 'Africa/Casablanca')::date as day, count(*)::bigint as total
    from public.recruitment_applications a where a.created_at >= p_from and a.created_at < p_until group by 1
  ),
  daily_totals as (
    select d.day,
      coalesce(o.total, 0) as orders,
      coalesce(c.total, 0) as customers,
      coalesce(m.total, 0) as members,
      coalesce(ma.total, 0) as membership_applications,
      coalesce(ca.total, 0) as career_applications
    from days d
    left join order_daily o using (day)
    left join customer_daily c using (day)
    left join member_daily m using (day)
    left join membership_application_daily ma using (day)
    left join career_application_daily ca using (day)
  ),
  activity as (
    select * from (
      select o.created_at, 'order'::text as kind,
        coalesce(nullif(o.service_title, ''), 'Order') as title,
        coalesce(nullif(o.order_reference, ''), o.status) as detail,
        '/admin/orders'::text as href
      from public.orders o where o.created_at >= p_from and o.created_at < p_until
      union all
      select p.created_at, 'customer', coalesce(nullif(p.full_name, ''), p.email, 'Customer'),
        coalesce(p.email, ''), '/admin/customers/' || p.id::text
      from public.profiles p where p.role = 'client' and p.created_at >= p_from and p.created_at < p_until
      union all
      select m.created_at, 'member', m.full_name, m.username, '/admin/recruitment?tab=members&member=' || m.user_id::text
      from public.recruitment_members m where m.created_at >= p_from and m.created_at < p_until
      union all
      select a.created_at, 'membership_application', a.full_name, a.city, '/admin/recruitment?tab=portal'
      from public.portal_applications a where a.created_at >= p_from and a.created_at < p_until
      union all
      select a.created_at, 'career_application', a.full_name, a.category, '/admin/recruitment/applications'
      from public.recruitment_applications a where a.created_at >= p_from and a.created_at < p_until
      union all
      select m.created_at, 'message', coalesce(nullif(o.order_reference, ''), 'Order conversation'),
        'Order message', '/admin/messages?order=' || m.order_id::text
      from public.messages m join public.orders o on o.id = m.order_id
      where m.created_at >= p_from and m.created_at < p_until
        and not (m.body like 'Order created for %')
      union all
      select e.created_at,
        case when e.to_status in ('awaiting_payment','payment_under_review','payment_approved','payment_rejected') then 'payment' else 'order_update' end,
        coalesce(nullif(o.service_title, ''), 'Order'), coalesce(e.to_status, e.event_type), '/admin/orders'
      from public.order_events e join public.orders o on o.id = e.order_id
      where e.created_at >= p_from and e.created_at < p_until and e.event_type = 'status_changed'
      union all
      select l.created_at, 'admin_action', l.action, l.entity_type,
        case l.entity_type when 'order' then '/admin/orders'
          when 'profile' then '/admin/users'
          when 'portal_application' then '/admin/recruitment?tab=portal'
          when 'recruitment_application' then '/admin/recruitment/applications'
          else '/admin/analytics' end
      from public.admin_activity_logs l where l.created_at >= p_from and l.created_at < p_until
    ) events
    order by created_at desc limit 15
  ),
  matches as (
    select * from (
      select p.created_at, 'customer'::text as kind, coalesce(nullif(p.full_name, ''), p.email, 'Customer') as title,
        coalesce(p.email, p.city, '') as detail, '/admin/customers/' || p.id::text as href
      from public.profiles p where p.role = 'client' and needle <> ''
        and position(needle in lower(concat_ws(' ', p.full_name, p.email, p.phone, p.city))) > 0
      union all
      select o.created_at, 'order', coalesce(nullif(o.order_reference, ''), 'Order'),
        coalesce(o.service_title, o.status), '/admin/orders'
      from public.orders o where needle <> ''
        and position(needle in lower(concat_ws(' ', o.order_reference, o.service_title, o.status, o.city, o.country))) > 0
      union all
      select m.created_at, 'member', m.full_name, m.username,
        '/admin/recruitment?tab=members&member=' || m.user_id::text
      from public.recruitment_members m where needle <> ''
        and position(needle in lower(concat_ws(' ', m.full_name, m.username, m.email, m.city, m.membership_number))) > 0
      union all
      select a.created_at, 'membership_application', a.full_name, a.email,
        '/admin/recruitment?tab=portal'
      from public.portal_applications a where needle <> ''
        and position(needle in lower(concat_ws(' ', a.full_name, a.email, a.phone, a.city, a.username, a.membership_number))) > 0
      union all
      select a.created_at, 'career_application', a.full_name, a.email,
        '/admin/recruitment/applications'
      from public.recruitment_applications a where needle <> ''
        and position(needle in lower(concat_ws(' ', a.full_name, a.email, a.phone, a.city, a.category))) > 0
      union all
      select s.created_at, 'service', s.title, s.category, '/admin/services'
      from public.service_catalog s where needle <> ''
        and position(needle in lower(concat_ws(' ', s.title, s.slug, s.category, s.description))) > 0
    ) results
    order by created_at desc limit 25
  )
  select jsonb_build_object(
    'metrics', jsonb_build_object(
      'orders_total', (select count(*) from public.orders),
      'orders_period', (select count(*) from public.orders where created_at >= p_from and created_at < p_until),
      'orders_previous', (select count(*) from public.orders where created_at >= p_previous_from and created_at < p_previous_until),
      'orders_active_period', (select count(*) from public.orders where created_at >= p_from and created_at < p_until and status in ('submitted','under_review','information_required','quote_prepared','quote_sent','quote_accepted','awaiting_payment','payment_under_review','payment_approved','scheduled','in_progress','client_review','revision_requested')),
      'orders_completed_period', (select count(*) from public.orders where created_at >= p_from and created_at < p_until and status = 'completed'),
      'orders_cancelled_period', (select count(*) from public.orders where created_at >= p_from and created_at < p_until and status = 'cancelled'),
      'customers_total', (select count(*) from public.profiles where role = 'client'),
      'customers_active', (select count(*) from public.profiles where role = 'client' and not coalesce(blocked, false)),
      'customers_period', (select count(*) from public.profiles where role = 'client' and created_at >= p_from and created_at < p_until),
      'customers_previous', (select count(*) from public.profiles where role = 'client' and created_at >= p_previous_from and created_at < p_previous_until),
      'customers_returning', (select count(*) from (select user_id from public.orders group by user_id having count(*) > 1) returning_customers),
      'services_enabled', (select count(*) from public.service_catalog where enabled),
      'unread_admin_notifications', (select count(*) from public.notifications where audience = 'admin' and not read),
      'members_total', (select count(*) from public.recruitment_members),
      'members_active', (select count(*) from public.recruitment_members where status = 'active'),
      'members_period', (select count(*) from public.recruitment_members where created_at >= p_from and created_at < p_until),
      'members_previous', (select count(*) from public.recruitment_members where created_at >= p_previous_from and created_at < p_previous_until),
      'members_pending', (select count(*) from public.recruitment_members where status = 'pending'),
      'membership_applications_total', (select count(*) from public.portal_applications),
      'membership_applications_period', (select count(*) from public.portal_applications where created_at >= p_from and created_at < p_until),
      'membership_applications_previous', (select count(*) from public.portal_applications where created_at >= p_previous_from and created_at < p_previous_until),
      'membership_applications_pending', (select count(*) from public.portal_applications where status in ('pending','reviewing','information_requested')),
      'membership_applications_approved', (select count(*) from public.portal_applications where status = 'approved'),
      'membership_applications_rejected', (select count(*) from public.portal_applications where status = 'rejected'),
      'career_applications_total', (select count(*) from public.recruitment_applications),
      'career_applications_period', (select count(*) from public.recruitment_applications where created_at >= p_from and created_at < p_until),
      'career_applications_previous', (select count(*) from public.recruitment_applications where created_at >= p_previous_from and created_at < p_previous_until),
      'career_applications_pending', (select count(*) from public.recruitment_applications where status in ('new','reviewing','shortlisted')),
      'career_applications_accepted', (select count(*) from public.recruitment_applications where status = 'accepted'),
      'career_applications_rejected', (select count(*) from public.recruitment_applications where status = 'rejected')
    ),
    'daily', coalesce((select jsonb_agg(jsonb_build_object(
      'date', to_char(day, 'YYYY-MM-DD'), 'orders', orders, 'customers', customers,
      'members', members, 'membership_applications', membership_applications, 'career_applications', career_applications
    ) order by day) from daily_totals), '[]'::jsonb),
    'order_statuses', coalesce((select jsonb_agg(jsonb_build_object('status', status, 'total', total) order by total desc, status)
      from (select status, count(*) as total from public.orders where created_at >= p_from and created_at < p_until group by status) counts), '[]'::jsonb),
    'payment_statuses', coalesce((select jsonb_agg(jsonb_build_object('status', payment_status, 'total', total) order by total desc, status)
      from (select coalesce(payment_status, 'unknown') as status, count(*) as total from public.orders where created_at >= p_from and created_at < p_until group by payment_status) counts), '[]'::jsonb),
    'activity', coalesce((select jsonb_agg(jsonb_build_object('created_at', created_at, 'kind', kind, 'title', title, 'detail', detail, 'href', href) order by created_at desc) from activity), '[]'::jsonb),
    'search_results', coalesce((select jsonb_agg(jsonb_build_object('created_at', created_at, 'kind', kind, 'title', title, 'detail', detail, 'href', href) order by created_at desc) from matches), '[]'::jsonb),
    'revenue_configured', false
  ) into result;

  return result;
end;
$$;

revoke all on function public.admin_dashboard_snapshot(timestamptz, timestamptz, timestamptz, timestamptz, text) from public, anon;
grant execute on function public.admin_dashboard_snapshot(timestamptz, timestamptz, timestamptz, timestamptz, text) to authenticated;
notify pgrst, 'reload schema';

commit;
