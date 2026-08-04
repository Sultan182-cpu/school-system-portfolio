import { describe, expect, it } from "vitest";
import { isDemoDeployment } from "./deployment";

describe("isDemoDeployment", () => {
  it.each(["staging", "portfolio-demo"])(
    "يعرض تحذير البيانات الوهمية في %s",
    (environment) => {
      expect(isDemoDeployment(environment)).toBe(true);
    },
  );

  it.each([undefined, "local", "production"])(
    "لا يصنف %s كنسخة عرض",
    (environment) => {
      expect(isDemoDeployment(environment)).toBe(false);
    },
  );
});
