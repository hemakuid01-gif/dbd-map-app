import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { Building2, CheckCircle2, Clock3, FilePlus2, ShieldCheck, UsersRound, XCircle } from "lucide-react";
import { Link } from "wouter";
import { useState } from "react";
import { toast } from "sonner";

type PendingDecision = { id: number; name: string | null; email: string | null; approve: boolean };

function formatDate(value: Date | string) {
  return new Date(value).toLocaleDateString("id-ID", { dateStyle: "medium" });
}

export default function FacilityPortalPage() {
  const { user } = useAuth();
  const isDinkesAdmin = user?.role === "admin" && user.organizationRole === "dinkes_admin";
  const facilityQuery = trpc.auth.myFacility.useQuery(undefined, { enabled: !isDinkesAdmin });
  const casesQuery = trpc.cases.managementList.useQuery({ limit: 8, offset: 0 }, { enabled: !isDinkesAdmin });
  const utils = trpc.useUtils();
  const [pendingDecision, setPendingDecision] = useState<PendingDecision | null>(null);
  const isFacilityAdmin = user?.organizationRole === "facility_admin";
  const pendingStaffQuery = trpc.auth.pendingFacilityStaff.useQuery(undefined, { enabled: isFacilityAdmin, refetchInterval: 30000, refetchIntervalInBackground: false });
  const pendingStaff = pendingStaffQuery.data ?? [];
  const setStaffApproval = trpc.auth.setFacilityStaffApproval.useMutation({
    onSuccess: async (_, variables) => {
      setPendingDecision(null);
      toast.success(variables.approve ? "Pendaftaran petugas disetujui. Akun kini dapat masuk." : "Pendaftaran petugas ditolak.");
      await Promise.all([utils.auth.pendingFacilityStaff.invalidate(), utils.auth.staffMembers.invalidate()]);
    },
    onError: (error) => toast.error(error.message || "Keputusan pendaftaran belum dapat disimpan."),
  });

  if (isDinkesAdmin) {
    return <DashboardLayout><Card className="p-6"><h1 className="text-xl font-bold">Portal fasilitas</h1><p className="mt-2 text-muted-foreground">Gunakan Dashboard Admin untuk pengawasan lintas fasilitas.</p></Card></DashboardLayout>;
  }

  const facility = facilityQuery.data;
  const recentCases = casesQuery.data?.items ?? [];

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

        {isFacilityAdmin ? <Card className="overflow-hidden border-amber-200/80"><CardHeader className="border-b bg-amber-50/70"><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><CardTitle className="flex items-center gap-2 text-lg"><Clock3 className="h-5 w-5 text-amber-700" /> Pendaftaran Petugas Menunggu</CardTitle><CardDescription className="mt-1">Setujui atau tolak pendaftaran baru tanpa membuka halaman Kelola Petugas.</CardDescription></div><Badge className="w-fit bg-amber-500 text-white hover:bg-amber-500">{pendingStaffQuery.isLoading ? "Memuat…" : `${pendingStaff.length} menunggu`}</Badge></div></CardHeader><CardContent className="p-0">{pendingStaffQuery.isLoading ? <div className="space-y-3 p-4">{[1, 2].map((item) => <Skeleton key={item} className="h-16 w-full" />)}</div> : pendingStaff.length === 0 ? <div className="px-5 py-6 text-sm text-muted-foreground">Tidak ada pendaftaran petugas yang menunggu keputusan Anda.</div> : <div className="divide-y">{pendingStaff.slice(0, 3).map((member) => <div key={member.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><p className="font-medium">{member.name || "Tanpa nama"}</p><p className="truncate text-sm text-muted-foreground">{member.email || "—"}</p><p className="mt-1 text-xs text-muted-foreground">Mendaftar {formatDate(member.createdAt)}</p></div><div className="flex flex-wrap gap-2"><Button type="button" size="sm" variant="outline" className="border-destructive/40 text-destructive hover:bg-destructive/10" disabled={setStaffApproval.isPending} onClick={() => setPendingDecision({ id: member.id, name: member.name, email: member.email, approve: false })}><XCircle className="mr-1 h-4 w-4" /> Tolak</Button><Button type="button" size="sm" className="bg-emerald-600 text-white hover:bg-emerald-500" disabled={setStaffApproval.isPending} onClick={() => setStaffApproval.mutate({ staffId: member.id, approve: true })}><CheckCircle2 className="mr-1 h-4 w-4" /> Setujui</Button></div></div>)}{pendingStaff.length > 3 ? <div className="px-5 py-3 text-sm"><Link href="/facility/staff" className="font-medium text-teal-700 hover:underline">Lihat seluruh {pendingStaff.length} pendaftaran petugas →</Link></div> : null}</div>}</CardContent></Card> : null}

        <Card>
          <CardHeader><CardTitle>Laporan Terbaru</CardTitle><CardDescription>{isFacilityAdmin ? "Laporan pasien yang dicatat oleh tim fasilitas." : "Laporan pasien yang Anda catat."}</CardDescription></CardHeader>
          <CardContent>
            {casesQuery.isLoading ? <div className="space-y-3">{[1, 2, 3].map((item) => <Skeleton key={item} className="h-12 w-full" />)}</div> : recentCases.length === 0 ? <p className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">Belum ada laporan pasien yang dapat ditampilkan.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-sm"><thead className="border-b text-left text-muted-foreground"><tr><th className="pb-3">Pasien</th><th className="pb-3">Tanggal laporan</th><th className="pb-3">Status klinis</th><th className="pb-3">Kecamatan</th></tr></thead><tbody>{recentCases.map((item) => <tr key={item.id} className="border-b last:border-0"><td className="py-3 font-medium">{item.patientName || "Pasien tanpa nama"}</td><td className="py-3">{formatDate(item.reportDate)}</td><td className="py-3"><Badge variant="outline">{item.clinicalStatus}</Badge></td><td className="py-3">{item.regencyName || "—"}</td></tr>)}</tbody></table></div>}
          </CardContent>
        </Card>
      </div>
      <AlertDialog open={Boolean(pendingDecision)} onOpenChange={(open) => !open && setPendingDecision(null)}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Tolak pendaftaran petugas?</AlertDialogTitle><AlertDialogDescription>{pendingDecision?.name ? `Pendaftaran ${pendingDecision.name} akan ditolak dan akun belum dapat digunakan.` : "Pendaftaran petugas akan ditolak dan akun belum dapat digunakan."}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel disabled={setStaffApproval.isPending}>Batal</AlertDialogCancel><AlertDialogAction disabled={setStaffApproval.isPending} onClick={(event) => { event.preventDefault(); if (pendingDecision) setStaffApproval.mutate({ staffId: pendingDecision.id, approve: false }); }} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">{setStaffApproval.isPending ? "Menyimpan…" : "Ya, tolak"}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    </DashboardLayout>
  );
}
