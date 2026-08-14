import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { ShieldAlert, UserCheck, Stethoscope, ArrowRight, Lock, Mail, UserPlus, Building2 } from "lucide-react";
import { useLocation } from "wouter";

export default function LoginPage() {
  const [, setLocation] = useLocation();
  const [tab, setTab] = useState<"login" | "register">("login");

  // Login states
  const [email, setEmail] = useState("admin.jepara@dinkes.go.id");
  const [password, setPassword] = useState("jepara2026");
  const [isLoading, setIsLoading] = useState(false);

  // Register states
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regAccountType, setRegAccountType] = useState<"puskesmas" | "rs_fasyankes" | "dinkes_operator">("puskesmas");
  const [isRegistering, setIsRegistering] = useState(false);

  const utils = trpc.useUtils();
  const localLoginMutation = trpc.auth.localLogin.useMutation({
    onSuccess: async (user) => {
      utils.auth.me.setData(undefined, user);
      await utils.auth.me.invalidate();
      toast.success(`Berhasil masuk sebagai ${user.name} (${user.role})`);
      if (user.role === "admin") {
        setLocation("/admin");
      } else {
        setLocation("/map");
      }
    },
    onError: (err) => {
      toast.error(err.message || "Gagal melakukan login");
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
    },
    onError: (err) => {
      toast.error(err.message || "Gagal melakukan pendaftaran");
      setIsRegistering(false);
    },
  });

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      toast.error("Masukkan email dan kata sandi");
      return;
    }
    setIsLoading(true);
    await localLoginMutation.mutateAsync({
      email: email.trim(),
      password: password.trim(),
    });
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName.trim() || !regEmail.trim() || !regPassword.trim()) {
      toast.error("Semua field pendaftaran wajib diisi");
      return;
    }
    if (regPassword.length < 6) {
      toast.error("Kata sandi minimal 6 karakter");
      return;
    }
    setIsRegistering(true);
    await registerMutation.mutateAsync({
      name: regName.trim(),
      email: regEmail.trim(),
      password: regPassword.trim(),
      accountType: regAccountType,
    });
  };

  const handleQuickLogin = (presetEmail: string, presetPass: string) => {
    setEmail(presetEmail);
    setPassword(presetPass);
    setIsLoading(true);
    localLoginMutation.mutate({
      email: presetEmail,
      password: presetPass,
    });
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
                ? "Pilih akun uji coba cepat atau masukkan kredensial resmi Anda."
                : "Pilih jenis akun Anda. Akun baru memerlukan konfirmasi dari Admin Dinkes sebelum aktif."}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {tab === "login" ? (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    className="border-slate-700 bg-slate-800/60 hover:bg-teal-950/50 hover:border-teal-600 text-xs justify-start h-auto py-2.5 px-3 text-slate-200"
                    onClick={() => handleQuickLogin("admin.jepara@dinkes.go.id", "jepara2026")}
                  >
                    <UserCheck className="w-4 h-4 mr-2 text-teal-400 shrink-0" />
                    <div className="text-left truncate">
                      <div className="font-semibold truncate">Admin Dinkes</div>
                      <div className="text-[10px] text-slate-400 truncate">Akses penuh admin</div>
                    </div>
                  </Button>
                  <Button
                    variant="outline"
                    className="border-slate-700 bg-slate-800/60 hover:bg-teal-950/50 hover:border-teal-600 text-xs justify-start h-auto py-2.5 px-3 text-slate-200"
                    onClick={() => handleQuickLogin("puskesmas.mayong@jeparakab.go.id", "jepara2026")}
                  >
                    <Stethoscope className="w-4 h-4 mr-2 text-blue-400 shrink-0" />
                    <div className="text-left truncate">
                      <div className="font-semibold truncate">Fasyankes/User</div>
                      <div className="text-[10px] text-slate-400 truncate">Petugas Puskesmas</div>
                    </div>
                  </Button>
                </div>

                <div className="relative flex py-2 items-center">
                  <div className="flex-grow border-t border-slate-800"></div>
                  <span className="flex-shrink mx-4 text-xs text-slate-500 uppercase tracking-wider">Atau Kredensial</span>
                  <div className="flex-grow border-t border-slate-800"></div>
                </div>

                <form onSubmit={handleLogin} className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="email" className="text-xs font-medium text-slate-300">Email Instansi</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                      <Input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="nama@dinkes.go.id"
                        className="pl-9 bg-slate-950 border-slate-800 text-slate-100 placeholder:text-slate-600 focus-visible:ring-teal-500"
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
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="pl-9 bg-slate-950 border-slate-800 text-slate-100 placeholder:text-slate-600 focus-visible:ring-teal-500"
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
                  <Label htmlFor="regAccountType" className="text-xs font-medium text-slate-300">Jenis Akun</Label>
                  <select
                    id="regAccountType"
                    value={regAccountType}
                    onChange={(e) => setRegAccountType(e.target.value as any)}
                    className="w-full h-9 rounded-md border border-slate-800 bg-slate-950 px-3 text-sm text-slate-100 focus:outline-none focus:ring-1 focus:ring-teal-500"
                  >
                    <option value="puskesmas">Puskesmas (Fasilitas Kesehatan Tingkat Pertama)</option>
                    <option value="rs_fasyankes">Rumah Sakit / Fasyankes Rujukan</option>
                    <option value="dinkes_operator">Operator / Admin Dinkes Jepara</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="regName" className="text-xs font-medium text-slate-300">Nama Lengkap / Nama Instansi</Label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                    <Input
                      id="regName"
                      type="text"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Contoh: Puskesmas Mayong / Dr. Siti"
                      className="pl-9 bg-slate-950 border-slate-800 text-slate-100 placeholder:text-slate-600 focus-visible:ring-teal-500"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="regEmail" className="text-xs font-medium text-slate-300">Email Resmi Instansi</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                    <Input
                      id="regEmail"
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="puskesmas@jeparakab.go.id"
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
