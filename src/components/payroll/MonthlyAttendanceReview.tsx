import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { useConfirm } from "@/components/feedback/ConfirmDialog";
import { IconButton } from "@/components/feedback/IconButton";
import { LeaveAttachmentLink } from "@/components/LeaveAttachmentLink";
import { undoToast } from "@/components/feedback/undoToast";
import { describeGapsSend, type GapsSendResult } from "@/lib/attendanceGapsSendResult";
import { deletePunch, restorePunch, type PunchClient, type PunchStatus } from "@/lib/punchDelete";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/hooks/useCompany";
import { useAuth } from "@/hooks/useAuth";
import { useCompanyHolidaySet } from "@/hooks/useCompanyHolidays";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronDown, ChevronLeft, Mail, FileDown, Check, X, Save, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { fetchAllRows } from "@/lib/fetchAllRows";
import { minutesToHM } from "@/lib/attendancePairs";
import { attendanceReportMeta } from "@/lib/attendanceReportHtml";
import {
  monthWorkingDays, buildReviewDays, isGapDay, LEAVE_TYPE_LABEL,
  type ReviewDay, type MonthPunch, type ApprovedLeave,
} from "@/lib/attendanceMonth";

const WEEKDAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
const ABSENCE_TYPES = ["vacation", "sick", "reserve", "training", "unpaid", "personal"] as const;
/** Select value for "no absence" — back to the status computed from the punches. */
const NO_ABSENCE = "none";

const fmtDate = (k: string) => { const [y, m, d] = k.split("-"); return `${d}/${m}/${y}`; };
const fmtTime = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit", hour12: false }) : "";
const dow = (k: string) => { const [y, m, d] = k.split("-").map(Number); return WEEKDAYS[new Date(y, m - 1, d).getDay()]; };
const hhmm = (s?: string | null) => (s ? String(s).slice(0, 5) : "");

function monthOptions() {
  const out: string[] = [];
  const now = new Date();
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }
  return out;
}

