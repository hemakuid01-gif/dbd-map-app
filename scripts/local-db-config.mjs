export const REQUIRED_LOCAL_TABLES = [
  "users",
  "dbd_cases",
  "auth_audit",
  "provinces",
  "regencies",
  "puskesmas",
  "fasyankes",
];

export function validateLocalDatabaseUrl(databaseUrl) {
  if (!databaseUrl) return "DATABASE_URL belum diisi. Buat dan isi .env.local terlebih dahulu.";

  try {
    const parsed = new URL(databaseUrl);
    if (!parsed.protocol.startsWith("mysql")) return "DATABASE_URL harus memakai protokol mysql:// atau mysql2://.";
    if (!parsed.hostname || !parsed.pathname || parsed.pathname === "/") return "DATABASE_URL harus memuat host dan nama database lokal.";
    return null;
  } catch {
    return "DATABASE_URL tidak memiliki format URL database MySQL yang valid.";
  }
}
