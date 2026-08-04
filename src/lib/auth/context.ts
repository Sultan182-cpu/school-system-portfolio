import "server-only";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isPreviewMode } from "@/lib/env";
import { selectActiveMembership } from "@/lib/auth/active-school";
import { filterPermissionKeys } from "@/lib/permissions/permissions";
import type { AppContext } from "@/types/auth";
import { permissionKeys } from "@/types/auth";

const permissionSchema = z.object({
  key: z.string(),
});

const rolePermissionSchema = z.object({
  permissions: permissionSchema.nullable(),
});

const roleSchema = z.object({
  name: z.string(),
  role_permissions: z.array(rolePermissionSchema).nullable(),
});

const memberRoleSchema = z.object({
  roles: roleSchema.nullable(),
});

const schoolSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  code: z.string(),
});

const membershipSchema = z.object({
  id: z.uuid(),
  school_id: z.uuid(),
  schools: schoolSchema.nullable(),
  school_member_roles: z.array(memberRoleSchema).nullable(),
});

const profileSchema = z
  .object({
    full_name: z.string(),
    active_school_id: z.uuid().nullable(),
  })
  .nullable();

function previewContext(): AppContext {
  return {
    user: {
      id: "00000000-0000-4000-8000-000000000001",
      email: "preview@school.local",
      fullName: "أحمد الصالح",
    },
    activeSchool: {
      id: "10000000-0000-4000-8000-000000000001",
      name: "مدرسة التميز النموذجية",
      code: "DEMO-001",
    },
    schools: [
      {
        id: "10000000-0000-4000-8000-000000000001",
        name: "مدرسة التميز النموذجية",
        code: "DEMO-001",
      },
    ],
    roleNames: ["مدير المدرسة"],
    permissions: [...permissionKeys],
    preview: true,
  };
}

export async function getAppContext(): Promise<AppContext> {
  if (isPreviewMode()) {
    return previewContext();
  }

  let supabase;
  try {
    supabase = await createClient();
  } catch {
    redirect("/login");
  }

  const claimsResult = await supabase.auth.getClaims();
  const userId = claimsResult.data?.claims?.sub;
  if (!userId) {
    redirect("/login");
  }

  const userResult = await supabase.auth.getUser();
  if (
    userResult.error ||
    !userResult.data.user ||
    userResult.data.user.id !== userId
  ) {
    redirect("/login");
  }

  const profileResult = await supabase
    .from("profiles")
    .select("full_name, active_school_id")
    .eq("id", userId)
    .maybeSingle();
  const membershipsResult = await supabase
    .from("school_members")
    .select(
      "id, school_id, schools!inner(id, name, code), school_member_roles(roles(name, role_permissions(permissions(key))))",
    )
    .eq("user_id", userId)
    .eq("status", "active");

  const profile = profileSchema.safeParse(profileResult.data);
  const memberships = z.array(membershipSchema).safeParse(membershipsResult.data);
  if (!profile.success || !profile.data || !memberships.success) {
    redirect("/unauthorized");
  }

  const currentProfile = profile.data;
  const validMemberships = memberships.data.filter(
    (membership) => membership.schools,
  );
  if (validMemberships.length === 0) {
    redirect("/unauthorized");
  }

  const activeMembership = selectActiveMembership(
    validMemberships,
    currentProfile.active_school_id,
  );

  if (!activeMembership?.schools) {
    redirect("/unauthorized");
  }

  const roles = (activeMembership.school_member_roles ?? [])
    .map((assignment) => assignment.roles)
    .filter((role): role is z.infer<typeof roleSchema> => Boolean(role));

  const permissionValues = roles.flatMap((role) =>
    (role.role_permissions ?? [])
      .map((item) => item.permissions?.key)
      .filter((value): value is string => Boolean(value)),
  );

  return {
    user: {
      id: userResult.data.user.id,
      email: userResult.data.user.email ?? "",
      fullName: currentProfile.full_name,
    },
    activeSchool: activeMembership.schools,
    schools: validMemberships
      .map((membership) => membership.schools)
      .filter((school): school is z.infer<typeof schoolSchema> => Boolean(school)),
    roleNames: roles.map((role) => role.name),
    permissions: filterPermissionKeys(permissionValues),
    preview: false,
  };
}
