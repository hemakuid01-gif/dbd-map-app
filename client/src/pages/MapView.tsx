import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Loader2,
  MapPin,
  AlertTriangle,
  Users,
  Zap,
  Download,
  ArrowLeft,
  Info,
  Layers3,
  RotateCcw,
} from "lucide-react";
import { MapView } from "@/components/Map";
import { HeatmapLayer } from "@/components/HeatmapLayer";
import ChoroplethLayer from "@/components/ChoroplethLayer";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { usePolling } from "@/hooks/usePolling";
import { Link } from "wouter";
import MapLoadingOverlay from "@/components/MapLoadingOverlay";
import MapLocationSearch from "@/components/MapLocationSearch";
import { choroplethLegendItems, severityLegendItems } from "@/lib/mapLegend";

interface CaseMarker {
  id: number;
  latitude: string;
  longitude: string;
  casesCount: number;
  deathsCount: number;
  severity: "low" | "medium" | "high" | "critical";
  regencyId: number;
  provinceId: number;
}

export default function MapViewPage() {
  const [selectedProvince, setSelectedProvince] = useState<number | null>(null);
  const [selectedSeverity, setSelectedSeverity] = useState<string | null>(null);
  const [map, setMap] = useState<any>(null);
  const [markers, setMarkers] = useState<any[]>([]);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [showChoropleth, setShowChoropleth] = useState(true);
  const [caseCounts, setCaseCounts] = useState<Array<{regencyId: number; count: number}>>([]);
  const [mapInitializing, setMapInitializing] = useState(true);
  const [mapError, setMapError] = useState<string | null>(null);

  // Fetch data with real-time polling (every 5 minutes)
  const {
    data: provinces,
    isLoading: provincesLoading,
    refetch: refetchProvinces,
  } = trpc.provinces.list.useQuery();
  const {
    data: cases,
    isLoading: casesLoading,
    refetch: refetchCases,
  } = trpc.cases.list.useQuery({
    provinceId: selectedProvince || undefined,
    severity: (selectedSeverity as any) || undefined,
  });
  const { data: stats, refetch: refetchStats } = trpc.cases.stats.useQuery();
  const { data: notifications, refetch: refetchNotifications } =
    trpc.alerts.getRecentNotifications.useQuery();
  const { data: unreadCount } = trpc.alerts.getUnreadCount.useQuery();

  // Real-time polling hook
  const { refetch: pollData } = usePolling(
    async () => {
      await Promise.all([refetchCases(), refetchStats(), refetchNotifications()]);
      setLastUpdate(new Date());
      toast.info("Data updated", { duration: 2000 });
    },
    {
      interval: 5 * 60 * 1000, // 5 minutes
      enabled: true,
    }
  );

  // Handle map ready callback
  const handleMapReady = (googleMap: any) => {
    setMap(googleMap);
    setMapError(null);
    setMapInitializing(false);
  };

  // Update map markers when cases change
  useEffect(() => {
    if (!map || !cases || !Array.isArray(cases)) return;

    // Clear existing markers
    markers.forEach((marker) => marker.setMap(null));
    setMarkers([]);

    const newMarkers: any[] = [];

    cases.forEach((caseData: any) => {
      const lat = parseFloat(caseData.latitude);
      const lng = parseFloat(caseData.longitude);

      if (isNaN(lat) || isNaN(lng)) return;

      const position = { lat, lng };

      // Create marker with color based on severity
      const severityColors: Record<string, string> = {
        low: "http://maps.google.com/mapfiles/ms/icons/green-dot.png",
        medium: "http://maps.google.com/mapfiles/ms/icons/yellow-dot.png",
        high: "http://maps.google.com/mapfiles/ms/icons/red-dot.png",
        critical: "http://maps.google.com/mapfiles/ms/icons/maroon-dot.png",
      };

      const marker = new window.google.maps.Marker({
        position,
        map,
        icon: severityColors[caseData.severity] || severityColors.low,
        title: `${caseData.casesCount} cases, ${caseData.deathsCount} deaths`,
      });

      // Add click listener for info window
      const infoWindow = new window.google.maps.InfoWindow({
        content: `
          <div style="padding: 8px; font-size: 12px;">
            <strong>Cases: ${caseData.casesCount}</strong><br/>
            Deaths: ${caseData.deathsCount}<br/>
            Severity: ${caseData.severity}<br/>
            Date: ${caseData.reportDate}
          </div>
        `,
      });

      marker.addListener("click", () => {
        infoWindow.open(map, marker);
      });

      newMarkers.push(marker);
    });

    setMarkers(newMarkers);

    // Calculate case counts by regency for choropleth
    const countsByRegency = new Map<number, number>();
    cases.forEach((caseData: any) => {
      const regencyId = caseData.regencyId;
      const current = countsByRegency.get(regencyId) || 0;
      countsByRegency.set(regencyId, current + (caseData.casesCount || 1));
    });

    const counts = Array.from(countsByRegency.entries()).map(([regencyId, count]) => ({
      regencyId,
      count,
    }));
    setCaseCounts(counts);
  }, [map, cases]);

  const handleRegencyClick = (regencyId: number, regencyName: string) => {
    toast.info(`Clicked: ${regencyName} (ID: ${regencyId})`);
  };

  const handleExport = () => {
    if (!cases || !Array.isArray(cases)) {
      toast.error("No data to export");
      return;
    }

    const csvContent = [
      [
        "ID",
        "Latitude",
        "Longitude",
        "Cases",
        "Deaths",
        "Severity",
        "Report Date",
      ],
      ...cases.map((c: any) => [
        c.id,
        c.latitude,
        c.longitude,
        c.casesCount,
        c.deathsCount,
        c.severity,
        c.reportDate,
      ]),
    ]
      .map((row) => row.join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dbd-cases-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    toast.success("Data exported successfully");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <Link href="/">
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                Kembali ke Beranda
              </Button>
            </Link>
          </div>
          <h1 className="text-4xl font-bold text-slate-900 mb-2">
            DBD Jepara Surveillance Map
          </h1>
          <p className="text-slate-600">
            Real-time monitoring of Dengue Hemorrhagic Fever cases across
            Kabupaten Jepara
          </p>
          <p className="text-xs text-slate-500 mt-2">
            Last updated: {lastUpdate.toLocaleTimeString()}
          </p>
        </div>

        {/* Alerts Section */}
        {notifications && notifications.length > 0 && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="font-semibold text-red-900 mb-2">
                  Active Alerts ({notifications.length})
                </h3>
                <div className="space-y-1">
                  {notifications.slice(0, 3).map((notif: any) => (
                    <p key={notif.id} className="text-sm text-red-800">
                      {notif.regencyName}: {notif.caseCount} cases (threshold:{" "}
                      {notif.threshold})
                    </p>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <Card className="p-6 bg-white border-0 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 mb-1">Total Cases</p>
                  <p className="text-3xl font-bold text-slate-900">
                    {(stats as any)?.totalCases || 0}
                  </p>
                </div>
                <Users className="w-10 h-10 text-teal-500 opacity-20" />
              </div>
            </Card>

            <Card className="p-6 bg-white border-0 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 mb-1">Deaths</p>
                  <p className="text-3xl font-bold text-red-600">
                    {(stats as any)?.totalDeaths || 0}
                  </p>
                </div>
                <AlertTriangle className="w-10 h-10 text-red-500 opacity-20" />
              </div>
            </Card>

            <Card className="p-6 bg-white border-0 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 mb-1">
                    Affected Regions
                  </p>
                  <p className="text-3xl font-bold text-amber-600">
                    {(stats as any)?.affectedRegencies || 0}
                  </p>
                </div>
                <MapPin className="w-10 h-10 text-amber-500 opacity-20" />
              </div>
            </Card>

            <Card className="p-6 bg-white border-0 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 mb-1">Unread Alerts</p>
                  <p className="text-3xl font-bold text-blue-600">
                    {(unreadCount as any) || 0}
                  </p>
                </div>
                <Zap className="w-10 h-10 text-blue-500 opacity-20" />
              </div>
            </Card>
          </div>
        )}

        {/* Controls */}
        <div className="flex gap-4 mb-6 flex-wrap">
          <MapLocationSearch map={map} />
          <div className="flex-1 min-w-[200px]">
            <Select
              value={selectedProvince?.toString() || "all"}
              onValueChange={(v: string) =>
                setSelectedProvince(v !== "all" && v ? parseInt(v) : null)
              }
            >
              <SelectTrigger className="bg-white">
                <SelectValue placeholder="Select Province" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Provinces</SelectItem>
                {provinces &&
                  Array.isArray(provinces) &&
                  provinces.map((p: any) => (
                    <SelectItem key={p.id} value={p.id.toString()}>
                      {p.name || "Unknown"}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex-1 min-w-[200px]">
            <Select
              value={selectedSeverity || "all"}
              onValueChange={(v: string) =>
                setSelectedSeverity(v !== "all" ? v : null)
              }
            >
              <SelectTrigger className="bg-white">
                <SelectValue placeholder="Select Severity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Severities</SelectItem>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button onClick={handleExport} variant="outline" className="gap-2">
            <Download className="w-4 h-4" />
            Export CSV
          </Button>

          <Button onClick={() => pollData()} variant="outline" className="gap-2">
            <Loader2 className="w-4 h-4" />
            Refresh Now
          </Button>

          <Button
            onClick={() => setShowHeatmap(!showHeatmap)}
            variant={showHeatmap ? "default" : "outline"}
            className="gap-2"
          >
            {showHeatmap ? "Hide" : "Show"} Heatmap
          </Button>

          <Button
            onClick={() => setShowChoropleth(!showChoropleth)}
            variant={showChoropleth ? "default" : "outline"}
            className="gap-2"
          >
            {showChoropleth ? "Hide" : "Show"} Choropleth
          </Button>
        </div>

        {/* Map */}
        <Card className="p-0 overflow-hidden shadow-lg border-0 h-[600px] relative">
          <MapView
            initialCenter={{ lat: -6.8667, lng: 110.6667 }}
            initialZoom={11}
            onMapReady={handleMapReady}
            onMapLoadingChange={setMapInitializing}
            onMapError={setMapError}
            className="h-full"
          />
          {(casesLoading || provincesLoading || mapInitializing) && !mapError ? <MapLoadingOverlay /> : null}
          {mapError ? <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-950/75 p-6 text-center text-white"><div className="max-w-sm"><AlertTriangle className="mx-auto h-9 w-9 text-amber-300" /><h2 className="mt-3 font-semibold">Peta belum dapat dimuat</h2><p className="mt-2 text-sm leading-6 text-slate-200">{mapError}</p><Button className="mt-4" variant="secondary" onClick={() => window.location.reload()}><RotateCcw className="mr-2 h-4 w-4" /> Muat ulang peta</Button></div></div> : null}
          {showHeatmap && map && cases && <HeatmapLayer map={map} cases={cases} isLoading={casesLoading} />}
          {showChoropleth && map && <ChoroplethLayer map={map} caseCounts={caseCounts} onRegencyClick={handleRegencyClick} />}
        </Card>

        {/* Legend */}
        <Card className="mt-6 overflow-hidden border-0 bg-white shadow-sm">
          <div className="border-b px-5 py-4"><div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><h3 className="flex items-center gap-2 font-semibold text-slate-900"><Layers3 className="h-5 w-5 text-teal-700" /> Legenda Interaktif</h3><p className="mt-1 text-sm text-slate-600">Pilih tingkat marker untuk memfilter data. Kategori warna wilayah menjelaskan jumlah pasien per Kecamatan.</p></div><Badge variant="outline" className="w-fit">{showChoropleth ? "Layer wilayah aktif" : "Layer wilayah disembunyikan"}</Badge></div></div>
          <div className="grid gap-6 p-5 lg:grid-cols-2"><section><div className="mb-3 flex items-center justify-between"><h4 className="font-medium text-slate-800">Marker tingkat kasus</h4><Button size="sm" variant="ghost" onClick={() => setSelectedSeverity(null)}>Tampilkan semua</Button></div><div className="grid gap-2 sm:grid-cols-2">{severityLegendItems.map((item) => <button key={item.value} type="button" aria-pressed={selectedSeverity === item.value} onClick={() => setSelectedSeverity(selectedSeverity === item.value ? null : item.value)} className={`rounded-xl border p-3 text-left transition-colors ${selectedSeverity === item.value ? "border-teal-600 bg-teal-50 ring-1 ring-teal-600" : "hover:bg-slate-50"}`}><span className="flex items-center gap-2"><span className={`h-3 w-3 rounded-full ${item.colorClass}`} /><span className="font-medium text-slate-800">{item.label}</span></span><span className="mt-1 block text-xs text-slate-600">{item.description}</span></button>)}</div></section><section><div className="mb-3 flex items-center justify-between"><h4 className="font-medium text-slate-800">Warna wilayah GeoJSON</h4><Button size="sm" variant="ghost" onClick={() => setShowChoropleth(!showChoropleth)}>{showChoropleth ? "Sembunyikan layer" : "Tampilkan layer"}</Button></div><div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">{choroplethLegendItems.map((item) => <div key={item.label} className="flex items-center gap-3 rounded-lg bg-slate-50 px-3 py-2"><span className={`h-4 w-4 shrink-0 rounded ${item.colorClass}`} /><span><span className="block text-sm font-medium text-slate-800">{item.label}</span><span className="block text-xs text-slate-600">{item.description}</span></span></div>)}</div><p className="mt-3 flex items-start gap-2 text-xs leading-5 text-slate-600"><Info className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />Klik wilayah pada peta untuk melihat nama Kecamatan. Warna wilayah dihitung dari jumlah pasien pada data yang sedang ditampilkan.</p></section></div>
        </Card>
      </div>
    </div>
  );
}
