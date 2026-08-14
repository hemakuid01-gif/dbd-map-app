import DashboardLayout from "@/components/DashboardLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { ShieldCheck, UserRound, Loader2 } from "lucide-react";
import { toast } from "sonner";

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
  const updateRole = trpc.admin.users.updateRole.useMutation({
    onSuccess: async () => {
      toast.success("Role pengguna diperbarui");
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

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">User Management</h1>
          <p className="mt-1 text-muted-foreground">Kelola akses administrator untuk pengguna sistem.</p>
        </div>

        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/40 text-left">
                <tr>
                  <th className="px-4 py-3 font-medium">Pengguna</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Login terakhir</th>
                  <th className="px-4 py-3 font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {usersQuery.isLoading && (
                  <tr><td colSpan={5} className="px-4 py-8 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin" /></td></tr>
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
                      <td className="px-4 py-3"><Badge variant={account.role === "admin" ? "default" : "secondary"}>{account.role}</Badge></td>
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
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">Belum ada pengguna.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          {usersQuery.isError && <p className="p-4 text-sm text-destructive">Gagal memuat data pengguna.</p>}
        </Card>
      </div>
    </DashboardLayout>
  );
}
