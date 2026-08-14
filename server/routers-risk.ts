import { router, publicProcedure, adminProcedure } from "./_core/trpc";
import { getRiskAssessments, generateRiskAssessments } from "./db-risk";

export const riskRouter = router({
  // Get all risk assessments for regencies
  assessments: publicProcedure.query(async () => {
    try {
      return await getRiskAssessments();
    } catch (error) {
      console.error("Error fetching risk assessments:", error);
      return [];
    }
  }),

  // Generate/refresh risk assessments based on current case data
  generate: adminProcedure.mutation(async () => {
    try {
      return await generateRiskAssessments();
    } catch (error) {
      console.error("Error generating risk assessments:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }),
});
