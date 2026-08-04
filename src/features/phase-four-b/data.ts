import "server-only";

import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAppContext } from "@/lib/auth/context";
import { hasPermission } from "@/lib/permissions/permissions";
import type { PermissionKey } from "@/types/auth";
import {
  findingQuerySchema,
  inspectionQuerySchema,
  locationQuerySchema,
  templateQuerySchema,
} from "./schemas";

type Row = Record<string, unknown>;

function relation(value: unknown): Row | null {
  const candidate = Array.isArray(value) ? value[0] : value;
  return candidate && typeof candidate === "object" ? (candidate as Row) : null;
}

async function safetyClient(permission?: PermissionKey) {
  const context = await getAppContext();
  const hasSafetyAccess = permission
    ? hasPermission(context, permission)
    : [
        "safety_locations.view",
        "safety_templates.view",
        "safety_inspections.view",
        "safety_findings.view",
      ].some((key) => hasPermission(context, key as PermissionKey));
  if (context.preview || !hasSafetyAccess) {
    redirect("/unauthorized");
  }
  return { context, supabase: await createClient() };
}

const count = (query: PromiseLike<{ count: number | null; error: unknown }>) =>
  query.then((result) => {
    if (result.error) throw new Error("تعذر تحميل مؤشرات السلامة.");
    return result.count ?? 0;
  });

async function memberNames(
  supabase: Awaited<ReturnType<typeof createClient>>,
  schoolId: string,
  memberIds: string[],
) {
  const ids = [...new Set(memberIds.filter(Boolean))];
  if (!ids.length) return new Map<string, string>();
  const members = await supabase
    .from("school_members")
    .select("id,user_id")
    .eq("school_id", schoolId)
    .in("id", ids);
  if (members.error) throw new Error("تعذر تحميل أسماء المسؤولين.");
  const userIds = [
    ...new Set((members.data ?? []).map((member) => member.user_id)),
  ];
  const profiles = userIds.length
    ? await supabase.from("profiles").select("id,full_name").in("id", userIds)
    : { data: [], error: null };
  if (profiles.error) throw new Error("تعذر تحميل أسماء المسؤولين.");
  const profilesById = new Map(
    (profiles.data ?? []).map((profile) => [profile.id, profile.full_name]),
  );
  return new Map(
    (members.data ?? []).map((member) => [
      member.id,
      profilesById.get(member.user_id) ?? "عضو مدرسة",
    ]),
  );
}

export async function getSafetyDashboard() {
  const { context, supabase } = await safetyClient("safety_inspections.view");
  const schoolId = context.activeSchool.id;
  const now = new Date();
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const inspections = () =>
    supabase
      .from("safety_inspections")
      .select("id", { count: "exact", head: true })
      .eq("school_id", schoolId)
      .is("archived_at", null);
  const findings = () =>
    supabase
      .from("safety_findings")
      .select("id", { count: "exact", head: true })
      .eq("school_id", schoolId)
      .is("archived_at", null);
  const [
    todayCount,
    overdue,
    pendingReview,
    open,
    critical,
    actionsOverdue,
    verification,
    completed,
    total,
  ] = await Promise.all([
    count(
      inspections()
        .gte("scheduled_for", today.toISOString())
        .lt("scheduled_for", tomorrow.toISOString()),
    ),
    count(
      inspections()
        .not("status", "in", "(completed,cancelled)")
        .lt("scheduled_for", now.toISOString()),
    ),
    count(inspections().eq("status", "submitted")),
    count(
      findings().in("status", [
        "open",
        "assigned",
        "in_progress",
        "resolved",
        "verified",
      ]),
    ),
    count(
      findings()
        .eq("risk_level", "critical")
        .not("status", "in", "(closed,cancelled)"),
    ),
    count(
      findings()
        .in("status", ["assigned", "in_progress"])
        .lt("due_at", now.toISOString()),
    ),
    count(findings().eq("status", "resolved")),
    count(inspections().eq("status", "completed")),
    count(inspections().not("status", "eq", "cancelled")),
  ]);
  return {
    today: todayCount,
    overdue,
    pendingReview,
    open,
    critical,
    actionsOverdue,
    verification,
    completionRate: total ? Math.round((completed / total) * 100) : 0,
    permissions: {
      create: hasPermission(context, "safety_inspections.create"),
      locations: hasPermission(context, "safety_locations.view"),
      templates: hasPermission(context, "safety_templates.view"),
      findings: hasPermission(context, "safety_findings.view"),
    },
  };
}

