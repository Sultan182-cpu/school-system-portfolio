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
  assignmentSchema,
  categorySchema,
  commentSchema,
  createFollowUpSchema,
  transitionFollowUpSchema,
  updateFollowUpSchema,
} from "./schemas";

function parsePayload(formData: FormData) {
  const raw = formData.get("payload");
  if (typeof raw !== "string") return null;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

function failure(message = "راجع البيانات ثم أعد المحاولة."): ActionState {
  return { status: "error", message };
}

async function clientFor(permission: PermissionKey) {
  const context = await getAppContext();
  if (context.preview || !hasPermission(context, permission)) return null;
  return createClient();
}

function revalidateFollowUps(followUpId?: string) {
  revalidatePath("/follow-ups");
  if (followUpId) revalidatePath(`/follow-ups/${followUpId}`);
  revalidatePath("/students", "layout");
  revalidatePath("/staff", "layout");
  revalidatePath("/dashboard");
}

export async function createFollowUpAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = createFollowUpSchema.safeParse(parsePayload(formData));
  if (!parsed.success) return failure(parsed.error.issues[0]?.message);
  const supabase = await clientFor("follow_ups.create");
  if (!supabase) return failure("العملية غير مصرح بها.");
  const result = await supabase.rpc("create_follow_up", { payload: parsed.data });
  if (result.error) return failure(safeActionMessage(result.error));
  revalidateFollowUps(String(result.data));
  redirect(`/follow-ups/${String(result.data)}`);
}

export async function updateFollowUpAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = updateFollowUpSchema.safeParse(parsePayload(formData) ?? {
    follow_up_id: formData.get("follow_up_id"),
    expected_version: formData.get("expected_version"),
    category_id: formData.get("category_id") || undefined,
    title: formData.get("title") || undefined,
    summary: formData.get("summary") || undefined,
    priority: formData.get("priority") || undefined,
    visibility: formData.get("visibility") || undefined,
    due_at: formData.has("due_at") ? formData.get("due_at") : undefined,
    next_action_at: formData.has("next_action_at") ? formData.get("next_action_at") : undefined,
  });
  if (!parsed.success) return failure(parsed.error.issues[0]?.message);
  const { follow_up_id, expected_version, ...payload } = parsed.data;
  const supabase = await clientFor("follow_ups.update");
  if (!supabase) return failure("العملية غير مصرح بها.");
  const result = await supabase.rpc("update_follow_up", {
    target_follow_up_id: follow_up_id,
    expected_version,
    payload,
  });
  if (result.error) return failure(safeActionMessage(result.error));
  revalidateFollowUps(follow_up_id);
  return { status: "success", message: "حُفظت بيانات المتابعة بإصدار جديد." };
}

export async function transitionFollowUpAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = transitionFollowUpSchema.safeParse(parsePayload(formData) ?? {
    follow_up_id: formData.get("follow_up_id"),
    expected_version: formData.get("expected_version"),
    action: formData.get("action"),
    reason: formData.get("reason") || "",
    outcome_summary: formData.get("outcome_summary") || "",
  });
  if (!parsed.success) return failure(parsed.error.issues[0]?.message);
  const permission = {
    start: "follow_ups.change-status",
    wait: "follow_ups.change-status",
    complete: "follow_ups.complete",
    cancel: "follow_ups.change-status",
    reopen: "follow_ups.reopen",
  }[parsed.data.action] as PermissionKey;
  const supabase = await clientFor(permission);
  if (!supabase) return failure("العملية غير مصرح بها.");
  const rpc = {
    start: "start_follow_up",
    wait: "wait_follow_up",
    complete: "complete_follow_up",
    cancel: "cancel_follow_up",
    reopen: "reopen_follow_up",
  }[parsed.data.action];
  const parameters: Record<string, unknown> = {
    target_follow_up_id: parsed.data.follow_up_id,
    expected_version: parsed.data.expected_version,
  };
  if (["start", "wait", "cancel", "reopen"].includes(parsed.data.action)) {
    parameters.transition_reason = parsed.data.reason || null;
  }
  if (parsed.data.action === "complete") {
    parameters.outcome_summary = parsed.data.outcome_summary;
  }
  const result = await supabase.rpc(rpc, parameters);
  if (result.error) return failure(safeActionMessage(result.error));
  revalidateFollowUps(parsed.data.follow_up_id);
  return { status: "success", message: "تم تحديث حالة المتابعة." };
}

