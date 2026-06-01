export const REGENCY_NAMES: Record<number, string> = {
  1: "Mayong",
  2: "Pecangaan",
  3: "Welahan",
  4: "Jepara",
  5: "Keling",
  6: "Karimunjawa",
  7: "Tahunan",
  8: "Batang",
  9: "Donorojo",
  10: "Nalumsari",
  11: "Mlonggo",
  12: "Bangsri",
  13: "Kalinyamatan",
};

export const getRegencyName = (regencyId: number | string): string => {
  const id = typeof regencyId === "string" ? parseInt(regencyId) : regencyId;
  return REGENCY_NAMES[id] || `Regency ${id}`;
};

export const getRegencyIdFromName = (name: string): number | null => {
  const entry = Object.entries(REGENCY_NAMES).find(([_, v]) => v === name);
  return entry ? parseInt(entry[0]) : null;
};
