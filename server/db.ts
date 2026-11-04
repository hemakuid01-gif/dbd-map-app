import { eq, sql, and, gte, lte, like, or, asc, desc, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, User, users, provinces, regencies, puskesmas, fasyankes, dbdCases, InsertDBDCase, authAudit } from "../drizzle/schema";
import { ENV } from './_core/env';
import { createPatientSearchHash, decryptPatientValue, encryptPatientFields, type PatientSensitiveInput } from './patient-crypto';
import { buildMonthlyAreaPriorities, type MonthlyAreaSourceRow } from './monthly-area-priority';

function decryptGender(value: string | null | undefined): "male" | "female" | "other" | null {
  const decrypted = decryptPatientValue(value);
  return decrypted === "male" || decrypted === "female" || decrypted === "other" ? decrypted : null;
}

type PatientDecryptedFields = {
  patientName: string | null;
  dateOfBirth: string | null;
  gender: "male" | "female" | "other" | null;
  identityNumber: string | null;
  address: string | null;
  travelHistory: string | null;
};

type PatientEncryptedColumns = {
  patientNameEncrypted: unknown;
  patientNameSearchHash: unknown;
  dateOfBirthEncrypted: unknown;
  genderEncrypted: unknown;
  identityNumberEncrypted: unknown;
  addressEncrypted: unknown;
  travelHistoryEncrypted: unknown;
};

export function canBePrimaryAdmin(user: Pick<User, "role" | "organizationRole"> | null | undefined): boolean {
  return user?.role === "admin" && user.organizationRole === "dinkes_admin";
}

function decryptPatientRow<T extends PatientEncryptedColumns>(row: T): Omit<T, keyof PatientEncryptedColumns> & PatientDecryptedFields {
  const {
    patientNameEncrypted,
    patientNameSearchHash: _patientNameSearchHash,
    dateOfBirthEncrypted,
    genderEncrypted,
    identityNumberEncrypted,
    addressEncrypted,
    travelHistoryEncrypted,
    ...publicRow
  } = row;

  return {
    ...publicRow,
    patientName: decryptPatientValue(patientNameEncrypted as string | null | undefined),
    dateOfBirth: decryptPatientValue(dateOfBirthEncrypted as string | null | undefined),
    gender: decryptGender(genderEncrypted as string | null | undefined),
    identityNumber: decryptPatientValue(identityNumberEncrypted as string | null | undefined),
    address: decryptPatientValue(addressEncrypted as string | null | undefined),
    travelHistory: decryptPatientValue(travelHistoryEncrypted as string | null | undefined),
  };
}

