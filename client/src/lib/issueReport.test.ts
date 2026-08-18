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
});
