export type TrendImageFormat = "png" | "jpeg";

export function getTrendImageFilename(format: TrendImageFormat, startDate?: string, endDate?: string, regionName?: string) {
  const safeRegion = regionName?.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const period = startDate && endDate ? `${startDate}-sampai-${endDate}` : startDate ? `sejak-${startDate}` : endDate ? `hingga-${endDate}` : "semua-periode";
  return `tren-pasien-dbd-${safeRegion ? `${safeRegion}-` : ""}${period}.${format}`;
}

export async function downloadTrendImage(element: HTMLElement, format: TrendImageFormat, filename: string) {
  const { default: html2canvas } = await import("html2canvas");
  const canvas = await html2canvas(element, { backgroundColor: "#ffffff", scale: 2, useCORS: true, logging: false });
  const mimeType = format === "png" ? "image/png" : "image/jpeg";
  const url = canvas.toDataURL(mimeType, format === "jpeg" ? 0.92 : undefined);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
}
