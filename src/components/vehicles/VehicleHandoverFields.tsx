import { CalendarDays } from "lucide-react";
import { FormField } from "@/components/feedback/FormField";
import { HANDOVER_KINDS, KIND_LABEL, handoverDateError, type AssignmentKind } from "@/domain/vehicles/assignments";

const inputClass = "w-full min-h-10 px-3 bg-card border border-border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary/30";

interface Props {
  isReturn: boolean;
  kind: AssignmentKind;
  onKindChange: (k: AssignmentKind) => void;
  date: string;
  onDateChange: (d: string) => void;
  today: string;
}

/**
 * The two vehicle-log fields of a car's handover / return (docs/specs/vehicle-assignments-log.md §3.2):
 * kind (handover only) and the real date, default today. They feed the vehicle log, which splits toll and
 * parking invoices per employee in Mesimon.
 */
export function VehicleHandoverFields({ isReturn, kind, onKindChange, date, onDateChange, today }: Props) {
  const dateError = handoverDateError(date, today);
  return (
    <div className="rounded-lg border p-3 space-y-2">
      <div className="text-sm font-medium flex items-center gap-1.5">
        <CalendarDays className="w-4 h-4 text-primary" aria-hidden="true" /> יומן רכבים
      </div>
      <div className={isReturn ? "" : "grid grid-cols-2 gap-3"}>
        {!isReturn && (
          <FormField label="סוג">
            <select className={inputClass} value={kind} onChange={(e) => onKindChange(e.target.value as AssignmentKind)}>
              {HANDOVER_KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
            </select>
          </FormField>
        )}
        <FormField label={isReturn ? "תאריך ההחזרה" : "תאריך המסירה"} error={dateError}
          hint={date === today ? "היום. מסירה שנרשמת באיחור — בחרו את התאריך האמיתי" : undefined}>
          <input type="date" className={inputClass} value={date} max={today} onChange={(e) => onDateChange(e.target.value)} />
        </FormField>
      </div>
    </div>
  );
}
