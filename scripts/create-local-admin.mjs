import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.env.LOCAL_ADMIN_EMAIL;
const password = process.env.LOCAL_ADMIN_PASSWORD;

if (!supabaseUrl || !serviceRoleKey || !email || !password) {
  throw new Error(
    "يلزم ضبط SUPABASE_URL وSUPABASE_SERVICE_ROLE_KEY وLOCAL_ADMIN_EMAIL وLOCAL_ADMIN_PASSWORD محليًا.",
  );
}

const parsedUrl = new URL(supabaseUrl);
if (!["127.0.0.1", "localhost"].includes(parsedUrl.hostname)) {
  throw new Error("هذا السكربت مخصص لبيئة Supabase المحلية فقط.");
}

if (password.length < 12) {
  throw new Error("استخدم كلمة مرور محلية بطول 12 حرفًا على الأقل.");
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

const normalizedEmail = email.trim().toLowerCase();
const listResult = await supabase.auth.admin.listUsers({
  page: 1,
  perPage: 1000,
});
if (listResult.error) {
  throw listResult.error;
}

let user = listResult.data.users.find(
  (candidate) => candidate.email?.toLowerCase() === normalizedEmail,
);

if (!user) {
  const createResult = await supabase.auth.admin.createUser({
    email: normalizedEmail,
    password,
    email_confirm: true,
    user_metadata: {},
  });
  if (createResult.error || !createResult.data.user) {
    throw createResult.error ?? new Error("تعذر إنشاء المستخدم المحلي.");
  }
  user = createResult.data.user;
}

const schoolId = "10000000-0000-4000-8000-000000000001";
const roleId = "30000000-0000-4000-8000-000000000001";

const profileResult = await supabase.from("profiles").upsert({
  id: user.id,
  full_name: "مدير المدرسة التجريبي",
  active_school_id: schoolId,
});
if (profileResult.error) {
  throw profileResult.error;
}

const membershipResult = await supabase
  .from("school_members")
  .upsert(
    {
      school_id: schoolId,
      user_id: user.id,
      status: "active",
    },
    { onConflict: "school_id,user_id" },
  )
  .select("id")
  .single();
if (membershipResult.error) {
  throw membershipResult.error;
}

const assignmentResult = await supabase.from("school_member_roles").upsert(
  {
    school_member_id: membershipResult.data.id,
    school_id: schoolId,
    role_id: roleId,
  },
  { onConflict: "school_member_id,role_id" },
);
if (assignmentResult.error) {
  throw assignmentResult.error;
}

process.stdout.write(
  `تم تجهيز المستخدم الإداري المحلي بأمان: ${normalizedEmail}\n`,
);
