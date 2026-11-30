import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCompanyHolidaySet } from "@/hooks/useCompanyHolidays";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { FileDrop } from "@/components/feedback/FileDrop";
import { StateView } from "@/components/feedback/StateView";
import { CheckCircle2, Send } from "lucide-react";
import { cn } from "@/lib/utils";
import { uploadFile } from "@/lib/uploadWithProgress";
import { LEAVE_ATTACHMENTS_BUCKET } from "@/lib/leaveAttachmentPath";
import { buildReviewDays, isGapDay, monthWorkingDays, type MonthPunch, type ApprovedLeave } from "@/lib/attendanceMonth";
import {
  GAP_ANSWER_LABEL, gapAnswerError, gapAnswerToCorrection,
  type GapAnswer, type GapAnswerKind,
} from "@/lib/attendanceGapForm";

const WEEKDAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
const KINDS: GapAnswerKind[] = ["hours", "sick", "vacation"];
const fmtDate = (k: string) => k.split("-").reverse().join("/");
const dow = (k: string) => { const [y, m, d] = k.split("-").map(Number); return WEEKDAYS[new Date(y, m - 1, d).getDay()]; };
const fmtTime = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit", hour12: false }) : "";

interface Props {
  employee: { id: string; company_id: string; direct_manager_id?: string | null };
  /** YYYY-MM from the email link */
  month: string;
  onDone: () => void;
}

