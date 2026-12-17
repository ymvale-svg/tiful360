// The vehicle log (vehicle_assignments, docs/specs/vehicle-assignments-log.md): which car was with which
// employee, from date to date. Pure logic for the "יומן רכבים" tab; the database does the real checks
// (overlap, company, permissions) and the screen shows its Hebrew message.

export type AssignmentKind = "permanent" | "temporary" | "replacement" | "private";
export type AssignmentSource = "handover" | "manual" | "import" | "backfill" | "api";

export interface VehicleAssignment {
  id: string;
  company_id: string;
  asset_id: string | null;
  employee_vehicle_id: string | null;
  license_plate: string;
  employee_id: string;
  kind: AssignmentKind;
  start_date: string;
  end_date: string | null;
  start_unknown: boolean;
  handover_form_id: string | null;
  return_form_id: string | null;
  source: AssignmentSource;
  notes: string | null;
  status: "active" | "void";
  created_by_name: string | null;
  created_at: string;
  updated_at: string;
}

export const KIND_LABEL: Record<AssignmentKind, string> = {
  permanent: "קבוע",
  temporary: "זמני",
  replacement: "חלופי",
  private: "פרטי",
};

export const SOURCE_LABEL: Record<AssignmentSource, string> = {
  handover: "מסירה",
  manual: "הוקלד",
  import: "ייבוא",
  backfill: "השלמה ראשונית",
  api: "ממשק (משימון)",
};

/** Digits of a plate, 7 or 8; null when it is not a plate. */
export function plateDigits(plate: string | null | undefined): string | null {
  const d = String(plate ?? "").replace(/\D/g, "");
  return d.length === 7 || d.length === 8 ? d : null;
}

/** 12-345-67 / 123-45-678. Anything else as it came. */
export function formatPlate(plate: string | null | undefined): string {
  const d = plateDigits(plate);
  if (!d) return String(plate ?? "");
  return d.length === 7 ? `${d.slice(0, 2)}-${d.slice(2, 5)}-${d.slice(5)}` : `${d.slice(0, 3)}-${d.slice(3, 5)}-${d.slice(5)}`;
}

