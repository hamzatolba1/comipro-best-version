begin;

alter table public.recruitment_member_media
  add column is_presentation boolean not null default false,
  add constraint recruitment_member_media_presentation_video
    check (
      not is_presentation or (
        media_kind = 'video' and is_enabled and is_published and not moderated_off
      )
    );

with eligible_videos as (
  select distinct on (member_id) id
  from public.recruitment_member_media
  where media_kind = 'video'
    and is_enabled
    and is_published
    and not moderated_off
    and (
      external_url ~ '^https://www[.]youtube-nocookie[.]com/embed/[A-Za-z0-9_-]{11}$'
      or (external_url is null and storage_path ~ '[.](mp4|webm)$')
    )
  order by member_id, sort_order, created_at, id
)
update public.recruitment_member_media media
set is_presentation = true
from eligible_videos
where media.id = eligible_videos.id;

create unique index recruitment_member_media_one_presentation_per_member
  on public.recruitment_member_media(member_id)
  where is_presentation;

grant update(is_presentation)
  on public.recruitment_member_media to authenticated;

create or replace function public.recruitment_choose_presentation_media(
  p_media_id uuid
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_member_id uuid := auth.uid();
begin
  if v_member_id is null or not public.recruitment_active(v_member_id) then
    raise exception using errcode = '42501', message = 'Active member required';
  end if;

  update public.recruitment_member_media
  set is_presentation = false
  where member_id = v_member_id and is_presentation;

  update public.recruitment_member_media
  set is_presentation = true
  where id = p_media_id
    and member_id = v_member_id
    and media_kind = 'video'
    and is_enabled
    and is_published
    and not moderated_off
    and (
      external_url ~ '^https://www[.]youtube-nocookie[.]com/embed/[A-Za-z0-9_-]{11}$'
      or (external_url is null and storage_path ~ '[.](mp4|webm)$')
    );

  if not found then
    raise exception using errcode = '22023', message = 'Video is not eligible for presentation';
  end if;
end;
$$;

revoke all on function public.recruitment_choose_presentation_media(uuid)
  from public, anon;
grant execute on function public.recruitment_choose_presentation_media(uuid)
  to authenticated;

commit;
