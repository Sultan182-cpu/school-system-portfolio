import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "أدخل البريد الإلكتروني.")
    .max(254, "البريد الإلكتروني أطول من الحد المسموح.")
    .email("أدخل بريدًا إلكترونيًا صحيحًا."),
  password: z
    .string()
    .min(1, "أدخل كلمة المرور.")
    .max(128, "كلمة المرور أطول من الحد المسموح."),
  next: z.string().max(500).optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
