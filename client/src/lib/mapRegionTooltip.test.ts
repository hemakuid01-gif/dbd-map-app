import { describe, expect, it } from "vitest";
import { buildRegionTooltipContent, getRegionCaseLabel } from "./mapRegionTooltip";

describe("map region tooltip", () => {
  it("menjelaskan wilayah tanpa laporan secara spesifik", () => {
    expect(getRegionCaseLabel(0)).toBe("Belum ada pasien DBD tercatat");
  });

  it("menampilkan jumlah kasus dan mengamankan nama wilayah pada konten tooltip", () => {
    const content = buildRegionTooltipContent("<Wilayah>", 12);
    expect(content).toContain("12 pasien DBD tercatat");
    expect(content).toContain("&lt;Wilayah&gt;");
    expect(content).not.toContain("<Wilayah>");
  });
});
