# مخطط قاعدة البيانات

```mermaid
erDiagram
  schools ||--o{ academic_years : owns
  academic_years ||--o{ academic_terms : contains
  schools ||--o{ education_stages : owns
  education_stages ||--o{ grade_levels : contains
  academic_years ||--o{ classrooms : schedules
  grade_levels ||--o{ classrooms : groups
  schools ||--o{ students : owns
  students ||--o{ student_enrollments : history
  academic_years ||--o{ student_enrollments : covers
  grade_levels ||--o{ student_enrollments : places
  classrooms ||--o{ student_enrollments : places
  schools ||--o{ guardians : owns
  students ||--o{ student_guardians : has
  guardians ||--o{ student_guardians : relates
  schools ||--o{ staff : employs
  profiles o|--o| staff : optionally_links
  schools ||--o{ subjects : owns
  academic_years ||--o{ teacher_assignments : schedules
  academic_terms o|--o{ teacher_assignments : narrows
  staff ||--o{ teacher_assignments : receives
  grade_levels ||--o{ teacher_assignments : targets
  classrooms ||--o{ teacher_assignments : targets
  subjects o|--o{ teacher_assignments : teaches
  schools ||--|| attendance_settings : configures
  academic_years ||--o{ student_attendance_registers : scopes
  academic_terms o|--o{ student_attendance_registers : scopes
  classrooms ||--o{ student_attendance_registers : records
  student_attendance_registers ||--o{ student_attendance_entries : contains
  students ||--o{ student_attendance_entries : receives
  student_enrollments ||--o{ student_attendance_entries : validates
  student_attendance_entries ||--o| student_attendance_excuses : explains
  schools ||--|| staff_attendance_settings : configures
  schools ||--o{ staff_attendance_registers : records
  staff_attendance_registers ||--o{ staff_attendance_entries : contains
  staff ||--o{ staff_attendance_entries : receives
  staff_attendance_entries ||--o| staff_attendance_excuses : explains
  schools ||--o{ follow_up_categories : defines
  schools ||--o{ follow_ups : owns
  students o|--o{ follow_ups : student_target
  staff o|--o{ follow_ups : staff_target
  follow_up_categories ||--o{ follow_ups : classifies
  follow_ups ||--o{ follow_up_assignees : assigns
  school_members ||--o{ follow_up_assignees : receives
  follow_ups ||--o{ follow_up_comments : records
  follow_ups ||--o{ follow_up_status_history : transitions
  follow_ups ||--o{ follow_up_events : timelines
  schools ||--o{ asset_categories : defines
  asset_categories ||--o{ assets : classifies
  assets ||--o{ asset_assignments : custody_history
  assets ||--o{ asset_status_history : status_history
  inventory_counts ||--o{ inventory_count_items : snapshots
  assets ||--o{ inventory_count_items : counted
  assets o|--o{ maintenance_requests : concerns
  school_locations o|--o{ maintenance_requests : locates
  safety_findings o|--o{ maintenance_requests : originates
  maintenance_requests ||--o{ maintenance_work_orders : plans
  maintenance_requests ||--o{ maintenance_updates : timelines
```

كل علاقة حرجة تستخدم `school_id` مع المعرف الأجنبي، لذلك لا تكفي معرفة UUID
لإنشاء علاقة بين مدرستين. لا تستخدم الجداول التشغيلية `ON DELETE CASCADE`.

القيود الرئيسة: سنة حالية واحدة، تسجيل نشط واحد للطالب في السنة، ولي اتصال
أساسي واحد، تواريخ الفصل داخل السنة دون تداخل، وسعة فصل من 1 إلى 80. لا يقبل
التسجيل سنة أو فصلًا أو طالبًا مؤرشفًا، ولا يربط `staff.profile_id` إلا عضوًا
نشطًا في المدرسة نفسها.

تغطي الفهارس قوائم الطلاب والموظفين، فلاتر الهيكل الأكاديمي، تاريخ تسجيل
الطالب، علاقات أولياء الأمور، والسجلات النشطة داخل الفصل.

تضيف 3A رمز مادة فريدًا داخل المدرسة، ومنع التكليف المطابق تمامًا، وتحققًا
من نوع الموظف ونشاط جميع الكيانات والفترات. لا يسمح برائدَي فصل أساسيين
نشطين ومتداخلين لنفس الفصل والسنة، بينما يسمح بعدة معلمي مواد ومساعدين
طبيعيًا.

تضيف 3B قيود دفتر فريد لكل مدرسة/فصل/تاريخ، وإدخال فريد لكل طالب في الدفتر،
وعذر نشط واحد لكل إدخال. لا توجد حالة `excused` في الإدخال؛ الحالات هي
`present|absent|late|early_leave`، والعذر `pending|approved|rejected`.
تتحقق القيود من حقول التأخر والانصراف، ومن مطابقة التسجيل للفصل والسنة
والتاريخ، وتمنع تاريخًا مستقبليًا أو تغيير هوية الدفتر أو الإدخال. الحذف
ممنوع، وتغطي الفهارس قائمة الدفاتر وطابور الاعتماد وتاريخ الطالب وطابور
الأعذار.