export type DBDCaseInput = Omit<InsertDBDCase, keyof PatientSensitiveInput> & PatientSensitiveInput;

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const existingRows = await db.select({ role: users.role, organizationRole: users.organizationRole })
      .from(users)
      .where(eq(users.openId, user.openId))
      .limit(1);
    const existing = existingRows[0];
    const isOwnerBootstrap = user.openId === ENV.ownerOpenId;

    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "username", "loginMethod", "passwordHash"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (isOwnerBootstrap && !existing) {
      values.role = 'admin';
    }

    if (user.accountType !== undefined) {
      values.accountType = user.accountType;
      updateSet.accountType = user.accountType;
    }
    if (user.organizationRole !== undefined) {
      values.organizationRole = user.organizationRole;
      updateSet.organizationRole = user.organizationRole;
    } else if (isOwnerBootstrap && !existing) {
      values.organizationRole = "dinkes_admin";
    }
    if (user.facilityKind !== undefined) {
      values.facilityKind = user.facilityKind;
      updateSet.facilityKind = user.facilityKind;
    }
    if (user.facilityId !== undefined) {
      values.facilityId = user.facilityId;
      updateSet.facilityId = user.facilityId;
    }
    if (user.createdBy !== undefined) {
      values.createdBy = user.createdBy;
      updateSet.createdBy = user.createdBy;
    }
    if (user.isActive !== undefined) {
      values.isActive = user.isActive;
      updateSet.isActive = user.isActive;
    }
    if (user.isApproved !== undefined) {
      values.isApproved = user.isApproved;
      updateSet.isApproved = user.isApproved;
    }

    if (isOwnerBootstrap && !existing) {
      values.isApproved = true;
    }

    const effectiveRole = user.role ?? existing?.role ?? (isOwnerBootstrap ? "admin" : undefined);
    const effectiveOrganizationRole = user.organizationRole ?? existing?.organizationRole ?? (isOwnerBootstrap ? "dinkes_admin" : undefined);
    const requestedPrimary = isOwnerBootstrap ? true : user.isPrimaryAdmin;
    if (requestedPrimary !== undefined) {
      const eligible = canBePrimaryAdmin({ role: effectiveRole, organizationRole: effectiveOrganizationRole });
      values.isPrimaryAdmin = eligible && requestedPrimary;
      updateSet.isPrimaryAdmin = eligible && requestedPrimary;
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getUserByLoginIdentifier(identifier: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user by login identifier: database not available");
    return undefined;
  }

  const normalized = identifier.trim().toLowerCase();
  const result = await db.select().from(users)
    .where(or(eq(users.email, normalized), eq(users.username, normalized)))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getUsersForAdmin() {
  const db = await getDb();
  if (!db) return [];

  return db.select({
    id: users.id,
    openId: users.openId,
    name: users.name,
    email: users.email,
    role: users.role,
    accountType: users.accountType,
    organizationRole: users.organizationRole,
    facilityKind: users.facilityKind,
    facilityId: users.facilityId,
    isActive: users.isActive,
    isApproved: users.isApproved,
    isPrimaryAdmin: users.isPrimaryAdmin,
    createdAt: users.createdAt,
    updatedAt: users.updatedAt,
    lastSignedIn: users.lastSignedIn,
  }).from(users).orderBy(desc(users.createdAt));
}

type AccountType = "puskesmas" | "rs_fasyankes" | "dinkes_operator";
type AccountListInput = {
  isApproved: boolean;
  limit: number;
  offset: number;
  search?: string;
  accountType?: AccountType;
  organizationRoles?: Array<"dinkes_admin" | "facility_admin" | "facility_staff">;
};

function buildAccountListWhere(input: Pick<AccountListInput, "isApproved" | "search" | "accountType" | "organizationRoles">) {
  const conditions = [eq(users.isApproved, input.isApproved)];
  if (input.accountType) conditions.push(eq(users.accountType, input.accountType));
  if (input.organizationRoles?.length) conditions.push(inArray(users.organizationRole, input.organizationRoles));
  const search = input.search?.trim();
  if (search) {
    const pattern = `%${search}%`;
    conditions.push(or(like(users.name, pattern), like(users.email, pattern))!);
  }
  return and(...conditions);
}

const accountSelect = {
  id: users.id,
  openId: users.openId,
  name: users.name,
  email: users.email,
  role: users.role,
  accountType: users.accountType,
  organizationRole: users.organizationRole,
  facilityKind: users.facilityKind,
  facilityId: users.facilityId,
  isActive: users.isActive,
  isApproved: users.isApproved,
  isPrimaryAdmin: users.isPrimaryAdmin,
  createdAt: users.createdAt,
  updatedAt: users.updatedAt,
  lastSignedIn: users.lastSignedIn,
};

export async function getUsersForAdminPaginated(input: AccountListInput) {
  const db = await getDb();
  if (!db) return { items: [], total: 0 };

  const whereClause = buildAccountListWhere(input);
  const [items, countRows] = await Promise.all([
    db.select(accountSelect).from(users).where(whereClause).orderBy(desc(users.createdAt)).limit(input.limit).offset(input.offset),
    db.select({ total: sql<number>`count(*)` }).from(users).where(whereClause),
  ]);

  return { items, total: Number(countRows[0]?.total ?? 0) };
}

export async function getUsersForAdminExport(input: Pick<AccountListInput, "isApproved" | "search" | "accountType" | "organizationRoles">) {
  const db = await getDb();
  if (!db) return [];
  return db.select(accountSelect).from(users).where(buildAccountListWhere(input)).orderBy(desc(users.createdAt));
}

function csvCell(value: string | number | boolean | Date | null | undefined) {
  const text = value instanceof Date ? value.toISOString() : String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

export function createAccountCsv(rows: Awaited<ReturnType<typeof getUsersForAdminExport>>) {
  const header = ["ID", "Nama/Instansi", "Email", "Kategori Akun", "Role", "Status", "Tanggal Daftar", "Login Terakhir"];
  const lines = rows.map((row) => [
    row.id,
    row.name,
    row.email,
    row.accountType,
    row.role,
    row.isApproved ? "Disetujui" : "Menunggu Persetujuan",
    row.createdAt,
    row.lastSignedIn,
  ].map(csvCell).join(","));
  return [header.map(csvCell).join(","), ...lines].join("\n");
}

const ADMIN_ACCOUNT_ACTIONS = [
  "admin_approve_user",
  "admin_reject_user",
  "admin_delete_user",
  "admin_update_user",
  "admin_reset_password",
  "login_failed_not_found",
  "login_failed_wrong_password",
  "login_rate_limited",
] as const;

export async function getAccountStatusStats() {
  const db = await getDb();
  if (!db) return { approved: 0, pending: 0, rejected: 0 };

  const [approvedRows, pendingRows, rejectedRows] = await Promise.all([
    db.select({ total: sql<number>`count(*)` }).from(users).where(eq(users.isApproved, true)),
    db.select({ total: sql<number>`count(*)` }).from(users).where(eq(users.isApproved, false)),
    db.select({ total: sql<number>`count(*)` }).from(authAudit).where(eq(authAudit.action, "admin_reject_user")),
  ]);

  return {
    approved: Number(approvedRows[0]?.total ?? 0),
    pending: Number(pendingRows[0]?.total ?? 0),
    rejected: Number(rejectedRows[0]?.total ?? 0),
  };
}

export async function getAdminAccountActivity(input: {
  limit: number;
  offset: number;
  search?: string;
  action?: (typeof ADMIN_ACCOUNT_ACTIONS)[number];
}) {
  const db = await getDb();
  if (!db) return { items: [], total: 0 };

  const conditions = [inArray(authAudit.action, [...ADMIN_ACCOUNT_ACTIONS])];
  if (input.action) conditions.push(eq(authAudit.action, input.action));
  const search = input.search?.trim();
  if (search) {
    const pattern = `%${search}%`;
    conditions.push(or(like(authAudit.email, pattern), like(authAudit.details, pattern))!);
  }
  const whereClause = and(...conditions);

  const [items, countRows] = await Promise.all([
    db.select({
      id: authAudit.id,
      actorEmail: authAudit.email,
      action: authAudit.action,
      details: authAudit.details,
      ipAddress: authAudit.ipAddress,
      createdAt: authAudit.createdAt,
    }).from(authAudit).where(whereClause).orderBy(desc(authAudit.createdAt)).limit(input.limit).offset(input.offset),
    db.select({ total: sql<number>`count(*)` }).from(authAudit).where(whereClause),
  ]);

  return { items, total: Number(countRows[0]?.total ?? 0) };
}

export async function getLoginSecurityAlert() {
  const db = await getDb();
  const windowMinutes = 15;
  const threshold = 3;
  if (!db) {
    return { windowMinutes, threshold, failedAttempts: 0, rateLimitedAttempts: 0, level: "normal" as const, topTargets: [] };
  }

  const cutoff = new Date(Date.now() - windowMinutes * 60 * 1000);
  const suspiciousActions = ["login_failed_not_found", "login_failed_wrong_password", "login_rate_limited"];
  const [countRows, rateLimitedRows, topTargets] = await Promise.all([
    db.select({ total: sql<number>`count(*)` }).from(authAudit).where(and(inArray(authAudit.action, suspiciousActions), gte(authAudit.createdAt, cutoff))),
    db.select({ total: sql<number>`count(*)` }).from(authAudit).where(and(eq(authAudit.action, "login_rate_limited"), gte(authAudit.createdAt, cutoff))),
    db.select({ email: authAudit.email, total: sql<number>`count(*)` }).from(authAudit)
      .where(and(inArray(authAudit.action, suspiciousActions), gte(authAudit.createdAt, cutoff)))
      .groupBy(authAudit.email)
      .orderBy(desc(sql<number>`count(*)`))
      .limit(3),
  ]);

  const failedAttempts = Number(countRows[0]?.total ?? 0);
  const rateLimitedAttempts = Number(rateLimitedRows[0]?.total ?? 0);
  const level = rateLimitedAttempts > 0 || failedAttempts >= 5 ? "critical" : failedAttempts >= threshold ? "warning" : "normal";

  return {
    windowMinutes,
    threshold,
    failedAttempts,
    rateLimitedAttempts,
    level,
    topTargets: topTargets.map((target) => ({ email: target.email, total: Number(target.total) })),
  };
}

export async function updateUserRole(userId: number, role: "user" | "admin") {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const target = await db.select({ id: users.id, openId: users.openId, role: users.role })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  const existing = target[0];
  if (!existing) throw new Error("User not found");
  if (existing.openId === ENV.ownerOpenId && role !== "admin") {
    throw new Error("The project owner must remain an admin");
  }

  await db.update(users).set({ role }).where(eq(users.id, userId));
  return { success: true, userId, role } as const;
}

export async function updateManagedUser(input: {
  userId: number;
  name: string;
  accountType: "puskesmas" | "rs_fasyankes" | "dinkes_operator";
  role: "user" | "admin";
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const target = await db.select({ id: users.id, openId: users.openId, email: users.email, role: users.role })
    .from(users)
    .where(eq(users.id, input.userId))
    .limit(1);
  const existing = target[0];
  if (!existing) throw new Error("User not found");
  if (existing.openId === ENV.ownerOpenId && input.role !== "admin") {
    throw new Error("The project owner must remain an admin");
  }

  await db.update(users).set({
    name: input.name,
    accountType: input.accountType,
    role: input.role,
  }).where(eq(users.id, input.userId));

  return { success: true, userId: input.userId, email: existing.email } as const;
}

export async function deleteManagedUser(userId: number, actorUserId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  if (userId === actorUserId) throw new Error("You cannot delete your own account");

  const target = await db.select({ id: users.id, openId: users.openId, email: users.email, role: users.role })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  const existing = target[0];
  if (!existing) throw new Error("User not found");
  if (existing.openId === ENV.ownerOpenId) throw new Error("The project owner account cannot be deleted");

  if (existing.role === "admin") {
    const admins = await db.select({ id: users.id }).from(users).where(eq(users.role, "admin"));
    if (admins.length <= 1) throw new Error("At least one administrator must remain in the system");
  }

  await db.delete(users).where(eq(users.id, userId));
  return { success: true, userId, email: existing.email } as const;
}

/**
 * Get all provinces
 */
export async function getProvinces() {
  const db = await getDb();
  if (!db) return [];

  try {
    const result = await db.select().from(provinces);
    return result || [];
  } catch (error) {
    console.error("Error fetching provinces:", error);
    return [];
  }
}

/**
 * Get regencies by province
 */
export async function getRegenciesByProvince(provinceId: number) {
  const db = await getDb();
  if (!db) return [];

  try {
    const result = await db.select().from(regencies).where(eq(regencies.provinceId, provinceId));
    return result || [];
  } catch (error) {
    console.error("Error fetching regencies:", error);
    return [];
  }
}

export async function getPuskesmas(regencyId?: number) {
  const db = await getDb();
  if (!db) return [];

  try {
    const query = db.select({
      id: puskesmas.id,
      name: puskesmas.name,
      regencyId: puskesmas.regencyId,
      address: puskesmas.address,
      phone: puskesmas.phone,
    }).from(puskesmas);
    return regencyId === undefined
      ? await query.orderBy(asc(puskesmas.name))
      : await query.where(eq(puskesmas.regencyId, regencyId)).orderBy(asc(puskesmas.name));
  } catch (error) {
    console.error("Error fetching puskesmas:", error);
    return [];
  }
}

export async function getFasyankes(regencyId?: number) {
  const db = await getDb();
  if (!db) return [];

  try {
    const query = db.select({
      id: fasyankes.id,
      name: fasyankes.name,
      type: fasyankes.type,
      regencyId: fasyankes.regencyId,
      address: fasyankes.address,
      phone: fasyankes.phone,
    }).from(fasyankes);
    return regencyId === undefined
      ? await query.orderBy(asc(fasyankes.name))
      : await query.where(eq(fasyankes.regencyId, regencyId)).orderBy(asc(fasyankes.name));
  } catch (error) {
    console.error("Error fetching fasyankes:", error);
    return [];
  }
}

export type FacilityKind = "puskesmas" | "fasyankes";

export type FacilityDetails = {
  id: number;
  name: string;
  kind: FacilityKind;
  regencyId: number;
  address: string | null;
  phone: string | null;
  type?: string | null;
};

export async function getFacilityDetails(kind: FacilityKind, facilityId: number): Promise<FacilityDetails | null> {
  const db = await getDb();
  if (!db) return null;

  if (kind === "puskesmas") {
    const row = (await db.select({ id: puskesmas.id, name: puskesmas.name, regencyId: puskesmas.regencyId, address: puskesmas.address, phone: puskesmas.phone })
      .from(puskesmas).where(eq(puskesmas.id, facilityId)).limit(1))[0];
    return row ? { ...row, kind } : null;
  }

  const row = (await db.select({ id: fasyankes.id, name: fasyankes.name, regencyId: fasyankes.regencyId, address: fasyankes.address, phone: fasyankes.phone, type: fasyankes.type })
    .from(fasyankes).where(eq(fasyankes.id, facilityId)).limit(1))[0];
  return row ? { ...row, kind } : null;
}

export async function facilityHasAdmin(kind: FacilityKind, facilityId: number) {
  const db = await getDb();
  if (!db) return false;
  const row = (await db.select({ id: users.id }).from(users).where(and(
    eq(users.facilityKind, kind),
    eq(users.facilityId, facilityId),
    eq(users.organizationRole, "facility_admin"),
  )).limit(1))[0];
  return Boolean(row);
}

export async function getApprovedFacilityAdmin(kind: FacilityKind, facilityId: number) {
  const db = await getDb();
  if (!db) return null;
  return (await db.select({ id: users.id, name: users.name, email: users.email }).from(users).where(and(
    eq(users.facilityKind, kind),
    eq(users.facilityId, facilityId),
    eq(users.organizationRole, "facility_admin"),
    eq(users.isApproved, true),
    eq(users.isActive, true),
  )).limit(1))[0] ?? null;
}

export async function getFacilityPendingStaff(kind: FacilityKind, facilityId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    id: users.id,
    name: users.name,
    email: users.email,
    createdAt: users.createdAt,
    isApproved: users.isApproved,
    isActive: users.isActive,
  }).from(users).where(and(
    eq(users.facilityKind, kind),
    eq(users.facilityId, facilityId),
    eq(users.organizationRole, "facility_staff"),
    eq(users.isApproved, false),
  )).orderBy(desc(users.createdAt));
}

export async function getPendingFacilityStaffCount() {
  const db = await getDb();
  if (!db) return 0;
  const rows = await db.select({ total: sql<number>`COUNT(*)` }).from(users).where(and(
    eq(users.organizationRole, "facility_staff"),
    eq(users.isApproved, false),
  ));
  return Number(rows[0]?.total ?? 0);
}

export async function setFacilityStaffApproval(input: { staffId: number; facilityKind: FacilityKind; facilityId: number; approve: boolean }) {
  const db = await getDb();
  if (!db) throw new Error("Database tidak tersedia");
  const staff = (await db.select({ id: users.id, name: users.name, email: users.email }).from(users).where(and(
    eq(users.id, input.staffId),
    eq(users.facilityKind, input.facilityKind),
    eq(users.facilityId, input.facilityId),
    eq(users.organizationRole, "facility_staff"),
    eq(users.isApproved, false),
  )).limit(1))[0];
  if (!staff) throw new Error("Permintaan petugas tidak ditemukan pada fasilitas Anda");
  if (input.approve) {
    await db.update(users).set({ isApproved: true, isActive: true }).where(eq(users.id, input.staffId));
  } else {
    await db.delete(users).where(eq(users.id, input.staffId));
  }
  return staff;
}

export async function getFacilityStaffMembers(kind: FacilityKind, facilityId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    id: users.id,
    name: users.name,
    email: users.email,
    organizationRole: users.organizationRole,
    isActive: users.isActive,
    createdAt: users.createdAt,
    lastSignedIn: users.lastSignedIn,
    createdBy: users.createdBy,
  }).from(users).where(and(
    eq(users.facilityKind, kind),
    eq(users.facilityId, facilityId),
    eq(users.organizationRole, "facility_staff"),
  )).orderBy(desc(users.createdAt));
}

