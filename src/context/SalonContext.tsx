import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_GALLERY,
  DEFAULT_OFFERS,
  DEFAULT_SALON_SETTINGS,
  DEFAULT_SERVICES,
  DEFAULT_STAFF,
  DEFAULT_TESTIMONIALS,
} from '../data/defaultSalonData';
import { testConnection } from '../lib/firebase';
import { fetchPublicCatalog, PublicCatalogData } from '../services/salonService';

interface SalonContextValue extends PublicCatalogData {
  loading: boolean;
  error: string | null;
  refreshCatalog: (includeInactive?: boolean) => Promise<void>;
}

const SalonContext = createContext<SalonContextValue | null>(null);

export const SalonProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [catalog, setCatalog] = useState<PublicCatalogData>({
    settings: DEFAULT_SALON_SETTINGS,
    categories: DEFAULT_CATEGORIES,
    services: DEFAULT_SERVICES,
    staff: DEFAULT_STAFF,
    staffBlocks: [],
    offers: DEFAULT_OFFERS,
    gallery: DEFAULT_GALLERY,
    testimonials: DEFAULT_TESTIMONIALS,
    isInitializedInFirestore: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshCatalog = useCallback(async (includeInactive = false) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPublicCatalog(includeInactive);
      setCatalog(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load salon information.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    testConnection();
    refreshCatalog(false);
  }, [refreshCatalog]);

  return (
    <SalonContext.Provider
      value={{
        ...catalog,
        loading,
        error,
        refreshCatalog,
      }}
    >
      {children}
    </SalonContext.Provider>
  );
};

export function useSalon(): SalonContextValue {
  const ctx = useContext(SalonContext);
  if (!ctx) throw new Error('useSalon must be used inside SalonProvider');
  return ctx;
}
