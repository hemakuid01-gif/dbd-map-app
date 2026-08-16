import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";
import { UserPlus, UsersRound } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function FacilityStaffPage() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const staffQuery = trpc.auth.staffMembers.useQuery(undefined, { enabled: user?.organizationRole === "facility_admin" });
  const createStaff = trpc.auth.createFacilityStaff.useMutation({
    onSuccess: async () => { setName(""); setEmail(""); setPassword(""); toast.success("Akun petugas berhasil dibuat."); await utils.auth.staffMembers.invalidate(); },
    onError: (error) => toast.error(error.message),
  });
  const setActive = trpc.auth.setFacilityStaffActive.useMutation({
    onSuccess: async () => { await utils.auth.staffMembers.invalidate(); },
    onError: (error) => toast.error(error.message),
  });

  if (user?.organizationRole !== "facility_admin") {
    return <DashboardLayout><Card className="p-8"><h1 className="text-2xl font-bold">Akses terbatas</h1><p className="mt-2 text-muted-foreground">Manajemen petugas hanya dapat dilakukan oleh Admin Utama fasilitas.</p></Card></DashboardLayout>;
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !email.trim() || password.length < 6) return toast.error("Isi nama, email, dan kata sandi minimal 6 karakter.");
    createStaff.mutate({ name: name.trim(), email: email.trim(), password });
  };

  return (
    <DashboardLayout>
      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[380px_1fr]">
        <Card className="h-fit"><CardHeader><CardTitle className="flex items-center gap-2"><UserPlus className="h-5 w-5 text-teal-700" /> Tambah Petugas</CardTitle><CardDescription>Petugas langsung terikat ke fasilitas Anda dan tidak perlu mendaftar dari halaman login.</CardDescription></CardHeader><CardContent><form onSubmit={submit} className="space-y-4"><div className="space-y-2"><Label htmlFor="staff-name">Nama petugas</Label><Input id="staff-name" value={name} onChange={(event) => setName(event.target.value)} required /></div><div className="space-y-2"><Label htmlFor="staff-email">Email</Label><Input id="staff-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></div><div className="space-y-2"><Label htmlFor="staff-password">Kata sandi awal</Label><Input id="staff-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={6} required /></div><Button type="submit" className="w-full" disabled={createStaff.isPending}>{createStaff.isPending ? "Membuat akun..." : "Buat Akun Petugas"}</Button></form></CardContent></Card>
        <Card><CardHeader><CardTitle className="flex items-center gap-2"><UsersRound className="h-5 w-5 text-teal-700" /> Daftar Petugas</CardTitle><CardDescription>Nonaktifkan petugas yang tidak sedang bertugas tanpa menghapus riwayat laporan.</CardDescription></CardHeader><CardContent>{staffQuery.isLoading ? <p className="text-sm text-muted-foreground">Memuat petugas…</p> : (staffQuery.data?.length ?? 0) === 0 ? <p className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">Belum ada petugas terdaftar.</p> : <div className="space-y-3">{staffQuery.data?.map((staff) => <div key={staff.id} className="flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="font-medium">{staff.name || "Tanpa nama"}</p><p className="mt-1 text-sm text-muted-foreground">{staff.email || "—"}</p></div><div className="flex items-center gap-3"><Badge className={staff.isActive ? "bg-emerald-600 hover:bg-emerald-600" : "bg-slate-500 hover:bg-slate-500"}>{staff.isActive ? "Aktif" : "Nonaktif"}</Badge><Button size="sm" variant="outline" disabled={setActive.isPending} onClick={() => setActive.mutate({ staffId: staff.id, isActive: !staff.isActive })}>{staff.isActive ? "Nonaktifkan" : "Aktifkan"}</Button></div></div>)}</div>}</CardContent></Card>
      </div>
    </DashboardLayout>
  );
}
