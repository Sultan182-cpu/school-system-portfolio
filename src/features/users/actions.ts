"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAppContext } from "@/lib/auth/context";
import { getAppOrigin } from "@/lib/env";
import { hasPermission } from "@/lib/permissions/permissions";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { createStatelessAuthClient } from "@/lib/supabase/stateless-auth";
import { safeActionMessage } from "@/features/phase-two/errors";
import type { ActionState } from "@/features/phase-two/types";
import type { PermissionKey } from "@/types/auth";
import {
  forgotPasswordSchema,
  formObject,
  invitationSchema,
  memberStatusSchema,
  profileUpdateSchema,
  resetPasswordSchema,
  roleChangeSchema,
  staffLinkSchema,
} from "./schemas";

async function authorized(permission: PermissionKey) {
  const context = await getAppContext();
  if (context.preview || !hasPermission(context, permission)) return null;
  return { context, supabase: await createClient() };
}

function invalid(error: { flatten(): { fieldErrors: Record<string, string[] | undefined> } }): ActionState {
  return {
    status: "error",
    message: "راجع الحقول الموضحة ثم أعد المحاولة.",
    fieldErrors: error.flatten().fieldErrors,
  };
}

async function deliverInvitation(invitationId: string, isResend: boolean) {
  const authz = await authorized(isResend ? "invitations.resend" : "invitations.create");
  if (!authz) return { ok: false, message: "العملية غير مصرح بها." };
  const delivery = await authz.supabase.rpc("get_invitation_delivery", {
    invitation_id: invitationId,
    is_resend: isResend,
  });
  const row = Array.isArray(delivery.data) ? delivery.data[0] : null;
  if (delivery.error || !row) {
    return { ok: false, message: safeActionMessage(delivery.error) };
  }
  const nextPath = `/auth/invite?invitation=${encodeURIComponent(invitationId)}`;
  const redirectTo = `${getAppOrigin()}${nextPath}`;
  let deliveryError: { message?: string } | null = null;
  try {
    const admin = createAdminClient();
    const result = await admin.auth.admin.inviteUserByEmail(row.email, {
      redirectTo,
      data: { invitation_id: invitationId, full_name: row.full_name },
    });
    deliveryError = result.error;
    if (result.error?.message.toLowerCase().includes("already")) {
      const stateless = createStatelessAuthClient();
      const existing = await stateless.auth.signInWithOtp({
        email: row.email,
        options: {
          shouldCreateUser: false,
          emailRedirectTo: redirectTo,
          data: { invitation_id: invitationId, full_name: row.full_name },
        },
      });
      deliveryError = existing.error;
    }
  } catch (error) {
    deliveryError = error instanceof Error ? error : { message: "delivery_failed" };
  }
  if (deliveryError) {
    await authz.supabase.rpc("mark_invitation_delivery_failed", {
      invitation_id: invitationId,
      failure_code: "delivery_failed",
    });
    return {
      ok: false,
      message: "حُفظت الدعوة لكن تعذر إرسال البريد. يمكن إعادة المحاولة لاحقًا.",
    };
  }
  return { ok: true, message: "تم حفظ الدعوة وإرسالها دون كشف حالة الحساب." };
}

export async function createInvitationAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = invitationSchema.safeParse(formObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const authz = await authorized("invitations.create");
  if (!authz || !hasPermission(authz.context, "users.invite")) {
    return { status: "error", message: "العملية غير مصرح بها." };
  }
  const result = await authz.supabase.rpc("create_school_invitation", {
    payload: parsed.data,
  });
  if (result.error || typeof result.data !== "string") {
    return { status: "error", message: safeActionMessage(result.error) };
  }
  const delivered = await deliverInvitation(result.data, false);
  revalidatePath("/users");
  revalidatePath("/users/invitations");
  return {
    status: delivered.ok ? "success" : "error",
    message: delivered.message,
    ...(delivered.ok ? { redirectTo: "/users/invitations" } : {}),
  };
}

export async function resendInvitationAction(formData: FormData) {
  const invitationId = formData.get("invitation_id");
  if (typeof invitationId !== "string") return;
  await deliverInvitation(invitationId, true);
  revalidatePath("/users/invitations");
}

