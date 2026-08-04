"use client";

import {
  useActionState,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { CheckCheck, LoaderCircle, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, Textarea } from "@/components/phase-two/form-controls";
import {
  saveAttendanceAction,
  transitionAttendanceAction,
} from "@/features/phase-three-c/actions";
import {
  attendanceStatusLabels,
  registerStatusLabels,
  type AttendanceStatus,
  type RegisterStatus,
} from "@/features/phase-three-c/types";
import { initialActionState } from "@/features/phase-two/types";

type StaffOption = {
  id: string;
  name: string;
  number: string;
  staffType: string;
  jobTitle: string;
  selfProtected: boolean;
};

type EntryState = {
  staffId: string;
  status: AttendanceStatus | "";
  lateMinutes: string;
  arrivalTime: string;
  leaveTime: string;
  note: string;
};

type Register = {
  id: string;
  status: RegisterStatus;
  version: number;
  notes: string | null;
  created_at: string;
  submitted_at: string | null;
  approved_at: string | null;
  locked_at: string | null;
  staff_attendance_entries: Array<{
    staff_id: string;
    status: AttendanceStatus;
    late_minutes: number | null;
    arrival_time: string | null;
    leave_time: string | null;
    note: string | null;
  }>;
};

function variant(status: RegisterStatus) {
  return {
    draft: "neutral",
    submitted: "warning",
    approved: "success",
    locked: "primary",
  }[status] as "neutral" | "warning" | "success" | "primary";
}

export function AttendanceRegisterEditor({
  attendanceDate,
  staffMembers,
  register,
  permissions,
}: {
  attendanceDate: string;
  staffMembers: StaffOption[];
  register: Register | null;
  permissions: {
    create: boolean;
    update: boolean;
    submit: boolean;
    return: boolean;
    approve: boolean;
    reopen: boolean;
    lock: boolean;
  };
}) {
  const router = useRouter();
  const [saveState, saveAction, saving] = useActionState(
    saveAttendanceAction,
    initialActionState,
  );
  const [transitionState, transitionAction, transitioning] = useActionState(
    transitionAttendanceAction,
    initialActionState,
  );
  const entryByStaff = useMemo(
    () => new Map(
      (register?.staff_attendance_entries ?? []).map((entry) => [
        entry.staff_id,
        entry,
      ]),
    ),
    [register],
  );
  const [entries, setEntries] = useState<EntryState[]>(() =>
    staffMembers.map((employee) => {
      const entry = entryByStaff.get(employee.id);
      return {
        staffId: employee.id,
        status: entry?.status ?? "",
        lateMinutes: entry?.late_minutes ? String(entry.late_minutes) : "",
        arrivalTime: entry?.arrival_time?.slice(0, 5) ?? "",
        leaveTime: entry?.leave_time?.slice(0, 5) ?? "",
        note: entry?.note ?? "",
      };
    }),
  );
  const [notes, setNotes] = useState(register?.notes ?? "");
  const [reason, setReason] = useState("");
  const [dirty, setDirty] = useState(false);
  const editable = (!register && permissions.create)
    || (register?.status === "draft" && permissions.update);
  const completed = entries.filter((entry) => entry.status).length;
  const counts = entries.reduce(
    (result, entry) => {
      if (entry.status) result[entry.status] += 1;
      return result;
    },
    { present: 0, absent: 0, late: 0, early_leave: 0 },
  );

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty && saveState.status !== "success") event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, saveState.status]);

  useEffect(() => {
    if (saveState.status === "success" || transitionState.status === "success") {
      router.refresh();
    }
  }, [router, saveState.status, transitionState.status]);

  function updateEntry(index: number, patch: Partial<EntryState>) {
    setEntries((current) => current.map((entry, itemIndex) => {
      if (itemIndex !== index) return entry;
      const next = { ...entry, ...patch };
      if (patch.status && patch.status !== "late") {
        next.lateMinutes = "";
        next.arrivalTime = "";
      }
      if (patch.status && patch.status !== "early_leave") next.leaveTime = "";
      return next;
    }));
    setDirty(true);
  }

  const payload = JSON.stringify({
    register_id: register?.id ?? null,
    attendance_date: attendanceDate,
    expected_version: register?.version ?? null,
    notes: notes || null,
    entries: entries.map((entry) => ({
      staff_id: entry.staffId,
      status: entry.status,
      late_minutes: entry.lateMinutes ? Number(entry.lateMinutes) : null,
      arrival_time: entry.arrivalTime || null,
      leave_time: entry.leaveTime || null,
      note: entry.note || null,
    })),
  });

  return (
    <div className="grid gap-5">
      <section className="surface-card grid gap-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[var(--primary)]">
              سجل حضور الموظفين اليومي
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              {register
                ? `الإصدار ${register.version.toLocaleString("ar-SA")}`
                : "لم يُنشأ سجل لهذا اليوم بعد."}
            </p>
          </div>
          <Badge variant={variant(register?.status ?? "draft")}>
            {register ? registerStatusLabels[register.status] : "غير منشأ"}
          </Badge>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <Counter label="المكتمل" value={`${completed}/${entries.length}`} />
          <Counter label="حاضر" value={counts.present} />
          <Counter label="غائب" value={counts.absent} />
          <Counter label="متأخر" value={counts.late} />
          <Counter label="انصراف" value={counts.early_leave} />
        </div>
        {editable ? (
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setEntries((current) => current.map((entry, index) =>
                  staffMembers[index]?.selfProtected ? entry : {
                    ...entry,
                    status: "present",
                    lateMinutes: "",
                    arrivalTime: "",
                    leaveTime: "",
                  },
                ));
                setDirty(true);
              }}
            >
              <CheckCheck aria-hidden="true" className="size-4" />
              تعليم الجميع حاضر — إجراء صريح
            </Button>
          </div>
        ) : null}
      </section>

      <form action={saveAction} className="grid gap-4">
        <input type="hidden" name="payload" value={payload} />
        <div className="hidden overflow-x-auto rounded-2xl border bg-white lg:block">
          <table className="w-full min-w-[980px] text-sm">
            <thead className="bg-[var(--surface-soft)] text-[var(--ink-muted)]">
              <tr>
                {["الموظف", "الحالة", "دقائق التأخر", "الوصول", "الانصراف", "ملاحظة قصيرة"].map((label) => (
                  <th key={label} className="px-4 py-3 text-start font-semibold">{label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {staffMembers.map((employee, index) => (
                <EntryFields
                  key={employee.id}
                  employee={employee}
                  entry={entries[index]!}
                  editable={editable && !employee.selfProtected}
                  onChange={(patch) => updateEntry(index, patch)}
                  compact={false}
                />
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid gap-3 lg:hidden">
          {staffMembers.map((employee, index) => (
            <article key={employee.id} className="surface-card p-4">
              <EntryFields
                employee={employee}
                entry={entries[index]!}
                editable={editable && !employee.selfProtected}
                onChange={(patch) => updateEntry(index, patch)}
                compact
              />
            </article>
          ))}
        </div>
        {staffMembers.some((employee) => employee.selfProtected) ? (
          <p className="rounded-xl bg-[var(--warning-soft)] p-3 text-sm font-semibold text-[var(--warning)]">
            قيدك الشخصي محمي ولا يمكنك تعيينه أو تعديله. يجب أن يسجله مستخدم إداري مخول آخر.
          </p>
        ) : null}
        {editable ? (
          <label className="grid gap-2 text-sm font-semibold">
            ملاحظات السجل
            <Textarea
              value={notes}
              maxLength={500}
              onChange={(event) => {
                setNotes(event.target.value);
                setDirty(true);
              }}
              placeholder="ملاحظة تشغيلية عامة فقط"
            />
          </label>
        ) : null}
        <p className="text-xs leading-6 text-[var(--ink-muted)]">
          لا تكتب معلومات طبية أو شخصية حساسة في الملاحظات. استخدم وصفًا
          تشغيليًا مختصرًا فقط.
        </p>
        {saveState.status !== "idle" ? (
          <Feedback state={saveState.status} message={saveState.message} />
        ) : null}
        {editable ? (
          <Button
            type="submit"
            disabled={saving || completed !== entries.length}
            className="sm:w-fit"
          >
            {saving ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />}
            {saving ? "جارٍ الحفظ..." : register ? "حفظ إصدار جديد" : "إنشاء المسودة"}
          </Button>
        ) : null}
      </form>

      {register ? (
        <form action={transitionAction} className="surface-card grid gap-4 p-4 sm:p-5">
          <input type="hidden" name="register_id" value={register.id} />
          <input type="hidden" name="expected_version" value={register.version} />
          {(register.status === "submitted" && permissions.return)
            || (register.status === "approved" && permissions.reopen) ? (
            <label className="grid gap-2 text-sm font-semibold">
              سبب الإعادة أو إعادة الفتح
              <Input
                name="reason"
                value={reason}
                minLength={3}
                maxLength={500}
                onChange={(event) => setReason(event.target.value)}
                placeholder="سبب واضح يُحفظ في سجل التدقيق"
              />
            </label>
          ) : <input type="hidden" name="reason" value="" />}
          <div className="flex flex-wrap gap-2">
            {register.status === "draft" && permissions.submit ? (
              <Button
                name="action"
                value="submit"
                disabled={transitioning || completed !== entries.length}
              >
                إرسال للاعتماد
              </Button>
            ) : null}
            {register.status === "submitted" && permissions.return ? (
              <Button name="action" value="return" variant="outline" disabled={transitioning || reason.trim().length < 3}>
                إعادة للمسودة
              </Button>
            ) : null}
            {register.status === "submitted" && permissions.approve ? (
              <Button name="action" value="approve" disabled={transitioning}>
                اعتماد السجل
              </Button>
            ) : null}
            {register.status === "approved" && permissions.reopen ? (
              <Button name="action" value="reopen" variant="outline" disabled={transitioning || reason.trim().length < 3}>
                إعادة فتح بسبب
              </Button>
            ) : null}
            {register.status === "approved" && permissions.lock ? (
              <Button name="action" value="lock" disabled={transitioning}>
                قفل نهائي
              </Button>
            ) : null}
          </div>
          {transitionState.status !== "idle" ? (
            <Feedback
              state={transitionState.status}
              message={transitionState.message}
            />
          ) : null}
          {register.status === "locked" ? (
            <p className="text-sm font-semibold text-[var(--primary)]">
              السجل مقفل ولا توجد عملية فتح مخفية. أي تصحيح لاحق يحتاج مسارًا
              إداريًا جديدًا في مرحلة معتمدة.
            </p>
          ) : null}
        </form>
      ) : null}
    </div>
  );
}

function Counter({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl bg-[var(--surface-soft)] p-3 text-center">
      <strong className="block text-lg text-[var(--primary)]">{value}</strong>
      <span className="text-xs text-[var(--ink-muted)]">{label}</span>
    </div>
  );
}

function Feedback({
  state,
  message,
}: {
  state: "success" | "error";
  message?: string | undefined;
}) {
  return (
    <div
      role={state === "error" ? "alert" : "status"}
      className={state === "error"
        ? "rounded-xl bg-[var(--danger-soft)] p-3 text-sm font-semibold text-[var(--danger)]"
        : "rounded-xl bg-[var(--success-soft)] p-3 text-sm font-semibold text-[var(--success)]"}
    >
      {message}
    </div>
  );
}

function EntryFields({
  employee,
  entry,
  editable,
  onChange,
  compact,
}: {
  employee: StaffOption;
  entry: EntryState;
  editable: boolean;
  onChange: (patch: Partial<EntryState>) => void;
  compact: boolean;
}) {
  const fields = [
      <Select
        key="status"
        aria-label={`حالة ${employee.name}`}
        value={entry.status}
        disabled={!editable}
        onChange={(event) => onChange({
          status: event.target.value as AttendanceStatus | "",
        })}
      >
        <option value="">اختر الحالة</option>
        {Object.entries(attendanceStatusLabels).map(([value, label]) => (
          <option key={value} value={value}>{label}</option>
        ))}
      </Select>,
      <Input
        key="late-minutes"
        aria-label={`دقائق تأخر ${employee.name}`}
        type="number"
        min={1}
        max={360}
        value={entry.lateMinutes}
        disabled={!editable || entry.status !== "late"}
        onChange={(event) => onChange({ lateMinutes: event.target.value })}
        placeholder="—"
      />,
      <Input
        key="arrival"
        aria-label={`وقت وصول ${employee.name}`}
        type="time"
        value={entry.arrivalTime}
        disabled={!editable || entry.status !== "late"}
        onChange={(event) => onChange({ arrivalTime: event.target.value })}
      />,
      <Input
        key="leave"
        aria-label={`وقت انصراف ${employee.name}`}
        type="time"
        value={entry.leaveTime}
        disabled={!editable || entry.status !== "early_leave"}
        onChange={(event) => onChange({ leaveTime: event.target.value })}
      />,
      <Input
        key="note"
        aria-label={`ملاحظة ${employee.name}`}
        value={entry.note}
        maxLength={240}
        disabled={!editable}
        onChange={(event) => onChange({ note: event.target.value })}
        placeholder="اختياري"
      />,
  ];
  if (compact) {
    return (
      <div className="grid gap-3">
        <div>
          <strong>{employee.name}</strong>
          <small className="mt-1 block text-[var(--ink-muted)]">
            {employee.number} · {employee.staffType} · {employee.jobTitle}
          </small>
          {employee.selfProtected ? (
            <Badge variant="warning">قيدك الشخصي محمي</Badge>
          ) : null}
        </div>
        <label className="grid gap-1 text-xs font-semibold">الحالة{fields[0]}</label>
        <div className="grid grid-cols-2 gap-2">
          <label className="grid gap-1 text-xs font-semibold">دقائق التأخر{fields[1]}</label>
          <label className="grid gap-1 text-xs font-semibold">وقت الوصول{fields[2]}</label>
          <label className="grid gap-1 text-xs font-semibold">وقت الانصراف{fields[3]}</label>
          <label className="grid gap-1 text-xs font-semibold">ملاحظة{fields[4]}</label>
        </div>
      </div>
    );
  }
  return (
    <tr>
      <td className="px-4 py-3">
        <strong>{employee.name}</strong>
        <small className="mt-1 block text-[var(--ink-muted)]">
          {employee.number} · {employee.staffType} · {employee.jobTitle}
        </small>
      </td>
      {fields.map((field, index) => (
        <td key={index} className="px-3 py-3">{field}</td>
      ))}
    </tr>
  );
}
