import { describe, expect, it } from "vitest";
import {
  forgotPasswordSchema,
  invitationSchema,
  memberStatusSchema,
  resetPasswordSchema,
  userListQuerySchema,
} from "./schemas";

describe("phase 5B user access schemas", () => {
  it("normalizes invitation email and applies the default lifetime", () => {
    const result = invitationSchema.parse({
      email: "  Admin@Example.com ",
      full_name: "مستخدم مدعو",
      role_id: "30000000-0000-4000-8000-000000000001",
      staff_id: "",
    });
    expect(result.email).toBe("admin@example.com");
    expect(result.validity_days).toBe(7);
  });

  it("rejects invitations longer than fourteen days", () => {
    expect(invitationSchema.safeParse({
      email: "user@example.com",
      full_name: "مستخدم مدعو",
      role_id: "30000000-0000-4000-8000-000000000001",
      validity_days: 30,
    }).success).toBe(false);
  });

  it("rejects malformed role and staff identifiers", () => {
    expect(invitationSchema.safeParse({
      email: "user@example.com",
      full_name: "مستخدم مدعو",
      role_id: "other-school",
      staff_id: "not-a-uuid",
    }).success).toBe(false);
  });

  it("does not accept invited as an administrative status transition", () => {
    expect(memberStatusSchema.safeParse({
      member_id: "d9100000-0000-4000-8000-000000000001",
      target_status: "invited",
    }).success).toBe(false);
  });

  it("bounds list query values and falls back safely", () => {
    const result = userListQuerySchema.parse({ page: "-9", status: "unknown", q: "x".repeat(101) });
    expect(result.page).toBe(1);
    expect(result.status).toBe("");
    expect(result.q).toBe("");
  });

  it("normalizes recovery email", () => {
    expect(forgotPasswordSchema.parse({ email: " A@Example.com " }).email).toBe("a@example.com");
  });

  it("requires a twelve-character password", () => {
    expect(resetPasswordSchema.safeParse({ password: "short", password_confirmation: "short" }).success).toBe(false);
  });

  it("requires matching password confirmation", () => {
    expect(resetPasswordSchema.safeParse({ password: "correct horse battery", password_confirmation: "different value" }).success).toBe(false);
  });

  it("accepts a matching strong password", () => {
    expect(resetPasswordSchema.safeParse({ password: "correct horse battery", password_confirmation: "correct horse battery" }).success).toBe(true);
  });
});
