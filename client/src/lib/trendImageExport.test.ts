import { describe, expect, it } from "vitest";
import { getTrendImageFilename } from "./trendImageExport";

describe("trend image export", () => {
  it("membuat nama file yang memuat format, wilayah, dan periode", () => {
    expect(getTrendImageFilename("png", "2026-08-01", "2026-08-31", "Jepara Kota")).toBe("tren-pasien-dbd-jepara-kota-2026-08-01-sampai-2026-08-31.png");
  });

  it("menggunakan semua-periode saat rentang tidak dipilih", () => {
    expect(getTrendImageFilename("jpeg")).toBe("tren-pasien-dbd-semua-periode.jpeg");
  });
});
