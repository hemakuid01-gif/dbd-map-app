type ExportablePatientReport = {
  id: number;
  reportDate: Date | string;
  patientName?: string | null;
  dateOfBirth?: Date | string | null;
  age?: number | string | null;
  gender?: string | null;
  weight?: number | string | null;
  clinicalStatus?: string | null;
  provinceName?: string | null;
  regencyName?: string | null;
  puskesmasName?: string | null;
  fasyankesName?: string | null;
  latitude?: string | number | null;
  longitude?: string | number | null;
  description?: string | null;
};

export const CASE_EXPORT_MAX_ROWS = 5_000;

function csvCell(value: unknown) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

function formatDate(value: Date | string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("id-ID");
}

function formatGender(value: string | null | undefined) {
  if (value === "male") return "Laki-laki";
  if (value === "female") return "Perempuan";
  if (value === "other") return "Lainnya";
  return value ?? "";
}

function formatClinicalStatus(value: string | null | undefined) {
  const labels: Record<string, string> = {
    outpatient: "Rawat Jalan",
    inpatient: "Rawat Inap",
    recovered: "Sembuh",
    deceased: "Meninggal",
  };
  return value ? labels[value] ?? value : "";
}

export function createPatientReportCsv(rows: ExportablePatientReport[]) {
  const headers = [
    "ID Laporan",
    "Tanggal Laporan",
    "Nama Pasien",
    "Tanggal Lahir",
    "Umur",
    "Jenis Kelamin",
    "Berat Badan (kg)",
    "Status Klinis",
    "Provinsi",
    "Kecamatan/Kabupaten",
    "Puskesmas",
    "Fasyankes Diagnosis",
    "Latitude",
    "Longitude",
    "Catatan Laporan",
  ];

  return [
    headers.map(csvCell).join(","),
    ...rows.map((row) => [
      row.id,
      formatDate(row.reportDate),
      row.patientName,
      formatDate(row.dateOfBirth),
      row.age,
      formatGender(row.gender),
      row.weight,
      formatClinicalStatus(row.clinicalStatus),
      row.provinceName,
      row.regencyName,
      row.puskesmasName,
      row.fasyankesName,
      row.latitude,
      row.longitude,
      row.description,
    ].map(csvCell).join(",")),
  ].join("\n");
}
