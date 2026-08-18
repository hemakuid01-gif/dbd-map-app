import { describe, expect, it } from "vitest";
import { buildIssueReportContent, sanitizeIssueDescription } from "./_core/systemRouter";

describe("sanitizeIssueDescription", () => {
  it("memadatkan teks dan menyamarkan email serta nomor panjang", () => {
    expect(sanitizeIssueDescription("  Peta gagal. hubungi petugas@contoh.id atau 0812-3456-7890  ")).toBe(
      "Peta gagal. hubungi [email disamarkan] atau [nomor disamarkan]"
    );
  });

  it("tidak mengirim keterangan kosong", () => {
    expect(sanitizeIssueDescription("   ")).toBeUndefined();
  });

  it("menyertakan tautan lampiran tanpa memasukkan data berkas ke notifikasi", () => {
    const content = buildIssueReportContent({
      page: "/map",
      category: "UI Error",
      description: "Tampilan peta kosong",
      screenshotUrl: "/manus-storage/issue-reports/example.png",
    }, new Date("2026-08-18T00:00:00.000Z"));
    expect(content).toContain("Lampiran tangkapan layar: /manus-storage/issue-reports/example.png");
    expect(content).not.toContain("data:image");
  });
});
