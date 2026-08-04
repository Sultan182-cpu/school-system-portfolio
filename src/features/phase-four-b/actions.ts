"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAppContext } from "@/lib/auth/context";
import { hasPermission } from "@/lib/permissions/permissions";
import { safeActionMessage } from "@/features/phase-two/errors";
import type { ActionState } from "@/features/phase-two/types";
import type { PermissionKey } from "@/types/auth";
import {
  categorySchema,
  findingSchema,
  inspectionSchema,
  locationSchema,
  transitionSchema,
  updateTemplateSchema,
} from "./schemas";

const fail = (message = "راجع البيانات ثم أعد المحاولة."): ActionState => ({
  status: "error",
  message,
});
async function allowed(permission: PermissionKey) {
  const context = await getAppContext();
  return context.preview || !hasPermission(context, permission)
    ? null
    : createClient();
}
const cleanNull = (v: FormDataEntryValue | null) =>
  typeof v === "string" && v ? v : null;
const toIsoDate = (value: FormDataEntryValue | null) => {
  const raw = cleanNull(value);
  if (!raw) return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
};
function refresh(id?: string) {
  revalidatePath("/safety", "layout");
  revalidatePath("/dashboard");
  if (id) {
    revalidatePath(`/safety/inspections/${id}`);
    revalidatePath(`/safety/findings/${id}`);
  }
}

export async function saveLocationAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const parsed = locationSchema.safeParse({
    id: cleanNull(form.get("id")) ?? undefined,
    name: form.get("name"),
    code: form.get("code") ?? "",
    location_type: form.get("location_type"),
    parent_location_id: cleanNull(form.get("parent_location_id")),
    classroom_id: cleanNull(form.get("classroom_id")),
    description: form.get("description") ?? "",
    status: form.get("status") ?? "active",
  });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message);
  const client = await allowed("safety_locations.manage");
  if (!client) return fail("العملية غير مصرح بها.");
  const { id, ...payload } = parsed.data;
  const r = await client.rpc("save_school_location", {
    target_id: id ?? null,
    payload,
  });
  if (r.error) return fail(safeActionMessage(r.error));
  refresh();
  return { status: "success", message: "حُفظ الموقع بنجاح." };
}
export async function saveCategoryAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const parsed = categorySchema.safeParse({
    name: form.get("name"),
    code: form.get("code"),
    description: form.get("description") ?? "",
    status: form.get("status") ?? "active",
  });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message);
  const client = await allowed("safety_locations.manage");
  if (!client) return fail("العملية غير مصرح بها.");
  const r = await client.rpc("save_safety_category", {
    target_id: null,
    payload: parsed.data,
  });
  if (r.error) return fail(safeActionMessage(r.error));
  refresh();
  return { status: "success", message: "حُفظ التصنيف بنجاح." };
}

export async function createTemplateAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const client = await allowed("safety_templates.create");
  if (!client) return fail("العملية غير مصرح بها.");
  const payload = {
    name: String(form.get("name") ?? ""),
    code: String(form.get("code") ?? ""),
    description: String(form.get("description") ?? ""),
    scope: String(form.get("scope") ?? "general"),
    location_type: cleanNull(form.get("location_type")),
    location_id: cleanNull(form.get("location_id")),
  };
  const firstItem = {
    category_id: String(form.get("category_id") ?? ""),
    title: String(form.get("item_title") ?? ""),
    description: String(form.get("item_description") ?? ""),
    response_type: "status",
    required: true,
    sequence: 1,
    default_severity: String(form.get("default_severity") ?? "medium"),
    guidance: String(form.get("guidance") ?? ""),
  };
  if (
    payload.name.length < 3 ||
    !/^[A-Z0-9][A-Z0-9-]{1,23}$/.test(payload.code) ||
    firstItem.title.length < 3
  )
    return fail();
  const r = await client.rpc("create_safety_template", {
    payload,
    items: [firstItem],
  });
  if (r.error) return fail(safeActionMessage(r.error));
  refresh();
  redirect(`/safety/templates/${String(r.data)}`);
}
export async function templateAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const id = String(form.get("id") ?? ""),
    version = Number(form.get("version")),
    action = String(form.get("action"));
  const permission =
    action === "archive"
      ? "safety_templates.archive"
      : "safety_templates.update";
  const client = await allowed(permission);
  if (!client) return fail("العملية غير مصرح بها.");
  const rpc =
    action === "activate"
      ? "activate_safety_template"
      : action === "version"
        ? "create_safety_template_version"
        : "archive_safety_template";
  const params =
    action === "version"
      ? { source_template_id: id, expected_version: version }
      : { target_id: id, expected_version: version };
  const r = await client.rpc(rpc, params);
  if (r.error) return fail(safeActionMessage(r.error));
  refresh();
  if (action === "version") redirect(`/safety/templates/${String(r.data)}`);
  return { status: "success", message: "تم تنفيذ إجراء القالب." };
}

