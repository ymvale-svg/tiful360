import { describe, it, expect, vi } from "vitest";
import {
  buildMichpalCsv,
  downloadMichpalCsv,
  MICHPAL_HEADER,
  encodeWindows1255,
  punchesToMichpalRows,
  leavesToMichpalRows,
  DEFAULT_ABSENCE_CODES,
  DEFAULT_INCLUDE_ABSENCES,
  DEFAULT_MICHPAL_SOURCE,
  currentMonthKey,
  matchesSource,
  isPayrollCorrection,
  toMichpalDate,
} from "@/lib/michpalExport";

describe("michpal export", () => {
  it("includes approved absences by default", () => {
    expect(DEFAULT_INCLUDE_ABSENCES).toBe(true);
  });

  it("uses combined source and the current month by default", () => {
    expect(DEFAULT_MICHPAL_SOURCE).toBe("combined");
    expect(currentMonthKey(new Date(2026, 9, 26))).toBe("2026-10");
    expect(currentMonthKey(new Date(2026, 0, 5))).toBe("2026-01");
  });

  it("exports csv by default and dat only when requested", () => {
    vi.useFakeTimers();
    vi.stubGlobal("URL", { createObjectURL: vi.fn(() => "blob:michpal"), revokeObjectURL: vi.fn() });
    const names: string[] = [];
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function () {
      names.push(this.download);
    });
    try {
      downloadMichpalCsv("data", "michpal-2026-10-remote.csv");
      downloadMichpalCsv("data", "michpal-2026-10-clock.dat", "dat");
      downloadMichpalCsv("data", "michpal-2026-10-combined", "dat");
      expect(names).toEqual([
        "michpal-2026-10-remote.csv",
        "michpal-2026-10-clock.dat",
        "michpal-2026-10-combined.dat",
      ]);
    } finally {
      vi.runAllTimers();
      vi.useRealTimers();
      click.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  it("formats dates and builds sorted CSV", () => {
    const csv = buildMichpalCsv([
      { date: "2014-05-01", time: "17:00:00", action: "1", cardId: "626" },
      { date: "2014-05-01", time: "08:30:00", action: "0", cardId: "626" },
      { date: "2014-05-16", time: "08:00:00", action: "H", cardId: "626", absenceCode: "4", absenceEnd: "08:40:00" },
    ]);
    expect(csv.split("\r\n")).toEqual([
      MICHPAL_HEADER,
      "01/05/2014,08:30:00,0,626,,",
      "01/05/2014,17:00:00,1,626,,",
      "16/05/2014,08:00:00,H,626,4,08:40:00",
      "",
    ]);
  });

  it("converts iso date to dd/mm/yyyy", () => {
    expect(toMichpalDate("2026-01-09")).toBe("09/01/2026");
  });

  it("encodes hebrew to windows-1255", () => {
    const bytes = encodeWindows1255("אב,1");
    expect(Array.from(bytes)).toEqual([0xe0, 0xe1, 0x2c, 0x31]);
  });

  it("filters by source", () => {
    expect(matchesSource("clock", "clock")).toBe(true);
    expect(matchesSource("clock", "remote")).toBe(false);
    expect(matchesSource("portal_remote", "remote")).toBe(true);
    expect(matchesSource("portal_remote", "combined")).toBe(true);
  });

  it("puts payroll corrections only under 'corrections' (and combined), never under clock or remote", () => {
    const codes = new Map([["e1", "626"]]);
    const punches = [
      { employee_id: "e1", punch_at: "2026-11-01T05:57:00Z", direction: "in", source: "clock", status: "approved" },
      // exit added by payroll in the monthly report
      { employee_id: "e1", punch_at: "2026-11-01T13:30:00Z", direction: "out", source: "manual", status: "approved" },
      // clock punch whose time payroll edited
      { employee_id: "e1", punch_at: "2026-11-02T14:00:00Z", direction: "out", source: "clock", status: "approved", edit_role: "admin" },
      // the employee's own edit is not a payroll correction
      { employee_id: "e1", punch_at: "2026-11-03T14:00:00Z", direction: "out", source: "clock", status: "approved", edit_role: "employee_self" },
      { employee_id: "e1", punch_at: "2026-11-03T05:00:00Z", direction: "in", source: "portal_remote", status: "approved" },
    ];
    const times = (f: Parameters<typeof punchesToMichpalRows>[2]) =>
      punchesToMichpalRows(punches, codes, f).rows.map((r) => `${r.date} ${r.time}`);
    expect(times("corrections")).toEqual(["2026-11-01 15:30:00", "2026-11-02 16:00:00"]);
    expect(times("clock")).toEqual(["2026-11-01 07:57:00", "2026-11-03 16:00:00"]);
    expect(times("remote")).toEqual(["2026-11-03 07:00:00"]);
    expect(times("combined")).toHaveLength(5);
  });

  it("recognises a payroll correction", () => {
    expect(isPayrollCorrection({ source: "manual" })).toBe(true);
    expect(isPayrollCorrection({ source: "clock", edit_role: "admin" })).toBe(true);
    expect(isPayrollCorrection({ source: "clock", edit_role: "employee_self" })).toBe(false);
    expect(isPayrollCorrection({ source: "manual_self" })).toBe(false);
  });

  it("maps punches and reports skipped rows", () => {
    const codes = new Map([["e1", "626"]]);
    const res = punchesToMichpalRows(
      [
        { employee_id: "e1", punch_at: "2026-05-01T05:30:00Z", direction: "in", source: "clock", status: "approved" },
        { employee_id: "e1", punch_at: "2026-05-01T06:00:00Z", direction: "unknown", source: "clock", status: "approved" },
        { employee_id: "e2", punch_at: "2026-05-01T06:00:00Z", direction: "in", source: "clock", status: "approved" },
        { employee_id: "e1", punch_at: "2026-05-01T07:00:00Z", direction: "in", source: "clock", status: "rejected" },
      ],
      codes,
      "clock",
    );
    expect(res.rows).toHaveLength(1);
    expect(res.rows[0]).toMatchObject({ date: "2026-05-01", action: "0", cardId: "626" });
    expect(res.skippedUnknownDirection).toBe(1);
    expect(res.skippedNoCode).toBe(1);
  });

  it("exports a corrected day as only its current punches: deleted punches drop out, an edited exit shows its new time", () => {
    const codes = new Map([["e1", "626"]]);
    const res = punchesToMichpalRows(
      [
        // 01/11: entry 07:57 kept; duplicate "entry" 12:15 deleted in the monthly report (soft delete = rejected)
        { employee_id: "e1", punch_at: "2026-11-01T05:57:00Z", direction: "in", source: "clock", status: "approved" },
        { employee_id: "e1", punch_at: "2026-11-01T10:15:00Z", direction: "in", source: "clock", status: "rejected" },
        // exit added/updated to 15:30 by payroll
        { employee_id: "e1", punch_at: "2026-11-01T13:30:00Z", direction: "out", source: "manual", status: "approved" },
      ],
      codes,
      "combined",
    );
    expect(res.rows.map((r) => `${r.time} ${r.action}`)).toEqual(["07:57:00 0", "15:30:00 1"]);
  });

  it("strips the EMP- prefix from employee codes", () => {
    const codes = new Map([["e1", "EMP-309"], ["e2", "emp-5"], ["e3", "626"]]);
    const res = punchesToMichpalRows(
      [
        { employee_id: "e1", punch_at: "2026-05-01T05:30:00Z", direction: "in", source: "clock", status: "approved" },
        { employee_id: "e2", punch_at: "2026-05-01T05:30:00Z", direction: "in", source: "clock", status: "approved" },
        { employee_id: "e3", punch_at: "2026-05-01T05:30:00Z", direction: "in", source: "clock", status: "approved" },
      ],
      codes,
      "combined",
    );
    expect(res.rows.map((r) => r.cardId)).toEqual(["309", "5", "626"]);
  });

  it("expands approved leave into daily A rows clipped to range", () => {
    const rows = leavesToMichpalRows(
      [{ employee_id: "e1", request_type: "vacation", start_date: "2026-04-28", end_date: "2026-05-02" }],
      new Map([["e1", "626"]]),
      DEFAULT_ABSENCE_CODES,
      "2026-05-01",
      "2026-05-31",
    );
    expect(rows.map((r) => r.date)).toEqual(["2026-05-01", "2026-05-02"]);
    expect(rows[0]).toMatchObject({ action: "A", time: "", absenceCode: "חפש" });
  });
});

import { buildMichpalCsv as _build } from "@/lib/michpalExport";
describe("absence code in action column", () => {
  it("writes מחלה code 001 in קוד פעולה column", () => {
    const csv = _build([{ date: "2026-10-01", time: "00:00:00", action: "A", cardId: "5", absenceCode: "001" }], false);
    expect(csv).toBe("01/10/2026,,001,5,,\r\n");
  });

  it("leaves the שעה column empty for a full-day absence and keeps it for punches", () => {
    const csv = _build(
      [
        { date: "2026-10-04", time: "", action: "A", cardId: "7", absenceCode: "צבא" },
        { date: "2026-10-05", time: "08:10:00", action: "0", cardId: "7" },
        { date: "2026-10-05", time: "17:05:00", action: "1", cardId: "7" },
      ],
      false,
    );
    expect(csv.split("\r\n")).toEqual([
      "04/10/2026,,צבא,7,,",
      "05/10/2026,08:10:00,0,7,,",
      "05/10/2026,17:05:00,1,7,,",
      "",
    ]);
  });
});
