import { describe, expect, it } from "vitest";
import { choroplethLegendItems, severityLegendItems } from "./mapLegend";

describe("map legend definitions", () => {
  it("mencakup seluruh tingkat marker kasus", () => {
    expect(severityLegendItems.map((item) => item.value)).toEqual(["low", "medium", "high", "critical"]);
  });

  it("mencerminkan lima rentang warna choropleth GeoJSON", () => {
    expect(choroplethLegendItems).toHaveLength(5);
    expect(choroplethLegendItems[0]?.description).toContain("0 pasien");
    expect(choroplethLegendItems.at(-1)?.description).toContain(">20 pasien");
  });
});
