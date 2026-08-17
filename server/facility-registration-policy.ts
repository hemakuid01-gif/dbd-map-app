export type FacilityRegistrationRole = "facility_admin" | "facility_staff";

export function getFacilityRegistrationPolicy(role: FacilityRegistrationRole, facilityHasAdmin: boolean) {
  if (role === "facility_admin") {
    if (facilityHasAdmin) {
      return { allowed: false, isApproved: false, isActive: false, message: "Fasilitas ini sudah memiliki Admin Utama. Daftarkan diri sebagai petugas atau hubungi Admin Utama fasilitas." } as const;
    }
    return { allowed: true, isApproved: false, isActive: true, message: "Pendaftaran Admin Utama berhasil. Akun akan aktif setelah disetujui Admin Dinkes." } as const;
  }

  if (!facilityHasAdmin) {
    return { allowed: false, isApproved: false, isActive: false, message: "Fasilitas ini belum memiliki Admin Utama aktif. Daftarkan penanggung jawab fasilitas terlebih dahulu." } as const;
  }
  return { allowed: true, isApproved: false, isActive: true, message: "Pendaftaran petugas berhasil. Akun menunggu persetujuan Admin Utama fasilitas." } as const;
}
