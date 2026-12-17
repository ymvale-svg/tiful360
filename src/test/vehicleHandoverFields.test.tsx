import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { VehicleHandoverFields } from "@/components/vehicles/VehicleHandoverFields";

const today = "2026-12-17";

describe("handover flow — the vehicle log fields", () => {
  it("handover: kind and date, default today with a hint", () => {
    const onKind = vi.fn(); const onDate = vi.fn();
    render(<VehicleHandoverFields isReturn={false} kind="permanent" onKindChange={onKind} date={today} onDateChange={onDate} today={today} />);
    fireEvent.change(screen.getByLabelText(/^סוג/), { target: { value: "temporary" } });
    expect(onKind).toHaveBeenCalledWith("temporary");
    const date = screen.getByLabelText(/^תאריך המסירה/) as HTMLInputElement;
    expect(date.max).toBe(today);
    expect(screen.getByText(/מסירה שנרשמת באיחור/)).toBeTruthy();
    fireEvent.change(date, { target: { value: "2026-12-10" } });
    expect(onDate).toHaveBeenCalledWith("2026-12-10");
  });

  it("return: only the date; a date too far back shows the error", () => {
    render(<VehicleHandoverFields isReturn kind="permanent" onKindChange={vi.fn()} date="2026-01-01" onDateChange={vi.fn()} today={today} />);
    expect(screen.queryByLabelText(/^סוג/)).toBeNull();
    expect(screen.getByLabelText(/^תאריך ההחזרה/)).toBeTruthy();
    expect(screen.getByText(/עד 90 יום אחורה/)).toBeTruthy();
  });
});
