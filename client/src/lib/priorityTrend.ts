export type PriorityTrendDirection = "rising" | "falling" | "stable" | "unavailable";

export type PriorityTrendPresentation = {
  direction: PriorityTrendDirection;
  label: string;
  valueLabel: string;
  className: string;
};

/**
 * Produces a readable, non-colour-only description of a month-over-month
 * patient trend. Positive growth is intentionally red because it requires
 * attention, while negative growth is green because reported cases decreased.
 */
export function getPriorityTrendPresentation(growthPercent: number | null): PriorityTrendPresentation {
  if (growthPercent === null) {
    return {
      direction: "unavailable",
      label: "Belum ada pembanding",
      valueLabel: "—",
      className: "border-slate-200 bg-slate-50 text-slate-700",
    };
  }

  if (growthPercent > 0) {
    return {
      direction: "rising",
      label: "Kasus naik",
      valueLabel: `+${growthPercent}%`,
      className: "border-red-200 bg-red-50 text-red-700",
    };
  }

  if (growthPercent < 0) {
    return {
      direction: "falling",
      label: "Kasus turun",
      valueLabel: `${growthPercent}%`,
      className: "border-emerald-200 bg-emerald-50 text-emerald-700",
    };
  }

  return {
    direction: "stable",
    label: "Kasus tetap",
    valueLabel: "0%",
    className: "border-slate-200 bg-slate-50 text-slate-700",
  };
}
