import DashboardLayout from "@/components/DashboardLayout";
import { AccountPagination } from "@/components/admin/AccountPagination";
import { AccountTableSkeleton } from "@/components/admin/AccountTableSkeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { downloadCsv } from "@/lib/downloadCsv";
import { downloadFormattedWorkbook } from "@/lib/downloadExcel";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { CheckCircle2, CircleAlert, Clock3, Download, Eye, FileSpreadsheet, FilterX, Loader2, Search, ShieldCheck, UserCheck, XCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const PAGE_SIZE = 10;
const ACCOUNT_TYPE_LABEL: Record<"puskesmas" | "rs_fasyankes" | "dinkes_operator", string> = {
  puskesmas: "Puskesmas",
  rs_fasyankes: "RS / Fasyankes",
  dinkes_operator: "Operator Dinkes",
};
type AccountType = keyof typeof ACCOUNT_TYPE_LABEL;
type PendingAccount = {
  id: number;
  name: string | null;
  email: string | null;
  role: "user" | "admin";
  accountType: AccountType;
  createdAt: Date;
  isApproved: boolean;
};

function formatDate(value: Date | string | null | undefined) {
  return value ? new Date(value).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "—";
}

export default function AccountApprovalsPage() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [accountTypeFilter, setAccountTypeFilter] = useState<"all" | AccountType>("all");
  const [selectedAccount, setSelectedAccount] = useState<PendingAccount | null>(null);
  const accountType = accountTypeFilter === "all" ? undefined : accountTypeFilter;

  const pendingQuery = trpc.auth.pendingAccounts.useQuery({
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
    search: search || undefined,
    accountType,
  }, { enabled: user?.role === "admin" && user.organizationRole === "dinkes_admin", refetchInterval: 30000, refetchIntervalInBackground: false });
  const exportQuery = trpc.admin.users.export.useQuery({ status: "pending", search: search || undefined, accountType }, { enabled: false });

  const setApproval = trpc.auth.setApproval.useMutation({
    onSuccess: async (_, variables) => {
      toast.success(variables.approve ? "Akun disetujui dan kini dapat masuk." : "Pendaftaran akun ditolak.");
      setSelectedAccount(null);
      await Promise.all([
        utils.auth.pendingAccounts.invalidate(),
        utils.auth.getPendingUsers.invalidate(),
        utils.admin.users.page.invalidate(),
      ]);
    },
    onError: (error) => toast.error(error.message),
  });

  const exportPending = async () => {
    const result = await exportQuery.refetch();
    if (!result.data) return toast.error("Gagal menyiapkan ekspor akun pending.");
    downloadCsv(result.data.csv, result.data.filename);
    toast.success(`${result.data.total} akun pending diekspor ke CSV.`);
  };
  const exportPendingExcel = async () => {
    const result = await exportQuery.refetch();
    if (!result.data) return toast.error("Gagal menyiapkan ekspor akun pending.");
    try {
      await downloadFormattedWorkbook({ title: "Pendaftaran Akun Menunggu DBD Jepara", subtitle: accountType ? `Kategori akun: ${ACCOUNT_TYPE_LABEL[accountType]}` : "Kategori akun: semua", sheetName: "Akun Menunggu", filename: result.data.filename.replace(/\.csv$/, ".xlsx"), columns: [{ header: "ID", width: 10 }, { header: "Nama / Instansi", width: 30 }, { header: "Email", width: 32 }, { header: "Kategori", width: 22 }, { header: "Role", width: 14 }, { header: "Status", width: 18 }, { header: "Tanggal Daftar", width: 20 }, { header: "Login Terakhir", width: 22 }], rows: result.data.rows.map((account) => [account.id, account.name || "", account.email || "", ACCOUNT_TYPE_LABEL[account.accountType], account.role === "admin" ? "Admin" : "User / Operator", account.isApproved ? "Disetujui" : "Menunggu", account.createdAt, account.lastSignedIn]), note: "Ekspor pendaftaran internal. Proses data pribadi sesuai kewenangan fasilitas kesehatan." });
      toast.success(`${result.data.total} akun pending diekspor ke Excel.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Ekspor Excel belum dapat dibuat.");
    }
  };

  if (user?.role !== "admin" || user.organizationRole !== "dinkes_admin") {
    return <DashboardLayout><Card className="p-8"><h1 className="text-2xl font-bold">Akses Ditolak</h1><p className="mt-2 text-muted-foreground">Halaman persetujuan akun hanya tersedia untuk Admin Dinkes.</p></Card></DashboardLayout>;
  }

  const pending = pendingQuery.data?.items ?? [];
  const total = pendingQuery.data?.total ?? 0;
  const isTableLoading = pendingQuery.isLoading || pendingQuery.isFetching;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <section className="relative overflow-hidden rounded-2xl border border-teal-500/20 bg-gradient-to-br from-teal-950 via-slate-900 to-slate-950 px-6 py-7 text-white shadow-xl sm:px-8">
          <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-teal-400/10 blur-3xl" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between"><div><div className="mb-3 flex items-center gap-2 text-sm font-medium text-teal-300"><ShieldCheck className="h-4 w-4" /> Administrasi Akses</div><h1 className="text-3xl font-bold tracking-tight">Persetujuan Pendaftaran Akun</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">Tinjau dan konfirmasi akun fasilitas kesehatan sebelum mereka dapat mengakses sistem surveilans.</p></div><div className="rounded-xl border border-amber-300/20 bg-amber-300/10 px-4 py-3 text-left lg:text-right"><div className="flex items-center gap-2 text-xs font-medium text-amber-200 lg:justify-end"><Clock3 className="h-4 w-4" /> Menunggu keputusan</div><p className="mt-1 text-3xl font-bold text-white">{total}</p></div></div>
        </section>

        <Card className="overflow-hidden">
          <div className="border-b px-5 py-4"><div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between"><div className="flex items-center gap-2"><UserCheck className="h-5 w-5 text-teal-600" /><div><h2 className="font-semibold">Permintaan Pendaftaran</h2><p className="text-sm text-muted-foreground">Data diperbarui otomatis setiap 30 detik.</p></div></div><div className="flex flex-col gap-2 sm:flex-row"><div className="relative min-w-0 sm:w-64"><Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(0); }} placeholder="Cari nama atau email..." className="pl-9" /></div><Select value={accountTypeFilter} onValueChange={(value) => { setAccountTypeFilter(value as "all" | AccountType); setPage(0); }}><SelectTrigger className="w-full sm:w-48"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Semua kategori</SelectItem><SelectItem value="puskesmas">Puskesmas</SelectItem><SelectItem value="rs_fasyankes">RS / Fasyankes</SelectItem><SelectItem value="dinkes_operator">Operator Dinkes</SelectItem></SelectContent></Select>{(search || accountTypeFilter !== "all") && <Button variant="ghost" size="icon" aria-label="Hapus filter" onClick={() => { setSearch(""); setAccountTypeFilter("all"); setPage(0); }}><FilterX className="h-4 w-4" /></Button>}<Button className="gap-2" onClick={exportPendingExcel} disabled={exportQuery.isFetching}><FileSpreadsheet className="h-4 w-4" /> Excel</Button><Button variant="outline" className="gap-2" onClick={exportPending} disabled={exportQuery.isFetching}><Download className="h-4 w-4" /> CSV</Button></div></div></div>
          {isTableLoading ? <div className="p-4"><AccountTableSkeleton columns={4} /></div> : total === 0 ? <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center"><CheckCircle2 className="mb-3 h-10 w-10 text-emerald-500" /><h3 className="font-semibold">Tidak ada akun yang menunggu</h3><p className="mt-1 max-w-md text-sm text-muted-foreground">Seluruh pendaftaran baru sudah diproses.</p></div> : pending.length === 0 ? <div className="flex min-h-56 flex-col items-center justify-center px-6 text-center"><Search className="mb-3 h-9 w-9 text-muted-foreground" /><h3 className="font-semibold">Pendaftar tidak ditemukan</h3><p className="mt-1 text-sm text-muted-foreground">Ubah kata kunci atau filter untuk melihat pendaftaran lain.</p></div> : <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-sm"><thead className="bg-muted/50 text-left"><tr><th className="px-5 py-3 font-medium">Pemohon</th><th className="px-5 py-3 font-medium">Kategori</th><th className="px-5 py-3 font-medium">Didaftarkan</th><th className="px-5 py-3 text-right font-medium">Tindakan</th></tr></thead><tbody>{pending.map((account) => <tr key={account.id} className="border-t transition-colors hover:bg-muted/30"><td className="px-5 py-4"><p className="font-medium">{account.name || "Tanpa nama instansi"}</p><p className="mt-0.5 text-xs text-muted-foreground">{account.email}</p></td><td className="px-5 py-4"><Badge variant="outline">{ACCOUNT_TYPE_LABEL[account.accountType]}</Badge></td><td className="px-5 py-4 text-muted-foreground">{formatDate(account.createdAt)}</td><td className="px-5 py-4 text-right"><Button size="sm" variant="outline" className="gap-1" onClick={() => setSelectedAccount(account)}><Eye className="h-4 w-4" /> Tinjau Detail</Button></td></tr>)}</tbody></table></div>}
          {!isTableLoading && <AccountPagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />}
          {pendingQuery.isError && <div className="m-5 flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive"><CircleAlert className="h-4 w-4" /> Gagal memuat daftar pendaftaran akun.</div>}
        </Card>

        <Dialog open={Boolean(selectedAccount)} onOpenChange={(open) => !open && setSelectedAccount(null)}><DialogContent className="max-w-lg"><DialogHeader><DialogTitle>Detail Pendaftar</DialogTitle><DialogDescription>Tinjau informasi pendaftar sebelum mengambil keputusan persetujuan.</DialogDescription></DialogHeader>{selectedAccount && <div className="space-y-4 py-2"><div className="rounded-xl border bg-muted/30 p-4"><p className="text-lg font-semibold">{selectedAccount.name || "Tanpa nama instansi"}</p><p className="mt-1 text-sm text-muted-foreground">{selectedAccount.email || "Email tidak tersedia"}</p></div><dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2"><div><dt className="text-muted-foreground">Kategori akun</dt><dd className="mt-1"><Badge variant="outline">{ACCOUNT_TYPE_LABEL[selectedAccount.accountType]}</Badge></dd></div><div><dt className="text-muted-foreground">Role setelah disetujui</dt><dd className="mt-1 font-medium">{selectedAccount.role === "admin" ? "Admin" : "User / Operator"}</dd></div><div><dt className="text-muted-foreground">Waktu pendaftaran</dt><dd className="mt-1 font-medium">{formatDate(selectedAccount.createdAt)}</dd></div><div><dt className="text-muted-foreground">Status saat ini</dt><dd className="mt-1"><Badge className="bg-amber-500 text-white hover:bg-amber-500">Menunggu persetujuan</Badge></dd></div></dl></div>}<DialogFooter className="gap-2 sm:gap-0"><Button variant="outline" onClick={() => setSelectedAccount(null)}>Kembali</Button><Button variant="outline" className="border-destructive/40 text-destructive hover:bg-destructive/10" onClick={() => selectedAccount && setApproval.mutate({ userId: selectedAccount.id, approve: false })} disabled={setApproval.isPending}><XCircle className="mr-1 h-4 w-4" /> Tolak</Button><Button className="bg-emerald-600 text-white hover:bg-emerald-500" onClick={() => selectedAccount && setApproval.mutate({ userId: selectedAccount.id, approve: true })} disabled={setApproval.isPending}><CheckCircle2 className="mr-1 h-4 w-4" /> Setujui</Button></DialogFooter></DialogContent></Dialog>
      </div>
    </DashboardLayout>
  );
}