export async function setFacilityStaffActive(input: { staffId: number; facilityKind: FacilityKind; facilityId: number; isActive: boolean }) {
  const db = await getDb();
  if (!db) throw new Error("Database tidak tersedia");
  const staff = (await db.select({ id: users.id, name: users.name, email: users.email }).from(users).where(and(
    eq(users.id, input.staffId),
    eq(users.facilityKind, input.facilityKind),
    eq(users.facilityId, input.facilityId),
    eq(users.organizationRole, "facility_staff"),
  )).limit(1))[0];
  if (!staff) throw new Error("Petugas tidak ditemukan pada fasilitas Anda");
  await db.update(users).set({ isActive: input.isActive }).where(eq(users.id, input.staffId));
  return staff;
}

export function getUserFacilityScope(user: User) {
  if (user.role === "admin") return null;
  if (!user.isApproved || !user.isActive || !user.facilityKind || !user.facilityId) return null;
  return { facilityKind: user.facilityKind as FacilityKind, facilityId: user.facilityId };
}

export async function getOrCreateFasyankes(name: string, regencyId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const normalizedName = name.trim();
  if (!normalizedName) return undefined;

  const existing = await db.select({ id: fasyankes.id })
    .from(fasyankes)
    .where(eq(fasyankes.name, normalizedName))
    .limit(1);
  if (existing[0]) return existing[0].id;

  await db.insert(fasyankes).values({
    name: normalizedName,
    type: "other",
    regencyId,
  });

  const created = await db.select({ id: fasyankes.id })
    .from(fasyankes)
    .where(eq(fasyankes.name, normalizedName))
    .limit(1);
  return created[0]?.id;
}

