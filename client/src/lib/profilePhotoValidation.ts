export const MAX_PROFILE_PHOTO_BYTES = 2 * 1024 * 1024;

const acceptedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

function formatMegabytes(bytes: number) {
  return (bytes / (1024 * 1024)).toFixed(1).replace(".0", "");
}

export function validateProfilePhotoFile(file: Pick<File, "name" | "type" | "size">) {
  if (!acceptedTypes.has(file.type)) {
    const detectedType = file.type || "format tidak terdeteksi";
    return {
      valid: false as const,
      error: `Unggahan ditolak: “${file.name}” memiliki ${detectedType}. Gunakan berkas JPG, PNG, atau WEBP.`,
    };
  }

  if (file.size > MAX_PROFILE_PHOTO_BYTES) {
    return {
      valid: false as const,
      error: `Unggahan ditolak: “${file.name}” berukuran ${formatMegabytes(file.size)} MB. Batas maksimum foto profil adalah 2 MB.`,
    };
  }

  return { valid: true as const };
}
