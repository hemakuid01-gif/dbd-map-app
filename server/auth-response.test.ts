import { describe, expect, it, vi } from "vitest";
import type { User } from "../drizzle/schema";
import type { TrpcContext } from "./_core/context";
import { SAFE_USER_FIELDS, toPendingUser } from "./auth-response";

const mocks = vi.hoisted(() => ({
  getUserByLoginIdentifier: vi.fn(),
  verifyPassword: vi.fn(),
  createSessionToken: vi.fn(),
}));

vi.mock("./db", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./db")>()),
  getUserByLoginIdentifier: mocks.getUserByLoginIdentifier,
}));

vi.mock("./auth-crypto", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./auth-crypto")>()),
  verifyPassword: mocks.verifyPassword,
}));

vi.mock("./_core/sdk", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./_core/sdk")>()),
  sdk: {
    ...(await importOriginal<typeof import("./_core/sdk")>()).sdk,
    createSessionToken: mocks.createSessionToken,
  },
}));

import { appRouter } from "./routers";

const user = {
  id: 7,
  openId: "local_user_7",
  name: "Test User",
  email: "test@example.com",
  username: "testuser",
  profilePhotoUrl: null,
  avatarPreset: "teal-shield",
  passwordHash: "credential-hash-not-for-client",
  loginMethod: "local",
  role: "admin" as const,
  accountType: "dinkes_operator" as const,
  organizationRole: "dinkes_admin" as const,
  facilityKind: null,
  facilityId: null,
  createdBy: null,
  isActive: true,
  isApproved: true,
  isPrimaryAdmin: true,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
  lastSignedIn: new Date("2026-01-01T00:00:00.000Z"),
} satisfies User;

function createContext(currentUser: User | null): TrpcContext {
  return {
    user: currentUser,
    req: {
      protocol: "https",
      headers: {},
      ip: "203.0.113.20",
    } as TrpcContext["req"],
    res: {
      cookie: vi.fn(),
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

describe("auth response sanitization", () => {
  it("keeps pending approval responses to the fields used by the approval UI", () => {
    const result = toPendingUser(user);

    expect(Object.keys(result)).toEqual(["id", "name", "email", "role", "accountType", "createdAt", "isApproved"]);
    expect(result).toMatchObject({ id: user.id, name: user.name, email: user.email, role: user.role, accountType: user.accountType, isApproved: user.isApproved });
    expect(result).not.toHaveProperty("passwordHash");
    expect(result).not.toHaveProperty("facilityId");
    expect(result).not.toHaveProperty("organizationRole");
  });

  it("auth.me returns exactly the browser allowlist", async () => {
    const caller = appRouter.createCaller(createContext(user));

    const result = await caller.auth.me();

    expect(result).not.toBeNull();
    expect(Object.keys(result ?? {}).sort()).toEqual([...SAFE_USER_FIELDS].sort());
    expect(result).not.toHaveProperty("passwordHash");
    expect(result).not.toHaveProperty("openId");
    expect(result).not.toHaveProperty("facilityId");
    expect(result).not.toHaveProperty("isActive");
  });

  it("localLogin authenticates a valid account and returns only the allowlist", async () => {
    mocks.getUserByLoginIdentifier.mockResolvedValue(user);
    mocks.verifyPassword.mockResolvedValue(true);
    mocks.createSessionToken.mockResolvedValue("test-session-token");

    const caller = appRouter.createCaller(createContext(null));
    const result = await caller.auth.localLogin({ email: "test@example.com", password: "valid-password" });

    expect(result).toMatchObject({ id: user.id, email: user.email, role: user.role });
    expect(Object.keys(result).sort()).toEqual([...SAFE_USER_FIELDS].sort());
    expect(result).not.toHaveProperty("passwordHash");
    expect(result).not.toHaveProperty("username");
    expect(result).not.toHaveProperty("openId");
    expect(mocks.verifyPassword).toHaveBeenCalledWith("valid-password", user.passwordHash);
  });
});