export function calculateAge(dateOfBirth: Date | string | null | undefined, reportDate: Date | string): number | null {
  if (!dateOfBirth) return null;
  const birth = new Date(dateOfBirth);
  const reference = new Date(reportDate);
  if (Number.isNaN(birth.getTime()) || Number.isNaN(reference.getTime())) return null;

  let age = reference.getUTCFullYear() - birth.getUTCFullYear();
  const monthDelta = reference.getUTCMonth() - birth.getUTCMonth();
  if (monthDelta < 0 || (monthDelta === 0 && reference.getUTCDate() < birth.getUTCDate())) age -= 1;
  return age >= 0 && age <= 150 ? age : null;
}

/**
 * Get DBD cases with optional filtering
 */
export async function getDBDCases(filters?: {
  provinceId?: number;
  regencyId?: number;
  severity?: string;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  offset?: number;
}) {
  const db = await getDb();
  if (!db) return [];

  try {
    const conditions = [];
    if (filters?.provinceId !== undefined) {
      conditions.push(eq(dbdCases.provinceId, filters.provinceId));
    }
    if (filters?.regencyId !== undefined) {
      conditions.push(eq(dbdCases.regencyId, filters.regencyId));
    }
    const severity = filters?.severity;
    if (severity === "low" || severity === "medium" || severity === "high" || severity === "critical") {
      conditions.push(eq(dbdCases.severity, severity));
    }

    const baseQuery = db
      .select({
        id: dbdCases.id,
        regencyId: dbdCases.regencyId,
        provinceId: dbdCases.provinceId,
        latitude: dbdCases.latitude,
        longitude: dbdCases.longitude,
        casesCount: dbdCases.casesCount,
        deathsCount: dbdCases.deathsCount,
        severity: dbdCases.severity,
        clinicalStatus: dbdCases.clinicalStatus,
        reportDate: dbdCases.reportDate,
        puskesmasId: dbdCases.puskesmasId,
        fasyankesId: dbdCases.fasyankesId,
        age: dbdCases.age,
        weight: dbdCases.weight,
        patientNameEncrypted: dbdCases.patientNameEncrypted,
        patientNameSearchHash: dbdCases.patientNameSearchHash,
        dateOfBirthEncrypted: dbdCases.dateOfBirthEncrypted,
        genderEncrypted: dbdCases.genderEncrypted,
        identityNumberEncrypted: dbdCases.identityNumberEncrypted,
        addressEncrypted: dbdCases.addressEncrypted,
        travelHistoryEncrypted: dbdCases.travelHistoryEncrypted,
        description: dbdCases.description,
        reportedBy: dbdCases.reportedBy,
        isVerified: dbdCases.isVerified,
        riskLevel: dbdCases.riskLevel,
        createdAt: dbdCases.createdAt,
        updatedAt: dbdCases.updatedAt,
        provinceName: provinces.name,
        regencyName: regencies.name,
      })
      .from(dbdCases)
      .leftJoin(provinces, eq(dbdCases.provinceId, provinces.id))
      .leftJoin(regencies, eq(dbdCases.regencyId, regencies.id))
      .leftJoin(puskesmas, eq(dbdCases.puskesmasId, puskesmas.id))
      .leftJoin(fasyankes, eq(dbdCases.fasyankesId, fasyankes.id));

    const query = conditions.length > 0 ? baseQuery.where(and(...conditions)) : baseQuery;
    const result = await query.limit(filters?.limit || 100).offset(filters?.offset || 0);
    return (result || []).map((row) => decryptPatientRow(row));
  } catch (error) {
    console.error("Error fetching DBD cases:", error);
    return [];
  }
}

