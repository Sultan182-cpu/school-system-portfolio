-- بيانات تطويرية غير شخصية وقابلة لإعادة التشغيل.
-- إنشاء مستخدم Auth والملف والعضوية يتم عبر scripts/create-local-admin.mjs
-- باستخدام متغيرات بيئة محلية غير محفوظة في Git.

insert into public.schools (id, name, code)
values (
  '10000000-0000-4000-8000-000000000001',
  'مدرسة التميز النموذجية',
  'DEMO-001'
)
on conflict (id) do update
set name = excluded.name,
    code = excluded.code;

insert into public.roles (id, school_id, key, name)
values (
  '30000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000001',
  'school-admin',
  'مدير المدرسة'
)
on conflict (school_id, key) do update
set name = excluded.name;

insert into public.role_permissions (role_id, permission_id)
select
  '30000000-0000-4000-8000-000000000001',
  permission.id
from public.permissions as permission
where permission.key in (
  'dashboard.view',
  'users.view',
  'settings.view',
  'academic_structure.view',
  'academic_structure.create',
  'academic_structure.update',
  'academic_structure.archive',
  'students.view',
  'students.create',
  'students.update',
  'students.archive',
  'students.export',
  'guardians.view',
  'guardians.create',
  'guardians.update',
  'guardians.archive',
  'staff.view',
  'staff.create',
  'staff.update',
  'staff.archive',
  'staff.export',
  'subjects.view',
  'subjects.create',
  'subjects.update',
  'subjects.archive',
  'teacher_assignments.view',
  'teacher_assignments.create',
  'teacher_assignments.update',
  'teacher_assignments.archive',
  'student_attendance.view',
  'student_attendance.create',
  'student_attendance.update',
  'student_attendance.submit',
  'student_attendance.return',
  'student_attendance.approve',
  'student_attendance.reopen',
  'student_attendance.lock',
  'student_excuses.view',
  'student_excuses.create',
  'student_excuses.review',
  'student_excuses.archive',
  'staff_attendance.view',
  'staff_attendance.create',
  'staff_attendance.update',
  'staff_attendance.submit',
  'staff_attendance.return',
  'staff_attendance.approve',
  'staff_attendance.reopen',
  'staff_attendance.lock',
  'staff_excuses.view',
  'staff_excuses.create',
  'staff_excuses.review',
  'staff_excuses.archive',
  'follow_ups.view',
  'follow_ups.create',
  'follow_ups.update',
  'follow_ups.assign',
  'follow_ups.change-status',
  'follow_ups.complete',
  'follow_ups.reopen',
  'follow_ups.archive',
  'follow_ups.restricted-view',
  'follow_ups.restricted-manage',
  'follow_ups.scope-school',
  'follow_ups.scope-students',
  'follow_up_comments.view',
  'follow_up_comments.create',
  'follow_up_categories.view',
  'follow_up_categories.manage',
  'safety_locations.view', 'safety_locations.manage',
  'safety_templates.view', 'safety_templates.create',
  'safety_templates.update', 'safety_templates.archive',
  'safety_inspections.view', 'safety_inspections.create',
  'safety_inspections.assign', 'safety_inspections.execute',
  'safety_inspections.submit', 'safety_inspections.review',
  'safety_inspections.complete', 'safety_inspections.reopen',
  'safety_inspections.archive', 'safety_findings.view',
  'safety_findings.create', 'safety_findings.assign',
  'safety_findings.update', 'safety_findings.resolve',
  'safety_findings.verify', 'safety_findings.close',
  'safety_findings.reopen', 'safety_findings.archive',
  'safety_restricted.view', 'safety_restricted.manage'
  ,'asset_categories.view','asset_categories.manage',
  'assets.view','assets.create','assets.update','assets.assign','assets.return',
  'assets.change-status','assets.mark-missing','assets.retire','assets.archive',
  'inventory.view','inventory.create','inventory.execute','inventory.submit',
  'inventory.review','inventory.complete','inventory.archive',
  'maintenance_requests.view','maintenance_requests.create','maintenance_requests.update',
  'maintenance_requests.triage','maintenance_requests.assign','maintenance_requests.resolve',
  'maintenance_requests.verify','maintenance_requests.close','maintenance_requests.reopen',
  'maintenance_requests.archive','maintenance_work_orders.create',
  'maintenance_work_orders.update','maintenance_work_orders.complete',
  'maintenance_restricted.view','maintenance_restricted.manage',
  'reports.view','reports.export',
  'reports.academic.view','reports.academic.export',
  'reports.student-attendance.view','reports.student-attendance.export',
  'reports.staff-attendance.view','reports.staff-attendance.export',
  'reports.follow-ups.view','reports.follow-ups.export',
  'reports.safety.view','reports.safety.export',
  'reports.assets.view','reports.assets.export',
  'reports.maintenance.view','reports.maintenance.export',
  'reports.restricted.view','reports.restricted.export',
  'users.invite','users.update','users.disable','users.reactivate',
  'invitations.view','invitations.create','invitations.resend','invitations.cancel',
  'roles.view','roles.assign','roles.remove','roles.review',
  'user_staff_links.view','user_staff_links.manage',
  'access_logs.view','access_logs.export',
  'user_sessions.view','user_sessions.revoke'
)
on conflict (role_id, permission_id) do nothing;

insert into public.academic_years (
  id, school_id, name, start_date, end_date, status, is_current
)
values (
  '40000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000001',
  '1448/1449 هـ — 2026/2027 م',
  '2026-01-01',
  '2027-06-30',
  'active',
  true
)
on conflict (id) do update set
  name = excluded.name,
  start_date = excluded.start_date,
  end_date = excluded.end_date,
  status = excluded.status,
  is_current = excluded.is_current;

insert into public.academic_terms (
  id, school_id, academic_year_id, name, sequence, start_date, end_date, status
)
values
  (
    '41000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    'الفصل الدراسي الأول', 1, '2026-01-01', '2026-12-31', 'active'
  ),
  (
    '41000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    'الفصل الدراسي الثاني', 2, '2027-01-10', '2027-06-30', 'planned'
  )
on conflict (id) do update set
  name = excluded.name,
  sequence = excluded.sequence,
  start_date = excluded.start_date,
  end_date = excluded.end_date,
  status = excluded.status;

insert into public.education_stages (
  id, school_id, name, code, sequence, is_active
)
values
  (
    '42000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    'المرحلة الابتدائية', 'PRI', 1, true
  ),
  (
    '42000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000001',
    'المرحلة المتوسطة', 'MID', 2, true
  ),
  (
    '42000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000001',
    'المرحلة الثانوية', 'SEC', 3, true
  )
on conflict (id) do update set
  name = excluded.name,
  code = excluded.code,
  sequence = excluded.sequence,
  is_active = excluded.is_active;

insert into public.grade_levels (
  id, school_id, education_stage_id, name, code, sequence, is_active
)
values
  (
    '43000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    '42000000-0000-4000-8000-000000000001',
    'الصف الأول الابتدائي', 'PRI-1', 1, true
  ),
  (
    '43000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000001',
    '42000000-0000-4000-8000-000000000001',
    'الصف الثاني الابتدائي', 'PRI-2', 2, true
  ),
  (
    '43000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000001',
    '42000000-0000-4000-8000-000000000002',
    'الصف الأول المتوسط', 'MID-1', 1, true
  ),
  (
    '43000000-0000-4000-8000-000000000004',
    '10000000-0000-4000-8000-000000000001',
    '42000000-0000-4000-8000-000000000002',
    'الصف الثاني المتوسط', 'MID-2', 2, true
  ),
  (
    '43000000-0000-4000-8000-000000000005',
    '10000000-0000-4000-8000-000000000001',
    '42000000-0000-4000-8000-000000000003',
    'الصف الأول الثانوي', 'SEC-1', 1, true
  )
on conflict (id) do update set
  education_stage_id = excluded.education_stage_id,
  name = excluded.name,
  code = excluded.code,
  sequence = excluded.sequence,
  is_active = excluded.is_active;

insert into public.classrooms (
  id, school_id, academic_year_id, grade_level_id, name, code, capacity, status
)
values
  (
    '44000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    '43000000-0000-4000-8000-000000000001',
    'أ', 'PRI-1-A', 24, 'active'
  ),
  (
    '44000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    '43000000-0000-4000-8000-000000000003',
    'أ', 'MID-1-A', 28, 'active'
  ),
  (
    '44000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    '43000000-0000-4000-8000-000000000004',
    'ب', 'MID-2-B', 28, 'active'
  ),
  (
    '44000000-0000-4000-8000-000000000004',
    '10000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    '43000000-0000-4000-8000-000000000005',
    'أ', 'SEC-1-A', 30, 'active'
  )
on conflict (id) do update set
  academic_year_id = excluded.academic_year_id,
  grade_level_id = excluded.grade_level_id,
  name = excluded.name,
  code = excluded.code,
  capacity = excluded.capacity,
  status = excluded.status;

insert into public.students (
  id, school_id, student_number, first_name, middle_name, last_name,
  full_name, gender, date_of_birth, nationality, status
)
values
  (
    '50000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    'STU-1001', 'سلمان', 'نادر', 'الشمري', 'سيولد تلقائيًا',
    'male', '2014-04-12', 'سعودي', 'active'
  ),
  (
    '50000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000001',
    'STU-1002', 'ليان', 'مازن', 'العتيبي', 'سيولد تلقائيًا',
    'female', '2013-08-21', 'سعودية', 'active'
  ),
  (
    '50000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000001',
    'STU-1003', 'راكان', null, 'الحربي', 'سيولد تلقائيًا',
    'male', '2012-01-08', 'سعودي', 'active'
  ),
  (
    '50000000-0000-4000-8000-000000000004',
    '10000000-0000-4000-8000-000000000001',
    'STU-1004', 'جود', 'سامي', 'الزهراني', 'سيولد تلقائيًا',
    'female', '2010-11-02', 'سعودية', 'active'
  )
on conflict (id) do update set
  student_number = excluded.student_number,
  first_name = excluded.first_name,
  middle_name = excluded.middle_name,
  last_name = excluded.last_name,
  gender = excluded.gender,
  date_of_birth = excluded.date_of_birth,
  nationality = excluded.nationality,
  status = excluded.status;

insert into public.guardians (
  id, school_id, full_name, phone, email, occupation, status
)
values
  (
    '51000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    'نادر الشمري', '+999000000001', 'guardian1@example.invalid',
    'مهندس', 'active'
  ),
  (
    '51000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000001',
    'مازن العتيبي', '+999000000002', 'guardian2@example.invalid',
    'معلم', 'active'
  ),
  (
    '51000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000001',
    'هدى الحربي', '+999000000003', null,
    'محاسبة', 'active'
  ),
  (
    '51000000-0000-4000-8000-000000000004',
    '10000000-0000-4000-8000-000000000001',
    'سامي الزهراني', '+999000000004', 'guardian4@example.invalid',
    null, 'active'
  )
