export function schoolDate(timezone: string, date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function isExpectedStaffRecord(
  employee: { status: string; archived_at?: string | null; hire_date?: string | null },
  attendanceDate: string,
) {
  return employee.status === "active"
    && !employee.archived_at
    && (!employee.hire_date || employee.hire_date <= attendanceDate);
}

export function isSelfProtected(
  profileId: string | null,
  userId: string,
  canApprove: boolean,
) {
  return profileId === userId && !canApprove;
}
