import { describe, expect, it } from "vitest";
import { getCsvExportPeriodFilename, getCsvExportPeriodLabel } from "./csvExportPeriod";

describe("CSV export period", () => {
  it("membuat label dan nama file saat dua batas periode dipilih", () => {
    expect(getCsvExportPeriodLabel("2026-08-01", "2026-08-31")).toBe("Periode ekspor: 2026-08-01 s.d. 2026-08-31");
    expect(getCsvExportPeriodFilename("2026-08-01", "2026-08-31")).toBe("laporan-pasien-dbd-2026-08-01-sampai-2026-08-31.csv");
  });

  it("menjelaskan ekspor semua periode bila tidak ada batas tanggal", () => {
    expect(getCsvExportPeriodLabel()).toBe("Periode ekspor: semua tanggal laporan");
    expect(getCsvExportPeriodFilename()).toBe("laporan-pasien-dbd-semua-periode.csv");
  });
});
