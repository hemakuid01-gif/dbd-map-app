import { describe, expect, it } from "vitest";
import { parseProfilePhotoDataUrl } from "./profile-photo";

function toDataUrl(mimeType: string, bytes: number[]) {
  return `data:${mimeType};base64,${Buffer.from(bytes).toString("base64")}`;
}

describe("parseProfilePhotoDataUrl", () => {
  it("accepts a JPEG payload with a valid file signature", () => {
    const photo = parseProfilePhotoDataUrl(toDataUrl("image/jpeg", [0xff, 0xd8, 0xff, 0xe0, 0x00]));
    expect(photo.mimeType).toBe("image/jpeg");
    expect(photo.extension).toBe("jpg");
  });

  it("rejects a payload whose claimed type does not match its image bytes", () => {
    expect(() => parseProfilePhotoDataUrl(toDataUrl("image/png", [0xff, 0xd8, 0xff, 0xe0]))).toThrow(
      "Isi berkas foto tidak sesuai"
    );
  });

  it("rejects unsupported image types", () => {
    expect(() => parseProfilePhotoDataUrl("data:image/gif;base64,R0lGODlh")).toThrow("Format foto harus");
  });
});
