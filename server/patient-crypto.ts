import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";
import { ENV } from "./_core/env";

const VERSION_PREFIX = "enc:v2:";
const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;

function getPatientKey() {
  if (!ENV.patientEncryptionKey) {
    throw new Error("PATIENT_DATA_ENCRYPTION_KEY_B64 is required to encrypt patient data");
  }

  const key = Buffer.from(ENV.patientEncryptionKey, "base64");
  if (key.length !== 32) {
    throw new Error("PATIENT_DATA_ENCRYPTION_KEY_B64 must decode to exactly 32 bytes");
  }
  return key;
}

function encryptWithKey(value: unknown, key: Buffer, prefix: string): string | null {
  if (value === undefined || value === null || value === "") return null;

  const normalized = value instanceof Date
    ? value.toISOString().slice(0, 10)
    : String(value);
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const ciphertext = Buffer.concat([cipher.update(normalized, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `${prefix}${iv.toString("base64url")}.${authTag.toString("base64url")}.${ciphertext.toString("base64url")}`;
}

export function encryptPatientValue(value: unknown): string | null {
  return encryptWithKey(value, getPatientKey(), VERSION_PREFIX);
}

function decryptWithKey(value: string, key: Buffer, prefix: string): string {
  const encoded = value.slice(prefix.length).split(".");
  if (encoded.length !== 3) throw new Error("Invalid encrypted patient value");

  const [ivEncoded, authTagEncoded, ciphertextEncoded] = encoded;
  const decipher = createDecipheriv(
    ALGORITHM,
    key,
    Buffer.from(ivEncoded, "base64url"),
  );
  decipher.setAuthTag(Buffer.from(authTagEncoded, "base64url"));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(ciphertextEncoded, "base64url")),
    decipher.final(),
  ]);

  return plaintext.toString("utf8");
}

export function decryptPatientValue(value: string | null | undefined): string | null {
  if (value === undefined || value === null || value === "") return null;
  if (value.startsWith(VERSION_PREFIX)) return decryptWithKey(value, getPatientKey(), VERSION_PREFIX);
  throw new Error("Unsupported patient data format; encrypted v2 ciphertext is required");
}

export function isEncryptedPatientValue(value: string | null | undefined) {
  return Boolean(value?.startsWith(VERSION_PREFIX));
}

export type PatientSensitiveInput = {
  patientName?: string | null;
  dateOfBirth?: Date | string | null;
  gender?: "male" | "female" | "other" | null;
  identityNumber?: string | null;
  address?: string | null;
  travelHistory?: string | null;
};

export function encryptPatientFields(input: PatientSensitiveInput) {
  const patientNameSearchHash = createPatientSearchHash(input.patientName);
  return {
    patientNameEncrypted: encryptPatientValue(input.patientName),
    patientNameSearchHash,
    dateOfBirthEncrypted: encryptPatientValue(input.dateOfBirth),
    genderEncrypted: encryptPatientValue(input.gender),
    identityNumberEncrypted: encryptPatientValue(input.identityNumber),
    addressEncrypted: encryptPatientValue(input.address),
    travelHistoryEncrypted: encryptPatientValue(input.travelHistory),
  };
}

export function createPatientSearchHash(value: string | null | undefined): string | null {
  if (!value?.trim()) return null;
  return createHmac("sha256", getPatientKey())
    .update(value.trim().toLocaleLowerCase("id-ID").replace(/\s+/g, " "))
    .digest("hex");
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
