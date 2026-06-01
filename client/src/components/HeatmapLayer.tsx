import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Card } from "@/components/ui/card";
import { Eye, EyeOff } from "lucide-react";

interface HeatmapLayerProps {
  map: any;
  cases: Array<{
    id: number;
    latitude: string | number;
    longitude: string | number;
    casesCount: number;
    deathsCount?: number;
    severity: string;
    regencyId?: number;
    provinceId?: number;
    reportDate?: Date | string;
    [key: string]: any;
  }>;
  isLoading?: boolean;
}

export function HeatmapLayer({ map, cases, isLoading }: HeatmapLayerProps) {
  const markersRef = useRef<any[]>([]);
  const [isVisible, setIsVisible] = useState(true);
  const [radius, setRadius] = useState([25]);
  const [opacity, setOpacity] = useState([0.7]);

  // Get color based on case count
  const getColorByCount = (count: number): string => {
    if (count <= 1) return "#00FF00"; // Green
    if (count <= 5) return "#FFFF00"; // Yellow
    if (count <= 10) return "#FFA500"; // Orange
    return "#FF0000"; // Red
  };

  // Create weighted markers instead of heatmap
  const createWeightedMarkers = () => {
    if (!map || !cases) return;

    // Clear existing markers
    markersRef.current.forEach((marker) => marker.setMap(null));
    markersRef.current = [];

    cases.forEach((caseData) => {
      const lat = typeof caseData.latitude === "string" ? parseFloat(caseData.latitude) : caseData.latitude;
      const lng = typeof caseData.longitude === "string" ? parseFloat(caseData.longitude) : caseData.longitude;

      if (isNaN(lat) || isNaN(lng)) return;

      const position = { lat, lng };
      const count = caseData.casesCount || 1;
      const color = getColorByCount(count);

      // Create circle marker with size based on case count
      const circleMarker = new (window as any).google.maps.Circle({
        center: position,
        radius: Math.min(radius[0] * (count / 10), 500), // Scale radius by case count
        fillColor: color,
        fillOpacity: opacity[0],
        strokeColor: "#333",
        strokeWeight: 1,
        map: isVisible ? map : null,
      });

      // Add info window on click
      const infoWindow = new (window as any).google.maps.InfoWindow({
        content: `
          <div style="padding: 8px; font-size: 12px;">
            <strong>Cases: ${count}</strong><br/>
            Deaths: ${caseData.deathsCount || 0}<br/>
            Severity: ${caseData.severity}
          </div>
        `,
      });

      circleMarker.addListener("click", () => {
        infoWindow.open(map, circleMarker);
      });

      markersRef.current.push(circleMarker);
    });
  };

  // Initialize markers
  useEffect(() => {
    if (!map || !cases) return;
    createWeightedMarkers();
  }, [map, cases, isVisible]);

  // Update radius and opacity
  useEffect(() => {
    markersRef.current.forEach((marker, index) => {
      if (marker && marker.setOptions) {
        const count = cases[index]?.casesCount || 1;
        marker.setOptions({
          radius: Math.min(radius[0] * (count / 10), 500),
          fillOpacity: opacity[0],
        });
      }
    });
  }, [radius, opacity, cases]);

  return (
    <Card className="absolute bottom-6 left-6 p-4 bg-white border-0 shadow-lg z-10 w-72">
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-slate-900">Density Layer</h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsVisible(!isVisible)}
            className="h-8 w-8 p-0"
          >
            {isVisible ? (
              <Eye className="w-4 h-4 text-teal-600" />
            ) : (
              <EyeOff className="w-4 h-4 text-slate-400" />
            )}
          </Button>
        </div>

        {/* Radius Slider */}
        <div>
          <label className="text-xs font-medium text-slate-600 mb-2 block">
            Radius: {radius[0]}px
          </label>
          <Slider
            value={radius}
            onValueChange={setRadius}
            min={5}
            max={50}
            step={1}
            className="w-full"
          />
        </div>

        {/* Opacity Slider */}
        <div>
          <label className="text-xs font-medium text-slate-600 mb-2 block">
            Opacity: {Math.round(opacity[0] * 100)}%
          </label>
          <Slider
            value={opacity}
            onValueChange={setOpacity}
            min={0}
            max={1}
            step={0.1}
            className="w-full"
          />
        </div>

        {/* Legend */}
        <div className="text-xs space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-green-500" />
            <span>1 case</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-yellow-500" />
            <span>2-5 cases</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-orange-500" />
            <span>6-10 cases</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <span>10+ cases</span>
          </div>
        </div>
      </div>
    </Card>
  );
}
