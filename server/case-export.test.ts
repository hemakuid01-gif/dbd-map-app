import { describe, expect, it } from "vitest";
import { createPatientReportCsv } from "./case-export";

describe("createPatientReportCsv", () => {
  it("mengekspor kolom laporan yang relevan dengan escaping CSV", () => {
    const csv = createPatientReportCsv([{
      id: 42,
      reportDate: "2026-08-18T00:00:00.000Z",
      patientName: "Siti, \"Ayu\"",
      gender: "female",
      clinicalStatus: "inpatient",
      description: "Catatan, perlu tindak lanjut",
    }]);

    expect(csv).toContain("\"ID Laporan\"");
    expect(csv).toContain("\"Siti, \"\"Ayu\"\"\"");
    expect(csv).toContain("\"Perempuan\"");
    expect(csv).toContain("\"Rawat Inap\"");
    expect(csv).toContain("\"Catatan, perlu tindak lanjut\"");
  });
});
