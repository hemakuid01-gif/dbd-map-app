import { Card } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CheckCircle2, Clock3, Loader2, XCircle } from "lucide-react";

const STATUS_STYLE = {
  Disetujui: { color: "#059669", icon: CheckCircle2, label: "Akun aktif" },
  Ditolak: { color: "#dc2626", icon: XCircle, label: "Penolakan tercatat" },
  Menunggu: { color: "#d97706", icon: Clock3, label: "Butuh keputusan" },
};

export default function AccountStatusChart() {
  const statsQuery = trpc.admin.accountOperations.stats.useQuery(undefined, {
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
  });

  if (statsQuery.isLoading) {
    return <Card className="flex min-h-80 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></Card>;
  }

  const stats = statsQuery.data ?? { approved: 0, rejected: 0, pending: 0 };
  const data = [
    { name: "Disetujui", total: stats.approved },
    { name: "Ditolak", total: stats.rejected },
    { name: "Menunggu", total: stats.pending },
  ];

  return (
    <Card className="overflow-hidden p-5 sm:p-6">
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <h2 className="font-semibold">Status Administrasi Akun</h2>
          <p className="mt-1 text-sm text-muted-foreground">Perbandingan akun aktif, permintaan pending, dan total penolakan yang tercatat dalam audit.</p>
        </div>
        <span className="rounded-full bg-teal-500/10 px-3 py-1 text-xs font-medium text-teal-700 dark:text-teal-300">Pembaruan 30 detik</span>
      </div>
      <div className="grid gap-5 lg:grid-cols-[1.45fr_1fr] lg:items-center">
        <div className="h-56 min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
              <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={12} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
              <Tooltip cursor={{ fill: "rgba(20, 184, 166, 0.08)" }} formatter={(value: number) => [value.toLocaleString("id-ID"), "Jumlah"]} />
              <Bar dataKey="total" radius={[7, 7, 0, 0]} maxBarSize={52}>
                {data.map((entry) => <Cell key={entry.name} fill={STATUS_STYLE[entry.name as keyof typeof STATUS_STYLE].color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="grid gap-3">
          {data.map((item) => {
            const config = STATUS_STYLE[item.name as keyof typeof STATUS_STYLE];
            const Icon = config.icon;
            return <div key={item.name} className="flex items-center gap-3 rounded-xl border bg-muted/20 p-3"><div className="rounded-lg p-2" style={{ backgroundColor: `${config.color}18`, color: config.color }}><Icon className="h-4 w-4" /></div><div className="min-w-0"><p className="text-sm font-medium">{item.name}</p><p className="text-xs text-muted-foreground">{config.label}</p></div><p className="ml-auto text-xl font-bold">{item.total.toLocaleString("id-ID")}</p></div>;
          })}
        </div>
      </div>
    </Card>
  );
}
