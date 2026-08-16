import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { Building2, CircleCheck, KeyRound, ShieldCheck, UserPlus, UsersRound } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

type StaffMember = {
  id: number;
  name: string | null;
  email: string | null;
  isActive: boolean;
  createdAt: Date;
};

export default function FacilityStaffPage() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [staffToChange, setStaffToChange] = useState<StaffMember | null>(null);
  const facilityQuery = trpc.auth.myFacility.useQuery(undefined, { enabled: user?.organizationRole === "facility_admin" });
  const staffQuery = trpc.auth.staffMembers.useQuery(undefined, { enabled: user?.organizationRole === "facility_admin" });
  const createStaff = trpc.auth.createFacilityStaff.useMutation({
    onSuccess: async () => {
      setName("");
      setEmail("");
      setPassword("");
      toast.success("Akun petugas berhasil dibuat dan siap digunakan.");
      await utils.auth.staffMembers.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });
  const setActive = trpc.auth.setFacilityStaffActive.useMutation({
    onSuccess: async (_, variables) => {
      setStaffToChange(null);
      toast.success(variables.isActive ? "Akun petugas diaktifkan kembali." : "Akun petugas dinonaktifkan.");
      await utils.auth.staffMembers.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });

  const staff = staffQuery.data ?? [];
  const activeCount = useMemo(() => staff.filter((member) => member.isActive).length, [staff]);
  const inactiveCount = staff.length - activeCount;

  if (user?.organizationRole !== "facility_admin") {
    return <DashboardLayout><Card className="p-8"><h1 className="text-2xl font-bold">Akses terbatas</h1><p className="mt-2 text-muted-foreground">Manajemen petugas hanya dapat dilakukan oleh Admin Utama fasilitas.</p></Card></DashboardLayout>;
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !email.trim() || password.length < 6) {
      toast.error("Isi nama, email, dan kata sandi awal minimal 6 karakter.");
      return;
    }
    createStaff.mutate({ name: name.trim(), email: email.trim(), password });
  };

  const formatDate = (value: Date) => new Date(value).toLocaleDateString("id-ID", { dateStyle: "medium" });

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-6xl space-y-6">
        <section className="rounded-2xl border border-teal-500/20 bg-gradient-to-br from-teal-950 via-slate-900 to-slate-950 px-6 py-7 text-white shadow-xl sm:px-8">
          <p className="mb-3 flex items-center gap-2 text-sm font-medium text-teal-300"><Building2 className="h-4 w-4" /> Administrasi Fasilitas</p>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><h1 className="text-3xl font-bold tracking-tight">Kelola Petugas</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">Tambah akun petugas jaga, pantau statusnya, dan nonaktifkan akses saat mereka tidak lagi bertugas.</p></div><Badge className="w-fit border border-teal-300/30 bg-teal-400/15 text-teal-100 hover:bg-teal-400/15">{facilityQuery.data?.name || "Fasilitas Anda"}</Badge></div>
        </section>

        <div className="grid gap-4 sm:grid-cols-3">
          <Card><CardHeader className="pb-2"><CardDescription>Total petugas</CardDescription><CardTitle className="text-3xl">{staffQuery.isLoading ? "—" : staff.length}</CardTitle></CardHeader><CardContent className="text-sm text-muted-foreground">Akun yang dibuat melalui fasilitas ini.</CardContent></Card>
          <Card><CardHeader className="pb-2"><CardDescription>Akun aktif</CardDescription><CardTitle className="text-3xl text-emerald-700">{staffQuery.isLoading ? "—" : activeCount}</CardTitle></CardHeader><CardContent className="text-sm text-muted-foreground">Dapat masuk dan melaporkan pasien.</CardContent></Card>
          <Card><CardHeader className="pb-2"><CardDescription>Akun nonaktif</CardDescription><CardTitle className="text-3xl text-slate-600">{staffQuery.isLoading ? "—" : inactiveCount}</CardTitle></CardHeader><CardContent className="text-sm text-muted-foreground">Riwayat laporan tetap tersimpan.</CardContent></Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
          <Card className="h-fit"><CardHeader><CardTitle className="flex items-center gap-2"><UserPlus className="h-5 w-5 text-teal-700" /> Tambah Petugas</CardTitle><CardDescription>Petugas langsung diikat ke fasilitas ini dan tidak perlu melakukan pendaftaran publik.</CardDescription></CardHeader><CardContent><form onSubmit={submit} className="space-y-4"><div className="space-y-2"><Label htmlFor="staff-name">Nama petugas</Label><Input id="staff-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Contoh: Budi Santoso" autoComplete="name" required /></div><div className="space-y-2"><Label htmlFor="staff-email">Email petugas</Label><Input id="staff-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="petugas@fasilitas.id" autoComplete="email" required /></div><div className="space-y-2"><Label htmlFor="staff-password">Kata sandi awal</Label><Input id="staff-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={6} autoComplete="new-password" required /><p className="flex items-start gap-1.5 text-xs leading-5 text-muted-foreground"><KeyRound className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Sampaikan kata sandi ini secara aman. Petugas dapat menggantinya melalui menu profil setelah masuk.</p></div><Button type="submit" className="w-full gap-2" disabled={createStaff.isPending}>{createStaff.isPending ? "Membuat akun..." : <><UserPlus className="h-4 w-4" /> Buat Akun Petugas</>}</Button></form></CardContent></Card>

          <Card><CardHeader><CardTitle className="flex items-center gap-2"><UsersRound className="h-5 w-5 text-teal-700" /> Daftar Petugas</CardTitle><CardDescription>Petugas aktif dapat membuat dan memperbarui laporan sesuai fasilitas ini.</CardDescription></CardHeader><CardContent>{staffQuery.isLoading ? <div className="space-y-3">{[1, 2, 3].map((item) => <Skeleton key={item} className="h-24 w-full" />)}</div> : staff.length === 0 ? <p className="rounded-lg border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">Belum ada petugas terdaftar. Buat akun pertama melalui formulir di samping.</p> : <div className="space-y-3">{staff.map((member) => <div key={member.id} className="flex flex-col gap-4 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><p className="truncate font-medium">{member.name || "Tanpa nama"}</p><p className="mt-1 truncate text-sm text-muted-foreground">{member.email || "—"}</p><p className="mt-2 text-xs text-muted-foreground">Ditambahkan {formatDate(member.createdAt)}</p></div><div className="flex flex-wrap items-center gap-2"><Badge className={member.isActive ? "gap-1 bg-emerald-600 hover:bg-emerald-600" : "gap-1 bg-slate-500 hover:bg-slate-500"}>{member.isActive ? <CircleCheck className="h-3.5 w-3.5" /> : null}{member.isActive ? "Aktif" : "Nonaktif"}</Badge><Button size="sm" variant="outline" disabled={setActive.isPending} onClick={() => setStaffToChange(member)}>{member.isActive ? "Nonaktifkan" : "Aktifkan"}</Button></div></div>)}</div>}</CardContent></Card>
        </div>
      </div>
      <AlertDialog open={Boolean(staffToChange)} onOpenChange={(open) => !open && setStaffToChange(null)}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{staffToChange?.isActive ? "Nonaktifkan akun petugas?" : "Aktifkan akun petugas?"}</AlertDialogTitle><AlertDialogDescription>{staffToChange?.isActive ? "Petugas tidak dapat masuk atau membuat laporan baru. Riwayat laporan yang sudah tercatat tetap aman." : "Petugas akan kembali dapat masuk dan membuat laporan untuk fasilitas ini."}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel disabled={setActive.isPending}>Batal</AlertDialogCancel><AlertDialogAction disabled={setActive.isPending} onClick={() => staffToChange && setActive.mutate({ staffId: staffToChange.id, isActive: !staffToChange.isActive })} className={staffToChange?.isActive ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" : "bg-emerald-600 text-white hover:bg-emerald-500"}>{setActive.isPending ? "Menyimpan..." : staffToChange?.isActive ? "Ya, nonaktifkan" : "Ya, aktifkan"}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    </DashboardLayout>
  );
}
