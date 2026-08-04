begin;
create extension if not exists pgtap with schema extensions;
select plan(28);

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  phone_change_token, email_change_token_current, reauthentication_token,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('e5000000-0000-4000-8000-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','phase5b-admin@example.invalid','',now(),'','','','','','','','{"provider":"email","providers":["email"]}','{}',now(),now()),
  ('e5000000-0000-4000-8000-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','phase5b-manager@example.invalid','',now(),'','','','','','','','{"provider":"email","providers":["email"]}','{}',now(),now()),
  ('e5000000-0000-4000-8000-000000000003','00000000-0000-0000-0000-000000000000','authenticated','authenticated','phase5b-invitee@example.invalid','',now(),'','','','','','','','{"provider":"email","providers":["email"]}','{}',now(),now()),
  ('e5000000-0000-4000-8000-000000000004','00000000-0000-0000-0000-000000000000','authenticated','authenticated','phase5b-other@example.invalid','',now(),'','','','','','','','{"provider":"email","providers":["email"]}','{}',now(),now());

insert into public.schools (id,name,code) values
  ('e5100000-0000-4000-8000-000000000001','مدرسة مستخدمي الاختبار','P5B-A'),
  ('e5100000-0000-4000-8000-000000000002','مدرسة مستخدمين معزولة','P5B-B');
insert into public.profiles (id,full_name,active_school_id) values
  ('e5000000-0000-4000-8000-000000000001','مدير اختبار المستخدمين','e5100000-0000-4000-8000-000000000001'),
  ('e5000000-0000-4000-8000-000000000002','مدير وصول محدود','e5100000-0000-4000-8000-000000000001'),
  ('e5000000-0000-4000-8000-000000000004','مستخدم المدرسة المعزولة','e5100000-0000-4000-8000-000000000002');
insert into public.school_members (id,school_id,user_id,status) values
  ('e5200000-0000-4000-8000-000000000001','e5100000-0000-4000-8000-000000000001','e5000000-0000-4000-8000-000000000001','active'),
  ('e5200000-0000-4000-8000-000000000002','e5100000-0000-4000-8000-000000000001','e5000000-0000-4000-8000-000000000002','active'),
  ('e5200000-0000-4000-8000-000000000004','e5100000-0000-4000-8000-000000000002','e5000000-0000-4000-8000-000000000004','active');
insert into public.roles (id,school_id,key,name) values
  ('e5300000-0000-4000-8000-000000000001','e5100000-0000-4000-8000-000000000001','school-admin','مدير المدرسة'),
  ('e5300000-0000-4000-8000-000000000002','e5100000-0000-4000-8000-000000000001','access-manager','مدير وصول محدود'),
  ('e5300000-0000-4000-8000-000000000003','e5100000-0000-4000-8000-000000000001','teacher','معلم'),
  ('e5300000-0000-4000-8000-000000000004','e5100000-0000-4000-8000-000000000002','school-admin','مدير المدرسة المعزولة');
insert into public.role_permissions(role_id,permission_id)
select 'e5300000-0000-4000-8000-000000000001',id from public.permissions
where key in ('users.view','users.invite','users.update','users.disable','users.reactivate','invitations.view','invitations.create','invitations.resend','invitations.cancel','roles.view','roles.assign','roles.remove','roles.review','user_staff_links.view','user_staff_links.manage','access_logs.view','access_logs.export','user_sessions.view','user_sessions.revoke');
insert into public.role_permissions(role_id,permission_id)
select 'e5300000-0000-4000-8000-000000000002',id from public.permissions where key in ('users.view','users.disable');
insert into public.school_member_roles(school_member_id,school_id,role_id) values
  ('e5200000-0000-4000-8000-000000000001','e5100000-0000-4000-8000-000000000001','e5300000-0000-4000-8000-000000000001'),
  ('e5200000-0000-4000-8000-000000000002','e5100000-0000-4000-8000-000000000001','e5300000-0000-4000-8000-000000000002'),
  ('e5200000-0000-4000-8000-000000000004','e5100000-0000-4000-8000-000000000002','e5300000-0000-4000-8000-000000000004');

insert into public.school_invitations(id,school_id,email,full_name,role_id,status,expires_at,created_by) values
  ('e5400000-0000-4000-8000-000000000001','e5100000-0000-4000-8000-000000000001','phase5b-invitee@example.invalid','مستخدم مدعو للاختبار','e5300000-0000-4000-8000-000000000003','pending',now()+interval '7 days','e5000000-0000-4000-8000-000000000001'),
  ('e5400000-0000-4000-8000-000000000002','e5100000-0000-4000-8000-000000000002','other-invite@example.invalid','دعوة مدرسة أخرى','e5300000-0000-4000-8000-000000000004','pending',now()+interval '7 days','e5000000-0000-4000-8000-000000000004');

set local role authenticated;
select set_config('request.jwt.claim.sub','e5000000-0000-4000-8000-000000000001',true);