export async function getSafetyOptions() {
  const { context, supabase } = await safetyClient();
  const schoolId = context.activeSchool.id;
  const [locations, templates, categories, members, classrooms] =
    await Promise.all([
      supabase
        .from("school_locations")
        .select(
          "id,name,code,location_type,parent_location_id,status,classroom_id,description",
        )
        .eq("school_id", schoolId)
        .is("archived_at", null)
        .order("name")
        .limit(500),
      supabase
        .from("safety_checklist_templates")
        .select("id,name,code,status,version,scope")
        .eq("school_id", schoolId)
        .is("archived_at", null)
        .order("name")
        .limit(500),
      supabase
        .from("safety_categories")
        .select("id,name,code,status,description")
        .eq("school_id", schoolId)
        .is("archived_at", null)
        .order("name")
        .limit(500),
      supabase
        .from("school_members")
        .select("id,user_id")
        .eq("school_id", schoolId)
        .eq("status", "active")
        .limit(300),
      supabase
        .from("classrooms")
        .select("id,name")
        .eq("school_id", schoolId)
        .eq("status", "active")
        .is("archived_at", null)
        .order("name")
        .limit(300),
    ]);
  if (
    [locations, templates, categories, members, classrooms].some(
      (result) => result.error,
    )
  ) {
    throw new Error("تعذر تحميل خيارات السلامة.");
  }
  const names = await memberNames(
    supabase,
    schoolId,
    (members.data ?? []).map((member) => member.id),
  );
  return {
    locations: locations.data ?? [],
    templates: templates.data ?? [],
    categories: categories.data ?? [],
    members: (members.data ?? []).map((member) => ({
      ...member,
      name: names.get(member.id) ?? "عضو مدرسة",
    })),
    classrooms: classrooms.data ?? [],
    permissions: {
      manageLocations: hasPermission(context, "safety_locations.manage"),
      createTemplate: hasPermission(context, "safety_templates.create"),
      createInspection: hasPermission(context, "safety_inspections.create"),
      createMaintenance: hasPermission(context, "maintenance_requests.create"),
    },
  };
}

export async function getSafetyLocations(
  raw: Record<string, string | undefined>,
) {
  const query = locationQuerySchema.parse(raw);
  const { context, supabase } = await safetyClient("safety_locations.view");
  const pageSize = 30;
  let request = supabase
    .from("school_locations")
    .select(
      "id,name,code,location_type,parent_location_id,classroom_id,description,status,updated_at",
      { count: "exact" },
    )
    .eq("school_id", context.activeSchool.id)
    .is("archived_at", null);
  if (query.q)
    request = request.or(`name.ilike.%${query.q}%,code.ilike.%${query.q}%`);
  if (query.type) request = request.eq("location_type", query.type);
  if (query.status) request = request.eq("status", query.status);
  const result = await request
    .order("parent_location_id", { nullsFirst: true })
    .order("name")
    .range((query.page - 1) * pageSize, query.page * pageSize - 1);
  if (result.error) throw new Error("تعذر تحميل مواقع السلامة.");
  return {
    items: result.data ?? [],
    total: result.count ?? 0,
    page: query.page,
    pageCount: Math.ceil((result.count ?? 0) / pageSize),
    query,
    canManage: hasPermission(context, "safety_locations.manage"),
  };
}

export async function getSafetyTemplates(
  raw: Record<string, string | undefined> = {},
) {
  const query = templateQuerySchema.parse(raw);
  const { context, supabase } = await safetyClient("safety_templates.view");
  const pageSize = 20;
  let request = supabase
    .from("safety_checklist_templates")
    .select(
      "id,series_id,name,code,description,scope,status,version,updated_at,safety_checklist_items(id)",
      { count: "exact" },
    )
    .eq("school_id", context.activeSchool.id)
    .is("archived_at", null);
  if (query.q)
    request = request.or(`name.ilike.%${query.q}%,code.ilike.%${query.q}%`);
  if (query.status) request = request.eq("status", query.status);
  if (query.scope) request = request.eq("scope", query.scope);
  const result = await request
    .order("updated_at", { ascending: false })
    .range((query.page - 1) * pageSize, query.page * pageSize - 1);
  if (result.error) throw new Error("تعذر تحميل قوالب السلامة.");
  return {
    items: result.data ?? [],
    total: result.count ?? 0,
    page: query.page,
    pageCount: Math.ceil((result.count ?? 0) / pageSize),
    query,
    permissions: {
      create: hasPermission(context, "safety_templates.create"),
      update: hasPermission(context, "safety_templates.update"),
      archive: hasPermission(context, "safety_templates.archive"),
    },
  };
}

