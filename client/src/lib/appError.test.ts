import { describe, expect, it } from "vitest";
import { getUserFacingError } from "./appError";

describe("getUserFacingError", () => {
  it("memberi panduan koneksi yang jelas ketika jaringan gagal", () => {
    expect(getUserFacingError(new Error("Failed to fetch"), true)).toMatchObject({ title: "Koneksi bermasalah", fingerprint: "network" });
  });

  it("menjelaskan penolakan izin tanpa membocorkan detail server", () => {
    expect(getUserFacingError({ message: "FORBIDDEN", data: { code: "FORBIDDEN", httpStatus: 403 } }, true)).toMatchObject({ title: "Akses tidak diizinkan", fingerprint: "forbidden" });
  });

  it("menjelaskan gangguan server dengan tindakan yang aman", () => {
    expect(getUserFacingError({ message: "Internal Server Error", data: { httpStatus: 500 } }, true)).toMatchObject({ title: "Layanan sedang bermasalah", fingerprint: "server" });
  });
});
