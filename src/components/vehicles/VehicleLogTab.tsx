import { useMemo, useState } from "react";
import { Car, ChevronDown, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { SearchInput } from "@/components/ui/search-input";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormField, focusFirstInvalid } from "@/components/feedback/FormField";
import { StateView } from "@/components/feedback/StateView";
import { useConfirm } from "@/components/feedback/ConfirmDialog";
import { undoToast } from "@/components/feedback/undoToast";
import { useToast } from "@/hooks/use-toast";
import { useAssets, useEmployees } from "@/hooks/useData";
import { useEmployeeVehicles } from "@/hooks/useVehicleSubscriptions";
import { useAddAssignment, useUpdateAssignment, useVehicleAssignments } from "@/hooks/useVehicleAssignments";
import { cn } from "@/lib/utils";
import {
  KIND_LABEL,
  SOURCE_LABEL,
  byEmployee,
  byVehicle,
  draftErrors,
  draftToRow,
  formatPlate,
  israelToday,
  periodText,
  plateDigits,
  type AssignmentDraft,
  type AssignmentKind,
  type VehicleAssignment,
} from "@/domain/vehicles/assignments";

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));
const inputClass = "w-full min-h-10 px-3 bg-card border border-border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary/30";
const KINDS: AssignmentKind[] = ["permanent", "temporary", "replacement"];

type Mode = { type: "add"; plate?: string } | { type: "edit"; row: VehicleAssignment } | { type: "end"; row: VehicleAssignment };

/**
 * "יומן רכבים": which car was with which employee, from date to date (docs/specs/vehicle-assignments-log.md).
 * Handovers fill it by themselves; here a fleet manager adds a temporary or replacement car, ends,
 * corrects or voids a row. The database refuses an overlap and says who holds the car.
 */
