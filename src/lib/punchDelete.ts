/**
 * Deleting a punch from the attendance screens is a soft delete: the punch is marked "rejected"
 * (every attendance read already skips rejected punches) and stamped with who removed it, so it can be
 * restored with undo and stays in the record for audit.
 */
export type PunchStatus = "pending" | "approved" | "rejected";

interface PunchTable {
  update(patch: Record<string, unknown>): { eq(col: string, val: string): PromiseLike<{ error: { message: string } | null }> };
}
export interface PunchClient {
  from(table: "attendance_punches"): PunchTable;
}

async function setStatus(client: PunchClient, punchId: string, status: PunchStatus, userId: string | null) {
  const { error } = await client.from("attendance_punches")
    .update({ status, processed_at: new Date().toISOString(), processed_by: userId })
    .eq("id", punchId);
  if (error) throw new Error(error.message);
}

export const deletePunch = (client: PunchClient, punchId: string, userId: string | null) =>
  setStatus(client, punchId, "rejected", userId);

export const restorePunch = (client: PunchClient, punchId: string, previous: PunchStatus, userId: string | null) =>
  setStatus(client, punchId, previous === "rejected" ? "approved" : previous, userId);
