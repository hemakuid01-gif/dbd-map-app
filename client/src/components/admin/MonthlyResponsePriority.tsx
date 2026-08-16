import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CalendarDays, CheckCircle2, CircleAlert, ClipboardCheck, Loader2, Minus, ShieldAlert, TrendingDown, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { getPriorityTrendPresentation } from "@/lib/priorityTrend";

type PriorityLevel = "normal" | "monitor" | "high" | "critical";

const priorityMeta: Record<PriorityLevel, { label: string; className: string; icon: typeof CheckCircle2 }> = {
  normal: { label: "Normal", className: "border-emerald-200 bg-emerald-50 text-emerald-800", icon: CheckCircle2 },
  monitor: { label: "Pantau", className: "border-amber-200 bg-amber-50 text-amber-800", icon: CircleAlert },
  high: { label: "Tinggi", className: "border-orange-200 bg-orange-50 text-orange-800", icon: AlertTriangle },
  critical: { label: "Sangat Tinggi", className: "border-red-200 bg-red-50 text-red-800", icon: ShieldAlert },
};

function formatPeriod(period: string | null) {
  if (!period) return "Belum ada periode";
  return new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(`${period}-01T00:00:00Z`));
}

function PriorityContentSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-live="polite">
      <span className="sr-only">Memuat prioritas wilayah untuk periode yang dipilih.</span>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-hidden="true">
        {["normal", "monitor", "high", "critical"].map((level) => (
          <div key={level} className="rounded-xl border border-slate-200 bg-white p-3">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="mt-3 h-8 w-10" />
            <Skeleton className="mt-2 h-3 w-16" />
          </div>
        ))}
      </div>
      <div className="space-y-3" aria-hidden="true">
        {[1, 2, 3].map((row) => (
          <div key={row} className="rounded-xl border bg-card p-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:justify-between">
              <div className="space-y-2"><Skeleton className="h-5 w-36" /><Skeleton className="h-4 w-full max-w-lg" /></div>
              <div className="flex gap-4"><Skeleton className="h-10 w-12" /><Skeleton className="h-10 w-12" /><Skeleton className="h-10 w-20" /></div>
            </div>
            <Skeleton className="mt-4 h-9 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function MonthlyResponsePriority() {
  const [selectedPeriod, setSelectedPeriod] = useState<string | undefined>();
  const [isChangingPeriod, setIsChangingPeriod] = useState(false);
  const periodsQuery = trpc.cases.monthlyAreaPriorityPeriods.useQuery(undefined, {
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
  });
  const periods = periodsQuery.data ?? [];

  useEffect(() => {
    if (!selectedPeriod && periods[0]) setSelectedPeriod(periods[0]);
  }, [periods, selectedPeriod]);

  const priorityInput = useMemo(
    () => selectedPeriod ? { period: selectedPeriod } : undefined,
    [selectedPeriod],
  );
  const priorityQuery = trpc.cases.monthlyAreaPriorities.useQuery(priorityInput, {
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
  });

  useEffect(() => {
    const selectedDataLoaded = priorityQuery.data?.period === selectedPeriod && !priorityQuery.isFetching;
    if (isChangingPeriod && (selectedDataLoaded || priorityQuery.isError)) setIsChangingPeriod(false);
  }, [isChangingPeriod, priorityQuery.data?.period, priorityQuery.isError, priorityQuery.isFetching, selectedPeriod]);

  const handlePeriodChange = (period: string) => {
    if (period === selectedPeriod) return;
    setIsChangingPeriod(true);
    setSelectedPeriod(period);
  };

  const areas = priorityQuery.data?.areas ?? [];
  const counts = areas.reduce<Record<PriorityLevel, number>>((accumulator, area) => {
    accumulator[area.priorityLevel] += 1;
    return accumulator;
  }, { normal: 0, monitor: 0, high: 0, critical: 0 });
  const showContentSkeleton = isChangingPeriod || (priorityQuery.isLoading && !priorityQuery.isError);

  return (
    <Card className="overflow-hidden border-slate-200 shadow-sm">
      <CardHeader className="border-b bg-gradient-to-r from-slate-50 to-teal-50/70">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg"><ClipboardCheck className="h-5 w-5 text-teal-700" /> Prioritas Penanggulangan</CardTitle>
            <CardDescription className="mt-1">Ringkasan wilayah berdasarkan pasien tercatat, perubahan dari bulan sebelumnya, dan status meninggal.</CardDescription>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:items-end">
            <span className="text-xs font-medium text-slate-600">Bulan & Tahun</span>
            {periods.length > 0 ? (
              <Select value={selectedPeriod ?? periods[0]} onValueChange={handlePeriodChange} disabled={isChangingPeriod}>
                <SelectTrigger aria-label="Pilih bulan dan tahun prioritas" aria-busy={isChangingPeriod} className="w-full bg-white sm:w-52">
                  {isChangingPeriod ? <Loader2 className="h-4 w-4 animate-spin text-teal-700" /> : <CalendarDays className="h-4 w-4 text-teal-700" />}
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {periods.map((period) => <SelectItem key={period} value={period}>{formatPeriod(period)}</SelectItem>)}
                </SelectContent>
              </Select>
            ) : (
              <Badge variant="outline" className="w-fit border-teal-200 bg-white text-teal-800">Memuat periode…</Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-5 pt-5">
        {showContentSkeleton ? <PriorityContentSkeleton /> : priorityQuery.isError ? (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">Prioritas wilayah belum dapat dimuat. Silakan coba beberapa saat lagi.</div>
        ) : areas.length === 0 ? (
          <div className="rounded-lg border border-dashed p-5 text-center">
            <p className="font-medium">Belum ada laporan pasien untuk dihitung.</p>
            <p className="mt-1 text-sm text-muted-foreground">Panel ini akan aktif setelah laporan pasien pada suatu bulan tersedia.</p>
          </div>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {(Object.keys(priorityMeta) as PriorityLevel[]).map((level) => {
                const meta = priorityMeta[level];
                const Icon = meta.icon;
                return (
                  <div key={level} className={`rounded-xl border p-3 ${meta.className}`}>
                    <div className="flex items-center justify-between"><span className="text-xs font-medium">{meta.label}</span><Icon className="h-4 w-4" /></div>
                    <p className="mt-2 text-2xl font-bold">{counts[level]}</p>
                    <p className="text-xs opacity-80">Kecamatan</p>
                  </div>
                );
              })}
            </div>

            <div className="space-y-3">
              {areas.slice(0, 5).map((area) => {
                const meta = priorityMeta[area.priorityLevel];
                const Icon = meta.icon;
                const trend = getPriorityTrendPresentation(area.growthPercent);
                const TrendIcon = trend.direction === "rising" ? TrendingUp : trend.direction === "falling" ? TrendingDown : Minus;
                return (
                  <article key={area.regencyId} className="rounded-xl border bg-card p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{area.regencyName}</h3><Badge variant="outline" className={meta.className}><Icon className="mr-1 h-3.5 w-3.5" />{meta.label}</Badge></div>
                        <p className="mt-2 text-sm text-muted-foreground">{area.reasons.join(" ")}</p>
                      </div>
                      <div className="flex gap-4 text-sm sm:text-right">
                        <div><p className="text-xs text-muted-foreground">Pasien</p><p className="font-semibold">{area.patientCount}</p></div>
                        <div><p className="text-xs text-muted-foreground">Meninggal</p><p className="font-semibold">{area.deathCount}</p></div>
                        <div><p className="text-xs text-muted-foreground">Tren</p><span className={`mt-1 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ${trend.className}`} aria-label={`${trend.label}: ${trend.valueLabel} dibanding bulan sebelumnya`}><TrendIcon aria-hidden="true" className="h-3.5 w-3.5" />{trend.valueLabel}<span className="sr-only">, {trend.label}</span></span></div>
                      </div>
                    </div>
                    <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700"><span className="font-medium">Arahan:</span> {area.responseGuidance}</p>
                  </article>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground">Level ini adalah dukungan keputusan berbasis data. Tindakan lapangan tetap mengikuti SOP dan keputusan Dinkes.</p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
