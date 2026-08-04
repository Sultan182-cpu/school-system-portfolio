import { describe, expect, it } from "vitest";
import { neutralizeCsvFormula, rowsToCsv, safeReportFilename } from "./csv";

describe("secure CSV", () => {
  it.each(["=SUM(A1:A2)", "+cmd", "-1+2", "@user", "  =1+1"])("neutralizes formula-like value %s", (value) => {
    expect(neutralizeCsvFormula(value)).toBe(`'${value}`);
  });
  it("adds a UTF-8 BOM and escapes quotes and line breaks", () => {
    const csv = rowsToCsv([{ name: 'أحمد "أ"\nسطر', total: 2 }], { name: "الاسم", total: "العدد" });
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain('"أحمد ""أ""\nسطر"');
    expect(csv.endsWith("\r\n")).toBe(true);
  });
  it("enforces the row ceiling and safe filename", () => {
    expect(() => rowsToCsv([{}, {}], {}, 1)).toThrow();
    expect(safeReportFilename("../../academic", "2026-01-01", "2026-02-01")).not.toContain("../");
  });
});
