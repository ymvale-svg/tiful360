import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(__dirname, "../..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

describe("set_attendance_day_leave (changing a day's absence type in the monthly report)", () => {
  const sql = read("drizzle/migrations/0053_set_attendance_day_leave.sql");

  it("checks the caller's role and company", () => {
    expect(sql).toMatch(/is_payroll\(v_uid\)/);
    expect(sql).toMatch(/user_company_ids\(v_uid\)/);
    expect(sql).toMatch(/RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501'/);
  });

  it("splits a longer leave around the day and cancels (never deletes) a replaced one-day leave", () => {
    expect(sql).toMatch(/end_date = _day - 1/);
    expect(sql).toMatch(/start_date = _day \+ 1/);
    expect(sql).toMatch(/status = 'cancelled'/);
    expect(sql).not.toMatch(/DELETE FROM/i);
  });

  it("is not callable by anon", () => {
    expect(sql).toMatch(/REVOKE EXECUTE ON FUNCTION public\.set_attendance_day_leave\(uuid, date, public\.leave_request_type\) FROM PUBLIC, anon;/);
  });

  it("the migration is registered in the drizzle journal", () => {
    const journal = JSON.parse(read("drizzle/migrations/meta/_journal.json"));
    expect(journal.entries.map((e: { tag: string }) => e.tag)).toContain("0053_set_attendance_day_leave");
  });
});
