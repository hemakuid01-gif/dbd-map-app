import { describe, expect, it } from "vitest";
import { getPostLoginPath, LOCAL_LOGIN_PATH } from "./authRoutes";

describe("local authentication routing", () => {
  it("keeps the public entry point on the local login page", () => {
    expect(LOCAL_LOGIN_PATH).toBe("/login");
  });

  it("routes every successful login to Home", () => {
    expect(getPostLoginPath({ role: "admin", organizationRole: "dinkes_admin" })).toBe("/");
    expect(getPostLoginPath({ role: "user", organizationRole: "facility_admin" })).toBe("/");
    expect(getPostLoginPath({ role: "user", organizationRole: "facility_staff" })).toBe("/");
    expect(getPostLoginPath({ role: "user", organizationRole: null })).toBe("/");
  });

  it("keeps all technical role combinations on Home", () => {
    expect(getPostLoginPath({ role: "admin", organizationRole: "facility_staff" })).toBe("/");
    expect(getPostLoginPath({ role: "admin", organizationRole: "facility_admin" })).toBe("/");
  });
});
