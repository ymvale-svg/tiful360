import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConfirmProvider } from "@/components/feedback/ConfirmDialog";
import type { VehicleAssignment } from "@/domain/vehicles/assignments";

const fns = { add: vi.fn(), update: vi.fn(), toast: vi.fn() };
const mutation = (fn: ReturnType<typeof vi.fn>) => ({ mutate: fn, mutateAsync: fn, isPending: false });
const row = (p: Partial<VehicleAssignment>): VehicleAssignment => ({
  id: "r", company_id: "c1", asset_id: "a1", employee_vehicle_id: null, license_plate: "1234567", employee_id: "e1", kind: "permanent",
  start_date: "2026-01-01", end_date: null, start_unknown: false, handover_form_id: null, return_form_id: null, source: "handover",
  notes: null, status: "active", created_by_name: null, created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z", ...p,
});
let ROWS: VehicleAssignment[] = [];

vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: fns.toast }) }));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));
vi.mock("@/hooks/useVehicleAssignments", () => ({
  useVehicleAssignments: () => ({ data: ROWS, isLoading: false, error: null, refetch: vi.fn() }),
  useAddAssignment: () => mutation(fns.add),
  useUpdateAssignment: () => mutation(fns.update),
}));
vi.mock("@/hooks/useData", () => ({
  useEmployees: () => ({ data: [{ id: "e1", full_name: "אבי כהן", status: "active" }, { id: "e2", full_name: "בני לוי", status: "active" }] }),
  useAssets: () => ({ data: [{ id: "a1", license_plate: "12-345-67", manufacturer_model: "טויוטה קורולה" }, { id: "a2", license_plate: "7654321", asset_name: "איוניק" }] }),
}));
vi.mock("@/hooks/useVehicleSubscriptions", () => ({ useEmployeeVehicles: () => ({ data: [] }) }));

import { VehicleLogTab } from "@/components/vehicles/VehicleLogTab";

const renderTab = () => render(<ConfirmProvider><VehicleLogTab /></ConfirmProvider>);

describe("vehicle log tab", () => {
  beforeEach(() => {
    fns.add.mockReset().mockResolvedValue(undefined);
    fns.update.mockReset().mockResolvedValue(undefined);
    fns.toast.mockReset();
    ROWS = [
      row({ id: "old", employee_id: "e1", start_date: "2025-03-04", end_date: "2026-11-10" }),
      row({ id: "now", employee_id: "e2", start_date: "2026-11-10", kind: "permanent" }),
    ];
  });

  it("one line per car with today's holder; opening it shows the timeline", () => {
    renderTab();
    const table = screen.getByRole("table");
    expect(within(table).getByText("12-345-67")).toBeInTheDocument();
    expect(within(table).getByText("טויוטה קורולה")).toBeInTheDocument();
    expect(within(table).getByText("בני לוי · קבוע")).toBeInTheDocument();
    fireEvent.click(within(table).getByRole("button", { name: /12-345-67/ }));
    expect(screen.getByText("04.03.2025 – 10.11.2026")).toBeInTheDocument();
  });

  it("by employee; search by name", () => {
    renderTab();
    fireEvent.click(screen.getByRole("button", { name: "לפי עובד" }));
    expect(screen.getByText("2 עובדים")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("חיפוש מספר רכב או עובד"), { target: { value: "בני" } });
    expect(screen.getByText("1 עובדים")).toBeInTheDocument();
  });

  it("ending a row asks for the last day and saves only the end date", async () => {
    renderTab();
    fireEvent.click(screen.getByRole("button", { name: /12-345-67/ }));
    fireEvent.click(screen.getByRole("button", { name: "סיום" }));
    fireEvent.change(screen.getByLabelText(/תאריך סיום/), { target: { value: "2026-12-01" } });
    fireEvent.click(screen.getByRole("button", { name: "סיים שיוך" }));
    await waitFor(() => expect(fns.update).toHaveBeenCalledWith({ id: "now", patch: { end_date: "2026-12-01" } }));
  });

  it("voiding asks first and never deletes", async () => {
    renderTab();
    fireEvent.click(screen.getByRole("button", { name: /12-345-67/ }));
    fireEvent.click(screen.getAllByRole("button", { name: "ביטול" })[0]);
    fireEvent.click(await screen.findByRole("button", { name: "בטל שיוך" }));
    await waitFor(() => expect(fns.update).toHaveBeenCalledWith({ id: "now", patch: { status: "void" } }));
  });

  it("the database's overlap message reaches the user", async () => {
    fns.add.mockRejectedValue(new Error("הרכב 12-345-67 אצל בני לוי מ-10.11.2026 ועד היום. אפשר לסיים קודם את השיוך הקיים"));
    renderTab();
    fireEvent.click(screen.getByRole("button", { name: /12-345-67/ }));
    fireEvent.click(screen.getByRole("button", { name: /שיוך לרכב הזה/ }));
    // the car is preselected; choose the employee
    fireEvent.click(screen.getByLabelText(/^עובד/));
    fireEvent.click(await screen.findByRole("button", { name: "אבי כהן" }));
    fireEvent.click(screen.getByRole("button", { name: "שמור" }));
    await waitFor(() => expect(fns.add).toHaveBeenCalledWith(expect.objectContaining({ asset_id: "a1", employee_id: "e1", kind: "temporary" })));
    await waitFor(() => expect(fns.toast).toHaveBeenCalledWith(expect.objectContaining({ title: "לא נשמר", description: expect.stringContaining("אצל בני לוי") })));
  });
});
