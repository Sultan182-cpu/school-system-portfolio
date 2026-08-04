begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

select is((select count(*)::integer from public.permissions where key like 'reports.%'),18,'أضيفت ثماني عشرة صلاحية تقارير دقيقة');
select has_function('public','get_operational_report',array['text','date','date','jsonb'],'دالة التقرير موجودة');
select has_function('public','export_operational_report',array['text','date','date','jsonb'],'دالة التصدير موجودة');
select ok(not has_function_privilege('anon','public.get_operational_report(text,date,date,jsonb)','EXECUTE'),'anon لا ينفذ التقارير');
select ok(not has_function_privilege('anon','public.export_operational_report(text,date,date,jsonb)','EXECUTE'),'anon لا ينفذ التصدير');
select ok(has_function_privilege('authenticated','public.get_operational_report(text,date,date,jsonb)','EXECUTE'),'المصادق يملك grant صريحًا للتقرير');
select ok(has_function_privilege('authenticated','public.export_operational_report(text,date,date,jsonb)','EXECUTE'),'المصادق يملك grant صريحًا للتصدير');
select ok(not has_function_privilege('authenticated','private.operational_report_slice(text,uuid,date,date,jsonb,boolean,integer)','EXECUTE'),'طبقة التجميع الخاصة غير قابلة للاستدعاء');
select ok(exists(select 1 from pg_indexes where indexname='follow_ups_report_period_idx'),'فهرس فترة المتابعات موجود');
select ok(exists(select 1 from pg_indexes where indexname='safety_findings_report_period_idx'),'فهرس فترة السلامة موجود');
select ok(exists(select 1 from pg_indexes where indexname='maintenance_requests_report_period_idx'),'فهرس فترة الصيانة موجود');

set local role authenticated;
select set_config('request.jwt.claim.sub','d9000000-0000-4000-8000-000000000001',true);
select lives_ok($$select public.get_operational_report('academic','2026-07-01','2026-08-02','{}')$$,'المدير يقرأ التقرير الأكاديمي');
select lives_ok($$select public.get_operational_report('student_attendance','2026-07-01','2026-08-02','{}')$$,'المدير يقرأ تقرير حضور الطلاب');
select lives_ok($$select public.get_operational_report('staff_attendance','2026-07-01','2026-08-02','{}')$$,'المدير يقرأ تقرير حضور الموظفين');
select lives_ok($$select public.get_operational_report('follow_ups','2026-07-01','2026-08-02','{}')$$,'المدير يقرأ تقرير المتابعات');
select lives_ok($$select public.get_operational_report('safety','2026-07-01','2026-08-02','{}')$$,'المدير يقرأ تقرير السلامة');
select lives_ok($$select public.get_operational_report('assets','2026-07-01','2026-08-02','{}')$$,'المدير يقرأ تقرير الأصول');
select lives_ok($$select public.get_operational_report('maintenance','2026-07-01','2026-08-02','{}')$$,'المدير يقرأ تقرير الصيانة');
select is((public.get_operational_report('assets','2026-07-01','2026-08-02','{}')->'metrics'->>'total_assets')::integer,4,'تقرير الأصول معزول للمدرسة النشطة');
select throws_ok($$select public.get_operational_report('assets','2026-01-01','2028-02-01','{}')$$,'22023','report_period_invalid','الفترة الزائدة مرفوضة');
select throws_ok($$select public.get_operational_report('assets','2026-07-01','2026-08-02','{"school_id":"11000000-0000-4000-8000-000000000001"}')$$,'22023','report_filter_not_allowed','school_id مرفوض');
select throws_ok($$select public.get_operational_report('assets','2026-07-01','2026-08-02','{"category_id":"bad"}')$$,'22023','report_filter_uuid_invalid','UUID المرشح غير الصالح مرفوض');
select lives_ok($$select public.export_operational_report('assets','2026-07-01','2026-08-02','{}')$$,'التصدير المخول ينجح');
select ok(exists(select 1 from public.audit_logs where action='report.exported' and metadata->>'report'='assets' and not (metadata ? 'rows')),'التصدير مدقق دون محتوى الصفوف');

reset role;
delete from public.role_permissions where role_id='30000000-0000-4000-8000-000000000001' and permission_id=(select id from public.permissions where key='reports.assets.export');
set local role authenticated;
select set_config('request.jwt.claim.sub','d9000000-0000-4000-8000-000000000001',true);
select lives_ok($$select public.get_operational_report('assets','2026-07-01','2026-08-02','{}')$$,'العرض مستقل عن التصدير');
select throws_ok($$select public.export_operational_report('assets','2026-07-01','2026-08-02','{}')$$,'42501','permission_denied','التصدير يتطلب صلاحية مستقلة');

reset role;
delete from public.role_permissions where role_id='30000000-0000-4000-8000-000000000001' and permission_id=(select id from public.permissions where key='reports.restricted.view');
set local role authenticated;
select set_config('request.jwt.claim.sub','d9000000-0000-4000-8000-000000000001',true);
select is(public.get_operational_report('follow_ups','2026-07-01','2026-08-02','{}')->>'restricted_included','false','المقيد لا يدخل دون صلاحية التقرير المستقلة');

select * from finish();
rollback;
