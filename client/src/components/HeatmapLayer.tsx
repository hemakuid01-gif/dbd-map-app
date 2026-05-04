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
  const heatmapRef = useRef<any>(null);
  const [isVisible, setIsVisible] = useState(true);
  const [radius, setRadius] = useState([25]);
  const [opacity, setOpacity] = useState([0.7]);

  // Convert cases to heatmap data points
  const getHeatmapData = () => {
    if (!window.google?.maps?.visualization) return [];

    return cases
      .filter((c) => c.latitude && c.longitude)
      .flatMap((caseData) => {
        const lat = typeof caseData.latitude === 'string' ? parseFloat(caseData.latitude) : caseData.latitude;
        const lng = typeof caseData.longitude === 'string' ? parseFloat(caseData.longitude) : caseData.longitude;
        
        if (isNaN(lat) || isNaN(lng)) return [];
        
        // Create multiple points based on case count for better density visualization
        const pointCount = Math.min(Math.ceil(caseData.casesCount / 5), 10);
        const points: any[] = [];

        for (let i = 0; i < pointCount; i++) {
          // Add slight random offset to avoid exact overlapping
          const offsetLat = (Math.random() - 0.5) * 0.01;
          const offsetLng = (Math.random() - 0.5) * 0.01;

          points.push(
            new window.google.maps.LatLng(
              lat + offsetLat,
              lng + offsetLng
            )
          );
        }
        return points;
      });
  };

  // Initialize or update heatmap
  useEffect(() => {
    if (!map || !window.google?.maps?.visualization) return;

    const heatmapData = getHeatmapData();

    if (!heatmapRef.current) {
      // Create new heatmap
      heatmapRef.current = new window.google.maps.visualization.HeatmapLayer({
        data: heatmapData,
        map: map,
        radius: radius[0],
        opacity: opacity[0],
        gradient: [
          "rgba(0, 255, 0, 0)",
          "rgba(0, 255, 0, 1)",
          "rgba(255, 255, 0, 1)",
          "rgba(255, 165, 0, 1)",
          "rgba(255, 0, 0, 1)",
        ],
      });
    } else if (heatmapRef.current && heatmapRef.current.setData) {
      // Update existing heatmap data
      heatmapRef.current.setData(heatmapData);
    }

    // Apply visibility
    if (heatmapRef.current && heatmapRef.current.setMap) {
      heatmapRef.current.setMap(isVisible ? map : null);
    }
  }, [map, cases, isVisible]);

  // Update radius and opacity
  useEffect(() => {
    if (heatmapRef.current && heatmapRef.current.setOptions) {
      heatmapRef.current.setOptions({
        radius: radius[0],
        opacity: opacity[0],
      });
    }
  }, [radius, opacity]);

  return (
    <Card className="absolute bottom-6 left-6 p-4 bg-white border-0 shadow-lg z-10 w-72">
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-slate-900">Heatmap Layer</h3>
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

        {isVisible && (
          <>
            {/* Radius Control */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">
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

            {/* Opacity Control */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">
                Opacity: {Math.round(opacity[0] * 100)}%
              </label>
              <Slider
                value={[opacity[0] * 100]}
                onValueChange={(val) => setOpacity([val[0] / 100])}
                min={0}
                max={100}
                step={5}
                className="w-full"
              />
            </div>

            {/* Legend */}
            <div className="pt-2 border-t border-slate-200">
              <p className="text-xs font-medium text-slate-600 mb-2">
                Case Density
              </p>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-green-500" />
                  <span className="text-xs text-slate-600">Low</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-yellow-500" />
                  <span className="text-xs text-slate-600">Medium</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-orange-500" />
                  <span className="text-xs text-slate-600">High</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-600" />
                  <span className="text-xs text-slate-600">Critical</span>
                </div>
              </div>
            </div>

            {/* Status */}
            {isLoading && (
              <p className="text-xs text-slate-500 text-center">
                Updating heatmap...
              </p>
            )}
            <p className="text-xs text-slate-500 text-center">
              {cases.filter((c) => c.latitude && c.longitude).length} cases
              visualized
            </p>
          </>
        )}
      </div>
    </Card>
  );
}
