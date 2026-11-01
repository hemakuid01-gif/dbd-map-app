import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ShieldCheck, UserPlus } from "lucide-react";
import { toast } from "sonner";

const PAGE_SIZE = 50;

export default function DinkesAdminPanel() {
  const utils = trpc.useUtils();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const adminsQuery = trpc.admin.users.page.useQuery({
    limit: PAGE_SIZE,
    offset: 0,
    accountType: "dinkes_operator",
  });
  const createAdmin = trpc.admin.users.createDinkesAdmin.useMutation({
    onSuccess: async (result) => {
      toast.success(`Admin Dinkes ${result.email} berhasil dibuat.`);
      setName("");
      setEmail("");
      setPassword("");
      await utils.admin.users.page.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    createAdmin.mutate({ name: name.trim(), email: email.trim(), password });
  };

  const admins = (adminsQuery.data?.items ?? []).filter((account) => account.organizationRole === "dinkes_admin" && account.role === "admin");

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_1fr]">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><UserPlus className="h-5 w-5 text-teal-600" /> Tambah Admin Dinkes</CardTitle>
          <CardDescription>Hanya Admin Dinkes Utama yang dapat membuat akun tambahan. Password wajib dibuat khusus untuk akun tersebut.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5"><Label htmlFor="dinkes-admin-name">Nama</Label><Input id="dinkes-admin-name" value={name} onChange={(event) => setName(event.target.value)} minLength={2} required /></div>
            <div className="space-y-1.5"><Label htmlFor="dinkes-admin-email">Email</Label><Input id="dinkes-admin-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="off" required /></div>
            <div className="space-y-1.5"><Label htmlFor="dinkes-admin-password">Password awal</Label><Input id="dinkes-admin-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} autoComplete="new-password" required /><p className="text-xs text-muted-foreground">Minimal 8 karakter. Sampaikan melalui kanal aman dan minta pengguna menggantinya setelah masuk.</p></div>
            <Button type="submit" className="w-full gap-2" disabled={createAdmin.isPending || name.trim().length < 2 || !email.trim() || password.length < 8}>{createAdmin.isPending ? "Membuat akun..." : <><UserPlus className="h-4 w-4" /> Buat Admin Dinkes</>}</Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-teal-600" /> Daftar Admin Dinkes</CardTitle><CardDescription>Admin Dinkes tambahan tidak dapat mengambil alih hak Admin Utama.</CardDescription></CardHeader>
        <CardContent>
          {adminsQuery.isLoading ? <p className="text-sm text-muted-foreground">Memuat daftar admin...</p> : admins.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada Admin Dinkes tambahan.</p> : <div className="space-y-3">{admins.map((admin) => <div key={admin.id} className="flex items-center justify-between gap-3 rounded-lg border p-3"><div className="min-w-0"><p className="truncate font-medium">{admin.name || "Tanpa nama"}</p><p className="truncate text-sm text-muted-foreground">{admin.email || "—"}</p></div><Badge variant={admin.isPrimaryAdmin ? "default" : "secondary"}>{admin.isPrimaryAdmin ? "Admin Utama" : "Admin Tambahan"}</Badge></div>)}</div>}
        </CardContent>
      </Card>
    </div>
  );
}
