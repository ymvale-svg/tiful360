/**
 * The employee's month attendance report for the attendance-gaps email: one row per working day
 * (Sunday–Thursday, without company holidays) with the punches, and the gap days marked so the
 * email paints them yellow. Which days are gaps comes from get_attendance_gaps (the DB source of truth).
 * Pure — imported by the send-attendance-gaps function and by the tests.
 */
export interface ReportPunch { punch_at: string; direction: string }
export interface ReportLeave { request_type: string; start_date: string; end_date: string | null }
export interface ReportDay { date: string; weekday: string; punches: string; note: string; gap: boolean }

const WEEKDAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת']
const LEAVE_LABEL: Record<string, string> = {
  vacation: 'חופשה', sick: 'מחלה', reserve: 'מילואים', personal: 'יום אישי',
  training: 'השתלמות', unpaid: 'חל"ת', other: 'היעדרות',
}
const WORK_DAYS = [0, 1, 2, 3, 4]

const ilDate = (iso: string) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso))
const ilTime = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(iso))
const dmy = (k: string) => k.split('-').reverse().join('/')

/** Calendar days from..to (YYYY-MM-DD, inclusive), as keys; timezone-free. */
function daysBetween(from: string, to: string): string[] {
  const out: string[] = []
  const d = new Date(`${from}T12:00:00Z`)
  const end = new Date(`${to}T12:00:00Z`)
  while (d <= end) { out.push(d.toISOString().slice(0, 10)); d.setUTCDate(d.getUTCDate() + 1) }
  return out
}

export function buildMonthReport(opts: {
  from: string
  to: string
  punches: ReportPunch[]
  leaves: ReportLeave[]
  holidays: Set<string>
  /** gap_date → description of what is missing ("חסרה יציאה", "יום ללא החתמות") */
  gaps: Map<string, string>
}): ReportDay[] {
  const byDay = new Map<string, ReportPunch[]>()
  for (const p of [...opts.punches].sort((a, b) => a.punch_at.localeCompare(b.punch_at))) {
    const k = ilDate(p.punch_at)
    byDay.set(k, [...(byDay.get(k) ?? []), p])
  }
  return daysBetween(opts.from, opts.to)
    .filter((k) => WORK_DAYS.includes(new Date(`${k}T12:00:00Z`).getUTCDay()) && !opts.holidays.has(k))
    .map((k) => {
      const punches = (byDay.get(k) ?? [])
        .map((p) => `${ilTime(p.punch_at)} ${p.direction === 'in' ? 'כניסה' : p.direction === 'out' ? 'יציאה' : ''}`.trim())
        .join(', ')
      const leave = opts.leaves.find((l) => l.start_date.slice(0, 10) <= k && (l.end_date ?? '9999-12-31').slice(0, 10) >= k)
      const gap = opts.gaps.get(k)
      return {
        date: dmy(k),
        weekday: WEEKDAYS[new Date(`${k}T12:00:00Z`).getUTCDay()],
        punches,
        note: gap ?? (leave ? (LEAVE_LABEL[leave.request_type] ?? 'היעדרות') : ''),
        gap: gap !== undefined,
      }
    })
}
