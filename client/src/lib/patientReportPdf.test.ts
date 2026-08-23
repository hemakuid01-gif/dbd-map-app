import { describe, expect, it } from "vitest";
import { getPatientReportPdfFilename, getPatientReportPdfRows, PATIENT_REPORT_PDF_ROW_LIMIT } from "./patientReportPdf";

describe("patient report PDF", () => {
  it("membuat nama file berdasarkan periode aktif", () => {
    expect(getPatientReportPdfFilename("2026-08-01", "2026-08-31")).toBe("laporan-lengkap-pasien-dbd-2026-08-01-sampai-2026-08-31.pdf");
  });

  it("membatasi tabel PDF agar laporan tetap responsif", () => {
    const rows = Array.from({ length: PATIENT_REPORT_PDF_ROW_LIMIT + 1 }, (_, index) => ({ id: index + 1, reportDate: "2026-08-01", patientName: `Pasien ${index + 1}`, age: 20, clinicalStatus: "outpatient" as const }));
    expect(getPatientReportPdfRows(rows)).toHaveLength(PATIENT_REPORT_PDF_ROW_LIMIT);
  });
});
