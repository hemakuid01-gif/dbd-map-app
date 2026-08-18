import { describe, expect, it } from "vitest";
import { buildIssueReportInput } from "./issueReport";

describe("buildIssueReportInput", () => {
  it("mengirim halaman dan kategori aman tanpa stack atau pesan error", () => {
    const input = buildIssueReportInput("/facility/staff", new TypeError("detail internal tidak dikirim"));
    expect(input).toEqual({ page: "/facility/staff", category: "TypeError" });
  });

  it("mengganti alamat halaman yang tidak aman", () => {
    expect(buildIssueReportInput("https://contoh.test", null)).toEqual({ page: "/", category: "UI Error" });
  });

  it("menyertakan keterangan pengguna yang sudah dipadatkan bila diisi", () => {
    expect(buildIssueReportInput("/map", null, "  pencarian   lokasi  tidak muncul ")).toEqual({
      page: "/map",
      category: "UI Error",
      description: "pencarian lokasi tidak muncul",
    });
  });

  it("menyertakan lampiran gambar opsional tanpa menambah detail error", () => {
    expect(buildIssueReportInput("/map", new Error("rahasia internal"), undefined, "data:image/png;base64,c2NyZWVuc2hvdA==")).toEqual({
      page: "/map",
      category: "Error",
      screenshot: "data:image/png;base64,c2NyZWVuc2hvdA==",
    });
  });
});