تضيف 3C سجلًا فريدًا لكل مدرسة/تاريخ، وقيدًا فريدًا لكل موظف في السجل،
وعذرًا نشطًا واحدًا لكل قيد. الموظف المتوقع نشط وغير مؤرشف وتاريخ تعيينه
فارغ أو لا يلي تاريخ السجل. لا يوجد تاريخ انتهاء خدمة في النموذج الحالي.
الحالات `present|absent|late|early_leave`، والعذر مستقل بحالات
`pending|approved|rejected`. تضبط القيود اتساق الوصول ودقائق التأخر ووقت
الخروج، وتمنع المستقبل وتغيير الهوية والحذف. تغطي الفهارس قائمة السجلات،
طابوري الإرسال والاعتماد، تاريخ الموظف وطابور مراجعة الأعذار.

تضيف 4A ستة جداول: التصنيفات، المتابعات، التعيينات، التعليقات، تاريخ
الحالات، والأحداث الوظيفية. يفرض `follow_ups` هدفًا واحدًا مطابقًا لنوعه
بعلاقتين مركبتين حقيقيتين، وتصنيفًا من المدرسة والنطاق نفسيهما، ورقمًا
مرجعيًا فريدًا داخل المدرسة مولدًا خادميًا. الحالات
`new|in_progress|waiting|completed|cancelled`، والأولوية
`low|medium|high|urgent`، والرؤية `standard|restricted`.

يفرض فهرس جزئي Owner نشطًا واحدًا، وتبقى التعيينات السابقة مؤرشفة منطقيًا.
التعليقات والتاريخ والأحداث append-only، والحذف ممنوع. تغطي الفهارس المدرسة
والهدف والتصنيف والحالة والأولوية والرؤية والمواعيد والأرشفة والتعيينات
النشطة والمفاتيح التابعة. يخزن `due_at` و`next_action_at` كـ`timestamptz`،
ويحسب التأخر عند القراءة وفق وقت الخادم ولا يخزن في عمود حالة.

# مخطط السلامة — المرحلة 4B

`school_locations` ← `safety_inspections` ← `safety_inspection_items`، و`safety_checklist_templates` ← `safety_checklist_items`. ترتبط `safety_findings` اختياريًا بجولة وبند Snapshot وإلزاميًا بموقع وتصنيف. يحتفظ `safety_inspection_events` و`safety_finding_events` بسجل وظيفي append-only. جميع العلاقات الحساسة تستخدم `(school_id, id)` لمنع العلاقات العابرة للمدارس.

# مخطط الأصول والصيانة — المرحلة 4C

تفصل `assets` عن سجل العهد `asset_assignments` وتاريخ الحالة
`asset_status_history`. يفرض فهرس جزئي عهدة نشطة واحدة. ينشئ
`inventory_counts` لقطة `inventory_count_items` حسب المدرسة أو الموقع أو
التصنيف، ويخزن نتيجة الرصد وقرار المراجع بصورة منفصلة. تربط
`maintenance_requests` أصلًا أو موقعًا، وملاحظة سلامة اختياريًا، وتتبع أوامر
العمل والتحديثات. كل المفاتيح الخارجية التشغيلية مركبة مع المدرسة، ولا
توجد علاقات حذف متتابع.

# مخطط المستخدمين والوصول — المرحلة 5B

`school_invitations` سجل مستقل يرتبط بالمدرسة والدور وموظف اختياري. يمنع
فهرس جزئي أكثر من دعوة `pending` للبريد المطبع والمدرسة. لا يوجد حذف ولا
نص Token مخصص. يحفظ `membership_status_history` انتقالات العضوية، ويحفظ
`role_assignment_history` الإسناد والإزالة ومصدرهما، ويحفظ
`user_staff_link_history` الربط وفكه. الجداول الثلاثة append-only.

`access_events` سجل خصوصية محدود مرتبط بالمدرسة والمنفذ والمستخدم المستهدف
اختياريًا، مع نوع ونتيجة وملخص User-Agent محدود. Check Constraint ودالة
الكتابة يرفضان مفاتيح IP والرموز والـCookies وكلمات المرور والروابط وStack
Trace. فهارس الدعوات والحالات والأحداث تدعم قوائم المدرسة والترقيم الزمني.

استبدلت دورة `school_members.status` القديمة بالحالات
`invited|active|disabled|left|archived`، وحُولت القيم القديمة `inactive`
إلى `disabled`. دوال التحقق السابقة لا تزال تمنح الوصول لـ`active` فقط.
