import { describe, expect, it } from "vitest";
import { getFacilityRegistrationPolicy } from "./facility-registration-policy";

describe("getFacilityRegistrationPolicy", () => {
  it("keeps a new facility administrator pending Dinkes approval", () => {
    expect(getFacilityRegistrationPolicy("facility_admin", false)).toMatchObject({ allowed: true, isApproved: false, isActive: true });
  });

  it("routes a staff registration to the existing facility administrator", () => {
    expect(getFacilityRegistrationPolicy("facility_staff", true)).toMatchObject({ allowed: true, isApproved: false, isActive: true, message: expect.stringContaining("Admin Utama") });
  });

  it("does not allow a staff account before the facility has an administrator", () => {
    expect(getFacilityRegistrationPolicy("facility_staff", false)).toMatchObject({ allowed: false, message: expect.stringContaining("belum memiliki Admin Utama") });
  });
});
