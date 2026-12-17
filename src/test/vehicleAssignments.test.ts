import { describe, expect, it } from "vitest";
import {
  byEmployee, byVehicle, draftErrors, handoverDateError, handoverDetailsNeeded, HANDOVER_KINDS, draftToRow, formatPlate, holdersOn, israelToday, periodText, plateDigits,
  type AssignmentDraft, type VehicleAssignment,
} from "@/domain/vehicles/assignments";
import { addAssignment, errorText, setHandoverDetails, updateAssignment } from "@/services/vehicleAssignments";

const row = (p: Partial<VehicleAssignment>): VehicleAssignment => ({
  id: p.id ?? Math.random().toString(36).slice(2), company_id: "c1", asset_id: "a1", employee_vehicle_id: null, license_plate: "1234567",
  employee_id: "e1", kind: "permanent", start_date: "2026-01-01", end_date: null, start_unknown: false, handover_form_id: null,
  return_form_id: null, source: "handover", notes: null, status: "active", created_by_name: null, created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z", ...p,
});

describe("vehicle log — plates, days and holders", () => {
  it("plates: digits 7 or 8, shown with dashes", () => {
    expect(plateDigits("12-345-67")).toBe("1234567");
    expect(plateDigits("123")).toBeNull();
    expect(formatPlate("1234567")).toBe("12-345-67");
    expect(formatPlate("12345678")).toBe("123-45-678");
    expect(israelToday(new Date("2026-12-16T22:30:00Z"))).toBe("2026-12-17");
  });

  it("on a handover day both hold the car; a void row never counts", () => {
    const rows = [
      row({ id: "a", employee_id: "e1", end_date: "2026-11-10" }),
      row({ id: "b", employee_id: "e2", start_date: "2026-11-10" }),
      row({ id: "c", employee_id: "e3", start_date: "2026-11-01", end_date: "2026-11-30", status: "void" }),
    ];
    expect(holdersOn(rows, "12-345-67", "2026-11-05").map((r) => r.id)).toEqual(["a"]);
    expect(holdersOn(rows, "1234567", "2026-11-10").map((r) => r.id)).toEqual(["a", "b"]);
    expect(holdersOn(rows, "1234567", "2026-12-01").map((r) => r.id)).toEqual(["b"]);
  });

  it("by vehicle: today's holder, newest first, void last, unknown start flagged", () => {
    const rows = [
      row({ id: "old", employee_id: "e1", start_date: "2025-01-01", end_date: "2026-11-10" }),
      row({ id: "now", employee_id: "e2", start_date: "2026-11-10", start_unknown: true }),
      row({ id: "x", employee_id: "e3", start_date: "2026-12-01", status: "void" }),
      row({ id: "p", license_plate: "7654321", employee_id: "e1", kind: "private", asset_id: null, employee_vehicle_id: "v1", end_date: "2026-06-01" }),
    ];
    const [a, b] = byVehicle(rows, "2026-12-17");
    expect(a.plate).toBe("1234567");
    expect(a.current?.id).toBe("now");
    expect(a.rows.map((r) => r.id)).toEqual(["now", "old", "x"]);
    expect(a.startUnknown).toBe(true);
    expect(b.current).toBeNull();
    const e1 = byEmployee(rows, "2026-12-17").find((p) => p.employeeId === "e1")!;
    expect(e1.rows).toHaveLength(2);
    expect(e1.currentPlates).toEqual([]);
    expect(periodText(rows[1])).toBe("10.11.2026 (?) – היום");
  });
});

describe("vehicle log — the add / correct form", () => {
  const draft = (p: Partial<AssignmentDraft>): AssignmentDraft => ({ vehicle: "asset:a1", employee_id: "e1", kind: "temporary", start_date: "2026-11-01", end_date: "", notes: "", ...p });

  it("asks for a car, an employee and a start; the end not before the start", () => {
    expect(draftErrors(draft({}))).toEqual({});
    expect(Object.keys(draftErrors(draft({ vehicle: "", employee_id: "", start_date: "" })))).toEqual(["vehicle", "employee_id", "start_date"]);
    expect(draftErrors(draft({ end_date: "2026-10-01" })).end_date).toBe("תאריך הסיום לפני תאריך ההתחלה");
  });

  it("a company car or a private one; a private car is always kind private; company and plate come from the database", () => {
    expect(draftToRow(draft({ notes: "  במוסך " }))).toEqual({ asset_id: "a1", employee_vehicle_id: null, employee_id: "e1", kind: "temporary", start_date: "2026-11-01", end_date: null, notes: "במוסך" });
    const p = draftToRow(draft({ vehicle: "private:v9", kind: "permanent", end_date: "2026-11-05" }));
    expect(p).toMatchObject({ asset_id: null, employee_vehicle_id: "v9", kind: "private", end_date: "2026-11-05" });
    expect(p).not.toHaveProperty("company_id");
    expect(p).not.toHaveProperty("license_plate");
  });
});

