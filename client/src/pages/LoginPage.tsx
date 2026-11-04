import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { ShieldAlert, ArrowRight, Lock, Mail, UserPlus, Building2 } from "lucide-react";
import { useLocation } from "wouter";
import { getPostLoginPath } from "@/lib/authRoutes";

type FacilityKind = "puskesmas" | "fasyankes";

export default function LoginPage() {
  const [, setLocation] = useLocation();
  const [tab, setTab] = useState<"login" | "register">("login");

  // Login states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [shouldShakeLogin, setShouldShakeLogin] = useState(false);

  // Register states
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regOrganizationRole, setRegOrganizationRole] = useState<"facility_admin" | "facility_staff">("facility_admin");
  const [regFacilityKind, setRegFacilityKind] = useState<FacilityKind>("puskesmas");
  const [regFacilityId, setRegFacilityId] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);

  const utils = trpc.useUtils();
  const { data: puskesmasOptions } = trpc.facilities.puskesmas.useQuery();
  const { data: fasyankesOptions } = trpc.facilities.fasyankes.useQuery();
  const registrationFacilities = regFacilityKind === "puskesmas" ? (puskesmasOptions ?? []) : (fasyankesOptions ?? []);
  const presentLoginError = (message: string) => {
    setLoginError(message);
    setShouldShakeLogin(false);
    window.requestAnimationFrame(() => setShouldShakeLogin(true));
  };
  const localLoginMutation = trpc.auth.localLogin.useMutation({
    onSuccess: async (user) => {
      setLoginError(null);
      setShouldShakeLogin(false);
      utils.auth.me.setData(undefined, user);
      await utils.auth.me.invalidate();
      toast.success(`Berhasil masuk sebagai ${user.name} (${user.role})`);
      setLocation(getPostLoginPath(user));
    },
    onError: (err) => {
      presentLoginError(err.message || "Email atau kata sandi tidak dapat diverifikasi.");
      setIsLoading(false);
    },
  });

  const registerMutation = trpc.auth.register.useMutation({
    onSuccess: (res) => {
      toast.success(res.message);
      setIsRegistering(false);
      setTab("login");
      setRegName("");
      setRegEmail("");
      setRegPassword("");
      setRegFacilityId("");
    },
    onError: (err) => {
      toast.error(err.message || "Gagal melakukan pendaftaran");
      setIsRegistering(false);
    },
  });

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      presentLoginError("Masukkan username/email dan kata sandi terlebih dahulu.");
      return;
    }
    setIsLoading(true);
    try {
      await localLoginMutation.mutateAsync({
        email: email.trim(),
        password: password.trim(),
      });
    } catch {
      // The mutation onError callback already presents the user-facing message.
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName.trim() || !regEmail.trim() || !regPassword.trim() || !regFacilityId) {
      toast.error("Semua field pendaftaran wajib diisi");
      return;
    }
    if (regPassword.length < 6) {
      toast.error("Kata sandi minimal 6 karakter");
      return;
    }
    setIsRegistering(true);
    try {
      await registerMutation.mutateAsync({
        name: regName.trim(),
        email: regEmail.trim(),
        password: regPassword.trim(),
        facilityKind: regFacilityKind,
        facilityId: Number(regFacilityId),
        organizationRole: regOrganizationRole,
      });
    } catch {
      // The mutation onError callback already presents the user-facing message.
    } finally {
      setIsRegistering(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-950 via-slate-900 to-slate-950 flex items-center justify-center p-4">
      <div className="max-w-md w-full space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-teal-600/20 border border-teal-500/30 text-teal-400 mb-2 shadow-lg shadow-teal-950/50">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">DBD Jepara Surveillance</h1>
          <p className="text-sm text-slate-400">Sistem Pemantauan dan Pelaporan Kasus Demam Berdarah Kabupaten Jepara</p>
        </div>

        <Card className="border-slate-800 bg-slate-900/90 backdrop-blur shadow-2xl text-slate-100">
          <CardHeader className="space-y-1 pb-4">
            <div className="grid grid-cols-2 gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 mb-2">
              <button
                onClick={() => setTab("login")}
                className={`py-1.5 text-xs font-medium rounded-md transition-all ${
                  tab === "login" ? "bg-teal-600 text-white shadow" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Masuk Sistem
              </button>
              <button
                onClick={() => setTab("register")}
                className={`py-1.5 text-xs font-medium rounded-md transition-all ${
                  tab === "register" ? "bg-teal-600 text-white shadow" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Daftar Akun Baru
              </button>
            </div>
            <CardTitle className="text-xl">
              {tab === "login" ? "Masuk ke Sistem" : "Pendaftaran Akun Baru"}
            </CardTitle>
            <CardDescription className="text-slate-400">
              {tab === "login"
                ? "Masukkan kredensial resmi akun yang telah disetujui oleh Admin Dinkes."
                : regOrganizationRole === "facility_admin" ? "Daftarkan Admin Utama fasilitas. Setelah disetujui Dinkes, Admin Utama dapat membuat akun petugas." : "Daftarkan diri sebagai petugas. Permintaan akan masuk ke daftar persetujuan Admin Utama fasilitas."}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {tab === "login" ? (
              <>
                <form onSubmit={handleLogin} className={`space-y-3 ${shouldShakeLogin ? "login-error-shake" : ""}`} onAnimationEnd={() => setShouldShakeLogin(false)} noValidate>
                  {loginError ? <div role="alert" aria-live="assertive" className="flex items-start gap-2 rounded-lg border border-red-400/40 bg-red-950/40 px-3 py-2.5 text-sm text-red-100"><ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-300" /><div><p className="font-semibold">Tidak dapat masuk</p><p className="mt-0.5 text-xs leading-5 text-red-200">{loginError}</p></div></div> : null}
                  <div className="space-y-1.5">
                    <Label htmlFor="email" className="text-xs font-medium text-slate-300">Username atau Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                      <Input
                        id="email"
                        type="text"
                        value={email}
                        onChange={(e) => { setEmail(e.target.value); if (loginError) setLoginError(null); }}
                        placeholder="dinkesjepara atau nama@dinkes.go.id"
                        autoComplete="username"
                        className={`pl-9 bg-slate-950 text-slate-100 placeholder:text-slate-600 focus-visible:ring-teal-500 ${loginError ? "border-red-400/70 focus-visible:ring-red-400" : "border-slate-800"}`}
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="password" className="text-xs font-medium text-slate-300">Kata Sandi</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                      <Input
                        id="password"
                        type="password"
                        value={password}
                        onChange={(e) => { setPassword(e.target.value); if (loginError) setLoginError(null); }}
                        placeholder="••••••••"
                        className={`pl-9 bg-slate-950 text-slate-100 placeholder:text-slate-600 focus-visible:ring-teal-500 ${loginError ? "border-red-400/70 focus-visible:ring-red-400" : "border-slate-800"}`}
                        required
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="w-full bg-teal-600 hover:bg-teal-500 text-white font-medium mt-2 shadow-lg shadow-teal-900/40"
                    disabled={isLoading}
                  >
                    {isLoading ? "Memverifikasi..." : "Masuk ke Sistem"}
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </form>
              </>
            ) : (
              <form onSubmit={handleRegister} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="regOrganizationRole" className="text-xs font-medium text-slate-300">Jenis Pendaftaran</Label>
                  <select id="regOrganizationRole" value={regOrganizationRole} onChange={(e) => setRegOrganizationRole(e.target.value as "facility_admin" | "facility_staff")} className="w-full h-9 rounded-md border border-slate-800 bg-slate-950 px-3 text-sm text-slate-100 focus:outline-none focus:ring-1 focus:ring-teal-500"><option value="facility_admin">Admin Utama / Penanggung Jawab Fasilitas</option><option value="facility_staff">Petugas Layanan Kesehatan</option></select>
                  <p className="text-xs text-slate-500">{regOrganizationRole === "facility_admin" ? "Memerlukan persetujuan Admin Dinkes." : "Memerlukan persetujuan Admin Utama dari fasilitas yang dipilih."}</p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="regFacilityKind" className="text-xs font-medium text-slate-300">Jenis Fasilitas</Label>
                  <select
                    id="regFacilityKind"
                    value={regFacilityKind}
                    onChange={(e) => { setRegFacilityKind(e.target.value as FacilityKind); setRegFacilityId(""); }}
                    className="w-full h-9 rounded-md border border-slate-800 bg-slate-950 px-3 text-sm text-slate-100 focus:outline-none focus:ring-1 focus:ring-teal-500"
                  >
                    <option value="puskesmas">Puskesmas (Fasilitas Kesehatan Tingkat Pertama)</option>
                    <option value="fasyankes">Rumah Sakit / Fasyankes Rujukan</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="regFacilityId" className="text-xs font-medium text-slate-300">{regOrganizationRole === "facility_admin" ? "Fasilitas yang Dikelola" : "Fasilitas Tempat Bertugas"}</Label>
                  <select
                    id="regFacilityId"
                    value={regFacilityId}
                    onChange={(e) => setRegFacilityId(e.target.value)}
                    className="w-full h-9 rounded-md border border-slate-800 bg-slate-950 px-3 text-sm text-slate-100 focus:outline-none focus:ring-1 focus:ring-teal-500"
                    required
                  >
                    <option value="">Pilih fasilitas terdaftar</option>
                    {registrationFacilities.map((facility) => <option key={facility.id} value={facility.id}>{facility.name}</option>)}
                  </select>
                  <p className="text-xs text-slate-500">{regOrganizationRole === "facility_admin" ? "Satu fasilitas hanya dapat memiliki satu Admin Utama." : "Pendaftaran akan dikirim ke daftar persetujuan Admin Utama fasilitas ini."}</p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="regName" className="text-xs font-medium text-slate-300">{regOrganizationRole === "facility_admin" ? "Nama Admin Utama / Penanggung Jawab" : "Nama Petugas"}</Label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                    <Input
                      id="regName"
                      type="text"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder={regOrganizationRole === "facility_admin" ? "Contoh: Dr. Siti Rahma" : "Contoh: Budi Santoso"}
                      className="pl-9 bg-slate-950 border-slate-800 text-slate-100 placeholder:text-slate-600 focus-visible:ring-teal-500"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="regEmail" className="text-xs font-medium text-slate-300">{regOrganizationRole === "facility_admin" ? "Email Resmi Instansi" : "Email Petugas"}</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                    <Input
                      id="regEmail"
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder={regOrganizationRole === "facility_admin" ? "puskesmas@jeparakab.go.id" : "petugas@fasilitas.id"}
                      className="pl-9 bg-slate-950 border-slate-800 text-slate-100 placeholder:text-slate-600 focus-visible:ring-teal-500"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="regPassword" className="text-xs font-medium text-slate-300">Kata Sandi Baru (Min. 6 Karakter)</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                    <Input
                      id="regPassword"
                      type="password"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="••••••••"
                      className="pl-9 bg-slate-950 border-slate-800 text-slate-100 placeholder:text-slate-600 focus-visible:ring-teal-500"
                      required
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full bg-teal-600 hover:bg-teal-500 text-white font-medium mt-2 shadow-lg shadow-teal-900/40"
                  disabled={isRegistering}
                >
                  {isRegistering ? "Mengirim Pendaftaran..." : "Daftar & Kirim Permintaan"}
                  <UserPlus className="w-4 h-4 ml-2" />
                </Button>
              </form>
            )}
          </CardContent>

          <CardFooter className="flex flex-col text-center text-xs text-slate-500 border-t border-slate-800/80 pt-4 pb-4">
            <p>Sistem Keamanan Terenkripsi AES-256-GCM — Dinkes Kabupaten Jepara</p>
          </CardFooter>
        </Card>

        <div className="text-center">
          <Button
            variant="link"
            className="text-xs text-slate-400 hover:text-teal-400"
            onClick={() => setLocation("/map")}
          >
            ← Kembali ke Peta Interaktif Publik
          </Button>
        </div>
      </div>
    </div>
  );
}
