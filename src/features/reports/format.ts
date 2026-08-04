const translations: Record<string, string> = {
  active: "نشط", inactive: "غير نشط", archived: "مؤرشف", present: "حاضر", absent: "غائب",
  late: "متأخر", early_leave: "انصراف مبكر", draft: "مسودة", submitted: "بانتظار الاعتماد",
  approved: "معتمد", locked: "مقفل", new: "جديدة", in_progress: "قيد التنفيذ", waiting: "بانتظار إجراء",
  completed: "مكتملة", cancelled: "ملغاة", low: "منخفضة", medium: "متوسطة", high: "عالية", urgent: "عاجلة",
  student: "طالب", staff: "موظف", open: "مفتوحة", assigned: "مسندة", resolved: "محلولة", verified: "متحقق منها",
  closed: "مغلقة", rejected: "مرفوضة", critical: "حرجة", operational: "تعمل", partially_operational: "تعمل جزئيًا",
  out_of_service: "خارج الخدمة", under_maintenance: "تحت الصيانة", retired: "متقاعدة", missing: "مفقودة",
  excellent: "ممتازة", good: "جيدة", fair: "مقبولة", poor: "ضعيفة", damaged: "تالفة", reported: "مبلّغ عنها",
  triaged: "مفروزة", on_hold: "معلّقة", corrective: "تصحيحية", preventive: "وقائية", inspection_follow_up: "متابعة فحص",
  asset_failure: "عطل أصل", facility_issue: "مرفق", scheduled: "مجدولة", reviewed: "مراجعة مكتملة",
};

export function formatReportValue(value: unknown) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "number") return value.toLocaleString("ar-SA");
  if (typeof value === "boolean") return value ? "نعم" : "لا";
  return translations[String(value)] ?? String(value);
}
