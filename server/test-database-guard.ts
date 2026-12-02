const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

/**
 * Real database tests are opt-in. They may run only against a local database
 * whose name is explicitly marked as a test database (for example dbd_jepara_test)
 * and while Vitest sets NODE_ENV=test.
 */
export function isSafeRealDatabaseTest(databaseUrl = process.env.DATABASE_URL, nodeEnv = process.env.NODE_ENV): boolean {
  if (nodeEnv !== "test" || !databaseUrl) return false;

  try {
    const parsed = new URL(databaseUrl);
    if (!parsed.protocol.startsWith("mysql")) return false;
    if (!LOCAL_HOSTS.has(parsed.hostname)) return false;

    const databaseName = decodeURIComponent(parsed.pathname.replace(/^\//, ""));
    return /(?:^|[_-])test(?:$|[_-])/i.test(databaseName);
  } catch {
    return false;
  }
}

export function describeRealDatabaseTestSkip(databaseUrl = process.env.DATABASE_URL, nodeEnv = process.env.NODE_ENV): string | null {
  if (isSafeRealDatabaseTest(databaseUrl, nodeEnv)) return null;
  return "Dilewati: test database sungguhan hanya boleh memakai NODE_ENV=test dan DATABASE_URL MySQL lokal dengan nama database bertanda test.";
}
