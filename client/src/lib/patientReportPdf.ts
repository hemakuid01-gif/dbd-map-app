import { clinicalStatusLabels, type ClinicalStatus } from "@shared/clinical-status";

export type PatientReportPdfRow = {
  id: number;
  reportDate: Date | string;
  patientName?: string | null;
  age?: number | null;
  clinicalStatus: ClinicalStatus;
  regencyName?: string | null;
  puskesmasName?: string | null;
};

export type PatientReportPdfInput = {
  periodLabel: string;
  regionLabel: string;
  total: number;
  statuses: Record<ClinicalStatus, number>;
  trend: Array<{ date: string; total: number }>;
  gender: Array<{ label: string; total: number }>;
  ageGroups: Array<{ label: string; total: number }>;
  rows: PatientReportPdfRow[];
  totalRows: number;
};

export const PATIENT_REPORT_PDF_ROW_LIMIT = 500;

export function getPatientReportPdfFilename(startDate?: string, endDate?: string) {
  const period = startDate && endDate ? `${startDate}-sampai-${endDate}` : startDate ? `sejak-${startDate}` : endDate ? `hingga-${endDate}` : "semua-periode";
  return `laporan-lengkap-pasien-dbd-${period}.pdf`;
}

export function getPatientReportPdfRows(rows: PatientReportPdfRow[]) {
  return rows.slice(0, PATIENT_REPORT_PDF_ROW_LIMIT).map((row, index) => [
    String(index + 1),
    new Date(row.reportDate).toLocaleDateString("id-ID"),
    row.patientName || "Pasien tanpa nama",
    row.age === null || row.age === undefined ? "—" : `${row.age} th`,
    clinicalStatusLabels[row.clinicalStatus],
    row.regencyName || "—",
    row.puskesmasName || "—",
  ]);
}

export async function createPatientReportPdf(input: PatientReportPdfInput, startDate?: string, endDate?: string) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "landscape" });
  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  const margin = 12;
  let y = 17;

  const addHeader = (continued = false) => {
    doc.setFillColor(15, 118, 110);
    doc.rect(0, 0, width, 10, "F");
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text(continued ? "Laporan Lengkap Pasien DBD — Lanjutan" : "Laporan Lengkap Pasien DBD", margin, 17);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`${input.periodLabel} · ${input.regionLabel}`, margin, 23);
    return 30;
  };

  y = addHeader();
  const kpis = [
    ["Total", input.total, [15, 23, 42]],
    ["Rawat inap", input.statuses.inpatient, [180, 83, 9]],
    ["Pulih", input.statuses.recovered, [4, 120, 87]],
    ["Meninggal", input.statuses.deceased, [190, 24, 93]],
  ] as const;
  const cardWidth = 48;
  kpis.forEach(([label, value, color], index) => {
    const x = margin + index * (cardWidth + 4);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(x, y, cardWidth, 19, 2, 2, "F");
    doc.setTextColor(100, 116, 139);
    doc.setFontSize(8);
    doc.text(label, x + 3, y + 6);
    doc.setTextColor(color[0], color[1], color[2]);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text(String(value), x + 3, y + 15);
  });
  y += 28;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text("Tren laporan harian", margin, y);
  y += 4;
  const chartX = margin;
  const chartY = y;
  const chartW = 130;
  const chartH = 42;
  doc.setDrawColor(203, 213, 225);
  doc.rect(chartX, chartY, chartW, chartH);
  const maxTrend = Math.max(1, ...input.trend.map((item) => item.total));
  if (input.trend.length > 1) {
    doc.setDrawColor(15, 118, 110);
    doc.setLineWidth(0.7);
    input.trend.forEach((point, index) => {
      if (index === 0) return;
      const previous = input.trend[index - 1];
      const x1 = chartX + ((index - 1) / (input.trend.length - 1)) * chartW;
      const y1 = chartY + chartH - (previous.total / maxTrend) * (chartH - 4);
      const x2 = chartX + (index / (input.trend.length - 1)) * chartW;
      const y2 = chartY + chartH - (point.total / maxTrend) * (chartH - 4);
      doc.line(x1, y1, x2, y2);
    });
  } else if (input.trend.length === 1) {
    doc.setFillColor(15, 118, 110);
    doc.circle(chartX + chartW / 2, chartY + chartH / 2, 1.5, "F");
  }
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text(`Puncak: ${maxTrend} pasien per hari`, chartX + 3, chartY + chartH - 2);

  const distributionX = chartX + chartW + 10;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text("Distribusi pasien", distributionX, y - 4);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  const genderText = input.gender.map((item) => `${item.label}: ${item.total}`).join(" · ") || "Belum ada data";
  const ageText = input.ageGroups.filter((item) => item.total > 0).map((item) => `${item.label}: ${item.total}`).join(" · ") || "Belum ada data";
  doc.text(doc.splitTextToSize(`Jenis kelamin — ${genderText}`, width - distributionX - margin), distributionX, y + 4);
  doc.text(doc.splitTextToSize(`Kelompok usia — ${ageText}`, width - distributionX - margin), distributionX, y + 16);
  y = chartY + chartH + 11;

  const headers = ["No", "Tanggal", "Pasien", "Umur", "Status", "Wilayah", "Puskesmas"];
  const columnWidths = [10, 24, 48, 16, 32, 44, 55];
  const rows = getPatientReportPdfRows(input.rows);
  const drawTableHeader = () => {
    let x = margin;
    doc.setFillColor(240, 253, 250);
    doc.rect(margin, y - 4, width - margin * 2, 7, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(15, 118, 110);
    headers.forEach((header, index) => { doc.text(header, x + 1, y); x += columnWidths[index]; });
    y += 6;
  };
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text("Tabel data pasien", margin, y);
  y += 6;
  drawTableHeader();
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  rows.forEach((row) => {
    const cells = row.map((cell, index) => doc.splitTextToSize(cell, columnWidths[index] - 2) as string[]);
    const rowHeight = Math.max(5.5, ...cells.map((cell) => cell.length * 3.4 + 1.2));
    if (y + rowHeight > height - 14) {
      doc.addPage();
      y = addHeader(true);
      drawTableHeader();
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7);
    }
    let x = margin;
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y + rowHeight - 1, width - margin, y + rowHeight - 1);
    cells.forEach((cell, index) => { doc.text(cell, x + 1, y); x += columnWidths[index]; });
    y += rowHeight;
  });
  if (input.totalRows > rows.length) {
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Tabel PDF menampilkan ${rows.length.toLocaleString("id-ID")} dari ${input.totalRows.toLocaleString("id-ID")} pasien. Gunakan ekspor Excel/CSV untuk seluruh data rinci.`, margin, Math.min(y + 5, height - 8));
  }
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text(`Dibuat ${new Date().toLocaleString("id-ID")} · Data pasien bersifat rahasia`, margin, height - 7);
  doc.save(getPatientReportPdfFilename(startDate, endDate));
}