on conflict (id) do update set
  full_name = excluded.full_name,
  phone = excluded.phone,
  email = excluded.email,
  occupation = excluded.occupation,
  status = excluded.status;

insert into public.student_guardians (
  id, school_id, student_id, guardian_id, relationship, is_primary,
  can_receive_notifications, can_pick_up_student
)
values
  (
    '52000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    '50000000-0000-4000-8000-000000000001',
    '51000000-0000-4000-8000-000000000001',
    'father', true, true, true
  ),
  (
    '52000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000001',
    '50000000-0000-4000-8000-000000000002',
    '51000000-0000-4000-8000-000000000002',
    'father', true, true, true
  ),
  (
    '52000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000001',
    '50000000-0000-4000-8000-000000000003',
    '51000000-0000-4000-8000-000000000003',
    'mother', true, true, true
  ),
  (
    '52000000-0000-4000-8000-000000000004',
    '10000000-0000-4000-8000-000000000001',
    '50000000-0000-4000-8000-000000000004',
    '51000000-0000-4000-8000-000000000004',
    'father', true, true, true
  )
on conflict (id) do update set
  relationship = excluded.relationship,
  is_primary = excluded.is_primary,
  can_receive_notifications = excluded.can_receive_notifications,
  can_pick_up_student = excluded.can_pick_up_student;

insert into public.student_enrollments (
  id, school_id, student_id, academic_year_id, grade_level_id, classroom_id,
  status, enrolled_at, effective_from
)
values
  (
    '53000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    '50000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    '43000000-0000-4000-8000-000000000001',
    '44000000-0000-4000-8000-000000000001',
    'active', '2026-01-01', '2026-01-01'
  ),
  (
    '53000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000001',
    '50000000-0000-4000-8000-000000000002',
    '40000000-0000-4000-8000-000000000001',
    '43000000-0000-4000-8000-000000000003',
    '44000000-0000-4000-8000-000000000002',
    'active', '2026-01-01', '2026-01-01'
  ),
  (
    '53000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000001',
    '50000000-0000-4000-8000-000000000003',
    '40000000-0000-4000-8000-000000000001',
    '43000000-0000-4000-8000-000000000004',
    '44000000-0000-4000-8000-000000000003',
    'active', '2026-01-01', '2026-01-01'
  ),
  (
    '53000000-0000-4000-8000-000000000004',
    '10000000-0000-4000-8000-000000000001',
    '50000000-0000-4000-8000-000000000004',
    '40000000-0000-4000-8000-000000000001',
    '43000000-0000-4000-8000-000000000005',
    '44000000-0000-4000-8000-000000000004',
    'active', '2026-01-01', '2026-01-01'
  )
on conflict (id) do update set
  grade_level_id = excluded.grade_level_id,
  classroom_id = excluded.classroom_id,
  status = excluded.status,
  enrolled_at = excluded.enrolled_at,
  effective_from = excluded.effective_from;

insert into public.staff (
  id, school_id, employee_number, first_name, middle_name, last_name,
  full_name, staff_type, job_title, specialization, phone, email, hire_date,
  status
)
values
  (
    '54000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    'EMP-201', 'خالد', 'فهد', 'القحطاني', 'سيولد تلقائيًا',
    'teacher', 'معلم رياضيات', 'رياضيات', '+999100000001',
    'staff1@example.invalid', '2022-08-20', 'active'
  ),
  (
    '54000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000001',
    'EMP-202', 'نورة', null, 'الدوسري', 'سيولد تلقائيًا',
    'teacher', 'معلمة علوم', 'علوم', '+999100000002',
    'staff2@example.invalid', '2021-08-15', 'active'
  ),
  (
    '54000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000001',
    'EMP-203', 'بدر', 'سالم', 'المطيري', 'سيولد تلقائيًا',
    'administrator', 'وكيل المدرسة', null, '+999100000003',
    'staff3@example.invalid', '2019-01-10', 'active'
  ),
  (
    '54000000-0000-4000-8000-000000000004',
    '10000000-0000-4000-8000-000000000001',
    'EMP-204', 'ريم', null, 'العنزي', 'سيولد تلقائيًا',
    'counselor', 'مرشدة طلابية', 'إرشاد طلابي', '+999100000004',
    'staff4@example.invalid', '2023-02-01', 'on_leave'
  )
on conflict (id) do update set
  employee_number = excluded.employee_number,
  first_name = excluded.first_name,
  middle_name = excluded.middle_name,
  last_name = excluded.last_name,
  staff_type = excluded.staff_type,
  job_title = excluded.job_title,
  specialization = excluded.specialization,
  phone = excluded.phone,
  email = excluded.email,
  hire_date = excluded.hire_date,
  status = excluded.status;

insert into public.subjects (
  id, school_id, name, code, description, status, archived_at
)
values
  (
    '55000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    'الرياضيات', 'MATH', 'المفاهيم والمهارات الرياضية', 'active', null
  ),
  (
    '55000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000001',
    'العلوم', 'SCI', 'العلوم والتجارب الأساسية', 'active', null
  ),
  (
    '55000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000001',
    'اللغة العربية', 'ARABIC', 'مهارات القراءة والكتابة', 'active', null
  ),
  (
    '55000000-0000-4000-8000-000000000004',
    '10000000-0000-4000-8000-000000000001',
    'المهارات الرقمية', 'DIGITAL', 'مادة مؤرشفة للاختبار', 'archived', now()
  )
on conflict (id) do update set
  name = excluded.name,
  code = excluded.code,
  description = excluded.description,
  status = excluded.status,
  archived_at = excluded.archived_at;

insert into public.teacher_assignments (
  id, school_id, academic_year_id, academic_term_id, staff_id,
  grade_level_id, classroom_id, subject_id, assignment_type,
  starts_on, ends_on, status, notes, archived_at
)
values
  (
    '56000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    null,
    '54000000-0000-4000-8000-000000000001',
    '43000000-0000-4000-8000-000000000001',
    '44000000-0000-4000-8000-000000000001',
    null, 'homeroom_teacher', '2026-08-16', null, 'active',
    'رائد الفصل الأساسي', null
  ),
  (
    '56000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    '41000000-0000-4000-8000-000000000001',
    '54000000-0000-4000-8000-000000000001',
    '43000000-0000-4000-8000-000000000003',
    '44000000-0000-4000-8000-000000000002',
    '55000000-0000-4000-8000-000000000001',
    'subject_teacher', '2026-08-16', '2026-12-31', 'active',
    'معلم المادة للفصل الأول', null
  ),
  (
    '56000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    '41000000-0000-4000-8000-000000000001',
    '54000000-0000-4000-8000-000000000002',
    '43000000-0000-4000-8000-000000000003',
    '44000000-0000-4000-8000-000000000002',
    '55000000-0000-4000-8000-000000000002',
    'subject_teacher', '2026-08-16', '2026-12-31', 'active',
    null, null
  ),
  (
    '56000000-0000-4000-8000-000000000004',
    '10000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    null,
    '54000000-0000-4000-8000-000000000003',
    '43000000-0000-4000-8000-000000000003',
    '44000000-0000-4000-8000-000000000002',
    null, 'attendance_recorder', '2026-08-16', null, 'active',
    'مسؤول تسجيل حضور الطلاب وفق التكليف', null
  ),
  (
    '56000000-0000-4000-8000-000000000005',
    '10000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    '41000000-0000-4000-8000-000000000001',
    '54000000-0000-4000-8000-000000000002',
    '43000000-0000-4000-8000-000000000001',
    '44000000-0000-4000-8000-000000000001',
    '55000000-0000-4000-8000-000000000003',
    'assistant_teacher', '2026-08-16', '2026-12-31', 'active',
    null, null
  ),
  (
    '56000000-0000-4000-8000-000000000006',
    '10000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    '41000000-0000-4000-8000-000000000001',
    '54000000-0000-4000-8000-000000000001',
    '43000000-0000-4000-8000-000000000004',
    '44000000-0000-4000-8000-000000000003',
    '55000000-0000-4000-8000-000000000001',
    'subject_teacher', '2026-08-16', '2026-10-30', 'completed',
    'تكليف مكتمل محفوظ للتاريخ', null
  ),
  (
    '56000000-0000-4000-8000-000000000007',
    '10000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    '41000000-0000-4000-8000-000000000001',
    '54000000-0000-4000-8000-000000000002',
    '43000000-0000-4000-8000-000000000004',
    '44000000-0000-4000-8000-000000000003',
    '55000000-0000-4000-8000-000000000002',
    'assistant_teacher', '2026-08-16', '2026-09-30', 'archived',
    'تكليف مؤرشف للاختبار', now()
  )
on conflict (id) do update set
  academic_year_id = excluded.academic_year_id,
  academic_term_id = excluded.academic_term_id,
  staff_id = excluded.staff_id,
  grade_level_id = excluded.grade_level_id,
  classroom_id = excluded.classroom_id,
  subject_id = excluded.subject_id,
  assignment_type = excluded.assignment_type,
  starts_on = excluded.starts_on,
  ends_on = excluded.ends_on,
  status = excluded.status,
  notes = excluded.notes,
  archived_at = excluded.archived_at;

-- مدرسة ثانية صغيرة لإثبات استقلال الرموز والعلاقات في بيانات التطوير.
insert into public.schools (id, name, code)
values (
  '11000000-0000-4000-8000-000000000001',
  'مدرسة العزل التجريبية',
  'DEMO-ISO'
)
on conflict (id) do update set name = excluded.name, code = excluded.code;

insert into public.academic_years (
  id, school_id, name, start_date, end_date, status, is_current
)
values (
  '40100000-0000-4000-8000-000000000001',
  '11000000-0000-4000-8000-000000000001',
  '2026/2027 — مدرسة العزل',
  '2026-01-01', '2027-06-30', 'active', true
)
on conflict (id) do update set
  name = excluded.name, start_date = excluded.start_date,
  end_date = excluded.end_date, status = excluded.status,
  is_current = excluded.is_current;

insert into public.education_stages (
  id, school_id, name, code, sequence, is_active
)
values (
  '42100000-0000-4000-8000-000000000001',
  '11000000-0000-4000-8000-000000000001',
  'المرحلة الابتدائية', 'PRI', 1, true
)
on conflict (id) do update set
  name = excluded.name, code = excluded.code, is_active = excluded.is_active;

insert into public.grade_levels (
  id, school_id, education_stage_id, name, code, sequence, is_active
)
values (
  '43100000-0000-4000-8000-000000000001',
  '11000000-0000-4000-8000-000000000001',
  '42100000-0000-4000-8000-000000000001',
  'الصف الأول الابتدائي', 'PRI-1', 1, true
)
on conflict (id) do update set
  education_stage_id = excluded.education_stage_id,
  name = excluded.name, code = excluded.code, is_active = excluded.is_active;

