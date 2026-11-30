import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi, beforeEach } from "vitest";

const inserted: unknown[] = [];
// punches: 01/11 entry only (missing exit), 02/11 complete; 03/11 no punches; 04/11 answered already
const tables: Record<string, unknown[]> = {
  attendance_punches: [
    { id: "p1", employee_id: "e1", punch_at: new Date(2026, 10, 1, 7, 57).toISOString(), direction: "in" },
    { id: "p2", employee_id: "e1", punch_at: new Date(2026, 10, 2, 8, 6).toISOString(), direction: "in" },
    { id: "p3", employee_id: "e1", punch_at: new Date(2026, 10, 2, 15, 26).toISOString(), direction: "out" },
  ],
  leave_requests: [],
  attendance_corrections: [{ correction_date: "2026-11-04", status: "pending", applied_at: null }],
};

vi.mock("@/integrations/supabase/client", () => {
  const query = (table: string) => {
    const q: Record<string, unknown> = {};
    for (const m of ["select", "eq", "neq", "gte", "lt", "lte", "or", "order"]) q[m] = () => q;
    q.then = (res: (v: unknown) => unknown) => res({ data: tables[table] ?? [], error: null });
    q.insert = async (rows: unknown[]) => { inserted.push(...rows); return { error: null }; };
    return q;
  };
  return { supabase: { from: query } };
});
vi.mock("@/hooks/useCompanyHolidays", () => ({ useCompanyHolidaySet: () => new Set<string>() }));
vi.mock("@/lib/uploadWithProgress", () => ({ uploadFile: vi.fn(async () => ({ error: null })) }));

import { AttendanceGapForm } from "@/components/portal/AttendanceGapForm";

function renderForm() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <AttendanceGapForm employee={{ id: "e1", company_id: "c1", direct_manager_id: null }} month="2026-11" onDone={() => {}} />
    </QueryClientProvider>,
  );
}

describe("AttendanceGapForm (portal, from the gaps email)", () => {
  beforeEach(() => { inserted.length = 0; });

  it("lists only the missing days not already waiting for payroll", async () => {
    renderForm();
    expect(await screen.findByText("יום ראשון 01/11/2026")).toBeTruthy();
    expect(screen.getByText(/חסרה החתמה \(קיים: כניסה 07:57\)/)).toBeTruthy();
    expect(screen.getByText("יום שלישי 03/11/2026")).toBeTruthy();
    expect(screen.queryByText("יום שני 02/11/2026")).toBeNull(); // complete day
    expect(screen.queryByText("יום רביעי 04/11/2026")).toBeNull(); // already answered
  });

  it("sick without a sick note is blocked; vacation is sent as a pending absence", async () => {
    renderForm();
    await screen.findByText("יום ראשון 01/11/2026");
    const day1 = screen.getByLabelText("מה היה ביום 01/11/2026");
    fireEvent.click(within(day1).getByRole("radio", { name: "מחלה" }));
    fireEvent.click(screen.getByRole("button", { name: /שליחה לאישור/ }));
    expect((await screen.findByRole("alert")).textContent).toContain("יש לצרף אישור מחלה");
    expect(inserted).toHaveLength(0);

    fireEvent.click(within(day1).getByRole("radio", { name: "חופשה" }));
    fireEvent.click(screen.getByRole("button", { name: /שליחה לאישור/ }));
    await waitFor(() => expect(inserted).toHaveLength(1));
    expect(inserted[0]).toMatchObject({
      employee_id: "e1", correction_date: "2026-11-01", absence_type: "vacation", status: "pending", initiated_by: "gap_form",
    });
    expect(await screen.findByText("התשובה נשלחה לאישור מחלקת השכר.")).toBeTruthy();
  });
});
