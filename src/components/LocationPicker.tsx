import React, { useState, useEffect, useRef } from 'react';
import { INDIAN_STATES } from '../data/indianGeography';
import { useI18n } from '../lib/i18n';
import { useLocation } from '../context/LocationContext';
import { MapPin } from 'lucide-react';
import GPSLocationPicker from './GPSLocationPicker';

export interface LocationData {
  state: string;
  city: string;
  area?: string;
  latitude?: number;
  longitude?: number;
  address?: string;
}

interface LocationPickerProps {
  onLocationChange: (data: LocationData | string, city?: string) => void;
  initialState?: string;
  initialCity?: string;
  defaultToManual?: boolean;
}

const POPULAR_AREAS: { label: string; area: string; city: string; state: string; lat: number; lng: number }[] = [
  { label: "Shivaji Nagar, Pune", area: "Shivaji Nagar", city: "Pune", state: "Maharashtra", lat: 18.5314, lng: 73.8446 },
  { label: "Kothrud, Pune", area: "Kothrud", city: "Pune", state: "Maharashtra", lat: 18.5074, lng: 73.8077 },
  { label: "Baner, Pune", area: "Baner", city: "Pune", state: "Maharashtra", lat: 18.5590, lng: 73.7868 },
  { label: "Andheri West, Mumbai", area: "Andheri West", city: "Mumbai", state: "Maharashtra", lat: 19.1363, lng: 72.8277 },
  { label: "Koramangala, Bengaluru", area: "Koramangala", city: "Bengaluru", state: "Karnataka", lat: 12.9352, lng: 77.6245 },
];

// Approximate city coordinates for major Indian cities to provide realistic GPS coordinates when entered manually
const CITY_COORDINATES: Record<string, { lat: number; lng: number }> = {
  Mumbai: { lat: 19.0760, lng: 72.8777 },
  Pune: { lat: 18.5204, lng: 73.8567 },
  Nagpur: { lat: 21.1458, lng: 79.0882 },
  Thane: { lat: 19.2183, lng: 72.9781 },
  Nashik: { lat: 19.9975, lng: 73.7898 },
  Bengaluru: { lat: 12.9716, lng: 77.5946 },
  Mysuru: { lat: 12.2958, lng: 76.6394 },
  Ahmedabad: { lat: 23.0225, lng: 72.5714 },
  Surat: { lat: 21.1702, lng: 72.8311 },
  Chennai: { lat: 13.0827, lng: 80.2707 },
  Coimbatore: { lat: 11.0168, lng: 76.9558 },
  Lucknow: { lat: 26.8467, lng: 80.9462 },
  Kanpur: { lat: 26.4499, lng: 80.3319 },
  "New Delhi": { lat: 28.6139, lng: 77.2090 },
  Delhi: { lat: 28.7041, lng: 77.1025 },
  Kolkata: { lat: 22.5726, lng: 88.3639 },
  Jaipur: { lat: 26.9124, lng: 75.7873 },
  Hyderabad: { lat: 17.3850, lng: 78.4867 },
  Indore: { lat: 22.7196, lng: 75.8577 },
  Bhopal: { lat: 23.2599, lng: 77.4126 },
  Patna: { lat: 25.5941, lng: 85.1376 },
  Kochi: { lat: 9.9312, lng: 76.2673 },
  Thiruvananthapuram: { lat: 8.5241, lng: 76.9366 },
};

