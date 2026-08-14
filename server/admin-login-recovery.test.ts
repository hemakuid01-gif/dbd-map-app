import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

describe("auth.localLogin admin recovery", () => {
  it("authenticates the provisioned Admin Dinkes account using the configured secret", async () => {
    const cookieCalls: Array<{ name: string; value: string }> = [];
    const ctx: TrpcContext = {
      user: null,
      req: { protocol: "https", headers: {}, ip: "127.0.0.1" } as TrpcContext["req"],
      res: {
        cookie: (name: string, value: string) => cookieCalls.push({ name, value }),
      } as TrpcContext["res"],
    };

    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.localLogin({
      email: "admin.jepara@dinkes.go.id",
      password: process.env.LOCAL_ADMIN_INITIAL_PASSWORD!,
    });

    expect(result.role).toBe("admin");
    expect(result.isApproved).toBe(true);
    expect(cookieCalls).toHaveLength(1);
  });
});
