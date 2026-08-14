import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { ShieldAlert, UserCheck, Stethoscope, ArrowRight, Lock, Mail } from "lucide-react";
import { useLocation } from "wouter";

export default function LoginPage() {
  const [, setLocation] = useLocation();
  const [email, setEmail] = useState("admin.jepara@dinkes.go.id");
  const [password, setPassword] = useState("jepara2026");
  const [name, setName] = useState("Admin Dinkes Jepara");
  const [role, setRole] = useState<"admin" | "user">("admin");
  const [isLoading, setIsLoading] = useState(false);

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

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error("Masukkan email terlebih dahulu");
      return;
    }
    setIsLoading(true);
    await localLoginMutation.mutateAsync({
      email: email.trim(),
      password: password.trim() || undefined,
      role,
      name: name.trim() || undefined,
    });
  };

  const handleQuickLogin = (presetEmail: string, presetName: string, presetRole: "admin" | "user") => {
    setEmail(presetEmail);
    setPassword("jepara2026");
    setName(presetName);
    setRole(presetRole);
    setIsLoading(true);
    localLoginMutation.mutate({
      email: presetEmail,
      password: "jepara2026",
      role: presetRole,
      name: presetName,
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
          <CardHeader className="space-y-1">
            <CardTitle className="text-xl">Masuk ke Sistem</CardTitle>
            <CardDescription className="text-slate-400">
              Pilih akun cepat di bawah atau masukkan email Anda untuk masuk secara instan.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Quick login presets */}
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                className="border-slate-700 bg-slate-800/60 hover:bg-teal-950/50 hover:border-teal-600 text-xs justify-start h-auto py-2.5 px-3 text-slate-200"
                onClick={() => handleQuickLogin("admin.jepara@dinkes.go.id", "Admin Dinkes Jepara", "admin")}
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
                onClick={() => handleQuickLogin("puskesmas.mayong@jeparakab.go.id", "Puskesmas Mayong", "user")}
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
              <span className="flex-shrink mx-4 text-xs text-slate-500 uppercase tracking-wider">Atau Masuk Manual</span>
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
                <Label htmlFor="password" className="text-xs font-medium text-slate-300">Kata Sandi (Opsional / jepara2026)</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pl-9 bg-slate-950 border-slate-800 text-slate-100 placeholder:text-slate-600 focus-visible:ring-teal-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-xs font-medium text-slate-300">Nama Lengkap / Instansi</Label>
                <Input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Dr. Budi Santoso"
                  className="bg-slate-950 border-slate-800 text-slate-100 placeholder:text-slate-600 focus-visible:ring-teal-500"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="role" className="text-xs font-medium text-slate-300">Peran Sistem (Role)</Label>
                <select
                  id="role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as "admin" | "user")}
                  className="w-full h-9 rounded-md border border-slate-800 bg-slate-950 px-3 text-sm text-slate-100 focus:outline-none focus:ring-1 focus:ring-teal-500"
                >
                  <option value="admin">Administrator (Akses Penuh / Report / Management)</option>
                  <option value="user">Operator / Fasyankes (Akses Publik & Peta)</option>
                </select>
              </div>

              <Button
                type="submit"
                className="w-full bg-teal-600 hover:bg-teal-500 text-white font-medium mt-2 shadow-lg shadow-teal-900/40"
                disabled={isLoading}
              >
                {isLoading ? "Memproses..." : "Masuk ke Sistem"}
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </form>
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
