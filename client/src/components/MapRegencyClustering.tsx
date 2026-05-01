import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, TrendingUp, MapPin } from "lucide-react";

interface RegencyCluster {
  regencyId: number;
  regencyName: string;
  latitude: number;
  longitude: number;
  riskLevel: "very_low" | "low" | "medium" | "high" | "critical";
  riskScore: number;
  casesCount: number;
  deathsCount: number;
  riskCluster: number;
  frequentItems: string[];
  predictedTrend: "increasing" | "stable" | "decreasing";
}

interface MapRegencyClusteringProps {
  map: google.maps.Map | null;
  clusters: RegencyCluster[];
}

export function MapRegencyClustering({ map, clusters }: MapRegencyClusteringProps) {
  const [markers, setMarkers] = useState<google.maps.Marker[]>([]);
  const [infoWindows, setInfoWindows] = useState<google.maps.InfoWindow[]>([]);

  const getRiskColor = (riskLevel: string): string => {
    const colors: Record<string, string> = {
      very_low: "#22c55e", // green
      low: "#84cc16", // lime
      medium: "#eab308", // yellow
      high: "#f97316", // orange
      critical: "#dc2626", // red
    };
    return colors[riskLevel] || "#gray";
  };

  const getRiskIcon = (riskLevel: string): string => {
    const icons: Record<string, string> = {
      very_low: "http://maps.google.com/mapfiles/ms/icons/green-dot.png",
      low: "http://maps.google.com/mapfiles/ms/icons/yellow-dot.png",
      medium: "http://maps.google.com/mapfiles/ms/icons/orange-dot.png",
      high: "http://maps.google.com/mapfiles/ms/icons/red-dot.png",
      critical: "http://maps.google.com/mapfiles/ms/icons/maroon-dot.png",
    };
    return icons[riskLevel] || icons.medium;
  };

  useEffect(() => {
    if (!map || !clusters || clusters.length === 0) return;

    // Clear existing markers and info windows
    markers.forEach(marker => marker.setMap(null));
    infoWindows.forEach(iw => iw.close());
    setMarkers([]);
    setInfoWindows([]);

    const newMarkers: google.maps.Marker[] = [];
    const newInfoWindows: google.maps.InfoWindow[] = [];

    clusters.forEach((cluster) => {
      const position = {
        lat: parseFloat(cluster.latitude.toString()),
        lng: parseFloat(cluster.longitude.toString()),
      };

      // Create marker
      const marker = new google.maps.Marker({
        position,
        map,
        icon: getRiskIcon(cluster.riskLevel),
        title: `${cluster.regencyName} - Risk: ${cluster.riskLevel}`,
        animation: google.maps.Animation.DROP,
      });

      // Create info window with detailed information
      const infoWindow = new google.maps.InfoWindow({
        content: `
          <div style="padding: 12px; font-family: Arial, sans-serif; max-width: 300px;">
            <div style="font-weight: bold; font-size: 14px; margin-bottom: 8px; color: #1f2937;">
              ${cluster.regencyName}
            </div>
            
            <div style="margin-bottom: 8px;">
              <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                <span style="color: #6b7280;">Risk Level:</span>
                <span style="font-weight: bold; color: ${getRiskColor(cluster.riskLevel)};">
                  ${cluster.riskLevel.toUpperCase()}
                </span>
              </div>
              <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                <span style="color: #6b7280;">Risk Score:</span>
                <span style="font-weight: bold;">${cluster.riskScore.toFixed(1)}/100</span>
              </div>
            </div>
            
            <div style="border-top: 1px solid #e5e7eb; padding-top: 8px; margin-bottom: 8px;">
              <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                <span style="color: #6b7280;">Total Cases:</span>
                <span style="font-weight: bold; color: #3b82f6;">${cluster.casesCount}</span>
              </div>
              <div style="display: flex; justify-content: space-between;">
                <span style="color: #6b7280;">Deaths:</span>
                <span style="font-weight: bold; color: #ef4444;">${cluster.deathsCount}</span>
              </div>
            </div>
            
            <div style="border-top: 1px solid #e5e7eb; padding-top: 8px;">
              <div style="margin-bottom: 4px;">
                <span style="color: #6b7280; font-size: 12px;">Trend:</span>
                <span style="font-weight: bold; margin-left: 4px;">
                  ${cluster.predictedTrend === "increasing" ? "📈 Increasing" : cluster.predictedTrend === "decreasing" ? "📉 Decreasing" : "➡️ Stable"}
                </span>
              </div>
              <div style="color: #6b7280; font-size: 12px;">
                Cluster: ${cluster.riskCluster}
              </div>
            </div>
          </div>
        `,
      });

      marker.addListener("click", () => {
        // Close all other info windows
        newInfoWindows.forEach(iw => iw.close());
        infoWindow.open(map, marker);
      });

      newMarkers.push(marker);
      newInfoWindows.push(infoWindow);
    });

    setMarkers(newMarkers);
    setInfoWindows(newInfoWindows);

    return () => {
      newMarkers.forEach(marker => marker.setMap(null));
      newInfoWindows.forEach(iw => iw.close());
    };
  }, [map, clusters]);

  return null; // This component only manages map markers, no UI rendering
}

