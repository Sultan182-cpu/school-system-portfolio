import { describe, expect, it } from "vitest";
import {
  assignmentQuerySchema,
  subjectQuerySchema,
  subjectSchema,
  teacherAssignmentSchema,
} from "./schemas";

const base = {
  academic_year_id: "40000000-0000-4000-8000-000000000001",
  staff_id: "54000000-0000-4000-8000-000000000001",
  grade_level_id: "43000000-0000-4000-8000-000000000001",
  classroom_id: "44000000-0000-4000-8000-000000000001",
  starts_on: "2026-08-16",
  status: "active",
};

describe("phase 3A schemas", () => {
  it("normalizes a valid subject code", () => {
    expect(
      subjectSchema.parse({
        name: "الرياضيات",
        code: "math-1",
        status: "active",
      }).code,
    ).toBe("MATH-1");
  });

  it("rejects an unsafe subject code", () => {
    expect(
      subjectSchema.safeParse({
        name: "الرياضيات",
        code: "رمز",
        status: "active",
      }).success,
    ).toBe(false);
  });

  it("requires a subject for subject teachers", () => {
    expect(
      teacherAssignmentSchema.safeParse({
        ...base,
        assignment_type: "subject_teacher",
      }).success,
    ).toBe(false);
  });

  it("forbids a subject for homeroom and attendance assignments", () => {
    for (const assignment_type of [
      "homeroom_teacher",
      "attendance_recorder",
    ]) {
      expect(
        teacherAssignmentSchema.safeParse({
          ...base,
          assignment_type,
          subject_id: "55000000-0000-4000-8000-000000000001",
        }).success,
      ).toBe(false);
    }
  });

  it("allows an optional subject for an assistant", () => {
    expect(
      teacherAssignmentSchema.safeParse({
        ...base,
        assignment_type: "assistant_teacher",
      }).success,
    ).toBe(true);
  });

  it("rejects reversed dates", () => {
    expect(
      teacherAssignmentSchema.safeParse({
        ...base,
        assignment_type: "homeroom_teacher",
        ends_on: "2026-01-01",
      }).success,
    ).toBe(false);
  });

  it("allowlists query filters and pagination", () => {
    expect(subjectQuerySchema.parse({}).pageSize).toBe(20);
    expect(
      assignmentQuerySchema.safeParse({ type: "administrator" }).success,
    ).toBe(false);
    expect(
      assignmentQuerySchema.safeParse({ pageSize: "500" }).success,
    ).toBe(false);
  });

  it("strips PostgREST search metacharacters", () => {
    expect(subjectQuerySchema.parse({ q: "math%,*" }).q).toBe("math");
  });
});