select ok(private.has_school_permission('e5100000-0000-4000-8000-000000000001','invitations.create'),'مدير المدرسة يحمل صلاحية إنشاء الدعوات');
select is((select count(*)::integer from public.school_invitations),1,'RLS يعزل دعوات المدرسة الأخرى');
select is((select count(*)::integer from public.access_events),0,'لا تظهر أحداث مدرسة أخرى');
select throws_ok($$insert into public.school_invitations(school_id,email,full_name,role_id,expires_at,created_by) values('e5100000-0000-4000-8000-000000000001','direct@example.invalid','إدخال مباشر','e5300000-0000-4000-8000-000000000003',now()+interval '1 day','e5000000-0000-4000-8000-000000000001')$$,'42501',null,'لا يسمح بالإدخال المباشر للدعوات');
select lives_ok($$select public.create_school_invitation('{"email":"new-invite@example.invalid","full_name":"دعوة جديدة","role_id":"e5300000-0000-4000-8000-000000000003","staff_id":"","validity_days":3}'::jsonb)$$,'إنشاء الدعوة عبر RPC ينجح');
select throws_ok($$select public.create_school_invitation('{"email":"new-invite@example.invalid","full_name":"دعوة مكررة","role_id":"e5300000-0000-4000-8000-000000000003","staff_id":"","validity_days":3}'::jsonb)$$,'23505','active_invitation_exists','يمنع تكرار دعوة معلقة للبريد والمدرسة');
select throws_ok($$select public.create_school_invitation('{"email":"cross@example.invalid","full_name":"دور مدرسة أخرى","role_id":"e5300000-0000-4000-8000-000000000004","validity_days":3}'::jsonb)$$,'42501','permission_denied','لا يمكن دعوة دور من مدرسة أخرى');
select lives_ok($$select * from public.get_invitation_delivery('e5400000-0000-4000-8000-000000000001',false)$$,'تجهيز تسليم الدعوة ينجح');
select throws_ok($$select * from public.get_invitation_delivery('e5400000-0000-4000-8000-000000000001',true)$$,'55000','invitation_resend_rate_limited','إعادة الإرسال محدودة المعدل');
select lives_ok($$select public.cancel_school_invitation((select id from public.school_invitations where email='new-invite@example.invalid'))$$,'إلغاء الدعوة المعلقة ينجح');
select is((select status::text from public.school_invitations where email='new-invite@example.invalid'),'cancelled','الإلغاء يحفظ الحالة ولا يحذف السجل');

select set_config('request.jwt.claim.sub','e5000000-0000-4000-8000-000000000003',true);
select lives_ok($$select public.accept_school_invitation('e5400000-0000-4000-8000-000000000001')$$,'قبول الدعوة المطابقة ينجح ذريًا');
select set_config('request.jwt.claim.sub','e5000000-0000-4000-8000-000000000001',true);
select is((select status::text from public.school_invitations where id='e5400000-0000-4000-8000-000000000001'),'accepted','الدعوة تصبح مقبولة');
select is((select status::text from public.school_members where school_id='e5100000-0000-4000-8000-000000000001' and user_id='e5000000-0000-4000-8000-000000000003'),'active','القبول ينشئ عضوية فعالة');
select is((select count(*)::integer from public.school_member_roles where school_id='e5100000-0000-4000-8000-000000000001' and school_member_id=(select id from public.school_members where user_id='e5000000-0000-4000-8000-000000000003')),1,'القبول يسند الدور المدعو');
select throws_ok($$select public.accept_school_invitation('e5400000-0000-4000-8000-000000000001')$$,'23514','invitation_not_pending','لا تقبل الدعوة مرتين');

select lives_ok($$select public.set_school_member_status((select id from public.school_members where user_id='e5000000-0000-4000-8000-000000000003'),'disabled','مراجعة اختبار')$$,'تعطيل عضو آخر ينجح');
select lives_ok($$select public.set_school_member_status((select id from public.school_members where user_id='e5000000-0000-4000-8000-000000000003'),'active','إعادة تفعيل اختبار')$$,'إعادة تفعيل العضو تنجح');
select throws_ok($$select public.set_school_member_status('e5200000-0000-4000-8000-000000000001','disabled','محاولة ذاتية')$$,'23514','self_membership_change_forbidden','تغيير حالة العضوية الذاتية محظور');
select throws_ok($$select public.assign_school_member_role('e5200000-0000-4000-8000-000000000001','e5300000-0000-4000-8000-000000000003')$$,'23514','self_role_change_forbidden','إسناد الدور للنفس محظور');
select throws_ok($$select public.get_school_user_details('e5200000-0000-4000-8000-000000000004')$$,'P0002','member_not_found','تفاصيل عضو مدرسة أخرى معزولة');
select lives_ok($$select public.record_my_access_event('login_success','success','اختبار آمن')$$,'تسجيل حدث ذاتي مسموح ينجح');
select throws_ok($$select public.record_my_access_event('unknown_event','success',null)$$,'22023','access_event_not_allowed','نوع حدث غير مسموح مرفوض');

select set_config('request.jwt.claim.sub','e5000000-0000-4000-8000-000000000002',true);
select throws_ok($$select public.set_school_member_status('e5200000-0000-4000-8000-000000000001','disabled','محاولة تعطيل آخر مدير')$$,'23514','last_school_admin_required','آخر مدير فعال محمي');
select throws_ok($$select public.assign_school_member_role('e5200000-0000-4000-8000-000000000003','e5300000-0000-4000-8000-000000000001')$$,'42501','permission_denied','مدير الوصول المحدود لا يسند دور المدير');

reset role;
select throws_ok($$update public.role_assignment_history set action='removed' where id=(select min(id) from public.role_assignment_history)$$,'42501','append_only_record','سجل الأدوار غير قابل للتعديل حتى بصلاحية قاعدة مرتفعة');
select throws_ok($$insert into public.access_events(school_id,event_type,metadata) values('e5100000-0000-4000-8000-000000000001','login_success','{"token":"secret"}')$$,'23514',null,'بيانات الوصول الحساسة مرفوضة');
select ok(exists(select 1 from public.membership_status_history where school_id='e5100000-0000-4000-8000-000000000001'),'تاريخ العضوية محفوظ');

select * from finish();
rollback;
