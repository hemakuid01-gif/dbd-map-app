import { describe, expect, it } from "vitest";
import { MAX_PROFILE_PHOTO_BYTES, validateProfilePhotoFile } from "./profilePhotoValidation";

describe("validateProfilePhotoFile", () => {
  it("accepts supported profile-photo formats within the size limit", () => {
    expect(validateProfilePhotoFile({ name: "avatar.webp", type: "image/webp", size: 500_000 })).toEqual({ valid: true });
  });

  it("explains which unsupported file was rejected and lists accepted formats", () => {
    expect(validateProfilePhotoFile({ name: "cat.gif", type: "image/gif", size: 123 })).toEqual({
      valid: false,
      error: "Unggahan ditolak: “cat.gif” memiliki image/gif. Gunakan berkas JPG, PNG, atau WEBP.",
    });
  });

  it("reports the selected file size when it exceeds the maximum", () => {
    expect(validateProfilePhotoFile({ name: "besar.png", type: "image/png", size: MAX_PROFILE_PHOTO_BYTES + 524_288 })).toEqual({
      valid: false,
      error: "Unggahan ditolak: “besar.png” berukuran 2.5 MB. Batas maksimum foto profil adalah 2 MB.",
    });
  });
});