export async function createInspectionAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const scheduledFor = toIsoDate(form.get("scheduled_for"));
  if (scheduledFor === undefined) return fail("الموعد غير صالح.");
  const raw = {
    title: form.get("title"),
    template_id: form.get("template_id"),
    location_id: form.get("location_id"),
    inspection_type: form.get("inspection_type"),
    assigned_to: form.get("assigned_to"),
    priority: form.get("priority"),
    scheduled_for: scheduledFor,
    notes: String(form.get("notes") ?? ""),
  };
  const parsed = inspectionSchema.safeParse(raw);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message);
  const client = await allowed("safety_inspections.create");
  if (!client) return fail("العملية غير مصرح بها.");
  const r = await client.rpc("create_safety_inspection", {
    payload: parsed.data,
  });
  if (r.error) return fail(safeActionMessage(r.error));
  refresh();
  redirect(`/safety/inspections/${String(r.data)}`);
}
export async function startInspectionAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const client = await allowed("safety_inspections.execute");
  if (!client) return fail("العملية غير مصرح بها.");
  const id = String(form.get("id")),
    r = await client.rpc("start_safety_inspection", {
      target_id: id,
      expected_version: Number(form.get("version")),
    });
  if (r.error) return fail(safeActionMessage(r.error));
  refresh(id);
  return {
    status: "success",
    message: "بدأت الجولة وأصبحت النتائج قابلة للحفظ.",
  };
}
export async function saveInspectionResultsAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const client = await allowed("safety_inspections.execute");
  if (!client) return fail("العملية غير مصرح بها.");
  const id = String(form.get("id"));
  let results: unknown;
  try {
    results = JSON.parse(String(form.get("results") ?? "[]"));
  } catch {
    return fail();
  }
  const r = await client.rpc("save_safety_inspection_results", {
    target_id: id,
    expected_version: Number(form.get("version")),
    results,
  });
  if (r.error) return fail(safeActionMessage(r.error));
  refresh(id);
  return { status: "success", message: "حُفظت نتائج الجولة دفعة واحدة." };
}
export async function submitInspectionAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const client = await allowed("safety_inspections.submit");
  if (!client) return fail("العملية غير مصرح بها.");
  const id = String(form.get("id"));
  const r = await client.rpc("submit_safety_inspection", {
    target_id: id,
    expected_version: Number(form.get("version")),
  });
  if (r.error) return fail(safeActionMessage(r.error));
  refresh(id);
  return { status: "success", message: "أُرسلت الجولة للمراجعة." };
}
export async function inspectionTransitionAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const parsed = transitionSchema.safeParse({
    id: form.get("id"),
    version: form.get("version"),
    action: form.get("action"),
    summary: String(form.get("summary") ?? ""),
  });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message);
  const map: Record<string, PermissionKey> = {
    return: "safety_inspections.review",
    review: "safety_inspections.review",
    complete: "safety_inspections.complete",
    cancel: "safety_inspections.complete",
    reopen: "safety_inspections.reopen",
    archive: "safety_inspections.archive",
  };
  const permission = map[parsed.data.action];
  if (!permission) return fail();
  const client = await allowed(permission);
  if (!client) return fail("العملية غير مصرح بها.");
  const r = await client.rpc("transition_safety_inspection", {
    target_id: parsed.data.id,
    expected_version: parsed.data.version,
    action: parsed.data.action,
    reason: parsed.data.summary || null,
  });
  if (r.error) return fail(safeActionMessage(r.error));
  refresh(parsed.data.id);
  return { status: "success", message: "تم تحديث حالة الجولة." };
}

