import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import {
  getAllProvinces,
  getRegenciesByProvince,
  getDBDCases,
  getCaseStatistics,
  getWeeklyTrend,
  createDBDCase,
  updateDBDCase,
  deleteDBDCase,
  getDBDCaseById,
} from "./db";

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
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

  // DBD Cases API
  cases: router({
    // Public: Get all cases with optional filters
    list: publicProcedure
      .input(
        z.object({
          provinceId: z.number().optional(),
          regencyId: z.number().optional(),
          severity: z.enum(["low", "medium", "high", "critical"]).optional(),
        })
      )
      .query(({ input }) =>
        getDBDCases({
          provinceId: input.provinceId,
          regencyId: input.regencyId,
          severity: input.severity,
        })
      ),

    // Public: Get case by ID
    getById: publicProcedure
      .input(z.number())
      .query(({ input }) => getDBDCaseById(input)),

    // Public: Get statistics
    statistics: publicProcedure.query(() => getCaseStatistics()),

    // Public: Get weekly trend
    weeklyTrend: publicProcedure
      .input(z.number().optional())
      .query(({ input }) => getWeeklyTrend(input || 12)),

    // Admin: Create case
    create: protectedProcedure
      .input(
        z.object({
          regencyId: z.number(),
          provinceId: z.number(),
          latitude: z.string(),
          longitude: z.string(),
          casesCount: z.number().min(1),
          deathsCount: z.number().min(0),
          severity: z.enum(["low", "medium", "high", "critical"]),
          reportDate: z.date(),
          description: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (ctx.user?.role !== "admin") {
          throw new Error("Only admins can create cases");
        }
        return createDBDCase({
          ...input,
          latitude: input.latitude as any,
          longitude: input.longitude as any,
          reportedBy: ctx.user.id,
          isVerified: false,
        });
      }),

    // Admin: Update case
    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          casesCount: z.number().min(1).optional(),
          deathsCount: z.number().min(0).optional(),
          severity: z.enum(["low", "medium", "high", "critical"]).optional(),
          description: z.string().optional(),
          isVerified: z.boolean().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        if (ctx.user?.role !== "admin") {
          throw new Error("Only admins can update cases");
        }
        const { id, ...updates } = input;
        return updateDBDCase(id, updates);
      }),

    // Admin: Delete case
    delete: protectedProcedure
      .input(z.number())
      .mutation(async ({ input, ctx }) => {
        if (ctx.user?.role !== "admin") {
          throw new Error("Only admins can delete cases");
        }
        return deleteDBDCase(input);
      }),
  }),

  // Locations API
  locations: router({
    // Public: Get all provinces
    provinces: publicProcedure.query(() => getAllProvinces()),

    // Public: Get regencies by province
    regencies: publicProcedure
      .input(z.number())
      .query(({ input }) => getRegenciesByProvince(input)),
  }),

  // Prediction Analytics (Apriori + K-Means)
  prediction: router({
    jeparaAnalysis: publicProcedure.query(async () => {
      try {
        const fs = await import('fs/promises');
        const path = await import('path');
        const analysisPath = path.join(process.cwd(), 'data', 'jepara-analysis.json');
        const data = await fs.readFile(analysisPath, 'utf-8');
        return JSON.parse(data);
      } catch (error) {
        console.error('Failed to load analysis data:', error);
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
});

export type AppRouter = typeof appRouter;

// Type exports for client
export type PredictionRouter = typeof appRouter.prediction;
