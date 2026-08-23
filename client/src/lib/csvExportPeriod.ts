function normalizeDate(value?: string) {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined;
}

export function getCsvExportPeriodLabel(startDate?: string, endDate?: string) {
  const start = normalizeDate(startDate);
  const end = normalizeDate(endDate);
  if (start && end) return `Periode ekspor: ${start} s.d. ${end}`;
  if (start) return `Periode ekspor: sejak ${start}`;
  if (end) return `Periode ekspor: hingga ${end}`;
  return "Periode ekspor: semua tanggal laporan";
}

export function getCsvExportPeriodFilename(startDate?: string, endDate?: string) {
  const start = normalizeDate(startDate);
  const end = normalizeDate(endDate);
  if (start && end) return `laporan-pasien-dbd-${start}-sampai-${end}.csv`;
  if (start) return `laporan-pasien-dbd-sejak-${start}.csv`;
  if (end) return `laporan-pasien-dbd-hingga-${end}.csv`;
  return "laporan-pasien-dbd-semua-periode.csv";
}
