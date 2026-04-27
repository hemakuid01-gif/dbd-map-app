import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, MapPin, AlertTriangle, Users, Zap, Download } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { usePolling } from "@/hooks/usePolling";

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

export default function MapView() {
  const [selectedProvince, setSelectedProvince] = useState<number | null>(null);
  const [selectedSeverity, setSelectedSeverity] = useState<string | null>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [heatmapLayer, setHeatmapLayer] = useState<google.maps.visualization.HeatmapLayer | null>(null);
  const [markers, setMarkers] = useState<google.maps.Marker[]>([]);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  // Fetch data with real-time polling (every 5 minutes)
  const { data: provinces, isLoading: provincesLoading, refetch: refetchProvinces } = trpc.provinces.list.useQuery();
  const { data: cases, isLoading: casesLoading, refetch: refetchCases } = trpc.cases.list.useQuery({
    provinceId: selectedProvince || undefined,
    severity: (selectedSeverity as any) || undefined,
  });
  const { data: stats, refetch: refetchStats } = trpc.cases.stats.useQuery();
  const { data: notifications, refetch: refetchNotifications } = trpc.alerts.getRecentNotifications.useQuery();
  const { data: unreadCount } = trpc.alerts.getUnreadCount.useQuery();

  // Real-time polling hook
  const { refetch: pollData } = usePolling(
    async () => {
      await Promise.all([
        refetchCases(),
        refetchStats(),
        refetchNotifications(),
      ]);
      setLastUpdate(new Date());
      toast.info("Data updated", { duration: 2000 });
    },
    {
      interval: 5 * 60 * 1000, // 5 minutes
      enabled: true,
    }
  );

  // Initialize map
  useEffect(() => {
    const mapElement = document.getElementById("map");
    if (!mapElement) return;

    const newMap = new google.maps.Map(mapElement, {
      zoom: 5,
      center: { lat: -2.5489, lng: 113.9213 },
      mapTypeId: google.maps.MapTypeId.ROADMAP,
      styles: [
        {
          featureType: "water",
          elementType: "geometry",
          stylers: [{ color: "#e9e9e9" }, { lightness: 17 }],
        },
        {
          featureType: "landscape",
          elementType: "geometry",
          stylers: [{ color: "#f3f3f3" }, { lightness: 20 }],
        },
        {
          featureType: "road",
          elementType: "geometry",
          stylers: [{ color: "#ffffff" }, { lightness: 29 }],
        },
      ],
    });

    setMap(newMap);

    // Initialize heatmap layer
    const heatmap = new google.maps.visualization.HeatmapLayer({
      data: [],
      map: newMap,
      radius: 25,
      opacity: 0.7,
    });
    setHeatmapLayer(heatmap);

    return () => {
      setMap(null);
      setHeatmapLayer(null);
    };
  }, []);

  // Update markers and heatmap when cases data changes
  useEffect(() => {
    if (!map || !cases || cases.length === 0) return;

    // Clear existing markers
    markers.forEach(marker => marker.setMap(null));
    setMarkers([]);

    // Create heatmap data
    const heatmapData: google.maps.LatLng[] = [];
    const newMarkers: google.maps.Marker[] = [];

    cases.forEach((caseData: any) => {
      const lat = parseFloat(caseData.latitude);
      const lng = parseFloat(caseData.longitude);
      const latlng = new google.maps.LatLng(lat, lng);

      heatmapData.push(latlng);

      // Create marker with color based on severity
      const severityColors: Record<string, string> = {
        low: "#10b981",
        medium: "#f59e0b",
        high: "#ef4444",
        critical: "#7c2d12",
      };

      const marker = new google.maps.Marker({
        position: latlng,
        map,
        title: `${caseData.casesCount} cases`,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: severityColors[caseData.severity] || "#3b82f6",
          fillOpacity: 0.8,
          strokeColor: "#ffffff",
          strokeWeight: 2,
        },
      });

      // Add info window
      const infoWindow = new google.maps.InfoWindow({
        content: `
          <div class="p-3 bg-white rounded-lg shadow-lg">
            <h3 class="font-semibold text-sm">${caseData.casesCount} Cases</h3>
            <p class="text-xs text-gray-600">Deaths: ${caseData.deathsCount}</p>
            <p class="text-xs text-gray-600">Severity: ${caseData.severity}</p>
            <p class="text-xs text-gray-600">Date: ${new Date(caseData.reportDate).toLocaleDateString()}</p>
          </div>
        `,
      });

      marker.addListener("click", () => {
        infoWindow.open(map, marker);
      });

      newMarkers.push(marker);
    });

    // Update heatmap
    if (heatmapLayer) {
      heatmapLayer.setData(heatmapData);
    }

    setMarkers(newMarkers);
  }, [cases, map, heatmapLayer]);

  const handleExport = async () => {
    try {
      if (!cases || cases.length === 0) {
        toast.error("No data to export");
        return;
      }

      const csvData = cases.map((c: any) => ({
        id: c.id,
        province: c.provinceId,
        regency: c.regencyId,
        cases: c.casesCount,
        deaths: c.deathsCount,
        severity: c.severity,
        date: c.reportDate,
      }));

      const csvContent = [
        "id,province,regency,cases,deaths,severity,date",
        ...csvData.map((row: any) =>
          `${row.id},${row.province},${row.regency},${row.cases},${row.deaths},${row.severity},${row.date}`
        ),
      ].join("\n");

      const link = document.createElement("a");
      link.setAttribute("href", "data:text/csv;charset=utf-8," + encodeURIComponent(csvContent));
      link.setAttribute("download", `dbd-cases-${new Date().toISOString().split("T")[0]}.csv`);
      link.click();
      toast.success("Data exported successfully");
    } catch (error) {
      console.error("Export error:", error);
      toast.error("Failed to export data");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">DBD Surveillance Map</h1>
          <p className="text-slate-600">Real-time monitoring of Dengue Hemorrhagic Fever cases across Indonesia</p>
          <p className="text-xs text-slate-500 mt-2">Last updated: {lastUpdate.toLocaleTimeString()}</p>
        </div>

        {/* Alerts Section */}
        {notifications && notifications.length > 0 && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="font-semibold text-red-900 mb-2">Active Alerts ({notifications.length})</h3>
                <div className="space-y-1">
                  {notifications.slice(0, 3).map((notif: any) => (
                    <p key={notif.id} className="text-sm text-red-800">
                      {notif.regencyName}: {notif.caseCount} cases (threshold: {notif.threshold})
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
                  <p className="text-3xl font-bold text-slate-900">{(stats as any)?.totalCases || 0}</p>
                </div>
                <Users className="w-10 h-10 text-teal-500 opacity-20" />
              </div>
            </Card>

            <Card className="p-6 bg-white border-0 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 mb-1">Deaths</p>
                  <p className="text-3xl font-bold text-red-600">{(stats as any)?.totalDeaths || 0}</p>
                </div>
                <AlertTriangle className="w-10 h-10 text-red-500 opacity-20" />
              </div>
            </Card>

            <Card className="p-6 bg-white border-0 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 mb-1">Affected Regions</p>
                  <p className="text-3xl font-bold text-amber-600">{(stats as any)?.affectedRegencies || 0}</p>
                </div>
                <MapPin className="w-10 h-10 text-amber-500 opacity-20" />
              </div>
            </Card>

            <Card className="p-6 bg-white border-0 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 mb-1">Unread Alerts</p>
                  <p className="text-3xl font-bold text-blue-600">{(unreadCount as any) || 0}</p>
                </div>
                <Zap className="w-10 h-10 text-blue-500 opacity-20" />
              </div>
            </Card>
          </div>
        )}

        {/* Controls */}
        <div className="flex gap-4 mb-6 flex-wrap">
          <div className="flex-1 min-w-[200px]">
            <Select value={selectedProvince?.toString() || "all"} onValueChange={(v: string) => setSelectedProvince(v !== "all" && v ? parseInt(v) : null)}>
              <SelectTrigger className="bg-white">
                <SelectValue placeholder="Select Province" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Provinces</SelectItem>
                {provinces && Array.isArray(provinces) && provinces.map((p: any) => (
                  <SelectItem key={p.id} value={p.id.toString()}>
                    {p.name || 'Unknown'}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex-1 min-w-[200px]">
            <Select value={selectedSeverity || "all"} onValueChange={(v: string) => setSelectedSeverity(v !== "all" ? v : null)}>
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
        </div>

        {/* Map */}
        <Card className="p-0 overflow-hidden shadow-lg border-0 h-[600px]">
          {casesLoading ? (
            <div className="w-full h-full flex items-center justify-center bg-slate-100">
              <div className="text-center">
                <Loader2 className="w-8 h-8 animate-spin text-teal-600 mx-auto mb-2" />
                <p className="text-slate-600">Loading map data...</p>
              </div>
            </div>
          ) : (
            <div id="map" className="w-full h-full" />
          )}
        </Card>

        {/* Legend */}
        <Card className="mt-6 p-4 bg-white border-0 shadow-sm">
          <h3 className="font-semibold text-slate-900 mb-3">Severity Legend</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-green-500" />
              <span className="text-sm text-slate-600">Low</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-amber-500" />
              <span className="text-sm text-slate-600">Medium</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-red-500" />
              <span className="text-sm text-slate-600">High</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-orange-900" />
              <span className="text-sm text-slate-600">Critical</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