/**
 * Get paginated DBD cases for the management table.
 * Search and filtering happen in the database so the client never has to
 * download the complete case history just to render one page.
 */
export async function getDBDCasesPaginated(filters?: {
  provinceId?: number;
  regencyId?: number;
  severity?: "low" | "medium" | "high" | "critical";
  clinicalStatus?: "outpatient" | "inpatient" | "recovered" | "deceased";
  startDate?: Date;
  endDate?: Date;
  search?: string;
  limit?: number;
  offset?: number;
  sortField?: "reportDate" | "clinicalStatus";
  sortOrder?: "asc" | "desc";
  facilityKind?: FacilityKind;
  facilityId?: number;
  reportedBy?: number;
}) {
  const db = await getDb();
  if (!db) return { items: [], total: 0 };

  try {
    const limit = Math.min(Math.max(Math.trunc(filters?.limit ?? 10), 1), 100);
    const offset = Math.max(Math.trunc(filters?.offset ?? 0), 0);
    const conditions = [];

    if (filters?.provinceId !== undefined) {
      conditions.push(eq(dbdCases.provinceId, filters.provinceId));
    }
    if (filters?.regencyId !== undefined) {
      conditions.push(eq(dbdCases.regencyId, filters.regencyId));
    }
    if (filters?.severity) {
      conditions.push(eq(dbdCases.severity, filters.severity));
    }
    if (filters?.clinicalStatus) {
      conditions.push(eq(dbdCases.clinicalStatus, filters.clinicalStatus));
    }
    if (filters?.facilityKind === "puskesmas" && filters.facilityId) {
      conditions.push(eq(dbdCases.puskesmasId, filters.facilityId));
    }
    if (filters?.facilityKind === "fasyankes" && filters.facilityId) {
      conditions.push(eq(dbdCases.fasyankesId, filters.facilityId));
    }
    if (filters?.reportedBy) {
      conditions.push(eq(dbdCases.reportedBy, filters.reportedBy));
    }
    if (filters?.startDate) {
      conditions.push(gte(dbdCases.reportDate, filters.startDate));
    }
    if (filters?.endDate) {
      conditions.push(lte(dbdCases.reportDate, filters.endDate));
    }
    if (filters?.search?.trim()) {
      const term = `%${filters.search.trim()}%`;
      const patientNameHash = createPatientSearchHash(filters.search.trim());
      conditions.push(patientNameHash
        ? or(
          eq(dbdCases.patientNameSearchHash, patientNameHash),
          like(dbdCases.description, term),
          like(provinces.name, term),
          like(regencies.name, term),
          like(dbdCases.clinicalStatus, term),
        )
        : or(like(dbdCases.description, term), like(provinces.name, term), like(regencies.name, term), like(dbdCases.clinicalStatus, term)));
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;
    const sortColumn = {
      reportDate: dbdCases.reportDate,
      clinicalStatus: dbdCases.clinicalStatus,
    }[filters?.sortField ?? "reportDate"];
    const orderBy = (filters?.sortOrder ?? "desc") === "asc" ? asc(sortColumn) : desc(sortColumn);

    const itemQuery = db.select({
      id: dbdCases.id,
      regencyId: dbdCases.regencyId,
      provinceId: dbdCases.provinceId,
      latitude: dbdCases.latitude,
      longitude: dbdCases.longitude,
      casesCount: dbdCases.casesCount,
      deathsCount: dbdCases.deathsCount,
      severity: dbdCases.severity,
      clinicalStatus: dbdCases.clinicalStatus,
      reportDate: dbdCases.reportDate,
      puskesmasId: dbdCases.puskesmasId,
      fasyankesId: dbdCases.fasyankesId,
      age: dbdCases.age,
      weight: dbdCases.weight,
      patientNameEncrypted: dbdCases.patientNameEncrypted,
      patientNameSearchHash: dbdCases.patientNameSearchHash,
      dateOfBirthEncrypted: dbdCases.dateOfBirthEncrypted,
      genderEncrypted: dbdCases.genderEncrypted,
      identityNumberEncrypted: dbdCases.identityNumberEncrypted,
      addressEncrypted: dbdCases.addressEncrypted,
      travelHistoryEncrypted: dbdCases.travelHistoryEncrypted,
      description: dbdCases.description,
      reportedBy: dbdCases.reportedBy,
      isVerified: dbdCases.isVerified,
      riskLevel: dbdCases.riskLevel,
      createdAt: dbdCases.createdAt,
      updatedAt: dbdCases.updatedAt,
      provinceName: provinces.name,
      regencyName: regencies.name,
      puskesmasName: puskesmas.name,
      fasyankesName: fasyankes.name,
    }).from(dbdCases)
      .leftJoin(provinces, eq(dbdCases.provinceId, provinces.id))
      .leftJoin(regencies, eq(dbdCases.regencyId, regencies.id))
      .leftJoin(puskesmas, eq(dbdCases.puskesmasId, puskesmas.id))
      .leftJoin(fasyankes, eq(dbdCases.fasyankesId, fasyankes.id));

    const countQuery = db.select({ total: sql<number>`COUNT(*)` })
      .from(dbdCases)
      .leftJoin(provinces, eq(dbdCases.provinceId, provinces.id))
      .leftJoin(regencies, eq(dbdCases.regencyId, regencies.id))
      .leftJoin(puskesmas, eq(dbdCases.puskesmasId, puskesmas.id))
      .leftJoin(fasyankes, eq(dbdCases.fasyankesId, fasyankes.id));

    const [items, countRows] = await Promise.all([
      (where ? itemQuery.where(where) : itemQuery).orderBy(orderBy).limit(limit).offset(offset),
      where ? countQuery.where(where) : countQuery,
    ]);

    return { items: items.map((row) => decryptPatientRow(row)), total: Number(countRows[0]?.total ?? 0) };
  } catch (error) {
    console.error("Error fetching paginated DBD cases:", error);
    return { items: [], total: 0 };
  }
}

export type ManagementCaseFilters = {
  provinceId?: number;
  regencyId?: number;
  severity?: "low" | "medium" | "high" | "critical";
  clinicalStatus?: "outpatient" | "inpatient" | "recovered" | "deceased";
  startDate?: Date;
  endDate?: Date;
  search?: string;
  facilityKind?: FacilityKind;
  facilityId?: number;
  reportedBy?: number;
};

export async function getFilteredPatientSummary(filters?: ManagementCaseFilters) {
  const db = await getDb();
  const emptyStatuses = { outpatient: 0, inpatient: 0, recovered: 0, deceased: 0 };
  const emptyDemographics = {
    gender: [{ label: "Laki-laki", total: 0 }, { label: "Perempuan", total: 0 }, { label: "Lainnya/tidak diketahui", total: 0 }],
    ageGroups: [{ label: "0–4", total: 0 }, { label: "5–14", total: 0 }, { label: "15–44", total: 0 }, { label: "45–64", total: 0 }, { label: "65+", total: 0 }, { label: "Tidak diketahui", total: 0 }],
  };
  if (!db) return { total: 0, statuses: emptyStatuses, trend: [] as Array<{ date: string; total: number }>, ...emptyDemographics };

  const conditions = [];
  if (filters?.provinceId !== undefined) conditions.push(eq(dbdCases.provinceId, filters.provinceId));
  if (filters?.regencyId !== undefined) conditions.push(eq(dbdCases.regencyId, filters.regencyId));
  if (filters?.severity) conditions.push(eq(dbdCases.severity, filters.severity));
  if (filters?.clinicalStatus) conditions.push(eq(dbdCases.clinicalStatus, filters.clinicalStatus));
  if (filters?.facilityKind === "puskesmas" && filters.facilityId) conditions.push(eq(dbdCases.puskesmasId, filters.facilityId));
  if (filters?.facilityKind === "fasyankes" && filters.facilityId) conditions.push(eq(dbdCases.fasyankesId, filters.facilityId));
  if (filters?.reportedBy) conditions.push(eq(dbdCases.reportedBy, filters.reportedBy));
  if (filters?.startDate) conditions.push(gte(dbdCases.reportDate, filters.startDate));
  if (filters?.endDate) conditions.push(lte(dbdCases.reportDate, filters.endDate));
  if (filters?.search?.trim()) {
    const term = `%${filters.search.trim()}%`;
    const patientNameHash = createPatientSearchHash(filters.search.trim());
    conditions.push(patientNameHash
      ? or(
        eq(dbdCases.patientNameSearchHash, patientNameHash),
        like(dbdCases.description, term),
        like(provinces.name, term),
        like(regencies.name, term),
        like(dbdCases.clinicalStatus, term),
      )
      : or(like(dbdCases.description, term), like(provinces.name, term), like(regencies.name, term), like(dbdCases.clinicalStatus, term)));
  }
  const where = conditions.length ? and(...conditions) : undefined;
  const joinQuery = (query: ReturnType<typeof db.select>) => query.from(dbdCases)
    .leftJoin(provinces, eq(dbdCases.provinceId, provinces.id))
    .leftJoin(regencies, eq(dbdCases.regencyId, regencies.id));
  const statusQuery = db.select({ status: dbdCases.clinicalStatus, total: sql<number>`COUNT(*)` }).from(dbdCases)
    .leftJoin(provinces, eq(dbdCases.provinceId, provinces.id))
    .leftJoin(regencies, eq(dbdCases.regencyId, regencies.id));
  const trendDate = sql<string>`DATE_FORMAT(${dbdCases.reportDate}, '%Y-%m-%d')`;
  const trendQuery = db.select({ date: trendDate, total: sql<number>`COUNT(*)` }).from(dbdCases)
    .leftJoin(provinces, eq(dbdCases.provinceId, provinces.id))
    .leftJoin(regencies, eq(dbdCases.regencyId, regencies.id));
  const demographicQuery = db.select({ genderEncrypted: dbdCases.genderEncrypted, age: dbdCases.age }).from(dbdCases)
    .leftJoin(provinces, eq(dbdCases.provinceId, provinces.id))
    .leftJoin(regencies, eq(dbdCases.regencyId, regencies.id));
  const [statusRows, trendRows, demographicRows] = await Promise.all([
    (where ? statusQuery.where(where) : statusQuery).groupBy(dbdCases.clinicalStatus),
    (where ? trendQuery.where(where) : trendQuery).groupBy(trendDate).orderBy(asc(trendDate)),
    where ? demographicQuery.where(where) : demographicQuery,
  ]);
  const statuses = { ...emptyStatuses };
  for (const row of statusRows) {
    if (row.status in statuses) statuses[row.status as keyof typeof statuses] = Number(row.total);
  }
  const trend = trendRows.map((row) => ({ date: String(row.date), total: Number(row.total) }));
  const genderTotals = { male: 0, female: 0, other: 0 };
  const ageTotals = [0, 0, 0, 0, 0, 0];
  for (const row of demographicRows) {
    const gender = decryptGender(row.genderEncrypted);
    if (gender === "male") genderTotals.male += 1;
    else if (gender === "female") genderTotals.female += 1;
    else genderTotals.other += 1;
    const age = row.age === null || row.age === undefined ? Number.NaN : Number(row.age);
    const index = Number.isFinite(age) && age >= 0 ? age <= 4 ? 0 : age <= 14 ? 1 : age <= 44 ? 2 : age <= 64 ? 3 : 4 : 5;
    ageTotals[index] += 1;
  }
  return {
    total: Object.values(statuses).reduce((sum, value) => sum + value, 0),
    statuses,
    trend: trend.length > 60 ? trend.slice(-60) : trend,
    gender: [{ label: "Laki-laki", total: genderTotals.male }, { label: "Perempuan", total: genderTotals.female }, { label: "Lainnya/tidak diketahui", total: genderTotals.other }],
    ageGroups: [{ label: "0–4", total: ageTotals[0] }, { label: "5–14", total: ageTotals[1] }, { label: "15–44", total: ageTotals[2] }, { label: "45–64", total: ageTotals[3] }, { label: "65+", total: ageTotals[4] }, { label: "Tidak diketahui", total: ageTotals[5] }],
  };
}

/**
 * Get DBD case statistics
 */
export async function getDBDStats() {
  const db = await getDb();
  if (!db) return { totalCases: 0, totalDeaths: 0, activePatients: 0, recoveredPatients: 0, affectedRegencies: 0 };

  try {
    const result = await db.select({
      totalCases: sql<number>`SUM(${dbdCases.casesCount})`,
      totalDeaths: sql<number>`SUM(CASE WHEN ${dbdCases.clinicalStatus} = 'deceased' THEN ${dbdCases.casesCount} ELSE ${dbdCases.deathsCount} END)`,
      activePatients: sql<number>`SUM(CASE WHEN ${dbdCases.clinicalStatus} IN ('outpatient', 'inpatient') THEN ${dbdCases.casesCount} ELSE 0 END)`,
      recoveredPatients: sql<number>`SUM(CASE WHEN ${dbdCases.clinicalStatus} = 'recovered' THEN ${dbdCases.casesCount} ELSE 0 END)`,
      affectedRegencies: sql<number>`COUNT(DISTINCT ${dbdCases.regencyId})`,
    }).from(dbdCases);

    return result[0] || { totalCases: 0, totalDeaths: 0, activePatients: 0, recoveredPatients: 0, affectedRegencies: 0 };
  } catch (error) {
    console.error("Error fetching DBD stats:", error);
    return { totalCases: 0, totalDeaths: 0, activePatients: 0, recoveredPatients: 0, affectedRegencies: 0 };
  }
}

export async function getPatientRecap(year?: number) {
  const db = await getDb();
  const selectedYear = Number.isInteger(year) && (year ?? 0) >= 2000 && (year ?? 0) <= 2100 ? year! : new Date().getUTCFullYear();
  if (!db) return { year: selectedYear, monthly: [], annual: [] };

  try {
    const [monthlyRows] = await db.execute(sql`
      SELECT
        DATE_FORMAT(reportDate, '%Y-%m') AS period,
        SUM(casesCount) AS patients,
        SUM(CASE WHEN clinicalStatus = 'deceased' THEN casesCount ELSE deathsCount END) AS deaths,
        SUM(CASE WHEN clinicalStatus IN ('outpatient', 'inpatient') THEN casesCount ELSE 0 END) AS activePatients,
        SUM(CASE WHEN clinicalStatus = 'recovered' THEN casesCount ELSE 0 END) AS recoveredPatients
      FROM dbd_cases
      WHERE YEAR(reportDate) = ${selectedYear}
      GROUP BY DATE_FORMAT(reportDate, '%Y-%m')
      ORDER BY DATE_FORMAT(reportDate, '%Y-%m') ASC
    `) as unknown as [Array<{ period: string; patients: number; deaths: number; activePatients: number; recoveredPatients: number }>, unknown];

    const [annualRows] = await db.execute(sql`
      SELECT
        YEAR(reportDate) AS year,
        SUM(casesCount) AS patients,
        SUM(CASE WHEN clinicalStatus = 'deceased' THEN casesCount ELSE deathsCount END) AS deaths,
        SUM(CASE WHEN clinicalStatus IN ('outpatient', 'inpatient') THEN casesCount ELSE 0 END) AS activePatients,
        SUM(CASE WHEN clinicalStatus = 'recovered' THEN casesCount ELSE 0 END) AS recoveredPatients
      FROM dbd_cases
      GROUP BY YEAR(reportDate)
      ORDER BY YEAR(reportDate) DESC
    `) as unknown as [Array<{ year: number; patients: number; deaths: number; activePatients: number; recoveredPatients: number }>, unknown];

    return { year: selectedYear, monthly: monthlyRows, annual: annualRows };
  } catch (error) {
    console.error("Error fetching patient recap:", error);
    return { year: selectedYear, monthly: [], annual: [] };
  }
}

export async function getMonthlyAreaPriorities(period?: string) {
  const db = await getDb();
  if (!db) return { period: null, areas: [] };

  const requestedPeriod = /^\d{4}-(0[1-9]|1[0-2])$/.test(period ?? "") ? period! : undefined;

  try {
    const [latestRows] = await db.execute(sql`
      SELECT DATE_FORMAT(MAX(reportDate), '%Y-%m') AS period
      FROM dbd_cases
    `) as unknown as [Array<{ period: string | null }>, unknown];
    const currentPeriod = new Date().toISOString().slice(0, 7);
    const selectedPeriod = requestedPeriod ?? latestRows[0]?.period ?? currentPeriod;

    const [yearText, monthText] = selectedPeriod.split("-");
    const year = Number(yearText);
    const month = Number(monthText);
    const previousPeriod = month === 1
      ? `${year - 1}-12`
      : `${year}-${String(month - 1).padStart(2, "0")}`;

    const [rows] = await db.execute(sql`
      SELECT
        r.id AS regencyId,
        r.name AS regencyName,
        periods.period AS period,
        COALESCE(SUM(c.casesCount), 0) AS patientCount,
        COALESCE(SUM(CASE WHEN c.clinicalStatus = 'deceased' THEN c.casesCount ELSE c.deathsCount END), 0) AS deathCount,
        COUNT(DISTINCT COALESCE(c.fasyankesId, c.puskesmasId)) AS reportingFacilityCount
      FROM regencies r
      CROSS JOIN (
        SELECT ${selectedPeriod} AS period
        UNION ALL
        SELECT ${previousPeriod} AS period
      ) periods
      LEFT JOIN dbd_cases c
        ON c.regencyId = r.id
        AND DATE_FORMAT(c.reportDate, '%Y-%m') = periods.period
      GROUP BY r.id, r.name, periods.period
    `) as unknown as [MonthlyAreaSourceRow[], unknown];

    const currentRows = rows.filter((row) => row.period === selectedPeriod);
    const previousRows = rows.filter((row) => row.period === previousPeriod);
    return {
      period: selectedPeriod,
      areas: buildMonthlyAreaPriorities(currentRows, previousRows),
    };
  } catch (error) {
    console.error("Error fetching monthly area priorities:", error);
    return { period: requestedPeriod ?? null, areas: [] };
  }
}

export async function getMonthlyAreaPriorityPeriods() {
  const fallbackPeriod = new Date().toISOString().slice(0, 7);
  const db = await getDb();
  if (!db) return [fallbackPeriod];

  try {
    const [rows] = await db.execute(sql`
      SELECT DISTINCT DATE_FORMAT(reportDate, '%Y-%m') AS period
      FROM dbd_cases
      WHERE reportDate IS NOT NULL
      ORDER BY period DESC
    `) as unknown as [Array<{ period: string | null }>, unknown];
    const periods = rows
      .map((row) => row.period)
      .filter((period): period is string => Boolean(period && /^\d{4}-(0[1-9]|1[0-2])$/.test(period)));
    return periods.length > 0 ? periods : [fallbackPeriod];
  } catch (error) {
    console.error("Error fetching monthly area priority periods:", error);
    return [fallbackPeriod];
  }
}

/**
 * Get weekly trend data with parameterized filters.
 * The query text is fixed; date values and the day interval are bound parameters.
 */
export async function getWeeklyTrend(options?: { days?: number; startDate?: Date; endDate?: Date }) {
  const db = await getDb();
  if (!db) return [];

  try {
    let whereClause;
    if (options?.startDate && options?.endDate) {
      const start = new Date(options.startDate);
      const end = new Date(options.endDate);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
        return [];
      }
      whereClause = sql`WHERE reportDate >= ${start} AND reportDate <= ${end}`;
    } else {
      const days = Number.isInteger(options?.days) && (options?.days ?? 0) >= 0
        ? options?.days ?? 30
        : 30;
      whereClause = sql`WHERE reportDate >= DATE_SUB(NOW(), INTERVAL ${days} DAY)`;
    }

    const [rows] = await db.execute(sql`
      SELECT
        DATE_FORMAT(reportDate, '%Y-%m-%d') AS week,
        SUM(casesCount) AS totalCases,
        SUM(CASE WHEN clinicalStatus = 'deceased' THEN casesCount ELSE deathsCount END) AS totalDeaths
      FROM dbd_cases
      ${whereClause}
      GROUP BY DATE_FORMAT(reportDate, '%Y-%m-%d')
      ORDER BY DATE_FORMAT(reportDate, '%Y-%m-%d') ASC
    `) as unknown as [Array<{ week: string; totalCases: number; totalDeaths: number }>, unknown];

    return rows;
  } catch (error) {
    console.error("Error fetching weekly trend:", error);
    return [];
  }
}