export async function cancelInvitationAction(formData: FormData) {
  const invitationId = formData.get("invitation_id");
  if (typeof invitationId !== "string") return;
  const authz = await authorized("invitations.cancel");
  if (!authz) return;
  await authz.supabase.rpc("cancel_school_invitation", { invitation_id: invitationId });
  revalidatePath("/users/invitations");
}

export async function updateMemberStatusAction(formData: FormData) {
  const parsed = memberStatusSchema.safeParse(formObject(formData));
  if (!parsed.success) return;
  const permission = parsed.data.target_status === "active" ? "users.reactivate" : "users.disable";
  const authz = await authorized(permission);
  if (!authz) return;
  await authz.supabase.rpc("set_school_member_status", parsed.data);
  revalidatePath("/users");
  revalidatePath(`/users/${parsed.data.member_id}`);
}

export async function updateMemberProfileAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = profileUpdateSchema.safeParse(formObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const authz = await authorized("users.update");
  if (!authz) return { status: "error", message: "العملية غير مصرح بها." };
  const result = await authz.supabase.rpc("update_school_member_profile", parsed.data);
  if (result.error) return { status: "error", message: safeActionMessage(result.error) };
  revalidatePath("/users");
  revalidatePath(`/users/${parsed.data.member_id}`);
  return { status: "success", message: "تم تحديث الاسم المعروض." };
}

export async function assignRoleAction(formData: FormData) {
  const parsed = roleChangeSchema.safeParse(formObject(formData));
  if (!parsed.success) return;
  const authz = await authorized("roles.assign");
  if (!authz) return;
  await authz.supabase.rpc("assign_school_member_role", parsed.data);
  revalidatePath(`/users/${parsed.data.member_id}`);
  revalidatePath("/users/roles");
}

export async function removeRoleAction(formData: FormData) {
  const parsed = roleChangeSchema.safeParse(formObject(formData));
  if (!parsed.success) return;
  const authz = await authorized("roles.remove");
  if (!authz) return;
  await authz.supabase.rpc("remove_school_member_role", parsed.data);
  revalidatePath(`/users/${parsed.data.member_id}`);
  revalidatePath("/users/roles");
}

export async function setStaffLinkAction(formData: FormData) {
  const parsed = staffLinkSchema.safeParse(formObject(formData));
  if (!parsed.success) return;
  const authz = await authorized("user_staff_links.manage");
  if (!authz) return;
  await authz.supabase.rpc("set_member_staff_link", {
    member_id: parsed.data.member_id,
    staff_id: parsed.data.staff_id || null,
  });
  revalidatePath(`/users/${parsed.data.member_id}`);
}

export async function acceptInvitationAction(formData: FormData) {
  const invitationId = formData.get("invitation_id");
  if (typeof invitationId !== "string") redirect("/auth/invite?error=invalid");
  const supabase = await createClient();
  const user = await supabase.auth.getUser();
  if (user.error || !user.data.user) {
    redirect(`/login?next=${encodeURIComponent(`/auth/invite?invitation=${invitationId}`)}`);
  }
  const result = await supabase.rpc("accept_school_invitation", { invitation_id: invitationId });
  if (result.error || !result.data) redirect(`/auth/invite?invitation=${invitationId}&error=rejected`);
  redirect("/dashboard");
}

export async function forgotPasswordAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = forgotPasswordSchema.safeParse(formObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  try {
    const auth = createStatelessAuthClient();
    await auth.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: `${getAppOrigin()}/reset-password`,
    });
  } catch {
    // Intentionally return the same response for existing and unknown accounts.
  }
  return {
    status: "success",
    message: "إذا كان البريد مرتبطًا بحساب، فستصل تعليمات الاستعادة قريبًا.",
  };
}

export async function resetPasswordAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = resetPasswordSchema.safeParse(formObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  const user = await supabase.auth.getUser();
  if (user.error || !user.data.user) {
    return { status: "error", message: "رابط الاستعادة غير صالح أو انتهت صلاحيته." };
  }
  const result = await supabase.auth.updateUser({ password: parsed.data.password });
  if (result.error) return { status: "error", message: "تعذر تحديث كلمة المرور." };
  await supabase.rpc("record_my_access_event", { event_type: "password_updated" });
  return { status: "success", message: "تم تحديث كلمة المرور. يمكنك المتابعة إلى النظام." };
}
