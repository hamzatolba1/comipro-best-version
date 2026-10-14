-- Crave restaurant CMS foundation.
-- Run after the core auth/profile schema. Values are original seed content and should be replaced with owner-approved menu data.

create table if not exists public.restaurant_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.restaurant_menu_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.restaurant_categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  description text not null,
  ingredients text[] not null default '{}',
  allergens text[] not null default '{}',
  price numeric(10,2) not null check (price >= 0),
  calories integer,
  prep_time text,
  spicy_level integer not null default 0 check (spicy_level between 0 and 5),
  image_url text,
  badges text[] not null default '{}',
  is_best_seller boolean not null default false,
  is_chef_recommended boolean not null default false,
  is_new boolean not null default false,
  is_vegetarian boolean not null default false,
  is_vegan boolean not null default false,
  is_kids boolean not null default false,
  is_available_today boolean not null default true,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.restaurant_promotions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null,
  description text,
  discount_type text not null check (discount_type in ('percent', 'fixed')),
  discount_value numeric(10,2) not null check (discount_value > 0),
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.restaurant_reservations (
  id uuid primary key default gen_random_uuid(),
  reservation_reference text unique,
  guest_name text,
  email text,
  phone text,
  guests integer not null check (guests > 0),
  reservation_date date not null,
  reservation_time time not null,
  area_preference text not null default 'any' check (area_preference in ('indoor', 'terrace', 'private', 'family', 'any')),
  occasion text,
  notes text,
  status text not null default 'pending' check (status in ('pending', 'requested', 'confirmed', 'seated', 'completed', 'cancelled', 'rejected', 'no_show')),
  created_at timestamptz not null default now()
);

create table if not exists public.restaurant_orders (
  id uuid primary key default gen_random_uuid(),
  order_reference text not null unique,
  customer_name text,
  email text,
  phone text,
  fulfillment_mode text not null check (fulfillment_mode in ('delivery', 'pickup', 'table')),
  scheduled_for timestamptz,
  notes text,
  subtotal numeric(10,2) not null default 0,
  delivery_fee numeric(10,2) not null default 0,
  service_fee numeric(10,2) not null default 0,
  tax_amount numeric(10,2) not null default 0,
  total numeric(10,2) not null default 0,
  payment_method text not null default 'cash' check (payment_method in ('cash', 'stripe')),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'authorized', 'paid', 'failed', 'refunded', 'partially_refunded', 'cancelled')),
  status text not null default 'pending' check (status in ('pending', 'received', 'confirmed', 'accepted', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'completed', 'cancelled', 'rejected', 'refunded')),
  created_at timestamptz not null default now()
);

create table if not exists public.restaurant_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.restaurant_orders(id) on delete cascade,
  menu_item_id uuid references public.restaurant_menu_items(id) on delete set null,
  item_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(10,2) not null,
  removed_ingredients text[] not null default '{}',
  add_ons text[] not null default '{}',
  sauces text[] not null default '{}',
  sides text[] not null default '{}',
  notes text
);

create table if not exists public.restaurant_order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.restaurant_orders(id) on delete cascade,
  staff_member_id uuid,
  from_status text,
  to_status text not null,
  note text,
  visible_to_customer boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.restaurant_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  type text not null,
  title text not null,
  body text,
  href text,
  severity text not null default 'info' check (severity in ('info', 'medium', 'high', 'critical')),
  read_at timestamptz,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.restaurant_contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  subject text not null,
  message text not null,
  status text not null default 'new' check (status in ('new', 'read', 'resolved', 'archived')),
  assigned_to uuid,
  internal_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.restaurant_newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  source text,
  status text not null default 'pending_opt_in' check (status in ('pending_opt_in', 'subscribed', 'unsubscribed', 'bounced')),
  consent_at timestamptz,
  unsubscribed_at timestamptz,
  created_at timestamptz not null default now()
);

insert into public.restaurant_categories (name, slug, sort_order)
values
  ('Burgers', 'burgers', 10),
  ('Sandwiches', 'sandwiches', 20),
  ('Pizza', 'pizza', 30),
  ('Tacos', 'tacos', 40),
  ('Gratin Tacos', 'gratin-tacos', 50),
  ('Wraps', 'wraps', 60),
  ('Salads', 'salads', 70),
  ('Pasta', 'pasta', 80),
  ('Risotto', 'risotto', 90),
  ('Gratin', 'gratin', 100),
  ('Pasticcio', 'pasticcio', 110),
  ('Bowls', 'bowls', 120),
  ('Grill', 'grill', 130),
  ('Kids Menu', 'kids-menu', 140),
  ('Fresh Juice', 'fresh-juice', 150),
  ('Desserts', 'desserts', 160),
  ('Drinks', 'drinks', 170),
  ('Boxes', 'boxes', 180),
  ('Sides', 'sides', 190),
  ('Special Menu', 'special-menu', 200)
on conflict (slug) do update set name = excluded.name, sort_order = excluded.sort_order;

