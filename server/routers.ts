import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, adminProcedure, primaryAdminProcedure, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import {
  getDBDCases,
  getDBDCasesPaginated,
  getFilteredPatientSummary,
  getDBDStats,
  getWeeklyTrend,
  getPatientRecap,
  getMonthlyAreaPriorities,
  getMonthlyAreaPriorityPeriods,
  getProvinces,
  getRegenciesByProvince,
  getPuskesmas,
  getFasyankes,
  getFacilityDetails,
  facilityHasAdmin,
  getApprovedFacilityAdmin,
  getFacilityPendingStaff,
  getPendingFacilityStaffCount,
  getFacilityStaffMembers,
  setFacilityStaffApproval,
  setFacilityStaffActive,
  getUserFacilityScope,
  getOrCreateFasyankes,
  getDBDCaseById,
  getUsersForAdmin,
  getUsersForAdminPaginated,
  getUsersForAdminExport,
  createAccountCsv,
  getAccountStatusStats,
  getAdminAccountActivity,
  getLoginSecurityAlert,
  updateUserRole,
  updateManagedUser,
  deleteManagedUser,
} from "./db";
import { getFacilityRegistrationPolicy } from "./facility-registration-policy";
import { CASE_EXPORT_MAX_ROWS, createPatientReportCsv } from "./case-export";
import { toPublicCase } from "./public-case";
import { toSafeUser } from "./auth-response";

export const MAX_BULK_IMPORT_ROWS = 5_000;

function assertFacilityAccess(user: NonNullable<import("./_core/context").TrpcContext["user"]>) {
  const scope = getUserFacilityScope(user);
  if (!scope) throw new Error("Akun Anda belum aktif atau belum terhubung ke fasilitas kesehatan.");
  return scope;
}

function isDinkesAdmin(user: NonNullable<import("./_core/context").TrpcContext["user"]>) {
  return user.role === "admin" && user.organizationRole === "dinkes_admin";
}

