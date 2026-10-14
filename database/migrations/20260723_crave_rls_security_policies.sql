-- Crave RLS and authorization policies.
-- These policies are intentionally explicit: public reads are limited to active/published content, customer reads are ownership-scoped, and staff access is permission based.

create or replace function public.restaurant_has_permission(required_permission text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.restaurant_staff_members sm
    join public.restaurant_roles r on r.id = sm.role_id
    left join public.restaurant_role_permissions rp on rp.role_id = r.id
    left join public.restaurant_permissions p on p.id = rp.permission_id
    where sm.user_id = auth.uid()
      and sm.status = 'active'
      and (r.key = 'super_admin' or p.key = required_permission)
  );
$$;

create or replace function public.restaurant_is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.restaurant_staff_members sm
    where sm.user_id = auth.uid() and sm.status = 'active'
  );
$$;

alter table public.restaurant_categories enable row level security;
alter table public.restaurant_menu_items enable row level security;
alter table public.restaurant_menu_item_variants enable row level security;
alter table public.restaurant_option_groups enable row level security;
alter table public.restaurant_options enable row level security;
alter table public.restaurant_allergens enable row level security;
alter table public.restaurant_dietary_tags enable row level security;
alter table public.restaurant_promotions enable row level security;
alter table public.restaurant_coupons enable row level security;
alter table public.restaurant_orders enable row level security;
alter table public.restaurant_order_items enable row level security;
alter table public.restaurant_order_status_history enable row level security;
alter table public.restaurant_reservations enable row level security;
alter table public.restaurant_reservation_slots enable row level security;
alter table public.restaurant_reservation_status_history enable row level security;
alter table public.restaurant_notifications enable row level security;
alter table public.restaurant_contact_messages enable row level security;
alter table public.restaurant_newsletter_subscribers enable row level security;
alter table public.restaurant_loyalty_accounts enable row level security;
alter table public.restaurant_loyalty_transactions enable row level security;
alter table public.restaurant_customer_reviews enable row level security;
alter table public.restaurant_business_settings enable row level security;
alter table public.restaurant_opening_hours enable row level security;
alter table public.restaurant_delivery_zones enable row level security;
alter table public.restaurant_tables enable row level security;
alter table public.restaurant_media_files enable row level security;
alter table public.restaurant_gallery_items enable row level security;
alter table public.restaurant_events enable row level security;
alter table public.restaurant_blog_posts enable row level security;
alter table public.restaurant_faq_entries enable row level security;
alter table public.restaurant_homepage_sections enable row level security;
alter table public.restaurant_seo_metadata enable row level security;
alter table public.restaurant_audit_logs enable row level security;

drop policy if exists "Public can read active categories" on public.restaurant_categories;
create policy "Public can read active categories" on public.restaurant_categories
for select using (is_active = true);

drop policy if exists "Staff can manage categories" on public.restaurant_categories;
create policy "Staff can manage categories" on public.restaurant_categories
for all using (public.restaurant_has_permission('menu.manage')) with check (public.restaurant_has_permission('menu.manage'));

drop policy if exists "Public can read active menu items" on public.restaurant_menu_items;
create policy "Public can read active menu items" on public.restaurant_menu_items
for select using (is_active = true and is_available_today = true);

drop policy if exists "Staff can manage menu items" on public.restaurant_menu_items;
create policy "Staff can manage menu items" on public.restaurant_menu_items
for all using (public.restaurant_has_permission('menu.manage')) with check (public.restaurant_has_permission('menu.manage'));

drop policy if exists "Public can read active menu options" on public.restaurant_option_groups;
create policy "Public can read active menu options" on public.restaurant_option_groups
for select using (exists (select 1 from public.restaurant_menu_items mi where mi.id = menu_item_id and mi.is_active and mi.is_available_today));

drop policy if exists "Staff can manage menu option groups" on public.restaurant_option_groups;
create policy "Staff can manage menu option groups" on public.restaurant_option_groups
for all using (public.restaurant_has_permission('menu.manage')) with check (public.restaurant_has_permission('menu.manage'));

drop policy if exists "Public can read active options" on public.restaurant_options;
create policy "Public can read active options" on public.restaurant_options
for select using (is_active = true);