// Regency Clustering Summary Card Component
export function RegencyClusteringSummary({ clusters }: { clusters: RegencyCluster[] }) {
  if (!clusters || clusters.length === 0) {
    return null;
  }

  const criticalCount = clusters.filter(c => c.riskLevel === "critical").length;
  const highCount = clusters.filter(c => c.riskLevel === "high").length;
  const totalCases = clusters.reduce((sum, c) => sum + c.casesCount, 0);
  const totalDeaths = clusters.reduce((sum, c) => sum + c.deathsCount, 0);

  return (
    <Card className="p-4 bg-white border-0 shadow-sm mb-6">
      <div className="flex items-center gap-2 mb-4">
        <MapPin className="w-5 h-5 text-teal-600" />
        <h3 className="font-semibold text-slate-900">Regency Risk Assessment (K-Means Clustering)</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
        <div className="p-3 bg-red-50 rounded-lg border border-red-200">
          <p className="text-xs text-red-600 mb-1">Critical Risk</p>
          <p className="text-2xl font-bold text-red-700">{criticalCount}</p>
        </div>
        <div className="p-3 bg-orange-50 rounded-lg border border-orange-200">
          <p className="text-xs text-orange-600 mb-1">High Risk</p>
          <p className="text-2xl font-bold text-orange-700">{highCount}</p>
        </div>
        <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
          <p className="text-xs text-blue-600 mb-1">Total Cases</p>
          <p className="text-2xl font-bold text-blue-700">{totalCases}</p>
        </div>
        <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
          <p className="text-xs text-slate-600 mb-1">Regencies Covered</p>
          <p className="text-2xl font-bold text-slate-700">{clusters.length}</p>
        </div>
      </div>

      {/* Regency List */}
      <div className="space-y-2">
        <p className="text-sm font-medium text-slate-700 mb-3">Regency Details:</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-[300px] overflow-y-auto">
          {clusters.map((cluster) => (
            <div key={cluster.regencyId} className="p-3 bg-slate-50 rounded-lg border border-slate-200">
              <div className="flex items-start justify-between mb-2">
                <span className="font-medium text-slate-900">{cluster.regencyName}</span>
                <Badge
                  variant="outline"
                  className={`text-xs ${
                    cluster.riskLevel === "critical"
                      ? "bg-red-100 text-red-700 border-red-300"
                      : cluster.riskLevel === "high"
                      ? "bg-orange-100 text-orange-700 border-orange-300"
                      : cluster.riskLevel === "medium"
                      ? "bg-yellow-100 text-yellow-700 border-yellow-300"
                      : "bg-green-100 text-green-700 border-green-300"
                  }`}
                >
                  {cluster.riskLevel.toUpperCase()}
                </Badge>
              </div>
              <div className="text-xs text-slate-600 space-y-1">
                <div className="flex justify-between">
                  <span>Cases:</span>
                  <span className="font-medium">{cluster.casesCount}</span>
                </div>
                <div className="flex justify-between">
                  <span>Deaths:</span>
                  <span className="font-medium text-red-600">{cluster.deathsCount}</span>
                </div>
                <div className="flex justify-between">
                  <span>Risk Score:</span>
                  <span className="font-medium">{cluster.riskScore.toFixed(1)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span>Trend:</span>
                  <span className="flex items-center gap-1">
                    {cluster.predictedTrend === "increasing" && (
                      <>
                        <TrendingUp className="w-3 h-3 text-red-500" />
                        <span className="text-red-600">↑</span>
                      </>
                    )}
                    {cluster.predictedTrend === "decreasing" && (
                      <span className="text-green-600">↓</span>
                    )}
                    {cluster.predictedTrend === "stable" && (
                      <span className="text-blue-600">→</span>
                    )}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
