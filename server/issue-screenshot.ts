const MAX_ISSUE_SCREENSHOT_BYTES = 2 * 1024 * 1024;

const formats = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const;

type ScreenshotMimeType = keyof typeof formats;

function hasSignature(bytes: Buffer, signature: number[]) {
  return signature.every((byte, index) => bytes[index] === byte);
}

function hasValidSignature(bytes: Buffer, mimeType: ScreenshotMimeType) {
  if (mimeType === "image/jpeg") return hasSignature(bytes, [0xff, 0xd8, 0xff]);
  if (mimeType === "image/png") return hasSignature(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return bytes.length >= 12 && bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP";
}

export function parseIssueScreenshotDataUrl(imageData: string) {
  const match = /^data:(image\/jpeg|image\/png|image\/webp);base64,([A-Za-z0-9+/=]+)$/.exec(imageData);
  if (!match) throw new Error("Tangkapan layar harus berupa JPEG, PNG, atau WEBP.");

  const mimeType = match[1] as ScreenshotMimeType;
  const bytes = Buffer.from(match[2], "base64");
  if (!bytes.length || bytes.length > MAX_ISSUE_SCREENSHOT_BYTES) {
    throw new Error("Ukuran tangkapan layar maksimal 2 MB.");
  }
  if (!hasValidSignature(bytes, mimeType)) {
    throw new Error("Isi berkas tidak sesuai dengan format tangkapan layar yang dipilih.");
  }

  return { bytes, mimeType, extension: formats[mimeType] };
}

export { MAX_ISSUE_SCREENSHOT_BYTES };
