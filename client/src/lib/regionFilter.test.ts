import { describe, expect, it } from "vitest";
import { getRegionFilterLabel } from "./regionFilter";

describe("region filter label", () => {
  it("memprioritaskan label kota atau kabupaten", () => {
    expect(getRegionFilterLabel("Jawa Tengah", "Jepara")).toBe("Wilayah: Jepara");
  });

  it("menjelaskan saat tidak ada wilayah dipilih", () => {
    expect(getRegionFilterLabel()).toBe("Wilayah: seluruh lokasi");
  });
});
