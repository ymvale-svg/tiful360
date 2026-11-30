import { describe, it, expect } from "vitest";
import { gapAnswerError, gapAnswerToCorrection, gapFormMonth, type GapAnswer } from "@/lib/attendanceGapForm";

const base: GapAnswer = { day: "2026-11-02", kind: null, checkIn: "", checkOut: "", hasFile: false, note: "" };
const ctx = { companyId: "c1", employeeId: "e1", managerId: "m1", attachmentPath: "e1/note.pdf" };

describe("gapAnswerError", () => {
  it("requires a choice", () => expect(gapAnswerError(base)).toMatch(/בחר/));
  it("hours: at least one time, and the exit after the entry", () => {
    expect(gapAnswerError({ ...base, kind: "hours" })).toMatch(/כניסה או יציאה/);
    expect(gapAnswerError({ ...base, kind: "hours", checkOut: "15:30" })).toBeNull();
    expect(gapAnswerError({ ...base, kind: "hours", checkIn: "16:00", checkOut: "08:00" })).toMatch(/אחרי/);
  });
  it("sick needs a sick note; vacation needs nothing", () => {
    expect(gapAnswerError({ ...base, kind: "sick" })).toMatch(/אישור מחלה/);
    expect(gapAnswerError({ ...base, kind: "sick", hasFile: true })).toBeNull();
    expect(gapAnswerError({ ...base, kind: "vacation" })).toBeNull();
  });
});

describe("gapAnswerToCorrection", () => {
  it("hours become requested times, pending for payroll", () => {
    expect(gapAnswerToCorrection({ ...base, kind: "hours", checkIn: "08:00", checkOut: "15:30" }, ctx)).toMatchObject({
      correction_date: "2026-11-02", requested_check_in: "08:00", requested_check_out: "15:30",
      absence_type: null, attachment_url: null, initiated_by: "gap_form", status: "pending",
    });
  });
  it("sick carries the absence type and the sick note; typed hours are dropped", () => {
    expect(gapAnswerToCorrection({ ...base, kind: "sick", checkIn: "08:00", hasFile: true }, ctx)).toMatchObject({
      absence_type: "sick", attachment_url: "e1/note.pdf", requested_check_in: null, reason: "מחלה",
    });
  });
  it("vacation has no attachment and keeps the employee's note", () => {
    expect(gapAnswerToCorrection({ ...base, kind: "vacation", note: " יום חופש מתוכנן " }, ctx)).toMatchObject({
      absence_type: "vacation", attachment_url: null, reason: "יום חופש מתוכנן",
    });
  });
});

describe("gapFormMonth", () => {
  it("accepts YYYY-MM only", () => {
    expect(gapFormMonth("2026-11")).toBe("2026-11");
    expect(gapFormMonth("2026-13")).toBeNull();
    expect(gapFormMonth(null)).toBeNull();
  });
});
