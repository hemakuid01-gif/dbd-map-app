export const severityLegendItems = [
  { value: "low", label: "Rendah", description: "Penanda kasus dengan tingkat rendah", colorClass: "bg-emerald-500" },
  { value: "medium", label: "Sedang", description: "Penanda kasus dengan tingkat sedang", colorClass: "bg-amber-400" },
  { value: "high", label: "Tinggi", description: "Penanda kasus dengan tingkat tinggi", colorClass: "bg-red-500" },
  { value: "critical", label: "Kritis", description: "Penanda kasus dengan tingkat kritis", colorClass: "bg-red-900" },
] as const;

export const choroplethLegendItems = [
  { label: "Belum ada laporan", description: "0 pasien tercatat", colorClass: "bg-[#90EE90]" },
  { label: "Rendah", description: "1–5 pasien", colorClass: "bg-[#7CB342]" },
  { label: "Sedang", description: "6–10 pasien", colorClass: "bg-[#FDD835]" },
  { label: "Tinggi", description: "11–20 pasien", colorClass: "bg-[#FB8C00]" },
  { label: "Sangat tinggi", description: ">20 pasien", colorClass: "bg-[#E53935]" },
] as const;