insert into public.classrooms (
  id, school_id, academic_year_id, grade_level_id, name, code, capacity, status
)
values (
  '44100000-0000-4000-8000-000000000001',
  '11000000-0000-4000-8000-000000000001',
  '40100000-0000-4000-8000-000000000001',
  '43100000-0000-4000-8000-000000000001',
  'أ', 'PRI-1-A', 20, 'active'
)
on conflict (id) do update set
  academic_year_id = excluded.academic_year_id,
  grade_level_id = excluded.grade_level_id,
  name = excluded.name, code = excluded.code,
  capacity = excluded.capacity, status = excluded.status;

insert into public.staff (
  id, school_id, employee_number, first_name, last_name, full_name,
  staff_type, job_title, status
)
values (
  '54100000-0000-4000-8000-000000000001',
  '11000000-0000-4000-8000-000000000001',
  'EMP-201', 'مها', 'السبيعي', 'سيولد تلقائيًا',
  'teacher', 'معلمة صف', 'active'
)
on conflict (id) do update set
  employee_number = excluded.employee_number,
  first_name = excluded.first_name, last_name = excluded.last_name,
  staff_type = excluded.staff_type, job_title = excluded.job_title,
  status = excluded.status;

insert into public.subjects (id, school_id, name, code, status)
values (
  '55100000-0000-4000-8000-000000000001',
  '11000000-0000-4000-8000-000000000001',
  'الرياضيات', 'MATH', 'active'
)
on conflict (id) do update set
  name = excluded.name, code = excluded.code, status = excluded.status;

insert into public.teacher_assignments (
  id, school_id, academic_year_id, staff_id, grade_level_id, classroom_id,
  subject_id, assignment_type, starts_on, status
)
values (
  '56100000-0000-4000-8000-000000000001',
  '11000000-0000-4000-8000-000000000001',
  '40100000-0000-4000-8000-000000000001',
  '54100000-0000-4000-8000-000000000001',
  '43100000-0000-4000-8000-000000000001',
  '44100000-0000-4000-8000-000000000001',
  '55100000-0000-4000-8000-000000000001',
  'subject_teacher', '2026-08-16', 'active'
)
on conflict (id) do update set
  staff_id = excluded.staff_id, subject_id = excluded.subject_id,
  starts_on = excluded.starts_on, status = excluded.status;

-- مستخدما خدمة محليان غير تفاعليين لإسناد بيانات الحضور التجريبية فقط.
insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  phone_change_token, email_change_token_current,
  reauthentication_token, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at
)
values
  (
    'd9000000-0000-4000-8000-000000000001',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'attendance-seed@example.invalid', '',
    now(), '', '', '', '', '', '', '',
    '{"provider":"email","providers":["email"]}', '{}', now(), now()
  ),
  (
    'd9000000-0000-4000-8000-000000000002',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'attendance-review@example.invalid', '',
    now(), '', '', '', '', '', '', '',
    '{"provider":"email","providers":["email"]}', '{}', now(), now()
  )
on conflict (id) do nothing;

insert into public.profiles (id, full_name, active_school_id)
values
  (
    'd9000000-0000-4000-8000-000000000001',
    'مسؤول حضور تجريبي',
    '10000000-0000-4000-8000-000000000001'
  ),
  (
    'd9000000-0000-4000-8000-000000000002',
    'مراجع حضور تجريبي',
    '10000000-0000-4000-8000-000000000001'
  )
on conflict (id) do update set
  full_name = excluded.full_name,
  active_school_id = excluded.active_school_id;

insert into public.school_members (id, school_id, user_id, status)
values
  (
    'd9100000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    'd9000000-0000-4000-8000-000000000001',
    'active'
  ),
  (
    'd9100000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000001',
    'd9000000-0000-4000-8000-000000000002',
    'active'
  )
on conflict (school_id, user_id) do update set status = excluded.status;

insert into public.school_member_roles (school_member_id, school_id, role_id)
values
  (
    'd9100000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000001'
  ),
  (
    'd9100000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000001'
  )
on conflict (school_member_id, role_id) do nothing;

update public.staff
set profile_id = 'd9000000-0000-4000-8000-000000000001'
where id = '54000000-0000-4000-8000-000000000003';

insert into public.attendance_settings (
  id, school_id, timezone, entry_starts_at, entry_ends_at,
  teacher_same_day_only, admin_backdate_limit_days,
  auto_lock_after_days, weekend_days, updated_by
)
values
  (
    '60000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    'Asia/Riyadh', '06:30', '09:00', true, 30, 7, array[5,6]::smallint[],
    'd9000000-0000-4000-8000-000000000001'
  ),
  (
    '60100000-0000-4000-8000-000000000001',
    '11000000-0000-4000-8000-000000000001',
    'Asia/Riyadh', '06:30', '09:00', true, 30, 7, array[5,6]::smallint[],
    'd9000000-0000-4000-8000-000000000001'
  )
on conflict (school_id) do update set
  timezone = excluded.timezone,
  entry_starts_at = excluded.entry_starts_at,
  entry_ends_at = excluded.entry_ends_at,
  teacher_same_day_only = excluded.teacher_same_day_only,
  admin_backdate_limit_days = excluded.admin_backdate_limit_days,
  auto_lock_after_days = excluded.auto_lock_after_days,
  weekend_days = excluded.weekend_days,
  updated_by = excluded.updated_by;

insert into public.student_attendance_registers (
  id, school_id, academic_year_id, academic_term_id, classroom_id,
  attendance_date, status, version, notes, created_by
)
values
  (
    '61000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    '41000000-0000-4000-8000-000000000001',
    '44000000-0000-4000-8000-000000000001',
    '2026-07-27', 'draft', 1, 'مسودة جاهزة للاستكمال',
    'd9000000-0000-4000-8000-000000000001'
  ),
  (
    '61000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    '41000000-0000-4000-8000-000000000001',
    '44000000-0000-4000-8000-000000000002',
    '2026-07-28', 'draft', 1, null,
    'd9000000-0000-4000-8000-000000000001'
  ),
  (
    '61000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    '41000000-0000-4000-8000-000000000001',
    '44000000-0000-4000-8000-000000000003',
    '2026-07-29', 'draft', 1, null,
    'd9000000-0000-4000-8000-000000000001'
  ),
  (
    '61000000-0000-4000-8000-000000000004',
    '10000000-0000-4000-8000-000000000001',
    '40000000-0000-4000-8000-000000000001',
    '41000000-0000-4000-8000-000000000001',
    '44000000-0000-4000-8000-000000000004',
    '2026-07-30', 'draft', 1, null,
    'd9000000-0000-4000-8000-000000000001'
  )
on conflict (id) do nothing;

insert into public.student_attendance_entries (
  id, school_id, register_id, student_id, enrollment_id, status,
  late_minutes, arrival_time, leave_time, note, created_by, updated_by
)
values
  (
    '62000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    '61000000-0000-4000-8000-000000000001',
    '50000000-0000-4000-8000-000000000001',
    '53000000-0000-4000-8000-000000000001',
    'present', null, null, null, null,
    'd9000000-0000-4000-8000-000000000001',
    'd9000000-0000-4000-8000-000000000001'
  ),
  (
    '62000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000001',
    '61000000-0000-4000-8000-000000000002',
    '50000000-0000-4000-8000-000000000002',
    '53000000-0000-4000-8000-000000000002',
    'absent', null, null, null, 'بانتظار العذر',
    'd9000000-0000-4000-8000-000000000001',
    'd9000000-0000-4000-8000-000000000001'
  ),
  (
    '62000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000001',
    '61000000-0000-4000-8000-000000000003',
    '50000000-0000-4000-8000-000000000003',
    '53000000-0000-4000-8000-000000000003',
    'late', 12, '07:12', null, null,
    'd9000000-0000-4000-8000-000000000001',
    'd9000000-0000-4000-8000-000000000001'
  ),
  (
    '62000000-0000-4000-8000-000000000004',
    '10000000-0000-4000-8000-000000000001',
    '61000000-0000-4000-8000-000000000004',
    '50000000-0000-4000-8000-000000000004',
    '53000000-0000-4000-8000-000000000004',
    'early_leave', null, null, '11:20', null,
    'd9000000-0000-4000-8000-000000000001',
    'd9000000-0000-4000-8000-000000000001'
  )
on conflict (id) do nothing;

update public.student_attendance_registers set
  status = 'submitted', version = 2, submitted_at = now(),
  submitted_by = 'd9000000-0000-4000-8000-000000000001'
where id in (
  '61000000-0000-4000-8000-000000000002',
  '61000000-0000-4000-8000-000000000003',
  '61000000-0000-4000-8000-000000000004'
);
update public.student_attendance_registers set
  status = 'approved', version = 3, approved_at = now(),
  approved_by = 'd9000000-0000-4000-8000-000000000002'
where id in (
  '61000000-0000-4000-8000-000000000003',
  '61000000-0000-4000-8000-000000000004'
);
update public.student_attendance_registers set
  status = 'locked', version = 4, locked_at = now(),
  locked_by = 'd9000000-0000-4000-8000-000000000002'
where id = '61000000-0000-4000-8000-000000000004';

insert into public.student_attendance_excuses (
  id, school_id, entry_id, student_id, reason, status,
  review_note, submitted_by, reviewed_at, reviewed_by
)
values
  (
    '63000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    '62000000-0000-4000-8000-000000000002',
    '50000000-0000-4000-8000-000000000002',
    'موعد طبي موثق لدى الإدارة', 'pending', null,
    'd9000000-0000-4000-8000-000000000001', null, null
  ),
  (
    '63000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000001',
    '62000000-0000-4000-8000-000000000003',
    '50000000-0000-4000-8000-000000000003',
    'تعطل وسيلة النقل', 'approved', 'تم التحقق من ولي الأمر',
    'd9000000-0000-4000-8000-000000000001', now(),
    'd9000000-0000-4000-8000-000000000002'
  ),
  (
    '63000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000001',
    '62000000-0000-4000-8000-000000000004',
    '50000000-0000-4000-8000-000000000004',
    'طلب خروج غير مكتمل', 'rejected', 'لم يرفق اعتماد الإدارة',
    'd9000000-0000-4000-8000-000000000001', now(),
    'd9000000-0000-4000-8000-000000000002'
  )
on conflict (id) do nothing;

insert into public.staff_attendance_settings (
  id, school_id, timezone, workday_start_time, late_after_time, entry_end_time,
  admin_backdate_limit_days, auto_lock_after_days, weekend_days, updated_by
)
values
  (
    '64000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    'Asia/Riyadh', '06:30', '06:45', '09:00', 30, 7,
    array[5,6]::smallint[], 'd9000000-0000-4000-8000-000000000001'
  ),
  (
    '64100000-0000-4000-8000-000000000001',
    '11000000-0000-4000-8000-000000000001',
    'Asia/Riyadh', '06:30', '06:45', '09:00', 30, 7,
    array[5,6]::smallint[], 'd9000000-0000-4000-8000-000000000001'
  )
