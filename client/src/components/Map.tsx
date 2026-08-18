import { useEffect, useRef } from "react";
import { usePersistFn } from "@/hooks/usePersistFn";
import { cn } from "@/lib/utils";

declare global {
  interface Window {
    google: any;
  }
}

const API_KEY = import.meta.env.VITE_FRONTEND_FORGE_API_KEY;
const FORGE_BASE_URL =
  import.meta.env.VITE_FRONTEND_FORGE_API_URL ||
  "https://forge.butterfly-effect.dev";
const MAPS_PROXY_URL = `${FORGE_BASE_URL}/v1/maps/proxy`;

let mapScriptPromise: Promise<void> | null = null;

function loadMapScript() {
  // Return cached promise if already loading
  if (mapScriptPromise) {
    return mapScriptPromise;
  }

  mapScriptPromise = new Promise((resolve) => {
    // Check if Google Maps is already loaded
    if (window.google?.maps) {
      resolve();
      return;
    }

    // Check if script is already in DOM
    const existingScript = document.querySelector(
      'script[src*="maps/api/js"]'
    );
    if (existingScript) {
      if ((window as any).google?.maps) {
        resolve();
      } else {
        existingScript.addEventListener("load", () => resolve(), {
          once: true,
        });
      }
      return;
    }

    const script = document.createElement("script");
    script.src = `${MAPS_PROXY_URL}/maps/api/js?key=${API_KEY}&v=weekly&libraries=marker,places,geocoding,geometry,visualization`;
    script.async = true;
    script.crossOrigin = "anonymous";
    script.onload = () => {
      resolve();
    };
    script.onerror = () => {
      console.error("Failed to load Google Maps script");
      resolve(); // Still resolve to prevent hanging
    };
    document.head.appendChild(script);
  });

  return mapScriptPromise;
}

interface MapViewProps {
  className?: string;
  initialCenter?: any;
  initialZoom?: number;
  onMapReady?: (map: any) => void;
  onMapLoadingChange?: (isLoading: boolean) => void;
  onMapError?: (message: string) => void;
}

export function MapView({
  className,
  initialCenter = { lat: 37.7749, lng: -122.4194 },
  initialZoom = 12,
  onMapReady,
  onMapLoadingChange,
  onMapError,
}: MapViewProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const initAttempts = useRef(0);
  const maxRetries = 10;

  const init = usePersistFn(async () => {
    onMapLoadingChange?.(true);
    try {
      await loadMapScript();
    
    // Retry logic for container detection
    if (!mapContainer.current) {
      if (initAttempts.current < maxRetries) {
        initAttempts.current++;
        console.warn(`Map container not found, retrying... (attempt ${initAttempts.current}/${maxRetries})`);
        // Retry after a short delay
        setTimeout(() => init(), 100);
      } else {
        onMapLoadingChange?.(false);
        onMapError?.("Kontainer peta belum siap. Silakan muat ulang halaman.");
      }
      return;
    }
    
    // Reset retry counter on success
    initAttempts.current = 0;
    
    if (!window.google?.maps) {
      onMapLoadingChange?.(false);
      onMapError?.("Layanan peta belum dapat dimuat. Periksa koneksi internet lalu coba lagi.");
      return;
    }
    
    map.current = new window.google.maps.Map(mapContainer.current, {
      zoom: initialZoom,
      center: initialCenter,
      mapTypeControl: true,
      fullscreenControl: true,
      zoomControl: true,
      streetViewControl: true,
      mapId: "DEMO_MAP_ID",
    });
    if (onMapReady) {
      onMapReady(map.current);
    }
    onMapLoadingChange?.(false);
    } catch {
      onMapLoadingChange?.(false);
      onMapError?.("Layanan peta belum dapat dimuat. Periksa koneksi internet lalu coba lagi.");
    }
  });

  useEffect(() => {
    // Use requestAnimationFrame to ensure DOM is ready
    const frameId = requestAnimationFrame(() => {
      init();
    });
    
    return () => {
      cancelAnimationFrame(frameId);
    };
  }, [init]);

  return (
    <div ref={mapContainer} className={cn("w-full h-full", className)} />
  );
}
