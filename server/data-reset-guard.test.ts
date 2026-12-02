import { describe, expect, it } from "vitest";
import { assertDataResetAllowed } from "./data-reset-guard";

const localDatabaseUrl = "mysql://user:password@127.0.0.1:3306/dbd_jepara_local";

describe("assertDataResetAllowed", () => {
  it("rejects production even with the explicit flag", () => {
    expect(() => assertDataResetAllowed({
      databaseUrl: localDatabaseUrl,
      nodeEnv: "production",
      allowFlag: "yes",
    })).toThrow("production");
  });

  it("rejects a remote database host", () => {
    expect(() => assertDataResetAllowed({
      databaseUrl: "mysql://user:password@db.example.com:3306/dbd_jepara_local",
      nodeEnv: "development",
      allowFlag: "yes",
    })).toThrow("host lokal");
  });

  it("rejects without an explicit opt-in flag", () => {
    expect(() => assertDataResetAllowed({
      databaseUrl: localDatabaseUrl,
      nodeEnv: "development",
      allowFlag: "no",
    })).toThrow("ALLOW_DATA_RESET=yes");
  });

  it("accepts only a local database, non-production environment, and explicit flag", () => {
    expect(assertDataResetAllowed({
      databaseUrl: localDatabaseUrl,
      nodeEnv: "development",
      allowFlag: "yes",
    })).toBe("127.0.0.1");
  });
});
