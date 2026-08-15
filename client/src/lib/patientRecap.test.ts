import { describe, expect, it } from "vitest";
import { normalizeMonthlyPatientRecap, patientRecapTotals } from "./patientRecap";

describe("patient recap helpers", () => {
  it("fills each calendar month with actual records or zero totals", () => {
    const recap = normalizeMonthlyPatientRecap([{ period: "2026-02", patients: "3", deaths: "1", activePatients: "2", recoveredPatients: "0" }], 2026);
    expect(recap).toHaveLength(12);
    expect(recap[0]).toMatchObject({ period: "2026-01", patients: 0 });
    expect(recap[1]).toMatchObject({ period: "2026-02", patients: 3, deaths: 1, activePatients: 2 });
  });

  it("sums patient statuses without requiring manual aggregate input", () => {
    expect(patientRecapTotals([{ patients: 2, deaths: 0, activePatients: 1, recoveredPatients: 1 }, { patients: 1, deaths: 1, activePatients: 0, recoveredPatients: 0 }])).toEqual({ patients: 3, deaths: 1, activePatients: 1, recoveredPatients: 1 });
  });
});
