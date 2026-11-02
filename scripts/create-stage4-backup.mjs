import "dotenv/config";
import mysql from "/home/ubuntu/dbd-map-app/node_modules/mysql2/promise.js";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

const raw = process.env.DATABASE_URL;
if (!raw) throw new Error("DATABASE_URL tidak tersedia");
const url = new URL(raw);
const database = decodeURIComponent(url.pathname.replace(/^\//, ""));
const connection = await mysql.createConnection({
  uri: raw,
  ssl: { rejectUnauthorized: false },
});
try {
  const [tableRows] = await connection.query(
    "SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = 'BASE TABLE' ORDER BY TABLE_NAME",
  );
  const tables = tableRows.map((row) => row.TABLE_NAME);
  const chunks = [
    `-- DBD Jepara logical backup\n-- Database: ${database}\n-- Created: ${new Date().toISOString()}\n`,
    "SET FOREIGN_KEY_CHECKS=0;\nSET SQL_MODE='NO_AUTO_VALUE_ON_ZERO';\n",
  ];
  const quoteIdentifier = (value) => `\`${String(value).replaceAll("`", "``")}\``;
  const sqlValue = (value) => {
    if (value === null || value === undefined) return "NULL";
    if (Buffer.isBuffer(value)) return `X'${value.toString("hex")}'`;
    if (value instanceof Date) return `'${value.toISOString().replace("T", " ").replace("Z", "")}'`;
    if (typeof value === "number" || typeof value === "bigint") return String(value);
    if (typeof value === "boolean") return value ? "1" : "0";
    return `'${String(value).replaceAll("\\", "\\\\").replaceAll("'", "\\'").replaceAll("\n", "\\n").replaceAll("\r", "\\r")}'`;
  };
  for (const table of tables) {
    const identifier = quoteIdentifier(table);
    const [createRows] = await connection.query(`SHOW CREATE TABLE ${identifier}`);
    const createSql = createRows[0]?.["Create Table"] ?? createRows[0]?.["Create Table "];
    if (!createSql) throw new Error(`Tidak dapat membaca struktur tabel ${table}`);
    chunks.push(`\nDROP TABLE IF EXISTS ${identifier};\n${createSql};\n`);
    const [rows] = await connection.query(`SELECT * FROM ${identifier}`);
    if (rows.length === 0) continue;
    const columns = Object.keys(rows[0]).map(quoteIdentifier).join(", ");
    for (let start = 0; start < rows.length; start += 200) {
      const batch = rows.slice(start, start + 200);
      const values = batch.map((row) => `(${Object.values(row).map(sqlValue).join(", ")})`).join(",\n");
      chunks.push(`INSERT INTO ${identifier} (${columns}) VALUES\n${values};\n`);
    }
  }
  chunks.push("\nSET FOREIGN_KEY_CHECKS=1;\n");
  const timestamp = new Date().toISOString().replaceAll(":", "-").replaceAll(".", "-");
  const dir = "/home/ubuntu/db-backups";
  await fs.mkdir(dir, { recursive: true, mode: 0o700 });
  const output = path.join(dir, `dbd-jepara-before-stage4-${timestamp}.sql`);
  const content = chunks.join("");
  await fs.writeFile(output, content, { mode: 0o600 });
  const hash = crypto.createHash("sha256").update(content).digest("hex");
  const checksum = `${output}.sha256`;
  await fs.writeFile(checksum, `${hash}  ${path.basename(output)}\n`, { mode: 0o600 });
  const stat = await fs.stat(output);
  console.log(JSON.stringify({ output, checksum, tables: tables.length, bytes: stat.size, sha256: hash }));
} finally {
  await connection.end();
}
