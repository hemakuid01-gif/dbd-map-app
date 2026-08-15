import DashboardLayout from "@/components/DashboardLayout";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { BadgeCheck, Camera, KeyRound, Loader2, ShieldCheck, Upload, UserRound } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

const accountTypeLabels = {
  puskesmas: "Puskesmas",
  rs_fasyankes: "RS / Fasyankes",
  dinkes_operator: "Operator Dinkes",
} as const;

export default function AdminAccountSettingsPage() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(() => user?.profilePhotoUrl ?? null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const changePassword = trpc.auth.changePassword.useMutation({
    onSuccess: () => {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmation("");
      toast.success("Kata sandi berhasil diperbarui.");
    },
    onError: (error) => toast.error(error.message || "Kata sandi belum dapat diperbarui."),
  });
  const updateProfilePhoto = trpc.auth.updateProfilePhoto.useMutation({
    onSuccess: ({ url }) => {
      setProfilePhotoUrl(url);
      utils.auth.me.setData(undefined, (currentUser) => currentUser ? { ...currentUser, profilePhotoUrl: url } : currentUser);
      toast.success("Foto profil berhasil diperbarui.");
    },
    onError: (error) => toast.error(error.message || "Foto profil belum dapat diunggah."),
  });

  const submitPasswordChange = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (newPassword.length < 6) {
      toast.error("Kata sandi baru minimal 6 karakter.");
      return;
    }
    if (newPassword !== confirmation) {
      toast.error("Konfirmasi kata sandi baru belum sesuai.");
      return;
    }
    changePassword.mutate({ currentPassword, newPassword });
  };

  const accountType = user?.accountType ? accountTypeLabels[user.accountType] : "Akun Dinkes";

  const handleProfilePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const supportedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!supportedTypes.includes(file.type)) {
      toast.error("Gunakan foto berformat JPG, PNG, atau WEBP.");
      event.target.value = "";
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Ukuran foto maksimal 2 MB.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") updateProfilePhoto.mutate({ imageData: reader.result });
    };
    reader.onerror = () => toast.error("Foto tidak dapat dibaca. Silakan pilih berkas lain.");
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-4xl space-y-6">
        <section>
          <p className="text-sm font-medium text-teal-700">Profil Admin</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Pengaturan Akun</h1>
          <p className="mt-2 text-sm text-muted-foreground">Lihat detail akun dan perbarui kata sandi untuk menjaga keamanan akses admin.</p>
        </section>

        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg"><UserRound className="h-5 w-5 text-teal-600" /> Informasi Akun</CardTitle>
              <CardDescription>Data identitas akun yang sedang digunakan.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex items-center gap-4 rounded-xl border bg-muted/30 p-4">
                <Avatar className="h-14 w-14 border bg-background">
                  {profilePhotoUrl ? <AvatarImage src={profilePhotoUrl} alt={`Foto profil ${user?.name || "Admin Dinkes"}`} /> : null}
                  <AvatarFallback className="bg-teal-100 font-semibold text-teal-800">{user?.name?.charAt(0).toUpperCase() || "A"}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{user?.name || "Admin Dinkes"}</p>
                  <p className="truncate text-sm text-muted-foreground">{user?.email || "-"}</p>
                  <input ref={photoInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleProfilePhotoChange} />
                  <Button type="button" variant="outline" size="sm" className="mt-3 gap-1.5" onClick={() => photoInputRef.current?.click()} disabled={updateProfilePhoto.isPending}>
                    {updateProfilePhoto.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                    {updateProfilePhoto.isPending ? "Mengunggah..." : "Unggah foto"}
                  </Button>
                </div>
              </div>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><Camera className="h-3.5 w-3.5" /> JPG, PNG, atau WEBP dengan ukuran maksimal 2 MB.</p>
              <dl className="space-y-3 text-sm">
                <div className="flex items-start justify-between gap-4 border-b pb-3"><dt className="text-muted-foreground">Peran</dt><dd className="font-medium">{user?.role === "admin" ? "Admin Dinkes" : "Pengguna"}</dd></div>
                <div className="flex items-start justify-between gap-4 border-b pb-3"><dt className="text-muted-foreground">Kategori akun</dt><dd className="font-medium text-right">{accountType}</dd></div>
                <div className="flex items-start justify-between gap-4"><dt className="text-muted-foreground">Status</dt><dd className="inline-flex items-center gap-1 font-medium text-emerald-700"><BadgeCheck className="h-4 w-4" /> Disetujui</dd></div>
              </dl>
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg"><KeyRound className="h-5 w-5 text-teal-600" /> Ubah Kata Sandi</CardTitle>
              <CardDescription>Gunakan kata sandi yang unik dan tidak dibagikan kepada pihak lain.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={submitPasswordChange} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="current-password">Kata sandi saat ini</Label>
                  <Input id="current-password" type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} autoComplete="current-password" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-password">Kata sandi baru</Label>
                  <Input id="new-password" type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} autoComplete="new-password" minLength={6} required />
                  <p className="text-xs text-muted-foreground">Minimal 6 karakter.</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm-password">Konfirmasi kata sandi baru</Label>
                  <Input id="confirm-password" type="password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} autoComplete="new-password" minLength={6} required />
                </div>
                <div className="flex items-start gap-2 rounded-lg border border-teal-100 bg-teal-50 p-3 text-xs leading-5 text-teal-900"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" /> Perubahan kata sandi akan tercatat pada riwayat aktivitas autentikasi.</div>
                <Button type="submit" className="w-full gap-2" disabled={changePassword.isPending}>
                  {changePassword.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                  Simpan Kata Sandi Baru
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
