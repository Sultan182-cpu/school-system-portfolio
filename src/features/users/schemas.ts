import { z } from "zod";

export const memberStatuses = [
  "invited",
  "active",
  "disabled",
  "left",
  "archived",
] as const;

export const userListQuerySchema = z.object({
  q: z.string().trim().max(100).catch(""),
  status: z.enum(["", ...memberStatuses]).catch(""),
  role: z.union([z.literal(""), z.uuid()]).catch(""),
  page: z.coerce.number().int().min(1).catch(1),
});

export const invitationSchema = z.object({
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  full_name: z.string().trim().min(2).max(120),
  role_id: z.uuid(),
  staff_id: z.union([z.literal(""), z.uuid()]).default(""),
  validity_days: z.coerce.number().int().min(1).max(14).default(7),
});

export const memberStatusSchema = z.object({
  member_id: z.uuid(),
  target_status: z.enum(["active", "disabled", "left", "archived"]),
  reason: z.string().trim().max(300).default(""),
});

export const roleChangeSchema = z.object({
  member_id: z.uuid(),
  role_id: z.uuid(),
});

export const staffLinkSchema = z.object({
  member_id: z.uuid(),
  staff_id: z.union([z.literal(""), z.uuid()]),
});

export const profileUpdateSchema = z.object({
  member_id: z.uuid(),
  full_name: z.string().trim().min(2).max(120),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
});

export const resetPasswordSchema = z
  .object({
    password: z.string().min(12).max(128),
    password_confirmation: z.string(),
  })
  .refine((value) => value.password === value.password_confirmation, {
    message: "كلمتا المرور غير متطابقتين.",
    path: ["password_confirmation"],
  });

export function formObject(formData: FormData) {
  return Object.fromEntries(formData.entries());
}
