import type { ClinicalStatus } from "@shared/clinical-status";

export type FilteredPatientSummary = {
  total: number;
  statuses: Record<ClinicalStatus, number>;
  trend: Array<{ date: string; total: number }>;
  gender: Array<{ label: string; total: number }>;
  ageGroups: Array<{ label: string; total: number }>;
};

export function getFilteredSummaryStats(summary?: FilteredPatientSummary) {
  const statuses = summary?.statuses ?? { outpatient: 0, inpatient: 0, recovered: 0, deceased: 0 };
  return [
    { key: "total", label: "Total pasien", value: summary?.total ?? 0, tone: "text-slate-900" },
    { key: "inpatient", label: "Rawat inap", value: statuses.inpatient, tone: "text-amber-700" },
    { key: "recovered", label: "Pulih", value: statuses.recovered, tone: "text-emerald-700" },
    { key: "deceased", label: "Meninggal", value: statuses.deceased, tone: "text-rose-700" },
  ] as const;
}

export function formatTrendDate(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
}

export function getVisibleDemographicData(items: Array<{ label: string; total: number }> | undefined) {
  return (items ?? []).filter((item) => item.total > 0);
}