export async function createFindingAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const parsed = findingSchema.safeParse({
    inspection_id: cleanNull(form.get("inspection_id")),
    inspection_item_id: cleanNull(form.get("inspection_item_id")),
    location_id: form.get("location_id"),
    category_id: form.get("category_id"),
    title: form.get("title"),
    description: form.get("description"),
    severity: form.get("severity"),
    likelihood: form.get("likelihood"),
    visibility: form.get("visibility") ?? "standard",
  });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message);
  const client = await allowed("safety_findings.create");
  if (!client) return fail("العملية غير مصرح بها.");
  const r = await client.rpc("create_safety_finding", { payload: parsed.data });
  if (r.error) return fail(safeActionMessage(r.error));
  refresh();
  redirect(`/safety/findings/${String(r.data)}`);
}
export async function assignFindingAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const client = await allowed("safety_findings.assign");
  if (!client) return fail("العملية غير مصرح بها.");
  const id = String(form.get("id"));
  const due = toIsoDate(form.get("due_at"));
  if (due === undefined) return fail("الموعد المستهدف غير صالح.");
  const r = await client.rpc("assign_safety_finding", {
    target_id: id,
    expected_version: Number(form.get("version")),
    member_id: String(form.get("member_id")),
    target_due_at: due,
  });
  if (r.error) return fail(safeActionMessage(r.error));
  refresh(id);
  return { status: "success", message: "تم إسناد الخطر." };
}
export async function findingTransitionAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const parsed = transitionSchema.safeParse({
    id: form.get("id"),
    version: form.get("version"),
    action: form.get("action"),
    summary: String(form.get("summary") ?? ""),
  });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message);
  const map: Record<string, PermissionKey> = {
    start: "safety_findings.update",
    resolve: "safety_findings.resolve",
    reject: "safety_findings.verify",
    verification_failed: "safety_findings.verify",
    verify: "safety_findings.verify",
    close: "safety_findings.close",
    cancel: "safety_findings.close",
    reopen: "safety_findings.reopen",
    archive: "safety_findings.archive",
  };
  const permission = map[parsed.data.action];
  if (!permission) return fail();
  const client = await allowed(permission);
  if (!client) return fail("العملية غير مصرح بها.");
  const r = await client.rpc("transition_safety_finding", {
    target_id: parsed.data.id,
    expected_version: parsed.data.version,
    action: parsed.data.action,
    summary: parsed.data.summary || null,
  });
  if (r.error) return fail(safeActionMessage(r.error));
  refresh(parsed.data.id);
  return { status: "success", message: "تم تحديث حالة الخطر." };
}

export async function archiveLocationAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const client = await allowed("safety_locations.manage");
  if (!client) return fail("العملية غير مصرح بها.");
  const result = await client.rpc("archive_school_location", {
    target_id: String(form.get("id") ?? ""),
  });
  if (result.error) return fail(safeActionMessage(result.error));
  refresh();
  return { status: "success", message: "أُرشف الموقع دون حذف سجله." };
}

export async function archiveCategoryAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const client = await allowed("safety_locations.manage");
  if (!client) return fail("العملية غير مصرح بها.");
  const result = await client.rpc("archive_safety_category", {
    target_id: String(form.get("id") ?? ""),
  });
  if (result.error) return fail(safeActionMessage(result.error));
  refresh();
  return { status: "success", message: "أُرشف التصنيف دون حذف سجله." };
}

export async function updateTemplateAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  let raw: unknown;
  try {
    raw = JSON.parse(String(form.get("payload") ?? "{}"));
  } catch {
    return fail("تعذر قراءة عناصر القالب.");
  }
  const parsed = updateTemplateSchema.safeParse(raw);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message);
  const client = await allowed("safety_templates.update");
  if (!client) return fail("العملية غير مصرح بها.");
  const { id, version, items, ...payload } = parsed.data;
  const result = await client.rpc("update_safety_template", {
    target_id: id,
    expected_version: version,
    payload,
    items,
  });
  if (result.error) return fail(safeActionMessage(result.error));
  refresh(id);
  return { status: "success", message: "حُفظت المسودة وترتيب عناصرها." };
}

export async function assignInspectionAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const client = await allowed("safety_inspections.assign");
  if (!client) return fail("العملية غير مصرح بها.");
  const id = String(form.get("id") ?? "");
  const result = await client.rpc("assign_safety_inspection", {
    target_id: id,
    expected_version: Number(form.get("version")),
    member_id: String(form.get("member_id") ?? ""),
  });
  if (result.error) return fail(safeActionMessage(result.error));
  refresh(id);
  return { status: "success", message: "تم تحديث مسؤول الجولة." };
}

export async function approveNoActionAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const client = await allowed("safety_inspections.review");
  if (!client) return fail("العملية غير مصرح بها.");
  const inspectionId = String(form.get("inspection_id") ?? "");
  const result = await client.rpc("record_safety_no_action_decision", {
    target_inspection_id: inspectionId,
    target_item_id: String(form.get("item_id") ?? ""),
    expected_version: Number(form.get("version")),
    decision_reason: String(form.get("reason") ?? ""),
  });
  if (result.error) return fail(safeActionMessage(result.error));
  refresh(inspectionId);
  return { status: "success", message: "تم اعتماد قرار عدم الحاجة لإجراء." };
}

export async function updateFindingAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const client = await allowed("safety_findings.update");
  if (!client) return fail("العملية غير مصرح بها.");
  const id = String(form.get("id") ?? "");
  const dueAt = toIsoDate(form.get("due_at"));
  if (!dueAt) return fail("حدد الموعد المستهدف.");
  const result = await client.rpc("update_safety_finding", {
    target_id: id,
    expected_version: Number(form.get("version")),
    payload: { due_at: dueAt },
  });
  if (result.error) return fail(safeActionMessage(result.error));
  refresh(id);
  return { status: "success", message: "حُدث الموعد المستهدف." };
}