function canManageFacilityCase(user: NonNullable<import("./_core/context").TrpcContext["user"]>, caseData: { puskesmasId: number | null; fasyankesId: number | null; reportedBy: number }) {
  if (isDinkesAdmin(user)) return true;
  const scope = getUserFacilityScope(user);
  if (!scope) return false;
  const belongsToFacility = scope.facilityKind === "puskesmas"
    ? caseData.puskesmasId === scope.facilityId
    : caseData.fasyankesId === scope.facilityId;
  if (!belongsToFacility) return false;
  return user.organizationRole === "facility_admin" || caseData.reportedBy === user.id;
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => {
      if (!opts.ctx.user) return null;
      return toSafeUser(opts.ctx.user);
    }),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
    localLogin: publicProcedure
      .input(
        z.object({
          email: z.string().trim().min(1, "Email atau username wajib diisi.").max(320),
          password: z.string().min(1),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const { getUserByLoginIdentifier } = await import("./db");
        const { sdk } = await import("./_core/sdk");
        const { verifyPassword } = await import("./auth-crypto");
        const { checkRateLimit, recordLoginAttempt, logAuthAudit } = await import("./auth-security");
        const { getSessionCookieOptions } = await import("./_core/cookies");
        const { COOKIE_NAME } = await import("@shared/const");

        const identifier = input.email.toLowerCase().trim();
        const ip = ctx.req.ip || "unknown";

        const rate = await checkRateLimit(identifier, ip);
        if (!rate.allowed) {
          await logAuthAudit(identifier, "login_rate_limited", ip, `Locked for ${rate.retryAfterSeconds}s`);
          throw new Error(`Terlalu banyak percobaan gagal. Coba lagi dalam ${rate.retryAfterSeconds} detik.`);
        }

        const user = await getUserByLoginIdentifier(identifier);

        if (!user) {
          await recordLoginAttempt(identifier, ip, false);
          await logAuthAudit(identifier, "login_failed_not_found", ip);
          throw new Error("Username atau email tidak terdaftar dalam sistem.");
        }

        if (!user.isApproved) {
          await logAuthAudit(user.email || identifier, "login_failed_pending_approval", ip);
          const approver = user.organizationRole === "facility_staff" ? "Admin Utama fasilitas" : "Admin Dinkes";
          throw new Error(`Akun Anda sedang menunggu konfirmasi/persetujuan dari ${approver}.`);
        }

        if (!user.isActive) {
          await logAuthAudit(user.email || identifier, "login_failed_inactive_account", ip);
          throw new Error("Akun petugas ini sedang dinonaktifkan oleh Admin Utama fasilitas.");
        }

        const isValid = await verifyPassword(input.password, user.passwordHash);
        if (!isValid) {
          await recordLoginAttempt(identifier, ip, false);
          await logAuthAudit(user.email || identifier, "login_failed_wrong_password", ip);
          throw new Error("Kata sandi salah.");
        }

        await recordLoginAttempt(identifier, ip, true);
        await logAuthAudit(user.email || identifier, "login_success", ip);

        const sessionToken = await sdk.createSessionToken(user.openId, {
          name: user.name || "Operator",
          expiresInMs: 30 * 24 * 60 * 60 * 1000,
        });

        const cookieOptions = getSessionCookieOptions(ctx.req);
        ctx.res.cookie(COOKIE_NAME, sessionToken, {
          ...cookieOptions,
          maxAge: 30 * 24 * 60 * 60 * 1000,
        });

        return toSafeUser(user);
      }),

    changePassword: protectedProcedure
      .input(
        z.object({
          currentPassword: z.string().min(1),
          newPassword: z.string().min(6),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const { verifyPassword, hashPassword } = await import("./auth-crypto");
        const { logAuthAudit } = await import("./auth-security");
        const { getDb } = await import("./db");
        const { users } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");

        const currentUser = ctx.user;
        const isValid = await verifyPassword(input.currentPassword, currentUser.passwordHash);
        if (!isValid) {
          await logAuthAudit(currentUser.email || currentUser.openId, "change_password_failed", ctx.req.ip);
          throw new Error("Kata sandi saat ini salah");
        }

        const newHash = await hashPassword(input.newPassword);
        const database = await getDb();
        if (!database) throw new Error("Database tidak tersedia");

        await database.update(users).set({ passwordHash: newHash }).where(eq(users.id, currentUser.id));
        await logAuthAudit(currentUser.email || currentUser.openId, "change_password_success", ctx.req.ip);

        return { success: true };
      }),

    updateProfile: protectedProcedure
      .input(z.object({ name: z.string().trim().min(2, "Nama minimal 2 karakter.").max(160, "Nama terlalu panjang.") }))
      .mutation(async ({ input, ctx }) => {
        const { logAuthAudit } = await import("./auth-security");
        const { getDb } = await import("./db");
        const { users } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const database = await getDb();
        if (!database) throw new Error("Database tidak tersedia");
        await database.update(users).set({ name: input.name }).where(eq(users.id, ctx.user!.id));
        await logAuthAudit(ctx.user!.email || ctx.user!.openId, "profile_name_updated", ctx.req.ip);
        return { name: input.name };
      }),

    updateProfilePhoto: protectedProcedure
      .input(z.object({ imageData: z.string().min(1, "Foto profil kosong.").max(3_000_000, "Hasil crop terlalu besar. Pilih foto dengan ukuran lebih kecil.") }))
      .mutation(async ({ input, ctx }) => {
        const { parseProfilePhotoDataUrl } = await import("./profile-photo");
        const { storagePut } = await import("./storage");
        const { logAuthAudit } = await import("./auth-security");
        const { getDb } = await import("./db");
        const { users } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");

        const photo = parseProfilePhotoDataUrl(input.imageData);
        const { url } = await storagePut(
          `profile-photos/${ctx.user!.id}/avatar.${photo.extension}`,
          photo.bytes,
          photo.mimeType,
        );
        const database = await getDb();
        if (!database) throw new Error("Database tidak tersedia");

        await database.update(users).set({ profilePhotoUrl: url, avatarPreset: null }).where(eq(users.id, ctx.user!.id));
        await logAuthAudit(ctx.user!.email || ctx.user!.openId, "profile_photo_updated", ctx.req.ip);
        return { url };
      }),

    setAvatarPreset: protectedProcedure
      .input(z.object({ preset: z.enum(["teal-shield", "sunset-map", "violet-pulse", "emerald-leaf"]).nullable() }))
      .mutation(async ({ input, ctx }) => {
        const { logAuthAudit } = await import("./auth-security");
        const { getDb } = await import("./db");
        const { users } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");

        const database = await getDb();
        if (!database) throw new Error("Database tidak tersedia");
        await database.update(users).set({ avatarPreset: input.preset, profilePhotoUrl: null }).where(eq(users.id, ctx.user!.id));
        await logAuthAudit(ctx.user!.email || ctx.user!.openId, "avatar_preset_selected", ctx.req.ip, input.preset || "initials");
        return { preset: input.preset };
      }),

    removeProfilePhoto: protectedProcedure.mutation(async ({ ctx }) => {
      const { logAuthAudit } = await import("./auth-security");
      const { getDb } = await import("./db");
      const { users } = await import("../drizzle/schema");
      const { eq } = await import("drizzle-orm");

      const database = await getDb();
      if (!database) throw new Error("Database tidak tersedia");
      await database.update(users).set({ profilePhotoUrl: null, avatarPreset: null }).where(eq(users.id, ctx.user!.id));
      await logAuthAudit(ctx.user!.email || ctx.user!.openId, "profile_photo_removed", ctx.req.ip);
      return { success: true };
    }),

    adminResetPassword: primaryAdminProcedure
      .input(
        z.object({
          userId: z.number(),
          newPassword: z.string().min(6),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const { resetUserPasswordByAdmin, logAuthAudit } = await import("./auth-security");
        const { getDb } = await import("./db");
        const { users } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");

        const database = await getDb();
        if (!database) throw new Error("Database tidak tersedia");

        const targetUser = (await database.select().from(users).where(eq(users.id, input.userId)).limit(1))[0];
        if (!targetUser) throw new Error("Pengguna tidak ditemukan");

        const success = await resetUserPasswordByAdmin(input.userId, input.newPassword);
        if (!success) throw new Error("Gagal mereset kata sandi");

        await logAuthAudit(ctx.user!.email || ctx.user!.openId, "admin_reset_password", ctx.req.ip, `Target user: ${targetUser.email}`);
        return { success: true };
      }),

    register: publicProcedure
      .input(
        z.object({
          name: z.string().min(2),
          email: z.string().email(),
          password: z.string().min(6),
          facilityKind: z.enum(["puskesmas", "fasyankes"]),
          facilityId: z.number().int().positive(),
          organizationRole: z.enum(["facility_admin", "facility_staff"]).default("facility_admin"),
        })
      )
      .mutation(async ({ input }) => {
        const { upsertUser, getUserByOpenId } = await import("./db");
        const { hashPassword } = await import("./auth-crypto");
        const { logAuthAudit } = await import("./auth-security");

        const emailLower = input.email.toLowerCase().trim();
        const openId = `local_${emailLower.replace(/[^a-z0-9]/g, "_")}`;

        const existing = await getUserByOpenId(openId);
        if (existing) {
          throw new Error("Email sudah terdaftar. Silakan masuk.");
        }

        const facility = await getFacilityDetails(input.facilityKind, input.facilityId);
        if (!facility) throw new Error("Fasilitas kesehatan yang dipilih tidak ditemukan.");
        const hasAnyFacilityAdmin = await facilityHasAdmin(input.facilityKind, input.facilityId);
        const approvedFacilityAdmin = await getApprovedFacilityAdmin(input.facilityKind, input.facilityId);
        const policy = getFacilityRegistrationPolicy(input.organizationRole, input.organizationRole === "facility_admin" ? hasAnyFacilityAdmin : Boolean(approvedFacilityAdmin));
        if (!policy.allowed) throw new Error(policy.message);

        const passwordHash = await hashPassword(input.password);

        await upsertUser({
          openId,
          name: input.name,
          email: emailLower,
          passwordHash,
          role: "user",
          accountType: input.facilityKind === "puskesmas" ? "puskesmas" : "rs_fasyankes",
          organizationRole: input.organizationRole,
          facilityKind: input.facilityKind,
          facilityId: input.facilityId,
          createdBy: input.organizationRole === "facility_staff" ? approvedFacilityAdmin?.id ?? null : null,
          isActive: policy.isActive,
          isApproved: policy.isApproved,
          loginMethod: "local",
        });

        await logAuthAudit(emailLower, input.organizationRole === "facility_staff" ? "register_facility_staff" : "register_facility_admin", undefined, `Facility: ${facility.kind}:${facility.id} ${facility.name}`);
        return { success: true, message: policy.message };
      }),

    getPendingUsers: adminProcedure.query(async () => {
      const { getDb } = await import("./db");
      const { users } = await import("../drizzle/schema");
      const { and, eq, inArray } = await import("drizzle-orm");

      const db = await getDb();
      if (!db) return [];
      return db.select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        accountType: users.accountType,
        createdAt: users.createdAt,
        isApproved: users.isApproved,
      }).from(users).where(and(eq(users.isApproved, false), inArray(users.organizationRole, ["facility_admin", "dinkes_admin"])));
    }),

    pendingAccounts: adminProcedure
      .input(z.object({
        limit: z.number().int().min(1).max(100).default(10),
        offset: z.number().int().min(0).default(0),
        search: z.string().trim().max(100).optional(),
        accountType: z.enum(["puskesmas", "rs_fasyankes", "dinkes_operator"]).optional(),
      }))
      .query(({ input }) => getUsersForAdminPaginated({ ...input, isApproved: false, organizationRoles: ["facility_admin", "dinkes_admin"] })),

    setApproval: adminProcedure
      .input(
        z.object({
          userId: z.number(),
          approve: z.boolean(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const { getDb } = await import("./db");
        const { users } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const { logAuthAudit } = await import("./auth-security");

        const db = await getDb();
        if (!db) throw new Error("Database tidak tersedia");

        const target = (await db.select().from(users).where(eq(users.id, input.userId)).limit(1))[0];
        if (!target) throw new Error("Pengguna tidak ditemukan");

        if (input.approve) {
          await db.update(users).set({ isApproved: true }).where(eq(users.id, input.userId));
          await logAuthAudit(ctx.user!.email || ctx.user!.openId, "admin_approve_user", ctx.req.ip, `Approved: ${target.email}`);
        } else {
          // Delete or reject unapproved user
          await db.delete(users).where(eq(users.id, input.userId));
          await logAuthAudit(ctx.user!.email || ctx.user!.openId, "admin_reject_user", ctx.req.ip, `Rejected: ${target.email}`);
        }

        return { success: true };
      }),

    myFacility: protectedProcedure.query(async ({ ctx }) => {
      if (isDinkesAdmin(ctx.user)) return null;
      const scope = assertFacilityAccess(ctx.user);
      const facility = await getFacilityDetails(scope.facilityKind, scope.facilityId);
      if (!facility) throw new Error("Fasilitas pada akun ini tidak ditemukan.");
      return { ...facility, organizationRole: ctx.user!.organizationRole };
    }),

    staffMembers: protectedProcedure.query(async ({ ctx }) => {
      const scope = assertFacilityAccess(ctx.user);
      if (ctx.user!.organizationRole !== "facility_admin") throw new Error("Hanya Admin Utama yang dapat melihat daftar petugas.");
      return getFacilityStaffMembers(scope.facilityKind, scope.facilityId);
    }),

    pendingFacilityStaff: protectedProcedure.query(async ({ ctx }) => {
      const scope = assertFacilityAccess(ctx.user);
      if (ctx.user!.organizationRole !== "facility_admin") throw new Error("Hanya Admin Utama yang dapat melihat pendaftaran petugas.");
      return getFacilityPendingStaff(scope.facilityKind, scope.facilityId);
    }),

    pendingFacilityStaffCount: adminProcedure.query(() => getPendingFacilityStaffCount()),

    setFacilityStaffApproval: protectedProcedure
      .input(z.object({ staffId: z.number().int().positive(), approve: z.boolean() }))
      .mutation(async ({ input, ctx }) => {
        const scope = assertFacilityAccess(ctx.user);
        if (ctx.user!.organizationRole !== "facility_admin") throw new Error("Hanya Admin Utama yang dapat memproses pendaftaran petugas.");
        const staff = await setFacilityStaffApproval({ ...input, facilityKind: scope.facilityKind, facilityId: scope.facilityId });
        const { logAuthAudit } = await import("./auth-security");
        await logAuthAudit(ctx.user!.email || ctx.user!.openId, input.approve ? "facility_admin_approve_staff" : "facility_admin_reject_staff", ctx.req.ip, `Staff: ${staff.email || staff.id}`);
        return { success: true };
      }),

    createFacilityStaff: protectedProcedure
      .input(z.object({ name: z.string().trim().min(2).max(160), email: z.string().email(), password: z.string().min(6).max(128) }))
      .mutation(async ({ input, ctx }) => {
        const scope = assertFacilityAccess(ctx.user);
        if (ctx.user!.organizationRole !== "facility_admin") throw new Error("Hanya Admin Utama yang dapat menambahkan petugas.");
        const { getUserByOpenId, upsertUser } = await import("./db");
        const { hashPassword } = await import("./auth-crypto");
        const { logAuthAudit } = await import("./auth-security");
        const email = input.email.toLowerCase().trim();
        const openId = `local_${email.replace(/[^a-z0-9]/g, "_")}`;
        if (await getUserByOpenId(openId)) throw new Error("Email petugas sudah terdaftar dalam sistem.");
        await upsertUser({
          openId,
          name: input.name,
          email,
          passwordHash: await hashPassword(input.password),
          loginMethod: "local",
          role: "user",
          accountType: scope.facilityKind === "puskesmas" ? "puskesmas" : "rs_fasyankes",
          organizationRole: "facility_staff",
          facilityKind: scope.facilityKind,
          facilityId: scope.facilityId,
          createdBy: ctx.user!.id,
          isApproved: true,
          isActive: true,
        });
        await logAuthAudit(ctx.user!.email || ctx.user!.openId, "facility_admin_create_staff", ctx.req.ip, `Staff: ${email}; Facility: ${scope.facilityKind}:${scope.facilityId}`);
        return { success: true };
      }),

    setFacilityStaffActive: protectedProcedure
      .input(z.object({ staffId: z.number().int().positive(), isActive: z.boolean() }))
      .mutation(async ({ input, ctx }) => {
        const scope = assertFacilityAccess(ctx.user);
        if (ctx.user!.organizationRole !== "facility_admin") throw new Error("Hanya Admin Utama yang dapat mengubah status petugas.");
        const staff = await setFacilityStaffActive({ ...input, facilityKind: scope.facilityKind, facilityId: scope.facilityId });
        const { logAuthAudit } = await import("./auth-security");
        await logAuthAudit(ctx.user!.email || ctx.user!.openId, input.isActive ? "facility_admin_activate_staff" : "facility_admin_deactivate_staff", ctx.req.ip, `Staff: ${staff.email || staff.id}`);
        return { success: true };
      }),
  }),

  cases: router({
    list: publicProcedure
      .input(
        z.object({
          provinceId: z.number().optional(),
          regencyId: z.number().optional(),
          severity: z.string().optional(),
          limit: z.number().default(100),
          offset: z.number().default(0),
        })
      )
      .query(async ({ input }) => {
        const cases = await getDBDCases(input);
        return cases.map((caseRow) => toPublicCase(caseRow as Record<string, unknown>));
      }),

    managementList: protectedProcedure
      .input(
        z.object({
          provinceId: z.number().optional(),
          regencyId: z.number().optional(),
          clinicalStatus: z.enum(["outpatient", "inpatient", "recovered", "deceased"]).optional(),
          startDate: z.date().optional(),
          endDate: z.date().optional(),
          search: z.string().trim().max(100).optional(),
          limit: z.number().int().min(1).max(100).default(10),
          offset: z.number().int().min(0).default(0),
          sortField: z.enum(["reportDate", "clinicalStatus"]).default("reportDate"),
          sortOrder: z.enum(["asc", "desc"]).default("desc"),
        }).refine((input) => !input.startDate || !input.endDate || input.startDate <= input.endDate, {
          message: "Tanggal selesai tidak boleh lebih awal dari tanggal mulai.",
          path: ["endDate"],
        })
      )
      .query(({ input, ctx }) => {
        if (isDinkesAdmin(ctx.user)) return getDBDCasesPaginated(input);
        const scope = assertFacilityAccess(ctx.user);
        return getDBDCasesPaginated({
          ...input,
          ...scope,
          reportedBy: ctx.user!.organizationRole === "facility_staff" ? ctx.user!.id : undefined,
        });
      }),

    filteredSummary: protectedProcedure
      .input(z.object({
        provinceId: z.number().int().positive().optional(),
        regencyId: z.number().int().positive().optional(),
        clinicalStatus: z.enum(["outpatient", "inpatient", "recovered", "deceased"]).optional(),
        startDate: z.date().optional(),
        endDate: z.date().optional(),
        search: z.string().trim().max(100).optional(),
      }).refine((input) => !input.startDate || !input.endDate || input.startDate <= input.endDate, { message: "Tanggal selesai tidak boleh lebih awal dari tanggal mulai.", path: ["endDate"] }))
      .query(({ input, ctx }) => {
        if (isDinkesAdmin(ctx.user)) return getFilteredPatientSummary(input);
        const scope = assertFacilityAccess(ctx.user);
        return getFilteredPatientSummary({ ...input, ...scope, reportedBy: ctx.user!.organizationRole === "facility_staff" ? ctx.user!.id : undefined });
      }),

    stats: publicProcedure.query(async () => {
      const stats = await getDBDStats();
      return {
        totalCases: stats.totalCases,
        totalDeaths: stats.totalDeaths,
        affectedRegencies: stats.affectedRegencies,
      };
    }),

    dashboardStats: adminProcedure.query(() => getDBDStats()),

    weeklyTrend: adminProcedure
      .input(
        z.object({
          days: z.number().optional(),
          startDate: z.date().optional(),
          endDate: z.date().optional(),
        })
      )
      .query(({ input }) => getWeeklyTrend(input)),

    patientRecap: adminProcedure
      .input(z.object({ year: z.number().int().min(2000).max(2100).optional() }).optional())
      .query(({ input }) => getPatientRecap(input?.year)),

    exportCsv: adminProcedure
      .input(z.object({
        provinceId: z.number().int().positive().optional(),
        regencyId: z.number().int().positive().optional(),
        clinicalStatus: z.enum(["outpatient", "inpatient", "recovered", "deceased"]).optional(),
        startDate: z.date().optional(),
        endDate: z.date().optional(),
        search: z.string().trim().max(100).optional(),
        sortField: z.enum(["reportDate", "clinicalStatus"]).default("reportDate"),
        sortOrder: z.enum(["asc", "desc"]).default("desc"),
      }).refine((input) => !input.startDate || !input.endDate || input.startDate <= input.endDate, {
        message: "Tanggal selesai tidak boleh lebih awal dari tanggal mulai.",
        path: ["endDate"],
      }))
      .mutation(async ({ input }) => {
        const firstPage = await getDBDCasesPaginated({ ...input, limit: 100, offset: 0 });
        const rows = [...firstPage.items];
        const exportTotal = Math.min(firstPage.total, CASE_EXPORT_MAX_ROWS);

        for (let offset = rows.length; offset < exportTotal; offset += 100) {
          const page = await getDBDCasesPaginated({ ...input, limit: 100, offset });
          rows.push(...page.items);
        }

        return {
          csv: createPatientReportCsv(rows),
          rows,
          total: rows.length,
          truncated: firstPage.total > CASE_EXPORT_MAX_ROWS,
          filename: `laporan-pasien-dbd-${new Date().toISOString().slice(0, 10)}.csv`,
        };
      }),

    monthlyAreaPriorities: adminProcedure
      .input(z.object({ period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional() }).optional())
      .query(({ input }) => getMonthlyAreaPriorities(input?.period)),

    monthlyAreaPriorityPeriods: adminProcedure.query(() => getMonthlyAreaPriorityPeriods()),

    create: protectedProcedure
      .input(
        z.object({
          provinceId: z.number(),
          regencyId: z.number(),
          clinicalStatus: z.enum(["outpatient", "inpatient", "recovered", "deceased"]),
          latitude: z.string().refine(
            (val) => {
              const num = parseFloat(val);
              return !isNaN(num) && num >= -90 && num <= 90;
            },
            { message: "Latitude must be a valid number between -90 and 90" }
          ),
          longitude: z.string().refine(
            (val) => {
              const num = parseFloat(val);
              return !isNaN(num) && num >= -180 && num <= 180;
            },
            { message: "Longitude must be a valid number between -180 and 180" }
          ),
          reportDate: z.date(),
          puskesmasId: z.number().int().positive().optional(),
          fasyankesId: z.number().int().positive().optional(),
          fasyankesName: z.string().trim().max(200).optional(),
          patientName: z.string().optional(),
          dateOfBirth: z.date().optional(),
          weight: z.number().min(0).max(500).optional(),
          gender: z.enum(["male", "female", "other"]).optional(),
          identityNumber: z.string().optional(),
          address: z.string().optional(),
          travelHistory: z.string().optional(),
          description: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const { createDBDCase } = await import("./db");
        const { logCaseCreated } = await import("./db-audit");

        const scope = isDinkesAdmin(ctx.user) ? null : assertFacilityAccess(ctx.user);
        const fasyankesId = scope?.facilityKind === "fasyankes"
          ? scope.facilityId
          : input.fasyankesName
            ? await getOrCreateFasyankes(input.fasyankesName, input.regencyId)
            : input.fasyankesId;
        const puskesmasId = scope?.facilityKind === "puskesmas" ? scope.facilityId : input.puskesmasId;
        const { fasyankesName: _fasyankesName, ...caseInput } = input;
        const result = await createDBDCase({
          ...caseInput,
          puskesmasId,
          fasyankesId,
          casesCount: 1,
          deathsCount: input.clinicalStatus === "deceased" ? 1 : 0,
          severity: "medium",
          reportedBy: ctx.user!.id,
          weight: input.weight === undefined ? undefined : String(input.weight),
        });
        
        // Log to audit trail
        if (result && ctx.user?.id) {
          const caseId = Number((result as unknown as { insertId?: number | bigint }).insertId ?? 0);
          if (caseId) {
            await logCaseCreated(
              Number(caseId),
              ctx.user!.id,
              input
            );
          }
        }
        
        return result;
      }),

    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          clinicalStatus: z.enum(["outpatient", "inpatient", "recovered", "deceased"]).optional(),
          description: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const { updateDBDCase } = await import("./db");
        const { logCaseUpdated } = await import("./db-audit");
        const { id, ...updates } = input;
        
        // Get previous data for audit
        const previousData = await getDBDCaseById(id);
        if (!previousData || !canManageFacilityCase(ctx.user, previousData)) {
          throw new Error("Anda tidak berhak mengubah laporan dari fasilitas lain.");
        }
        
        const result = await updateDBDCase(id, updates);
        
        // Log to audit trail
        if (previousData && ctx.user?.id) {
          await logCaseUpdated(
            id,
            ctx.user!.id,
            previousData,
            updates
          );
        }
        
        return result;
      }),

    delete: protectedProcedure
      .input(z.number())
      .mutation(async ({ input, ctx }) => {
        const { deleteDBDCase } = await import("./db");
        const { logCaseDeleted } = await import("./db-audit");
        
        // Get case data before deletion for audit
        const caseData = await getDBDCaseById(input);
        if (!caseData || !canManageFacilityCase(ctx.user, caseData) || (!isDinkesAdmin(ctx.user) && ctx.user!.organizationRole !== "facility_admin")) {
          throw new Error("Hanya Admin Dinkes atau Admin Utama fasilitas yang dapat menghapus laporan ini.");
        }
        
        const result = await deleteDBDCase(input);
        
        // Log to audit trail
        if (caseData && ctx.user?.id) {
          await logCaseDeleted(
            input,
            ctx.user!.id,
            caseData
          );
        }
        
        return result;
      }),


    importBulk: adminProcedure
      .input(
        z.array(
          z.object({
            regencyid: z.string().or(z.number()).transform(v => parseInt(String(v))),
            provinceid: z.string().or(z.number()).transform(v => parseInt(String(v))),
            latitude: z.string().or(z.number()).transform(v => String(v)),
            longitude: z.string().or(z.number()).transform(v => String(v)),
            casescount: z.string().or(z.number()).transform(v => parseInt(String(v))),
            deathscount: z.string().or(z.number()).transform(v => parseInt(String(v))),
            severity: z.string().transform(v => v.toLowerCase()).pipe(z.enum(["low", "medium", "high", "critical"])),
            reportdate: z.string().or(z.date()),
            puskesmasid: z.string().or(z.number()).optional().transform(v => v === undefined || v === "" ? undefined : parseInt(String(v))),
            fasyankesid: z.string().or(z.number()).optional().transform(v => v === undefined || v === "" ? undefined : parseInt(String(v))),
            patientname: z.string().optional(),
            dateofbirth: z.string().optional(),
            weight: z.string().or(z.number()).optional().transform(v => v === undefined || v === "" ? undefined : Number(v)),
            gender: z.string().optional().transform((value) => {
              const normalized = value?.trim().toLowerCase();
              return normalized === "male" || normalized === "female" || normalized === "other" ? normalized : undefined;
            }),
            identitynumber: z.string().optional(),
            address: z.string().optional(),
            travelhistory: z.string().optional(),
            description: z.string().optional(),
          })
        ).max(MAX_BULK_IMPORT_ROWS, `Impor dibatasi maksimal ${MAX_BULK_IMPORT_ROWS.toLocaleString("id-ID")} baris.`)
      )
      .mutation(async ({ input, ctx }) => {
        const { createDBDCase } = await import("./db");
        const { logAuthAudit } = await import("./auth-security");
        const results = { success: 0, failed: 0, errors: [] as string[] };

        for (let i = 0; i < input.length; i++) {
          try {
            const row = input[i];
            const reportDate = typeof row.reportdate === 'string' ? new Date(row.reportdate) : row.reportdate;
            const dateOfBirth = row.dateofbirth ? new Date(row.dateofbirth) : undefined;
            
            await createDBDCase({
              regencyId: row.regencyid,
              provinceId: row.provinceid,
              latitude: row.latitude,
              longitude: row.longitude,
              casesCount: row.casescount,
              deathsCount: row.deathscount,
              severity: row.severity,
              reportDate,
              puskesmasId: row.puskesmasid,
              fasyankesId: row.fasyankesid,
              patientName: row.patientname,
              dateOfBirth,
              weight: row.weight === undefined ? undefined : String(row.weight),
              gender: row.gender,
              identityNumber: row.identitynumber,
              address: row.address,
              travelHistory: row.travelhistory,
              description: row.description,
              reportedBy: ctx.user!.id,
            });
            results.success++;
          } catch (error) {
            results.failed++;
            results.errors.push(`Row ${i + 2}: ${error instanceof Error ? error.message : String(error)}`);
          }
        }

        await logAuthAudit(
          ctx.user!.email || ctx.user!.openId,
          "admin_import_data",
          ctx.req.ip,
          `Imported ${input.length} rows; success ${results.success}; failed ${results.failed}`,
        );
        return results;
      }),
  }),

  facilities: router({
    puskesmas: publicProcedure
      .input(z.object({ regencyId: z.number().int().positive().optional() }).optional())
      .query(({ input }) => getPuskesmas(input?.regencyId)),
    fasyankes: publicProcedure
      .input(z.object({ regencyId: z.number().int().positive().optional() }).optional())
      .query(({ input }) => getFasyankes(input?.regencyId)),
  }),

  provinces: router({
    list: publicProcedure.query(() => getProvinces()),

    regencies: publicProcedure
      .input(z.number())
      .query(({ input }) => getRegenciesByProvince(input)),
  }),

  // Prediction Analytics (Apriori + K-Means)
  prediction: router({
    jeparaAnalysis: adminProcedure.query(async () => {
      try {
        const { generateJeparaAnalysis } = await import("./db");
        return await generateJeparaAnalysis();
      } catch (error) {
        console.error("Failed to generate analysis data:", error);
        return {
          total_cases: 0,
          monthly_distribution: {},
          clustering: { n_clusters: 0, cluster_distribution: {} },
          frequent_items: {},
          district_distribution: {},
        };
      }
    }),
  }),

  // Risk Assessment (K-Means Clustering & Apriori)
  risk: router({
    assessments: adminProcedure.query(async () => {
      try {
        const { getRiskAssessments } = await import("./db-risk");
        return await getRiskAssessments();
      } catch (error) {
        console.error("Error fetching risk assessments:", error);
        return [];
      }
    }),

    generate: adminProcedure.mutation(async () => {
      try {
        const { generateRiskAssessments } = await import("./db-risk");
        return await generateRiskAssessments();
      } catch (error) {
        console.error("Error generating risk assessments:", error);
        return {
          success: false,
          error: error instanceof Error ? error.message : "Unknown error",
        };
      }
    }),
  }),

  // Data Reset & Management
  admin: router({
    resetData: primaryAdminProcedure
      .input(
        z.object({
          confirmText: z.string(),
          includeBackup: z.boolean().default(true),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (input.confirmText !== 'RESET_ALL_DATA') {
          throw new Error('Invalid confirmation text');
        }
        if (!input.includeBackup) {
          throw new Error('Backup wajib dibuat sebelum penghapusan data.');
        }

        try {
          const { assertDataResetAllowed } = await import("./data-reset-guard");
          assertDataResetAllowed();
          const { deleteAllCases, getCasesCount, exportCasesAsCSV } = await import('./db-reset');
          const { logAuthAudit } = await import('./auth-security');
          const currentCount = await getCasesCount();
          // Generate the protected backup payload before deletion. The UI
          // separately downloads this same admin-only export for retention.
          await exportCasesAsCSV();
          const result = await deleteAllCases();
          await logAuthAudit(
            ctx.user!.email || ctx.user!.openId,
            'admin_reset_data',
            ctx.req.ip,
            `Deleted ${result.deletedCount} DBD cases after backup; previous count ${currentCount}`,
          );

          return {
            success: true,
            deletedCount: result.deletedCount,
            message: `Successfully deleted ${result.deletedCount} DBD cases`,
          };
        } catch (error) {
          console.error('Error resetting data:', error);
          throw new Error(
            error instanceof Error ? error.message : 'Failed to reset data'
          );
        }
      }),

    getCasesCount: adminProcedure.query(async () => {
      try {
        const { getCasesCount } = await import('./db-reset');
        const count = await getCasesCount();
        return { count };
      } catch (error) {
        console.error('Error getting cases count:', error);
        return { count: 0 };
      }
    }),

    exportData: primaryAdminProcedure.query(async ({ ctx }) => {
      try {
        const { exportCasesAsCSV } = await import('./db-reset');
        const { logAuthAudit } = await import('./auth-security');
        const csv = await exportCasesAsCSV();
        // The procedure is admin-only; keep the audit detail aggregate-only.
        await logAuthAudit(
          ctx.user!.email || ctx.user!.openId,
          'admin_export_data',
          ctx.req.ip,
          `Exported ${csv.split('\n').length - 1} rows`,
        );
        return {
          success: true,
          data: csv,
          filename: `dbd-jepara-backup-${new Date().toISOString().split('T')[0]}.csv`,
        };
      } catch (error) {
        console.error('Error exporting data:', error);
        throw new Error(
          error instanceof Error ? error.message : 'Failed to export data'
        );
      }
    }),

    users: router({
      createDinkesAdmin: primaryAdminProcedure
        .input(z.object({
          name: z.string().trim().min(2).max(160),
          email: z.string().email(),
          password: z.string().min(8).max(128),
        }))
        .mutation(async ({ input, ctx }) => {
          const { getDb, getUserByOpenId, upsertUser } = await import("./db");
          const { users } = await import("../drizzle/schema");
          const { eq } = await import("drizzle-orm");
          const { hashPassword } = await import("./auth-crypto");
          const { logAuthAudit } = await import("./auth-security");

          const email = input.email.toLowerCase().trim();
          const openId = `local_${email.replace(/[^a-z0-9]/g, "_")}`;
          const db = await getDb();
          if (!db) throw new Error("Database tidak tersedia");
          if (await getUserByOpenId(openId)) throw new Error("Email sudah terdaftar. Gunakan email lain.");
          const existingEmail = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
          if (existingEmail[0]) throw new Error("Email sudah terdaftar. Gunakan email lain.");

          await upsertUser({
            openId,
            name: input.name,
            email,
            passwordHash: await hashPassword(input.password),
            loginMethod: "local",
            role: "admin",
            accountType: "dinkes_operator",
            organizationRole: "dinkes_admin",
            facilityKind: null,
            facilityId: null,
            createdBy: ctx.user.id,
            isActive: true,
            isApproved: true,
            isPrimaryAdmin: false,
          });

          await logAuthAudit(ctx.user.email || ctx.user.openId, "admin_create_dinkes_admin", ctx.req.ip, `Created: ${email}`);
          return { success: true, email, name: input.name } as const;
        }),
      list: primaryAdminProcedure.query(() => getUsersForAdmin()),
      page: primaryAdminProcedure
        .input(z.object({
          limit: z.number().int().min(1).max(100).default(10),
          offset: z.number().int().min(0).default(0),
          search: z.string().trim().max(100).optional(),
          accountType: z.enum(["puskesmas", "rs_fasyankes", "dinkes_operator"]).optional(),
        }))
        .query(({ input }) => getUsersForAdminPaginated({ ...input, isApproved: true })),
      export: primaryAdminProcedure
        .input(z.object({
          status: z.enum(["approved", "pending"]),
          search: z.string().trim().max(100).optional(),
          accountType: z.enum(["puskesmas", "rs_fasyankes", "dinkes_operator"]).optional(),
        }))
        .query(async ({ input }) => {
          const isApproved = input.status === "approved";
          const rows = await getUsersForAdminExport({ isApproved, search: input.search, accountType: input.accountType, organizationRoles: isApproved ? undefined : ["facility_admin", "dinkes_admin"] });
          return {
            filename: `akun-${input.status}-${new Date().toISOString().slice(0, 10)}.csv`,
            csv: createAccountCsv(rows),
            rows,
            total: rows.length,
          };
        }),
      updateRole: primaryAdminProcedure
        .input(z.object({
          userId: z.number().int().positive(),
          role: z.enum(["user", "admin"]),
        }))
        .mutation(({ input, ctx }) => {
          if (input.userId === ctx.user!.id && input.role === "user") {
            throw new Error("You cannot remove your own admin access");
          }
          return updateUserRole(input.userId, input.role);
        }),
      updateAccount: primaryAdminProcedure
        .input(z.object({
          userId: z.number().int().positive(),
          name: z.string().trim().min(2).max(160),
          accountType: z.enum(["puskesmas", "rs_fasyankes", "dinkes_operator"]),
          role: z.enum(["user", "admin"]),
        }))
        .mutation(async ({ input, ctx }) => {
          if (input.userId === ctx.user!.id && input.role !== "admin") {
            throw new Error("You cannot remove your own admin access");
          }
          const result = await updateManagedUser(input);
          const { logAuthAudit } = await import("./auth-security");
          await logAuthAudit(ctx.user!.email || ctx.user!.openId, "admin_update_user", ctx.req.ip, `Updated: ${result.email}`);
          return result;
        }),
      delete: primaryAdminProcedure
        .input(z.object({ userId: z.number().int().positive() }))
        .mutation(async ({ input, ctx }) => {
          const result = await deleteManagedUser(input.userId, ctx.user!.id);
          const { logAuthAudit } = await import("./auth-security");
          await logAuthAudit(ctx.user!.email || ctx.user!.openId, "admin_delete_user", ctx.req.ip, `Deleted: ${result.email}`);
          return result;
        }),
    }),
    accountOperations: router({
      stats: adminProcedure.query(() => getAccountStatusStats()),
      activityHistory: adminProcedure
        .input(z.object({
          limit: z.number().int().min(1).max(100).default(10),
          offset: z.number().int().min(0).default(0),
          search: z.string().trim().max(100).optional(),
          action: z.enum(["admin_approve_user", "admin_reject_user", "admin_delete_user", "admin_update_user", "admin_reset_password", "login_failed_not_found", "login_failed_wrong_password", "login_rate_limited"]).optional(),
        }))
        .query(({ input }) => getAdminAccountActivity(input)),
    }),
    security: router({
      loginAlert: adminProcedure.query(() => getLoginSecurityAlert()),
    }),
  }),

  // Alerts & Notifications
  alerts: router({
    getActive: adminProcedure.query(async () => {
      const { getActiveAlerts } = await import("./db-alerts");
      return getActiveAlerts();
    }),

    getRecentNotifications: adminProcedure.query(async () => {
      const { getRecentNotifications } = await import("./db-alerts");
      return getRecentNotifications(20);
    }),

    getUnreadCount: adminProcedure.query(async () => {
      const { getUnreadNotificationCount } = await import("./db-alerts");
      return getUnreadNotificationCount();
    }),

    markAsRead: adminProcedure
      .input(z.number())
      .mutation(async ({ input, ctx }) => {
        const { markNotificationAsRead } = await import("./db-alerts");
        return markNotificationAsRead(input);
      }),

    setThreshold: adminProcedure
      .input(
        z.object({
          regencyId: z.number(),
          regencyName: z.string(),
          thresholdCases: z.number().min(1),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const { upsertAlert } = await import("./db-alerts");
        return upsertAlert(
          input.regencyId,
          input.regencyName,
          input.thresholdCases
        );
      }),
  }),
});

export type AppRouter = typeof appRouter;

// Type exports for client
export type PredictionRouter = typeof appRouter.prediction;
export type AlertsRouter = typeof appRouter.alerts;
