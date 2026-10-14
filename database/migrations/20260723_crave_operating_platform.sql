-- Complete Crave operating platform schema extension.
-- This migration normalizes multi-branch operations, RBAC, CMS, loyalty, analytics inputs, media and audit logs.

create extension if not exists pgcrypto;

create table if not exists public.restaurant_roles (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  name text not null,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.restaurant_permissions (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  module text not null,
  action text not null,
  description text
);

create table if not exists public.restaurant_role_permissions (
  role_id uuid not null references public.restaurant_roles(id) on delete cascade,
  permission_id uuid not null references public.restaurant_permissions(id) on delete cascade,
  primary key (role_id, permission_id)
);

create table if not exists public.restaurant_branches (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  phone text,
  whatsapp text,
  email text,
  address_line text,
  city text,
  latitude numeric(10,7),
  longitude numeric(10,7),
  timezone text not null default 'Africa/Casablanca',
  default_currency text not null default 'MAD',
  is_default boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create unique index if not exists restaurant_one_default_branch on public.restaurant_branches(is_default) where is_default;

create table if not exists public.restaurant_staff_members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  branch_id uuid references public.restaurant_branches(id) on delete set null,
  role_id uuid references public.restaurant_roles(id) on delete set null,
  display_name text not null,
  email text,
  phone text,
  status text not null default 'active' check (status in ('active', 'invited', 'suspended', 'archived')),
  created_at timestamptz not null default now()
);

create table if not exists public.restaurant_business_settings (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid references public.restaurant_branches(id) on delete cascade,
  key text not null,
  value jsonb not null default '{}',
  updated_by uuid,
  updated_at timestamptz not null default now(),
  unique(branch_id, key)
);

create table if not exists public.restaurant_opening_hours (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.restaurant_branches(id) on delete cascade,
  day_of_week integer not null check (day_of_week between 0 and 6),
  opens_at time,
  closes_at time,
  is_closed boolean not null default false,
  service_type text not null default 'all' check (service_type in ('all', 'delivery', 'pickup', 'reservation')),
  unique(branch_id, day_of_week, service_type)
);

create table if not exists public.restaurant_delivery_zones (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.restaurant_branches(id) on delete cascade,
  name text not null,
  cities text[] not null default '{}',
  neighborhoods text[] not null default '{}',
  postal_codes text[] not null default '{}',
  radius_km numeric(6,2),
  minimum_order numeric(10,2) not null default 0,
  delivery_fee numeric(10,2) not null default 0,
  estimated_minutes integer,
  is_active boolean not null default true
);

create table if not exists public.restaurant_tables (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.restaurant_branches(id) on delete cascade,
  table_number text not null,
  capacity integer not null check (capacity > 0),
  area text not null default 'indoor' check (area in ('indoor', 'terrace', 'private', 'family')),
  status text not null default 'available' check (status in ('available', 'reserved', 'seated', 'maintenance', 'inactive')),
  notes text,
  unique(branch_id, table_number)
);

create table if not exists public.restaurant_reservation_slots (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.restaurant_branches(id) on delete cascade,
  slot_date date not null,
  slot_time time not null,
  capacity integer not null check (capacity >= 0),
  booked_count integer not null default 0 check (booked_count >= 0),
  is_closed boolean not null default false,
  notes text,
  unique(branch_id, slot_date, slot_time)
);

create table if not exists public.restaurant_reservation_status_history (
  id uuid primary key default gen_random_uuid(),
  reservation_id uuid not null references public.restaurant_reservations(id) on delete cascade,
  staff_member_id uuid references public.restaurant_staff_members(id) on delete set null,
  from_status text,
  to_status text not null,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.restaurant_menu_item_variants (
  id uuid primary key default gen_random_uuid(),
  menu_item_id uuid not null references public.restaurant_menu_items(id) on delete cascade,
  name text not null,
  slug text not null,
  price_delta numeric(10,2) not null default 0,
  is_default boolean not null default false,
  sort_order integer not null default 0,
  unique(menu_item_id, slug)
);

create table if not exists public.restaurant_option_groups (
  id uuid primary key default gen_random_uuid(),
  menu_item_id uuid references public.restaurant_menu_items(id) on delete cascade,
  name text not null,
  type text not null check (type in ('size', 'variant', 'extra', 'sauce', 'side', 'ingredient')),
  is_required boolean not null default false,
  min_select integer not null default 0,
  max_select integer not null default 1,
  sort_order integer not null default 0
);

create table if not exists public.restaurant_options (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.restaurant_option_groups(id) on delete cascade,
  name text not null,
  price_delta numeric(10,2) not null default 0,
  is_default boolean not null default false,
  is_active boolean not null default true,
  sort_order integer not null default 0
);

create table if not exists public.restaurant_allergens (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique
);

create table if not exists public.restaurant_dietary_tags (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique
);

create table if not exists public.restaurant_media_files (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid references public.restaurant_branches(id) on delete set null,
  storage_provider text not null default 'supabase' check (storage_provider in ('supabase', 'cloudinary', 'external')),
  url text not null,
  public_id text,
  filename text,
  alt_text text,
  mime_type text,
  width integer,
  height integer,
  size_bytes bigint,
  usage text[] not null default '{}',
  created_by uuid,
  created_at timestamptz not null default now()
);

create table if not exists public.restaurant_gallery_items (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid references public.restaurant_branches(id) on delete set null,
  media_id uuid references public.restaurant_media_files(id) on delete set null,
  title text,
  caption text,
  category text,
  is_featured boolean not null default false,
  sort_order integer not null default 0,
  is_active boolean not null default true
);

create table if not exists public.restaurant_coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  discount_type text not null check (discount_type in ('percentage', 'fixed', 'free_delivery', 'free_item', 'category_discount')),
  discount_value numeric(10,2) not null default 0,
  minimum_order numeric(10,2) not null default 0,
  maximum_discount numeric(10,2),
  usage_limit integer,
  per_customer_limit integer,
  starts_at timestamptz,
  ends_at timestamptz,
  delivery_only boolean not null default false,
  pickup_only boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.restaurant_loyalty_accounts (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null,
  points_balance integer not null default 0 check (points_balance >= 0),
  lifetime_points integer not null default 0 check (lifetime_points >= 0),
  tier text not null default 'classic',
  created_at timestamptz not null default now(),
  unique(customer_id)
);

create table if not exists public.restaurant_loyalty_transactions (
  id uuid primary key default gen_random_uuid(),
  loyalty_account_id uuid not null references public.restaurant_loyalty_accounts(id) on delete cascade,
  order_id uuid references public.restaurant_orders(id) on delete set null,
  type text not null check (type in ('earned', 'redeemed', 'adjusted', 'expired', 'refunded')),
  points integer not null,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.restaurant_customer_reviews (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid,
  order_id uuid references public.restaurant_orders(id) on delete set null,
  rating integer not null check (rating between 1 and 5),
  comment text,
  admin_response text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create table if not exists public.restaurant_events (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid references public.restaurant_branches(id) on delete set null,
  title text not null,
  slug text not null unique,
  description text,
  starts_at timestamptz,
  ends_at timestamptz,
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.restaurant_blog_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  excerpt text,
  body text,
  image_url text,
  author_id uuid,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  seo_title text,
  seo_description text,
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.restaurant_faq_entries (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  category text,
  sort_order integer not null default 0,
  is_active boolean not null default true
);

create table if not exists public.restaurant_homepage_sections (
  id uuid primary key default gen_random_uuid(),
  section_key text not null unique,
  title text,
  subtitle text,
  content text,
  cta_label text,
  cta_href text,
  media_id uuid references public.restaurant_media_files(id) on delete set null,
  featured_item_ids uuid[] not null default '{}',
  background_style text,
  sort_order integer not null default 0,
  is_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.restaurant_seo_metadata (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id text not null,
  title text,
  description text,
  canonical_url text,
  og_image_url text,
  no_index boolean not null default false,
  metadata jsonb not null default '{}',
  unique(entity_type, entity_id)
);

create table if not exists public.restaurant_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action text not null,
  entity_type text not null,
  entity_id text,
  previous_data jsonb,
  new_data jsonb,
  ip_metadata jsonb,
  created_at timestamptz not null default now()
);

create index if not exists restaurant_orders_status_created_idx on public.restaurant_orders(status, created_at desc);
create index if not exists restaurant_reservations_date_status_idx on public.restaurant_reservations(reservation_date, status);
create index if not exists restaurant_menu_items_category_idx on public.restaurant_menu_items(category_id, is_active, sort_order);
create index if not exists restaurant_notifications_unread_idx on public.restaurant_notifications(read_at) where read_at is null;
create index if not exists restaurant_audit_logs_entity_idx on public.restaurant_audit_logs(entity_type, entity_id, created_at desc);

alter table public.restaurant_roles enable row level security;
alter table public.restaurant_permissions enable row level security;
alter table public.restaurant_role_permissions enable row level security;
alter table public.restaurant_branches enable row level security;
alter table public.restaurant_staff_members enable row level security;
alter table public.restaurant_business_settings enable row level security;
alter table public.restaurant_media_files enable row level security;
alter table public.restaurant_audit_logs enable row level security;

insert into public.restaurant_roles (key, name, description)
values
  ('super_admin', 'Super Admin', 'Can access and manage everything.'),
  ('restaurant_owner', 'Restaurant Owner', 'Can manage restaurant operations and content.'),
  ('manager', 'Manager', 'Can manage daily restaurant operations.'),
  ('kitchen_staff', 'Kitchen Staff', 'Can manage active kitchen orders.'),
  ('cashier', 'Cashier', 'Can manage orders and payments.'),
  ('delivery_staff', 'Delivery Staff', 'Can update assigned deliveries.'),
  ('content_editor', 'Content Editor', 'Can update website content.'),
  ('customer_support', 'Customer Support', 'Can support customers.')
on conflict (key) do update set name = excluded.name, description = excluded.description;

insert into public.restaurant_permissions (key, module, action, description)
values
  ('orders.read','orders','read','View orders'),
  ('orders.update','orders','update','Update order status'),
  ('orders.refund','orders','refund','Apply payment/refund status'),
  ('kitchen.manage','kitchen','manage','Operate kitchen board'),
  ('reservations.manage','reservations','manage','Manage reservations and tables'),
  ('menu.manage','menu','manage','Create and update menu data'),
  ('promotions.manage','promotions','manage','Manage coupons and promotions'),
  ('customers.read','customers','read','View customer records'),
  ('loyalty.manage','loyalty','manage','Manage loyalty settings and adjustments'),
  ('content.manage','content','manage','Manage website CMS, blog, gallery and pages'),
  ('analytics.read','analytics','read','View analytics'),
  ('settings.manage','settings','manage','Manage business settings'),
  ('staff.manage','staff','manage','Manage staff and roles'),
  ('audit.read','audit','read','View audit logs')
on conflict (key) do update set module = excluded.module, action = excluded.action, description = excluded.description;

insert into public.restaurant_branches (name, slug, phone, whatsapp, email, address_line, city, is_default)
values ('Crave', 'crave-default', '+212 6 00 00 00 00', '+212 6 00 00 00 00', 'hello@crave.ma', 'Adresse a confirmer depuis Google Maps', 'A confirmer', true)
on conflict (slug) do update set name = excluded.name, is_default = excluded.is_default;

insert into public.restaurant_homepage_sections (section_key, title, subtitle, sort_order)
values
  ('hero', 'Crave the night.', 'Cinematic food, fast ordering and premium hospitality.', 10),
  ('featured_dishes', 'Featured dishes', 'The plates people remember first.', 20),
  ('reservations', 'Book the golden hour.', 'Reservation flow managed by the owner studio.', 30),
  ('instagram', '@crave_officielle', 'Social feed integration ready.', 40)
on conflict (section_key) do update set title = excluded.title, subtitle = excluded.subtitle, sort_order = excluded.sort_order;
