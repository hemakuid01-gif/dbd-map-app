import { describe, expect, it } from "vitest";
import { parseIssueScreenshotDataUrl } from "./issue-screenshot";

describe("parseIssueScreenshotDataUrl", () => {
  it("menerima PNG dengan signature yang benar", () => {
    const bytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const result = parseIssueScreenshotDataUrl(`data:image/png;base64,${bytes.toString("base64")}`);
    expect(result).toMatchObject({ mimeType: "image/png", extension: "png" });
  });

  it("menolak isi yang tidak sesuai dengan format gambar", () => {
    expect(() => parseIssueScreenshotDataUrl("data:image/png;base64,YmFkanBheWxvYWQ=")).toThrow("Isi berkas");
  });
});