export function VehicleLogTab() {
  const { toast } = useToast();
  const confirm = useConfirm();
  const today = israelToday();
  const { data: rows = [], isLoading, error, refetch } = useVehicleAssignments();
  const { data: employees = [] } = useEmployees();
  const { data: assets = [] } = useAssets();
  const { data: privateCars = [] } = useEmployeeVehicles();
  const update = useUpdateAssignment();
  const [view, setView] = useState<"vehicle" | "employee">("vehicle");
  const [q, setQ] = useState("");
  const [onlyUnknown, setOnlyUnknown] = useState(false);
  const [showVoid, setShowVoid] = useState(false);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode | null>(null);

  const nameOf = useMemo(() => {
    const m = new Map((employees as Array<{ id: string; full_name: string }>).map((e) => [e.id, e.full_name]));
    return (id: string) => m.get(id) ?? "עובד לא מוכר";
  }, [employees]);
  const modelOf = useMemo(() => {
    const m = new Map<string, string>();
    for (const a of assets as Array<{ license_plate?: string | null; manufacturer_model?: string | null; asset_name?: string | null }>) {
      const d = plateDigits(a.license_plate);
      if (d) m.set(d, a.manufacturer_model || a.asset_name || "");
    }
    return (plate: string) => m.get(plate) ?? "";
  }, [assets]);

  const visible = rows.filter((r) => showVoid || r.status === "active");
  const needle = q.trim();
  const digits = needle.replace(/\D/g, "");
  const match = (r: VehicleAssignment) => !needle || (digits.length >= 3 && r.license_plate.includes(digits)) || nameOf(r.employee_id).includes(needle);
  const vehicles = byVehicle(visible, today)
    .filter((v) => (!onlyUnknown || v.startUnknown) && (!needle || v.rows.some(match) || modelOf(v.plate).includes(needle)));
  const people = byEmployee(visible, today)
    .filter((p) => (!onlyUnknown || p.rows.some((r) => r.start_unknown && r.status === "active")) && (!needle || p.rows.some(match)))
    .sort((a, b) => nameOf(a.employeeId).localeCompare(nameOf(b.employeeId), "he"));
  const count = view === "vehicle" ? vehicles.length : people.length;

  const voidRow = async (r: VehicleAssignment) => {
    const ok = await confirm({
      title: `לבטל את השיוך של ${formatPlate(r.license_plate)} ל${nameOf(r.employee_id)}?`,
      description: `${periodText(r)}. השורה לא נמחקת: היא מסומנת כמבוטלת ולא נספרת, ואפשר לשחזר אותה.`,
      confirmLabel: "בטל שיוך",
      destructive: true,
    });
    if (!ok) return;
    try {
      await update.mutateAsync({ id: r.id, patch: { status: "void" } });
      undoToast("השיוך בוטל", { onUndo: () => update.mutateAsync({ id: r.id, patch: { status: "active" } }) });
    } catch (e) {
      toast({ title: "השיוך לא בוטל", description: message(e), variant: "destructive" });
    }
  };
  const restore = async (r: VehicleAssignment) => {
    try { await update.mutateAsync({ id: r.id, patch: { status: "active" } }); toast({ title: "השיוך שוחזר" }); }
    catch (e) { toast({ title: "השיוך לא שוחזר", description: message(e), variant: "destructive" }); }
  };

  const timeline = (list: VehicleAssignment[], showWho: "employee" | "plate") => (
    <ol className="divide-y divide-border/60" aria-label="ציר הזמן">
      {list.map((r) => (
        <li key={r.id} className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-sm", r.status === "void" && "opacity-60 line-through decoration-muted-foreground/50")}>
          <span className="font-medium min-w-32">{showWho === "employee" ? nameOf(r.employee_id) : <bdi dir="ltr">{formatPlate(r.license_plate)}</bdi>}</span>
          <span className="tabular-nums">{periodText(r)}</span>
          <span className="rounded-full border border-border px-2 text-xs">{KIND_LABEL[r.kind]}</span>
          <span className="text-xs text-muted-foreground">{SOURCE_LABEL[r.source]}{r.handover_form_id ? " · פרוטוקול חתום" : ""}{r.notes ? ` · ${r.notes}` : ""}</span>
          <span className="ms-auto flex gap-1">
            {r.status === "void" ? (
              <Button size="sm" variant="ghost" onClick={() => void restore(r)}>שחזר</Button>
            ) : (
              <>
                {!r.end_date && <Button size="sm" variant="ghost" onClick={() => setMode({ type: "end", row: r })}>סיום</Button>}
                <Button size="sm" variant="ghost" onClick={() => setMode({ type: "edit", row: r })}>תיקון</Button>
                <Button size="sm" variant="ghost" className="text-destructive" onClick={() => void voidRow(r)}>ביטול</Button>
              </>
            )}
          </span>
        </li>
      ))}
    </ol>
  );

  return (
    <section aria-labelledby="vehicle-log-h" className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="vehicle-log-h" className="text-base font-semibold">יומן רכבים</h2>
          <p className="text-sm text-muted-foreground">איזה רכב היה אצל מי, מתי. מסירה והחזרה נרשמות לבד; כאן מוסיפים רכב זמני או חלופי ומתקנים.</p>
        </div>
        <Button size="sm" onClick={() => setMode({ type: "add" })}><Plus className="w-4 h-4" /> שיוך רכב</Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="תצוגה" className="flex rounded-lg border border-border p-0.5">
          {(["vehicle", "employee"] as const).map((v) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => { setView(v); setOpenKey(null); }}
              className={cn("min-h-9 rounded-md px-3 text-sm", view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted")}>
              {v === "vehicle" ? "לפי רכב" : "לפי עובד"}
            </button>
          ))}
        </div>
        <div className="w-64"><SearchInput size="sm" value={q} onValueChange={setQ} label="חיפוש מספר רכב או עובד" /></div>
        <label className="flex items-center gap-2 text-sm"><Switch checked={onlyUnknown} onCheckedChange={setOnlyUnknown} /> בלי תאריך התחלה ידוע</label>
        <label className="flex items-center gap-2 text-sm"><Switch checked={showVoid} onCheckedChange={setShowVoid} /> כולל מבוטלים</label>
        <span className="ms-auto text-sm text-muted-foreground" aria-live="polite">{count} {view === "vehicle" ? "רכבים" : "עובדים"}</span>
      </div>

      <StateView
        loading={isLoading}
        error={error}
        onRetry={() => void refetch()}
        isEmpty={count === 0}
        label="יומן הרכבים"
        empty={{
          title: rows.length ? "אין תוצאות לסינון הזה" : "היומן ריק",
          description: rows.length ? "נסו חיפוש אחר או הסירו סינון." : "רכב שנמסר לעובד נרשם כאן לבד. אפשר גם להוסיף שיוך ידנית.",
          icon: <Car className="w-6 h-6" />,
        }}
      >
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-sm">
            <caption className="sr-only">יומן רכבים {view === "vehicle" ? "לפי רכב" : "לפי עובד"}</caption>
            <thead>
              <tr className="text-xs text-muted-foreground border-b border-border bg-muted/30">
                {view === "vehicle" ? (
                  <><th scope="col" className="text-start font-medium py-2 px-3">רכב</th><th scope="col" className="text-start font-medium py-2 px-3">דגם</th>
                    <th scope="col" className="text-start font-medium py-2 px-3">אצל מי היום</th><th scope="col" className="text-start font-medium py-2 px-3">מאז</th>
                    <th scope="col" className="text-start font-medium py-2 px-3">שורות</th></>
                ) : (
                  <><th scope="col" className="text-start font-medium py-2 px-3">עובד</th><th scope="col" className="text-start font-medium py-2 px-3">רכב היום</th>
                    <th scope="col" className="text-start font-medium py-2 px-3">שורות</th></>
                )}
              </tr>
            </thead>
            <tbody>
              {view === "vehicle" ? vehicles.flatMap((v) => {
                const key = `v:${v.plate}`;
                const open = openKey === key;
                return [
                  <tr key={key} className="border-b border-border/60">
                    <th scope="row" className="text-start font-medium py-2 px-3">
                      <button type="button" aria-expanded={open} onClick={() => setOpenKey(open ? null : key)} className="inline-flex min-h-9 items-center gap-1 hover:underline">
                        <ChevronDown className={cn("w-4 h-4 transition-transform", open && "rotate-180")} aria-hidden="true" />
                        <bdi dir="ltr">{formatPlate(v.plate)}</bdi>
                      </button>
                    </th>
                    <td className="py-2 px-3 text-muted-foreground">{modelOf(v.plate)}</td>
                    <td className="py-2 px-3">{v.current ? `${nameOf(v.current.employee_id)} · ${KIND_LABEL[v.current.kind]}` : <span className="text-muted-foreground">בלי מחזיק</span>}</td>
                    <td className="py-2 px-3 tabular-nums">{v.current ? periodText(v.current).split(" – ")[0] : ""}</td>
                    <td className="py-2 px-3">{v.rows.length}</td>
                  </tr>,
                  open && (
                    <tr key={`${key}:t`} className="border-b border-border/60 bg-muted/20">
                      <td colSpan={5} className="p-0">
                        {timeline(v.rows, "employee")}
                        <div className="px-3 pb-2"><Button size="sm" variant="outline" onClick={() => setMode({ type: "add", plate: v.plate })}><Plus className="w-4 h-4" /> שיוך לרכב הזה</Button></div>
                      </td>
                    </tr>
                  ),
                ];
              }) : people.flatMap((p) => {
                const key = `e:${p.employeeId}`;
                const open = openKey === key;
                return [
                  <tr key={key} className="border-b border-border/60">
                    <th scope="row" className="text-start font-medium py-2 px-3">
                      <button type="button" aria-expanded={open} onClick={() => setOpenKey(open ? null : key)} className="inline-flex min-h-9 items-center gap-1 hover:underline">
                        <ChevronDown className={cn("w-4 h-4 transition-transform", open && "rotate-180")} aria-hidden="true" />
                        {nameOf(p.employeeId)}
                      </button>
                    </th>
                    <td className="py-2 px-3">{p.currentPlates.length ? p.currentPlates.map((x) => <bdi key={x} dir="ltr" className="me-2">{formatPlate(x)}</bdi>) : <span className="text-muted-foreground">—</span>}</td>
                    <td className="py-2 px-3">{p.rows.length}</td>
                  </tr>,
                  open && (
                    <tr key={`${key}:t`} className="border-b border-border/60 bg-muted/20">
                      <td colSpan={3} className="p-0">{timeline(p.rows, "plate")}</td>
                    </tr>
                  ),
                ];
              })}
            </tbody>
          </table>
        </div>
      </StateView>

      {mode && (
        <AssignmentDialog
          mode={mode}
          onClose={() => setMode(null)}
          employees={employees as Array<{ id: string; full_name: string; status?: string | null }>}
          assets={assets as Array<{ id: string; license_plate?: string | null; manufacturer_model?: string | null; asset_name?: string | null }>}
          privateCars={privateCars}
          nameOf={nameOf}
          today={today}
        />
      )}
    </section>
  );
}

