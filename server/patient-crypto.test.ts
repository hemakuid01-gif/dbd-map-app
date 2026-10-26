import { describe, expect, it } from "vitest";
import { createPatientSearchHash, decryptPatientValue, encryptPatientValue, isEncryptedPatientValue, redactPatientSnapshot } from "./patient-crypto";

describe("patient data encryption", () => {
  it("round-trips sensitive values without storing plaintext", () => {
    const plaintext = "Jl. Pemuda No. 10, Jepara";
    const encrypted = encryptPatientValue(plaintext);

    expect(encrypted).not.toBe(plaintext);
    expect(encrypted).toMatch(/^enc:v2:/);
    expect(isEncryptedPatientValue(encrypted)).toBe(true);
    expect(decryptPatientValue(encrypted)).toBe(plaintext);
  });

  it("uses a dedicated 32-byte patient encryption secret", () => {
    const rawKey = process.env.PATIENT_DATA_ENCRYPTION_KEY_B64;
    expect(rawKey).toBeTruthy();
    expect(Buffer.from(rawKey!, "base64")).toHaveLength(32);
  });

  it("supports nullable values and dates", () => {
    expect(encryptPatientValue(null)).toBeNull();
    expect(decryptPatientValue(null)).toBeNull();
    const encryptedDate = encryptPatientValue(new Date("2010-05-17T00:00:00.000Z"));
    expect(decryptPatientValue(encryptedDate)).toBe("2010-05-17");
  });

  it("rejects plaintext after the encryption cutover", () => {
    expect(() => decryptPatientValue("legacy-value")).toThrow(/encrypted v2/);
  });

  it("creates a stable opaque hash for exact patient-name search", () => {
    const hash = createPatientSearchHash(" Siti   Ayu ");
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(hash).toBe(createPatientSearchHash("siti ayu"));
    expect(hash).not.toContain("siti");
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
