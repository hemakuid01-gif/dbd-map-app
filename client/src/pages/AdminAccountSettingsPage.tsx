import DashboardLayout from "@/components/DashboardLayout";
import ProfilePhotoCropDialog from "@/components/admin/ProfilePhotoCropDialog";
import ProfileAvatar, { AVATAR_PRESETS, type AvatarPresetId } from "@/components/admin/ProfileAvatar";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { assessPasswordStrength } from "@/lib/passwordStrength";
import { validateProfilePhotoFile } from "@/lib/profilePhotoValidation";
import { BadgeCheck, Camera, Eye, EyeOff, KeyRound, Loader2, ShieldCheck, Trash2, Upload, UserRound } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

const accountTypeLabels = {
  puskesmas: "Puskesmas",
  rs_fasyankes: "RS / Fasyankes",
  dinkes_operator: "Operator Dinkes",
} as const;

const organizationRoleLabels = {
  dinkes_admin: "Admin Dinkes",
  facility_admin: "Admin Utama Fasilitas",
  facility_staff: "Petugas Fasilitas",
} as const;

export default function AdminAccountSettingsPage() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(() => user?.profilePhotoUrl ?? null);
  const [avatarPreset, setAvatarPreset] = useState<string | null>(() => user?.avatarPreset ?? null);
  const [cropSource, setCropSource] = useState<string | null>(null);
  const [uploadStage, setUploadStage] = useState<"idle" | "preparing" | "uploading">("idle");
  const [isRemovePhotoOpen, setIsRemovePhotoOpen] = useState(false);
  const [displayName, setDisplayName] = useState(() => user?.name ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const changePassword = trpc.auth.changePassword.useMutation({
    onSuccess: () => {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmation("");
      toast.success("Kata sandi berhasil diperbarui.");
    },
    onError: (error) => toast.error(error.message || "Kata sandi belum dapat diperbarui."),
  });
  const updateProfile = trpc.auth.updateProfile.useMutation({
    onSuccess: ({ name }) => {
      setDisplayName(name);
      utils.auth.me.setData(undefined, (currentUser) => currentUser ? { ...currentUser, name } : currentUser);
      void utils.auth.me.invalidate();
      toast.success("Data diri berhasil diperbarui.");
    },
    onError: (error) => toast.error(error.message || "Data diri belum dapat diperbarui."),
  });
  const updateProfilePhoto = trpc.auth.updateProfilePhoto.useMutation({
    onSuccess: ({ url }) => {
      setProfilePhotoUrl(url);
      setAvatarPreset(null);
      setUploadStage("idle");
      utils.auth.me.setData(undefined, (currentUser) => currentUser ? { ...currentUser, profilePhotoUrl: url, avatarPreset: null } : currentUser);
      void utils.auth.me.invalidate();
      toast.success("Foto profil berhasil diperbarui.");
    },
    onError: (error) => {
      setUploadStage("idle");
      toast.error(error.message || "Foto profil belum dapat diunggah.");
    },
  });
  const removeProfilePhoto = trpc.auth.removeProfilePhoto.useMutation({
    onSuccess: () => {
      setProfilePhotoUrl(null);
      setAvatarPreset(null);
      setIsRemovePhotoOpen(false);
      utils.auth.me.setData(undefined, (currentUser) => currentUser ? { ...currentUser, profilePhotoUrl: null, avatarPreset: null } : currentUser);
      void utils.auth.me.invalidate();
      toast.success("Foto profil dihapus. Avatar bawaan dipulihkan.");
    },
    onError: (error) => toast.error(error.message || "Foto profil belum dapat dihapus."),
  });
  const setAvatarPresetMutation = trpc.auth.setAvatarPreset.useMutation({
    onSuccess: ({ preset }) => {
      setProfilePhotoUrl(null);
      setAvatarPreset(preset);
      utils.auth.me.setData(undefined, (currentUser) => currentUser ? { ...currentUser, profilePhotoUrl: null, avatarPreset: preset } : currentUser);
      void utils.auth.me.invalidate();
      toast.success(preset ? "Avatar bawaan berhasil dipilih." : "Avatar bawaan dengan inisial dipulihkan.");
    },
    onError: (error) => toast.error(error.message || "Avatar bawaan belum dapat diperbarui."),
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

  const submitProfileUpdate = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (displayName.trim().length < 2) {
      toast.error("Nama minimal 2 karakter.");
      return;
    }
    updateProfile.mutate({ name: displayName.trim() });
  };

  const accountType = user?.accountType ? accountTypeLabels[user.accountType] : "Akun Dinkes";
  const organizationRole = user?.role === "admin" ? "Admin Dinkes" : user?.organizationRole ? organizationRoleLabels[user.organizationRole] : "Pengguna";

  const handleProfilePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const validation = validateProfilePhotoFile(file);
    if (!validation.valid) {
      toast.error(validation.error);
      event.target.value = "";
      return;
    }

    setUploadStage("preparing");
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setCropSource(reader.result);
      setUploadStage("idle");
    };
    reader.onerror = () => {
      setUploadStage("idle");
      toast.error("Foto tidak dapat dibaca. Silakan pilih berkas lain.");
    };
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const applyCroppedPhoto = (croppedPhoto: string) => {
    setCropSource(null);
    setUploadStage("uploading");
    updateProfilePhoto.mutate({ imageData: croppedPhoto });
  };

  const chooseAvatarPreset = (preset: AvatarPresetId | null) => {
    setAvatarPresetMutation.mutate({ preset });
  };

  const isPhotoBusy = uploadStage !== "idle" || updateProfilePhoto.isPending || removeProfilePhoto.isPending || setAvatarPresetMutation.isPending;
  const progressValue = uploadStage === "preparing" ? 35 : uploadStage === "uploading" ? 72 : 0;
  const progressLabel = uploadStage === "preparing" ? "Menyiapkan editor foto..." : "Mengunggah foto profil dengan aman...";
  const passwordStrength = assessPasswordStrength(newPassword);

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-4xl space-y-6">
        <section>
          <p className="text-sm font-medium text-teal-700">Profil & Keamanan</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Pengaturan Akun</h1>
          <p className="mt-2 text-sm text-muted-foreground">Perbarui data diri, avatar, dan kata sandi untuk menjaga keamanan akses akun.</p>
        </section>

        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg"><UserRound className="h-5 w-5 text-teal-600" /> Informasi Akun</CardTitle>
              <CardDescription>Data identitas akun yang sedang digunakan.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex items-center gap-4 rounded-xl border bg-muted/30 p-4">
                <ProfileAvatar name={user?.name} photoUrl={profilePhotoUrl} preset={avatarPreset} className="h-14 w-14" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{user?.name || "Pengguna"}</p>
                  <p className="truncate text-sm text-muted-foreground">{user?.email || "-"}</p>
                  <input ref={photoInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleProfilePhotoChange} />
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => photoInputRef.current?.click()} disabled={isPhotoBusy}>
                      {isPhotoBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                      {isPhotoBusy ? "Memproses..." : profilePhotoUrl ? "Ganti foto" : "Unggah foto"}
                    </Button>
                    {profilePhotoUrl ? <Button type="button" variant="outline" size="sm" className="gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => setIsRemovePhotoOpen(true)} disabled={isPhotoBusy}><Trash2 className="h-3.5 w-3.5" /> Hapus foto</Button> : null}
                  </div>
                </div>
              </div>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><Camera className="h-3.5 w-3.5" /> JPG, PNG, atau WEBP maksimal 2 MB. Sesuaikan crop persegi sebelum diunggah.</p>
              {uploadStage !== "idle" ? <div className="space-y-2 rounded-lg border bg-muted/30 p-3" role="status"><div className="flex items-center justify-between gap-3 text-xs font-medium"><span>{progressLabel}</span><span>{progressValue}%</span></div><Progress value={progressValue} className="h-2" /></div> : null}
              <form onSubmit={submitProfileUpdate} className="space-y-3 border-t pt-4"><div className="space-y-2"><Label htmlFor="profile-name">Nama tampilan</Label><Input id="profile-name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={160} autoComplete="name" required /><p className="text-xs text-muted-foreground">Nama ini tampil pada header dan menu profil akun.</p></div><Button type="submit" variant="outline" size="sm" className="w-full" disabled={updateProfile.isPending}>{updateProfile.isPending ? "Menyimpan..." : "Simpan Data Diri"}</Button></form>
              <section className="space-y-3 border-t pt-4" aria-labelledby="avatar-preset-title">
                <div><p id="avatar-preset-title" className="text-sm font-medium">Pilih avatar bawaan</p><p className="mt-1 text-xs text-muted-foreground">Gunakan identitas visual tanpa mengunggah foto pribadi.</p></div>
                <div className="grid grid-cols-5 gap-2">
                  <button type="button" title="Avatar inisial" aria-label="Pilih avatar inisial" onClick={() => chooseAvatarPreset(null)} disabled={isPhotoBusy} className={`rounded-xl border p-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${!profilePhotoUrl && !avatarPreset ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-muted"}`}>
                    <ProfileAvatar name={user?.name} className="mx-auto h-10 w-10" />
                  </button>
                  {AVATAR_PRESETS.map((preset) => <button key={preset.id} type="button" title={preset.label} aria-label={`Pilih avatar ${preset.label}`} onClick={() => chooseAvatarPreset(preset.id)} disabled={isPhotoBusy} className={`rounded-xl border p-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${!profilePhotoUrl && avatarPreset === preset.id ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-muted"}`}><ProfileAvatar name={user?.name} preset={preset.id} className="mx-auto h-10 w-10" /></button>)}
                </div>
                {setAvatarPresetMutation.isPending ? <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Memperbarui avatar di seluruh aplikasi...</p> : null}
              </section>
              <dl className="space-y-3 text-sm">
                <div className="flex items-start justify-between gap-4 border-b pb-3"><dt className="text-muted-foreground">Peran</dt><dd className="font-medium">{organizationRole}</dd></div>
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
                  <div className="relative"><Input id="current-password" className="pr-10" type={showCurrentPassword ? "text" : "password"} value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} autoComplete="current-password" required /><button type="button" onClick={() => setShowCurrentPassword((visible) => !visible)} aria-label={showCurrentPassword ? "Sembunyikan kata sandi saat ini" : "Tampilkan kata sandi saat ini"} title={showCurrentPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} className="absolute inset-y-0 right-0 inline-flex w-10 items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">{showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-password">Kata sandi baru</Label>
                  <div className="relative"><Input id="new-password" className="pr-10" type={showNewPassword ? "text" : "password"} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} autoComplete="new-password" minLength={6} required /><button type="button" onClick={() => setShowNewPassword((visible) => !visible)} aria-label={showNewPassword ? "Sembunyikan kata sandi baru" : "Tampilkan kata sandi baru"} title={showNewPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} className="absolute inset-y-0 right-0 inline-flex w-10 items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">{showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div>
                  <div className="rounded-lg border bg-muted/30 p-3" aria-live="polite"><div className="flex items-center justify-between gap-3 text-xs"><span className="text-muted-foreground">Kekuatan kata sandi</span><span className="font-semibold">{passwordStrength.label}</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full transition-[width] duration-200 ${passwordStrength.colorClass}`} style={{ width: `${passwordStrength.percent}%` }} /></div><p className="mt-2 text-xs leading-5 text-muted-foreground">{passwordStrength.guidance}</p></div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm-password">Konfirmasi kata sandi baru</Label>
                  <div className="relative"><Input id="confirm-password" className="pr-10" type={showConfirmation ? "text" : "password"} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} autoComplete="new-password" minLength={6} required /><button type="button" onClick={() => setShowConfirmation((visible) => !visible)} aria-label={showConfirmation ? "Sembunyikan konfirmasi kata sandi" : "Tampilkan konfirmasi kata sandi"} title={showConfirmation ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} className="absolute inset-y-0 right-0 inline-flex w-10 items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">{showConfirmation ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div>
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
      <ProfilePhotoCropDialog
        source={cropSource}
        open={Boolean(cropSource)}
        onOpenChange={(open) => { if (!open) setCropSource(null); }}
        onConfirm={applyCroppedPhoto}
      />
      <AlertDialog open={isRemovePhotoOpen} onOpenChange={setIsRemovePhotoOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus foto profil?</AlertDialogTitle>
            <AlertDialogDescription>Foto saat ini akan tidak lagi digunakan dan akun Anda kembali memakai avatar bawaan dengan inisial nama.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={removeProfilePhoto.isPending}>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={() => removeProfilePhoto.mutate()} disabled={removeProfilePhoto.isPending} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {removeProfilePhoto.isPending ? "Menghapus..." : "Hapus foto"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
