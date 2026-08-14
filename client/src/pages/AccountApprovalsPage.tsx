import DashboardLayout from "@/components/DashboardLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { CheckCircle2, CircleAlert, Clock3, Eye, FilterX, Loader2, Search, ShieldCheck, UserCheck, XCircle } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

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
  const [search, setSearch] = useState("");
  const [accountTypeFilter, setAccountTypeFilter] = useState<"all" | AccountType>("all");
  const [selectedAccount, setSelectedAccount] = useState<PendingAccount | null>(null);
  const pendingQuery = trpc.auth.getPendingUsers.useQuery(undefined, {
    enabled: user?.role === "admin",
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
  });

  const setApproval = trpc.auth.setApproval.useMutation({
    onSuccess: async (_, variables) => {
      toast.success(variables.approve ? "Akun disetujui dan kini dapat masuk." : "Pendaftaran akun ditolak.");
      setSelectedAccount(null);
      await utils.auth.getPendingUsers.invalidate();
      await utils.admin.users.list.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });

  if (user?.role !== "admin") {
    return (
      <DashboardLayout>
        <Card className="p-8">
          <h1 className="text-2xl font-bold">Akses Ditolak</h1>
          <p className="mt-2 text-muted-foreground">Halaman persetujuan akun hanya tersedia untuk Admin Dinkes.</p>
        </Card>
      </DashboardLayout>
    );
  }

  const pending = pendingQuery.data ?? [];
  const filteredPending = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    return pending.filter((account) => {
      const matchesSearch = !normalizedSearch || [account.name, account.email, ACCOUNT_TYPE_LABEL[account.accountType]]
        .filter(Boolean)
        .some((value) => value?.toLowerCase().includes(normalizedSearch));
      const matchesType = accountTypeFilter === "all" || account.accountType === accountTypeFilter;
      return matchesSearch && matchesType;
    });
  }, [accountTypeFilter, pending, search]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <section className="relative overflow-hidden rounded-2xl border border-teal-500/20 bg-gradient-to-br from-teal-950 via-slate-900 to-slate-950 px-6 py-7 text-white shadow-xl sm:px-8">
          <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-teal-400/10 blur-3xl" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="mb-3 flex items-center gap-2 text-sm font-medium text-teal-300">
                <ShieldCheck className="h-4 w-4" /> Administrasi Akses
              </div>
              <h1 className="text-3xl font-bold tracking-tight">Persetujuan Pendaftaran Akun</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
                Tinjau dan konfirmasi akun Puskesmas, RS/Fasyankes, atau Operator Dinkes sebelum mereka dapat mengakses sistem surveilans.
              </p>
            </div>
            <div className="rounded-xl border border-amber-300/20 bg-amber-300/10 px-4 py-3 text-left lg:text-right">
              <div className="flex items-center gap-2 text-xs font-medium text-amber-200 lg:justify-end"><Clock3 className="h-4 w-4" /> Menunggu keputusan</div>
              <p className="mt-1 text-3xl font-bold text-white">{pending.length}</p>
            </div>
          </div>
        </section>

        <Card className="overflow-hidden">
          <div className="border-b px-5 py-4">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex items-center gap-2">
                <UserCheck className="h-5 w-5 text-teal-600" />
                <div>
                  <h2 className="font-semibold">Permintaan Pendaftaran</h2>
                  <p className="text-sm text-muted-foreground">Data diperbarui otomatis setiap 30 detik.</p>
                </div>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative min-w-0 sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama atau email..." className="pl-9" />
                </div>
                <Select value={accountTypeFilter} onValueChange={(value) => setAccountTypeFilter(value as "all" | AccountType)}>
                  <SelectTrigger className="w-full sm:w-48"><SelectValue placeholder="Semua kategori" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Semua kategori</SelectItem>
                    <SelectItem value="puskesmas">Puskesmas</SelectItem>
                    <SelectItem value="rs_fasyankes">RS / Fasyankes</SelectItem>
                    <SelectItem value="dinkes_operator">Operator Dinkes</SelectItem>
                  </SelectContent>
                </Select>
                {(search || accountTypeFilter !== "all") && <Button variant="ghost" size="icon" aria-label="Hapus filter" onClick={() => { setSearch(""); setAccountTypeFilter("all"); }}><FilterX className="h-4 w-4" /></Button>}
              </div>
            </div>
          </div>
          {pendingQuery.isLoading ? (
            <div className="flex min-h-56 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
          ) : pending.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
              <CheckCircle2 className="mb-3 h-10 w-10 text-emerald-500" />
              <h3 className="font-semibold">Tidak ada akun yang menunggu</h3>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">Seluruh pendaftaran baru sudah diproses. Permintaan baru akan muncul otomatis di halaman ini.</p>
            </div>
          ) : filteredPending.length === 0 ? (
            <div className="flex min-h-56 flex-col items-center justify-center px-6 text-center">
              <Search className="mb-3 h-9 w-9 text-muted-foreground" />
              <h3 className="font-semibold">Pendaftar tidak ditemukan</h3>
              <p className="mt-1 text-sm text-muted-foreground">Ubah kata kunci atau hapus filter untuk melihat pendaftaran lain.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm">
                <thead className="bg-muted/50 text-left">
                  <tr>
                    <th className="px-5 py-3 font-medium">Pemohon</th>
                    <th className="px-5 py-3 font-medium">Kategori</th>
                    <th className="px-5 py-3 font-medium">Didaftarkan</th>
                    <th className="px-5 py-3 text-right font-medium">Keputusan</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPending.map((account) => (
                    <tr key={account.id} className="border-t transition-colors hover:bg-muted/30">
                      <td className="px-5 py-4">
                        <p className="font-medium">{account.name || "Tanpa nama instansi"}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{account.email}</p>
                      </td>
                      <td className="px-5 py-4">
                        <Badge variant="outline">{ACCOUNT_TYPE_LABEL[account.accountType]}</Badge>
                      </td>
                      <td className="px-5 py-4 text-muted-foreground">{formatDate(account.createdAt)}</td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="outline" className="gap-1" onClick={() => setSelectedAccount(account)}>
                            <Eye className="h-4 w-4" /> Detail
                          </Button>
                          <Button size="sm" className="gap-1 bg-emerald-600 text-white hover:bg-emerald-500" onClick={() => setApproval.mutate({ userId: account.id, approve: true })} disabled={setApproval.isPending}>
                            <CheckCircle2 className="h-4 w-4" /> Setujui
                          </Button>
                          <Button size="sm" variant="outline" className="gap-1 border-destructive/40 text-destructive hover:bg-destructive/10" onClick={() => setApproval.mutate({ userId: account.id, approve: false })} disabled={setApproval.isPending}>
                            <XCircle className="h-4 w-4" /> Tolak
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {pendingQuery.isError && <div className="m-5 flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive"><CircleAlert className="h-4 w-4" /> Gagal memuat daftar pendaftaran akun.</div>}
        </Card>

        <Dialog open={Boolean(selectedAccount)} onOpenChange={(open) => !open && setSelectedAccount(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Detail Pendaftar</DialogTitle>
              <DialogDescription>Tinjau informasi pendaftar sebelum mengambil keputusan persetujuan.</DialogDescription>
            </DialogHeader>
            {selectedAccount && (
              <div className="space-y-4 py-2">
                <div className="rounded-xl border bg-muted/30 p-4">
                  <p className="text-lg font-semibold">{selectedAccount.name || "Tanpa nama instansi"}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{selectedAccount.email || "Email tidak tersedia"}</p>
                </div>
                <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                  <div><dt className="text-muted-foreground">Kategori akun</dt><dd className="mt-1"><Badge variant="outline">{ACCOUNT_TYPE_LABEL[selectedAccount.accountType]}</Badge></dd></div>
                  <div><dt className="text-muted-foreground">Role setelah disetujui</dt><dd className="mt-1 font-medium">{selectedAccount.role === "admin" ? "Admin" : "User / Operator"}</dd></div>
                  <div><dt className="text-muted-foreground">Waktu pendaftaran</dt><dd className="mt-1 font-medium">{formatDate(selectedAccount.createdAt)}</dd></div>
                  <div><dt className="text-muted-foreground">Status saat ini</dt><dd className="mt-1"><Badge className="bg-amber-500 text-white hover:bg-amber-500">Menunggu persetujuan</Badge></dd></div>
                </dl>
              </div>
            )}
            <DialogFooter className="gap-2 sm:gap-0">
              <Button variant="outline" onClick={() => setSelectedAccount(null)}>Kembali</Button>
              <Button variant="outline" className="border-destructive/40 text-destructive hover:bg-destructive/10" onClick={() => selectedAccount && setApproval.mutate({ userId: selectedAccount.id, approve: false })} disabled={setApproval.isPending}>
                <XCircle className="mr-1 h-4 w-4" /> Tolak
              </Button>
              <Button className="bg-emerald-600 text-white hover:bg-emerald-500" onClick={() => selectedAccount && setApproval.mutate({ userId: selectedAccount.id, approve: true })} disabled={setApproval.isPending}>
                <CheckCircle2 className="mr-1 h-4 w-4" /> Setujui
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