on conflict (school_id) do update set
  timezone = excluded.timezone,
  workday_start_time = excluded.workday_start_time,
  late_after_time = excluded.late_after_time,
  entry_end_time = excluded.entry_end_time,
  admin_backdate_limit_days = excluded.admin_backdate_limit_days,
  auto_lock_after_days = excluded.auto_lock_after_days,
  weekend_days = excluded.weekend_days,
  updated_by = excluded.updated_by;

insert into public.staff_attendance_registers (
  id, school_id, attendance_date, status, version, notes, created_by
)
values
  ('65000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '2026-07-27', 'draft', 1, 'مسودة تجريبية', 'd9000000-0000-4000-8000-000000000001'),
  ('65000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '2026-07-28', 'draft', 1, null, 'd9000000-0000-4000-8000-000000000001'),
  ('65000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', '2026-07-29', 'draft', 1, null, 'd9000000-0000-4000-8000-000000000001'),
  ('65000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', '2026-07-30', 'draft', 1, null, 'd9000000-0000-4000-8000-000000000001')
on conflict (id) do nothing;

insert into public.staff_attendance_entries (
  id, school_id, register_id, staff_id, status, arrival_time,
  late_minutes, leave_time, note, created_by, updated_by
)
values
  ('66000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '65000000-0000-4000-8000-000000000001', '54000000-0000-4000-8000-000000000001', 'present', null, null, null, null, 'd9000000-0000-4000-8000-000000000001', 'd9000000-0000-4000-8000-000000000001'),
  ('66000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '65000000-0000-4000-8000-000000000001', '54000000-0000-4000-8000-000000000002', 'present', null, null, null, null, 'd9000000-0000-4000-8000-000000000001', 'd9000000-0000-4000-8000-000000000001'),
  ('66000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', '65000000-0000-4000-8000-000000000001', '54000000-0000-4000-8000-000000000003', 'present', null, null, null, null, 'd9000000-0000-4000-8000-000000000001', 'd9000000-0000-4000-8000-000000000001'),
  ('66000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', '65000000-0000-4000-8000-000000000002', '54000000-0000-4000-8000-000000000001', 'present', null, null, null, null, 'd9000000-0000-4000-8000-000000000001', 'd9000000-0000-4000-8000-000000000001'),
  ('66000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000001', '65000000-0000-4000-8000-000000000002', '54000000-0000-4000-8000-000000000002', 'absent', null, null, null, null, 'd9000000-0000-4000-8000-000000000001', 'd9000000-0000-4000-8000-000000000001'),
  ('66000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000001', '65000000-0000-4000-8000-000000000002', '54000000-0000-4000-8000-000000000003', 'present', null, null, null, null, 'd9000000-0000-4000-8000-000000000001', 'd9000000-0000-4000-8000-000000000001'),
  ('66000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000001', '65000000-0000-4000-8000-000000000003', '54000000-0000-4000-8000-000000000001', 'late', '06:58', 13, null, null, 'd9000000-0000-4000-8000-000000000001', 'd9000000-0000-4000-8000-000000000001'),
  ('66000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000001', '65000000-0000-4000-8000-000000000003', '54000000-0000-4000-8000-000000000002', 'present', null, null, null, null, 'd9000000-0000-4000-8000-000000000001', 'd9000000-0000-4000-8000-000000000001'),
  ('66000000-0000-4000-8000-000000000009', '10000000-0000-4000-8000-000000000001', '65000000-0000-4000-8000-000000000003', '54000000-0000-4000-8000-000000000003', 'present', null, null, null, null, 'd9000000-0000-4000-8000-000000000001', 'd9000000-0000-4000-8000-000000000001'),
  ('66000000-0000-4000-8000-000000000010', '10000000-0000-4000-8000-000000000001', '65000000-0000-4000-8000-000000000004', '54000000-0000-4000-8000-000000000001', 'early_leave', null, null, '11:30', null, 'd9000000-0000-4000-8000-000000000001', 'd9000000-0000-4000-8000-000000000001'),
  ('66000000-0000-4000-8000-000000000011', '10000000-0000-4000-8000-000000000001', '65000000-0000-4000-8000-000000000004', '54000000-0000-4000-8000-000000000002', 'present', null, null, null, null, 'd9000000-0000-4000-8000-000000000001', 'd9000000-0000-4000-8000-000000000001'),
  ('66000000-0000-4000-8000-000000000012', '10000000-0000-4000-8000-000000000001', '65000000-0000-4000-8000-000000000004', '54000000-0000-4000-8000-000000000003', 'present', null, null, null, null, 'd9000000-0000-4000-8000-000000000001', 'd9000000-0000-4000-8000-000000000001')
on conflict (id) do nothing;

update public.staff_attendance_registers set
  status = 'submitted', version = 2, submitted_at = now(),
  submitted_by = 'd9000000-0000-4000-8000-000000000001'
where id in (
  '65000000-0000-4000-8000-000000000002',
  '65000000-0000-4000-8000-000000000003',
  '65000000-0000-4000-8000-000000000004'
);
update public.staff_attendance_registers set
  status = 'approved', version = 3, approved_at = now(),
  approved_by = 'd9000000-0000-4000-8000-000000000002'
where id in (
  '65000000-0000-4000-8000-000000000003',
  '65000000-0000-4000-8000-000000000004'
);
update public.staff_attendance_registers set
  status = 'locked', version = 4, locked_at = now(),
  locked_by = 'd9000000-0000-4000-8000-000000000002'
where id = '65000000-0000-4000-8000-000000000004';

insert into public.staff_attendance_excuses (
  id, school_id, attendance_entry_id, staff_id, reason, status,
  review_note, submitted_by, reviewed_at, reviewed_by
)
values
  ('67000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '66000000-0000-4000-8000-000000000005', '54000000-0000-4000-8000-000000000002', 'ظرف تشغيلي موثق لدى الإدارة', 'pending', null, 'd9000000-0000-4000-8000-000000000001', null, null),
  ('67000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '66000000-0000-4000-8000-000000000007', '54000000-0000-4000-8000-000000000001', 'تعطل وسيلة النقل', 'approved', 'تم التحقق إداريًا', 'd9000000-0000-4000-8000-000000000001', now(), 'd9000000-0000-4000-8000-000000000002'),
  ('67000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', '66000000-0000-4000-8000-000000000010', '54000000-0000-4000-8000-000000000001', 'طلب خروج غير مكتمل', 'rejected', 'لم يستوف الاعتماد الإداري', 'd9000000-0000-4000-8000-000000000001', now(), 'd9000000-0000-4000-8000-000000000002')
on conflict (id) do nothing;

-- بيانات المرحلة 4A مصطنعة ولا تتضمن معلومات طبية أو اتصال أو اتهامات.
insert into public.school_members (id, school_id, user_id, status)
values (
  'd9200000-0000-4000-8000-000000000001',
  '11000000-0000-4000-8000-000000000001',
  'd9000000-0000-4000-8000-000000000002',
  'active'
)
on conflict (school_id, user_id) do update set status = excluded.status;

insert into public.follow_up_categories (
  id, school_id, name, code, target_scope, description, status, created_by
)
values
  ('68000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'متابعة أكاديمية', 'STU-ACADEMIC', 'student', 'متابعة تقدم أكاديمي عامة دون تشخيصات', 'active', 'd9000000-0000-4000-8000-000000000001'),
  ('68000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'انضباط عام', 'STU-DISCIPLINE', 'student', 'متابعة سلوك مدرسي موثق دون عقوبة آلية', 'active', 'd9000000-0000-4000-8000-000000000001'),
  ('68000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'تواصل ولي الأمر', 'STU-GUARDIAN', 'student', 'تنسيق تواصل إداري عام', 'active', 'd9000000-0000-4000-8000-000000000001'),
  ('68000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', 'غياب أو تأخر متكرر', 'STU-ATTENDANCE', 'student', 'متابعة نمط حضور متكرر دون بيانات طبية', 'active', 'd9000000-0000-4000-8000-000000000001'),
  ('68000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000001', 'متابعة إدارية', 'STF-ADMIN', 'staff', 'متابعة إجراء إداري محدد', 'active', 'd9000000-0000-4000-8000-000000000001'),
  ('68000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000001', 'التزام بالحضور', 'STF-ATTENDANCE', 'staff', 'متابعة التزام إداري بالحضور', 'active', 'd9000000-0000-4000-8000-000000000001'),
  ('68000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000001', 'متابعة إجراء', 'GENERAL-ACTION', 'both', 'خطوة إدارية محددة لطالب أو موظف', 'active', 'd9000000-0000-4000-8000-000000000001'),
  ('68100000-0000-4000-8000-000000000001', '11000000-0000-4000-8000-000000000001', 'متابعة إدارية', 'STF-ADMIN', 'staff', 'تصنيف خاص بمدرسة العزل', 'active', 'd9000000-0000-4000-8000-000000000002')
on conflict (id) do nothing;

insert into public.follow_ups (
  id, school_id, reference_number, target_type, student_id, staff_id,
  category_id, title, summary, priority, status, visibility, due_at,
  next_action_at, completed_at, completed_by, completion_summary,
  created_by, version
)
values
  ('69000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'FU-A00000000001', 'student', '50000000-0000-4000-8000-000000000001', null, '68000000-0000-4000-8000-000000000001', 'تنظيم خطة المراجعة الأسبوعية', 'تحديد خطوات مراجعة قصيرة ومتابعة تنفيذها في الموعد.', 'medium', 'new', 'standard', now() + interval '5 days', now() + interval '1 day', null, null, null, 'd9000000-0000-4000-8000-000000000001', 1),
  ('69000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'FU-A00000000002', 'student', '50000000-0000-4000-8000-000000000002', null, '68000000-0000-4000-8000-000000000004', 'مراجعة انتظام الحضور', 'مراجعة نمط الحضور وتحديد خطوة مدرسية مناسبة.', 'high', 'in_progress', 'standard', now() - interval '2 days', now() + interval '4 hours', null, null, null, 'd9000000-0000-4000-8000-000000000001', 1),
  ('69000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'FU-A00000000003', 'staff', null, '54000000-0000-4000-8000-000000000002', '68000000-0000-4000-8000-000000000005', 'استكمال إجراء إداري', 'متابعة اكتمال خطوة إدارية داخلية محددة.', 'medium', 'waiting', 'standard', now() + interval '3 days', now() + interval '1 day', null, null, null, 'd9000000-0000-4000-8000-000000000001', 1),
  ('69000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', 'FU-A00000000004', 'student', '50000000-0000-4000-8000-000000000003', null, '68000000-0000-4000-8000-000000000003', 'توثيق نتيجة التواصل', 'متابعة نتيجة تواصل إداري سابق بصورة موجزة.', 'low', 'completed', 'standard', now() - interval '3 days', null, now() - interval '1 day', 'd9000000-0000-4000-8000-000000000002', 'اكتملت الخطوة واتفق على موعد مراجعة داخلي.', 'd9000000-0000-4000-8000-000000000001', 1),
  ('69000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000001', 'FU-A00000000005', 'staff', null, '54000000-0000-4000-8000-000000000003', '68000000-0000-4000-8000-000000000007', 'متابعة إجراء مؤجل', 'أُلغي الإجراء بعد تغير الحاجة التشغيلية.', 'low', 'cancelled', 'standard', null, null, null, null, null, 'd9000000-0000-4000-8000-000000000001', 1),
  ('69000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000001', 'FU-A00000000006', 'student', '50000000-0000-4000-8000-000000000004', null, '68000000-0000-4000-8000-000000000002', 'متابعة إدارية مقيدة', 'متابعة داخلية محدودة الوصول بخطوة مدرسية موثقة.', 'urgent', 'in_progress', 'restricted', now() + interval '1 day', now() + interval '6 hours', null, null, null, 'd9000000-0000-4000-8000-000000000001', 1),
  ('69100000-0000-4000-8000-000000000001', '11000000-0000-4000-8000-000000000001', 'FU-B00000000001', 'staff', null, '54100000-0000-4000-8000-000000000001', '68100000-0000-4000-8000-000000000001', 'متابعة مدرسة العزل', 'بيان مصطنع لاختبار عزل المدارس.', 'medium', 'new', 'standard', now() + interval '7 days', null, null, null, null, 'd9000000-0000-4000-8000-000000000002', 1)
on conflict (id) do nothing;

insert into public.follow_up_assignees (
  id, school_id, follow_up_id, school_member_id, assignment_role, assigned_by
)
values
  ('6a000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '69000000-0000-4000-8000-000000000001', 'd9100000-0000-4000-8000-000000000001', 'owner', 'd9000000-0000-4000-8000-000000000001'),
  ('6a000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '69000000-0000-4000-8000-000000000002', 'd9100000-0000-4000-8000-000000000001', 'owner', 'd9000000-0000-4000-8000-000000000001'),
  ('6a000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', '69000000-0000-4000-8000-000000000003', 'd9100000-0000-4000-8000-000000000001', 'owner', 'd9000000-0000-4000-8000-000000000001'),
  ('6a000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', '69000000-0000-4000-8000-000000000004', 'd9100000-0000-4000-8000-000000000001', 'owner', 'd9000000-0000-4000-8000-000000000001'),
  ('6a000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000001', '69000000-0000-4000-8000-000000000005', 'd9100000-0000-4000-8000-000000000001', 'owner', 'd9000000-0000-4000-8000-000000000001'),
  ('6a000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000001', '69000000-0000-4000-8000-000000000006', 'd9100000-0000-4000-8000-000000000001', 'owner', 'd9000000-0000-4000-8000-000000000001'),
  ('6a000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000001', '69000000-0000-4000-8000-000000000002', 'd9100000-0000-4000-8000-000000000002', 'collaborator', 'd9000000-0000-4000-8000-000000000001'),
  ('6a100000-0000-4000-8000-000000000001', '11000000-0000-4000-8000-000000000001', '69100000-0000-4000-8000-000000000001', 'd9200000-0000-4000-8000-000000000001', 'owner', 'd9000000-0000-4000-8000-000000000002')
on conflict (id) do nothing;

insert into public.follow_up_comments (
  id, school_id, follow_up_id, comment_type, body, created_by
)
values
  ('6b000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '69000000-0000-4000-8000-000000000002', 'update', 'تمت مراجعة سجل الحضور وتحديد موعد للخطوة التالية.', 'd9000000-0000-4000-8000-000000000001'),
  ('6b000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '69000000-0000-4000-8000-000000000003', 'note', 'بانتظار اكتمال الإجراء الإداري المحدد.', 'd9000000-0000-4000-8000-000000000002'),
  ('6b000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', '69000000-0000-4000-8000-000000000004', 'decision', 'تم توثيق النتيجة وإغلاق المتابعة.', 'd9000000-0000-4000-8000-000000000002')
on conflict (id) do nothing;

insert into public.follow_up_status_history (
  id, school_id, follow_up_id, from_status, to_status, reason,
  outcome_summary, changed_by
)
values
  ('6c000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '69000000-0000-4000-8000-000000000001', null, 'new', null, null, 'd9000000-0000-4000-8000-000000000001'),
  ('6c000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '69000000-0000-4000-8000-000000000002', 'new', 'in_progress', null, null, 'd9000000-0000-4000-8000-000000000001'),
  ('6c000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', '69000000-0000-4000-8000-000000000003', 'in_progress', 'waiting', null, null, 'd9000000-0000-4000-8000-000000000001'),
  ('6c000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', '69000000-0000-4000-8000-000000000004', 'in_progress', 'completed', null, 'اكتملت الخطوة واتفق على موعد مراجعة داخلي.', 'd9000000-0000-4000-8000-000000000002'),
  ('6c000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000001', '69000000-0000-4000-8000-000000000005', 'in_progress', 'cancelled', 'لم تعد الخطوة التشغيلية مطلوبة.', null, 'd9000000-0000-4000-8000-000000000001'),
  ('6c000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000001', '69000000-0000-4000-8000-000000000006', 'new', 'in_progress', null, null, 'd9000000-0000-4000-8000-000000000001'),
  ('6c100000-0000-4000-8000-000000000001', '11000000-0000-4000-8000-000000000001', '69100000-0000-4000-8000-000000000001', null, 'new', null, null, 'd9000000-0000-4000-8000-000000000002')
on conflict (id) do nothing;

insert into public.follow_up_events (
  id, school_id, follow_up_id, event_type, related_member_id, created_by
)
select gen_random_uuid(), follow_up.school_id, follow_up.id, 'created', null,
  follow_up.created_by
from public.follow_ups as follow_up
where follow_up.id in (
  '69000000-0000-4000-8000-000000000001',
  '69000000-0000-4000-8000-000000000002',
  '69000000-0000-4000-8000-000000000003',
  '69000000-0000-4000-8000-000000000004',
  '69000000-0000-4000-8000-000000000005',
  '69000000-0000-4000-8000-000000000006',
  '69100000-0000-4000-8000-000000000001'
)
and not exists (
  select 1
  from public.follow_up_events as existing_event
  where existing_event.follow_up_id = follow_up.id
    and existing_event.event_type = 'created'
);

-- بيانات المرحلة 4C مصطنعة: أصول غير استهلاكية وبلاغات بلا تكاليف أو مرفقات.
-- المواقع مشتركة مع السلامة وتسبق أصول 4C لضمان صلاحية المفاتيح المرجعية عند reset.
insert into public.school_locations(id,school_id,parent_location_id,classroom_id,name,code,location_type,description,status,created_by) values
 ('6d000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001',null,null,'المبنى الرئيس','BLD-MAIN','building','المبنى التعليمي الرئيس','active','d9000000-0000-4000-8000-000000000001'),
 ('6d000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','6d000000-0000-4000-8000-000000000001',null,'الدور الأرضي','FLR-G','floor','الدور الأرضي للمبنى الرئيس','active','d9000000-0000-4000-8000-000000000001'),
 ('6d000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000001','6d000000-0000-4000-8000-000000000002',null,'الممر الشرقي','COR-E','corridor','ممر تعليمي عام','active','d9000000-0000-4000-8000-000000000001'),
 ('6d000000-0000-4000-8000-000000000004','10000000-0000-4000-8000-000000000001','6d000000-0000-4000-8000-000000000002',null,'مخرج الطوارئ الشمالي','EXIT-N','gate','مخرج طوارئ عام للتجربة','active','d9000000-0000-4000-8000-000000000001'),
 ('6d000000-0000-4000-8000-000000000005','10000000-0000-4000-8000-000000000001','6d000000-0000-4000-8000-000000000001',null,'ساحة التجمع','ASSEMBLY','yard','ساحة تجمع عامة للتجربة','active','d9000000-0000-4000-8000-000000000001'),
 ('6d100000-0000-4000-8000-000000000001','11000000-0000-4000-8000-000000000001',null,null,'مبنى مدرسة العزل','BLD-ISO','building','بيان لاختبار عزل المدارس','active','d9000000-0000-4000-8000-000000000002')
on conflict(id) do nothing;

insert into public.asset_categories(id,school_id,name,code,description,status,created_by) values
 ('74000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','أجهزة حاسب','COMPUTERS','أجهزة الحاسب المدرسية غير الاستهلاكية','active','d9000000-0000-4000-8000-000000000001'),
 ('74000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','أجهزة عرض','PROJECTORS','أجهزة العرض الثابتة والمحمولة','active','d9000000-0000-4000-8000-000000000001'),
 ('74000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000001','أثاث مدرسي','FURNITURE','الأثاث المدرسي المسجل كأصول','active','d9000000-0000-4000-8000-000000000001'),
 ('74000000-0000-4000-8000-000000000004','10000000-0000-4000-8000-000000000001','معدات تشغيلية','OPERATIONS','معدات تشغيلية غير استهلاكية','active','d9000000-0000-4000-8000-000000000001'),
 ('74100000-0000-4000-8000-000000000001','11000000-0000-4000-8000-000000000001','أصول مدرسة العزل','ISOLATED','بيان لاختبار عزل المدارس','active','d9000000-0000-4000-8000-000000000002')
on conflict(id) do nothing;

insert into public.assets(id,school_id,category_id,asset_number,name,description,serial_number,acquired_on,condition,operational_status,criticality,current_location_id,created_by,version) values
 ('75000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','74000000-0000-4000-8000-000000000001','AST-0001','حاسب محمول إداري','حاسب مخصص للأعمال الإدارية العامة','SN-DEMO-001','2025-08-10','good','operational','high','6d000000-0000-4000-8000-000000000001','d9000000-0000-4000-8000-000000000001',1),
 ('75000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','74000000-0000-4000-8000-000000000002','AST-0002','جهاز عرض تعليمي','جهاز عرض للاستخدام داخل الفصول','SN-DEMO-002','2024-09-01','fair','partially_operational','medium','6d000000-0000-4000-8000-000000000002','d9000000-0000-4000-8000-000000000001',2),
 ('75000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000001','74000000-0000-4000-8000-000000000003','AST-0003','خزانة ملفات','خزانة ملفات إدارية عامة','SN-DEMO-003','2023-01-15','good','operational','low','6d000000-0000-4000-8000-000000000001','d9000000-0000-4000-8000-000000000001',1),
 ('75000000-0000-4000-8000-000000000004','10000000-0000-4000-8000-000000000001','74000000-0000-4000-8000-000000000004','AST-0004','وحدة تشغيل تهوية','وحدة تشغيل مرافق مسجلة كأصل','SN-DEMO-004','2022-06-20','poor','under_maintenance','critical','6d000000-0000-4000-8000-000000000003','d9000000-0000-4000-8000-000000000001',3),
 ('75100000-0000-4000-8000-000000000001','11000000-0000-4000-8000-000000000001','74100000-0000-4000-8000-000000000001','ISO-0001','أصل مدرسة العزل','بيان مصطنع لاختبار العزل','SN-ISO-001','2025-01-01','good','operational','low','6d100000-0000-4000-8000-000000000001','d9000000-0000-4000-8000-000000000002',1)
on conflict(id) do nothing;

insert into public.asset_assignments(id,school_id,asset_id,assignment_type,staff_id,status,condition_at_assignment,note,assigned_by) values
 ('76000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','75000000-0000-4000-8000-000000000001','staff','54000000-0000-4000-8000-000000000001','active','good','عهدة تشغيلية تجريبية','d9000000-0000-4000-8000-000000000001')
on conflict(id) do nothing;

insert into public.asset_status_history(id,school_id,asset_id,from_status,to_status,reason,changed_by) values
 ('77000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','75000000-0000-4000-8000-000000000002','operational','partially_operational','انخفاض عام في كفاءة العرض','d9000000-0000-4000-8000-000000000001'),
 ('77000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','75000000-0000-4000-8000-000000000004','out_of_service','under_maintenance','بدأت معالجة بلاغ الصيانة','d9000000-0000-4000-8000-000000000001')
on conflict(id) do nothing;

insert into public.inventory_counts(id,school_id,reference_number,title,scope,assigned_to,scheduled_for,status,snapshot_at,started_at,submitted_at,reviewed_at,reviewed_by,created_by,version) values
 ('78000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','INV-2026-0001','جرد الأصول المدرسية التجريبي','school','d9100000-0000-4000-8000-000000000001',current_date,'reviewed',now()-interval '3 days',now()-interval '2 days',now()-interval '1 day',now()-interval '3 hours','d9000000-0000-4000-8000-000000000002','d9000000-0000-4000-8000-000000000001',4)
on conflict(id) do nothing;

insert into public.inventory_count_items(id,school_id,inventory_count_id,asset_id,expected_location_id,expected_condition,result,observed_location_id,observed_condition,resolution,resolved_at,resolved_by,checked_at,checked_by,note) values
 ('79000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','78000000-0000-4000-8000-000000000001','75000000-0000-4000-8000-000000000001','6d000000-0000-4000-8000-000000000001','good','found_matched','6d000000-0000-4000-8000-000000000001','good','not_required',now()-interval '1 day','d9000000-0000-4000-8000-000000000001',now()-interval '1 day','d9000000-0000-4000-8000-000000000001',null),
 ('79000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','78000000-0000-4000-8000-000000000001','75000000-0000-4000-8000-000000000002','6d000000-0000-4000-8000-000000000002','fair','found_condition_changed','6d000000-0000-4000-8000-000000000002','poor','pending',null,null,now()-interval '1 day','d9000000-0000-4000-8000-000000000001','بانتظار قرار المراجع'),
 ('79000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000001','78000000-0000-4000-8000-000000000001','75000000-0000-4000-8000-000000000003','6d000000-0000-4000-8000-000000000001','good','found_matched','6d000000-0000-4000-8000-000000000001','good','not_required',now()-interval '1 day','d9000000-0000-4000-8000-000000000001',now()-interval '1 day','d9000000-0000-4000-8000-000000000001',null),
 ('79000000-0000-4000-8000-000000000004','10000000-0000-4000-8000-000000000001','78000000-0000-4000-8000-000000000001','75000000-0000-4000-8000-000000000004','6d000000-0000-4000-8000-000000000003','poor','found_matched','6d000000-0000-4000-8000-000000000003','poor','not_required',now()-interval '1 day','d9000000-0000-4000-8000-000000000001',now()-interval '1 day','d9000000-0000-4000-8000-000000000001',null)
on conflict(id) do nothing;

insert into public.maintenance_requests(id,school_id,reference_number,title,description,request_type,priority,status,visibility,asset_id,location_id,safety_finding_id,reported_by,assigned_to,due_at,requires_out_of_service,created_by,version) values
 ('7a000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','MNT-2026-0001','انخفاض كفاءة جهاز العرض','يعمل جهاز العرض بكفاءة أقل ويحتاج فحصًا تشغيليًا.','corrective','high','assigned','standard','75000000-0000-4000-8000-000000000002','6d000000-0000-4000-8000-000000000002',null,'d9100000-0000-4000-8000-000000000001','d9100000-0000-4000-8000-000000000002',now()+interval '2 days',false,'d9000000-0000-4000-8000-000000000001',3),
 ('7a000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','MNT-2026-0002','معالجة وحدة التهوية','تحتاج وحدة التشغيل إلى معالجة موثقة قبل إعادتها للخدمة.','asset_failure','urgent','in_progress','standard','75000000-0000-4000-8000-000000000004','6d000000-0000-4000-8000-000000000003',null,'d9100000-0000-4000-8000-000000000001','d9100000-0000-4000-8000-000000000002',now()+interval '1 day',true,'d9000000-0000-4000-8000-000000000001',4),
 ('7a000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000001','MNT-2026-0003','فحص وقائي للمرافق','طلب فحص وقائي عام للموقع وفق الخطة التشغيلية.','preventive','medium','reported','restricted',null,'6d000000-0000-4000-8000-000000000001',null,'d9100000-0000-4000-8000-000000000001',null,null,false,'d9000000-0000-4000-8000-000000000001',1),
 ('7a100000-0000-4000-8000-000000000001','11000000-0000-4000-8000-000000000001','MNT-ISO-0001','بلاغ مدرسة العزل','بيان مصطنع لاختبار عزل المدارس.','facility_issue','low','reported','standard','75100000-0000-4000-8000-000000000001','6d100000-0000-4000-8000-000000000001',null,'d9200000-0000-4000-8000-000000000001',null,null,false,'d9000000-0000-4000-8000-000000000002',1)
on conflict(id) do nothing;

insert into public.maintenance_work_orders(id,school_id,maintenance_request_id,reference_number,title,instructions,assigned_to,status,planned_for,due_at,started_at,created_by,version) values
 ('7b000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','7a000000-0000-4000-8000-000000000002','WO-2026-0001','فحص وحدة التهوية','فحص الوحدة وتوثيق نتيجة المعالجة التشغيلية.','d9100000-0000-4000-8000-000000000002','in_progress',now()-interval '1 day',now()+interval '1 day',now()-interval '4 hours','d9000000-0000-4000-8000-000000000001',2)
on conflict(id) do nothing;

insert into public.maintenance_updates(id,school_id,maintenance_request_id,work_order_id,update_type,body,from_status,to_status,created_by) values
 ('7c000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','7a000000-0000-4000-8000-000000000001',null,'decision','تم فرز البلاغ وإسناده للفحص.', 'reported','assigned','d9000000-0000-4000-8000-000000000001'),
 ('7c000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','7a000000-0000-4000-8000-000000000002','7b000000-0000-4000-8000-000000000001','progress','بدأ تنفيذ أمر العمل وفحص الوحدة.', 'assigned','in_progress','d9000000-0000-4000-8000-000000000001'),
 ('7c000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000001','7a000000-0000-4000-8000-000000000003',null,'note','تم تسجيل الطلب الوقائي المقيد.', null,'reported','d9000000-0000-4000-8000-000000000001')
on conflict(id) do nothing;

-- بيانات المرحلة 4B مصطنعة وعامة، بلا مخططات أمنية دقيقة أو مرفقات.
insert into public.school_locations(id,school_id,parent_location_id,classroom_id,name,code,location_type,description,status,created_by) values
 ('6d000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001',null,null,'المبنى الرئيس','BLD-MAIN','building','المبنى التعليمي الرئيس','active','d9000000-0000-4000-8000-000000000001'),
 ('6d000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','6d000000-0000-4000-8000-000000000001',null,'الدور الأرضي','FLR-G','floor','الدور الأرضي للمبنى الرئيس','active','d9000000-0000-4000-8000-000000000001'),
 ('6d000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000001','6d000000-0000-4000-8000-000000000002',null,'الممر الشرقي','COR-E','corridor','ممر تعليمي عام','active','d9000000-0000-4000-8000-000000000001'),
 ('6d000000-0000-4000-8000-000000000004','10000000-0000-4000-8000-000000000001','6d000000-0000-4000-8000-000000000002',null,'مخرج الطوارئ الشمالي','EXIT-N','gate','مخرج طوارئ عام للتجربة','active','d9000000-0000-4000-8000-000000000001'),
 ('6d000000-0000-4000-8000-000000000005','10000000-0000-4000-8000-000000000001','6d000000-0000-4000-8000-000000000001',null,'ساحة التجمع','ASSEMBLY','yard','ساحة تجمع عامة للتجربة','active','d9000000-0000-4000-8000-000000000001'),
 ('6d100000-0000-4000-8000-000000000001','11000000-0000-4000-8000-000000000001',null,null,'مبنى مدرسة العزل','BLD-ISO','building','بيان لاختبار عزل المدارس','active','d9000000-0000-4000-8000-000000000002')
on conflict(id) do nothing;

insert into public.safety_categories(id,school_id,name,code,description,status,created_by) values
 ('6e000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','مكافحة الحريق','FIRE','فحص الجاهزية العامة لمكافحة الحريق','active','d9000000-0000-4000-8000-000000000001'),
 ('6e000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','مخارج الطوارئ','EXITS','فحص وضوح وسلامة مسارات الخروج','active','d9000000-0000-4000-8000-000000000001'),
 ('6e000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000001','الممرات والسلالم','PATHS','فحص سلامة الحركة العامة','active','d9000000-0000-4000-8000-000000000001'),
 ('6e000000-0000-4000-8000-000000000004','10000000-0000-4000-8000-000000000001','اللوحات والإرشاد','SIGNS','فحص وضوح الإرشادات العامة','active','d9000000-0000-4000-8000-000000000001'),
 ('6e100000-0000-4000-8000-000000000001','11000000-0000-4000-8000-000000000001','السلامة العامة','GENERAL','تصنيف مدرسة العزل','active','d9000000-0000-4000-8000-000000000002')
on conflict(id) do nothing;

insert into public.safety_checklist_templates(id,school_id,series_id,name,code,description,scope,location_type,status,version,created_by) values
 ('6f000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','6f000000-0000-4000-8000-000000000010','جولة السلامة اليومية','DAILY','قائمة عامة مختصرة للمرافق','general',null,'draft',1,'d9000000-0000-4000-8000-000000000001'),
 ('6f000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','6f000000-0000-4000-8000-000000000020','فحص مخارج الطوارئ','EMERGENCY-EXITS','قائمة تحقق عامة لمخارج الطوارئ','location_type','gate','draft',1,'d9000000-0000-4000-8000-000000000001'),
 ('6f100000-0000-4000-8000-000000000001','11000000-0000-4000-8000-000000000001','6f100000-0000-4000-8000-000000000010','قالب مدرسة العزل','ISOLATED','قالب لاختبار العزل','general',null,'draft',1,'d9000000-0000-4000-8000-000000000002')
on conflict(id) do nothing;

select set_config('app.safety_item_write','allowed',false);
insert into public.safety_checklist_items(id,school_id,template_id,category_id,title,description,response_type,required,sequence,default_severity,guidance,created_by) values
 ('70000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','6f000000-0000-4000-8000-000000000001','6e000000-0000-4000-8000-000000000002','المسار خالٍ من العوائق','تحقق بصريًا من سهولة المرور','status',true,1,'high','وثق الملاحظة باختصار دون صور','d9000000-0000-4000-8000-000000000001'),
 ('70000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','6f000000-0000-4000-8000-000000000001','6e000000-0000-4000-8000-000000000003','أرضية الممر سليمة','تحقق من سلامة سطح الحركة','status',true,2,'medium','حدد الموضع إداريًا دون إحداثيات دقيقة','d9000000-0000-4000-8000-000000000001'),
 ('70000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000001','6f000000-0000-4000-8000-000000000002','6e000000-0000-4000-8000-000000000002','باب المخرج قابل للفتح','تحقق من سهولة فتح الباب دون عوائق','status',true,1,'critical','لا تسجل تفاصيل أمنية حساسة','d9000000-0000-4000-8000-000000000001'),
 ('70000000-0000-4000-8000-000000000004','10000000-0000-4000-8000-000000000001','6f000000-0000-4000-8000-000000000002','6e000000-0000-4000-8000-000000000004','لوحة المخرج واضحة','تحقق من وضوح الإرشاد العام','status',true,2,'medium','وثق الحالة العامة فقط','d9000000-0000-4000-8000-000000000001'),
 ('70010000-0000-4000-8000-000000000001','11000000-0000-4000-8000-000000000001','6f100000-0000-4000-8000-000000000001','6e100000-0000-4000-8000-000000000001','عنصر مدرسة العزل','عنصر مصطنع','status',true,1,'low',null,'d9000000-0000-4000-8000-000000000002')
on conflict(id) do nothing;
select set_config('app.safety_item_write','',false);
update public.safety_checklist_templates
set status='active'
where id in (
  '6f000000-0000-4000-8000-000000000001',
  '6f000000-0000-4000-8000-000000000002',
  '6f100000-0000-4000-8000-000000000001'
);

insert into public.safety_inspections(id,school_id,reference_number,template_id,template_version,location_id,title,inspection_type,status,priority,scheduled_for,started_at,submitted_at,created_by,assigned_to,submitted_by,version) values
 ('71000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','SI-A00000000001','6f000000-0000-4000-8000-000000000001',1,'6d000000-0000-4000-8000-000000000003','جولة الممر الصباحية','scheduled','scheduled','medium',date_trunc('day',now())+interval '8 hours',null,null,'d9000000-0000-4000-8000-000000000001','d9100000-0000-4000-8000-000000000001',null,1),
 ('71000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','SI-A00000000002','6f000000-0000-4000-8000-000000000001',1,'6d000000-0000-4000-8000-000000000003','جولة متأخرة للممر','scheduled','submitted','high',now()-interval '2 days',now()-interval '2 days',now()-interval '1 day','d9000000-0000-4000-8000-000000000001','d9100000-0000-4000-8000-000000000001','d9000000-0000-4000-8000-000000000001',2),
 ('71010000-0000-4000-8000-000000000001','11000000-0000-4000-8000-000000000001','SI-B00000000001','6f100000-0000-4000-8000-000000000001',1,'6d100000-0000-4000-8000-000000000001','جولة مدرسة العزل','ad_hoc','scheduled','low',now()+interval '1 day',null,null,'d9000000-0000-4000-8000-000000000002','d9200000-0000-4000-8000-000000000001',null,1)
on conflict(id) do nothing;

insert into public.safety_inspections(
  id,school_id,reference_number,template_id,template_version,location_id,title,
  inspection_type,status,priority,scheduled_for,started_at,submitted_at,
  reviewed_at,completed_at,created_by,assigned_to,submitted_by,reviewed_by,
  completed_by,version
) values
 ('71000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000001','SI-A00000000003','6f000000-0000-4000-8000-000000000001',1,'6d000000-0000-4000-8000-000000000003','جولة قيد التنفيذ','scheduled','in_progress','medium',now()-interval '2 hours',now()-interval '1 hour',null,null,null,'d9000000-0000-4000-8000-000000000001','d9100000-0000-4000-8000-000000000001',null,null,null,2),
 ('71000000-0000-4000-8000-000000000004','10000000-0000-4000-8000-000000000001','SI-A00000000004','6f000000-0000-4000-8000-000000000002',1,'6d000000-0000-4000-8000-000000000004','جولة مكتملة لمخرج الطوارئ','follow_up','completed','high',now()-interval '5 days',now()-interval '5 days',now()-interval '5 days'+interval '30 minutes',now()-interval '4 days',now()-interval '4 days','d9000000-0000-4000-8000-000000000001','d9100000-0000-4000-8000-000000000001','d9000000-0000-4000-8000-000000000001','d9000000-0000-4000-8000-000000000002','d9000000-0000-4000-8000-000000000002',5),
 ('71000000-0000-4000-8000-000000000005','10000000-0000-4000-8000-000000000001','SI-A00000000005','6f000000-0000-4000-8000-000000000001',1,'6d000000-0000-4000-8000-000000000005','جولة مجدولة متأخرة','ad_hoc','scheduled','low',now()-interval '3 days',null,null,null,null,'d9000000-0000-4000-8000-000000000001','d9100000-0000-4000-8000-000000000001',null,null,null,1)
on conflict(id) do nothing;

select set_config('app.safety_snapshot_write','allowed',false);
insert into public.safety_inspection_items(id,school_id,inspection_id,source_template_item_id,category_id,title,description,response_type,required,sequence,default_severity,guidance,result,finding_summary,observed_at,observed_by) values
 ('72000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','71000000-0000-4000-8000-000000000001','70000000-0000-4000-8000-000000000001','6e000000-0000-4000-8000-000000000002','المسار خالٍ من العوائق','تحقق بصريًا من سهولة المرور','status',true,1,'high','وثق الملاحظة باختصار دون صور',null,null,null,null),
 ('72000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','71000000-0000-4000-8000-000000000001','70000000-0000-4000-8000-000000000002','6e000000-0000-4000-8000-000000000003','أرضية الممر سليمة','تحقق من سلامة سطح الحركة','status',true,2,'medium','حدد الموضع إداريًا دون إحداثيات دقيقة',null,null,null,null),
 ('72000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000001','71000000-0000-4000-8000-000000000002','70000000-0000-4000-8000-000000000001','6e000000-0000-4000-8000-000000000002','المسار خالٍ من العوائق','تحقق بصريًا من سهولة المرور','status',true,1,'high','وثق الملاحظة باختصار دون صور','hazard','عائق عام يحتاج إجراءً تصحيحيًا',now()-interval '1 day','d9000000-0000-4000-8000-000000000001'),
 ('72000000-0000-4000-8000-000000000004','10000000-0000-4000-8000-000000000001','71000000-0000-4000-8000-000000000002','70000000-0000-4000-8000-000000000002','6e000000-0000-4000-8000-000000000003','أرضية الممر سليمة','تحقق من سلامة سطح الحركة','status',true,2,'medium','حدد الموضع إداريًا دون إحداثيات دقيقة','compliant',null,now()-interval '1 day','d9000000-0000-4000-8000-000000000001'),
 ('72000000-0000-4000-8000-000000000005','10000000-0000-4000-8000-000000000001','71000000-0000-4000-8000-000000000003','70000000-0000-4000-8000-000000000001','6e000000-0000-4000-8000-000000000002','المسار خالٍ من العوائق','تحقق بصريًا من سهولة المرور','status',true,1,'high','وثق الملاحظة باختصار دون صور','compliant',null,now()-interval '30 minutes','d9000000-0000-4000-8000-000000000001'),
 ('72000000-0000-4000-8000-000000000006','10000000-0000-4000-8000-000000000001','71000000-0000-4000-8000-000000000003','70000000-0000-4000-8000-000000000002','6e000000-0000-4000-8000-000000000003','أرضية الممر سليمة','تحقق من سلامة سطح الحركة','status',true,2,'medium','حدد الموضع إداريًا دون إحداثيات دقيقة','needs_attention','تحتاج علامة التحذير العامة إلى إعادة تثبيت',now()-interval '20 minutes','d9000000-0000-4000-8000-000000000001'),
 ('72000000-0000-4000-8000-000000000007','10000000-0000-4000-8000-000000000001','71000000-0000-4000-8000-000000000004','70000000-0000-4000-8000-000000000003','6e000000-0000-4000-8000-000000000002','باب المخرج قابل للفتح','تحقق من سهولة فتح الباب دون عوائق','status',true,1,'critical','لا تسجل تفاصيل أمنية حساسة','compliant',null,now()-interval '5 days','d9000000-0000-4000-8000-000000000001'),
 ('72000000-0000-4000-8000-000000000008','10000000-0000-4000-8000-000000000001','71000000-0000-4000-8000-000000000004','70000000-0000-4000-8000-000000000004','6e000000-0000-4000-8000-000000000004','لوحة المخرج واضحة','تحقق من وضوح الإرشاد العام','status',true,2,'medium','وثق الحالة العامة فقط','compliant',null,now()-interval '5 days','d9000000-0000-4000-8000-000000000001'),
 ('72000000-0000-4000-8000-000000000009','10000000-0000-4000-8000-000000000001','71000000-0000-4000-8000-000000000005','70000000-0000-4000-8000-000000000001','6e000000-0000-4000-8000-000000000002','المسار خالٍ من العوائق','تحقق بصريًا من سهولة المرور','status',true,1,'high','وثق الملاحظة باختصار دون صور',null,null,null,null),
 ('72000000-0000-4000-8000-000000000010','10000000-0000-4000-8000-000000000001','71000000-0000-4000-8000-000000000005','70000000-0000-4000-8000-000000000002','6e000000-0000-4000-8000-000000000003','أرضية الممر سليمة','تحقق من سلامة سطح الحركة','status',true,2,'medium','حدد الموضع إداريًا دون إحداثيات دقيقة',null,null,null,null),
 ('72010000-0000-4000-8000-000000000001','11000000-0000-4000-8000-000000000001','71010000-0000-4000-8000-000000000001','70010000-0000-4000-8000-000000000001','6e100000-0000-4000-8000-000000000001','عنصر مدرسة العزل','عنصر مصطنع','status',true,1,'low',null,null,null,null,null)
on conflict(id) do nothing;
select set_config('app.safety_snapshot_write','',false);

insert into public.safety_findings(id,school_id,reference_number,inspection_id,inspection_item_id,location_id,category_id,title,description,severity,likelihood,risk_level,status,visibility,detected_by,assigned_to,due_at,version) values
 ('73000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','SF-A00000000001','71000000-0000-4000-8000-000000000002','72000000-0000-4000-8000-000000000003','6d000000-0000-4000-8000-000000000003','6e000000-0000-4000-8000-000000000002','عائق في مسار الحركة','يوجد عائق عام يحتاج إزالة وتنظيم المسار.','high','likely','high','assigned','standard','d9000000-0000-4000-8000-000000000001','d9100000-0000-4000-8000-000000000001',now()-interval '1 day',1),
 ('73000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','SF-A00000000002',null,null,'6d000000-0000-4000-8000-000000000001','6e000000-0000-4000-8000-000000000001','مراجعة جاهزية نقطة عامة','تحتاج نقطة عامة إلى تحقق إضافي موثق.','critical','almost_certain','critical','open','restricted','d9000000-0000-4000-8000-000000000001',null,null,1),
 ('73000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000001','SF-A00000000003','71000000-0000-4000-8000-000000000003','72000000-0000-4000-8000-000000000006','6d000000-0000-4000-8000-000000000003','6e000000-0000-4000-8000-000000000003','علامة تحذير تحتاج تثبيتًا','تحتاج علامة التحذير العامة إلى إعادة تثبيت.','medium','possible','medium','in_progress','standard','d9000000-0000-4000-8000-000000000001','d9100000-0000-4000-8000-000000000001',now()+interval '2 days',2)
on conflict(id) do nothing;

insert into public.safety_findings(
 id,school_id,reference_number,inspection_id,inspection_item_id,location_id,
 category_id,title,description,severity,likelihood,risk_level,status,visibility,
 detected_by,assigned_to,due_at,resolved_at,resolved_by,resolution_summary,
 verified_at,verified_by,verification_summary,closed_at,closed_by,version
) values
 ('73000000-0000-4000-8000-000000000004','10000000-0000-4000-8000-000000000001','SF-A00000000004',null,null,'6d000000-0000-4000-8000-000000000005','6e000000-0000-4000-8000-000000000004','إرشاد ساحة التجمع','اكتمل تحسين وضوح إرشاد ساحة التجمع وينتظر التحقق.','medium','possible','medium','resolved','standard','d9000000-0000-4000-8000-000000000001','d9100000-0000-4000-8000-000000000001',now()+interval '1 day',now()-interval '2 hours','d9000000-0000-4000-8000-000000000001','أعيد تثبيت الإرشاد العام بصورة سليمة.',null,null,null,null,null,3),
 ('73000000-0000-4000-8000-000000000005','10000000-0000-4000-8000-000000000001','SF-A00000000005',null,null,'6d000000-0000-4000-8000-000000000003','6e000000-0000-4000-8000-000000000003','تنظيم مسار عام','عولجت ملاحظة تنظيم المسار وتحقق منها ثم أغلقت.','low','unlikely','low','closed','standard','d9000000-0000-4000-8000-000000000001','d9100000-0000-4000-8000-000000000001',now()-interval '2 days',now()-interval '2 days','d9000000-0000-4000-8000-000000000001','نظم المسار العام وأزيل العائق.',now()-interval '1 day','d9000000-0000-4000-8000-000000000002','تم التحقق من سلامة المسار العام.',now()-interval '1 day','d9000000-0000-4000-8000-000000000002',5)
on conflict(id) do nothing;

insert into public.safety_inspection_events(
 school_id,inspection_id,event_type,to_status,related_member_id,item_count,created_by
)
select inspection.school_id,inspection.id,'created',inspection.status,
 inspection.assigned_to,count(item.id)::integer,inspection.created_by
from public.safety_inspections as inspection
left join public.safety_inspection_items as item
  on item.school_id=inspection.school_id and item.inspection_id=inspection.id
where inspection.id in (
 '71000000-0000-4000-8000-000000000001',
 '71000000-0000-4000-8000-000000000002',
 '71000000-0000-4000-8000-000000000003',
 '71000000-0000-4000-8000-000000000004',
 '71000000-0000-4000-8000-000000000005',
 '71010000-0000-4000-8000-000000000001'
)
and not exists (
 select 1 from public.safety_inspection_events as existing
 where existing.inspection_id=inspection.id and existing.event_type='created'
)
group by inspection.school_id,inspection.id,inspection.status,
 inspection.assigned_to,inspection.created_by;

insert into public.safety_finding_events(
 school_id,finding_id,event_type,to_status,related_member_id,created_by
)
select finding.school_id,finding.id,'created',finding.status,
 finding.assigned_to,finding.detected_by
from public.safety_findings as finding
where finding.id in (
 '73000000-0000-4000-8000-000000000001',
 '73000000-0000-4000-8000-000000000002',
 '73000000-0000-4000-8000-000000000003',
 '73000000-0000-4000-8000-000000000004',
 '73000000-0000-4000-8000-000000000005'
)
and not exists (
 select 1 from public.safety_finding_events as existing
 where existing.finding_id=finding.id and existing.event_type='created'
);

update public.maintenance_requests
set safety_finding_id='73000000-0000-4000-8000-000000000003'
where id='7a000000-0000-4000-8000-000000000002'
  and safety_finding_id is null;

-- بيانات المرحلة 5B مصطنعة وتغطي دورة الدعوات والعضويات وعزل مدرستين.
insert into public.roles (id, school_id, key, name)
values (
  '30100000-0000-4000-8000-000000000001',
  '11000000-0000-4000-8000-000000000001',
  'isolation-admin',
  'مدير مدرسة العزل'
)
on conflict (school_id, key) do update set name = excluded.name;

insert into public.role_permissions (role_id, permission_id)
select '30100000-0000-4000-8000-000000000001', permission.id
from public.permissions as permission
where permission.key in (
  'dashboard.view', 'users.view', 'users.invite', 'users.update',
  'users.disable', 'users.reactivate', 'invitations.view',
  'invitations.create', 'invitations.resend', 'invitations.cancel',
  'roles.view', 'roles.assign', 'roles.remove', 'roles.review',
  'user_staff_links.view', 'user_staff_links.manage',
  'access_logs.view', 'access_logs.export', 'user_sessions.view'
)
on conflict do nothing;

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  phone_change_token, email_change_token_current, reauthentication_token,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values (
  'd9000000-0000-4000-8000-000000000003',
  '00000000-0000-0000-0000-000000000000',
  'authenticated', 'authenticated', 'disabled-member@example.invalid', '', now(),
  '', '', '', '', '', '', '',
  '{"provider":"email","providers":["email"]}', '{}', now(), now()
)
on conflict (id) do nothing;

insert into public.profiles (id, full_name, active_school_id)
values (
  'd9000000-0000-4000-8000-000000000003',
  'عضو معطل تجريبي',
  '10000000-0000-4000-8000-000000000001'
)
on conflict (id) do update set full_name = excluded.full_name;

insert into public.school_members (id, school_id, user_id, status, created_by)
values (
  'd9100000-0000-4000-8000-000000000003',
  '10000000-0000-4000-8000-000000000001',
  'd9000000-0000-4000-8000-000000000003',
  'disabled',
  'd9000000-0000-4000-8000-000000000001'
)
on conflict (school_id, user_id) do update set status = excluded.status;

insert into public.school_member_roles (school_member_id, school_id, role_id, created_by)
values (
  'd9200000-0000-4000-8000-000000000001',
  '11000000-0000-4000-8000-000000000001',
  '30100000-0000-4000-8000-000000000001',
  'd9000000-0000-4000-8000-000000000002'
)
on conflict do nothing;

insert into public.school_invitations (
  id, school_id, email, full_name, role_id, status, expires_at,
  send_count, last_sent_at, accepted_at, accepted_by,
  cancelled_at, cancelled_by, created_at, created_by
)
values
  ('81000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'pending-invite@example.invalid', 'مستخدم مدعو تجريبي', '30000000-0000-4000-8000-000000000001', 'pending', now() + interval '7 days', 1, now() - interval '2 hours', null, null, null, null, now() - interval '2 hours', 'd9000000-0000-4000-8000-000000000001'),
  ('81000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'accepted-invite@example.invalid', 'دعوة مقبولة تجريبية', '30000000-0000-4000-8000-000000000001', 'accepted', now() + interval '3 days', 1, now() - interval '2 days', now() - interval '1 day', 'd9000000-0000-4000-8000-000000000001', null, null, now() - interval '3 days', 'd9000000-0000-4000-8000-000000000001'),
  ('81000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'expired-invite@example.invalid', 'دعوة منتهية تجريبية', '30000000-0000-4000-8000-000000000001', 'expired', now() - interval '1 day', 1, now() - interval '8 days', null, null, null, null, now() - interval '10 days', 'd9000000-0000-4000-8000-000000000001'),
  ('81000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', 'cancelled-invite@example.invalid', 'دعوة ملغاة تجريبية', '30000000-0000-4000-8000-000000000001', 'cancelled', now() + interval '5 days', 1, now() - interval '1 day', null, null, now() - interval '12 hours', 'd9000000-0000-4000-8000-000000000001', now() - interval '2 days', 'd9000000-0000-4000-8000-000000000001'),
  ('81000000-0000-4000-8000-000000000005', '11000000-0000-4000-8000-000000000001', 'isolated-invite@example.invalid', 'دعوة مدرسة العزل', '30100000-0000-4000-8000-000000000001', 'pending', now() + interval '4 days', 0, null, null, null, null, null, now() - interval '1 hour', 'd9000000-0000-4000-8000-000000000002')
on conflict (id) do nothing;

insert into public.membership_status_history (
  school_id, school_member_id, from_status, to_status, reason, changed_by
)
values
  ('10000000-0000-4000-8000-000000000001', 'd9100000-0000-4000-8000-000000000001', 'invited', 'active', 'قبول دعوة تجريبية', 'd9000000-0000-4000-8000-000000000001'),
  ('10000000-0000-4000-8000-000000000001', 'd9100000-0000-4000-8000-000000000003', 'active', 'disabled', 'مراجعة وصول تجريبية', 'd9000000-0000-4000-8000-000000000001');

insert into public.role_assignment_history (
  school_id, school_member_id, role_id, action, source, changed_by
)
values (
  '10000000-0000-4000-8000-000000000001',
  'd9100000-0000-4000-8000-000000000001',
  '30000000-0000-4000-8000-000000000001',
  'assigned', 'invitation', 'd9000000-0000-4000-8000-000000000001'
);

insert into public.user_staff_link_history (
  school_id, school_member_id, staff_id, action, changed_by
)
values (
  '10000000-0000-4000-8000-000000000001',
  'd9100000-0000-4000-8000-000000000001',
  '54000000-0000-4000-8000-000000000003',
  'linked', 'd9000000-0000-4000-8000-000000000001'
);

insert into public.access_events (
  school_id, actor_user_id, event_type, result, subject_user_id,
  user_agent_summary, metadata, created_at
)
values
  ('10000000-0000-4000-8000-000000000001', 'd9000000-0000-4000-8000-000000000001', 'login_success', 'success', 'd9000000-0000-4000-8000-000000000001', 'Chrome macOS', '{}', now() - interval '2 hours'),
  ('10000000-0000-4000-8000-000000000001', 'd9000000-0000-4000-8000-000000000001', 'membership_disabled', 'success', 'd9000000-0000-4000-8000-000000000003', null, '{"status":"disabled"}', now() - interval '1 day'),
  ('11000000-0000-4000-8000-000000000001', 'd9000000-0000-4000-8000-000000000002', 'login_success', 'success', 'd9000000-0000-4000-8000-000000000002', 'Safari macOS', '{}', now() - interval '3 hours');
