import { REGENCY_DATA } from "./regency-data";

export const REGENCY_NAMES: Record<number, string> = Object.fromEntries(
  Object.entries(REGENCY_DATA).map(([id, data]) => [id, data.name])
);

export const getRegencyName = (regencyId: number | string): string => {
  const id = typeof regencyId === "string" ? parseInt(regencyId) : regencyId;
  return REGENCY_NAMES[id] || `Regency ${id}`;
};

export const getRegencyIdFromName = (name: string): number | null => {
  const entry = Object.entries(REGENCY_NAMES).find(([_, v]) => v === name);
  return entry ? parseInt(entry[0]) : null;
};

// Export regency data for import/export with lat/lng
export const getRegencyCoordinates = (regencyId: number) => {
  return REGENCY_DATA[regencyId] || null;
};

export const getAllRegencies = () => {
  return Object.entries(REGENCY_DATA).map(([id, data]) => ({
    id: parseInt(id),
    name: data.name,
    latitude: data.latitude,
    longitude: data.longitude,
  }));
};
