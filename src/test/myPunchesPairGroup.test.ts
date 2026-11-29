import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// שיפורי ממשק 29.11: קורא מסך מתעלם מ-aria-label על div בלי role. כדי שהכפתורים של כל זוג
// (כניסה / יציאה) יוקראו עם "כניסה ויציאה N בתאריך …", העטיפה של הזוג היא role="group".
describe("MyPunchesList – כל זוג כניסה ויציאה הוא קבוצה עם שם", () => {
  it("העטיפה עם aria-label של הזוג מסומנת role=group", () => {
    const src = readFileSync(resolve(__dirname, "../components/portal/MyPunchesList.tsx"), "utf8");
    const line = src.split("\n").find((l) => l.includes("aria-label={`כניסה ויציאה"));
    expect(line).toBeDefined();
    expect(line).toContain('role="group"');
  });
});
