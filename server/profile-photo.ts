const MAX_PROFILE_PHOTO_BYTES = 2 * 1024 * 1024;

const imageFormats = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const;

type ProfilePhotoMimeType = keyof typeof imageFormats;

function hasSignature(bytes: Buffer, signature: number[]) {
  return signature.every((byte, index) => bytes[index] === byte);
}

function isWebp(bytes: Buffer) {
  return bytes.length >= 12
    && bytes.subarray(0, 4).toString("ascii") === "RIFF"
    && bytes.subarray(8, 12).toString("ascii") === "WEBP";
}

function hasValidImageSignature(bytes: Buffer, mimeType: ProfilePhotoMimeType) {
  if (mimeType === "image/jpeg") return hasSignature(bytes, [0xff, 0xd8, 0xff]);
  if (mimeType === "image/png") return hasSignature(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return isWebp(bytes);
}

export function parseProfilePhotoDataUrl(imageData: string) {
  const match = /^data:(image\/jpeg|image\/png|image\/webp);base64,([A-Za-z0-9+/=]+)$/.exec(imageData);
  if (!match) throw new Error("Format foto harus JPEG, PNG, atau WEBP.");

  const mimeType = match[1] as ProfilePhotoMimeType;
  const base64 = match[2];
  const bytes = Buffer.from(base64, "base64");

  if (!bytes.length || bytes.length > MAX_PROFILE_PHOTO_BYTES) {
    throw new Error("Ukuran foto maksimal 2 MB.");
  }
  if (!hasValidImageSignature(bytes, mimeType)) {
    throw new Error("Isi berkas foto tidak sesuai dengan format gambar yang dipilih.");
  }

  return { bytes, mimeType, extension: imageFormats[mimeType] };
}

export { MAX_PROFILE_PHOTO_BYTES };
