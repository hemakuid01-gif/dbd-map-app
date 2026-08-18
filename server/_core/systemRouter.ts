import { z } from "zod";
import { notifyOwner } from "./notification";
import { adminProcedure, publicProcedure, router } from "./trpc";

const issueReportTimes = new Map<string, number>();

export function sanitizeIssueDescription(description?: string) {
  const normalized = description?.trim().replace(/\s+/g, " ").slice(0, 500);
  if (!normalized) return undefined;
  return normalized
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email disamarkan]")
    .replace(/\b(?:\+?62|0)?\d(?:[ -]?\d){7,}\b/g, "[nomor disamarkan]");
}

export const systemRouter = router({
  health: publicProcedure
    .input(
      z.object({
        timestamp: z.number().min(0, "timestamp cannot be negative"),
      })
    )
    .query(() => ({
      ok: true,
    })),

  notifyOwner: adminProcedure
    .input(
      z.object({
        title: z.string().min(1, "title is required"),
        content: z.string().min(1, "content is required"),
      })
    )
    .mutation(async ({ input }) => {
      const delivered = await notifyOwner(input);
      return {
        success: delivered,
      } as const;
    }),

  reportIssue: publicProcedure
    .input(z.object({ page: z.string().regex(/^\//).max(180), category: z.string().trim().min(1).max(80), description: z.string().trim().max(500).optional() }))
    .mutation(async ({ input, ctx }) => {
      const reporter = ctx.req.ip || "unknown";
      const now = Date.now();
      const previous = issueReportTimes.get(reporter) ?? 0;
      if (now - previous < 60_000) throw new Error("Laporan baru dapat dikirim lagi dalam satu menit.");
      issueReportTimes.set(reporter, now);
      const description = sanitizeIssueDescription(input.description);
      const delivered = await notifyOwner({
        title: "Laporan masalah antarmuka DBD",
        content: `Halaman: ${input.page}\nKategori: ${input.category}${description ? `\nKeterangan pengguna: ${description}` : ""}\nWaktu: ${new Date(now).toISOString()}\nCatatan: Detail teknis sensitif tidak dikirim dari perangkat pengguna.`,
      });
      if (!delivered) throw new Error("Laporan belum dapat dikirim. Silakan coba lagi nanti.");
      return { success: true } as const;
    }),
});
