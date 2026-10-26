import { describe, expect, it } from "vitest";
import { toPublicCase } from "./public-case";

describe("public case response", () => {
  it("returns only map-safe fields and strips patient/internal data", () => {
    const result = toPublicCase({
      id: 7,
      regencyId: 3,
      provinceId: 1,
      latitude: "-6.58",
      longitude: "110.67",
      casesCount: 2,
      deathsCount: 0,
      severity: "medium",
      clinicalStatus: "outpatient",
      reportDate: "2026-10-27",
      riskLevel: "low",
      patientName: "Nama Rahasia",
      identityNumber: "1234567890123456",
      address: "Alamat Rahasia",
      patientNameSearchHash: "hash-rahasia",
      description: "Catatan dengan PII",
      reportedBy: 99,
      puskesmasId: 4,
      fasyankesId: 5,
      createdAt: new Date(),
    });

    expect(result).toEqual({
      id: 7,
      regencyId: 3,
      provinceId: 1,
      latitude: "-6.58",
      longitude: "110.67",
      casesCount: 2,
      deathsCount: 0,
      severity: "medium",
      clinicalStatus: "outpatient",
      reportDate: "2026-10-27",
      riskLevel: "low",
    });
    expect(Object.keys(result)).not.toContain("patientNameSearchHash");
  });
});
