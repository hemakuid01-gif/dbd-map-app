const LOCAL_DATABASE_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

export function assertDestructiveScriptAllowed({
  databaseUrl = process.env.DATABASE_URL,
  nodeEnv = process.env.NODE_ENV,
  allowFlag = process.env.ALLOW_DESTRUCTIVE_SCRIPT,
} = {}) {
  if (!databaseUrl) {
    throw new Error("Script destruktif ditolak: DATABASE_URL tidak tersedia.");
  }

  let host;
  try {
    host = new URL(databaseUrl).hostname.replace(/^\[|\]$/g, "");
  } catch {
    throw new Error("Script destruktif ditolak: DATABASE_URL tidak valid.");
  }

  if (nodeEnv === "production") {
    throw new Error(`Script destruktif ditolak: NODE_ENV=production (host: ${host}).`);
  }

  if (!LOCAL_DATABASE_HOSTS.has(host)) {
    throw new Error(`Script destruktif ditolak: database bukan host lokal (host: ${host}).`);
  }

  if (allowFlag !== "yes") {
    throw new Error(
      `Script destruktif ditolak: set ALLOW_DESTRUCTIVE_SCRIPT=yes secara sengaja untuk host lokal ${host}.`,
    );
  }

  return host;
}
