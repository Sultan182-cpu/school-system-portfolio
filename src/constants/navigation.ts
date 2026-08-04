import {
  BarChart3,
  BookOpen,
  Boxes,
  Building2,
  CalendarCheck2,
  ClipboardList,
  GraduationCap,
  HardHat,
  Settings,
  ShieldCheck,
  Users,
  UserRoundCog,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { PermissionKey } from "@/types/auth";

export type NavigationItem = {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
  permission?: PermissionKey;
};

export const navigationItems: NavigationItem[] = [
  {
    href: "/dashboard",
    label: "لوحة التحكم",
    description: "نظرة عامة على حالة المدرسة",
    icon: BarChart3,
    permission: "dashboard.view",
  },
  {
    href: "/students",
    label: "الطلاب",
    description: "إدارة بيانات الطلاب ومتابعتهم",
    icon: GraduationCap,
    permission: "students.view",
  },
  {
    href: "/guardians",
    label: "أولياء الأمور",
    description: "إدارة بيانات الاتصال وعلاقات الطلاب",
    icon: Users,
    permission: "guardians.view",
  },
  {
    href: "/staff",
    label: "المعلمون والموظفون",
    description: "إدارة الكادر التعليمي والإداري",
    icon: Users,
    permission: "staff.view",
  },
  {
    href: "/academic",
    label: "الهيكل الأكاديمي",
    description: "المراحل والصفوف والفصول",
    icon: BookOpen,
    permission: "academic_structure.view",
  },
  {
    href: "/academic/subjects",
    label: "المواد الدراسية",
    description: "إدارة كتالوج المواد",
    icon: BookOpen,
    permission: "subjects.view",
  },
  {
    href: "/academic/teacher-assignments",
    label: "تكليفاتي الأكاديمية",
    description: "التكليفات والفصول والمواد",
    icon: UserRoundCog,
  },
  {
    href: "/attendance/students",
    label: "حضور الطلاب",
    description: "تسجيل حضور الطلاب واعتماده",
    icon: CalendarCheck2,
  },
  {
    href: "/attendance/excuses",
    label: "أعذار الطلاب",
    description: "مراجعة أعذار الحضور",
    icon: ClipboardList,
    permission: "student_excuses.view",
  },
  {
    href: "/attendance/staff",
    label: "حضور الموظفين",
    description: "حضور المعلمين والموظفين واعتماده",
    icon: CalendarCheck2,
    permission: "staff_attendance.view",
  },
  {
    href: "/attendance/staff/excuses",
    label: "أعذار الموظفين",
    description: "مراجعة أعذار حضور الموظفين",
    icon: ClipboardList,
    permission: "staff_excuses.view",
  },
  {
    href: "/follow-ups",
    label: "المتابعات",
    description: "متابعات الطلاب والموظفين",
    icon: ClipboardList,
    permission: "follow_ups.view",
  },
  {
    href: "/safety",
    label: "الأمن والسلامة",
    description: "الجولات ومؤشرات السلامة",
    icon: ShieldCheck,
    permission: "safety_inspections.view",
  },
  {
    href: "/assets",
    label: "العهد والأدوات",
    description: "الأصول والعهد المدرسية",
    icon: Boxes,
    permission: "assets.view",
  },
  {
    href: "/maintenance",
    label: "الصيانة",
    description: "البلاغات وطلبات الصيانة",
    icon: Wrench,
    permission: "maintenance_requests.view",
  },
  {
    href: "/reports",
    label: "التقارير",
    description: "التقارير التحليلية والإدارية",
    icon: BarChart3,
    permission: "reports.view",
  },
  {
    href: "/users",
    label: "المستخدمون والصلاحيات",
    description: "العضويات والأدوار والصلاحيات",
    icon: UserRoundCog,
    permission: "users.view",
  },
  {
    href: "/settings",
    label: "الإعدادات",
    description: "إعدادات المدرسة والنظام",
    icon: Settings,
    permission: "settings.view",
  },
];

export const navigationByPath = Object.fromEntries(
  navigationItems.map((item) => [item.href, item]),
);

export const systemIcon = Building2;
export const safetyIcon = HardHat;
