import { clinicalStatusLabels, type ClinicalStatus } from "@shared/clinical-status";

export type PatientPdfRecord = {
  id: number;
  reportDate: Date | string;
  patientName?: string | null;
  dateOfBirth?: Date | string | null;
  age?: number | null;
  weight?: number | string | null;
  gender?: "male" | "female" | "other" | null;
  identityNumber?: string | null;
  address?: string | null;
  travelHistory?: string | null;
  description?: string | null;
  provinceName?: string | null;
  regencyName?: string | null;
  puskesmasName?: string | null;
  fasyankesName?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  clinicalStatus: ClinicalStatus;
};

const formatDate = (value?: Date | string | null) => value ? new Date(value).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" }) : "—";
const genderLabel = (gender?: PatientPdfRecord["gender"]) => gender === "male" ? "Laki-laki" : gender === "female" ? "Perempuan" : gender === "other" ? "Lainnya" : "—";

export function patientPdfSections(patient: PatientPdfRecord) {
  return [
    { title: "Laporan", rows: [["Nomor laporan", `DBD-${String(patient.id).padStart(6, "0")}`], ["Tanggal laporan", formatDate(patient.reportDate)], ["Status klinis", clinicalStatusLabels[patient.clinicalStatus]]] },
    { title: "Identitas pasien", rows: [["Nama", patient.patientName || "Tidak dicantumkan"], ["Tanggal lahir", formatDate(patient.dateOfBirth)], ["Umur", patient.age === null || patient.age === undefined ? "—" : `${patient.age} tahun`], ["Jenis kelamin", genderLabel(patient.gender)], ["Berat badan", patient.weight === null || patient.weight === undefined ? "—" : `${patient.weight} kg`], ["Nomor identitas", patient.identityNumber || "—"]] },
    { title: "Lokasi dan fasilitas", rows: [["Provinsi", patient.provinceName || "—"], ["Kecamatan", patient.regencyName || "—"], ["Puskesmas", patient.puskesmasName || "—"], ["Fasyankes diagnosis", patient.fasyankesName || "—"], ["Koordinat", patient.latitude === null || patient.latitude === undefined || patient.longitude === null || patient.longitude === undefined ? "—" : `${patient.latitude}, ${patient.longitude}`]] },
    { title: "Informasi tambahan", rows: [["Alamat", patient.address || "—"], ["Riwayat perjalanan", patient.travelHistory || "—"], ["Catatan", patient.description || "—"]] },
  ];
}

export async function createPatientPdf(patient: PatientPdfRecord, mode: "download" | "print") {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  let y = 18;

  doc.setFillColor(13, 148, 136);
  doc.rect(0, 0, pageWidth, 12, "F");
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.text("Detail Pasien DBD", margin, y);
  y += 7;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text("Dokumen internal surveilans DBD Jepara", margin, y);
  y += 10;

  for (const section of patientPdfSections(patient)) {
    doc.setFillColor(240, 253, 250);
    doc.rect(margin, y - 4, contentWidth, 7, "F");
    doc.setTextColor(15, 118, 110);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text(section.title, margin + 2, y);
    y += 7;
    for (const [label, value] of section.rows) {
      const valueLines = doc.splitTextToSize(String(value), contentWidth - 48) as string[];
      const rowHeight = Math.max(6, valueLines.length * 4.5 + 1.5);
      if (y + rowHeight > 275) { doc.addPage(); y = 18; }
      doc.setTextColor(71, 85, 105);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.text(label, margin + 2, y);
      doc.setTextColor(15, 23, 42);
      doc.text(valueLines, margin + 46, y);
      y += rowHeight;
    }
    y += 4;
  }
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Dibuat ${new Date().toLocaleString("id-ID")} · Data bersifat rahasia`, margin, 286);

  const filename = `detail-pasien-dbd-${patient.id}.pdf`;
  if (mode === "download") { doc.save(filename); return; }
  const blobUrl = URL.createObjectURL(doc.output("blob"));
  window.open(blobUrl, "_blank", "noopener,noreferrer");
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
}
