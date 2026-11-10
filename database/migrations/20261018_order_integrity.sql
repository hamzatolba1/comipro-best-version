begin;

-- Nullable keys preserve historical orders; each customer owns their retry namespace.
alter table public.orders add column if not exists request_key uuid;
alter table public.orders add column if not exists request_hash text;
create unique index if not exists orders_user_request_key_idx
  on public.orders(user_id,request_key) where request_key is not null;

create or replace function public.guard_order_insert() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is not null then
    if new.user_id is distinct from auth.uid() or not public.account_enabled(auth.uid()) then
      raise exception 'unauthorized' using errcode='42501';
    end if;
    if new.status is distinct from 'submitted'
       or new.payment_method not in ('cash','bank_transfer')
       or new.payment_method is null
       or new.payment_status is distinct from
         (case new.payment_method when 'cash' then 'pending_cash' else 'awaiting_proof' end) then
      raise exception 'invalid_initial_order_state' using errcode='23514';
    end if;
    if new.payment_proof_url is not null and new.payment_proof_url !~ '^https://[^/@[:space:]]+(/|$)' then
      raise exception 'invalid_payment_proof_url' using errcode='23514';
    end if;
    if exists(select 1 from public.service_catalog where slug=new.service_slug and not enabled) then
      raise exception 'service_unavailable' using errcode='23514';
    end if;
  end if;
  return new;
end $$;
revoke all on function public.guard_order_insert() from public;
drop trigger if exists guard_order_insert on public.orders;
create trigger guard_order_insert before insert on public.orders
  for each row execute function public.guard_order_insert();

create or replace function public.transition_order(
  target uuid, expected_state text, next_state text, details text default '', client_visible boolean default true
) returns public.orders
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  current_order public.orders;
  transitions jsonb := '{
    "draft":["submitted","cancelled"],
    "submitted":["under_review","information_required","cancelled"],
    "under_review":["information_required","quote_prepared","quote_sent","scheduled","cancelled"],
    "information_required":["under_review","cancelled"],
    "quote_prepared":["quote_sent","under_review","cancelled"],
    "quote_sent":["quote_accepted","quote_rejected","cancelled"],
    "quote_accepted":["awaiting_payment","scheduled","cancelled"],
    "quote_rejected":["under_review","cancelled"],
    "awaiting_payment":["payment_under_review","cancelled"],
    "payment_under_review":["payment_approved","payment_rejected"],
    "payment_approved":["scheduled","in_progress"],
    "payment_rejected":["awaiting_payment","cancelled"],
    "scheduled":["in_progress","cancelled"],
    "in_progress":["client_review","information_required","cancelled"],
    "client_review":["revision_requested","completed"],
    "revision_requested":["in_progress","client_review"],
    "completed":["refunded"],"cancelled":["refunded"],"refunded":[]
  }';
begin
  if not public.is_admin() then raise exception 'admin_required' using errcode='42501'; end if;
  if length(coalesce(details,'')) > 1000 or client_visible is null then
    raise exception 'invalid_request' using errcode='22023';
  end if;
  select * into current_order from public.orders where id=target for update;
  if not found then raise exception 'order_not_found' using errcode='P0002'; end if;
  if current_order.status is distinct from expected_state then
    raise exception 'status_conflict' using errcode='40001';
  end if;
  -- Repeating the current state is a no-op, never a duplicate client notice.
  if next_state = current_order.status then return current_order; end if;
  if next_state is null or not coalesce((transitions -> current_order.status) ? next_state,false) then
    raise exception 'invalid_transition' using errcode='22023';
  end if;
  update public.orders set status=next_state,updated_at=now() where id=target
    returning * into current_order;
  insert into public.order_events(order_id,actor_id,event_type,from_status,to_status,note,visible_to_client)
    values(target,auth.uid(),'status_changed',expected_state,next_state,nullif(trim(details),''),client_visible);
  insert into public.notifications(user_id,audience,type,title,body,href,metadata)
    values(current_order.user_id,'client','order_status','Order status updated',
      coalesce(current_order.service_title,'Your order') || ' is now ' || replace(next_state,'_',' ') || '.',
      '/dashboard/orders',jsonb_build_object('order_id',target,'status',next_state));
  insert into public.admin_activity_logs(admin_id,action,entity_type,entity_id,metadata)
    values(auth.uid(),'order.status_update','order',target::text,jsonb_build_object('from',expected_state,'to',next_state));
  return current_order;
end $$;
revoke all on function public.transition_order(uuid,text,text,text,boolean) from public;
grant execute on function public.transition_order(uuid,text,text,text,boolean) to authenticated;

commit;
