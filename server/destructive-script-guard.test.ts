import { describe, expect, it } from "vitest";
// @ts-expect-error The guard is a small Node ESM helper consumed by .mjs scripts.
import { assertDestructiveScriptAllowed } from "../scripts/destructive-script-guard.mjs";

const localUrl = "mysql://user:secret@127.0.0.1:3306/dbd_jepara_local";

function rejected(options: Parameters<typeof assertDestructiveScriptAllowed>[0], message: string) {
  expect(() => assertDestructiveScriptAllowed(options)).toThrow(message);
}

describe("destructive script guard", () => {
  it("rejects a missing database URL", () => {
    rejected({ databaseUrl: "", nodeEnv: "development", allowFlag: "yes" }, "DATABASE_URL tidak tersedia");
  });

  it("rejects an unreadable database URL without exposing it", () => {
    const url = "not-a-database-url-with-secret";
    try {
      assertDestructiveScriptAllowed({ databaseUrl: url, nodeEnv: "development", allowFlag: "yes" });
      throw new Error("expected rejection");
    } catch (error) {
      expect(String(error)).not.toContain(url);
      expect(String(error)).toContain("DATABASE_URL tidak valid");
    }
  });

  it("rejects production even on localhost", () => {
    rejected({ databaseUrl: localUrl, nodeEnv: "production", allowFlag: "yes" }, "NODE_ENV=production");
  });

  it("rejects non-local database hosts", () => {
    const remoteUrl = "mysql://user:secret@db.example.test:3306/dbd_jepara_local";
    rejected({ databaseUrl: remoteUrl, nodeEnv: "development", allowFlag: "yes" }, "host: db.example.test");
  });

  it("rejects without the explicit yes flag", () => {
    rejected({ databaseUrl: localUrl, nodeEnv: "development", allowFlag: "no" }, "ALLOW_DESTRUCTIVE_SCRIPT=yes");
  });

  it.each(["localhost", "127.0.0.1", "[::1]"]) ("allows local host %s when all conditions pass", (host) => {
    const url = `mysql://user:secret@${host}:3306/dbd_jepara_local`;
    expect(assertDestructiveScriptAllowed({ databaseUrl: url, nodeEnv: "development", allowFlag: "yes" })).toBe(
      host.replace(/^\[|\]$/g, ""),
    );
  });
});
