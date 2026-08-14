import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./auth-crypto";

describe("LOCAL_ADMIN_INITIAL_PASSWORD", () => {
  it("is available and can be verified by the local credential mechanism", async () => {
    const password = process.env.LOCAL_ADMIN_INITIAL_PASSWORD;

    expect(password).toBeTruthy();
    expect(password?.length).toBeGreaterThanOrEqual(6);

    const hash = await hashPassword(password!);
    await expect(verifyPassword(password!, hash)).resolves.toBe(true);
  });
});
