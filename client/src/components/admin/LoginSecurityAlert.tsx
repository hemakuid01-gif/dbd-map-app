import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { AlertTriangle, ShieldAlert, TriangleAlert } from "lucide-react";
import { Link } from "wouter";

export default function LoginSecurityAlert() {
  const alertQuery = trpc.admin.security.loginAlert.useQuery(undefined, {
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
  });
  const alert = alertQuery.data;

  if (!alert || alert.level === "normal") return null;

  const isCritical = alert.level === "critical";
  const Icon = isCritical ? ShieldAlert : TriangleAlert;
  const tone = isCritical
    ? "border-red-500/40 bg-red-500/10 text-red-950 dark:text-red-100"
    : "border-amber-500/40 bg-amber-500/10 text-amber-950 dark:text-amber-100";
  const iconTone = isCritical ? "bg-red-500 text-white" : "bg-amber-500 text-white";
  const heading = isCritical ? "Peringatan keamanan: rate limiting terpicu" : "Perhatian: lonjakan login gagal terdeteksi";

  return (
    <section className={`rounded-2xl border p-5 shadow-sm ${tone}`} role="alert" aria-live="polite">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-3">
          <div className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconTone}`}><Icon className="h-5 w-5" /></div>
          <div>
            <h2 className="font-semibold">{heading}</h2>
            <p className="mt-1 text-sm leading-6 opacity-85">Terdapat <strong>{alert.failedAttempts}</strong> login mencurigakan dalam {alert.windowMinutes} menit terakhir, termasuk <strong>{alert.rateLimitedAttempts}</strong> permintaan yang dibatasi sistem.</p>
            {alert.topTargets.length > 0 && <p className="mt-1 text-xs opacity-75">Target terbanyak: {alert.topTargets.map((target) => `${target.email} (${target.total})`).join(", ")}</p>}
          </div>
        </div>
        <Button asChild variant="outline" className="border-current bg-transparent hover:bg-white/30"><Link href="/admin/activity"><AlertTriangle className="mr-2 h-4 w-4" /> Tinjau Riwayat</Link></Button>
      </div>
    </section>
  );
}
