import { describe, expect, it } from "vitest";
import { appRouter, MAX_BULK_IMPORT_ROWS } from "./routers";
import type { TrpcContext } from "./_core/context";

type TestUser = NonNullable<TrpcContext["user"]>;

function createAdminContext(): TrpcContext {
  const user: TestUser = {
    id: 1,
    openId: "admin-import-test",
    email: "admin-import@example.com",
    name: "Admin Import",
    loginMethod: "test",
    role: "admin",
    organizationRole: "dinkes_admin",
    isPrimaryAdmin: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

const baseRow = {
  regencyid: 1,
  provinceid: 1,
  latitude: "-6.58",
  longitude: "110.67",
  casescount: 1,
  deathscount: 0,
  severity: "medium",
  reportdate: "2026-10-28",
};

describe("bulk import security", () => {
  it("rejects payloads larger than the configured row limit", async () => {
    const caller = appRouter.createCaller(createAdminContext());
    const tooManyRows = Array.from({ length: MAX_BULK_IMPORT_ROWS + 1 }, () => ({ ...baseRow }));

    await expect(caller.cases.importBulk(tooManyRows)).rejects.toThrow("Impor dibatasi maksimal");
  });
});