export async function getSafetyTemplate(id: string) {
  const { context, supabase } = await safetyClient("safety_templates.view");
  const result = await supabase
    .from("safety_checklist_templates")
    .select("*,safety_checklist_items(*)")
    .eq("school_id", context.activeSchool.id)
    .eq("id", id)
    .maybeSingle();
  if (result.error) throw new Error("تعذر تحميل القالب.");
  if (!result.data) notFound();
  const versions = await supabase
    .from("safety_checklist_templates")
    .select("id,version,status,created_at")
    .eq("school_id", context.activeSchool.id)
    .eq("series_id", result.data.series_id)
    .order("version", { ascending: false });
  return {
    template: result.data,
    versions: versions.data ?? [],
    permissions: {
      update: hasPermission(context, "safety_templates.update"),
      archive: hasPermission(context, "safety_templates.archive"),
    },
  };
}

export async function getSafetyInspections(
  raw: Record<string, string | undefined> = {},
) {
  const query = inspectionQuerySchema.parse(raw);
  const { context, supabase } = await safetyClient("safety_inspections.view");
  const pageSize = 20;
  let request = supabase
    .from("safety_inspection_list")
    .select("*", { count: "exact" })
    .eq("school_id", context.activeSchool.id)
    .is("archived_at", null);
  if (query.status) request = request.eq("status", query.status);
  if (query.priority) request = request.eq("priority", query.priority);
  if (query.type) request = request.eq("inspection_type", query.type);
  if (query.location) request = request.eq("location_id", query.location);
  if (query.template) request = request.eq("template_id", query.template);
  if (query.assignee) request = request.eq("assigned_to", query.assignee);
  if (query.q)
    request = request.or(
      `reference_number.ilike.%${query.q}%,title.ilike.%${query.q}%`,
    );
  if (query.overdue)
    request = request
      .not("status", "in", "(completed,cancelled)")
      .lt("scheduled_for", new Date().toISOString());
  if (query.from)
    request = request.gte("scheduled_for", `${query.from}T00:00:00+03:00`);
  if (query.to)
    request = request.lte("scheduled_for", `${query.to}T23:59:59+03:00`);
  if (query.sort === "scheduled_asc") {
    request = request
      .order("scheduled_for", { ascending: true, nullsFirst: false })
      .order("id");
  } else if (query.sort === "updated_desc") {
    request = request
      .order("updated_at", { ascending: false })
      .order("id", { ascending: false });
  } else {
    request = request
      .order("scheduled_for", { ascending: false, nullsFirst: false })
      .order("id", { ascending: false });
  }
  const result = await request.range(
    (query.page - 1) * pageSize,
    query.page * pageSize - 1,
  );
  if (result.error) throw new Error("تعذر تحميل الجولات.");
  const names = await memberNames(
    supabase,
    context.activeSchool.id,
    (result.data ?? []).map((item) => item.assigned_to),
  );
  return {
    items: (result.data ?? []).map((item) => ({
      ...item,
      locationName: item.location_name,
      templateName: item.template_name,
      assigneeName: names.get(item.assigned_to) ?? "عضو مدرسة",
      answered: item.answered_items,
      total: item.total_items,
      findingCount: item.finding_count,
    })),
    total: result.count ?? 0,
    page: query.page,
    pageCount: Math.ceil((result.count ?? 0) / pageSize),
    query,
    canCreate: hasPermission(context, "safety_inspections.create"),
  };
}

export async function getSafetyInspection(id: string) {
  const { context, supabase } = await safetyClient("safety_inspections.view");
  const result = await supabase
    .from("safety_inspections")
    .select(
      "*,school_locations(name),safety_checklist_templates(name),safety_inspection_items(*,safety_categories(name)),safety_inspection_events(*),safety_findings(id,reference_number,title,status,risk_level,inspection_item_id)",
    )
    .eq("school_id", context.activeSchool.id)
    .eq("id", id)
    .maybeSingle();
  if (result.error) throw new Error("تعذر تحميل الجولة.");
  if (!result.data) notFound();
  const names = await memberNames(supabase, context.activeSchool.id, [
    result.data.assigned_to,
  ]);
  return {
    inspection: {
      ...result.data,
      assigneeName: names.get(result.data.assigned_to) ?? "عضو مدرسة",
    },
    permissions: {
      assign: hasPermission(context, "safety_inspections.assign"),
      execute: hasPermission(context, "safety_inspections.execute"),
      review: hasPermission(context, "safety_inspections.review"),
      complete: hasPermission(context, "safety_inspections.complete"),
      reopen: hasPermission(context, "safety_inspections.reopen"),
      archive: hasPermission(context, "safety_inspections.archive"),
      createFinding: hasPermission(context, "safety_findings.create"),
    },
  };
}

