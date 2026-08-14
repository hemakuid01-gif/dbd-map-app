import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { ShieldCheck, UserRound, Loader2, CheckCircle2, XCircle, UserCheck } from "lucide-react";
import { toast } from "sonner";
import DashboardLayout from "@/components/DashboardLayout";

function formatDate(value: Date | string | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleString("id-ID");
}

export default function AdminUsersPage() {
  const { user } = useAuth();
  const utils = trpc.useUtils();

  const usersQuery = trpc.admin.users.list.useQuery(undefined, {
    enabled: user?.role === "admin",
  });

  const pendingQuery = trpc.auth.getPendingUsers.useQuery(undefined, {
    enabled: user?.role === "admin",
  });

  const updateRole = trpc.admin.users.updateRole.useMutation({
    onSuccess: async () => {
      toast.success("Role pengguna diperbarui");
      await utils.admin.users.list.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });

  const setApproval = trpc.auth.setApproval.useMutation({
    onSuccess: async (_, variables) => {
      toast.success(variables.approve ? "Akun berhasil dikonfirmasi dan disetujui" : "Pendaftaran akun ditolak");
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
          <p className="mt-2 text-muted-foreground">Halaman ini hanya dapat diakses oleh administrator.</p>
        </Card>
      </DashboardLayout>
    );
  }

  const pendingList = pendingQuery.data ?? [];

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold">Manajemen & Persetujuan Akun</h1>
          <p className="mt-1 text-muted-foreground">Konfirmasi pendaftaran fasyankes/puskesmas baru dan kelola peran admin.</p>
        </div>

        {/* Pending Approvals Section */}
        {pendingList.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-amber-500" />
              Menunggu Konfirmasi ({pendingList.length})
            </h2>
            <Card className="overflow-hidden border-amber-500/30">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b bg-amber-500/10 text-left">
                    <tr>
                      <th className="px-4 py-3 font-medium">Nama / Instansi</th>
                      <th className="px-4 py-3 font-medium">Email</th>
                      <th className="px-4 py-3 font-medium">Jenis Akun</th>
                      <th className="px-4 py-3 font-medium">Tanggal Daftar</th>
                      <th className="px-4 py-3 font-medium text-right">Aksi Konfirmasi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingList.map((acc) => (
                      <tr key={acc.id} className="border-b last:border-b-0">
                        <td className="px-4 py-3 font-medium">{acc.name}</td>
                        <td className="px-4 py-3">{acc.email}</td>
                        <td className="px-4 py-3">
                          <Badge variant="outline" className="capitalize">
                            {acc.accountType || "puskesmas"}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{formatDate(acc.createdAt)}</td>
                        <td className="px-4 py-3 text-right space-x-2">
                          <Button
                            size="sm"
                            className="bg-emerald-600 hover:bg-emerald-500 text-white gap-1"
                            onClick={() => setApproval.mutate({ userId: acc.id, approve: true })}
                            disabled={setApproval.isPending}
                          >
                            <CheckCircle2 className="w-4 h-4" /> Setujui
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            className="gap-1"
                            onClick={() => setApproval.mutate({ userId: acc.id, approve: false })}
                            disabled={setApproval.isPending}
                          >
                            <XCircle className="w-4 h-4" /> Tolak
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )}

        {/* Existing Users Table */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-teal-500" />
            Daftar Pengguna Aktif
          </h2>
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/40 text-left">
                  <tr>
                    <th className="px-4 py-3 font-medium">Pengguna</th>
                    <th className="px-4 py-3 font-medium">Email</th>
                    <th className="px-4 py-3 font-medium">Jenis Akun</th>
                    <th className="px-4 py-3 font-medium">Role</th>
                    <th className="px-4 py-3 font-medium">Login Terakhir</th>
                    <th className="px-4 py-3 font-medium">Ubah Role</th>
                  </tr>
                </thead>
                <tbody>
                  {usersQuery.isLoading && (
                    <tr><td colSpan={6} className="px-4 py-8 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin" /></td></tr>
                  )}
                  {!usersQuery.isLoading && (usersQuery.data ?? []).map((account) => {
                    const isSelf = account.id === user.id;
                    return (
                      <tr key={account.id} className="border-b last:border-b-0">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            {account.role === "admin" ? <ShieldCheck className="h-4 w-4 text-primary" /> : <UserRound className="h-4 w-4 text-muted-foreground" />}
                            <div>
                              <p className="font-medium">{account.name || "Tanpa nama"}{isSelf ? " (Anda)" : ""}</p>
                              <p className="text-xs text-muted-foreground">ID {account.id}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">{account.email || "—"}</td>
                        <td className="px-4 py-3">
                          <Badge variant="outline" className="capitalize">
                            {account.accountType || "puskesmas"}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={account.role === "admin" ? "default" : "secondary"}>
                            {account.role}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{formatDate(account.lastSignedIn)}</td>
                        <td className="px-4 py-3">
                          <Select
                            value={account.role}
                            onValueChange={(role: "user" | "admin") => updateRole.mutate({ userId: account.id, role })}
                            disabled={isSelf || updateRole.isPending}
                          >
                            <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="user">User</SelectItem>
                              <SelectItem value="admin">Admin</SelectItem>
                            </SelectContent>
                          </Select>
                        </td>
                      </tr>
                    );
                  })}
                  {!usersQuery.isLoading && (usersQuery.data ?? []).length === 0 && (
                    <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Belum ada pengguna aktif.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            {usersQuery.isError && <p className="p-4 text-sm text-destructive">Gagal memuat data pengguna.</p>}
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
