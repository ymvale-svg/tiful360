/** What the monthly report tells payroll after "send to employee": who got the email and who didn't, and why. */
export interface GapsSendResult {
  queued?: number;
  not_sent?: { employee_id?: string; full_name: string; reason: "no_email" | "no_gaps" | "suppressed" | "error"; detail?: string }[];
}

const REASON: Record<string, string> = {
  no_email: "אין כתובת מייל בכרטיס העובד",
  no_gaps: "אין ימים חסרים בתקופה",
  suppressed: "הכתובת חסומה לקבלת מיילים",
  error: "שליחת המייל נכשלה",
};

export function describeGapsSend(res: GapsSendResult | null | undefined): { ok: boolean; title: string; description?: string } {
  const queued = res?.queued ?? 0;
  const missed = res?.not_sent ?? [];
  const lines = missed.map((m) => `${m.full_name || "עובד"} — ${REASON[m.reason] ?? m.reason}${m.reason === "suppressed" && m.detail ? ` (${m.detail})` : ""}`);
  if (!queued) return { ok: false, title: "המייל לא נשלח", description: lines.join("\n") || "לא נמצא למי לשלוח." };
  return {
    ok: !missed.length,
    title: queued === 1 ? "הדוח נשלח במייל" : `הדוח נשלח ל-${queued} עובדים`,
    description: missed.length ? `לא נשלח ל:\n${lines.join("\n")}` : undefined,
  };
}
