/**
 * The employee's answer form for attendance gaps (link in the gaps email): for each missing day
 * the employee gives the hours they claim, or an absence — sick (a sick note is required) or vacation.
 * Every answer becomes a pending attendance_corrections row (initiated_by "gap_form") that payroll
 * approves in the monthly report; an approved absence is recorded as a leave for that day.
 */
export type GapAnswerKind = "hours" | "sick" | "vacation";

export interface GapAnswer {
  day: string; // YYYY-MM-DD
  kind: GapAnswerKind | null;
  checkIn: string; // HH:MM or ""
  checkOut: string;
  hasFile: boolean;
  note: string;
}

export const GAP_ANSWER_LABEL: Record<GapAnswerKind, string> = {
  hours: "השלמת שעות",
  sick: "מחלה",
  vacation: "חופשה",
};

/** Null when the answer can be sent; otherwise what the employee still has to fill in. */
export function gapAnswerError(a: GapAnswer): string | null {
  if (!a.kind) return "בחר/י מה היה ביום הזה";
  if (a.kind === "hours") {
    if (!a.checkIn && !a.checkOut) return "יש למלא שעת כניסה או יציאה";
    if (a.checkIn && a.checkOut && a.checkOut <= a.checkIn) return "שעת היציאה צריכה להיות אחרי שעת הכניסה";
  }
  if (a.kind === "sick" && !a.hasFile) return "יש לצרף אישור מחלה";
  return null;
}

export interface GapCorrectionContext {
  companyId: string;
  employeeId: string;
  managerId: string | null;
  attachmentPath: string | null;
}

/** The attendance_corrections row for one answer (call only when gapAnswerError is null). */
export function gapAnswerToCorrection(a: GapAnswer, ctx: GapCorrectionContext) {
  const absence = a.kind === "sick" || a.kind === "vacation" ? a.kind : null;
  return {
    company_id: ctx.companyId,
    employee_id: ctx.employeeId,
    manager_id: ctx.managerId,
    correction_date: a.day,
    requested_check_in: a.kind === "hours" && a.checkIn ? a.checkIn : null,
    requested_check_out: a.kind === "hours" && a.checkOut ? a.checkOut : null,
    absence_type: absence,
    attachment_url: absence === "sick" ? ctx.attachmentPath : null,
    reason: a.note.trim() || GAP_ANSWER_LABEL[a.kind!],
    initiated_by: "gap_form" as const,
    status: "pending" as const,
  };
}

/** Month key (YYYY-MM) from the email link's ?gaps= param; null when missing or malformed. */
export function gapFormMonth(param: string | null): string | null {
  return param && /^\d{4}-(0[1-9]|1[0-2])$/.test(param) ? param : null;
}
