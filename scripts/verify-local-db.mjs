import "dotenv/config";
import mysql from "mysql2/promise";
import { REQUIRED_LOCAL_TABLES, validateLocalDatabaseUrl } from "./local-db-config.mjs";

const validationError = validateLocalDatabaseUrl(process.env.DATABASE_URL);
if (validationError) {
  console.error(`[db:verify:local] ${validationError}`);
  process.exitCode = 1;
} else {
  let connection;
  try {
    connection = await mysql.createConnection(process.env.DATABASE_URL);
    const [databaseRows] = await connection.query("SELECT DATABASE() AS databaseName");
    const [tableRows] = await connection.query("SHOW TABLES");
    const tableNames = new Set(tableRows.flatMap((row) => Object.values(row).map(String)));
    const missingTables = REQUIRED_LOCAL_TABLES.filter((tableName) => !tableNames.has(tableName));
    const databaseName = databaseRows[0]?.databaseName || "(tidak diketahui)";

    if (missingTables.length) {
      console.error(`[db:verify:local] Terhubung ke ${databaseName}, tetapi tabel wajib belum ada: ${missingTables.join(", ")}. Jalankan pnpm db:migrate:local.`);
      process.exitCode = 2;
    } else {
      console.log(`[db:verify:local] Koneksi lokal berhasil ke ${databaseName}. ${tableNames.size} tabel terdeteksi dan tabel inti tersedia.`);
    }
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error ? String(error.code) : "UNKNOWN";
    console.error(`[db:verify:local] Tidak dapat menghubungkan database lokal (${code}). Periksa MySQL, DATABASE_URL, serta pengguna database.`);
    process.exitCode = 1;
  } finally {
    connection?.destroy();
  }
}
