// Data access for the vehicle log (vehicle_assignments). The client is a parameter so it can be tested
// with a fake. company_id, the plate and the creator are set by the database trigger; rows are never
// deleted (void). The table is newer than the generated types: queried untyped.
import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchAllRows } from "@/lib/fetchAllRows";
import type { VehicleAssignment } from "@/domain/vehicles/assignments";

type Db = Pick<SupabaseClient, "from">;

/** The database's own Hebrew message (overlap, permission) when there is one. */
export function errorText(error: unknown, fallback = "השמירה נכשלה. נסו שוב."): string {
  const e = error as { message?: string; hint?: string } | null;
  if (e?.hint === "tiful360:user" && e.message) return e.message;
  if (e?.message && /[\u0590-\u05FF]/.test(e.message)) return e.message;
  return fallback;
}

const fail = (error: unknown) => {
  if (error) throw new Error(errorText(error));
};

export async function listAssignments(db: Db, companyId: string): Promise<VehicleAssignment[]> {
  return fetchAllRows<VehicleAssignment>((from, to) =>
    db.from("vehicle_assignments").select("*").eq("company_id", companyId)
      .order("start_date", { ascending: false }).order("id").range(from, to) as unknown as PromiseLike<{ data: VehicleAssignment[] | null; error: unknown }>);
}

export async function addAssignment(db: Db, row: Record<string, unknown>): Promise<void> {
  const { error } = await db.from("vehicle_assignments").insert({ ...row, source: "manual" });
  fail(error);
}

/** End, correct, void or restore one row. Only these columns; the trigger keeps the rest. */
export async function updateAssignment(
  db: Db,
  id: string,
  patch: Partial<Pick<VehicleAssignment, "start_date" | "end_date" | "kind" | "notes" | "status" | "employee_id">>,
): Promise<void> {
  const allowed = ["start_date", "end_date", "kind", "notes", "status", "employee_id"] as const;
  const clean: Record<string, unknown> = {};
  for (const k of allowed) if (k in patch) clean[k] = patch[k];
  const { error } = await db.from("vehicle_assignments").update(clean).eq("id", id);
  fail(error);
}

/**
 * After a handover or return of a car: its real date and, for a handover, the kind. Moves the rows the
 * asset trigger wrote for today (previous holder's end + new holder's start together). Throws with the
 * database's Hebrew message.
 */
export async function setHandoverDetails(
  db: Pick<SupabaseClient, "rpc">,
  assetId: string,
  date: string,
  kind: VehicleAssignment["kind"] | null,
): Promise<void> {
  const { error } = await db.rpc("set_vehicle_handover_details" as never, { _asset_id: assetId, _date: date, _kind: kind } as never);
  fail(error);
}
