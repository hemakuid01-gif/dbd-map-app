import { useEffect, useRef } from "react";
import { jeparaGeoJSON } from "@/data/jepara-geojson";
import { buildRegionTooltipContent } from "@/lib/mapRegionTooltip";

interface CaseCount {
  regencyId: number;
  count: number;
}

interface ChoroplethLayerProps {
  map: any;
  caseCounts: CaseCount[];
  onRegencyClick?: (regencyId: number, regencyName: string) => void;
}

const getColorByCount = (count: number): string => {
  if (count === 0) return "#90EE90";
  if (count <= 5) return "#7CB342";
  if (count <= 10) return "#FDD835";
  if (count <= 20) return "#FB8C00";
  return "#E53935";
};

export default function ChoroplethLayer({ map, caseCounts, onRegencyClick }: ChoroplethLayerProps) {
  const polygonsRef = useRef<Map<number, any[]>>(new Map());
  const caseCountsRef = useRef(caseCounts);

  useEffect(() => {
    if (!map) return;
    const countMap = new Map(caseCounts.map((item) => [item.regencyId, item.count]));

    const createPolygon = (paths: Array<{ lat: number; lng: number }>, regencyId: number, regencyName: string, color: string) => {
      const polygon = new window.google.maps.Polygon({
        paths,
        fillColor: color,
        fillOpacity: 0.6,
        strokeColor: "#333",
        strokeWeight: 2,
        map,
      });
      const infoWindow = new window.google.maps.InfoWindow();

      polygon.addListener("mouseover", (event: any) => {
        polygon.setOptions({ fillOpacity: 0.8 });
        const count = caseCountsRef.current.find((item) => item.regencyId === regencyId)?.count || 0;
        infoWindow.setContent(buildRegionTooltipContent(regencyName, count));
        if (event?.latLng) infoWindow.setPosition(event.latLng);
        infoWindow.open({ map, shouldFocus: false });
      });
      polygon.addListener("mouseout", () => {
        polygon.setOptions({ fillOpacity: 0.6 });
        infoWindow.close();
      });
      polygon.addListener("click", () => onRegencyClick?.(regencyId, regencyName));
      return polygon;
    };

    try {
      jeparaGeoJSON.features.forEach((feature: any) => {
        const regencyId = feature.properties.regencyId;
        const regencyName = feature.properties.name;
        const color = getColorByCount(countMap.get(regencyId) || 0);
        const polygonsForRegency: any[] = [];
        const rawPolygons = feature.geometry.type === "MultiPolygon"
          ? feature.geometry.coordinates
          : feature.geometry.type === "Polygon"
            ? [feature.geometry.coordinates]
            : [];

        rawPolygons.forEach((rawPolygon: any, polygonIndex: number) => {
          const ring = rawPolygon?.[0];
          if (!Array.isArray(ring)) {
            console.warn(`No valid ring for ${regencyName} polygon ${polygonIndex}`);
            return;
          }
          const paths = ring
            .map((coordinate: number[]) => {
              const lat = Number(coordinate?.[1]);
              const lng = Number(coordinate?.[0]);
              return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
            })
            .filter((path: { lat: number; lng: number } | null): path is { lat: number; lng: number } => path !== null);
          if (!paths.length) {
            console.warn(`No valid paths for ${regencyName} polygon ${polygonIndex}`);
            return;
          }
          polygonsForRegency.push(createPolygon(paths, regencyId, regencyName, color));
        });

        if (polygonsForRegency.length) polygonsRef.current.set(regencyId, polygonsForRegency);
      });
    } catch (error) {
      console.error("Error rendering GeoJSON:", error);
    }

    return () => {
      polygonsRef.current.forEach((polygons) => polygons.forEach((polygon) => polygon.setMap(null)));
      polygonsRef.current.clear();
    };
  }, [map]);

  useEffect(() => {
    caseCountsRef.current = caseCounts;
    const countMap = new Map(caseCounts.map((item) => [item.regencyId, item.count]));
    polygonsRef.current.forEach((polygons, regencyId) => {
      const color = getColorByCount(countMap.get(regencyId) || 0);
      polygons.forEach((polygon) => polygon.setOptions({ fillColor: color }));
    });
  }, [caseCounts]);

  return null;
}
