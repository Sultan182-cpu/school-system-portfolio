import { describe, expect, it } from "vitest";
import { selectActiveMembership } from "./active-school";

const memberships = [
  { school_id: "school-a", label: "A" },
  { school_id: "school-b", label: "B" },
];

describe("selectActiveMembership", () => {
  it("يختار المدرسة المفضلة إذا كانت ضمن العضويات", () => {
    expect(selectActiveMembership(memberships, "school-b")?.label).toBe("B");
  });

  it("لا يثق بمعرف غير موجود ويعود لأول عضوية صالحة", () => {
    expect(selectActiveMembership(memberships, "forged")?.label).toBe("A");
  });

  it("يعيد null عند عدم وجود عضوية", () => {
    expect(selectActiveMembership([], "school-a")).toBeNull();
  });
});