/** DD.MM.YYYY from YYYY-MM-DD; "" for none. */
export function formatDay(day: string | null | undefined): string {
  const m = String(day ?? "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : "";
}

/** Today in Israel, YYYY-MM-DD (the log's days are Israeli days). */
export function israelToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** Whether the row covers that day (both ends inclusive; no end = still). */
export function covers(a: Pick<VehicleAssignment, "start_date" | "end_date" | "status">, day: string): boolean {
  return a.status === "active" && a.start_date <= day && (!a.end_date || a.end_date >= day);
}

/** Who held the car on that day: one, none, or two on a handover day (the caller decides). */
export function holdersOn(rows: VehicleAssignment[], plate: string, day: string): VehicleAssignment[] {
  const d = plateDigits(plate);
  return rows.filter((a) => a.license_plate === d && covers(a, day)).sort((x, y) => x.start_date.localeCompare(y.start_date));
}

export interface VehicleLine {
  plate: string;
  /** the rows of this car, newest first (void last) */
  rows: VehicleAssignment[];
  /** who holds it today (open or covering today), if anyone */
  current: VehicleAssignment | null;
  startUnknown: boolean;
}

/** One line per car (by plate), with its timeline and today's holder. */
export function byVehicle(rows: VehicleAssignment[], today: string): VehicleLine[] {
  const map = new Map<string, VehicleAssignment[]>();
  for (const r of rows) {
    if (!map.has(r.license_plate)) map.set(r.license_plate, []);
    map.get(r.license_plate)!.push(r);
  }
  return [...map.entries()].map(([plate, list]) => {
    const sorted = [...list].sort(newestFirst);
    const current = sorted.filter((a) => covers(a, today)).sort((x, y) => y.start_date.localeCompare(x.start_date))[0] ?? null;
    return { plate, rows: sorted, current, startUnknown: sorted.some((a) => a.status === "active" && a.start_unknown) };
  }).sort((a, b) => a.plate.localeCompare(b.plate));
}

export interface EmployeeLine {
  employeeId: string;
  rows: VehicleAssignment[];
  currentPlates: string[];
}

/** One line per employee, with the cars and periods. */
export function byEmployee(rows: VehicleAssignment[], today: string): EmployeeLine[] {
  const map = new Map<string, VehicleAssignment[]>();
  for (const r of rows) {
    if (!map.has(r.employee_id)) map.set(r.employee_id, []);
    map.get(r.employee_id)!.push(r);
  }
  return [...map.entries()].map(([employeeId, list]) => ({
    employeeId,
    rows: [...list].sort(newestFirst),
    currentPlates: [...new Set(list.filter((a) => covers(a, today)).map((a) => a.license_plate))],
  }));
}

function newestFirst(a: VehicleAssignment, b: VehicleAssignment): number {
  if (a.status !== b.status) return a.status === "void" ? 1 : -1;
  return b.start_date.localeCompare(a.start_date) || b.created_at.localeCompare(a.created_at);
}

/** "01.11.2026 – היום" / "01.11.2026 – 10.11.2026", with "?" for an unknown start. */
export function periodText(a: Pick<VehicleAssignment, "start_date" | "end_date" | "start_unknown">): string {
  const from = `${formatDay(a.start_date)}${a.start_unknown ? " (?)" : ""}`;
  return `${from} – ${a.end_date ? formatDay(a.end_date) : "היום"}`;
}

export interface AssignmentDraft {
  vehicle: string; // "asset:<id>" | "private:<id>"
  employee_id: string;
  kind: AssignmentKind;
  start_date: string;
  end_date: string;
  notes: string;
}

/** Field errors before saving (the database checks the rest: overlap, company). Empty = valid. */
export function draftErrors(d: AssignmentDraft): Partial<Record<keyof AssignmentDraft, string>> {
  const e: Partial<Record<keyof AssignmentDraft, string>> = {};
  if (!/^(asset|private):.+/.test(d.vehicle)) e.vehicle = "בחרו רכב";
  if (!d.employee_id) e.employee_id = "בחרו עובד";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.start_date)) e.start_date = "בחרו תאריך התחלה";
  if (d.end_date && !/^\d{4}-\d{2}-\d{2}$/.test(d.end_date)) e.end_date = "תאריך לא תקין";
  else if (d.end_date && d.start_date && d.end_date < d.start_date) e.end_date = "תאריך הסיום לפני תאריך ההתחלה";
  if (d.notes.length > 500) e.notes = "עד 500 תווים";
  return e;
}

/** The row to insert from a valid draft (company, plate and creator are set by the database). */
export function draftToRow(d: AssignmentDraft): Record<string, unknown> {
  const [type, id] = [d.vehicle.slice(0, d.vehicle.indexOf(":")), d.vehicle.slice(d.vehicle.indexOf(":") + 1)];
  return {
    asset_id: type === "asset" ? id : null,
    employee_vehicle_id: type === "private" ? id : null,
    employee_id: d.employee_id,
    kind: type === "private" ? "private" : d.kind,
    start_date: d.start_date,
    end_date: d.end_date || null,
    notes: d.notes.trim() || null,
  };
}

/** Kinds a handover may set (a private car is never handed over). */
export const HANDOVER_KINDS: AssignmentKind[] = ["permanent", "temporary", "replacement"];

/**
 * Whether the handover screen must tell the log anything beyond what the asset trigger wrote (a
 * permanent car from today): only a different day or, on a handover, a different kind.
 */
export function handoverDetailsNeeded(d: { date: string; kind: AssignmentKind; isReturn: boolean }, today: string): boolean {
  return d.date !== today || (!d.isReturn && d.kind !== "permanent");
}

/** The date field's error: none in the future, at most 90 days back (the database checks the same). */
export function handoverDateError(date: string, today: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return "בחרו תאריך";
  if (date > today) return "התאריך לא יכול להיות בעתיד";
  const back = (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${date}T00:00:00Z`)) / 86400000;
  if (back > 90) return "עד 90 יום אחורה. מסירה ישנה יותר — בלשונית \"יומן רכבים\"";
  return null;
}
