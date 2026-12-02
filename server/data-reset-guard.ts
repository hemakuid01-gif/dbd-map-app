const LOCAL_DATABASE_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

export type DataResetGuardOptions = {
  databaseUrl?: string;
  nodeEnv?: string;
  allowFlag?: string;
};

/**
 * Reset data is a development/local maintenance operation only.
 * This function is intentionally pure so its safety rules can be tested
 * without opening a database connection or changing any data.
 */
export function assertDataResetAllowed({
  databaseUrl = process.env.DATABASE_URL,
  nodeEnv = process.env.NODE_ENV,
  allowFlag = process.env.ALLOW_DATA_RESET,
}: DataResetGuardOptions = {}) {
  if (nodeEnv === "production") {
    throw new Error("Reset data ditolak: operasi ini tidak boleh dijalankan pada production.");
  }

  if (!databaseUrl) {
    throw new Error("Reset data ditolak: DATABASE_URL tidak tersedia.");
  }

  let host: string;
  try {
    host = new URL(databaseUrl).hostname.replace(/^\[|\]$/g, "");
  } catch {
    throw new Error("Reset data ditolak: DATABASE_URL tidak valid.");
  }

  if (!LOCAL_DATABASE_HOSTS.has(host)) {
    throw new Error("Reset data ditolak: database harus berada pada host lokal.");
  }

  if (allowFlag !== "yes") {
    throw new Error("Reset data ditolak: set ALLOW_DATA_RESET=yes secara sengaja untuk database lokal.");
  }

  return host;
}
