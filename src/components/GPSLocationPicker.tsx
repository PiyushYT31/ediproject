import React, { useState } from 'react';
import { Navigation, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useLocation } from '../context/LocationContext';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix Leaflet's default icon path issues in React/Vite
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

interface GPSLocationPickerProps {
  onLocationFound: (location: { lat: number, lng: number, address: string, area?: string, state: string, city: string }) => void;
  onFallback: () => void;
}

export default function GPSLocationPicker({ onLocationFound, onFallback }: GPSLocationPickerProps) {
  const { setLocation } = useLocation();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [position, setPosition] = useState<{ lat: number, lng: number } | null>(null);
  const [addressInfo, setAddressInfo] = useState<{ address: string, area: string, city: string, state: string } | null>(null);

  const fetchAddress = async (lat: number, lng: number) => {
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
      const data = await response.json();
      const addr = data?.address || {};

      const city = addr.city || addr.town || addr.village || addr.county || "Pune";
      const area = addr.suburb || addr.neighbourhood || addr.city_district || addr.road || city;
      const state = addr.state || "Maharashtra";
      const address = data?.display_name || `${area}, ${city}, ${state}`;

      setAddressInfo({ address, area, city, state });
      setLocation({ latitude: lat, longitude: lng, area, city, state, address });

      return { address, area, city, state };
    } catch (err) {
      console.error("Reverse geocoding failed", err);
      const fallback = { address: "Shivaji Nagar, Pune, Maharashtra", area: "Shivaji Nagar", city: "Pune", state: "Maharashtra" };
      setAddressInfo(fallback);
      setLocation({ latitude: lat, longitude: lng, ...fallback });
      return fallback;
    }
  };

  const handleDetectLocation = () => {
    setLoading(true);
    setError('');

    if (!navigator.geolocation) {
      setError("GPS not supported");
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setPosition({ lat: latitude, lng: longitude });

        const addrInfo = await fetchAddress(latitude, longitude);
        setLoading(false);
        onLocationFound({
          lat: latitude,
          lng: longitude,
          address: addrInfo.address,
          area: addrInfo.area,
          state: addrInfo.state,
          city: addrInfo.city
        });
      },
      () => {
        setError("Turn on GPS permission or pick your city below.");
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const LocationMarker = () => {
    useMapEvents({
      click(e) {
        setPosition(e.latlng);
        setLoading(true);
        fetchAddress(e.latlng.lat, e.latlng.lng).then(addrInfo => {
          setLoading(false);
          onLocationFound({
            lat: e.latlng.lat,
            lng: e.latlng.lng,
            address: addrInfo.address,
            state: addrInfo.state,
            city: addrInfo.city
          });
        });
      },
    });

    return position === null ? null : (
      <Marker position={position} />
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <button
          onClick={handleDetectLocation}
          disabled={loading}
          className="flex-1 w-full py-4 bg-[#141414]/5 dark:bg-slate-800 hover:bg-[#141414]/10 dark:hover:bg-slate-700 text-[#141414] dark:text-slate-100 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
        >
          {loading ? (
            <div className="animate-spin w-5 h-5 border-2 border-[#141414] dark:border-white border-t-transparent rounded-full" />
          ) : (
            <Navigation className="w-5 h-5" />
          )}
          Use current GPS
        </button>
        <button
          onClick={onFallback}
          className="w-full sm:w-auto px-6 py-4 border border-[#141414]/10 dark:border-slate-700 rounded-xl font-bold text-[#141414]/60 dark:text-slate-300 hover:text-[#141414] dark:hover:text-white hover:border-[#141414]/30 dark:hover:border-slate-500 transition-all text-sm"
        >
          Pick city
        </button>
      </div>

      {error && (
        <div className="bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 p-3 rounded-xl flex items-center justify-between gap-2 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={handleDetectLocation}
            className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-700 hover:bg-rose-100 dark:hover:bg-rose-900 text-rose-700 dark:text-rose-300 font-bold shrink-0 cursor-pointer"
          >
            Try Again
          </button>
        </div>
      )}

      {position && (
        <div className="space-y-3">
          <div className="h-[200px] w-full rounded-2xl overflow-hidden border border-[#141414]/10 dark:border-slate-700 relative z-0">
            <MapContainer
              center={position}
              zoom={13}
              scrollWheelZoom={false}
              style={{ height: '100%', width: '100%' }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <LocationMarker />
            </MapContainer>
          </div>

          {addressInfo && (
            <div className="bg-green-50 dark:bg-emerald-950/60 border border-green-100 dark:border-emerald-800 p-3 rounded-xl flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-green-900 dark:text-emerald-200">{addressInfo.city}, {addressInfo.state}</p>
                <p className="text-xs text-green-700 dark:text-emerald-300 mt-1 line-clamp-2">{addressInfo.address}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
