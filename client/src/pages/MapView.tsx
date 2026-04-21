import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, MapPin, AlertTriangle, Users, Zap } from "lucide-react";
import { trpc } from "@/lib/trpc";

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

  // Fetch data
  const { data: provinces, isLoading: provincesLoading } = trpc.locations.provinces.useQuery();
  const { data: cases, isLoading: casesLoading } = trpc.cases.list.useQuery({
    provinceId: selectedProvince || undefined,
    severity: (selectedSeverity as any) || undefined,
  });
  const { data: stats } = trpc.cases.statistics.useQuery();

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
      ],
    });

    setMap(newMap);

    const heatmap = new google.maps.visualization.HeatmapLayer({
      data: [],
      map: newMap,
      radius: 30,
      opacity: 0.6,
    });
    setHeatmapLayer(heatmap);
  }, []);

  // Update markers and heatmap when cases change
  useEffect(() => {
    if (!map || !cases || !heatmapLayer) return;

    markers.forEach((marker) => marker.setMap(null));
    setMarkers([]);

    const heatmapData: google.maps.LatLng[] = [];
    const newMarkers: google.maps.Marker[] = [];

    cases.forEach((caseData: any) => {
      const lat = parseFloat(caseData.latitude);
      const lng = parseFloat(caseData.longitude);
      const location = new google.maps.LatLng(lat, lng);

      for (let i = 0; i < caseData.casesCount; i++) {
        heatmapData.push(location);
      }

      const severityColors: Record<string, string> = {
        low: "#10b981",
        medium: "#f59e0b",
        high: "#ef6b3b",
        critical: "#dc2626",
      };

      const marker = new google.maps.Marker({
        position: location,
        map: map,
        title: `${caseData.casesCount} cases`,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: Math.min(caseData.casesCount / 10 + 5, 15),
          fillColor: severityColors[caseData.severity] || "#3b82f6",
          fillOpacity: 0.8,
          strokeColor: "white",
          strokeWeight: 2,
        },
      });

      const infoWindow = new google.maps.InfoWindow({
        content: `
          <div style="padding: 8px; font-size: 14px;">
            <strong>${caseData.casesCount} cases</strong><br/>
            Deaths: ${caseData.deathsCount}<br/>
            Severity: ${caseData.severity}
          </div>
        `,
      });

      marker.addListener("click", () => {
        infoWindow.open(map, marker);
      });

      newMarkers.push(marker);
    });

    heatmapLayer.setData(heatmapData);
    setMarkers(newMarkers);
  }, [cases, map, heatmapLayer]);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card shadow-sm">
        <div className="container py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">DBD Surveillance Map</h1>
              <p className="text-muted-foreground mt-1">Real-time monitoring of Dengue Hemorrhagic Fever cases across Indonesia</p>
            </div>
            <div className="text-right">
              <div className="text-sm text-muted-foreground">Last updated</div>
              <div className="text-lg font-semibold text-foreground">{new Date().toLocaleDateString()}</div>
            </div>
          </div>
        </div>
      </header>

      <div className="container py-8">
        {/* Statistics Cards */}
        {stats && stats.totalCases !== null && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <Card className="card-elegant">
              <div className="stat-card">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Cases</p>
                    <p className="text-3xl font-bold text-foreground mt-2">{Number(stats.totalCases) || 0}</p>
                  </div>
                  <Users className="w-10 h-10 text-primary opacity-20" />
                </div>
              </div>
            </Card>

            <Card className="card-elegant">
              <div className="stat-card">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Deaths</p>
                    <p className="text-3xl font-bold text-red-600 mt-2">{Number(stats.totalDeaths) || 0}</p>
                  </div>
                  <AlertTriangle className="w-10 h-10 text-red-500 opacity-20" />
                </div>
              </div>
            </Card>

            <Card className="card-elegant">
              <div className="stat-card">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Affected Regencies</p>
                    <p className="text-3xl font-bold text-foreground mt-2">{Number(stats.affectedRegencies) || 0}</p>
                  </div>
                  <MapPin className="w-10 h-10 text-primary opacity-20" />
                </div>
              </div>
            </Card>

            <Card className="card-elegant">
              <div className="stat-card">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Provinces</p>
                    <p className="text-3xl font-bold text-foreground mt-2">{Number(stats.affectedProvinces) || 0}</p>
                  </div>
                  <Zap className="w-10 h-10 text-primary opacity-20" />
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* Filters */}
        <Card className="card-elegant p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-sm font-medium text-foreground block mb-2">Province</label>
              <Select value={selectedProvince?.toString() || ""} onValueChange={(v) => setSelectedProvince(v ? parseInt(v) : null)}>
                <SelectTrigger>
                  <SelectValue placeholder="All Provinces" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Provinces</SelectItem>
                  {provinces && provinces.map((prov: any) => (
                    <SelectItem key={prov.id} value={prov.id.toString()}>
                      {prov.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium text-foreground block mb-2">Severity</label>
              <Select value={selectedSeverity || ""} onValueChange={(v: string) => setSelectedSeverity(v || null)}>
                <SelectTrigger>
                  <SelectValue placeholder="All Severities" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Severities</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end">
              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  setSelectedProvince(null);
                  setSelectedSeverity(null);
                }}
              >
                Reset Filters
              </Button>
            </div>
          </div>
        </Card>

        {/* Map Container */}
        <Card className="card-elegant overflow-hidden mb-8">
          <div id="map" className="w-full h-96 md:h-[600px]" />
        </Card>

        {/* Legend */}
        <Card className="card-elegant p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Severity Levels</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { level: "Low", color: "bg-emerald-100 text-emerald-800" },
              { level: "Medium", color: "bg-yellow-100 text-yellow-800" },
              { level: "High", color: "bg-orange-100 text-orange-800" },
              { level: "Critical", color: "bg-red-100 text-red-800" },
            ].map((item) => (
              <div key={item.level} className="flex items-center gap-2">
                <div className={`w-4 h-4 rounded-full ${item.color}`} />
                <span className="text-sm text-foreground">{item.level}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
