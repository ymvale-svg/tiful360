import { loadXlsx } from "@/lib/xlsx";

type Headers = { key: string; label: string }[];
type Xlsx = Awaited<ReturnType<typeof loadXlsx>>;

type Row = Record<string, unknown>;

function buildSheet(XLSX: Xlsx, items: object[], headers: Headers) {
  const data = items as Row[];
  const rows = data.map((row) =>
    headers.reduce((acc, h) => {
      acc[h.label] = row[h.key] ?? "";
      return acc;
    }, {} as Record<string, unknown>)
  );
  const ws = XLSX.utils.json_to_sheet(rows);
  // Auto column widths
  const colWidths = headers.map((h) => {
    const maxLen = Math.max(h.label.length, ...data.map((r) => String(r[h.key] ?? "").length));
    return { wch: Math.min(maxLen + 4, 40) };
  });
  ws["!cols"] = colWidths;
  return ws;
}

// xlsx is one of the heaviest dependencies in the app and is only needed the
// moment someone actually exports. Loaded on demand so it stays out of the
// entry chunk. Callers invoke this from click handlers and ignore the result,
// so returning a promise costs them nothing.
export async function exportToExcel(data: object[], headers: Headers, fileName: string) {
  await exportSheetsToExcel([{ name: "גיליון1", rows: data }], headers, fileName);
}

/** One workbook with several sheets (same columns). Sheet names must already be valid and unique. */
export async function exportSheetsToExcel(
  sheets: { name: string; rows: object[] }[],
  headers: Headers,
  fileName: string,
) {
  const XLSX = await loadXlsx();
  const wb = XLSX.utils.book_new();
  wb.Workbook = { Views: [{ RTL: true }] };
  for (const s of sheets) XLSX.utils.book_append_sheet(wb, buildSheet(XLSX, s.rows, headers), s.name);
  XLSX.writeFile(wb, `${fileName}.xlsx`);
}
