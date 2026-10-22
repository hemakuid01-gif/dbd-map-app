import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./db", () => ({
  getDb: vi.fn().mockResolvedValue(null),
}));

import { checkRateLimit, getRateLimitKeys, recordLoginAttempt } from "./auth-security";

describe("auth rate limiting", () => {
  const email = "operator@example.com";
  const ip = "203.0.113.10";

  beforeEach(async () => {
    await recordLoginAttempt(email, ip, true);
  });

  it("uses opaque, stable account and IP keys", () => {
    const keys = getRateLimitKeys("Operator@Example.com", ip);
    const repeatedKeys = getRateLimitKeys(email, ip);

    expect(keys).toHaveLength(2);
    expect(keys).toEqual(repeatedKeys);
    expect(keys.every((key) => /^[a-f0-9]{64}$/.test(key))).toBe(true);
    expect(keys.join(" ")).not.toContain("operator@example.com");
    expect(keys.join(" ")).not.toContain(ip);
  });

  it("locks after five failed attempts and resets after success", async () => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await recordLoginAttempt(email, ip, false);
    }

    const locked = await checkRateLimit(email, ip);
    expect(locked.allowed).toBe(false);
    expect(locked.retryAfterSeconds).toBeGreaterThan(0);

    await recordLoginAttempt(email, ip, true);
    await expect(checkRateLimit(email, ip)).resolves.toEqual({ allowed: true });
  });

  it("applies the limit to both the account and the source IP", async () => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await recordLoginAttempt("another@example.com", ip, false);
    }

    const blockedByIp = await checkRateLimit("new@example.com", ip);
    expect(blockedByIp.allowed).toBe(false);
  });
});
