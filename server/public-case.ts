export type PublicCaseRecord = {
  id: number;
  regencyId: number;
  provinceId: number;
  latitude: string | number;
  longitude: string | number;
  casesCount: number;
  deathsCount: number;
  severity: string;
  clinicalStatus: string;
  reportDate: Date | string;
  riskLevel?: string | null;
};

/**
 * Public map payload is intentionally an allowlist. Never spread a database
 * row here: decrypted patient fields, blind indexes, facility IDs, audit
 * metadata, and free-text notes must stay behind authenticated procedures.
 */
export function toPublicCase(row: Record<string, unknown>): PublicCaseRecord {
  return {
    id: Number(row.id),
    regencyId: Number(row.regencyId),
    provinceId: Number(row.provinceId),
    latitude: row.latitude as string | number,
    longitude: row.longitude as string | number,
    casesCount: Number(row.casesCount ?? 0),
    deathsCount: Number(row.deathsCount ?? 0),
    severity: String(row.severity ?? "low"),
    clinicalStatus: String(row.clinicalStatus ?? "outpatient"),
    reportDate: row.reportDate as Date | string,
    riskLevel: row.riskLevel as string | null | undefined,
  };
}
