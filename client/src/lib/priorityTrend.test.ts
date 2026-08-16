import { describe, expect, it } from "vitest";
import { getPriorityTrendPresentation } from "./priorityTrend";

describe("priority trend presentation", () => {
  it("marks rising cases as an attention trend with a positive percentage", () => {
    expect(getPriorityTrendPresentation(27.5)).toMatchObject({
      direction: "rising",
      label: "Kasus naik",
      valueLabel: "+27.5%",
      className: expect.stringContaining("red"),
    });
  });

  it("marks falling cases as a green decreasing trend", () => {
    expect(getPriorityTrendPresentation(-40)).toMatchObject({
      direction: "falling",
      label: "Kasus turun",
      valueLabel: "-40%",
      className: expect.stringContaining("emerald"),
    });
  });

  it("keeps stable and unavailable trends distinct", () => {
    expect(getPriorityTrendPresentation(0)).toMatchObject({ direction: "stable", valueLabel: "0%" });
    expect(getPriorityTrendPresentation(null)).toMatchObject({ direction: "unavailable", valueLabel: "—" });
  });
});
