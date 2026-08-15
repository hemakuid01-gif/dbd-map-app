export type MonthlyAreaSourceRow = {
  regencyId: number;
  regencyName: string;
  patientCount: number | string | null;
  deathCount: number | string | null;
  reportingFacilityCount: number | string | null;
  period: string;
};

export type MonthlyAreaPriority = {
  regencyId: number;
  regencyName: string;
  period: string;
  patientCount: number;
  deathCount: number;
  previousPatientCount: number;
  growthPercent: number | null;
  reportingFacilityCount: number;
  priorityScore: number;
  priorityLevel: "normal" | "monitor" | "high" | "critical";
  reasons: string[];
  responseGuidance: string;
};

const priorityRank = {
  normal: 0,
  monitor: 1,
  high: 2,
  critical: 3,
} as const;

function numberValue(value: number | string | null | undefined): number {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function responseGuidance(level: MonthlyAreaPriority["priorityLevel"]): string {
  switch (level) {
    case "critical":
      return "Prioritaskan koordinasi respons dan evaluasi tindak lanjut sesuai SOP Dinkes.";
    case "high":
      return "Koordinasikan verifikasi laporan dan tindak lanjut wilayah sesuai SOP Dinkes.";
    case "monitor":
      return "Tinjau kelengkapan pelaporan dan pantau perubahan pada periode berikutnya.";
    default:
      return "Lanjutkan monitoring rutin dan edukasi pencegahan sesuai program reguler.";
  }
}

export function buildMonthlyAreaPriorities(
  currentRows: MonthlyAreaSourceRow[],
  previousRows: MonthlyAreaSourceRow[],
): MonthlyAreaPriority[] {
  const previousByRegency = new Map(
    previousRows.map((row) => [Number(row.regencyId), numberValue(row.patientCount)]),
  );
  const maxPatientCount = Math.max(0, ...currentRows.map((row) => numberValue(row.patientCount)));
  const highPatientThreshold = Math.max(3, Math.ceil(maxPatientCount * 0.6));

  return currentRows
    .map((row) => {
      const patientCount = numberValue(row.patientCount);
      const deathCount = numberValue(row.deathCount);
      const reportingFacilityCount = numberValue(row.reportingFacilityCount);
      const previousPatientCount = previousByRegency.get(Number(row.regencyId)) ?? 0;
      const growthPercent = previousPatientCount > 0
        ? Number((((patientCount - previousPatientCount) / previousPatientCount) * 100).toFixed(1))
        : patientCount > 0
          ? 100
          : null;
      const patientScore = maxPatientCount > 0 ? (patientCount / maxPatientCount) * 45 : 0;
      const trendScore = growthPercent === null ? 0 : Math.min(Math.max(growthPercent, 0), 100) * 0.25;
      const deathScore = deathCount > 0 ? 30 : 0;
      const priorityScore = Number(Math.min(100, patientScore + trendScore + deathScore).toFixed(1));

      let priorityLevel: MonthlyAreaPriority["priorityLevel"] = "normal";
      if (patientCount > 0) priorityLevel = "monitor";
      if (deathCount > 0 || growthPercent !== null && growthPercent >= 50 || patientCount >= highPatientThreshold) {
        priorityLevel = "high";
      }
      if (deathCount > 0 && ((previousPatientCount > 0 && growthPercent !== null && growthPercent > 0) || patientCount >= highPatientThreshold)) {
        priorityLevel = "critical";
      }

      const reasons = [
        patientCount === 0 ? "Tidak ada pasien tercatat pada periode ini." : `${patientCount} pasien tercatat pada periode ini.`,
      ];
      if (deathCount > 0) reasons.push(`${deathCount} pasien berstatus meninggal.`);
      if (growthPercent !== null && previousPatientCount > 0) {
        reasons.push(growthPercent > 0
          ? `Naik ${growthPercent}% dibanding periode sebelumnya.`
          : growthPercent < 0
            ? `Turun ${Math.abs(growthPercent)}% dibanding periode sebelumnya.`
            : "Jumlah pasien sama dengan periode sebelumnya.");
      } else if (patientCount > 0) {
        reasons.push("Belum ada pembanding dari periode sebelumnya.");
      }
      if (reportingFacilityCount > 0) reasons.push(`Laporan berasal dari ${reportingFacilityCount} fasyankes.`);

      return {
        regencyId: Number(row.regencyId),
        regencyName: row.regencyName,
        period: row.period,
        patientCount,
        deathCount,
        previousPatientCount,
        growthPercent,
        reportingFacilityCount,
        priorityScore,
        priorityLevel,
        reasons,
        responseGuidance: responseGuidance(priorityLevel),
      };
    })
    .sort((left, right) =>
      priorityRank[right.priorityLevel] - priorityRank[left.priorityLevel]
      || right.priorityScore - left.priorityScore
      || right.patientCount - left.patientCount,
    );
}
