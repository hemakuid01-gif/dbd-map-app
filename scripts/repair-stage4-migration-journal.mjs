import "dotenv/config";
import mysql from "mysql2/promise";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { assertDestructiveScriptAllowed } from "./destructive-script-guard.mjs";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL tidak tersedia.");
assertDestructiveScriptAllowed({ databaseUrl });

const migrationsDir = resolve(process.cwd(), "drizzle");
const journal = JSON.parse(await readFile(resolve(migrationsDir, "meta/_journal.json"), "utf8"));
const migrationEntries = journal.entries.map((entry) => ({
  ...entry,
  file: `${entry.tag}.sql`,
}));
const localMigrations = [];
for (const entry of migrationEntries) {
  const sql = await readFile(resolve(migrationsDir, entry.file));
  localMigrations.push({ ...entry, hash: createHash("sha256").update(sql).digest("hex") });
}

const db = await mysql.createConnection({ uri: databaseUrl, ssl: { rejectUnauthorized: false } });
const qi = (value) => `\`${String(value).replaceAll("`", "``")}\``;
const hasColumn = async (table, column) => {
  const [rows] = await db.query(
    "SELECT COUNT(*) AS total FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?",
    [table, column],
  );
  return Number(rows[0]?.total ?? 0) === 1;
};
const hasTable = async (table) => {
  const [rows] = await db.query(
    "SELECT COUNT(*) AS total FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?",
    [table],
  );
  return Number(rows[0]?.total ?? 0) === 1;
};
const hasIndex = async (table, index) => {
  const [rows] = await db.query(
    "SELECT COUNT(*) AS total FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?",
    [table, index],
  );
  return Number(rows[0]?.total ?? 0) > 0;
};
const assertColumns = async (table, columns) => {
  const missing = [];
  for (const column of columns) if (!(await hasColumn(table, column))) missing.push(column);
  if (missing.length) throw new Error(`Schema ${table} belum memiliki: ${missing.join(", ")}`);
};

try {
  const [appliedRows] = await db.query("SELECT hash FROM __drizzle_migrations");
  const applied = new Set(appliedRows.map((row) => String(row.hash)));
  const localHashes = new Set(localMigrations.map((entry) => entry.hash));
  const unknownApplied = [...applied].filter((hash) => !localHashes.has(hash));
  if (unknownApplied.length) throw new Error("Journal database memiliki hash migration yang tidak ada di repository.");

  await assertColumns("dbd_cases", [
    "patientNameEncrypted", "dateOfBirthEncrypted", "genderEncrypted", "identityNumberEncrypted",
    "addressEncrypted", "travelHistoryEncrypted", "puskesmasId", "fasyankesId", "age", "weight",
    "clinicalStatus", "patientNameSearchHash",
  ]);
  await assertColumns("users", ["profilePhotoUrl", "avatarPreset", "organizationRole", "facilityKind", "facilityId", "createdBy", "isActive"]);
  for (const table of ["puskesmas", "fasyankes", "login_rate_limits"]) {
    if (!(await hasTable(table))) throw new Error(`Tabel ${table} belum ada.`);
  }
  if (!(await hasIndex("dbd_cases", "dbd_cases_patient_name_search_hash_idx"))) {
    throw new Error("Index patientNameSearchHash belum ada.");
  }

  const legacyColumns = ["patientName", "dateOfBirth", "gender", "identityNumber", "address", "travelHistory"];
  const presentLegacyColumns = [];
  for (const column of legacyColumns) if (await hasColumn("dbd_cases", column)) presentLegacyColumns.push(column);
  if (presentLegacyColumns.length) {
    const expressions = presentLegacyColumns.map((column) => `SUM(${qi(column)} IS NOT NULL) AS ${qi(`${column}_nonnull`)}`).join(", ");
    const [rows] = await db.query(`SELECT COUNT(*) AS total_rows, ${expressions} FROM ${qi("dbd_cases")}`);
    const unsafe = presentLegacyColumns.filter((column) => Number(rows[0]?.[`${column}_nonnull`] ?? 0) > 0);
    if (unsafe.length) throw new Error(`Dibatalkan: kolom PII plaintext masih berisi data (${unsafe.join(", ")}).`);
    await db.query(`ALTER TABLE ${qi("dbd_cases")} ${presentLegacyColumns.map((column) => `DROP COLUMN ${qi(column)}`).join(", ")}`);
    console.log(`Kolom PII plaintext kosong dihapus: ${presentLegacyColumns.join(", ")}`);
  } else {
    console.log("Kolom PII plaintext legacy sudah tidak ada.");
  }

  const repairEntries = localMigrations.filter((entry) => entry.idx >= 5 && entry.idx <= 15);
  const inserted = [];
  for (const entry of repairEntries) {
    if (applied.has(entry.hash)) continue;
    await db.execute("INSERT INTO __drizzle_migrations (hash, created_at) VALUES (?, ?)", [entry.hash, entry.when]);
    inserted.push(entry.tag);
  }
  console.log(JSON.stringify({ repaired: inserted, totalAppliedBefore: applied.size }));
} finally {
  await db.end();
}