export async function assignFollowUpAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = assignmentSchema.safeParse(parsePayload(formData) ?? {
    follow_up_id: formData.get("follow_up_id"),
    expected_version: formData.get("expected_version"),
    member_id: formData.get("member_id"),
    assignment_role: formData.get("assignment_role"),
    action: formData.get("action"),
  });
  if (!parsed.success) return failure(parsed.error.issues[0]?.message);
  const supabase = await clientFor("follow_ups.assign");
  if (!supabase) return failure("العملية غير مصرح بها.");
  const result = parsed.data.action === "owner"
    ? await supabase.rpc("change_follow_up_owner", {
      target_follow_up_id: parsed.data.follow_up_id,
      expected_version: parsed.data.expected_version,
      target_member_id: parsed.data.member_id,
    })
    : await supabase.rpc("update_follow_up_assignee", {
      target_follow_up_id: parsed.data.follow_up_id,
      expected_version: parsed.data.expected_version,
      target_member_id: parsed.data.member_id,
      target_role: parsed.data.assignment_role,
      target_action: parsed.data.action,
    });
  if (result.error) return failure(safeActionMessage(result.error));
  revalidateFollowUps(parsed.data.follow_up_id);
  return { status: "success", message: "حُدث فريق المتابعة." };
}

export async function addFollowUpCommentAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = commentSchema.safeParse(parsePayload(formData) ?? {
    follow_up_id: formData.get("follow_up_id"),
    comment_type: formData.get("comment_type"),
    body: formData.get("body"),
  });
  if (!parsed.success) return failure(parsed.error.issues[0]?.message);
  const supabase = await clientFor("follow_up_comments.create");
  if (!supabase) return failure("العملية غير مصرح بها.");
  const result = await supabase.rpc("add_follow_up_comment", {
    target_follow_up_id: parsed.data.follow_up_id,
    target_comment_type: parsed.data.comment_type,
    comment_body: parsed.data.body,
  });
  if (result.error) return failure(safeActionMessage(result.error));
  revalidateFollowUps(parsed.data.follow_up_id);
  return { status: "success", message: "أضيف التعليق إلى السجل الزمني." };
}

export async function archiveFollowUpAction(formData: FormData) {
  const followUpId = formData.get("follow_up_id");
  const expectedVersion = Number(formData.get("expected_version"));
  if (typeof followUpId !== "string" || !Number.isInteger(expectedVersion)) return;
  const supabase = await clientFor("follow_ups.archive");
  if (!supabase) return;
  const result = await supabase.rpc("archive_follow_up", {
    target_follow_up_id: followUpId,
    expected_version: expectedVersion,
  });
  if (!result.error) revalidateFollowUps(followUpId);
}

export async function saveFollowUpCategoryAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = categorySchema.safeParse({
    category_id: formData.get("category_id") || "",
    name: formData.get("name"),
    code: formData.get("code"),
    target_scope: formData.get("target_scope"),
    description: formData.get("description") || "",
    status: formData.get("status"),
  });
  if (!parsed.success) return failure(parsed.error.issues[0]?.message);
  const supabase = await clientFor("follow_up_categories.manage");
  if (!supabase) return failure("العملية غير مصرح بها.");
  const { category_id, ...payload } = parsed.data;
  const result = await supabase.rpc("save_follow_up_category", {
    target_category_id: category_id || null,
    payload,
  });
  if (result.error) return failure(safeActionMessage(result.error));
  revalidatePath("/follow-ups");
  revalidatePath("/follow-ups/new");
  return { status: "success", message: "حُفظ تصنيف المتابعة." };
}
