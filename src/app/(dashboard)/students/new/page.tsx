import { redirect } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { StudentForm } from "@/components/phase-two/student-form";
import { getFormOptions } from "@/features/phase-two/data";
import { getAppContext } from "@/lib/auth/context";
import { hasPermission } from "@/lib/permissions/permissions";

export const metadata = { title: "إضافة طالب" };

export default async function NewStudentPage() {
  const context = await getAppContext();
  if (
    !hasPermission(context, "students.create") ||
    !hasPermission(context, "guardians.create")
  ) {
    redirect("/unauthorized");
  }
  const options = await getFormOptions();
  if (!options.years.length || !options.grades.length || !options.classrooms.length) {
    redirect("/academic");
  }
  return (
    <div className="page-grid">
      <PageHeader
        eyebrow="إنشاء ذري"
        title="إضافة طالب"
        description="لن يُحفظ أي جزء إذا فشل التسجيل الأكاديمي أو ربط ولي الأمر."
      />
      <StudentForm options={options} />
    </div>
  );
}
