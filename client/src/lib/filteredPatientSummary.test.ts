import { describe, expect, it } from "vitest";
import { formatTrendDate, getFilteredSummaryStats, getVisibleDemographicData } from "./filteredPatientSummary";

describe("filtered patient summary", () => {
  it("membuat metrik status klinis yang siap ditampilkan", () => {
    const stats = getFilteredSummaryStats({ total: 12, statuses: { outpatient: 2, inpatient: 4, recovered: 5, deceased: 1 }, trend: [], gender: [], ageGroups: [] });
    expect(stats.map((item) => item.value)).toEqual([12, 4, 5, 1]);
  });

  it("memformat label tanggal tren dalam bahasa Indonesia", () => {
    expect(formatTrendDate("2026-08-17")).toContain("17");
  });

  it("menyembunyikan kategori demografis tanpa pasien", () => {
    expect(getVisibleDemographicData([{ label: "Laki-laki", total: 3 }, { label: "Perempuan", total: 0 }])).toEqual([{ label: "Laki-laki", total: 3 }]);
  });
});
