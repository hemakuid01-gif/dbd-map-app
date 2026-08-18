import { describe, expect, it } from "vitest";
import { sanitizeIssueDescription } from "./_core/systemRouter";

describe("sanitizeIssueDescription", () => {
  it("memadatkan teks dan menyamarkan email serta nomor panjang", () => {
    expect(sanitizeIssueDescription("  Peta gagal. hubungi petugas@contoh.id atau 0812-3456-7890  ")).toBe(
      "Peta gagal. hubungi [email disamarkan] atau [nomor disamarkan]"
    );
  });

  it("tidak mengirim keterangan kosong", () => {
    expect(sanitizeIssueDescription("   ")).toBeUndefined();
  });
});
