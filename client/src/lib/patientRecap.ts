export type PatientRecapRow = {
  period: string;
  patients: number | string;
  deaths: number | string;
  activePatients: number | string;
  recoveredPatients: number | string;
};

export function normalizeMonthlyPatientRecap(rows: PatientRecapRow[], year: number) {
  const byPeriod = new Map(rows.map((row) => [row.period, row]));
  return Array.from({ length: 12 }, (_, index) => {
    const period = `${year}-${String(index + 1).padStart(2, "0")}`;
    const row = byPeriod.get(period);
    return {
      period,
      month: new Intl.DateTimeFormat("id-ID", { month: "short" }).format(new Date(Date.UTC(year, index, 1))),
      patients: Number(row?.patients ?? 0),
      deaths: Number(row?.deaths ?? 0),
      activePatients: Number(row?.activePatients ?? 0),
      recoveredPatients: Number(row?.recoveredPatients ?? 0),
    };
  });
}

export function patientRecapTotals(rows: Array<{ patients: number; deaths: number; activePatients: number; recoveredPatients: number }>) {
  return rows.reduce((totals, row) => ({
    patients: totals.patients + row.patients,
    deaths: totals.deaths + row.deaths,
    activePatients: totals.activePatients + row.activePatients,
    recoveredPatients: totals.recoveredPatients + row.recoveredPatients,
  }), { patients: 0, deaths: 0, activePatients: 0, recoveredPatients: 0 });
}