export function MonthlyAttendanceReview() {
  const { activeCompanyId } = useCompany();
  const { isPayroll, isHR, isSuperAdmin, hasRole } = useAuth() as any;
  const canApprove = isPayroll || isHR || isSuperAdmin || hasRole?.("admin");
  const holidays = useCompanyHolidaySet();
  const { toast } = useToast();
  const qc = useQueryClient();

  const [month, setMonth] = useState(monthOptions()[0]);
  const [open, setOpen] = useState<string | null>(null);
  const [onlyGaps, setOnlyGaps] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const confirm = useConfirm();
  // Day rows ("empId|day") whose time inputs were edited but not saved yet.
  const [dirtyRows, setDirtyRows] = useState<Set<string>>(new Set());
  const markDirty = useCallback((key: string, isDirty: boolean) => {
    setDirtyRows((prev) => {
      if (prev.has(key) === isDirty) return prev;
      const next = new Set(prev);
      if (isDirty) next.add(key); else next.delete(key);
      return next;
    });
  }, []);
  /** Asks before an action that would drop unsaved time edits (collapse, other employee, month). */
  const confirmDiscard = async () => {
    if (!dirtyRows.size) return true;
    const ok = await confirm({
      title: "לבטל שעות שלא נשמרו?",
      description: dirtyRows.size === 1 ? "ביום אחד הוזנו שעות שלא נשמרו." : `ב-${dirtyRows.size} ימים הוזנו שעות שלא נשמרו.`,
      confirmLabel: "בטל את השינויים",
      cancelLabel: "המשך לערוך",
      destructive: true,
    });
    // Rows that unmount (collapse, other month, filtered out) drop their own dirty flag.
    return ok;
  };
  const toggleOpen = async (id: string) => {
    if (!(await confirmDiscard())) return;
    setOpen((cur) => (cur === id ? null : id));
  };
  const changeMonth = async (v: string) => {
    if (v === month || !(await confirmDiscard())) return;
    setMonth(v);
  };

  const [y, m] = month.split("-").map(Number);
  const from = `${month}-01`;
  const to = `${month}-${String(new Date(y, m, 0).getDate()).padStart(2, "0")}`;
  const days = useMemo(() => monthWorkingDays(y, m, holidays), [y, m, holidays]);

  const enabled = !!activeCompanyId;
  const { data: employees = [] } = useQuery({
    queryKey: ["mar-emps", activeCompanyId], enabled,
    queryFn: async () => {
      const { data, error } = await supabase.from("employees")
        .select("id, full_name, employee_code, department, email, tracks_attendance, status")
        .eq("company_id", activeCompanyId!).in("status", ["active", "onboarding", "leaving"]).order("full_name");
      if (error) throw error;
      return (data ?? []).filter((e: any) => e.tracks_attendance !== false);
    },
  });
  const { data: punches = [] } = useQuery({
    queryKey: ["attendance_punches", "mar", activeCompanyId, month], enabled,
    queryFn: async () => {
      const rows = await fetchAllRows((from, to) => supabase.from("attendance_punches")
        .select("id, employee_id, punch_at, direction, status")
        .eq("company_id", activeCompanyId!).neq("status", "rejected")
        .gte("punch_at", new Date(y, m - 1, 1).toISOString()).lt("punch_at", new Date(y, m, 1).toISOString())
        .order("punch_at").order("id").range(from, to));
      return rows as (MonthPunch & { status: PunchStatus })[];
    },
  });
  const { data: leaves = [] } = useQuery({
    queryKey: ["mar-leaves", activeCompanyId, month], enabled,
    queryFn: async () => {
      const { data, error } = await supabase.from("leave_requests")
        .select("employee_id, request_type, start_date, end_date")
        .eq("company_id", activeCompanyId!).eq("status", "approved")
        .lte("start_date", to).or(`end_date.gte.${from},end_date.is.null`);
      if (error) throw error;
      return data ?? [];
    },
  });
  const { data: corrections = [] } = useQuery({
    queryKey: ["attendance-corrections", "mar", activeCompanyId, month], enabled,
    queryFn: async () => {
      const { data, error } = await supabase.from("attendance_corrections")
        .select("id, employee_id, correction_date, requested_check_in, requested_check_out, reason, status, absence_type, attachment_url, initiated_by")
        .eq("company_id", activeCompanyId!).eq("status", "pending")
        .gte("correction_date", from).lte("correction_date", to);
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: reports = [] } = useQuery({
    queryKey: ["attendance-month-reports", activeCompanyId, month], enabled,
    queryFn: async () => {
      const { data, error } = await supabase.from("attendance_month_reports" as any)
        .select("employee_id, status, sent_at, employee_confirmed_at, approved_at")
        .eq("company_id", activeCompanyId!).eq("month", month);
      if (error) throw error;
      return (data ?? []) as any[];
    },
  });
  const reportOf = (id: string) => reports.find((r) => r.employee_id === id);

  const rowsByEmp = useMemo(() => {
    const map = new Map<string, ReviewDay[]>();
    for (const e of employees as any[]) {
      map.set(e.id, buildReviewDays(
        days,
        punches.filter((p) => p.employee_id === e.id),
        (leaves as any[]).filter((l) => l.employee_id === e.id) as ApprovedLeave[],
      ));
    }
    return map;
  }, [employees, punches, leaves, days]);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["attendance_punches"] });
    qc.invalidateQueries({ queryKey: ["mar-leaves"] });
    qc.invalidateQueries({ queryKey: ["attendance-corrections"] });
    qc.invalidateQueries({ queryKey: ["attendance-month-reports"] });
  };

  const upsertReports = async (ids: string[], patch: Record<string, any>) => {
    const { data: { user } } = await supabase.auth.getUser();
    const rows = ids.map((id) => {
      const cur = reportOf(id);
      return { company_id: activeCompanyId!, employee_id: id, month, status: cur?.status ?? "sent", ...patch,
        ...(patch.status === "approved" ? { approved_by: user?.id ?? null } : {}),
        ...(patch.status === "sent" ? { sent_by: user?.id ?? null } : {}) };
    });
    const { error } = await supabase.from("attendance_month_reports" as any).upsert(rows, { onConflict: "employee_id,month" });
    if (error) throw error;
  };

  const approveReports = (ids: string[]) =>
    run(() => upsertReports(ids, { status: "approved", approved_at: new Date().toISOString() }), "הדוח אושר סופית");

  const run = async (fn: () => Promise<void>, ok: string) => {
    setBusy(true);
    try { await fn(); toast({ title: ok }); refresh(); }
    catch (e: any) { toast({ title: "שגיאה", description: e.message, variant: "destructive" }); }
    finally { setBusy(false); }
  };

  const setTime = (emp: any, day: string, dir: "in" | "out", punch: MonthPunch | null, time: string) =>
    run(async () => {
      const [h, mi] = time.split(":").map(Number);
      const [yy, mm, dd] = day.split("-").map(Number);
      const iso = new Date(yy, mm - 1, dd, h, mi).toISOString();
      if (punch) {
        const { error } = await supabase.rpc("admin_edit_punch_time" as any, { _punch_id: punch.id, _new_punch_at: iso });
        if (error) throw error;
      } else {
        const { error } = await supabase.from("attendance_punches").insert({
          company_id: activeCompanyId!, employee_id: emp.id, employee_code_raw: emp.employee_code ?? "",
          punch_at: iso, direction: dir, source: "manual", status: "approved",
        } as any);
        if (error) throw error;
      }
    }, "השעה נשמרה");

  /** Soft-deletes a wrong/duplicate punch (status "rejected"), with undo. */
  const removePunch = async (punch: MonthPunch & { status?: PunchStatus }) => {
    const previous = punch.status ?? "approved";
    const client = supabase as unknown as PunchClient;
    const when = `${fmtDate(new Date(punch.punch_at).toLocaleDateString("en-CA"))} ${fmtTime(punch.punch_at)}`;
    setBusy(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const userId = user?.id ?? null;
      await deletePunch(client, punch.id, userId);
      refresh();
      undoToast("ההחתמה נמחקה", {
        description: when,
        onUndo: async () => { await restorePunch(client, punch.id, previous, userId); refresh(); },
      });
    } catch (e) {
      toast({ title: "שגיאה במחיקת ההחתמה", description: e instanceof Error ? e.message : String(e), variant: "destructive" });
    } finally { setBusy(false); }
  };

  /** Sets (or removes, type null) one day's absence type; atomic split of a longer leave in set_attendance_day_leave. */
  const setDayLeave = async (emp: any, day: string, type: string | null, previous: string | null) => {
    if (type === previous) return;
    const apply = async (t: string | null) => {
      const { error } = await supabase.rpc("set_attendance_day_leave" as any, { _employee_id: emp.id, _day: day, _type: t });
      if (error) throw error;
      refresh();
    };
    setBusy(true);
    try {
      await apply(type);
      undoToast(type ? `סומן: ${LEAVE_TYPE_LABEL[type]}` : "ההיעדרות הוסרה", {
        description: `${emp.full_name} · ${dow(day)} ${fmtDate(day)}`,
        onUndo: () => apply(previous),
      });
    } catch (e) {
      toast({ title: "שגיאה בעדכון היום", description: e instanceof Error ? e.message : String(e), variant: "destructive" });
    } finally { setBusy(false); }
  };

  const review = async (ids: string[], approve: boolean, confirmFirst = false) => {
    if (confirmFirst) {
      const ok = await confirm({
        title: approve ? `לאשר ${ids.length} בקשות תיקון?` : `לדחות ${ids.length} בקשות תיקון?`,
        description: approve
          ? "השעות המבוקשות יוחלו על דוח הנוכחות."
          : "הבקשות יסומנו כנדחו והשעות המקוריות יישארו בדוח.",
        confirmLabel: approve ? "אשר הכול" : "דחה הכול",
        destructive: !approve,
      });
      if (!ok) return;
    }
    return run(async () => {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase.from("attendance_corrections").update({
        status: approve ? "approved" : "rejected", reviewed_by: user?.id ?? null, reviewed_at: new Date().toISOString(),
      }).in("id", ids);
      if (error) throw error;
    }, approve ? "הבקשות אושרו" : "הבקשות נדחו");
  };

  const sendEmail = async (ids: string[]) => {
    const names = (employees as any[]).filter((e) => ids.includes(e.id)).map((e) => e.full_name);
    const ok = await confirm({
      title: ids.length === 1 ? `לשלוח את דוח הנוכחות ל${names[0] ?? "העובד"}?` : `לשלוח את דוח הנוכחות ל-${ids.length} עובדים?`,
      description: `יישלח מייל עם החוסרים של ${month.split("-").reverse().join("/")}, והדוח יסומן "נשלח לעובד".`,
      confirmLabel: ids.length === 1 ? "שלח מייל" : `שלח ${ids.length} מיילים`,
    });
    if (!ok) return;
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("send-attendance-gaps", {
        body: { company_id: activeCompanyId, from, to, employee_ids: ids, request_id: crypto.randomUUID() },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      const res = data as GapsSendResult;
      // Mark "sent to employee" only for those who actually got the email.
      const missed = new Set((res.not_sent ?? []).map((m) => m.employee_id));
      const sentIds = ids.filter((id) => !missed.has(id) && reportOf(id)?.status !== "approved");
      if ((res.queued ?? 0) > 0 && sentIds.length) await upsertReports(sentIds, { status: "sent", sent_at: new Date().toISOString() });
      const msg = describeGapsSend(res);
      toast({ title: msg.title, description: msg.description, variant: msg.ok ? undefined : "destructive",
        ...(msg.description ? { className: "whitespace-pre-line" } : {}) });
      refresh();
    } catch (e) {
      toast({ title: "שליחת המייל נכשלה", description: e instanceof Error ? e.message : String(e), variant: "destructive" });
    } finally { setBusy(false); }
  };

  const exportPdf = (ids: string[]) => {
    const w = window.open("", "_blank");
    if (!w) return;
    const emps = (employees as any[]).filter((e) => ids.includes(e.id));
    const pages = emps.map((e) => {
      const rows = rowsByEmp.get(e.id) ?? [];
      const gaps = rows.filter(isGapDay).length;
      const abs = rows.filter((r) => r.status === "leave").length;
      const tr = rows.map((r) => `<tr class="${isGapDay(r) ? "gap" : ""}"><td>${fmtDate(r.day)}</td><td>${dow(r.day)}</td>
        <td>${r.pairs.map((x) => fmtTime(x.in?.punch_at) || "—").join("<br>")}</td><td>${r.pairs.map((x) => fmtTime(x.out?.punch_at) || "—").join("<br>")}</td>
        <td>${r.workedMinutes ? minutesToHM(r.workedMinutes) : ""}</td>
        <td>${r.leave ?? (r.status === "missing" ? "לא החתים" : r.status === "partial" ? "חסרה החתמה" : "")}</td></tr>`).join("");
      return `<section><h1>דוח נוכחות – ${month.split("-").reverse().join("/")}</h1>
        <div class="meta">${attendanceReportMeta(e)}</div>
        <div class="meta">ימי עבודה: ${rows.length} · היעדרויות: ${abs} · ימים חסרים: ${gaps}</div>
        <table><thead><tr><th>תאריך</th><th>יום</th><th>כניסה</th><th>יציאה</th><th>שעות</th><th>הערה</th></tr></thead><tbody>${tr}</tbody></table></section>`;
    }).join("");
    w.document.write(`<html dir="rtl" lang="he"><head><title>דוח נוכחות ${month}</title><style>
      body{font-family:Arial,sans-serif;margin:0} section{page-break-after:always;padding:16px}
      h1{text-align:center;font-size:20px} .meta{margin:4px 0;font-size:13px}
      table{width:100%;border-collapse:collapse;margin-top:10px;font-size:12px} th,td{border:1px solid #ccc;padding:4px 6px;text-align:right}
      th{background:#eef} tr.gap td{background:#fff36b} @page{size:A4;margin:12mm}
      *{-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body>${pages}</body></html>`);
    w.document.close();
    setTimeout(() => w.print(), 300);
  };

  const allIds = (employees as any[]).map((e) => e.id);
  const selIds = [...selected];
  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  return (
    <Card dir="rtl">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle className="text-base">דוח נוכחות חודשי – בדיקה ותיקון</CardTitle>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={month} onValueChange={(v) => { void changeMonth(v); }}>
            <SelectTrigger className="w-36" aria-label="חודש הדוח"><SelectValue /></SelectTrigger>
            <SelectContent>{monthOptions().map((o) => <SelectItem key={o} value={o}>{o.split("-").reverse().join("/")}</SelectItem>)}</SelectContent>
          </Select>
          <Button size="sm" variant="outline" disabled={!selIds.length || busy} onClick={() => { void sendEmail(selIds); }}>
            <Mail className="w-4 h-4 ml-1" />שלח במייל למסומנים ({selIds.length})
          </Button>
          <Button size="sm" variant="outline" onClick={() => exportPdf(selIds.length ? selIds : allIds)}>
            <FileDown className="w-4 h-4 ml-1" />ייצוא PDF {selIds.length ? "למסומנים" : "לכולם"}
          </Button>
          {canApprove && <Button size="sm" disabled={!selIds.length || busy} onClick={() => approveReports(selIds)}>
            <Check className="w-4 h-4 ml-1" />אשר דוח למסומנים
          </Button>}
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
        <table className="w-full min-w-[48rem] text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="p-2 w-8"><Checkbox aria-label="סמן הכול" checked={selIds.length > 0 && selIds.length === allIds.length}
                onCheckedChange={(v) => setSelected(v ? new Set(allIds) : new Set())} /></th>
              <th className="p-2 text-right">עובד</th><th className="p-2 text-right">מספר</th>
              <th className="p-2 text-right">ימים חסרים</th><th className="p-2 text-right">היעדרויות</th><th className="p-2 text-right">בקשות תיקון</th><th className="p-2 text-right">מצב הדוח</th>
            </tr>
          </thead>
          <tbody>
            {(employees as any[]).map((e) => {
              const rows = rowsByEmp.get(e.id) ?? [];
              const gaps = rows.filter(isGapDay).length;
              const pend = (corrections as any[]).filter((c) => c.employee_id === e.id);
              const isOpen = open === e.id;
              const shown = onlyGaps ? rows.filter((r) => isGapDay(r) || pend.some((c) => c.correction_date === r.day)) : rows;
              return (
                <Fragment key={e.id}>
                  <tr className={cn("border-t cursor-pointer hover:bg-muted/30", isOpen && "bg-muted/40")} onClick={() => { void toggleOpen(e.id); }}>
                    <td className="p-2" onClick={(ev) => ev.stopPropagation()}>
                      <Checkbox aria-label={`סמן ${e.full_name}`} checked={selected.has(e.id)} onCheckedChange={() => toggle(e.id)} />
                    </td>
                    <td className="p-2 font-medium">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={`mar-days-${e.id}`}
                        onClick={(ev) => { ev.stopPropagation(); void toggleOpen(e.id); }}
                        className="inline-flex items-center gap-1 min-h-10 text-right rounded-md hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {isOpen ? <ChevronDown className="w-4 h-4" aria-hidden="true" /> : <ChevronLeft className="w-4 h-4" aria-hidden="true" />}
                        {e.full_name}
                        <span className="sr-only">{isOpen ? " — סגור פירוט ימים" : " — הצג פירוט ימים"}</span>
                      </button>
                    </td>
                    <td className="p-2">{e.employee_code ?? "—"}</td>
                    <td className="p-2">{gaps ? <Badge variant="destructive">{gaps}</Badge> : <Badge variant="secondary">0</Badge>}</td>
                    <td className="p-2">{rows.filter((r) => r.status === "leave").length}</td>
                    <td className="p-2">{pend.length ? <Badge>{pend.length} ממתינות</Badge> : "—"}</td>
                    <td className="p-2"><ReportStatus status={pend.length && reportOf(e.id)?.status !== "approved" ? "pending" : reportOf(e.id)?.status} /></td>
                  </tr>
                  {isOpen && (
                    <tr id={`mar-days-${e.id}`}><td colSpan={7} className="p-3 bg-muted/20">
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <label className="flex items-center gap-1 text-sm min-h-10"><Checkbox checked={onlyGaps} onCheckedChange={async (v) => { if (await confirmDiscard()) setOnlyGaps(!!v); }} />רק חוסרים</label>
                        <Button size="sm" variant="outline" disabled={busy} onClick={() => { void sendEmail([e.id]); }}><Mail className="w-4 h-4 ml-1" />שלח לעובד במייל</Button>
                        <Button size="sm" variant="outline" onClick={() => exportPdf([e.id])}><FileDown className="w-4 h-4 ml-1" />PDF</Button>
                        {canApprove && reportOf(e.id)?.status !== "approved" && (
                          <Button size="sm" variant="secondary" disabled={busy || pend.length > 0} title={pend.length ? "יש בקשות תיקון ממתינות" : undefined}
                            onClick={() => approveReports([e.id])}><Check className="w-4 h-4 ml-1" />אשר דוח</Button>
                        )}
                        {canApprove && pend.length > 0 && <>
                          <Button size="sm" disabled={busy} onClick={() => { void review(pend.map((c) => c.id), true, true); }}><Check className="w-4 h-4 ml-1" />אשר את כל הבקשות</Button>
                          <Button size="sm" variant="outline" disabled={busy} onClick={() => { void review(pend.map((c) => c.id), false, true); }}><X className="w-4 h-4 ml-1" />דחה הכול</Button>
                        </>}
                      </div>
                      <div className="overflow-x-auto">
                      <table className="w-full min-w-[40rem] text-sm bg-card rounded">
                        <thead><tr className="text-muted-foreground"><th className="p-1 text-right">תאריך</th><th className="p-1 text-right">יום</th>
                          <th className="p-1 text-right">כניסה</th><th className="p-1 text-right">יציאה</th><th className="p-1 text-right">שעות</th><th className="p-1 text-right">מצב / סיבה</th><th className="p-1 text-right">פעולות</th></tr></thead>
                        <tbody>
                          {shown.map((r) => (
                            <DayRow key={r.day} r={r} emp={e} pending={pend.filter((c) => c.correction_date === r.day)}
                              busy={busy} canApprove={canApprove} onTime={setTime} onDelete={removePunch} onLeave={setDayLeave} onReview={review} onDirty={markDirty} />
                          ))}
                          {!shown.length && <tr><td colSpan={7} className="p-3 text-center text-muted-foreground">אין חוסרים החודש</td></tr>}
                        </tbody>
                      </table>
                      </div>
                    </td></tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
        </div>
      </CardContent>
    </Card>
  );
}

const STATUS_LABEL: Record<string, string> = {
  sent: "נשלח לעובד", employee_confirmed: "העובד אישר", pending: "ממתין לבקשות תיקון", approved: "אושר סופית",
};
function ReportStatus({ status }: { status?: string }) {
  if (!status) return <span className="text-muted-foreground">לא נשלח</span>;
  return <Badge variant={status === "approved" ? "default" : "secondary"}>{STATUS_LABEL[status] ?? status}</Badge>;
}

function DayRow({ r, emp, pending, busy, canApprove, onTime, onDelete, onLeave, onReview, onDirty }: any) {
  const day = r as ReviewDay;
  // כל זוג כניסה/יציאה מקבל שורה משלו תחת אותו תאריך.
  const basePairs = day.pairs.length ? day.pairs : [{ in: null, out: null }];
  const initial = () => basePairs.map((p) => ({ in: fmtTime(p.in?.punch_at), out: fmtTime(p.out?.punch_at) }));
  const [vals, setVals] = useState(initial);
  const baseKey = basePairs.map((p) => `${p.in?.id}-${p.in?.punch_at}-${p.out?.id}-${p.out?.punch_at}`).join("|");
  useEffect(() => { setVals(initial()); }, [baseKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const gap = isGapDay(r);
  const changed = vals.some((v, i) => v.in !== fmtTime(basePairs[i]?.in?.punch_at) || v.out !== fmtTime(basePairs[i]?.out?.punch_at));
  const dirtyKey = `${emp.id}|${r.day}`;
  useEffect(() => { onDirty?.(dirtyKey, changed); }, [changed, dirtyKey, onDirty]);
  useEffect(() => () => onDirty?.(dirtyKey, false), [dirtyKey, onDirty]);
  const save = async () => {
    for (let i = 0; i < vals.length; i++) {
      const p = basePairs[i];
      if (vals[i].in && vals[i].in !== fmtTime(p?.in?.punch_at)) await onTime(emp, r.day, "in", p?.in ?? null, vals[i].in);
      if (vals[i].out && vals[i].out !== fmtTime(p?.out?.punch_at)) await onTime(emp, r.day, "out", p?.out ?? null, vals[i].out);
    }
  };
  const setVal = (i: number, k: "in" | "out", v: string) => setVals((cur) => cur.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  return (
    <>
      {vals.map((v, i) => (
        <tr key={`${basePairs[i]?.in?.id ?? "missing-in"}-${basePairs[i]?.out?.id ?? "missing-out"}-${i}`}
          className={cn("border-t align-top", gap && "bg-destructive/15")}>
          <td className="p-1">{fmtDate(r.day)}</td>
          <td className="p-1">{dow(r.day)}</td>
          <td className="p-1"><div className="flex items-center gap-1">
            <Input type="time" className="h-10 w-32" value={v.in}
              onChange={(e) => setVal(i, "in", e.target.value)}
              aria-label={`כניסה ${vals.length > 1 ? `${i + 1} ` : ""}${fmtDate(r.day)}`} />
            {basePairs[i]?.in && (
              <IconButton label={`מחק כניסה ${fmtTime(basePairs[i].in.punch_at)} ${fmtDate(r.day)}`} size="icon-touch"
                disabled={busy || changed} onClick={() => onDelete(basePairs[i].in)}>
                <Trash2 className="w-4 h-4" />
              </IconButton>
            )}
          </div></td>
          <td className="p-1"><div className="flex items-center gap-1">
            <Input type="time" className="h-10 w-32" value={v.out}
              onChange={(e) => setVal(i, "out", e.target.value)}
              aria-label={`יציאה ${vals.length > 1 ? `${i + 1} ` : ""}${fmtDate(r.day)}`} />
            {basePairs[i]?.out && (
              <IconButton label={`מחק יציאה ${fmtTime(basePairs[i].out.punch_at)} ${fmtDate(r.day)}`} size="icon-touch"
                disabled={busy || changed} onClick={() => onDelete(basePairs[i].out)}>
                <Trash2 className="w-4 h-4" />
              </IconButton>
            )}
          </div></td>
          {i === 0 && (
            <>
              <td rowSpan={vals.length} className="p-1 whitespace-nowrap align-top">
                {day.workedMinutes ? minutesToHM(day.workedMinutes) : "—"}
                {day.breakMinutes > 0 && <div className="text-xs text-muted-foreground">הפסקות {minutesToHM(day.breakMinutes)}</div>}
              </td>
              <td rowSpan={vals.length} className="p-1 align-top">
                {r.status === "ok" ? <span className="text-muted-foreground">תקין</span> : (
                  <Select value={day.leaveType ?? ""} onValueChange={(v) => { void onLeave(emp, r.day, v === NO_ABSENCE ? null : v, day.leaveType); }}>
                    <SelectTrigger disabled={busy}
                      className={cn("h-10 w-36", !day.leaveType && "text-destructive font-medium border-destructive/50")}
                      aria-label={`מצב ${dow(r.day)} ${fmtDate(r.day)}`}>
                      <SelectValue placeholder={r.status === "missing" ? "לא החתים" : "חסרה החתמה"} />
                    </SelectTrigger>
                    <SelectContent>
                      {ABSENCE_TYPES.map((t) => <SelectItem key={t} value={t}>{LEAVE_TYPE_LABEL[t]}</SelectItem>)}
                      {/* a leave type outside the list (e.g. "other") still shows as the current value */}
                      {day.leaveType && !(ABSENCE_TYPES as readonly string[]).includes(day.leaveType) && (
                        <SelectItem value={day.leaveType}>{r.leave}</SelectItem>
                      )}
                      {day.leaveType && <SelectItem value={NO_ABSENCE}>{day.pairs.length ? "בטל היעדרות — חסרה החתמה" : "בטל היעדרות — לא החתים"}</SelectItem>}
                    </SelectContent>
                  </Select>
                )}
              </td>
              <td rowSpan={vals.length} className="p-1 align-top">
                <div className="flex items-center gap-1">
                  {changed && <Button size="sm" disabled={busy} onClick={save}><Save className="w-4 h-4 ml-1" />שמור</Button>}
                </div>
              </td>
            </>
          )}
        </tr>
      ))}
      {pending.map((c: any) => (
        <tr key={c.id} className="bg-primary/5">
          <td colSpan={6} className="p-1 text-xs">
            <b>{c.initiated_by === "gap_form" ? "תשובת העובד:" : "בקשת תיקון:"}</b>{" "}
            {c.absence_type
              ? <>{LEAVE_TYPE_LABEL[c.absence_type] ?? c.absence_type}{c.attachment_url && <> · <LeaveAttachmentLink value={c.attachment_url} className="underline text-primary">אישור מחלה 📎</LeaveAttachmentLink></>}</>
              : <>כניסה {hhmm(c.requested_check_in) || "—"} · יציאה {hhmm(c.requested_check_out) || "—"}</>}
            {" "}· נימוק: {c.reason ?? "—"}
          </td>
          <td className="p-1">
            {canApprove && <div className="flex gap-1">
              <Button size="sm" disabled={busy} onClick={() => onReview([c.id], true)}><Check className="w-4 h-4" />אשר</Button>
              <Button size="sm" variant="outline" disabled={busy} onClick={() => onReview([c.id], false)}><X className="w-4 h-4" />דחה</Button>
            </div>}
          </td>
        </tr>
      ))}
    </>
  );
}