export default function LocationPicker({ onLocationChange, initialState, initialCity, defaultToManual = false }: LocationPickerProps) {
  const { t } = useI18n();
  const { setLocation } = useLocation();
  const [selectedState, setSelectedState] = useState(initialState || '');
  const [selectedCity, setSelectedCity] = useState(initialCity || '');
  const [customArea, setCustomArea] = useState('');
  const [useGPS, setUseGPS] = useState(!defaultToManual);

  const onLocationChangeRef = useRef(onLocationChange);
  const setLocationRef = useRef(setLocation);
  const hasInteractedRef = useRef(false);
  useEffect(() => {
    onLocationChangeRef.current = onLocationChange;
    setLocationRef.current = setLocation;
  });

  const availableCities = INDIAN_STATES.find(s => s.name === selectedState)?.cities || [];

  useEffect(() => {
    if (!hasInteractedRef.current) return;
    if (selectedState && selectedCity && !useGPS) {
      const cityCoords = CITY_COORDINATES[selectedCity] || { lat: 19.0760, lng: 72.8777 };
      const cleanArea = customArea.trim() || selectedCity;
      const locationData: LocationData = {
        state: selectedState,
        city: selectedCity,
        area: cleanArea,
        latitude: cityCoords.lat,
        longitude: cityCoords.lng,
        address: customArea.trim() ? `${cleanArea}, ${selectedCity}, ${selectedState}` : `${selectedCity}, ${selectedState}`,
      };
      
      setLocationRef.current({
        latitude: cityCoords.lat,
        longitude: cityCoords.lng,
        area: cleanArea,
        city: selectedCity,
        state: selectedState,
        address: locationData.address,
      });
      // Call with object as first param, and support legacy (state, city) signature
      onLocationChangeRef.current(locationData, selectedCity);
    }
  }, [selectedState, selectedCity, customArea, useGPS]);

  const handleStateChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    hasInteractedRef.current = true;
    setSelectedState(e.target.value);
    setSelectedCity('');
  };

  const handleGPSLocationFound = (loc: { lat: number, lng: number, address: string, area?: string, state: string, city: string }) => {
    const locationData: LocationData = {
      state: loc.state,
      city: loc.city,
      area: loc.area || loc.city,
      latitude: loc.lat,
      longitude: loc.lng,
      address: loc.address,
    };
    onLocationChange(locationData, loc.city);
  };

  const handleQuickPick = (preset: (typeof POPULAR_AREAS)[number]) => {
    setSelectedState(preset.state);
    setSelectedCity(preset.city);
    setCustomArea(preset.area);
    const locationData: LocationData = {
      state: preset.state,
      city: preset.city,
      area: preset.area,
      latitude: preset.lat,
      longitude: preset.lng,
      address: `${preset.area}, ${preset.city}, ${preset.state}`,
    };
    setLocation({
      latitude: preset.lat,
      longitude: preset.lng,
      area: preset.area,
      city: preset.city,
      state: preset.state,
      address: locationData.address,
    });
    onLocationChange(locationData, preset.city);
  };

  if (useGPS) {
    return <GPSLocationPicker onLocationFound={handleGPSLocationFound} onFallback={() => setUseGPS(false)} />;
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-[#6E42E5] dark:text-violet-400" />
          Quick area pick
        </label>
        <button type="button" onClick={() => setUseGPS(true)} className="text-xs font-bold text-[#6E42E5] dark:text-violet-400 underline cursor-pointer">
          Use GPS
        </button>
      </div>

      {/* Quick City / Area Chips */}
      <div className="flex flex-wrap gap-2">
        {POPULAR_AREAS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => handleQuickPick(preset)}
            className="px-3 py-1.5 rounded-full text-xs font-bold bg-[#F5F5F5] dark:bg-slate-800 hover:bg-[#6E42E5] text-slate-700 dark:text-slate-200 hover:text-white border border-[#E5E7EB] dark:border-slate-700 transition-colors cursor-pointer"
          >
            {preset.label}
          </button>
        ))}
      </div>
      
      <div className="space-y-2">
        <select
          value={selectedState}
          onChange={handleStateChange}
          className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-[#141414]/10 dark:border-slate-700 rounded-xl focus:outline-none focus:border-[#141414] dark:focus:border-violet-400 transition-all font-medium text-sm text-slate-900 dark:text-slate-100"
        >
          <option value="">-- {t('selectState')} --</option>
          {INDIAN_STATES.map((state) => (
            <option key={state.name} value={state.name}>
              {state.name}
            </option>
          ))}
        </select>
      </div>

      {selectedState && (
        <div className="space-y-2">
          <label className="text-sm font-bold text-[#141414]/60 dark:text-slate-300 flex items-center gap-2">
            <MapPin className="w-4 h-4" />
            {t('selectCity')}
          </label>
          <select
            value={selectedCity}
            onChange={(e) => {
              hasInteractedRef.current = true;
              setSelectedCity(e.target.value);
            }}
            className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-[#141414]/10 dark:border-slate-700 rounded-xl focus:outline-none focus:border-[#141414] dark:focus:border-violet-400 transition-all font-medium text-sm text-slate-900 dark:text-slate-100"
          >
            <option value="">-- {t('selectCity')} --</option>
            {availableCities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={customArea}
            onChange={(e) => {
              hasInteractedRef.current = true;
              setCustomArea(e.target.value);
            }}
            placeholder="Area / locality (e.g. Kothrud)"
            className="w-full px-4 py-2.5 bg-white dark:bg-slate-800 border border-[#141414]/10 dark:border-slate-700 rounded-xl focus:outline-none focus:border-[#6E42E5] dark:focus:border-violet-400 transition-all font-medium text-sm text-slate-900 dark:text-slate-100"
          />
        </div>
      )}
    </div>
  );
}