export async function getSafetyFindings(
  raw: Record<string, string | undefined> = {},
) {
  const query = findingQuerySchema.parse(raw);
  const { context, supabase } = await safetyClient("safety_findings.view");
  const pageSize = 20;
  let request = supabase
    .from("safety_findings")
    .select(
      "id,reference_number,title,severity,likelihood,risk_level,status,visibility,assigned_to,due_at,detected_at,updated_at,version,school_locations(name),safety_categories(name),safety_inspections(reference_number)",
      { count: "exact" },
    )
    .eq("school_id", context.activeSchool.id)
    .is("archived_at", null);
  if (query.q)
    request = request.or(
      `reference_number.ilike.%${query.q}%,title.ilike.%${query.q}%`,
    );
  if (query.status) request = request.eq("status", query.status);
  if (query.risk) request = request.eq("risk_level", query.risk);
  if (query.severity) request = request.eq("severity", query.severity);
  if (query.location) request = request.eq("location_id", query.location);
  if (query.category) request = request.eq("category_id", query.category);
  if (query.assignee) request = request.eq("assigned_to", query.assignee);
  if (query.visibility) request = request.eq("visibility", query.visibility);
  if (query.overdue)
    request = request
      .in("status", ["assigned", "in_progress"])
      .lt("due_at", new Date().toISOString());
  if (query.from)
    request = request.gte("detected_at", `${query.from}T00:00:00+03:00`);
  if (query.to)
    request = request.lte("detected_at", `${query.to}T23:59:59+03:00`);
  if (query.sort === "due_asc") {
    request = request
      .order("due_at", { ascending: true, nullsFirst: false })
      .order("id");
  } else if (query.sort === "risk_desc") {
    request = request
      .order("risk_level", { ascending: false })
      .order("updated_at", { ascending: false });
  } else {
    request = request
      .order("updated_at", { ascending: false })
      .order("id", { ascending: false });
  }
  const result = await request.range(
    (query.page - 1) * pageSize,
    query.page * pageSize - 1,
  );
  if (result.error) throw new Error("تعذر تحميل المخاطر.");
  const names = await memberNames(
    supabase,
    context.activeSchool.id,
    (result.data ?? []).flatMap((item) =>
      item.assigned_to ? [item.assigned_to] : [],
    ),
  );
  return {
    items: (result.data ?? []).map((finding) => ({
      ...finding,
      locationName: String(relation(finding.school_locations)?.name ?? "—"),
      categoryName: String(relation(finding.safety_categories)?.name ?? "—"),
      inspectionReference: String(
        relation(finding.safety_inspections)?.reference_number ?? "—",
      ),
      assigneeName: finding.assigned_to
        ? (names.get(finding.assigned_to) ?? "عضو مدرسة")
        : "غير مسند",
    })),
    total: result.count ?? 0,
    page: query.page,
    pageCount: Math.ceil((result.count ?? 0) / pageSize),
    query,
  };
}

export async function getSafetyFinding(id: string) {
  const { context, supabase } = await safetyClient("safety_findings.view");
  const result = await supabase
    .from("safety_findings")
    .select(
      "*,school_locations(name),safety_categories(name),safety_inspections(reference_number,title),safety_inspection_items(title),safety_finding_events(*)",
    )
    .eq("school_id", context.activeSchool.id)
    .eq("id", id)
    .maybeSingle();
  if (result.error) throw new Error("تعذر تحميل الخطر.");
  if (!result.data) notFound();
  const names = await memberNames(
    supabase,
    context.activeSchool.id,
    result.data.assigned_to ? [result.data.assigned_to] : [],
  );
  return {
    finding: {
      ...result.data,
      assigneeName: result.data.assigned_to
        ? (names.get(result.data.assigned_to) ?? "عضو مدرسة")
        : "غير مسند",
    },
    permissions: {
      assign: hasPermission(context, "safety_findings.assign"),
      update: hasPermission(context, "safety_findings.update"),
      resolve: hasPermission(context, "safety_findings.resolve"),
      verify: hasPermission(context, "safety_findings.verify"),
      close: hasPermission(context, "safety_findings.close"),
      reopen: hasPermission(context, "safety_findings.reopen"),
      archive: hasPermission(context, "safety_findings.archive"),
    },
  };
}
