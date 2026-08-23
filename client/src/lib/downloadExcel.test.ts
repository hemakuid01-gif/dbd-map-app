import { describe, expect, it } from "vitest";
import { createFormattedWorkbook } from "./downloadExcel";

describe("createFormattedWorkbook", () => {
  it("membuat worksheet dengan judul, tabel berfilter, lebar kolom, dan garis beku", async () => {
    const workbook = await createFormattedWorkbook({
      title: "Laporan Pasien DBD",
      subtitle: "Periode ekspor: 2026-08-01 s.d. 2026-08-31",
      sheetName: "Laporan Pasien",
      filename: "laporan.xlsx",
      columns: [{ header: "Nama Pasien", width: 28 }, { header: "Status", width: 18 }],
      rows: [["Siti", "Rawat Inap"]],
    });
    const worksheet = workbook.getWorksheet("Laporan Pasien");
    expect(worksheet?.getCell("A1").value).toBe("Laporan Pasien DBD");
    expect(worksheet?.getCell("A2").value).toContain("Periode ekspor");
    expect(worksheet?.getColumn(1).width).toBe(28);
    expect(Object.keys(worksheet?.tables ?? {})).toHaveLength(1);
    expect(worksheet?.views[0]?.state).toBe("frozen");
  });
});
