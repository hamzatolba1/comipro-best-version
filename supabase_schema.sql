create extension if not exists pgcrypto;

-- Profiles are created automatically when a visitor signs up with Supabase Auth.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  first_name text,
  last_name text,
  email text,
  phone text,
  address text,
  company_name text,
  country text,
  city text,
  description text,
  avatar_url text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  price numeric not null check (price >= 0),
  category text,
  image_url text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  service_id uuid references public.services(id) on delete set null,
  service_slug text,
  service_title text,
  service_type text default 'online',
  country text,
  city text,
  requirements text,
  status text not null default 'pending'
    check (status in ('pending', 'reviewing', 'accepted', 'in_progress', 'completed', 'delivered', 'cancelled')),
  payment_method text default 'cash'
    check (payment_method in ('cash', 'bank_transfer')),
  payment_status text default 'pending_cash',
  payment_proof_url text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

alter table public.profiles add column if not exists first_name text;
alter table public.profiles add column if not exists last_name text;
alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists address text;
alter table public.profiles add column if not exists company_name text;
alter table public.orders alter column service_id drop not null;
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('pending', 'reviewing', 'accepted', 'in_progress', 'completed', 'delivered', 'cancelled'));
alter table public.orders add column if not exists service_slug text;
alter table public.orders add column if not exists service_title text;
alter table public.orders add column if not exists service_type text default 'online';
alter table public.orders add column if not exists country text;
alter table public.orders add column if not exists city text;
alter table public.orders add column if not exists requirements text;
alter table public.orders add column if not exists payment_method text default 'cash';
alter table public.orders add column if not exists payment_status text default 'pending_cash';
alter table public.orders add column if not exists payment_proof_url text;

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null,
  read boolean not null default false,
  created_at timestamp with time zone default now()
);

alter table public.profiles enable row level security;
alter table public.services enable row level security;
alter table public.orders enable row level security;
alter table public.messages enable row level security;

drop policy if exists "profiles are visible to authenticated users" on public.profiles;
drop policy if exists "user can read their own profile" on public.profiles;
drop policy if exists "user can insert their own profile" on public.profiles;
drop policy if exists "user can update their own profile" on public.profiles;
drop policy if exists "anyone can read services" on public.services;
drop policy if exists "authenticated users can create services" on public.services;
drop policy if exists "user can update their own services" on public.services;
drop policy if exists "user can delete their own services" on public.services;
drop policy if exists "users can read their orders" on public.orders;
drop policy if exists "users can create their orders" on public.orders;
drop policy if exists "service owners can update order status" on public.orders;
drop policy if exists "users can read order messages" on public.messages;
drop policy if exists "users can send order messages" on public.messages;
drop policy if exists "users can mark order messages read" on public.messages;

create policy "profiles are visible to authenticated users"
  on public.profiles for select
  to authenticated
  using (true);

create policy "user can insert their own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

create policy "user can update their own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "anyone can read services"
  on public.services for select
  using (true);

create policy "authenticated users can create services"
  on public.services for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "user can update their own services"
  on public.services for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "user can delete their own services"
  on public.services for delete
  to authenticated
  using (auth.uid() = user_id);

create policy "users can read their orders"
  on public.orders for select
  to authenticated
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.services
      where services.id = orders.service_id
      and services.user_id = auth.uid()
    )
  );

create policy "users can create their orders"
  on public.orders for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "service owners can update order status"
  on public.orders for update
  to authenticated
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.services
      where services.id = orders.service_id
      and services.user_id = auth.uid()
    )
  );

create policy "users can read order messages"
  on public.messages for select
  to authenticated
  using (
    exists (
      select 1
      from public.orders
      left join public.services on services.id = orders.service_id
      where orders.id = messages.order_id
      and (orders.user_id = auth.uid() or services.user_id = auth.uid())
    )
  );

