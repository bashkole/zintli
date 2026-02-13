import React, { createContext, useContext, useEffect, useState } from "react";

type LocationContextValue = {
  selectedLocationId: string | null;
  setSelectedLocationId: (id: string | null) => void;
};

const LocationContext = createContext<LocationContextValue | null>(null);

const STORAGE_KEY = "zintli_selected_location";

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const [selectedLocationId, setSelectedLocationIdState] = useState<string | null>(null);

  // Load from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      setSelectedLocationIdState(stored);
    }
  }, []);

  const setSelectedLocationId = (id: string | null) => {
    setSelectedLocationIdState(id);
    if (id) {
      localStorage.setItem(STORAGE_KEY, id);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  return (
    <LocationContext.Provider value={{ selectedLocationId, setSelectedLocationId }}>
      {children}
    </LocationContext.Provider>
  );
}

export function useLocation(): LocationContextValue {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error("useLocation must be used within LocationProvider");
  return ctx;
}