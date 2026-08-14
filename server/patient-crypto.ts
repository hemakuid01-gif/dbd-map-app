import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { ENV } from "./_core/env";

const VERSION_PREFIX = "enc:v1:";
const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;

function getKey() {
  if (!ENV.cookieSecret) {
    throw new Error("JWT_SECRET is required to encrypt patient data");
  }

  return createHash("sha256")
    .update(`${ENV.cookieSecret}:dbd-patient-data:v1`)
    .digest();
}

export function encryptPatientValue(value: unknown): string | null {
  if (value === undefined || value === null || value === "") return null;

  const normalized = value instanceof Date
    ? value.toISOString().slice(0, 10)
    : String(value);
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, getKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(normalized, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `${VERSION_PREFIX}${iv.toString("base64url")}.${authTag.toString("base64url")}.${ciphertext.toString("base64url")}`;
}

export function decryptPatientValue(value: string | null | undefined): string | null {
  if (value === undefined || value === null || value === "") return null;
  if (!value.startsWith(VERSION_PREFIX)) return value;

  const encoded = value.slice(VERSION_PREFIX.length).split(".");
  if (encoded.length !== 3) throw new Error("Invalid encrypted patient value");

  const [ivEncoded, authTagEncoded, ciphertextEncoded] = encoded;
  const decipher = createDecipheriv(
    ALGORITHM,
    getKey(),
    Buffer.from(ivEncoded, "base64url"),
  );
  decipher.setAuthTag(Buffer.from(authTagEncoded, "base64url"));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(ciphertextEncoded, "base64url")),
    decipher.final(),
  ]);

  return plaintext.toString("utf8");
}

export function isEncryptedPatientValue(value: string | null | undefined) {
  return Boolean(value?.startsWith(VERSION_PREFIX));
}

export type PatientSensitiveInput = {
  patientName?: unknown;
  dateOfBirth?: unknown;
  gender?: unknown;
  identityNumber?: unknown;
  address?: unknown;
  travelHistory?: unknown;
};

export function encryptPatientFields(input: PatientSensitiveInput) {
  return {
    patientNameEncrypted: encryptPatientValue(input.patientName),
    dateOfBirthEncrypted: encryptPatientValue(input.dateOfBirth),
    genderEncrypted: encryptPatientValue(input.gender),
    identityNumberEncrypted: encryptPatientValue(input.identityNumber),
    addressEncrypted: encryptPatientValue(input.address),
    travelHistoryEncrypted: encryptPatientValue(input.travelHistory),
  };
}

export function redactPatientSnapshot(value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) return value;

  const sensitiveKeys = new Set([
    "patientName",
    "dateOfBirth",
    "gender",
    "identityNumber",
    "address",
    "travelHistory",
    "patientNameEncrypted",
    "dateOfBirthEncrypted",
    "genderEncrypted",
    "identityNumberEncrypted",
    "addressEncrypted",
    "travelHistoryEncrypted",
  ]);

  return Object.fromEntries(
    Object.entries(value).map(([key, entry]) => [
      key,
      sensitiveKeys.has(key) && entry !== null && entry !== undefined && entry !== ""
        ? "[REDACTED]"
        : entry,
    ]),
  );
}

export const PATIENT_CRYPTO_CONSTANTS = {
  algorithm: ALGORITHM,
  ivLength: IV_LENGTH,
  authTagLength: AUTH_TAG_LENGTH,
  versionPrefix: VERSION_PREFIX,
} as const;
