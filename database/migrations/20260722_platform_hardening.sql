create extension if not exists pgcrypto;

alter table public.orders add column if not exists order_reference text;

alter table public.orders drop constraint if exists orders_status_check;

update public.orders
set status = case status
  when 'pending' then 'submitted'
  when 'reviewing' then 'under_review'
  when 'accepted' then 'quote_accepted'
  when 'delivered' then 'completed'
  else status
end
where status in ('pending', 'reviewing', 'accepted', 'delivered');

update public.orders
set order_reference = 'CMP-' || to_char(coalesce(created_at, now()), 'YYYYMMDD') || '-' || upper(substr(replace(id::text, '-', ''), 1, 6))
where order_reference is null or order_reference = '';

alter table public.orders alter column order_reference set not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'orders_order_reference_key'
      and conrelid = 'public.orders'::regclass
  ) then
    alter table public.orders add constraint orders_order_reference_key unique (order_reference);
  end if;
end $$;

alter table public.orders add constraint orders_status_check
  check (status in (
    'draft',
    'submitted',
    'under_review',
    'information_required',
    'quote_prepared',
    'quote_sent',
    'quote_accepted',
    'quote_rejected',
    'awaiting_payment',
    'payment_under_review',
    'payment_approved',
    'payment_rejected',
    'scheduled',
    'in_progress',
    'client_review',
    'revision_requested',
    'completed',
    'cancelled',
    'refunded'
  ));

create or replace function public.assign_order_reference()
returns trigger
language plpgsql
as $$
begin
  if new.order_reference is null or trim(new.order_reference) = '' then
    new.order_reference := 'CMP-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 6));
  end if;
  return new;
end;
$$;

drop trigger if exists assign_order_reference on public.orders;
create trigger assign_order_reference
  before insert on public.orders
  for each row execute procedure public.assign_order_reference();

create index if not exists orders_reference_idx on public.orders(order_reference);
create index if not exists orders_user_created_idx on public.orders(user_id, created_at desc);

drop policy if exists "profiles are visible to authenticated users" on public.profiles;
drop policy if exists "user can read their own profile" on public.profiles;
create policy "user can read their own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "service owners can update order status" on public.orders;

create or replace function public.track_order_public(lookup_reference text, lookup_email text)
returns table (
  order_reference text,
  service_title text,
  status text,
  service_type text,
  country text,
  created_at timestamp with time zone,
  updated_at timestamp with time zone
)
language sql
security definer
set search_path = public
as $$
  select
    o.order_reference,
    coalesce(o.service_title, 'Service order') as service_title,
    o.status,
    coalesce(o.service_type, 'online') as service_type,
    o.country,
    o.created_at,
    o.updated_at
  from public.orders o
  join auth.users u on u.id = o.user_id
  where upper(o.order_reference) = upper(trim(lookup_reference))
    and lower(u.email) = lower(trim(lookup_email))
  limit 1;
$$;

revoke all on function public.track_order_public(text, text) from public;
grant execute on function public.track_order_public(text, text) to anon, authenticated;

create table if not exists public.contact_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  email text not null,
  company text,
  subject text not null,
  message text not null,
  consent boolean not null default false,
  status text not null default 'new' check (status in ('new', 'reviewing', 'replied', 'closed')),
  created_at timestamp with time zone default now()
);

alter table public.contact_submissions enable row level security;

drop policy if exists "anyone can create contact submissions" on public.contact_submissions;
drop policy if exists "admins can manage contact submissions" on public.contact_submissions;

create policy "anyone can create contact submissions"
  on public.contact_submissions for insert
  with check (true);

create policy "admins can manage contact submissions"
  on public.contact_submissions for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));
