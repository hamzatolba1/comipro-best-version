begin;

create table public.recruitment_member_media (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.recruitment_members(user_id) on delete cascade,
  media_kind text not null check (media_kind in ('image', 'video')),
  storage_path text,
  external_url text,
  caption text not null default '' check (char_length(caption) <= 160),
  is_enabled boolean not null default true,
  is_published boolean not null default false,
  moderated_off boolean not null default false,
  sort_order integer not null default 0 check (sort_order between 0 and 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint recruitment_member_media_source check (
    (storage_path is not null and external_url is null) or
    (storage_path is null and external_url is not null)
  ),
  constraint recruitment_member_media_storage_path check (
    storage_path is null or storage_path ~ (
      '^' || member_id::text || '/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}[.](jpg|png|webp|mp4|webm)$'
    )
  ),
  constraint recruitment_member_media_external_url check (
    external_url is null or external_url ~* '^https://(www[.]youtube-nocookie[.]com/embed/[a-zA-Z0-9_-]{11}|player[.]vimeo[.]com/video/[0-9]{6,12})$'
  ),
  constraint recruitment_member_media_kind_source check (
    (media_kind = 'image' and storage_path ~ '[.](jpg|png|webp)$' and external_url is null) or
    (media_kind = 'video' and (
      (storage_path ~ '[.](mp4|webm)$' and external_url is null) or
      (storage_path is null and external_url is not null)
    ))
  )
);

create index recruitment_member_media_public_order
  on public.recruitment_member_media(member_id, sort_order, created_at)
  where is_published and is_enabled and not moderated_off;
create index recruitment_member_media_owner_order
  on public.recruitment_member_media(member_id, sort_order, created_at desc);

create trigger recruitment_member_media_touch_updated_at
  before update on public.recruitment_member_media
  for each row execute function public.touch_updated_at();

alter table public.recruitment_member_media enable row level security;
revoke all on public.recruitment_member_media from anon, authenticated;
grant select, delete on public.recruitment_member_media to authenticated;
grant insert(member_id, media_kind, storage_path, external_url, caption)
  on public.recruitment_member_media to authenticated;
grant update(caption, is_enabled, is_published, sort_order)
  on public.recruitment_member_media to authenticated;
grant all on public.recruitment_member_media to service_role;

create policy recruitment_member_media_owner_select
  on public.recruitment_member_media for select to authenticated
  using (member_id = (select auth.uid()) and public.recruitment_active((select auth.uid())));
create policy recruitment_member_media_owner_insert
  on public.recruitment_member_media for insert to authenticated
  with check (
    member_id = (select auth.uid()) and
    public.recruitment_active((select auth.uid())) and
    not is_published and not moderated_off
  );
create policy recruitment_member_media_owner_update
  on public.recruitment_member_media for update to authenticated
  using (member_id = (select auth.uid()) and public.recruitment_active((select auth.uid())))
  with check (member_id = (select auth.uid()) and public.recruitment_active((select auth.uid())));
create policy recruitment_member_media_owner_delete
  on public.recruitment_member_media for delete to authenticated
  using (member_id = (select auth.uid()) and public.recruitment_active((select auth.uid())));

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values (
  'recruitment-member-media',
  'recruitment-member-media',
  false,
  26214400,
  array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm']
)
on conflict (id) do update set
  name = excluded.name,
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy recruitment_member_media_storage_select
  on storage.objects for select to authenticated
  using (
    bucket_id = 'recruitment-member-media' and
    (storage.foldername(name))[1] = (select auth.uid()::text) and
    public.recruitment_active((select auth.uid()))
  );
create policy recruitment_member_media_storage_insert
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'recruitment-member-media' and
    (storage.foldername(name))[1] = (select auth.uid()::text) and
    public.recruitment_active((select auth.uid()))
  );
create policy recruitment_member_media_storage_update
  on storage.objects for update to authenticated
  using (
    bucket_id = 'recruitment-member-media' and
    (storage.foldername(name))[1] = (select auth.uid()::text) and
    public.recruitment_active((select auth.uid()))
  )
  with check (
    bucket_id = 'recruitment-member-media' and
    (storage.foldername(name))[1] = (select auth.uid()::text) and
    public.recruitment_active((select auth.uid()))
  );
create policy recruitment_member_media_storage_delete
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'recruitment-member-media' and
    (storage.foldername(name))[1] = (select auth.uid()::text) and
    public.recruitment_active((select auth.uid()))
  );

commit;
