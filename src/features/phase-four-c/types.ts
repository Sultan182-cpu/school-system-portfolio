export const conditionLabels = { excellent: "ممتازة", good: "جيدة", fair: "مقبولة", poor: "ضعيفة", damaged: "تالفة" } as const;
export const assetStatusLabels = { operational: "يعمل", partially_operational: "يعمل جزئيًا", out_of_service: "خارج الخدمة", under_maintenance: "تحت الصيانة", retired: "متقاعد", missing: "مفقود", archived: "مؤرشف" } as const;
export const criticalityLabels = { low: "منخفضة", medium: "متوسطة", high: "عالية", critical: "حرجة" } as const;
export const inventoryStatusLabels = { scheduled: "مجدول", in_progress: "قيد التنفيذ", submitted: "بانتظار المراجعة", reviewed: "تمت المراجعة", completed: "مكتمل", cancelled: "ملغي", archived: "مؤرشف" } as const;
export const maintenanceStatusLabels = { reported: "مبلغ عنه", triaged: "مفروز", assigned: "مسند", in_progress: "قيد المعالجة", on_hold: "معلق", resolved: "محلول", verified: "متحقق منه", closed: "مغلق", cancelled: "ملغي", archived: "مؤرشف" } as const;
export const priorityLabels = { low: "منخفضة", medium: "متوسطة", high: "عالية", urgent: "عاجلة" } as const;
export const formatDate = (value: string | null) => value ? new Intl.DateTimeFormat("ar-SA", { dateStyle: "medium" }).format(new Date(value)) : "—";