/**
 * Get a single DBD case by ID
 */
export async function getDBDCaseById(id: number) {
  const db = await getDb();
  if (!db) return null;

  try {
    const result = await db
      .select()
      .from(dbdCases)
      .where(eq(dbdCases.id, id))
      .limit(1);

    return result.length > 0 ? decryptPatientRow(result[0]) : null;
  } catch (error) {
    console.error("Error fetching DBD case:", error);
    return null;
  }
}

/**
 * Create a new DBD case
 */
export async function createDBDCase(caseData: DBDCaseInput) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const encrypted = encryptPatientFields(caseData);
  const {
    patientName: _patientName,
    dateOfBirth: _dateOfBirth,
    gender: _gender,
    identityNumber: _identityNumber,
    address: _address,
    travelHistory: _travelHistory,
    ...nonSensitiveCaseData
  } = caseData;
  const values = {
    ...nonSensitiveCaseData,
    age: calculateAge(caseData.dateOfBirth, caseData.reportDate),
    isVerified: true,
    ...encrypted,
  };
  const result = await db.insert(dbdCases).values(values);
  return result;
}

/**
 * Update a DBD case
 */
export async function updateDBDCase(id: number, updates: Partial<DBDCaseInput>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const {
    patientName,
    dateOfBirth,
    gender,
    identityNumber,
    address,
    travelHistory,
    ...nonSensitiveUpdates
  } = updates;
  const nextUpdates: Record<string, unknown> = { ...nonSensitiveUpdates };
  const sensitiveFields = [
    ["patientName", "patientNameEncrypted"],
    ["dateOfBirth", "dateOfBirthEncrypted"],
    ["gender", "genderEncrypted"],
    ["identityNumber", "identityNumberEncrypted"],
    ["address", "addressEncrypted"],
    ["travelHistory", "travelHistoryEncrypted"],
  ] as const;

  const sensitiveUpdates: PatientSensitiveInput = {
    patientName,
    dateOfBirth,
    gender,
    identityNumber,
    address,
    travelHistory,
  };
  const encrypted = encryptPatientFields(sensitiveUpdates);
  for (const [field, encryptedField] of sensitiveFields) {
    if (field in updates) nextUpdates[encryptedField] = encrypted[encryptedField];
  }
  if ("patientName" in updates) nextUpdates.patientNameSearchHash = encrypted.patientNameSearchHash;

  const result = await db.update(dbdCases).set(nextUpdates as Partial<InsertDBDCase>).where(eq(dbdCases.id, id));
  return result;
}

