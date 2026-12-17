import { describe, it, expect, afterEach, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { processBirthdaysForCurrentMonth, type BirthdayEmployee } from "@/lib/hebrewBirthday";

// עובד/ת דיווח/ה ב-12.11.2026: עובדים שבחרו "יום הולדת עברי" בלי תאריך עברי שמור לא הופיעו
// ב"ימי הולדת החודש", אף שתאריך הלידה ממולא. התיקון ב-get_company_birthdays; כאן — המסך והמיגרציה.

const root = join(__dirname, "../..");
const migration = readFileSync(
  join(root, "supabase/migrations/20261217090000_birthdays_hebrew_without_date_gregorian_fallback.sql"),
  "utf8",
);

const row = (over: Partial<BirthdayEmployee>): BirthdayEmployee => ({
  id: "e1",
  full_name: "עובד/ת",
  birth_date: null,
  birthday_calendar_preference: "gregorian",
  hebrew_birth_day: null,
  hebrew_birth_month: null,
  hebrew_birth_year: null,
  ...over,
});

describe("birthdays: Hebrew preference without a Hebrew date falls back to the Gregorian date", () => {
  afterEach(() => vi.useRealTimers());

  it("the portal list shows such an employee on the Gregorian date in that month", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 12, 10, 0, 0));
    const out = processBirthdaysForCurrentMonth([
      row({ id: "a", birth_date: "1985-11-20", birthday_calendar_preference: "hebrew" }),
      row({ id: "b", birth_date: "1985-03-20", birthday_calendar_preference: "hebrew" }),
      row({ id: "c", birth_date: null, birthday_calendar_preference: "hebrew" }),
    ]);
    expect(out.map((b) => b.id)).toEqual(["a"]);
    expect(out[0].isHebrew).toBe(false);
    expect(out[0].label).toBe("20 בנובמבר");
  });

  it("the migration returns those rows and keeps the SECURITY DEFINER function as it was", () => {
    expect(migration).toMatch(/CREATE OR REPLACE FUNCTION public\.get_company_birthdays\(_company_id uuid\)/);
    expect(migration).toMatch(/LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'/);
    expect(migration).toMatch(/e\.company_id = _company_id/);
    expect(migration).toMatch(/e\.status = 'active'/);
    expect(migration).toMatch(/public\.is_super_admin\(auth\.uid\(\)\)\s+OR e\.company_id IN \(SELECT public\.user_company_ids\(auth\.uid\(\)\)\)/);
    expect(migration).toMatch(
      /e\.birthday_calendar_preference = 'hebrew'\s+AND \(e\.hebrew_birth_day IS NULL OR e\.hebrew_birth_month IS NULL\)\s+AND e\.birth_date IS NOT NULL/,
    );
    expect(migration).toMatch(/REVOKE EXECUTE ON FUNCTION public\.get_company_birthdays\(uuid\) FROM PUBLIC, anon;/);
    expect(migration).toMatch(/GRANT EXECUTE ON FUNCTION public\.get_company_birthdays\(uuid\) TO authenticated, service_role;/);
  });
});