drop policy if exists "Staff can manage options" on public.restaurant_options;
create policy "Staff can manage options" on public.restaurant_options
for all using (public.restaurant_has_permission('menu.manage')) with check (public.restaurant_has_permission('menu.manage'));

drop policy if exists "Staff can read orders" on public.restaurant_orders;
create policy "Staff can read orders" on public.restaurant_orders
for select using (public.restaurant_has_permission('orders.read') or public.restaurant_has_permission('kitchen.manage'));

drop policy if exists "Public can create pending orders" on public.restaurant_orders;
create policy "Public can create pending orders" on public.restaurant_orders
for insert with check (
  status = 'pending'
  and payment_status = 'pending'
  and payment_method in ('cash', 'stripe')
  and subtotal >= 0
  and delivery_fee >= 0
  and service_fee >= 0
  and tax_amount >= 0
  and total >= subtotal
);

drop policy if exists "Staff can update orders" on public.restaurant_orders;
create policy "Staff can update orders" on public.restaurant_orders
for update using (public.restaurant_has_permission('orders.update') or public.restaurant_has_permission('kitchen.manage'))
with check (public.restaurant_has_permission('orders.update') or public.restaurant_has_permission('kitchen.manage'));

drop policy if exists "Staff can read order items" on public.restaurant_order_items;
create policy "Staff can read order items" on public.restaurant_order_items
for select using (public.restaurant_has_permission('orders.read') or public.restaurant_has_permission('kitchen.manage'));

drop policy if exists "Public can create order item snapshots" on public.restaurant_order_items;
create policy "Public can create order item snapshots" on public.restaurant_order_items
for insert with check (quantity > 0 and unit_price >= 0 and coalesce(array_length(add_ons, 1), 0) <= 20);

drop policy if exists "Staff can read status history" on public.restaurant_order_status_history;
create policy "Staff can read status history" on public.restaurant_order_status_history
for select using (public.restaurant_has_permission('orders.read') or public.restaurant_has_permission('kitchen.manage'));

drop policy if exists "Staff can insert status history" on public.restaurant_order_status_history;
create policy "Staff can insert status history" on public.restaurant_order_status_history
for insert with check (public.restaurant_has_permission('orders.update') or public.restaurant_has_permission('kitchen.manage'));

drop policy if exists "Public can create initial order status" on public.restaurant_order_status_history;
create policy "Public can create initial order status" on public.restaurant_order_status_history
for insert with check (from_status is null and to_status = 'pending' and visible_to_customer = true);

drop policy if exists "Staff can manage reservations" on public.restaurant_reservations;
create policy "Staff can manage reservations" on public.restaurant_reservations
for all using (public.restaurant_has_permission('reservations.manage')) with check (public.restaurant_has_permission('reservations.manage'));

drop policy if exists "Public can create pending reservations" on public.restaurant_reservations;
create policy "Public can create pending reservations" on public.restaurant_reservations
for insert with check (status = 'pending' and guests between 1 and 24);

drop policy if exists "Staff can manage reservation slots" on public.restaurant_reservation_slots;
create policy "Staff can manage reservation slots" on public.restaurant_reservation_slots
for all using (public.restaurant_has_permission('reservations.manage')) with check (public.restaurant_has_permission('reservations.manage'));

drop policy if exists "Users can read own notifications" on public.restaurant_notifications;
create policy "Users can read own notifications" on public.restaurant_notifications
for select using (user_id = auth.uid());

drop policy if exists "Staff can read operational notifications" on public.restaurant_notifications;
create policy "Staff can read operational notifications" on public.restaurant_notifications
for select using (public.restaurant_is_staff());

drop policy if exists "Staff can update notifications" on public.restaurant_notifications;
create policy "Staff can update notifications" on public.restaurant_notifications
for update using (public.restaurant_is_staff()) with check (public.restaurant_is_staff());

drop policy if exists "Staff can manage contact messages" on public.restaurant_contact_messages;
create policy "Staff can manage contact messages" on public.restaurant_contact_messages
for all using (public.restaurant_has_permission('content.manage') or public.restaurant_has_permission('customers.read'))
with check (public.restaurant_has_permission('content.manage') or public.restaurant_has_permission('customers.read'));

