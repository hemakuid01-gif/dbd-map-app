import { useEffect, useRef } from "react";
import { jeparaGeoJSON } from "@/data/jepara-geojson";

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
  const polygonsRef = useRef<Map<number, any>>(new Map());

  useEffect(() => {
    if (!map) return;

    // Use imported GeoJSON data
    const geojson = jeparaGeoJSON;

    try {
      // Create case count map for quick lookup
      const countMap = new Map(caseCounts.map((c) => [c.regencyId, c.count]));

      // Add each feature as a polygon
      geojson.features.forEach((feature: any) => {
        const regencyId = feature.properties.regencyId;
        const regencyName = feature.properties.name;
        const caseCount = countMap.get(regencyId) || 0;
        const color = getColorByCount(caseCount);

        try {
          // Handle MultiPolygon geometry
          const coordinates = feature.geometry.coordinates;
          let paths: any[] = [];

          if (feature.geometry.type === "MultiPolygon") {
            // For MultiPolygon, take the first polygon (largest area)
            if (coordinates.length > 0 && coordinates[0].length > 0) {
              paths = coordinates[0][0].map((coord: number[]) => {
                const lat = parseFloat(String(coord[1]));
                const lng = parseFloat(String(coord[0]));
                if (isNaN(lat) || isNaN(lng)) {
                  console.warn(`Invalid coordinates for ${regencyName}: [${coord[0]}, ${coord[1]}]`);
                  return null;
                }
                return { lat, lng };
              }).filter((p: any) => p !== null);
            }
          } else if (feature.geometry.type === "Polygon") {
            // For Polygon, use the outer ring
            if (coordinates.length > 0) {
              paths = coordinates[0].map((coord: number[]) => {
                const lat = parseFloat(String(coord[1]));
                const lng = parseFloat(String(coord[0]));
                if (isNaN(lat) || isNaN(lng)) {
                  console.warn(`Invalid coordinates for ${regencyName}: [${coord[0]}, ${coord[1]}]`);
                  return null;
                }
                return { lat, lng };
              }).filter((p: any) => p !== null);
            }
          }

          if (paths.length === 0) {
            console.warn(`No valid paths for ${regencyName}`);
            return;
          }

          // Create polygon
          const polygon = new (window as any).google.maps.Polygon({
            paths: paths,
            fillColor: color,
            fillOpacity: 0.6,
            strokeColor: "#333",
            strokeWeight: 2,
            map: map,
          });

          // Add hover effect
          polygon.addListener("mouseover", () => {
            polygon.setOptions({ fillOpacity: 0.8 });
            console.log(`${regencyName}: ${caseCount} cases`);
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
        } catch (featureError) {
          console.error(`Error processing feature ${regencyName}:`, featureError);
        }
      });
    } catch (error) {
      console.error("Error rendering GeoJSON:", error);
    }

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
