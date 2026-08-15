export const clinicalStatuses = ["outpatient", "inpatient", "recovered", "deceased"] as const;

export type ClinicalStatus = (typeof clinicalStatuses)[number];

export const clinicalStatusLabels: Record<ClinicalStatus, string> = {
  outpatient: "Rawat jalan",
  inpatient: "Rawat inap",
  recovered: "Sembuh",
  deceased: "Meninggal",
};
