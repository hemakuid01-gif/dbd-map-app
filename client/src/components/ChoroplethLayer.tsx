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
  const polygonsRef = useRef<Map<number, any[]>>(new Map());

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
          const polygonsForRegency: any[] = [];

          // Handle MultiPolygon geometry
          if (feature.geometry.type === "MultiPolygon") {
            const coordinates = feature.geometry.coordinates;
            
            // Validate coordinates is an array
            if (!Array.isArray(coordinates)) {
              console.warn(`Invalid coordinates for ${regencyName}: not an array`);
              return;
            }

            // Render ALL polygons in the MultiPolygon
            coordinates.forEach((polygon: any, polygonIndex: number) => {
              if (!Array.isArray(polygon) || polygon.length === 0) return;
              
              // Get the outer ring (first ring in the polygon)
              const ring = polygon[0];
              
              if (!Array.isArray(ring) || ring.length === 0) {
                console.warn(`No valid ring for ${regencyName} polygon ${polygonIndex}`);
                return;
              }

              const paths = ring.map((coord: number[]) => {
                if (!Array.isArray(coord) || coord.length < 2) {
                  return null;
                }
                const lat = parseFloat(String(coord[1]));
                const lng = parseFloat(String(coord[0]));
                if (isNaN(lat) || isNaN(lng)) {
                  console.warn(`Invalid coordinates for ${regencyName} polygon ${polygonIndex}: [${coord[0]}, ${coord[1]}]`);
                  return null;
                }
                return { lat, lng };
              }).filter((p: any) => p !== null);

              if (paths.length === 0) {
                console.warn(`No valid paths for ${regencyName} polygon ${polygonIndex}`);
                return;
              }

              // Create polygon for this part
              const polygonObj = new (window as any).google.maps.Polygon({
                paths: paths,
                fillColor: color,
                fillOpacity: 0.6,
                strokeColor: "#333",
                strokeWeight: 2,
                map: map,
              });

              // Add hover effect
              polygonObj.addListener("mouseover", () => {
                polygonObj.setOptions({ fillOpacity: 0.8 });
              });

              polygonObj.addListener("mouseout", () => {
                polygonObj.setOptions({ fillOpacity: 0.6 });
              });

              // Add click handler
              polygonObj.addListener("click", () => {
                if (onRegencyClick) {
                  onRegencyClick(regencyId, regencyName);
                }
              });

              polygonsForRegency.push(polygonObj);
            });
          } else if (feature.geometry.type === "Polygon") {
            // For Polygon, use the outer ring
            const coordinates = feature.geometry.coordinates;
            
            if (!Array.isArray(coordinates) || coordinates.length === 0) {
              console.warn(`Invalid coordinates for ${regencyName}: not a valid polygon`);
              return;
            }

            const ring = coordinates[0];
            
            if (!Array.isArray(ring) || ring.length === 0) {
              console.warn(`No valid ring for ${regencyName}`);
              return;
            }

            const paths = ring.map((coord: number[]) => {
              if (!Array.isArray(coord) || coord.length < 2) {
                return null;
              }
              const lat = parseFloat(String(coord[1]));
              const lng = parseFloat(String(coord[0]));
              if (isNaN(lat) || isNaN(lng)) {
                console.warn(`Invalid coordinates for ${regencyName}: [${coord[0]}, ${coord[1]}]`);
                return null;
              }
              return { lat, lng };
            }).filter((p: any) => p !== null);

            if (paths.length > 0) {
              const polygonObj = new (window as any).google.maps.Polygon({
                paths: paths,
                fillColor: color,
                fillOpacity: 0.6,
                strokeColor: "#333",
                strokeWeight: 2,
                map: map,
              });

              // Add hover effect
              polygonObj.addListener("mouseover", () => {
                polygonObj.setOptions({ fillOpacity: 0.8 });
              });

              polygonObj.addListener("mouseout", () => {
                polygonObj.setOptions({ fillOpacity: 0.6 });
              });

              // Add click handler
              polygonObj.addListener("click", () => {
                if (onRegencyClick) {
                  onRegencyClick(regencyId, regencyName);
                }
              });

              polygonsForRegency.push(polygonObj);
            }
          }

          if (polygonsForRegency.length === 0) {
            console.warn(`No valid polygons for ${regencyName}`);
            return;
          }

          polygonsRef.current.set(regencyId, polygonsForRegency);
        } catch (featureError) {
          console.error(`Error processing feature ${regencyName}:`, featureError);
        }
      });
    } catch (error) {
      console.error("Error rendering GeoJSON:", error);
    }

    return () => {
      // Cleanup polygons
      polygonsRef.current.forEach((polygons) => {
        polygons.forEach((polygon) => {
          polygon.setMap(null);
        });
      });
      polygonsRef.current.clear();
    };
  }, [map]);

  // Update colors when case counts change
  useEffect(() => {
    const countMap = new Map(caseCounts.map((c) => [c.regencyId, c.count]));

    polygonsRef.current.forEach((polygons, regencyId) => {
      const count = countMap.get(regencyId) || 0;
      const color = getColorByCount(count);
      polygons.forEach((polygon) => {
        polygon.setOptions({ fillColor: color });
      });
    });
  }, [caseCounts]);

  return null;
}
