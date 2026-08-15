import { describe, expect, it } from "vitest";
import { patientPdfSections } from "./patientPdf";

describe("patient PDF content", () => {
  it("organizes protected patient detail into report, identity, location, and notes sections", () => {
    const sections = patientPdfSections({ id: 7, reportDate: "2026-08-15", patientName: "Pasien Uji", age: 28, clinicalStatus: "inpatient", regencyName: "Jepara" });
    expect(sections.map((section) => section.title)).toEqual(["Laporan", "Identitas pasien", "Lokasi dan fasilitas", "Informasi tambahan"]);
    expect(sections[0]?.rows).toContainEqual(["Status klinis", "Rawat inap"]);
  });

  it("uses safe placeholder values when optional PII is omitted", () => {
    const sections = patientPdfSections({ id: 8, reportDate: "2026-08-15", clinicalStatus: "outpatient" });
    expect(sections[1]?.rows).toContainEqual(["Nama", "Tidak dicantumkan"]);
    expect(sections[3]?.rows).toContainEqual(["Alamat", "—"]);
  });
});
