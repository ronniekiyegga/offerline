import { describe, expect, it } from "vitest";
import { parseCsv, readApplicationsCsv, writeApplicationsCsv, CSV_MAX_ROWS } from "./application-csv.js";

describe("application CSV", () => {
  it("reads BOM, quoted commas, escaped quotes and embedded newlines", () => {
    const [row] = readApplicationsCsv('\uFEFFcompany,role,notes\r\n"Acme, Inc",Engineer,"A ""quote""\nsecond line"\r\n');
    expect(row.input).toMatchObject({ company: "Acme, Inc", notes: 'A "quote"\nsecond line', stage: "SAVED" });
  });
  it("reports invalid dates, unsafe links, stages and inconsistent rows", () => {
    const rows = readApplicationsCsv("company,role,jobUrl,stage,nextStepDueDate\nAcme,Engineer,javascript:alert(1),NOPE,2026-02-30\nMissing");
    expect(rows.every((row) => !row.input)).toBe(true);
    expect(rows[0].errors.join(" ")).toMatch(/stage/);
    expect(rows[1].errors.join(" ")).toMatch(/number of fields/);
  });
  it.each(['company,company,role\nA,A,B', 'company,role,unknown\nA,B,C', 'company,role\n"unclosed,B', 'company,role\nA,"B"extra'])("rejects malformed structure: %s", (csv) => expect(() => readApplicationsCsv(csv)).toThrow());
  it("enforces byte and row limits", () => {
    expect(() => parseCsv("x".repeat(1024 * 1024 + 1))).toThrow(/1 MB/);
    expect(() => readApplicationsCsv("company,role\n" + "A,B\n".repeat(CSV_MAX_ROWS + 1))).toThrow(/500/);
  });
  it.each(["=SUM(1,2)", "+cmd", "-cmd", "@cmd", "  =cmd", "'literal", "ordinary"])("protects spreadsheet formulas and round trips %s", (company) => {
      const csv = writeApplicationsCsv([{ company, role: "Engineer", stage: "REJECTED", notes: "a,b\nsecond line", jobUrl: null, location: null, workMode: null, nextStep: null, nextStepDueDate: null }]);
      const value = parseCsv(csv)[1][0];
      expect(value).not.toMatch(/^[\s]*[=+@-]/);
      const [row] = readApplicationsCsv(csv);
      expect(row.input).toMatchObject({ company: company.trim(), stage: "REJECTED", notes: "a,b\nsecond line" });
    });
  it("does not unescape apostrophes in external CSV", () => {
    expect(readApplicationsCsv("company,role\n'Acme,Engineer")[0].input?.company).toBe("'Acme");
  });
});
