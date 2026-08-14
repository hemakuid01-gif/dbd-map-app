import { createCipheriv, createHash, randomBytes } from "node:crypto";
import mysql from "mysql2/promise";

const databaseUrl = process.env.DATABASE_URL;
const cookieSecret = process.env.JWT_SECRET;
if (!databaseUrl || !cookieSecret) {
  throw new Error("DATABASE_URL and JWT_SECRET are required");
}

const key = createHash("sha256")
  .update(`${cookieSecret}:dbd-patient-data:v1`)
  .digest();
const prefix = "enc:v1:";

function encrypt(value) {
  if (value === null || value === undefined || value === "") return null;
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(String(value), "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${prefix}${iv.toString("base64url")}.${authTag.toString("base64url")}.${ciphertext.toString("base64url")}`;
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
  const [rows] = await connection.query(
    `SELECT id, ${fields.flatMap(([plain, encrypted]) => [plain, encrypted]).join(", ")} FROM dbd_cases`,
  );

  for (const row of rows) {
    const updates = [];
    const values = [];
    for (const [plain, encrypted] of fields) {
      const plaintext = row[plain];
      const existingCiphertext = row[encrypted];
      if ((plaintext === null || plaintext === undefined || plaintext === "") || existingCiphertext) continue;
      updates.push(`\`${encrypted}\` = ?, \`${plain}\` = NULL`);
      values.push(encrypt(plaintext));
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
