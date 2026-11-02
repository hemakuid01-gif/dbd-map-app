import DashboardLayout from "@/components/DashboardLayout";
import { AccountPagination } from "@/components/admin/AccountPagination";
import { AccountTableSkeleton } from "@/components/admin/AccountTableSkeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { ClipboardList, FilterX, History, Search, ShieldCheck } from "lucide-react";
import { useState } from "react";

const PAGE_SIZE = 10;
const ACTIONS = {
  admin_approve_user: { label: "Menyetujui akun", className: "bg-emerald-500 text-white hover:bg-emerald-500" },
  admin_reject_user: { label: "Menolak pendaftaran", className: "bg-red-500 text-white hover:bg-red-500" },
  admin_delete_user: { label: "Menghapus akun", className: "bg-red-700 text-white hover:bg-red-700" },
  admin_update_user: { label: "Mengubah akun", className: "bg-blue-600 text-white hover:bg-blue-600" },
  admin_reset_password: { label: "Reset password", className: "bg-violet-600 text-white hover:bg-violet-600" },
  login_failed_not_found: { label: "Login gagal: akun tidak dikenal", className: "bg-orange-600 text-white hover:bg-orange-600" },
  login_failed_wrong_password: { label: "Login gagal: kata sandi salah", className: "bg-orange-700 text-white hover:bg-orange-700" },
  login_rate_limited: { label: "Rate limiting login", className: "bg-red-800 text-white hover:bg-red-800" },
} as const;
type ActivityAction = keyof typeof ACTIONS;

function formatDate(value: Date | string) {
  return new Date(value).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "medium" });
}

export default function AdminActivityHistoryPage() {
  const { user } = useAuth();
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState<"all" | ActivityAction>("all");
  const action = actionFilter === "all" ? undefined : actionFilter;
  const historyQuery = trpc.admin.accountOperations.activityHistory.useQuery({ limit: PAGE_SIZE, offset: page * PAGE_SIZE, search: search || undefined, action }, { enabled: user?.role === "admin" && user.organizationRole === "dinkes_admin", refetchInterval: 30000, refetchIntervalInBackground: false });

  if (user?.role !== "admin" || user.organizationRole !== "dinkes_admin") return <DashboardLayout><Card className="p-8"><h1 className="text-2xl font-bold">Akses Ditolak</h1><p className="mt-2 text-muted-foreground">Halaman riwayat aktivitas hanya tersedia untuk Admin Dinkes.</p></Card></DashboardLayout>;

  const items = historyQuery.data?.items ?? [];
  const total = historyQuery.data?.total ?? 0;
  const isLoading = historyQuery.isLoading || historyQuery.isFetching;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <section className="rounded-2xl border border-teal-500/20 bg-gradient-to-br from-teal-950 via-slate-900 to-slate-950 px-6 py-7 text-white shadow-xl sm:px-8"><div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="mb-3 flex items-center gap-2 text-sm font-medium text-teal-300"><ShieldCheck className="h-4 w-4" /> Audit Administrasi</p><h1 className="text-3xl font-bold tracking-tight">Riwayat Aktivitas Admin</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">Telusuri pelaku, waktu, dan sasaran dari setiap keputusan persetujuan, penolakan, pembaruan, atau penghapusan akun.</p></div><div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3"><p className="text-xs text-slate-300">Aktivitas tercatat</p><p className="mt-1 text-3xl font-bold">{total}</p></div></div></section>
        <Card className="overflow-hidden"><div className="border-b px-5 py-4"><div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between"><div className="flex items-center gap-2"><History className="h-5 w-5 text-teal-600" /><div><h2 className="font-semibold">Audit Trail Administrasi Akun</h2><p className="text-sm text-muted-foreground">Data diperbarui otomatis setiap 30 detik.</p></div></div><div className="flex flex-col gap-2 sm:flex-row"><div className="relative sm:w-64"><Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(0); }} placeholder="Cari pelaku atau sasaran..." className="pl-9" /></div><Select value={actionFilter} onValueChange={(value) => { setActionFilter(value as "all" | ActivityAction); setPage(0); }}><SelectTrigger className="w-full sm:w-52"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Semua aktivitas</SelectItem>{Object.entries(ACTIONS).map(([value, config]) => <SelectItem key={value} value={value}>{config.label}</SelectItem>)}</SelectContent></Select>{(search || actionFilter !== "all") && <Button variant="ghost" size="icon" aria-label="Hapus filter" onClick={() => { setSearch(""); setActionFilter("all"); setPage(0); }}><FilterX className="h-4 w-4" /></Button>}</div></div></div>
          {isLoading ? <div className="p-4"><AccountTableSkeleton columns={4} /></div> : total === 0 ? <div className="flex min-h-56 flex-col items-center justify-center px-6 text-center"><ClipboardList className="mb-3 h-10 w-10 text-muted-foreground" /><h3 className="font-semibold">Belum ada aktivitas yang sesuai</h3><p className="mt-1 text-sm text-muted-foreground">Keputusan dan perubahan akun oleh admin akan tercatat di halaman ini.</p></div> : <div className="overflow-x-auto"><table className="w-full min-w-[840px] text-sm"><thead className="bg-muted/50 text-left"><tr><th className="px-5 py-3 font-medium">Waktu</th><th className="px-5 py-3 font-medium">Pelaku Admin</th><th className="px-5 py-3 font-medium">Aktivitas</th><th className="px-5 py-3 font-medium">Sasaran / Detail</th></tr></thead><tbody>{items.map((item) => { const config = ACTIONS[item.action as ActivityAction]; return <tr key={item.id} className="border-t transition-colors hover:bg-muted/30"><td className="px-5 py-4 text-muted-foreground">{formatDate(item.createdAt)}</td><td className="px-5 py-4"><p className="font-medium">{item.actorEmail}</p><p className="mt-0.5 text-xs text-muted-foreground">IP: {item.ipAddress || "Tidak tersedia"}</p></td><td className="px-5 py-4"><Badge className={config?.className || "bg-slate-600 text-white"}>{config?.label || item.action}</Badge></td><td className="px-5 py-4 text-muted-foreground">{item.details || "Tidak ada detail tambahan"}</td></tr>; })}</tbody></table></div>}
          {!isLoading && <AccountPagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />}
        </Card>
      </div>
    </DashboardLayout>
  );
}