create policy "users can send order messages"
  on public.messages for insert
  to authenticated
  with check (
    auth.uid() = sender_id
    and exists (
      select 1
      from public.orders
      left join public.services on services.id = orders.service_id
      where orders.id = messages.order_id
      and (orders.user_id = auth.uid() or services.user_id = auth.uid())
    )
  );

create policy "users can mark order messages read"
  on public.messages for update
  to authenticated
  using (
    exists (
      select 1
      from public.orders
      left join public.services on services.id = orders.service_id
      where orders.id = messages.order_id
      and (orders.user_id = auth.uid() or services.user_id = auth.uid())
    )
  );

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, first_name, last_name, email, country, city)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    split_part(coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''), ' ', 1),
    nullif(trim(regexp_replace(coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''), '^[^ ]+ ?', '')), ''),
    new.email,
    new.raw_user_meta_data->>'country',
    new.raw_user_meta_data->>'city'
  )
  on conflict (id) do update set
    full_name = excluded.full_name,
    first_name = excluded.first_name,
    last_name = excluded.last_name,
    email = excluded.email,
    country = excluded.country,
    city = excluded.city,
    updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Enterprise platform extensions: RBAC, dynamic services, notifications, uploads, support, and audit logs.
alter table public.profiles add column if not exists role text not null default 'client';
alter table public.profiles add column if not exists blocked boolean not null default false;
alter table public.profiles add column if not exists last_seen_at timestamp with time zone;
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('admin', 'client'));

create or replace function public.is_admin(user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = user_id
      and role = 'admin'
      and coalesce(blocked, false) = false
  );
$$;

create or replace function public.prevent_client_role_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.role is distinct from new.role and not public.is_admin(auth.uid()) then
    raise exception 'Only admins can change user roles';
  end if;

  if old.blocked is distinct from new.blocked and not public.is_admin(auth.uid()) then
    raise exception 'Only admins can block users';
  end if;

  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists prevent_client_role_changes on public.profiles;
create trigger prevent_client_role_changes
  before update on public.profiles
  for each row execute procedure public.prevent_client_role_changes();

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.service_catalog (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  service_type text not null default 'online' check (service_type in ('online', 'offline', 'rental')),
  category text not null,
  description text not null,
  image_url text,
  price_from text default 'Quote-based',
  delivery text default 'Custom timeline',
  countries text[] default '{}',
  features text[] default '{}',
  benefits text[] default '{}',
  process text[] default '{}',
  faqs jsonb default '[]'::jsonb,
  enabled boolean not null default true,
  featured boolean not null default false,
  sort_order integer not null default 100,
  external_url text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

create table if not exists public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  event_type text not null,
  from_status text,
  to_status text,
  note text,
  visible_to_client boolean not null default true,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamp with time zone default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  audience text not null default 'client' check (audience in ('client', 'admin')),
  type text not null,
  title text not null,
  body text,
  href text,
  read boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamp with time zone default now()
);

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  subject text not null,
  status text not null default 'open' check (status in ('open', 'pending', 'resolved', 'closed')),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  last_message_at timestamp with time zone default now(),
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

create table if not exists public.uploads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  ticket_id uuid references public.support_tickets(id) on delete set null,
  file_name text not null,
  file_type text,
  file_size bigint,
  url text not null,
  storage_path text,
  created_at timestamp with time zone default now()
);

create table if not exists public.email_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  recipient text not null,
  subject text not null,
  template text not null,
  status text not null default 'queued' check (status in ('queued', 'sent', 'failed', 'retrying')),
  error text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamp with time zone default now(),
  sent_at timestamp with time zone
);

create table if not exists public.admin_activity_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamp with time zone default now()
);

create index if not exists profiles_role_idx on public.profiles(role);
create index if not exists orders_status_idx on public.orders(status);
create index if not exists orders_created_at_idx on public.orders(created_at desc);
create index if not exists service_catalog_enabled_idx on public.service_catalog(enabled, service_type, category);
create index if not exists notifications_user_read_idx on public.notifications(user_id, read, created_at desc);
create index if not exists support_tickets_user_status_idx on public.support_tickets(user_id, status);

