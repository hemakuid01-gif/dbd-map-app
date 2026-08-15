import { describe, expect, it } from "vitest";
import { buildMonthlyAreaPriorities } from "./monthly-area-priority";

describe("buildMonthlyAreaPriorities", () => {
  it("menaikkan wilayah dengan kematian dan tren naik menjadi sangat tinggi", () => {
    const result = buildMonthlyAreaPriorities(
      [{ regencyId: 1, regencyName: "Mayong", period: "2026-08", patientCount: 10, deathCount: 1, reportingFacilityCount: 2 }],
      [{ regencyId: 1, regencyName: "Mayong", period: "2026-07", patientCount: 5, deathCount: 0, reportingFacilityCount: 1 }],
    );

    expect(result[0]).toMatchObject({
      regencyName: "Mayong",
      priorityLevel: "critical",
      patientCount: 10,
      deathCount: 1,
      growthPercent: 100,
    });
    expect(result[0]?.reasons).toContain("1 pasien berstatus meninggal.");
  });

  it("menjadikan wilayah tanpa pasien sebagai normal", () => {
    const result = buildMonthlyAreaPriorities(
      [{ regencyId: 2, regencyName: "Pecangaan", period: "2026-08", patientCount: 0, deathCount: 0, reportingFacilityCount: 0 }],
      [],
    );

    expect(result[0]).toMatchObject({ priorityLevel: "normal", priorityScore: 0 });
  });

  it("menjadikan kematian tanpa pembanding sebagai tinggi, bukan sangat tinggi", () => {
    const result = buildMonthlyAreaPriorities(
      [{ regencyId: 3, regencyName: "Welahan", period: "2026-08", patientCount: 1, deathCount: 1, reportingFacilityCount: 1 }],
      [],
    );

    expect(result[0]).toMatchObject({ priorityLevel: "high", growthPercent: 100 });
  });

  it("mengurutkan wilayah paling prioritas terlebih dahulu", () => {
    const result = buildMonthlyAreaPriorities(
      [
        { regencyId: 1, regencyName: "Mayong", period: "2026-08", patientCount: 8, deathCount: 0, reportingFacilityCount: 1 },
        { regencyId: 2, regencyName: "Pecangaan", period: "2026-08", patientCount: 4, deathCount: 1, reportingFacilityCount: 1 },
      ],
      [
        { regencyId: 1, regencyName: "Mayong", period: "2026-07", patientCount: 2, deathCount: 0, reportingFacilityCount: 1 },
        { regencyId: 2, regencyName: "Pecangaan", period: "2026-07", patientCount: 2, deathCount: 0, reportingFacilityCount: 1 },
      ],
    );

    expect(result[0]?.regencyName).toBe("Pecangaan");
    expect(result[0]?.priorityLevel).toBe("critical");
  });
});