/** Form opened from the attendance-gaps email: one answer per missing day, sent to payroll for approval. */
export function AttendanceGapForm({ employee, month, onDone }: Props) {
  const holidays = useCompanyHolidaySet();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [y, m] = month.split("-").map(Number);
  const from = `${month}-01`;
  const to = `${month}-${String(new Date(y, m, 0).getDate()).padStart(2, "0")}`;

  const data = useQuery({
    queryKey: ["gap-form", employee.id, month],
    queryFn: async () => {
      const [punches, leaves, corrections] = await Promise.all([
        supabase.from("attendance_punches").select("id, employee_id, punch_at, direction")
          .eq("employee_id", employee.id).neq("status", "rejected")
          .gte("punch_at", new Date(y, m - 1, 1).toISOString()).lt("punch_at", new Date(y, m, 1).toISOString())
          .order("punch_at").order("id"),
        supabase.from("leave_requests").select("start_date, end_date, request_type")
          .eq("employee_id", employee.id).eq("status", "approved")
          .lte("start_date", to).or(`end_date.gte.${from},end_date.is.null`),
        supabase.from("attendance_corrections").select("correction_date, status, applied_at")
          .eq("employee_id", employee.id).gte("correction_date", from).lte("correction_date", to),
      ]);
      for (const r of [punches, leaves, corrections]) if (r.error) throw r.error;
      return {
        punches: (punches.data ?? []) as MonthPunch[],
        leaves: (leaves.data ?? []) as ApprovedLeave[],
        // a day already answered and waiting for payroll is not asked again
        waiting: new Set((corrections.data ?? []).filter((c) => c.status === "pending").map((c) => c.correction_date)),
      };
    },
  });

  const gapDays = useMemo(() => {
    if (!data.data) return [];
    return buildReviewDays(monthWorkingDays(y, m, holidays), data.data.punches, data.data.leaves)
      .filter((d) => isGapDay(d) && !data.data!.waiting.has(d.day));
  }, [data.data, y, m, holidays]);

  const [answers, setAnswers] = useState<Record<string, GapAnswer>>({});
  const [files, setFiles] = useState<Record<string, File>>({});
  const [showErrors, setShowErrors] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(0);

  const answerOf = (day: string): GapAnswer =>
    answers[day] ?? { day, kind: null, checkIn: "", checkOut: "", hasFile: !!files[day], note: "" };
  const patch = (day: string, p: Partial<GapAnswer>) =>
    setAnswers((cur) => ({ ...cur, [day]: { ...answerOf(day), ...p } }));

  const chosen = gapDays.map((d) => ({ ...answerOf(d.day), hasFile: !!files[d.day] })).filter((a) => a.kind);
  const errors = chosen.map((a) => [a.day, gapAnswerError(a)] as const).filter(([, e]) => e);

  const submit = async () => {
    if (!chosen.length) return;
    if (errors.length) { setShowErrors(true); return; }
    setBusy(true);
    try {
      const rows = [];
      for (const a of chosen) {
        let attachmentPath: string | null = null;
        const file = files[a.day];
        if (a.kind === "sick" && file) {
          const ext = file.name.split(".").pop() || "bin";
          attachmentPath = `${employee.id}/${crypto.randomUUID()}.${ext}`;
          const { error } = await uploadFile(LEAVE_ATTACHMENTS_BUCKET, attachmentPath, file, { upsert: false });
          if (error) throw error;
        }
        rows.push(gapAnswerToCorrection(a, {
          companyId: employee.company_id, employeeId: employee.id,
          managerId: employee.direct_manager_id ?? null, attachmentPath,
        }));
      }
      const { error } = await supabase.from("attendance_corrections").insert(rows);
      if (error) throw error;
      setSent(rows.length);
      setAnswers({}); setFiles({}); setShowErrors(false);
      qc.invalidateQueries({ queryKey: ["gap-form"] });
      qc.invalidateQueries({ queryKey: ["my-attendance-corrections"] });
    } catch (e) {
      toast({ title: "השליחה נכשלה", description: e instanceof Error ? e.message : String(e), variant: "destructive" });
    } finally { setBusy(false); }
  };

  return (
    <Card dir="rtl" className="border-primary/40">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">השלמת חוסרים בנוכחות — {month.split("-").reverse().join("/")}</CardTitle>
        <p className="text-sm text-muted-foreground">
          לכל יום חסר בחר/י: השלמת שעות כניסה ויציאה, מחלה (עם אישור מחלה) או חופשה. התשובות יעברו לאישור מחלקת השכר.
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        {sent > 0 && (
          <div role="status" className="flex items-center gap-2 rounded-md bg-primary/10 p-3 text-sm">
            <CheckCircle2 className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            {sent === 1 ? "התשובה נשלחה לאישור מחלקת השכר." : `${sent} תשובות נשלחו לאישור מחלקת השכר.`}
          </div>
        )}
        <StateView
          loading={data.isLoading}
          error={data.error}
          onRetry={() => { void data.refetch(); }}
          label="הימים החסרים"
          isEmpty={gapDays.length === 0}
          empty={{ title: "אין ימים חסרים לטיפול", description: "כל הימים בחודש תקינים או ממתינים לאישור.", action: <Button variant="outline" onClick={onDone}>סגור</Button> }}
        >
          <ul className="space-y-3">
            {gapDays.map((d) => {
              const a = { ...answerOf(d.day), hasFile: !!files[d.day] };
              const err = showErrors && a.kind ? gapAnswerError(a) : null;
              const existing = d.pairs.flatMap((p) => [
                p.in ? `כניסה ${fmtTime(p.in.punch_at)}` : null,
                p.out ? `יציאה ${fmtTime(p.out.punch_at)}` : null,
              ]).filter(Boolean).join(" · ");
              return (
                <li key={d.day} className={cn("rounded-md border p-3 space-y-2", err && "border-destructive")}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-medium">יום {dow(d.day)} {fmtDate(d.day)}</span>
                    <span className="text-xs text-destructive">
                      {d.status === "missing" ? "לא החתמת ביום זה" : `חסרה החתמה${existing ? ` (קיים: ${existing})` : ""}`}
                    </span>
                  </div>
                  <ToggleGroup type="single" value={a.kind ?? ""} className="justify-start flex-wrap"
                    aria-label={`מה היה ביום ${fmtDate(d.day)}`}
                    onValueChange={(v) => patch(d.day, { kind: (v || null) as GapAnswerKind | null })}>
                    {KINDS.map((k) => (
                      <ToggleGroupItem key={k} value={k} variant="outline" className="min-h-10">{GAP_ANSWER_LABEL[k]}</ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                  {a.kind === "hours" && (
                    <div className="flex flex-wrap gap-3">
                      <div className="text-sm space-y-1">
                        <label htmlFor={`gap-in-${d.day}`} className="block text-muted-foreground">שעת כניסה</label>
                        <Input id={`gap-in-${d.day}`} type="time" className="h-10 w-32" value={a.checkIn} onChange={(e) => patch(d.day, { checkIn: e.target.value })} />
                      </div>
                      <div className="text-sm space-y-1">
                        <label htmlFor={`gap-out-${d.day}`} className="block text-muted-foreground">שעת יציאה</label>
                        <Input id={`gap-out-${d.day}`} type="time" className="h-10 w-32" value={a.checkOut} onChange={(e) => patch(d.day, { checkOut: e.target.value })} />
                      </div>
                    </div>
                  )}
                  {a.kind === "sick" && (
                    files[d.day] ? (
                      <div className="flex items-center gap-2 text-sm">
                        <span className="truncate">📎 {files[d.day].name}</span>
                        <Button size="sm" variant="ghost" onClick={() => setFiles((cur) => { const n = { ...cur }; delete n[d.day]; return n; })}>החלף</Button>
                      </div>
                    ) : (
                      <FileDrop accept="image/*,application/pdf" title="צירוף אישור מחלה" hint="תמונה או PDF"
                        onFiles={(fs) => { if (fs[0]) setFiles((cur) => ({ ...cur, [d.day]: fs[0] })); }} />
                    )
                  )}
                  {a.kind && (
                    <Input placeholder="הערה (לא חובה)" className="h-10" value={a.note}
                      aria-label={`הערה ליום ${fmtDate(d.day)}`} onChange={(e) => patch(d.day, { note: e.target.value })} />
                  )}
                  {err && <p className="text-sm text-destructive" role="alert">{err}</p>}
                </li>
              );
            })}
          </ul>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button disabled={busy || !chosen.length} onClick={() => { void submit(); }}>
              <Send className="w-4 h-4 ml-1" />
              {chosen.length ? `שליחה לאישור (${chosen.length})` : "שליחה לאישור"}
            </Button>
            <Button variant="ghost" disabled={busy} onClick={onDone}>סגור</Button>
            {chosen.length > 0 && chosen.length < gapDays.length && (
              <span className="text-xs text-muted-foreground">אפשר לשלוח חלק עכשיו ולהשלים את השאר אחר כך.</span>
            )}
          </div>
        </StateView>
      </CardContent>
    </Card>
  );
}