drop trigger if exists touch_service_catalog_updated_at on public.service_catalog;
create trigger touch_service_catalog_updated_at
  before update on public.service_catalog
  for each row execute procedure public.touch_updated_at();

drop trigger if exists touch_support_tickets_updated_at on public.support_tickets;
create trigger touch_support_tickets_updated_at
  before update on public.support_tickets
  for each row execute procedure public.touch_updated_at();

alter table public.service_catalog enable row level security;
alter table public.order_events enable row level security;
alter table public.notifications enable row level security;
alter table public.support_tickets enable row level security;
alter table public.uploads enable row level security;
alter table public.email_logs enable row level security;
alter table public.admin_activity_logs enable row level security;

drop policy if exists "admins can manage profiles" on public.profiles;
drop policy if exists "admins can read orders" on public.orders;
drop policy if exists "admins can update orders" on public.orders;
drop policy if exists "admins can read messages" on public.messages;
drop policy if exists "admins can send messages" on public.messages;
drop policy if exists "public can read enabled service catalog" on public.service_catalog;
drop policy if exists "admins can manage service catalog" on public.service_catalog;
drop policy if exists "users can read order events" on public.order_events;
drop policy if exists "admins can manage order events" on public.order_events;
drop policy if exists "users can read their notifications" on public.notifications;
drop policy if exists "users can update their notifications" on public.notifications;
drop policy if exists "admins can manage notifications" on public.notifications;
drop policy if exists "users can manage support tickets" on public.support_tickets;
drop policy if exists "admins can manage support tickets" on public.support_tickets;
drop policy if exists "users can manage uploads" on public.uploads;
drop policy if exists "admins can manage uploads" on public.uploads;
drop policy if exists "admins can manage email logs" on public.email_logs;
drop policy if exists "admins can read activity logs" on public.admin_activity_logs;
drop policy if exists "admins can create activity logs" on public.admin_activity_logs;

create policy "admins can manage profiles"
  on public.profiles for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

create policy "admins can read orders"
  on public.orders for select
  to authenticated
  using (public.is_admin(auth.uid()));

create policy "admins can update orders"
  on public.orders for update
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

create policy "admins can read messages"
  on public.messages for select
  to authenticated
  using (public.is_admin(auth.uid()));

create policy "admins can send messages"
  on public.messages for insert
  to authenticated
  with check (public.is_admin(auth.uid()));

create policy "public can read enabled service catalog"
  on public.service_catalog for select
  using (enabled = true or public.is_admin(auth.uid()));

create policy "admins can manage service catalog"
  on public.service_catalog for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

create policy "users can read order events"
  on public.order_events for select
  to authenticated
  using (
    public.is_admin(auth.uid())
    or exists (
      select 1 from public.orders
      where orders.id = order_events.order_id
        and orders.user_id = auth.uid()
        and order_events.visible_to_client = true
    )
  );

create policy "admins can manage order events"
  on public.order_events for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

create policy "users can read their notifications"
  on public.notifications for select
  to authenticated
  using (
    user_id = auth.uid()
    or (audience = 'admin' and public.is_admin(auth.uid()))
  );

create policy "users can update their notifications"
  on public.notifications for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "admins can manage notifications"
  on public.notifications for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

create policy "users can manage support tickets"
  on public.support_tickets for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "admins can manage support tickets"
  on public.support_tickets for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

create policy "users can manage uploads"
  on public.uploads for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "admins can manage uploads"
  on public.uploads for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

create policy "admins can manage email logs"
  on public.email_logs for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

create policy "admins can read activity logs"
  on public.admin_activity_logs for select
  to authenticated
  using (public.is_admin(auth.uid()));

create policy "admins can create activity logs"
  on public.admin_activity_logs for insert
  to authenticated
  with check (public.is_admin(auth.uid()));
