import type { User } from "../drizzle/schema";

/**
 * Fields intentionally exposed to the browser for the authenticated UI.
 * Credentials, identifiers used only by the server, facility scope, and
 * lifecycle timestamps stay server-side.
 */
export const SAFE_USER_FIELDS = [
  "id",
  "name",
  "email",
  "role",
  "accountType",
  "organizationRole",
  "isPrimaryAdmin",
  "profilePhotoUrl",
  "avatarPreset",
] as const;

export type SafeUser = Pick<User, (typeof SAFE_USER_FIELDS)[number]>;

export function toSafeUser(user: User): SafeUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    accountType: user.accountType,
    organizationRole: user.organizationRole,
    isPrimaryAdmin: user.isPrimaryAdmin,
    profilePhotoUrl: user.profilePhotoUrl,
    avatarPreset: user.avatarPreset,
  };
}

export const PENDING_USER_FIELDS = [
  "id",
  "name",
  "email",
  "role",
  "accountType",
  "createdAt",
  "isApproved",
] as const;

export type PendingUser = Pick<User, (typeof PENDING_USER_FIELDS)[number]>;

export function toPendingUser(user: User): PendingUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    accountType: user.accountType,
    createdAt: user.createdAt,
    isApproved: user.isApproved,
  };
}
