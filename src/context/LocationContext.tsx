import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { useAuth } from "./AuthContext";

export interface UserLocation {
  latitude: number;
  longitude: number;
  address: string;
  area?: string;
  city: string;
  state: string;
}

interface LocationContextType {
  location: UserLocation;
  isLocating: boolean;
  isInitialDetecting: boolean;
  needsLocationSelection: boolean;
  isLocationModalOpen: boolean;
  setIsLocationModalOpen: (open: boolean) => void;
  locationError: string | null;
  detectLocation: () => Promise<boolean>;
  setLocation: (newLoc: Partial<UserLocation>) => void;
  dismissLocationFallback: () => void;
}

// Default location: Pune, Maharashtra (Core WorkSphere Regional Hub)
const DEFAULT_LOCATION: UserLocation = {
  latitude: 18.5204,
  longitude: 73.8567,
  area: "Shivaji Nagar",
  city: "Pune",
  state: "Maharashtra",
  address: "FC Road, Shivaji Nagar, Pune, Maharashtra",
};

const STORAGE_KEY = "worksphere_user_location";

const LocationContext = createContext<LocationContextType | undefined>(undefined);

function getSavedLocation(): UserLocation | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed.city === "string") {
        return parsed as UserLocation;
      }
    }
  } catch {
    // ignore invalid localStorage data
  }
  return null;
}

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const hasAutoFetchedRef = useRef(false);

  const [location, setLocationState] = useState<UserLocation>(
    () => getSavedLocation() || DEFAULT_LOCATION
  );
  const [isLocating, setIsLocating] = useState(false);
  const [isInitialDetecting, setIsInitialDetecting] = useState<boolean>(
    () => !getSavedLocation()
  );
  const [needsLocationSelection, setNeedsLocationSelection] = useState(false);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const setLocation = (newLoc: Partial<UserLocation>) => {
    setLocationState((prev) => {
      const updated = { ...prev, ...newLoc };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // ignore storage quota errors
      }
      return updated;
    });
    setLocationError(null);
    setNeedsLocationSelection(false);
    setIsInitialDetecting(false);
  };

  const dismissLocationFallback = () => {
    setLocationState((prev) => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(prev));
      } catch {
        // ignore storage errors
      }
      return prev;
    });
    setNeedsLocationSelection(false);
    setIsLocationModalOpen(false);
  };

  const detectLocation = async (): Promise<boolean> => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocationError("GPS is not supported in this browser");
      setIsLocating(false);
      setIsInitialDetecting(false);
      if (!getSavedLocation()) {
        setNeedsLocationSelection(true);
      }
      return false;
    }

    setIsLocating(true);
    setLocationError(null);

    return new Promise((resolve) => {
      try {
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            const { latitude, longitude } = position.coords;

            try {
              const response = await fetch(
                `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
              );
              const data = await response.json();
              const addr = data?.address || {};

              const city =
                addr.city ||
                addr.town ||
                addr.village ||
                addr.county ||
                DEFAULT_LOCATION.city;
              const area =
                addr.suburb ||
                addr.neighbourhood ||
                addr.city_district ||
                addr.road ||
                addr.town ||
                city;
              const state = addr.state || DEFAULT_LOCATION.state;
              const address = data?.display_name || `${area}, ${city}, ${state}`;

              const newLocation: UserLocation = {
                latitude,
                longitude,
                area,
                city,
                state,
                address,
              };

              setLocationState(newLocation);
              try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(newLocation));
              } catch {
                // ignore storage errors
              }
              setNeedsLocationSelection(false);
              setIsLocating(false);
              setIsInitialDetecting(false);
              resolve(true);
            } catch {
              // Reverse geocode failed; still store coordinates & fallback city
              setLocationState((prev) => {
                const updated: UserLocation = {
                  ...prev,
                  latitude,
                  longitude,
                };
                try {
                  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
                } catch {
                  // ignore storage errors
                }
                return updated;
              });
              setNeedsLocationSelection(false);
              setIsLocating(false);
              setIsInitialDetecting(false);
              resolve(true);
            }
          },
          (err) => {
            console.warn("Geolocation denied or timed out:", err.message);
            setLocationError(
              err.code === 1
                ? "Location permission denied."
                : "Could not detect location in time."
            );
            setIsLocating(false);
            setIsInitialDetecting(false);
            if (!getSavedLocation()) {
              setNeedsLocationSelection(true);
            }
            resolve(false);
          },
          { enableHighAccuracy: true, timeout: 8000 }
        );
      } catch {
        setIsLocating(false);
        setIsInitialDetecting(false);
        if (!getSavedLocation()) {
          setNeedsLocationSelection(true);
        }
        resolve(false);
      }
    });
  };

  // Auto-detect on initial mount if no saved location exists in localStorage
  useEffect(() => {
    if (hasAutoFetchedRef.current) return;
    const saved = getSavedLocation();
    if (!saved) {
      hasAutoFetchedRef.current = true;
      setIsInitialDetecting(true);
      detectLocation();
    } else {
      hasAutoFetchedRef.current = true;
      setIsInitialDetecting(false);
    }
  }, [user?.uid]);

  return (
    <LocationContext.Provider
      value={{
        location,
        isLocating,
        isInitialDetecting,
        needsLocationSelection,
        isLocationModalOpen,
        setIsLocationModalOpen,
        locationError,
        detectLocation,
        setLocation,
        dismissLocationFallback,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}

export function useLocation() {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error("useLocation must be used within a LocationProvider");
  }
  return context;
}
