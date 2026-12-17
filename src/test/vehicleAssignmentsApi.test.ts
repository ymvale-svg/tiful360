import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { RESOURCES, filterableColumns, rowForCreate, userMessageOf } from "../../supabase/functions/_shared/openApiResources";

const root = join(__dirname, "../..");

/**
 * The vehicle log through the external API (docs/specs/vehicle-assignments-log.md): Mesimon asks
 * "who held car X on day D" and adds a missing assignment. What a key may and may not do with it.
 */
describe("open-api — the vehicle log (vehicle_assignments)", () => {
  const def = RESOURCES.vehicle_assignments;

  it("can be read and added to, never deleted (a wrong row is voided)", () => {
    expect(def.actions).toEqual(["list", "get", "create", "update", "capabilities"]);
    expect(def.writable).toContain("status");
  });

  it("Mesimon finds the holders by plate (in) and by date, and syncs by updated_at", () => {
    const cols = filterableColumns(def);
    for (const c of ["license_plate", "start_date", "end_date", "employee_id", "updated_at", "status"]) expect(cols).toContain(c);
  });

  it("the caller can never set where a row came from, who created it, or the company", () => {
    for (const c of ["source", "created_by", "created_by_name", "company_id", "start_unknown", "handover_form_id"]) {
      expect(def.writable).not.toContain(c);
    }
    expect(rowForCreate(def, { employee_id: "e1", source: "backfill" })).toEqual({ employee_id: "e1", source: "api" });
  });

  it("is not in the payroll room: a payroll scope for Mesimon would also open payslips", () => {
    expect(def.payroll).toBeFalsy();
  });

  it("only messages a trigger wrote for the user reach the caller; database internals stay in the log", () => {
    expect(userMessageOf({ message: "הרכב 12-345-67 אצל אבי כהן מ-01.11.2026", hint: "tiful360:user" })).toBe("הרכב 12-345-67 אצל אבי כהן מ-01.11.2026");
    expect(userMessageOf({ message: 'conflicting key value violates exclusion constraint "vehicle_assignments_no_overlap"', hint: null })).toBeNull();
    expect(userMessageOf(null)).toBeNull();
  });

  it("open-api inserts the fixed values and passes user messages on", () => {
    const src = readFileSync(join(root, "supabase/functions/open-api/index.ts"), "utf8");
    expect(src).toMatch(/\.insert\(\{ \.\.\.rowForCreate\(def, data\), \[def\.company\]: companyId \}\)/);
    expect(src).toMatch(/super\(userMessageOf\(detail\) \?\? message\)/);
  });

  it("the migration: no overlap, company from the car, never deleted, fleet managers only", () => {
    const sql = readFileSync(join(root, "supabase/migrations/20261217100000_vehicle_assignments_log.sql"), "utf8");
    expect(sql).toMatch(/EXCLUDE USING gist/);
    expect(sql).toMatch(/GRANT SELECT, INSERT, UPDATE ON public\.vehicle_assignments TO authenticated;/);
    expect(sql).not.toMatch(/GRANT[^;]*DELETE[^;]*vehicle_assignments TO authenticated/);
    expect(sql).toMatch(/ENABLE ROW LEVEL SECURITY/);
  });
});
