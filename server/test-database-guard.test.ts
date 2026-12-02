import { describe, expect, it } from "vitest";
import { describeRealDatabaseTestSkip, isSafeRealDatabaseTest } from "./test-database-guard";

describe("real database test guard", () => {
  it("accepts only an explicitly marked local test database", () => {
    expect(isSafeRealDatabaseTest("mysql://user:pass@127.0.0.1:3306/dbd_jepara_test", "test")).toBe(true);
    expect(isSafeRealDatabaseTest("mysql://user:pass@localhost:3306/dbd_jepara_test_2026", "test")).toBe(true);
  });

  it("rejects production, remote, and operational database URLs", () => {
    expect(isSafeRealDatabaseTest("mysql://user:pass@127.0.0.1:3306/dbd_jepara_local", "test")).toBe(false);
    expect(isSafeRealDatabaseTest("mysql://user:pass@db.example.test:3306/dbd_jepara_test", "test")).toBe(false);
    expect(isSafeRealDatabaseTest("mysql://user:pass@127.0.0.1:3306/dbd_jepara_test", "production")).toBe(false);
  });

  it("explains why an unsafe real database test is skipped", () => {
    expect(describeRealDatabaseTestSkip("mysql://user:pass@127.0.0.1:3306/dbd_jepara_local", "test")).toContain("Dilewati");
    expect(describeRealDatabaseTestSkip("mysql://user:pass@127.0.0.1:3306/dbd_jepara_test", "test")).toBeNull();
  });
});
