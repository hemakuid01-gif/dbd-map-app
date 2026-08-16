import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { Building2, FilePlus2, ShieldCheck, UsersRound } from "lucide-react";
import { Link } from "wouter";

function formatDate(value: Date | string) {
  return new Date(value).toLocaleDateString("id-ID", { dateStyle: "medium" });
}

export default function FacilityPortalPage() {
  const { user } = useAuth();
  const facilityQuery = trpc.auth.myFacility.useQuery(undefined, { enabled: user?.role !== "admin" });
  const casesQuery = trpc.cases.managementList.useQuery({ limit: 8, offset: 0 }, { enabled: user?.role !== "admin" });

  if (user?.role === "admin") {
    return <DashboardLayout><Card className="p-6"><h1 className="text-xl font-bold">Portal fasilitas</h1><p className="mt-2 text-muted-foreground">Gunakan Dashboard Admin untuk pengawasan lintas fasilitas.</p></Card></DashboardLayout>;
  }

  const facility = facilityQuery.data;
  const recentCases = casesQuery.data?.items ?? [];
  const isFacilityAdmin = user?.organizationRole === "facility_admin";

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-6xl space-y-6">
        <section className="rounded-2xl border border-teal-500/20 bg-gradient-to-br from-teal-950 via-slate-900 to-slate-950 px-6 py-7 text-white shadow-xl sm:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="mb-3 flex items-center gap-2 text-sm font-medium text-teal-300"><Building2 className="h-4 w-4" /> Portal Pelaporan Fasilitas</p>
              {facilityQuery.isLoading ? <Skeleton className="h-9 w-64 bg-white/15" /> : <h1 className="text-3xl font-bold tracking-tight">{facility?.name || "Fasilitas kesehatan"}</h1>}
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">Kelola laporan pasien DBD yang dibuat dari fasilitas Anda. Data pasien fasilitas lain tidak dapat diakses dari portal ini.</p>
            </div>
            <Badge className="w-fit border border-teal-300/30 bg-teal-400/15 text-teal-100 hover:bg-teal-400/15">{isFacilityAdmin ? "Admin Utama" : "Petugas Pelapor"}</Badge>
          </div>
        </section>

        <div className="grid gap-4 md:grid-cols-3">
          <Card><CardHeader className="pb-2"><CardDescription>Laporan yang dapat diakses</CardDescription><CardTitle className="text-3xl">{casesQuery.data?.total ?? "—"}</CardTitle></CardHeader><CardContent className="text-sm text-muted-foreground">{isFacilityAdmin ? "Seluruh laporan fasilitas" : "Laporan yang Anda buat"}</CardContent></Card>
          <Card><CardHeader className="pb-2"><CardDescription>Peran saat ini</CardDescription><CardTitle className="text-xl">{isFacilityAdmin ? "Admin Utama" : "Petugas"}</CardTitle></CardHeader><CardContent className="text-sm text-muted-foreground">{isFacilityAdmin ? "Kelola petugas dan laporan fasilitas." : "Catat dan perbarui laporan Anda."}</CardContent></Card>
          <Card><CardHeader className="pb-2"><CardDescription>Status akses</CardDescription><CardTitle className="flex items-center gap-2 text-xl text-emerald-700"><ShieldCheck className="h-5 w-5" /> Aktif</CardTitle></CardHeader><CardContent className="text-sm text-muted-foreground">Terhubung ke fasilitas terdaftar.</CardContent></Card>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link href="/facility/report"><Button className="gap-2"><FilePlus2 className="h-4 w-4" /> Catat Pasien DBD</Button></Link>
          {isFacilityAdmin ? <Link href="/facility/staff"><Button variant="outline" className="gap-2"><UsersRound className="h-4 w-4" /> Kelola Petugas</Button></Link> : null}
        </div>

        <Card>
          <CardHeader><CardTitle>Laporan Terbaru</CardTitle><CardDescription>{isFacilityAdmin ? "Laporan pasien yang dicatat oleh tim fasilitas." : "Laporan pasien yang Anda catat."}</CardDescription></CardHeader>
          <CardContent>
            {casesQuery.isLoading ? <div className="space-y-3">{[1, 2, 3].map((item) => <Skeleton key={item} className="h-12 w-full" />)}</div> : recentCases.length === 0 ? <p className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">Belum ada laporan pasien yang dapat ditampilkan.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-sm"><thead className="border-b text-left text-muted-foreground"><tr><th className="pb-3">Pasien</th><th className="pb-3">Tanggal laporan</th><th className="pb-3">Status klinis</th><th className="pb-3">Kecamatan</th></tr></thead><tbody>{recentCases.map((item) => <tr key={item.id} className="border-b last:border-0"><td className="py-3 font-medium">{item.patientName || "Pasien tanpa nama"}</td><td className="py-3">{formatDate(item.reportDate)}</td><td className="py-3"><Badge variant="outline">{item.clinicalStatus}</Badge></td><td className="py-3">{item.regencyName || "—"}</td></tr>)}</tbody></table></div>}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
