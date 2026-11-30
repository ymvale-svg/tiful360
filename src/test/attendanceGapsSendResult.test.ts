import { describe, it, expect } from "vitest";
import { describeGapsSend } from "@/lib/attendanceGapsSendResult";

describe("describeGapsSend", () => {
  it("nothing sent is reported as a failure with the reason, not as 'sent'", () => {
    expect(describeGapsSend({ queued: 0, not_sent: [{ full_name: "חן שושנה", reason: "no_email" }] })).toEqual({
      ok: false, title: "המייל לא נשלח", description: "חן שושנה — אין כתובת מייל בכרטיס העובד",
    });
    expect(describeGapsSend({ queued: 0 }).ok).toBe(false);
  });
  it("partial send lists who was skipped", () => {
    const r = describeGapsSend({ queued: 2, not_sent: [{ full_name: "דנה", reason: "no_gaps" }] });
    expect(r).toMatchObject({ ok: false, title: "הדוח נשלח ל-2 עובדים" });
    expect(r.description).toContain("דנה — אין ימים חסרים בתקופה");
  });
  it("full success", () => {
    expect(describeGapsSend({ queued: 1, not_sent: [] })).toEqual({ ok: true, title: "הדוח נשלח במייל", description: undefined });
  });
});