insert into public.restaurant_menu_items (
  category_id, name, slug, description, ingredients, allergens, price, calories, prep_time, spicy_level, image_url, badges,
  is_best_seller, is_chef_recommended, is_new, is_vegetarian, is_vegan, is_kids, is_available_today, sort_order
)
select c.id, v.name, v.slug, v.description, v.ingredients, v.allergens, v.price, v.calories, v.prep_time, v.spicy_level, v.image_url, v.badges,
  v.is_best_seller, v.is_chef_recommended, v.is_new, v.is_vegetarian, v.is_vegan, v.is_kids, true, v.sort_order
from (
  values
  ('Burgers','Truffle Smash Burger','truffle-smash-burger','Double smashed beef, melted cheddar, truffle glaze, crisp onions, toasted brioche.',array['Beef','Cheddar','Truffle glaze','Pickles','Brioche'],array['Gluten','Dairy','Egg'],89,780,'14 min',0,'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=1200&q=85',array['Best seller','Chef recommendation'],true,true,false,false,false,false,10),
  ('Tacos','Golden Chicken Tacos','golden-chicken-tacos','Grilled chicken, house cheese sauce, caramelized peppers, smoky harissa mayo.',array['Chicken','Peppers','Cheese sauce','Harissa mayo'],array['Gluten','Dairy'],72,640,'12 min',2,'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=1200&q=85',array['Spicy','New'],false,false,true,false,false,false,20),
  ('Pizza','Burrata Nero Pizza','burrata-nero-pizza','Slow tomato, basil oil, molten burrata, black olive crumble, blistered crust.',array['Burrata','Tomato','Basil','Olive crumble'],array['Gluten','Dairy'],96,720,'18 min',0,'https://images.unsplash.com/photo-1594007654729-407eedc4be65?auto=format&fit=crop&w=1200&q=85',array['Signature'],false,false,false,true,false,false,30),
  ('Pasta','Rose Rigatoni','rose-rigatoni','Rigatoni tossed in tomato cream, parmesan snow, basil, chili oil finish.',array['Rigatoni','Tomato cream','Parmesan','Chili oil'],array['Gluten','Dairy'],84,690,'13 min',0,'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=1200&q=85',array['Comfort icon'],false,false,false,true,false,false,40),
  ('Grill','Ember Grill Plate','ember-grill-plate','Charred beef skewers, roasted vegetables, warm flatbread, gold herb butter.',array['Beef','Vegetables','Flatbread','Herb butter'],array['Gluten','Dairy'],128,860,'22 min',0,'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1200&q=85',array['Premium'],false,false,false,false,false,false,50),
  ('Salads','Citrus Garden Salad','citrus-garden-salad','Leaves, citrus, avocado, toasted seeds, preserved lemon vinaigrette.',array['Avocado','Citrus','Seeds','Preserved lemon'],array['Sesame'],58,390,'8 min',0,'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1200&q=85',array['Fresh','Vegan'],false,false,false,true,true,false,60),
  ('Desserts','Molten Date Cake','molten-date-cake','Warm date sponge, salted caramel, vanilla cream, toasted almond dust.',array['Dates','Caramel','Vanilla','Almond'],array['Gluten','Dairy','Nuts'],54,510,'9 min',0,'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=1200&q=85',array['House dessert'],false,false,false,true,false,false,70),
  ('Drinks','Crave Sunset','crave-sunset','Passion fruit, blood orange, lime, rosemary mist, sparkling finish.',array['Passion fruit','Blood orange','Lime','Rosemary'],array[]::text[],46,160,'5 min',0,'https://images.unsplash.com/photo-1536935338788-846bb9981813?auto=format&fit=crop&w=1200&q=85',array['Zero proof','Instagram favorite'],false,false,false,true,true,false,80),
  ('Kids Menu','Little Cravers Box','little-cravers-box','Mini burger or pasta, fries, fresh juice, soft cookie.',array['Mini burger','Fries','Juice','Cookie'],array['Gluten','Dairy'],49,560,'10 min',0,'https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=1200&q=85',array['Kids'],false,false,false,false,false,true,90),
  ('Special Menu','Chef''s After Dark Board','chefs-after-dark-board','A cinematic sharing board with sliders, tacos, fries, sauces and dessert bites.',array['Sliders','Tacos','Fries','Sauces','Dessert bites'],array['Gluten','Dairy','Egg'],174,1240,'24 min',0,'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=1200&q=85',array['Limited','For two'],false,true,false,false,false,false,100)
) as v(category_name, name, slug, description, ingredients, allergens, price, calories, prep_time, spicy_level, image_url, badges, is_best_seller, is_chef_recommended, is_new, is_vegetarian, is_vegan, is_kids, sort_order)
join public.restaurant_categories c on c.name = v.category_name
on conflict (slug) do update set
  category_id = excluded.category_id,
  name = excluded.name,
  description = excluded.description,
  ingredients = excluded.ingredients,
  allergens = excluded.allergens,
  price = excluded.price,
  calories = excluded.calories,
  prep_time = excluded.prep_time,
  spicy_level = excluded.spicy_level,
  image_url = excluded.image_url,
  badges = excluded.badges,
  is_best_seller = excluded.is_best_seller,
  is_chef_recommended = excluded.is_chef_recommended,
  is_new = excluded.is_new,
  is_vegetarian = excluded.is_vegetarian,
  is_vegan = excluded.is_vegan,
  is_kids = excluded.is_kids,
  updated_at = now();
