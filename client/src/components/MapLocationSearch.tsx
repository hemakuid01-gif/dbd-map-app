import { FormEvent, useEffect, useRef, useState } from "react";
import { LocateFixed, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface MapLocationSearchProps {
  map: any;
}

export default function MapLocationSearch({ map }: MapLocationSearchProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");

  const moveToLocation = (location: any, label: string, viewport?: any) => {
    if (!map || !location) return;
    if (viewport) map.fitBounds(viewport);
    else {
      map.panTo(location);
      map.setZoom(13);
    }
    toast.success(`Peta diarahkan ke ${label}`);
  };

  useEffect(() => {
    if (!map || !inputRef.current || !window.google?.maps?.places) return;
    const autocomplete = new window.google.maps.places.Autocomplete(inputRef.current, {
      fields: ["formatted_address", "geometry", "name"],
    });
    autocomplete.bindTo("bounds", map);
    const listener = autocomplete.addListener("place_changed", () => {
      const place = autocomplete.getPlace();
      if (!place.geometry?.location) return;
      const label = place.name || place.formatted_address || "lokasi pilihan";
      setQuery(place.formatted_address || label);
      moveToLocation(place.geometry.location, label, place.geometry.viewport);
    });
    return () => listener.remove();
  }, [map]);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanQuery = query.trim();
    if (!cleanQuery) return;
    if (!map || !window.google?.maps?.Geocoder) {
      toast.error("Pencarian lokasi sedang disiapkan.");
      return;
    }
    const geocoder = new window.google.maps.Geocoder();
    geocoder.geocode({ address: cleanQuery }, (results: any, status: string) => {
      if (status !== "OK" || !results?.[0]?.geometry?.location) {
        toast.error("Lokasi tidak ditemukan. Coba gunakan nama Kecamatan, desa, atau kota.");
        return;
      }
      const result = results[0];
      setQuery(result.formatted_address || cleanQuery);
      moveToLocation(result.geometry.location, result.formatted_address || cleanQuery, result.geometry.viewport);
    });
  };

  return <form onSubmit={handleSearch} className="flex min-w-[260px] flex-1 items-center gap-2" role="search"><div className="relative min-w-0 flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" /><Input ref={inputRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari Kecamatan, desa, atau kota" aria-label="Cari lokasi pada peta" className="bg-white pl-9" /></div><Button type="submit" variant="outline" className="gap-2" disabled={!map || !query.trim()}><LocateFixed className="h-4 w-4" /><span className="hidden sm:inline">Cari</span></Button></form>;
}
