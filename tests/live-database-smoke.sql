-- Run as the database owner. All fixtures and their side effects are rolled back.
begin;
set local statement_timeout='30s';
insert into auth.users(id,email,raw_user_meta_data)
values('cd575ac0-e919-4d3b-aeda-a292071a7173','release-check@example.invalid','{"full_name":"Release Check"}');
set local role authenticated;
set local request.jwt.claim.sub='cd575ac0-e919-4d3b-aeda-a292071a7173';
do $$
begin
  if not public.account_enabled(auth.uid()) then raise exception 'profile bootstrap failed'; end if;
  begin
    update public.profiles set role='admin' where id=auth.uid();
    raise exception 'role escalation was allowed';
  exception when insufficient_privilege then null;
  end;
end $$;
insert into public.orders(id,user_id,service_slug,service_title,requirements,status)
values('01265024-b211-40a4-a450-5d9675f27c1d',auth.uid(),'website-development','Release verification',repeat('x',5000),'submitted');
select public.send_order_message('01265024-b211-40a4-a450-5d9675f27c1d','Release client message','f9c57d61-d217-41cf-92e3-80293db750fa');
select public.send_order_message('01265024-b211-40a4-a450-5d9675f27c1d','Release client message','f9c57d61-d217-41cf-92e3-80293db750fa');
insert into public.saved_services(user_id,service_slug) values(auth.uid(),'website-development');
insert into public.support_tickets(user_id,subject,description)
values(auth.uid(),'Release check','Transactional support verification');
set local request.jwt.claim.sub='d005c4e6-fef7-42d7-92a5-02f56e4572d5';
select public.transition_order('01265024-b211-40a4-a450-5d9675f27c1d','submitted','under_review','Release check',true);
select public.send_order_message('01265024-b211-40a4-a450-5d9675f27c1d','Release admin reply','06e1d952-07c0-4b0f-b828-25f35494ace5');
select public.respond_to_support((select id from public.support_tickets where user_id='cd575ac0-e919-4d3b-aeda-a292071a7173'),'Release support reply','resolved');
do $$
begin
  if (select count(*) from public.messages where order_id='01265024-b211-40a4-a450-5d9675f27c1d')<>3 then raise exception 'message persistence or retry failed'; end if;
  if (select count(*) from public.order_events where order_id='01265024-b211-40a4-a450-5d9675f27c1d')<>2 then raise exception 'order history failed'; end if;
  if not exists(select 1 from public.support_tickets where user_id='cd575ac0-e919-4d3b-aeda-a292071a7173' and status='resolved' and reply='Release support reply') then raise exception 'support reply failed'; end if;
end $$;
reset role;
set local request.jwt.claim.sub='';
set local role service_role;
select public.submit_recruitment_application(repeat('9',64),repeat('8',64),'{"consent":true,"full_name":"Release Check","phone":"+12025550123","city":"Test City","category":"digital","email":"release-check@example.invalid","consent_version":"test","consent_text":"Transactional test only"}');
reset role;
select json_build_object('profile_role_guard',true,'order_and_history',true,'idempotent_chat',true,'support_reply',true,'saved_services',true,'recruitment_submission',true,'test_data_committed',false) as verified;
rollback;
