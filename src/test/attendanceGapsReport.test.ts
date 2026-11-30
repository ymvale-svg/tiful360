import { describe, it, expect } from "vitest";
import { buildMonthReport } from "../../supabase/functions/_shared/attendance-gaps-report";

describe("buildMonthReport (attendance-gaps email)", () => {
  const report = buildMonthReport({
    from: "2026-11-01",
    to: "2026-11-07",
    punches: [
      { punch_at: "2026-11-01T05:57:00Z", direction: "in" }, // 07:57 Israel
      { punch_at: "2026-11-02T06:06:00Z", direction: "in" },
      { punch_at: "2026-11-02T13:26:00Z", direction: "out" },
    ],
    leaves: [{ request_type: "sick", start_date: "2026-11-04", end_date: "2026-11-05" }],
    holidays: new Set(["2026-11-03"]),
    gaps: new Map([["2026-11-01", "חסרה יציאה"]]),
  });

  it("lists working days only (no Friday/Saturday, no company holiday)", () => {
    expect(report.map((d) => d.date)).toEqual(["01/11/2026", "02/11/2026", "04/11/2026", "05/11/2026"]);
  });

  it("marks the gap days and shows punches in Israel time", () => {
    expect(report[0]).toMatchObject({ weekday: "ראשון", punches: "07:57 כניסה", note: "חסרה יציאה", gap: true });
    expect(report[1]).toMatchObject({ punches: "08:06 כניסה, 15:26 יציאה", note: "", gap: false });
  });

  it("shows the approved absence on its days", () => {
    expect(report[2]).toMatchObject({ note: "מחלה", gap: false });
  });
});