/**
 * Delete a DBD case
 */
export async function deleteDBDCase(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.delete(dbdCases).where(eq(dbdCases.id, id));
  return result;
}

/**
 * Delete all DBD cases (for data reset)
 */
export async function deleteAllDBDCases() {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.delete(dbdCases);
  return result;
}


/**
 * Generate Jepara analysis from live database (real-time)
 */
export async function generateJeparaAnalysis() {
  const db = await getDb();
  if (!db) {
    return {
      total_cases: 0,
      extraction_date: new Date().toISOString(),
      monthly_distribution: {},
      district_distribution: {},
      frequent_items: {},
      clustering: { n_clusters: 5, cluster_distribution: {} },
    };
  }

  try {
    // Get all cases from database
    const cases = await db.select().from(dbdCases);
    
    if (!cases || cases.length === 0) {
      return {
        total_cases: 0,
        extraction_date: new Date().toISOString(),
        monthly_distribution: {},
        district_distribution: {},
        frequent_items: {},
        clustering: { n_clusters: 5, cluster_distribution: {} },
      };
    }

    // Calculate monthly distribution from reportDate
    const monthlyDist: Record<string, number> = {};
    const monthNames = [
      "Januari", "Pebruari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "Nopember", "Desember"
    ];

    cases.forEach((caseItem: any) => {
      if (caseItem.reportDate) {
        const date = new Date(caseItem.reportDate);
        const monthName = monthNames[date.getMonth()];
        monthlyDist[monthName] = (monthlyDist[monthName] || 0) + (caseItem.casesCount || 1);
      }
    });

    // Calculate district distribution
    const districtDist: Record<string, number> = {};
    cases.forEach((caseItem: any) => {
      if (caseItem.regencyId) {
        // Use regencyId directly as key
        const districtKey = `District_${caseItem.regencyId}`;
        districtDist[districtKey] = (districtDist[districtKey] || 0) + (caseItem.casesCount || 1);
      }
    });

    // Create frequent items - use District_<regencyId> format
    const frequentItems: Record<string, number> = districtDist;

    // Simple clustering simulation (divide into 5 clusters by case count)
    const clusterDist: Record<string, number> = { "0": 0, "1": 0, "2": 0, "3": 0, "4": 0 };
    let clusterIndex = 0;
    cases.forEach((caseItem: any) => {
      const cluster = clusterIndex % 5;
      clusterDist[cluster.toString()] = (clusterDist[cluster.toString()] || 0) + (caseItem.casesCount || 1);
      clusterIndex++;
    });

    return {
      total_cases: cases.reduce((sum: number, c: any) => sum + (c.casesCount || 1), 0),
      extraction_date: new Date().toISOString(),
      monthly_distribution: monthlyDist,
      district_distribution: districtDist,
      frequent_items: frequentItems,
      clustering: {
        n_clusters: 5,
        cluster_distribution: clusterDist,
      },
    };
  } catch (error) {
    console.error("Error generating Jepara analysis:", error);
    return {
      total_cases: 0,
      extraction_date: new Date().toISOString(),
      monthly_distribution: {},
      district_distribution: {},
      frequent_items: {},
      clustering: { n_clusters: 5, cluster_distribution: {} },
    };
  }
}
