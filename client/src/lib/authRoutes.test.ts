import { describe, expect, it } from "vitest";
import { getPostLoginPath, LOCAL_LOGIN_PATH } from "./authRoutes";

describe("local authentication routing", () => {
  it("keeps the public entry point on the local login page", () => {
    expect(LOCAL_LOGIN_PATH).toBe("/login");
  });

  it("routes Dinkes, facility administrators, and staff to their correct workspace", () => {
    expect(getPostLoginPath({ role: "admin", organizationRole: "dinkes_admin" })).toBe("/admin");
    expect(getPostLoginPath({ role: "user", organizationRole: "facility_admin" })).toBe("/facility");
    expect(getPostLoginPath({ role: "user", organizationRole: "facility_staff" })).toBe("/facility");
    expect(getPostLoginPath({ role: "user", organizationRole: null })).toBe("/map");
  });

  it("keeps facility metadata scoped to the facility portal even if the technical role is admin", () => {
    expect(getPostLoginPath({ role: "admin", organizationRole: "facility_staff" })).toBe("/facility");
    expect(getPostLoginPath({ role: "admin", organizationRole: "facility_admin" })).toBe("/facility");
  });
});
