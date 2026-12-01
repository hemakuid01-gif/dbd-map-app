import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from "node:crypto";
import mysql from "mysql2/promise";
import { assertDestructiveScriptAllowed } from "./destructive-script-guard.mjs";

const databaseUrl = process.env.DATABASE_URL;
assertDestructiveScriptAllowed({ databaseUrl });
const legacySecret = process.env.JWT_SECRET;
const patientKeyBase64 = process.env.PATIENT_DATA_ENCRYPTION_KEY_B64;
if (!databaseUrl || !legacySecret || !patientKeyBase64) {
  throw new Error("DATABASE_URL, JWT_SECRET, and PATIENT_DATA_ENCRYPTION_KEY_B64 are required");
}

const legacyKey = createHash("sha256")
  .update(`${legacySecret}:dbd-patient-data:v1`)
  .digest();
const patientKey = Buffer.from(patientKeyBase64, "base64");
if (patientKey.length !== 32) {
  throw new Error("PATIENT_DATA_ENCRYPTION_KEY_B64 must decode to exactly 32 bytes");
}

const legacyPrefix = "enc:v1:";
const prefix = "enc:v2:";

function normalize(value) {
  return value instanceof Date ? value.toISOString().slice(0, 10) : String(value);
}

function encrypt(value) {
  if (value === null || value === undefined || value === "") return null;
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", patientKey, iv);
  const ciphertext = Buffer.concat([cipher.update(normalize(value), "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${prefix}${iv.toString("base64url")}.${authTag.toString("base64url")}.${ciphertext.toString("base64url")}`;
}

function searchHash(value) {
  if (value === null || value === undefined || value === "") return null;
  return createHmac("sha256", patientKey)
    .update(normalize(value).trim().toLocaleLowerCase("id-ID").replace(/\s+/g, " "))
    .digest("hex");
}

function decryptLegacy(value) {
  if (!value?.startsWith(legacyPrefix)) return value;
  const [ivEncoded, authTagEncoded, ciphertextEncoded] = value.slice(legacyPrefix.length).split(".");
  if (!ivEncoded || !authTagEncoded || !ciphertextEncoded) throw new Error("Invalid legacy patient ciphertext");
  const decipher = createDecipheriv("aes-256-gcm", legacyKey, Buffer.from(ivEncoded, "base64url"));
  decipher.setAuthTag(Buffer.from(authTagEncoded, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(ciphertextEncoded, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

function valueForReencryption(plaintext, ciphertext) {
  if (ciphertext?.startsWith(prefix)) return null;
  if (ciphertext?.startsWith(legacyPrefix)) return decryptLegacy(ciphertext);
  return plaintext;
}

const fields = [
  ["patientName", "patientNameEncrypted"],
  ["dateOfBirth", "dateOfBirthEncrypted"],
  ["gender", "genderEncrypted"],
  ["identityNumber", "identityNumberEncrypted"],
  ["address", "addressEncrypted"],
  ["travelHistory", "travelHistoryEncrypted"],
];

const connection = await mysql.createConnection(databaseUrl);
let migratedRows = 0;
let migratedFields = 0;
try {
  const [columnRows] = await connection.query(
    `SELECT COLUMN_NAME AS columnName FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'dbd_cases'`,
  );
  const availableColumns = new Set(columnRows.map((row) => row.columnName));
  const plaintextColumns = fields.map(([plain]) => plain);
  const encryptedColumns = fields.map(([, encrypted]) => encrypted);
  const hasAllEncryptedColumns = encryptedColumns.every((column) => availableColumns.has(column));
  if (!hasAllEncryptedColumns) throw new Error("Encrypted patient columns are missing; apply the schema migration first.");

  if (!plaintextColumns.every((column) => availableColumns.has(column))) {
    console.log("Patient encryption migration already cut over: plaintext columns are absent.");
    process.exit(0);
  }

  if (!availableColumns.has("patientNameSearchHash")) {
    throw new Error("patientNameSearchHash is missing; apply the blind-index migration first.");
  }

  const selectedColumns = fields.flatMap(([plain, encrypted]) => [plain, encrypted]).join(", ");
  const [rows] = await connection.query(`SELECT id, patientNameSearchHash, ${selectedColumns} FROM dbd_cases`);

  for (const row of rows) {
    const updates = [];
    const values = [];
    const patientNameValue = valueForReencryption(row.patientName, row.patientNameEncrypted);
    if (patientNameValue && !row.patientNameSearchHash) {
      updates.push("`patientNameSearchHash` = ?");
      values.push(searchHash(patientNameValue));
    }

    for (const [plain, encrypted] of fields) {
      const plaintext = row[plain];
      const existingCiphertext = row[encrypted];
      const value = valueForReencryption(plaintext, existingCiphertext);
      if (value === null || value === undefined || value === "") {
        if (existingCiphertext?.startsWith(prefix) && plaintext !== null && plaintext !== undefined && plaintext !== "") {
          updates.push(`\`${plain}\` = NULL`);
        }
        continue;
      }
      updates.push(`\`${encrypted}\` = ?, \`${plain}\` = NULL`);
      values.push(encrypt(value));
      migratedFields += 1;
    }

    if (updates.length > 0) {
      values.push(row.id);
      await connection.query(`UPDATE dbd_cases SET ${updates.join(", ")} WHERE id = ?`, values);
      migratedRows += 1;
    }
  }
} finally {
  await connection.end();
}

console.log(`Patient encryption migration complete: ${migratedRows} rows, ${migratedFields} fields migrated.`);
