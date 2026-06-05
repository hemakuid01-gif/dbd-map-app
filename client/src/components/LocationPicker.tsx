import React, { useEffect, useRef, useState } from 'react';
import { Button } from './ui/button';
import { X } from 'lucide-react';
import { MapView } from './Map';

interface LocationPickerProps {
  initialLat?: number;
  initialLng?: number;
  regencyCenter?: { lat: number; lng: number };
  onLocationSelect: (lat: number, lng: number) => void;
  onClose: () => void;
}

export function LocationPicker({
  initialLat,
  initialLng,
  regencyCenter,
  onLocationSelect,
  onClose,
}: LocationPickerProps) {
  const markerRef = useRef<any>(null);
  const mapRef = useRef<any>(null);
  const [selectedLat, setSelectedLat] = useState(initialLat || regencyCenter?.lat || -6.8667);
  const [selectedLng, setSelectedLng] = useState(initialLng || regencyCenter?.lng || 110.6667);

  const handleMapReady = (map: any) => {
    mapRef.current = map;

    // Create draggable marker
    const marker = new window.google.maps.Marker({
      position: { lat: selectedLat, lng: selectedLng },
      map: map,
      draggable: true,
      title: 'Drag untuk pilih lokasi',
      icon: {
        path: window.google.maps.SymbolPath.CIRCLE,
        scale: 8,
        fillColor: '#0891b2',
        fillOpacity: 1,
        strokeColor: '#ffffff',
        strokeWeight: 2,
      },
    });

    markerRef.current = marker;

    // Update coordinates when marker is dragged
    marker.addListener('drag', () => {
      const pos = marker.getPosition();
      if (pos) {
        setSelectedLat(pos.lat());
        setSelectedLng(pos.lng());
      }
    });

    // Also allow clicking on map to place marker
    map.addListener('click', (e: any) => {
      if (e.latLng) {
        marker.setPosition(e.latLng);
        setSelectedLat(e.latLng.lat());
        setSelectedLng(e.latLng.lng());
      }
    });
  };

  const handleConfirm = () => {
    onLocationSelect(selectedLat, selectedLng);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-lg w-full max-w-2xl h-[600px] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">Pilih Lokasi di Map</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Map */}
        <div className="flex-1 overflow-hidden">
          <MapView
            initialCenter={{ lat: selectedLat, lng: selectedLng }}
            initialZoom={12}
            onMapReady={handleMapReady}
            className="w-full h-full"
          />
        </div>

        {/* Footer dengan koordinat dan tombol */}
        <div className="p-4 border-t bg-gray-50">
          <div className="mb-4 p-3 bg-blue-50 rounded-lg">
            <p className="text-sm text-gray-600">
              <strong>Latitude:</strong> {selectedLat.toFixed(6)}
            </p>
            <p className="text-sm text-gray-600">
              <strong>Longitude:</strong> {selectedLng.toFixed(6)}
            </p>
            <p className="text-xs text-gray-500 mt-2">
              Drag marker atau klik di map untuk ubah lokasi
            </p>
          </div>

          <div className="flex gap-2 justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
            >
              Batal
            </Button>
            <Button
              type="button"
              onClick={handleConfirm}
              className="bg-teal-600 hover:bg-teal-700"
            >
              Pilih Lokasi
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
