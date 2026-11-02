import DashboardLayout from "@/components/DashboardLayout";
import { AccountPagination } from "@/components/admin/AccountPagination";
import { AccountTableSkeleton } from "@/components/admin/AccountTableSkeleton";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { downloadCsv } from "@/lib/downloadCsv";
import { downloadFormattedWorkbook } from "@/lib/downloadExcel";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Download, FileSpreadsheet, FilterX, Pencil, Search, ShieldCheck, Trash2, UserRound, UsersRound } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const PAGE_SIZE = 10;
type AccountType = "puskesmas" | "rs_fasyankes" | "dinkes_operator";
type ManagedAccount = { id: number; name: string | null; email: string | null; role: "user" | "admin"; accountType: AccountType; isApproved: boolean; createdAt: Date; lastSignedIn: Date; };
const ACCOUNT_TYPE_LABEL: Record<AccountType, string> = { puskesmas: "Puskesmas", rs_fasyankes: "RS / Fasyankes", dinkes_operator: "Operator Dinkes" };
function formatDate(value: Date | string | null | undefined) { return value ? new Date(value).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "—"; }

export default function AdminUsersPage() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [accountTypeFilter, setAccountTypeFilter] = useState<"all" | AccountType>("all");
  const [editingAccount, setEditingAccount] = useState<ManagedAccount | null>(null);
  const [deletingAccount, setDeletingAccount] = useState<ManagedAccount | null>(null);
  const [editName, setEditName] = useState("");
  const [editAccountType, setEditAccountType] = useState<AccountType>("puskesmas");
  const [editRole, setEditRole] = useState<"user" | "admin">("user");
  const accountType = accountTypeFilter === "all" ? undefined : accountTypeFilter;

  const usersQuery = trpc.admin.users.page.useQuery({ limit: PAGE_SIZE, offset: page * PAGE_SIZE, search: search || undefined, accountType }, { enabled: user?.role === "admin" && user.organizationRole === "dinkes_admin" && user.isPrimaryAdmin });
  const exportQuery = trpc.admin.users.export.useQuery({ status: "approved", search: search || undefined, accountType }, { enabled: false });
  const updateAccount = trpc.admin.users.updateAccount.useMutation({ onSuccess: async () => { toast.success("Data akun berhasil diperbarui."); setEditingAccount(null); await utils.admin.users.page.invalidate(); }, onError: (error) => toast.error(error.message) });
  const deleteAccount = trpc.admin.users.delete.useMutation({ onSuccess: async () => { toast.success("Akun berhasil dihapus."); setDeletingAccount(null); const updatedTotal = usersQuery.data?.total ?? 0; if (page > 0 && usersQuery.data?.items.length === 1) setPage(page - 1); await utils.admin.users.page.invalidate(); if (updatedTotal <= 1) setPage(0); }, onError: (error) => toast.error(error.message) });

  const openEdit = (account: ManagedAccount) => { setEditingAccount(account); setEditName(account.name || ""); setEditAccountType(account.accountType); setEditRole(account.role); };
  const exportApproved = async () => { const result = await exportQuery.refetch(); if (!result.data) return toast.error("Gagal menyiapkan ekspor akun aktif."); downloadCsv(result.data.csv, result.data.filename); toast.success(`${result.data.total} akun aktif diekspor ke CSV.`); };
  const exportApprovedExcel = async () => { const result = await exportQuery.refetch(); if (!result.data) return toast.error("Gagal menyiapkan ekspor akun aktif."); try { await downloadFormattedWorkbook({ title: "Daftar Akun Aktif DBD Jepara", subtitle: accountType ? `Kategori akun: ${ACCOUNT_TYPE_LABEL[accountType]}` : "Kategori akun: semua", sheetName: "Akun Aktif", filename: result.data.filename.replace(/\.csv$/, ".xlsx"), columns: [{ header: "ID", width: 10 }, { header: "Nama / Instansi", width: 30 }, { header: "Email", width: 32 }, { header: "Kategori", width: 22 }, { header: "Role", width: 14 }, { header: "Status", width: 18 }, { header: "Tanggal Daftar", width: 20 }, { header: "Login Terakhir", width: 22 }], rows: result.data.rows.map((account) => [account.id, account.name || "", account.email || "", ACCOUNT_TYPE_LABEL[account.accountType], account.role === "admin" ? "Admin" : "User / Operator", account.isApproved ? "Disetujui" : "Menunggu", account.createdAt, account.lastSignedIn]), note: "Ekspor akun internal. Jangan membagikan email atau data akses tanpa kewenangan." }); toast.success(`${result.data.total} akun aktif diekspor ke Excel.`); } catch (error) { toast.error(error instanceof Error ? error.message : "Ekspor Excel belum dapat dibuat."); } };

  if (user?.role !== "admin" || user.organizationRole !== "dinkes_admin" || !user.isPrimaryAdmin) return <DashboardLayout><Card className="p-8"><h1 className="text-2xl font-bold">Akses Ditolak</h1><p className="mt-2 text-muted-foreground">Halaman ini hanya tersedia untuk Admin Dinkes Utama.</p></Card></DashboardLayout>;

  const activeAccounts = usersQuery.data?.items ?? [];
  const total = usersQuery.data?.total ?? 0;
  const isTableLoading = usersQuery.isLoading || usersQuery.isFetching;
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <section className="rounded-2xl border border-teal-500/20 bg-gradient-to-br from-teal-950 via-slate-900 to-slate-950 px-6 py-7 text-white shadow-xl sm:px-8"><div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="mb-3 flex items-center gap-2 text-sm font-medium text-teal-300"><UsersRound className="h-4 w-4" /> Administrasi Pengguna</p><h1 className="text-3xl font-bold tracking-tight">Manajemen Akun Aktif</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">Edit nama, kategori instansi, serta role; atau hapus akun yang tidak lagi berhak mengakses sistem.</p></div><div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3"><p className="text-xs text-slate-300">Akun aktif</p><p className="mt-1 text-3xl font-bold">{total}</p></div></div></section>
        <Card className="overflow-hidden">
          <div className="border-b px-5 py-4"><div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between"><div><h2 className="font-semibold">Daftar Pengguna yang Telah Disetujui</h2><p className="mt-1 text-sm text-muted-foreground">Pendaftaran baru diproses melalui Account Approvals terlebih dahulu.</p></div><div className="flex flex-col gap-2 sm:flex-row"><div className="relative sm:w-64"><Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(0); }} placeholder="Cari nama atau email..." className="pl-9" /></div><Select value={accountTypeFilter} onValueChange={(value) => { setAccountTypeFilter(value as "all" | AccountType); setPage(0); }}><SelectTrigger className="w-full sm:w-48"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Semua kategori</SelectItem><SelectItem value="puskesmas">Puskesmas</SelectItem><SelectItem value="rs_fasyankes">RS / Fasyankes</SelectItem><SelectItem value="dinkes_operator">Operator Dinkes</SelectItem></SelectContent></Select>{(search || accountTypeFilter !== "all") && <Button variant="ghost" size="icon" aria-label="Hapus filter" onClick={() => { setSearch(""); setAccountTypeFilter("all"); setPage(0); }}><FilterX className="h-4 w-4" /></Button>}<Button className="gap-2" onClick={exportApprovedExcel} disabled={exportQuery.isFetching}><FileSpreadsheet className="h-4 w-4" /> Excel</Button><Button variant="outline" className="gap-2" onClick={exportApproved} disabled={exportQuery.isFetching}><Download className="h-4 w-4" /> CSV</Button></div></div></div>
          {isTableLoading ? <div className="p-4"><AccountTableSkeleton columns={5} /></div> : <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-sm"><thead className="bg-muted/50 text-left"><tr><th className="px-5 py-3 font-medium">Pengguna</th><th className="px-5 py-3 font-medium">Kategori</th><th className="px-5 py-3 font-medium">Role</th><th className="px-5 py-3 font-medium">Login terakhir</th><th className="px-5 py-3 text-right font-medium">Aksi</th></tr></thead><tbody>{activeAccounts.map((account) => { const isSelf = account.id === user.id; return <tr key={account.id} className="border-t transition-colors hover:bg-muted/30"><td className="px-5 py-4"><div className="flex items-center gap-2">{account.role === "admin" ? <ShieldCheck className="h-4 w-4 text-primary" /> : <UserRound className="h-4 w-4 text-muted-foreground" />}<div><p className="font-medium">{account.name || "Tanpa nama"}{isSelf ? " (Anda)" : ""}</p><p className="mt-0.5 text-xs text-muted-foreground">{account.email || "—"}</p></div></div></td><td className="px-5 py-4"><Badge variant="outline">{ACCOUNT_TYPE_LABEL[account.accountType]}</Badge></td><td className="px-5 py-4"><Badge variant={account.role === "admin" ? "default" : "secondary"}>{account.role === "admin" ? "Admin" : "User"}</Badge></td><td className="px-5 py-4 text-muted-foreground">{formatDate(account.lastSignedIn)}</td><td className="px-5 py-4"><div className="flex justify-end gap-2"><Button size="sm" variant="outline" className="gap-1" onClick={() => openEdit(account)}><Pencil className="h-4 w-4" /> Edit</Button><Button size="sm" variant="outline" className="gap-1 border-destructive/40 text-destructive hover:bg-destructive/10" onClick={() => setDeletingAccount(account)} disabled={isSelf}><Trash2 className="h-4 w-4" /> Hapus</Button></div></td></tr>; })}{activeAccounts.length === 0 && <tr><td colSpan={5} className="px-5 py-12 text-center text-muted-foreground">Tidak ada akun yang sesuai dengan pencarian atau filter.</td></tr>}</tbody></table></div>}
          {!isTableLoading && <AccountPagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />}
        </Card>

        <Dialog open={Boolean(editingAccount)} onOpenChange={(open) => !open && setEditingAccount(null)}><DialogContent className="max-w-lg"><DialogHeader><DialogTitle>Edit Akun</DialogTitle><DialogDescription>Email akun bersifat tetap untuk menjaga identitas dan audit trail.</DialogDescription></DialogHeader>{editingAccount && <div className="space-y-4 py-2"><div className="space-y-1.5"><Label>Email</Label><Input value={editingAccount.email || ""} disabled /></div><div className="space-y-1.5"><Label htmlFor="edit-name">Nama / Instansi</Label><Input id="edit-name" value={editName} onChange={(event) => setEditName(event.target.value)} /></div><div className="space-y-1.5"><Label>Kategori akun</Label><Select value={editAccountType} onValueChange={(value) => setEditAccountType(value as AccountType)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="puskesmas">Puskesmas</SelectItem><SelectItem value="rs_fasyankes">RS / Fasyankes</SelectItem><SelectItem value="dinkes_operator">Operator Dinkes</SelectItem></SelectContent></Select></div><div className="space-y-1.5"><Label>Role sistem</Label><Select value={editRole} onValueChange={(value) => setEditRole(value as "user" | "admin")} disabled={editingAccount.id === user.id}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="user">User / Operator</SelectItem><SelectItem value="admin">Admin</SelectItem></SelectContent></Select>{editingAccount.id === user.id && <p className="text-xs text-muted-foreground">Role akun Anda sendiri tidak dapat diturunkan dari halaman ini.</p>}</div></div>}<DialogFooter><Button variant="outline" onClick={() => setEditingAccount(null)}>Batal</Button><Button onClick={() => editingAccount && updateAccount.mutate({ userId: editingAccount.id, name: editName.trim(), accountType: editAccountType, role: editRole })} disabled={updateAccount.isPending || editName.trim().length < 2}>{updateAccount.isPending ? "Menyimpan..." : "Simpan Perubahan"}</Button></DialogFooter></DialogContent></Dialog>
        <AlertDialog open={Boolean(deletingAccount)} onOpenChange={(open) => !open && setDeletingAccount(null)}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Hapus akun ini?</AlertDialogTitle><AlertDialogDescription>Akun <strong>{deletingAccount?.email}</strong> akan dihapus dan tidak lagi dapat masuk ke sistem. Tindakan ini tidak dapat dibatalkan.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Batal</AlertDialogCancel><AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => deletingAccount && deleteAccount.mutate({ userId: deletingAccount.id })}>Hapus Akun</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
      </div>
    </DashboardLayout>
  );
}
