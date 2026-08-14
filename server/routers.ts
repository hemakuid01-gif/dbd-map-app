import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure, adminProcedure } from "./_core/trpc";
import { z } from "zod";
import {
  getDBDCases,
  getDBDCasesPaginated,
  getDBDStats,
  getWeeklyTrend,
  getProvinces,
  getRegenciesByProvince,
  getDBDCaseById,
} from "./db";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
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
      .query(({ input }) => getDBDCases(input)),

    managementList: adminProcedure
      .input(
        z.object({
          provinceId: z.number().optional(),
          regencyId: z.number().optional(),
          severity: z.enum(["low", "medium", "high", "critical"]).optional(),
          search: z.string().trim().max(100).optional(),
          limit: z.number().int().min(1).max(100).default(10),
          offset: z.number().int().min(0).default(0),
          sortField: z.enum(["reportDate", "casesCount", "deathsCount", "severity"]).default("reportDate"),
          sortOrder: z.enum(["asc", "desc"]).default("desc"),
        })
      )
      .query(({ input }) => getDBDCasesPaginated(input)),

    stats: publicProcedure.query(() => getDBDStats()),

    weeklyTrend: publicProcedure
      .input(
        z.object({
          days: z.number().optional(),
          startDate: z.date().optional(),
          endDate: z.date().optional(),
        })
      )
      .query(({ input }) => getWeeklyTrend(input)),

    create: adminProcedure
      .input(
        z.object({
          provinceId: z.number(),
          regencyId: z.number(),
          casesCount: z.number().min(1),
          deathsCount: z.number().min(0),
          severity: z.enum(["low", "medium", "high", "critical"]),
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
          patientName: z.string().optional(),
          dateOfBirth: z.date().optional(),
          gender: z.enum(["male", "female", "other"]).optional(),
          identityNumber: z.string().optional(),
          address: z.string().optional(),
          travelHistory: z.string().optional(),
          description: z.string().optional(),
          reportedBy: z.number(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const { createDBDCase } = await import("./db");
        const { logCaseCreated } = await import("./db-audit");
        
        const result = await createDBDCase(input);
        
        // Log to audit trail
        if (result && ctx.user?.id) {
          const caseId = (result as any).insertId;
          if (caseId) {
            await logCaseCreated(
              Number(caseId),
              ctx.user.id,
              input
            );
          }
        }
        
        return result;
      }),

    update: adminProcedure
      .input(
        z.object({
          id: z.number(),
          casesCount: z.number().optional(),
          deathsCount: z.number().optional(),
          severity: z.enum(["low", "medium", "high", "critical"]).optional(),
          description: z.string().optional(),
          isVerified: z.boolean().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const { updateDBDCase } = await import("./db");
        const { logCaseUpdated } = await import("./db-audit");
        const { id, ...updates } = input;
        
        // Get previous data for audit
        const previousData = await getDBDCaseById(id);
        
        const result = await updateDBDCase(id, updates);
        
        // Log to audit trail
        if (previousData && ctx.user?.id) {
          await logCaseUpdated(
            id,
            ctx.user.id,
            previousData,
            updates
          );
        }
        
        return result;
      }),

    delete: adminProcedure
      .input(z.number())
      .mutation(async ({ input, ctx }) => {
        const { deleteDBDCase } = await import("./db");
        const { logCaseDeleted } = await import("./db-audit");
        
        // Get case data before deletion for audit
        const caseData = await getDBDCaseById(input);
        
        const result = await deleteDBDCase(input);
        
        // Log to audit trail
        if (caseData && ctx.user?.id) {
          await logCaseDeleted(
            input,
            ctx.user.id,
            caseData
          );
        }
        
        return result;
      }),

    updateVerification: adminProcedure
      .input(
        z.object({
          id: z.number(),
          isVerified: z.boolean(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const { logCaseVerified } = await import("./db-audit");
        
        // Get previous data for audit
        const previousData = await getDBDCaseById(input.id);
        const { updateDBDCase } = await import("./db");
        
        const result = await updateDBDCase(input.id, { isVerified: input.isVerified });
        
        // Log to audit trail
        if (previousData && ctx.user?.id) {
          await logCaseVerified(
            input.id,
            ctx.user.id,
            input.isVerified,
            previousData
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
            severity: z.string().transform(v => v.toLowerCase()),
            reportdate: z.string().or(z.date()),
            patientname: z.string().optional(),
            dateofbirth: z.string().optional(),
            gender: z.string().optional(),
            identitynumber: z.string().optional(),
            address: z.string().optional(),
            travelhistory: z.string().optional(),
            description: z.string().optional(),
          })
        )
      )
      .mutation(async ({ input, ctx }) => {
        const { createDBDCase } = await import("./db");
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
              severity: row.severity as any,
              reportDate,
              patientName: row.patientname,
              dateOfBirth,
              gender: row.gender as any,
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

        return results;
      }),
  }),

  provinces: router({
    list: publicProcedure.query(() => getProvinces()),

    regencies: publicProcedure
      .input(z.number())
      .query(({ input }) => getRegenciesByProvince(input)),
  }),

  // Prediction Analytics (Apriori + K-Means)
  prediction: router({
    jeparaAnalysis: publicProcedure.query(async () => {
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
    assessments: publicProcedure.query(async () => {
      try {
        const { getRiskAssessments } = await import("./db-risk");
        return await getRiskAssessments();
      } catch (error) {
        console.error("Error fetching risk assessments:", error);
        return [];
      }
    }),

    generate: publicProcedure.mutation(async () => {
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
    resetData: protectedProcedure
      .input(
        z.object({
          confirmText: z.string(),
          includeBackup: z.boolean().default(true),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (ctx.user?.role !== 'admin') {
          throw new Error('Only admins can reset data');
        }

        if (input.confirmText !== 'RESET_ALL_DATA') {
          throw new Error('Invalid confirmation text');
        }

        try {
          const { deleteAllCases, getCasesCount } = await import('./db-reset');
          const currentCount = await getCasesCount();
          const result = await deleteAllCases();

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

    getCasesCount: protectedProcedure.query(async ({ ctx }) => {
      if (ctx.user?.role !== 'admin') {
        throw new Error('Only admins can view data count');
      }

      try {
        const { getCasesCount } = await import('./db-reset');
        const count = await getCasesCount();
        return { count };
      } catch (error) {
        console.error('Error getting cases count:', error);
        return { count: 0 };
      }
    }),

    exportData: protectedProcedure.query(async ({ ctx }) => {
      if (ctx.user?.role !== 'admin') {
        throw new Error('Only admins can export data');
      }

      try {
        const { exportCasesAsCSV } = await import('./db-reset');
        const csv = await exportCasesAsCSV();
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
  }),

  // Alerts & Notifications
  alerts: router({
    getActive: publicProcedure.query(async () => {
      const { getActiveAlerts } = await import("./db-alerts");
      return getActiveAlerts();
    }),

    getRecentNotifications: publicProcedure.query(async () => {
      const { getRecentNotifications } = await import("./db-alerts");
      return getRecentNotifications(20);
    }),

    getUnreadCount: publicProcedure.query(async () => {
      const { getUnreadNotificationCount } = await import("./db-alerts");
      return getUnreadNotificationCount();
    }),

    markAsRead: protectedProcedure
      .input(z.number())
      .mutation(async ({ input, ctx }) => {
        if (ctx.user?.role !== "admin") {
          throw new Error("Only admins can mark notifications as read");
        }
        const { markNotificationAsRead } = await import("./db-alerts");
        return markNotificationAsRead(input);
      }),

    setThreshold: protectedProcedure
      .input(
        z.object({
          regencyId: z.number(),
          regencyName: z.string(),
          thresholdCases: z.number().min(1),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (ctx.user?.role !== "admin") {
          throw new Error("Only admins can set alert thresholds");
        }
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
