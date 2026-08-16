import { describe, expect, it } from "vitest";
import { getAdminBreadcrumbItems } from "./AdminBreadcrumb";

describe("getAdminBreadcrumbItems", () => {
  it("maps each registered admin route to a clear current-page label", () => {
    expect(getAdminBreadcrumbItems("/admin/approvals")).toEqual([
      { label: "Beranda", path: "/" },
      { label: "Admin Dinkes", path: "/admin" },
      { label: "Persetujuan Akun" },
    ]);
  });

  it("keeps a useful fallback label for an unrecognized admin route", () => {
    expect(getAdminBreadcrumbItems("/admin/unknown").at(-1)).toEqual({ label: "Halaman Admin" });
  });

  it("uses the correct context for shared profile and facility management routes", () => {
    expect(getAdminBreadcrumbItems("/account")).toEqual([
      { label: "Beranda", path: "/" },
      { label: "Akun Saya" },
      { label: "Profil & Keamanan" },
    ]);
    expect(getAdminBreadcrumbItems("/facility/staff")).toEqual([
      { label: "Beranda", path: "/" },
      { label: "Fasilitas Kesehatan", path: "/facility" },
      { label: "Kelola Petugas" },
    ]);
  });
});
