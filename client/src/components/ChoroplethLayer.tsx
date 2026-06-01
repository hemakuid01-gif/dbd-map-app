import { useEffect, useRef } from "react";

interface CaseCount {
  regencyId: number;
  count: number;
}

interface ChoroplethLayerProps {
  map: any;
  caseCounts: CaseCount[];
  onRegencyClick?: (regencyId: number, regencyName: string) => void;
}

// Color gradient based on case count
const getColorByCount = (count: number): string => {
  if (count === 0) return "#90EE90"; // Light Green
  if (count <= 5) return "#7CB342"; // Green
  if (count <= 10) return "#FDD835"; // Yellow
  if (count <= 20) return "#FB8C00"; // Orange
  return "#E53935"; // Red
};

export default function ChoroplethLayer({
  map,
  caseCounts,
  onRegencyClick,
}: ChoroplethLayerProps) {
  const dataLayerRef = useRef<any>(null);
  const polygonsRef = useRef<Map<number, any>>(new Map());

  useEffect(() => {
    if (!map) return;

    // Load GeoJSON
    fetch("/jepara-regencies.geojson")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((geojson) => {
        // Create case count map for quick lookup
        const countMap = new Map(caseCounts.map((c) => [c.regencyId, c.count]));

        // Add each feature as a polygon
        geojson.features.forEach((feature: any) => {
          const regencyId = feature.properties.regencyId;
          const regencyName = feature.properties.name;
          const caseCount = countMap.get(regencyId) || 0;
          const color = getColorByCount(caseCount);

          // Create polygon
          const polygon = new (window as any).google.maps.Polygon({
            paths: feature.geometry.coordinates[0].map((coord: number[]) => ({
              lat: coord[1],
              lng: coord[0],
            })),
            fillColor: color,
            fillOpacity: 0.6,
            strokeColor: "#333",
            strokeWeight: 2,
            map: map,
          });

          // Add hover effect
          polygon.addListener("mouseover", () => {
            polygon.setOptions({ fillOpacity: 0.8 });
            // Show tooltip (you can enhance this with a custom info window)
            console.log(
              `${regencyName}: ${caseCount} cases`
            );
          });

          polygon.addListener("mouseout", () => {
            polygon.setOptions({ fillOpacity: 0.6 });
          });

          // Add click handler
          polygon.addListener("click", () => {
            if (onRegencyClick) {
              onRegencyClick(regencyId, regencyName);
            }
          });

          polygonsRef.current.set(regencyId, polygon);
        });
      })
      .catch((error) => console.error("Error loading GeoJSON:", error));

    return () => {
      // Cleanup polygons
      polygonsRef.current.forEach((polygon) => {
        polygon.setMap(null);
      });
      polygonsRef.current.clear();
    };
  }, [map]);

  // Update colors when case counts change
  useEffect(() => {
    const countMap = new Map(caseCounts.map((c) => [c.regencyId, c.count]));

    polygonsRef.current.forEach((polygon, regencyId) => {
      const count = countMap.get(regencyId) || 0;
      const color = getColorByCount(count);
      polygon.setOptions({ fillColor: color });
    });
  }, [caseCounts]);

  return null;
}
