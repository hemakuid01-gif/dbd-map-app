import { describe, expect, it } from "vitest";
import { decryptPatientValue, encryptPatientValue, isEncryptedPatientValue, redactPatientSnapshot } from "./patient-crypto";

describe("patient data encryption", () => {
  it("round-trips sensitive values without storing plaintext", () => {
    const plaintext = "Jl. Pemuda No. 10, Jepara";
    const encrypted = encryptPatientValue(plaintext);

    expect(encrypted).not.toBe(plaintext);
    expect(isEncryptedPatientValue(encrypted)).toBe(true);
    expect(decryptPatientValue(encrypted)).toBe(plaintext);
  });

  it("supports nullable values and dates", () => {
    expect(encryptPatientValue(null)).toBeNull();
    expect(decryptPatientValue(null)).toBeNull();
    const encryptedDate = encryptPatientValue(new Date("2010-05-17T00:00:00.000Z"));
    expect(decryptPatientValue(encryptedDate)).toBe("2010-05-17");
  });

  it("keeps legacy plaintext readable during migration", () => {
    expect(decryptPatientValue("legacy-value")).toBe("legacy-value");
  });

  it("redacts patient data from audit snapshots", () => {
    const snapshot = redactPatientSnapshot({
      patientName: "Siti",
      identityNumber: "123456",
      address: "Jepara",
      patientNameEncrypted: "enc:v1:secret",
      casesCount: 2,
    }) as Record<string, unknown>;

    expect(snapshot.patientName).toBe("[REDACTED]");
    expect(snapshot.identityNumber).toBe("[REDACTED]");
    expect(snapshot.address).toBe("[REDACTED]");
    expect(snapshot.patientNameEncrypted).toBe("[REDACTED]");
    expect(snapshot.casesCount).toBe(2);
  });
});
