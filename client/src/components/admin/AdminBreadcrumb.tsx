import { ChevronRight, Home } from "lucide-react";
import { useLocation } from "wouter";

export type BreadcrumbItem = {
  label: string;
  path?: string;
};

const adminRouteLabels: Record<string, string> = {
  "/admin": "Dashboard",
  "/admin/report": "Catat Pasien Baru",
  "/admin/approvals": "Persetujuan Akun",
  "/admin/users": "Manajemen Pengguna",
  "/admin/activity": "Riwayat Aktivitas",
  "/admin/account": "Pengaturan Akun",
  "/account": "Profil & Keamanan",
  "/facility": "Portal Fasilitas",
  "/facility/report": "Catat Pasien DBD",
  "/facility/staff": "Kelola Petugas",
};

export function getAdminBreadcrumbItems(location: string): BreadcrumbItem[] {
  const currentLabel = adminRouteLabels[location] ?? "Halaman Admin";
  const isFacilityRoute = location.startsWith("/facility");
  const isSharedAccountRoute = location === "/account";
  return [
    { label: "Beranda", path: "/" },
    { label: isSharedAccountRoute ? "Akun Saya" : isFacilityRoute ? "Fasilitas Kesehatan" : "Admin Dinkes", path: isSharedAccountRoute ? undefined : isFacilityRoute ? "/facility" : "/admin" },
    { label: currentLabel },
  ];
}

export default function AdminBreadcrumb() {
  const [location, setLocation] = useLocation();
  const items = getAdminBreadcrumbItems(location);

  return (
    <nav aria-label="Breadcrumb" className="flex min-h-7 items-center overflow-x-auto pb-1 text-sm">
      <ol className="flex min-w-max items-center gap-1.5 text-muted-foreground">
        {items.map((item, index) => {
          const isCurrent = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="flex items-center gap-1.5">
              {index > 0 ? <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 text-muted-foreground/70" /> : null}
              {isCurrent || !item.path ? (
                <span aria-current="page" className="font-medium text-foreground">{item.label}</span>
              ) : (
                <button
                  type="button"
                  onClick={() => setLocation(item.path!)}
                  className="inline-flex items-center gap-1 rounded-sm transition-colors hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {index === 0 ? <Home className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                  {item.label}
                </button>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
