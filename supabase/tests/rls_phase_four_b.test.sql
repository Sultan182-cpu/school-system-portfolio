begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

select has_table('public','school_locations','جدول المواقع موجود');
select has_table('public','safety_categories','جدول التصنيفات موجود');
select has_table('public','safety_checklist_templates','جدول القوالب موجود');
select has_table('public','safety_checklist_items','جدول عناصر القوالب موجود');
select has_table('public','safety_inspections','جدول الجولات موجود');
select has_table('public','safety_inspection_items','جدول نسخة عناصر الجولة موجود');
select has_table('public','safety_findings','جدول المخاطر موجود');
select has_table('public','safety_inspection_events','Timeline الجولات موجود');
select has_table('public','safety_finding_events','Timeline المخاطر موجود');
select has_view('public','safety_inspection_list','عرض ملخص الجولات موجود');
select has_type('public','safety_inspection_status','نوع حالة الجولة موجود');
select has_type('public','safety_finding_status','نوع حالة الخطر موجود');
select is((select count(*)::integer from public.permissions where key like 'safety\_%' escape '\'),26,'أضيفت ست وعشرون صلاحية دقيقة');
select is(private.safety_risk_level('low','unlikely')::text,'low','حساب الخطر المنخفض موحد');
select is(private.safety_risk_level('high','likely')::text,'high','حساب الخطر العالي موحد');
select is(private.safety_risk_level('critical','almost_certain')::text,'critical','حساب الخطر الحرج موحد');

select ok((select bool_and(relrowsecurity) from pg_class where oid in ('public.school_locations'::regclass,'public.safety_categories'::regclass,'public.safety_checklist_templates'::regclass,'public.safety_checklist_items'::regclass,'public.safety_inspections'::regclass,'public.safety_inspection_items'::regclass,'public.safety_findings'::regclass,'public.safety_inspection_events'::regclass,'public.safety_finding_events'::regclass)),'RLS فعال على جميع جداول 4B');
select ok(not has_table_privilege('anon','public.safety_inspections','SELECT'),'anon لا يقرأ الجولات');
select ok(has_table_privilege('authenticated','public.safety_inspections','SELECT'),'Grant القراءة صريح للمصادق');
select ok(not has_table_privilege('authenticated','public.safety_inspections','INSERT'),'الإنشاء المباشر ممنوع');
select ok(not has_table_privilege('authenticated','public.safety_inspections','UPDATE'),'التعديل المباشر ممنوع');
select ok(not has_table_privilege('authenticated','public.safety_findings','DELETE'),'الحذف ممنوع');
select ok(not has_function_privilege('anon','public.create_safety_inspection(jsonb)','EXECUTE'),'anon لا ينفذ RPC');
select ok(not has_function_privilege('anon','public.record_safety_no_action_decision(uuid,uuid,integer,text)','EXECUTE'),'anon لا يعتمد قرار عدم الإجراء');
select ok(has_function_privilege('authenticated','public.record_safety_no_action_decision(uuid,uuid,integer,text)','EXECUTE'),'منح RPC قرار عدم الإجراء صريح للمصادق');
select ok((select 'security_invoker=true'=any(coalesce(reloptions,array[]::text[])) from pg_class where oid='public.safety_inspection_list'::regclass),'عرض الملخص يعمل بصلاحيات المستدعي');
select ok(not exists(select 1 from pg_policies where schemaname='public' and tablename like 'safety%' and (coalesce(qual,'')='true' or coalesce(with_check,'')='true')),'لا توجد سياسة using true');
select ok(exists(select 1 from pg_indexes where indexname='safety_inspections_list_idx'),'فهرس قائمة الجولات موجود');
select ok(exists(select 1 from pg_indexes where indexname='safety_findings_assignee_idx'),'فهرس معالجة المخاطر موجود');

set local role authenticated;
select set_config('request.jwt.claim.sub','d9000000-0000-4000-8000-000000000001',true);
select is((select count(*)::integer from public.safety_inspections),5,'مدير المدرسة يرى جولات مدرسته فقط');
select is((select count(*)::integer from public.safety_findings),5,'المدير المخول يرى الخطر المقيد');
select is((select count(*)::integer from public.school_locations where school_id='11000000-0000-4000-8000-000000000001'),0,'مواقع المدرسة الأخرى معزولة');
select throws_ok($$update public.safety_inspections set status='completed' where id='71000000-0000-4000-8000-000000000001'$$,'42501',null,'التحديث المباشر ممنوع بالمنح');
select throws_ok($$select public.create_safety_inspection('{"title":"ربط عابر","template_id":"6f100000-0000-4000-8000-000000000001","location_id":"6d000000-0000-4000-8000-000000000003","inspection_type":"ad_hoc","assigned_to":"d9100000-0000-4000-8000-000000000001","priority":"medium"}'::jsonb)$$,'P0002','active_template_not_found','قالب مدرسة أخرى مرفوض');
select throws_ok($$select public.create_safety_inspection('{"title":"موقع عابر","template_id":"6f000000-0000-4000-8000-000000000001","location_id":"6d100000-0000-4000-8000-000000000001","inspection_type":"ad_hoc","assigned_to":"d9100000-0000-4000-8000-000000000001","priority":"medium"}'::jsonb)$$,'P0002','active_location_not_found','موقع مدرسة أخرى مرفوض');
select throws_ok($$select public.create_safety_inspection('{"title":"مسؤول عابر","template_id":"6f000000-0000-4000-8000-000000000001","location_id":"6d000000-0000-4000-8000-000000000003","inspection_type":"ad_hoc","assigned_to":"d9200000-0000-4000-8000-000000000001","priority":"medium"}'::jsonb)$$,'P0002','active_assignee_not_found','مسؤول مدرسة أخرى مرفوض');
select throws_ok($$select public.create_safety_inspection('{"school_id":"11000000-0000-4000-8000-000000000001","title":"حقل محمي","template_id":"6f000000-0000-4000-8000-000000000001","location_id":"6d000000-0000-4000-8000-000000000003","inspection_type":"ad_hoc","assigned_to":"d9100000-0000-4000-8000-000000000001","priority":"medium"}'::jsonb)$$,'42501','protected_field','school_id من العميل مرفوض');
select throws_ok($$select public.start_safety_inspection('71000000-0000-4000-8000-000000000001',99)$$,'40001','inspection_version_conflict','نسخة الجولة القديمة مرفوضة');
select lives_ok($$select public.start_safety_inspection('71000000-0000-4000-8000-000000000001',1)$$,'بدء الجولة المسندة مسموح');
select throws_ok($$select public.save_safety_inspection_results('71000000-0000-4000-8000-000000000001',2,'[{"id":"72000000-0000-4000-8000-000000000001","result":"compliant","no_action_reason":"لا إجراء"}]'::jsonb)$$,'42501','protected_field','منفذ الجولة لا يقرر عدم الإجراء');
select lives_ok($$select public.save_safety_inspection_results('71000000-0000-4000-8000-000000000001',2,'[{"id":"72000000-0000-4000-8000-000000000001","result":"compliant"},{"id":"72000000-0000-4000-8000-000000000002","result":"needs_attention","finding_summary":"ملاحظة عامة تحتاج مراجعة"}]'::jsonb)$$,'حفظ النتائج دفعي ذري');
select lives_ok($$select public.submit_safety_inspection('71000000-0000-4000-8000-000000000001',3)$$,'الإرسال بعد اكتمال الإلزامي مسموح');
select lives_ok($$select public.record_safety_no_action_decision('71000000-0000-4000-8000-000000000001','72000000-0000-4000-8000-000000000002',4,'الملاحظة إرشادية وعولجت أثناء الجولة')$$,'المراجع يستطيع توثيق عدم الحاجة لإجراء');
select is((select no_action_reason from public.safety_inspection_items where id='72000000-0000-4000-8000-000000000002'),'الملاحظة إرشادية وعولجت أثناء الجولة','سبب عدم الإجراء محفوظ في النسخة');
select is((select count(*)::integer from public.safety_inspection_list where id='71000000-0000-4000-8000-000000000001' and total_items=2 and answered_items=2 and finding_count=0),1,'عرض القائمة يعيد تجميعًا صحيحًا دون تحميل الأبناء');
select throws_ok($$select public.save_safety_inspection_results('71000000-0000-4000-8000-000000000001',5,'[]'::jsonb)$$,'22023','invalid_results_payload','نتائج الجولة المرسلة مقفلة');
select throws_ok($$select public.transition_safety_inspection('71000000-0000-4000-8000-000000000002',2,'complete',null)$$,'23514','invalid_inspection_transition','لا إكمال قبل المراجعة');
select throws_ok($$select public.transition_safety_finding('73000000-0000-4000-8000-000000000001',1,'close',null)$$,'23514','invalid_finding_transition','لا إغلاق قبل التحقق');
select throws_ok($$select public.assign_safety_finding('73000000-0000-4000-8000-000000000002',1,'d9100000-0000-4000-8000-000000000001',null)$$,'23514','invalid_finding_assignment','الخطر المتوسط فأعلى يتطلب موعدًا');
select throws_ok($$select public.create_safety_finding('{"school_id":"11000000-0000-4000-8000-000000000001","location_id":"6d000000-0000-4000-8000-000000000001","category_id":"6e000000-0000-4000-8000-000000000001","title":"خطر محمي","description":"وصف عام آمن","severity":"low","likelihood":"unlikely"}'::jsonb)$$,'42501','protected_field','حقول الخطر المحمية مرفوضة');

reset role;
select throws_ok($$delete from public.school_locations where id='6d000000-0000-4000-8000-000000000003'$$,'42501','safety_records_cannot_be_deleted','لا حذف نهائي للمواقع');
select throws_ok($$update public.school_locations set parent_location_id='6d000000-0000-4000-8000-000000000003' where id='6d000000-0000-4000-8000-000000000001'$$,'23514','safety_location_cycle','حلقات شجرة المواقع ممنوعة');
select throws_ok($$insert into public.school_locations(school_id,parent_location_id,name,location_type,created_by) values('10000000-0000-4000-8000-000000000001','6d100000-0000-4000-8000-000000000001','موقع عابر','other','d9000000-0000-4000-8000-000000000001')$$,'23503',null,'العلاقة الهرمية العابرة للمدرسة مرفوضة');

delete from public.role_permissions
where role_id='30000000-0000-4000-8000-000000000001'
and permission_id in (
 select id from public.permissions
 where key in ('safety_inspections.review','safety_restricted.view')
);
set local role authenticated;
select set_config('request.jwt.claim.sub','d9000000-0000-4000-8000-000000000001',true);
select is((select count(*)::integer from public.safety_findings),4,'الخطر المقيد مخفي دون صلاحية مستقلة');
select throws_ok($$select public.record_safety_no_action_decision('71000000-0000-4000-8000-000000000002','72000000-0000-4000-8000-000000000004',2,'قرار غير مصرح')$$,'42501','permission_denied','اعتماد عدم الإجراء يتطلب صلاحية المراجعة');
select * from finish();
rollback;
