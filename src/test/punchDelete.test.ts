import { describe, it, expect } from "vitest";
import { deletePunch, restorePunch, type PunchClient } from "@/lib/punchDelete";

function fakeClient(error: { message: string } | null = null) {
  const calls: { table: string; patch: Record<string, unknown>; col: string; val: string }[] = [];
  const client: PunchClient = {
    from: (table) => ({
      update: (patch) => ({
        eq: async (col, val) => { calls.push({ table, patch, col, val }); return { error }; },
      }),
    }),
  };
  return { client, calls };
}

describe("deletePunch", () => {
  it("marks the punch rejected (soft delete) and records who removed it", async () => {
    const { client, calls } = fakeClient();
    await deletePunch(client, "p1", "u1");
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({ table: "attendance_punches", col: "id", val: "p1" });
    expect(calls[0].patch).toMatchObject({ status: "rejected", processed_by: "u1" });
    expect(typeof calls[0].patch.processed_at).toBe("string");
  });

  it("throws the database error", async () => {
    const { client } = fakeClient({ message: "denied" });
    await expect(deletePunch(client, "p1", "u1")).rejects.toThrow("denied");
  });
});

describe("restorePunch", () => {
  it("returns the punch to its previous status", async () => {
    const { client, calls } = fakeClient();
    await restorePunch(client, "p1", "pending", "u1");
    expect(calls[0].patch).toMatchObject({ status: "pending" });
  });

  it("never restores to rejected", async () => {
    const { client, calls } = fakeClient();
    await restorePunch(client, "p1", "rejected", "u1");
    expect(calls[0].patch).toMatchObject({ status: "approved" });
  });
});
