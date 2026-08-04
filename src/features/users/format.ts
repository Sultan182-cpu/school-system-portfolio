export const memberStatusLabels: Record<string, string> = {
  invited: "مدعو",
  active: "فعّال",
  disabled: "معطّل",
  left: "غادر",
  archived: "مؤرشف",
};

export const invitationStatusLabels: Record<string, string> = {
  pending: "معلّقة",
  accepted: "مقبولة",
  expired: "منتهية",
  cancelled: "ملغاة",
  failed: "تعذر إرسالها",
};

export const accessEventLabels: Record<string, string> = {
  login_success: "دخول ناجح",
  logout: "تسجيل خروج",
  password_reset_requested: "طلب استعادة كلمة المرور",
  password_updated: "تحديث كلمة المرور",
  invitation_created: "إنشاء دعوة",
  invitation_resent: "إعادة إرسال دعوة",
  invitation_cancelled: "إلغاء دعوة",
  invitation_accepted: "قبول دعوة",
  membership_disabled: "تعطيل عضوية",
  membership_reactivated: "إعادة تفعيل عضوية",
  role_assigned: "إسناد دور",
  role_removed: "إزالة دور",
  staff_link_changed: "تغيير ربط موظف",
};

export function formatDateTime(value: unknown) {
  if (typeof value !== "string") return "—";
  return new Intl.DateTimeFormat("ar-SA", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Riyadh",
  }).format(new Date(value));
}
