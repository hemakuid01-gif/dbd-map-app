export type UserFacingError = {
  title: string;
  description: string;
  fingerprint: string;
};

type ErrorLike = {
  message?: unknown;
  data?: { code?: unknown; httpStatus?: unknown };
};

export function getUserFacingError(error: unknown, isOnline = typeof navigator === "undefined" ? true : navigator.onLine): UserFacingError {
  const value = (error ?? {}) as ErrorLike;
  const message = typeof value.message === "string" ? value.message : "";
  const code = typeof value.data?.code === "string" ? value.data.code : "";
  const httpStatus = typeof value.data?.httpStatus === "number" ? value.data.httpStatus : 0;

  if (!isOnline || /failed to fetch|networkerror|network request failed|load failed/i.test(message)) {
    return { title: "Koneksi bermasalah", description: "Periksa koneksi internet Anda, lalu coba muat ulang halaman.", fingerprint: "network" };
  }
  if (code === "FORBIDDEN" || httpStatus === 403) {
    return { title: "Akses tidak diizinkan", description: "Akun Anda tidak memiliki izin untuk membuka atau mengubah data ini.", fingerprint: "forbidden" };
  }
  if (httpStatus >= 500 || /internal server error|database tidak tersedia/i.test(message)) {
    return { title: "Layanan sedang bermasalah", description: "Permintaan belum dapat diproses. Data Anda tidak diubah; silakan coba lagi beberapa saat lagi.", fingerprint: "server" };
  }
  return { title: "Data belum dapat dimuat", description: "Terjadi kendala saat memuat data. Coba muat ulang halaman atau ulangi beberapa saat lagi.", fingerprint: "unknown" };
}
