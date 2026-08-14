import DashboardLayout from "@/components/DashboardLayout";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Pencil, ShieldCheck, Trash2, UserRound, UsersRound } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

type AccountType = "puskesmas" | "rs_fasyankes" | "dinkes_operator";
type ManagedAccount = {
  id: number;
  name: string | null;
  email: string | null;
  role: "user" | "admin";
  accountType: AccountType;
  isApproved: boolean;
  createdAt: Date;
  lastSignedIn: Date;
};

const ACCOUNT_TYPE_LABEL: Record<AccountType, string> = {
  puskesmas: "Puskesmas",
  rs_fasyankes: "RS / Fasyankes",
  dinkes_operator: "Operator Dinkes",
};

function formatDate(value: Date | string | null | undefined) {
  return value ? new Date(value).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "—";
}

export default function AdminUsersPage() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const [editingAccount, setEditingAccount] = useState<ManagedAccount | null>(null);
  const [deletingAccount, setDeletingAccount] = useState<ManagedAccount | null>(null);
  const [editName, setEditName] = useState("");
  const [editAccountType, setEditAccountType] = useState<AccountType>("puskesmas");
  const [editRole, setEditRole] = useState<"user" | "admin">("user");

  const usersQuery = trpc.admin.users.list.useQuery(undefined, { enabled: user?.role === "admin" });
  const updateAccount = trpc.admin.users.updateAccount.useMutation({
    onSuccess: async () => {
      toast.success("Data akun berhasil diperbarui.");
      setEditingAccount(null);
      await utils.admin.users.list.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });
  const deleteAccount = trpc.admin.users.delete.useMutation({
    onSuccess: async () => {
      toast.success("Akun berhasil dihapus.");
      setDeletingAccount(null);
      await utils.admin.users.list.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });

  const activeAccounts = useMemo(() => (usersQuery.data ?? []).filter((account) => account.isApproved), [usersQuery.data]);

  const openEdit = (account: ManagedAccount) => {
    setEditingAccount(account);
    setEditName(account.name || "");
    setEditAccountType(account.accountType);
    setEditRole(account.role);
  };

  if (user?.role !== "admin") {
    return (
      <DashboardLayout>
        <Card className="p-8"><h1 className="text-2xl font-bold">Akses Ditolak</h1><p className="mt-2 text-muted-foreground">Halaman ini hanya dapat diakses oleh Admin Dinkes.</p></Card>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <section className="rounded-2xl border border-teal-500/20 bg-gradient-to-br from-teal-950 via-slate-900 to-slate-950 px-6 py-7 text-white shadow-xl sm:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-3 flex items-center gap-2 text-sm font-medium text-teal-300"><UsersRound className="h-4 w-4" /> Administrasi Pengguna</p>
              <h1 className="text-3xl font-bold tracking-tight">Manajemen Akun Aktif</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">Edit nama, kategori instansi, serta role; atau hapus akun yang tidak lagi berhak mengakses sistem.</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3"><p className="text-xs text-slate-300">Akun aktif</p><p className="mt-1 text-3xl font-bold">{activeAccounts.length}</p></div>
          </div>
        </section>

        <Card className="overflow-hidden">
          <div className="border-b px-5 py-4"><h2 className="font-semibold">Daftar Pengguna yang Telah Disetujui</h2><p className="mt-1 text-sm text-muted-foreground">Pendaftaran baru diproses melalui halaman Account Approvals terlebih dahulu.</p></div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead className="bg-muted/50 text-left"><tr><th className="px-5 py-3 font-medium">Pengguna</th><th className="px-5 py-3 font-medium">Kategori</th><th className="px-5 py-3 font-medium">Role</th><th className="px-5 py-3 font-medium">Login terakhir</th><th className="px-5 py-3 text-right font-medium">Aksi</th></tr></thead>
              <tbody>
                {activeAccounts.map((account) => {
                  const isSelf = account.id === user.id;
                  return (
                    <tr key={account.id} className="border-t transition-colors hover:bg-muted/30">
                      <td className="px-5 py-4"><div className="flex items-center gap-2">{account.role === "admin" ? <ShieldCheck className="h-4 w-4 text-primary" /> : <UserRound className="h-4 w-4 text-muted-foreground" />}<div><p className="font-medium">{account.name || "Tanpa nama"}{isSelf ? " (Anda)" : ""}</p><p className="mt-0.5 text-xs text-muted-foreground">{account.email || "—"}</p></div></div></td>
                      <td className="px-5 py-4"><Badge variant="outline">{ACCOUNT_TYPE_LABEL[account.accountType]}</Badge></td>
                      <td className="px-5 py-4"><Badge variant={account.role === "admin" ? "default" : "secondary"}>{account.role === "admin" ? "Admin" : "User"}</Badge></td>
                      <td className="px-5 py-4 text-muted-foreground">{formatDate(account.lastSignedIn)}</td>
                      <td className="px-5 py-4"><div className="flex justify-end gap-2"><Button size="sm" variant="outline" className="gap-1" onClick={() => openEdit(account)}><Pencil className="h-4 w-4" /> Edit</Button><Button size="sm" variant="outline" className="gap-1 border-destructive/40 text-destructive hover:bg-destructive/10" onClick={() => setDeletingAccount(account)} disabled={isSelf}><Trash2 className="h-4 w-4" /> Hapus</Button></div></td>
                    </tr>
                  );
                })}
                {!usersQuery.isLoading && activeAccounts.length === 0 && <tr><td colSpan={5} className="px-5 py-12 text-center text-muted-foreground">Belum ada akun aktif.</td></tr>}
              </tbody>
            </table>
          </div>
        </Card>

        <Dialog open={Boolean(editingAccount)} onOpenChange={(open) => !open && setEditingAccount(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Edit Akun</DialogTitle><DialogDescription>Email akun bersifat tetap untuk menjaga identitas dan audit trail.</DialogDescription></DialogHeader>
            {editingAccount && <div className="space-y-4 py-2">
              <div className="space-y-1.5"><Label>Email</Label><Input value={editingAccount.email || ""} disabled /></div>
              <div className="space-y-1.5"><Label htmlFor="edit-name">Nama / Instansi</Label><Input id="edit-name" value={editName} onChange={(event) => setEditName(event.target.value)} /></div>
              <div className="space-y-1.5"><Label>Kategori akun</Label><Select value={editAccountType} onValueChange={(value) => setEditAccountType(value as AccountType)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="puskesmas">Puskesmas</SelectItem><SelectItem value="rs_fasyankes">RS / Fasyankes</SelectItem><SelectItem value="dinkes_operator">Operator Dinkes</SelectItem></SelectContent></Select></div>
              <div className="space-y-1.5"><Label>Role sistem</Label><Select value={editRole} onValueChange={(value) => setEditRole(value as "user" | "admin")} disabled={editingAccount.id === user.id}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="user">User / Operator</SelectItem><SelectItem value="admin">Admin</SelectItem></SelectContent></Select>{editingAccount.id === user.id && <p className="text-xs text-muted-foreground">Role akun Anda sendiri tidak dapat diturunkan dari halaman ini.</p>}</div>
            </div>}
            <DialogFooter><Button variant="outline" onClick={() => setEditingAccount(null)}>Batal</Button><Button onClick={() => editingAccount && updateAccount.mutate({ userId: editingAccount.id, name: editName.trim(), accountType: editAccountType, role: editRole })} disabled={updateAccount.isPending || editName.trim().length < 2}>{updateAccount.isPending ? "Menyimpan..." : "Simpan Perubahan"}</Button></DialogFooter>
          </DialogContent>
        </Dialog>

        <AlertDialog open={Boolean(deletingAccount)} onOpenChange={(open) => !open && setDeletingAccount(null)}>
          <AlertDialogContent>
            <AlertDialogHeader><AlertDialogTitle>Hapus akun ini?</AlertDialogTitle><AlertDialogDescription>Akun <strong>{deletingAccount?.email}</strong> akan dihapus dan tidak lagi dapat masuk ke sistem. Tindakan ini tidak dapat dibatalkan.</AlertDialogDescription></AlertDialogHeader>
            <AlertDialogFooter><AlertDialogCancel>Batal</AlertDialogCancel><AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => deletingAccount && deleteAccount.mutate({ userId: deletingAccount.id })}>Hapus Akun</AlertDialogAction></AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DashboardLayout>
  );
}