interface DialogProps {
  mode: Mode;
  onClose: () => void;
  employees: Array<{ id: string; full_name: string; status?: string | null }>;
  assets: Array<{ id: string; license_plate?: string | null; manufacturer_model?: string | null; asset_name?: string | null }>;
  privateCars: Array<{ id: string; employee_id: string; license_plate: string }>;
  nameOf: (id: string) => string;
  today: string;
}

/** Add, correct or end one row. The database checks overlap and company and answers in Hebrew. */
function AssignmentDialog({ mode, onClose, employees, assets, privateCars, nameOf, today }: DialogProps) {
  const { toast } = useToast();
  const add = useAddAssignment();
  const update = useUpdateAssignment();
  const row = mode.type === "add" ? null : mode.row;
  const vehicleOptions = useMemo(() => [
    ...assets.filter((a) => plateDigits(a.license_plate)).map((a) => ({
      value: `asset:${a.id}`, digits: plateDigits(a.license_plate)!, label: `${formatPlate(a.license_plate)} · ${a.manufacturer_model || a.asset_name || "רכב חברה"}`,
    })),
    ...privateCars.filter((v) => plateDigits(v.license_plate)).map((v) => ({
      value: `private:${v.id}`, digits: plateDigits(v.license_plate)!, label: `${formatPlate(v.license_plate)} · פרטי של ${nameOf(v.employee_id)}`,
    })),
  ], [assets, privateCars, nameOf]);
  const initialVehicle = mode.type === "add" && mode.plate ? vehicleOptions.find((o) => o.digits === mode.plate)?.value ?? "" : "";
  const [d, setD] = useState<AssignmentDraft>(() => row
    ? { vehicle: row.asset_id ? `asset:${row.asset_id}` : row.employee_vehicle_id ? `private:${row.employee_vehicle_id}` : "asset:-", employee_id: row.employee_id, kind: row.kind,
        start_date: row.start_date, end_date: mode.type === "end" ? today : row.end_date ?? "", notes: row.notes ?? "" }
    : { vehicle: initialVehicle, employee_id: "", kind: "temporary", start_date: today, end_date: "", notes: "" });
  const [errors, setErrors] = useState<ReturnType<typeof draftErrors>>({});
  const set = <K extends keyof AssignmentDraft>(k: K, v: AssignmentDraft[K]) => setD((x) => ({ ...x, [k]: v }));
  const isPrivate = d.vehicle.startsWith("private:");
  const pending = add.isPending || update.isPending;

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const errs = draftErrors(d);
    if (mode.type === "end" && !d.end_date) errs.end_date = "בחרו תאריך סיום";
    setErrors(errs);
    if (Object.keys(errs).length) { focusFirstInvalid(e.currentTarget); return; }
    try {
      if (mode.type === "add") await add.mutateAsync(draftToRow(d));
      else if (mode.type === "end") await update.mutateAsync({ id: mode.row.id, patch: { end_date: d.end_date } });
      else await update.mutateAsync({ id: mode.row.id, patch: { employee_id: d.employee_id, kind: isPrivate ? "private" : d.kind, start_date: d.start_date, end_date: d.end_date || null, notes: d.notes.trim() || null } });
      toast({ title: mode.type === "add" ? "השיוך נרשם" : mode.type === "end" ? "השיוך הסתיים" : "השיוך עודכן" });
      onClose();
    } catch (err) {
      toast({ title: "לא נשמר", description: message(err), variant: "destructive" });
    }
  };

  const title = mode.type === "add" ? "שיוך רכב" : mode.type === "end"
    ? `סיום שיוך — ${formatPlate(mode.row.license_plate)} אצל ${nameOf(mode.row.employee_id)}`
    : `תיקון שיוך — ${formatPlate(mode.row.license_plate)}`;

  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-lg">
        <form onSubmit={(e) => void save(e)} noValidate className="space-y-3">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>
              {mode.type === "end" ? "היום האחרון שהרכב היה אצל העובד (כולל)." : "התאריכים כוללים את שני הקצוות. ביום מסירה שני העובדים רשומים, והחשבונית מאותו יום נבדקת במשימון."}
            </DialogDescription>
          </DialogHeader>
          {mode.type === "add" && (
            <FormField label="רכב" required error={errors.vehicle} hint="רכב חלופי שאינו במערכת — פותחים אותו קודם כנכס בקטגוריית הרכבים">
              <SearchableSelect value={d.vehicle} onChange={(v) => set("vehicle", v)} placeholder="מספר רכב" options={vehicleOptions.map(({ value, label }) => ({ value, label }))} />
            </FormField>
          )}
          {mode.type !== "end" && (
            <FormField label="עובד" required error={errors.employee_id}>
              <SearchableSelect value={d.employee_id} onChange={(v) => set("employee_id", v)} placeholder="עובד"
                options={employees.filter((e) => e.status !== "inactive" || e.id === d.employee_id).map((e) => ({ value: e.id, label: e.full_name }))} />
            </FormField>
          )}
          {mode.type !== "end" && !isPrivate && (
            <FormField label="סוג">
              <select className={inputClass} value={d.kind} onChange={(e) => set("kind", e.target.value as AssignmentKind)}>
                {KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
              </select>
            </FormField>
          )}
          <div className="grid grid-cols-2 gap-3">
            {mode.type !== "end" && (
              <FormField label="מתאריך" required error={errors.start_date}>
                <input type="date" className={inputClass} value={d.start_date} onChange={(e) => set("start_date", e.target.value)} />
              </FormField>
            )}
            <FormField label={mode.type === "end" ? "תאריך סיום" : "עד תאריך"} required={mode.type === "end"} error={errors.end_date} hint={mode.type === "end" ? undefined : "ריק — עד היום"}>
              <input type="date" className={inputClass} value={d.end_date} min={d.start_date} onChange={(e) => set("end_date", e.target.value)} />
            </FormField>
          </div>
          {mode.type !== "end" && (
            <FormField label="הערה" error={errors.notes}>
              <input type="text" className={inputClass} value={d.notes} maxLength={500} onChange={(e) => set("notes", e.target.value)} placeholder="למשל: רכב חלופי — הקבוע במוסך" />
            </FormField>
          )}
          <DialogFooter className="gap-2">
            <Button type="submit" loading={pending} loadingText="שומר…">{mode.type === "end" ? "סיים שיוך" : "שמור"}</Button>
            <Button type="button" variant="outline" onClick={onClose}>ביטול</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