drop policy if exists "Public can create contact messages" on public.restaurant_contact_messages;
create policy "Public can create contact messages" on public.restaurant_contact_messages
for insert with check (status = 'new');

drop policy if exists "Staff can manage newsletter" on public.restaurant_newsletter_subscribers;
create policy "Staff can manage newsletter" on public.restaurant_newsletter_subscribers
for all using (public.restaurant_has_permission('content.manage')) with check (public.restaurant_has_permission('content.manage'));

drop policy if exists "Public can create newsletter opt-ins" on public.restaurant_newsletter_subscribers;
create policy "Public can create newsletter opt-ins" on public.restaurant_newsletter_subscribers
for insert with check (status = 'pending_opt_in' and consent_at is not null);

drop policy if exists "Users can read own loyalty account" on public.restaurant_loyalty_accounts;
create policy "Users can read own loyalty account" on public.restaurant_loyalty_accounts
for select using (customer_id = auth.uid());

drop policy if exists "Staff can manage loyalty" on public.restaurant_loyalty_accounts;
create policy "Staff can manage loyalty" on public.restaurant_loyalty_accounts
for all using (public.restaurant_has_permission('loyalty.manage')) with check (public.restaurant_has_permission('loyalty.manage'));

drop policy if exists "Staff can read loyalty transactions" on public.restaurant_loyalty_transactions;
create policy "Staff can read loyalty transactions" on public.restaurant_loyalty_transactions
for select using (public.restaurant_has_permission('loyalty.manage') or public.restaurant_has_permission('customers.read'));

drop policy if exists "Public can read approved reviews" on public.restaurant_customer_reviews;
create policy "Public can read approved reviews" on public.restaurant_customer_reviews
for select using (status = 'approved');

drop policy if exists "Customers can create pending reviews" on public.restaurant_customer_reviews;
create policy "Customers can create pending reviews" on public.restaurant_customer_reviews
for insert with check (customer_id = auth.uid() and status = 'pending');

drop policy if exists "Staff can moderate reviews" on public.restaurant_customer_reviews;
create policy "Staff can moderate reviews" on public.restaurant_customer_reviews
for all using (public.restaurant_has_permission('content.manage')) with check (public.restaurant_has_permission('content.manage'));

drop policy if exists "Public can read active gallery" on public.restaurant_gallery_items;
create policy "Public can read active gallery" on public.restaurant_gallery_items
for select using (is_active = true);

drop policy if exists "Staff can manage gallery" on public.restaurant_gallery_items;
create policy "Staff can manage gallery" on public.restaurant_gallery_items
for all using (public.restaurant_has_permission('content.manage')) with check (public.restaurant_has_permission('content.manage'));

drop policy if exists "Public can read active events" on public.restaurant_events;
create policy "Public can read active events" on public.restaurant_events
for select using (is_active = true);

drop policy if exists "Public can read published posts" on public.restaurant_blog_posts;
create policy "Public can read published posts" on public.restaurant_blog_posts
for select using (status = 'published');

drop policy if exists "Staff can manage content records" on public.restaurant_blog_posts;
create policy "Staff can manage content records" on public.restaurant_blog_posts
for all using (public.restaurant_has_permission('content.manage')) with check (public.restaurant_has_permission('content.manage'));

drop policy if exists "Public can read active faq" on public.restaurant_faq_entries;
create policy "Public can read active faq" on public.restaurant_faq_entries
for select using (is_active = true);

drop policy if exists "Public can read enabled homepage sections" on public.restaurant_homepage_sections;
create policy "Public can read enabled homepage sections" on public.restaurant_homepage_sections
for select using (is_enabled = true);

drop policy if exists "Staff can manage settings" on public.restaurant_business_settings;
create policy "Staff can manage settings" on public.restaurant_business_settings
for all using (public.restaurant_has_permission('settings.manage')) with check (public.restaurant_has_permission('settings.manage'));

drop policy if exists "Staff can read audit logs" on public.restaurant_audit_logs;
create policy "Staff can read audit logs" on public.restaurant_audit_logs
for select using (public.restaurant_has_permission('audit.read'));

drop policy if exists "Staff can insert audit logs" on public.restaurant_audit_logs;
create policy "Staff can insert audit logs" on public.restaurant_audit_logs
for insert with check (public.restaurant_is_staff());
