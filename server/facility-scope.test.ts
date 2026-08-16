import { describe, expect, it } from "vitest";
import type { User } from "../drizzle/schema";
import { getUserFacilityScope } from "./db";

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 51,
    openId: "facility-user",
    name: "Petugas Fasilitas",
    email: "petugas@contoh.id",
    profilePhotoUrl: null,
    avatarPreset: null,
    passwordHash: null,
    loginMethod: "local",
    role: "user",
    accountType: "puskesmas",
    organizationRole: "facility_staff",
    facilityKind: "puskesmas",
    facilityId: 9,
    createdBy: 2,
    isActive: true,
    isApproved: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
    ...overrides,
  };
}

describe("facility account scope", () => {
  it("returns the linked facility for an active approved facility account", () => {
    expect(getUserFacilityScope(makeUser())).toEqual({ facilityKind: "puskesmas", facilityId: 9 });
  });

  it("does not return a scope for inactive, unapproved, or unlinked accounts", () => {
    expect(getUserFacilityScope(makeUser({ isActive: false }))).toBeNull();
    expect(getUserFacilityScope(makeUser({ isApproved: false }))).toBeNull();
    expect(getUserFacilityScope(makeUser({ facilityId: null }))).toBeNull();
  });

  it("keeps the Dinkes admin outside a single-facility scope", () => {
    expect(getUserFacilityScope(makeUser({ role: "admin", organizationRole: "dinkes_admin", facilityKind: null, facilityId: null }))).toBeNull();
  });
});