describe("vehicle log — service", () => {
  function fakeDb(error: unknown = null) {
    const calls: Array<[string, unknown[]]> = [];
    const chain: Record<string, unknown> = {};
    for (const m of ["insert", "update", "eq"]) chain[m] = (...a: unknown[]) => { calls.push([m, a]); return chain; };
    chain.then = (r: (v: unknown) => unknown) => r({ data: null, error });
    const db = { from: (t: string) => { calls.push(["from", [t]]); return chain; } } as unknown as Parameters<typeof addAssignment>[0];
    return { db, calls };
  }

  it("adds as manual and updates only the allowed columns (never delete)", async () => {
    const { db, calls } = fakeDb();
    await addAssignment(db, { asset_id: "a1", employee_id: "e1", start_date: "2026-11-01", source: "backfill" });
    await updateAssignment(db, "r1", { status: "void", created_by_name: "x", company_id: "c2" } as never);
    expect(calls.find(([m]) => m === "insert")![1][0]).toMatchObject({ source: "manual" });
    expect(calls.find(([m]) => m === "update")![1][0]).toEqual({ status: "void" });
    expect(calls.some(([m]) => m === "delete")).toBe(false);
  });

  it("shows the database's Hebrew message (overlap, permission), not its internals", async () => {
    const { db } = fakeDb({ message: "הרכב 12-345-67 אצל אבי כהן מ-01.11.2026 ועד היום. אפשר לסיים קודם את השיוך הקיים", hint: "tiful360:user" });
    await expect(addAssignment(db, {})).rejects.toThrow("הרכב 12-345-67 אצל אבי כהן");
    expect(errorText({ message: 'conflicting key value violates exclusion constraint "vehicle_assignments_no_overlap"' })).toBe("השמירה נכשלה. נסו שוב.");
  });
});

describe("vehicle log — the handover screen's kind and date", () => {
  const today = "2026-12-17";
  it("tells the log only when the day or the kind differs from what the trigger wrote", () => {
    expect(handoverDetailsNeeded({ date: today, kind: "permanent", isReturn: false }, today)).toBe(false);
    expect(handoverDetailsNeeded({ date: today, kind: "temporary", isReturn: false }, today)).toBe(true);
    expect(handoverDetailsNeeded({ date: "2026-12-10", kind: "permanent", isReturn: false }, today)).toBe(true);
    expect(handoverDetailsNeeded({ date: today, kind: "temporary", isReturn: true }, today)).toBe(false);
    expect(handoverDetailsNeeded({ date: "2026-12-10", kind: "permanent", isReturn: true }, today)).toBe(true);
    expect(HANDOVER_KINDS).toEqual(["permanent", "temporary", "replacement"]);
  });

  it("date: not in the future, at most 90 days back", () => {
    expect(handoverDateError(today, today)).toBeNull();
    expect(handoverDateError("2026-09-18", today)).toBeNull();
    expect(handoverDateError("2026-09-17", today)).toMatch(/90/);
    expect(handoverDateError("2026-12-18", today)).toMatch(/בעתיד/);
    expect(handoverDateError("", today)).toMatch(/תאריך/);
  });

  it("calls the RPC with the asset, day and kind, and shows the database's Hebrew message", async () => {
    const calls: unknown[] = [];
    const ok = { rpc: async (name: string, args: unknown) => { calls.push([name, args]); return { data: "x", error: null }; } };
    await setHandoverDetails(ok as never, "a1", "2026-12-10", "temporary");
    expect(calls).toEqual([["set_vehicle_handover_details", { _asset_id: "a1", _date: "2026-12-10", _kind: "temporary" }]]);
    const bad = { rpc: async () => ({ data: null, error: { message: "הרכב כבר אצל עובד אחר ב-10.12.2026", hint: "tiful360:user", code: "P0001" } }) };
    await expect(setHandoverDetails(bad as never, "a1", "2026-12-10", null)).rejects.toThrow(/כבר אצל עובד אחר/);
  });
});
