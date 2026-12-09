import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export interface RouteNavState {
  preselectedServiceIds?: string[];
  preselectedStaffId?: string;
  preselectedOfferTitle?: string;
  bookingResult?: unknown;
}

interface RouterContextValue {
  pathname: string;
  navState: RouteNavState;
  navigate: (to: string, state?: RouteNavState) => void;
}

const RouterContext = createContext<RouterContextValue | null>(null);

const ROUTE_META: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'SalonFlow – Luxury Hair, Skin & Bridal Studio',
    description:
      'Experience exceptional hair, skin and beauty services delivered by professionals who understand your style. Book your appointment online.',
  },
  '/services': {
    title: 'Services & Pricing – SalonFlow',
    description:
      'Explore curated hair cutting, dimensional balayage, botanical facials, nail care, spa rituals, and bridal packages with transparent pricing.',
  },
  '/team': {
    title: 'Our Team – SalonFlow Stylists & Specialists',
    description:
      'Meet our creative directors, colour specialists, dermal therapists, and bridal artists at SalonFlow.',
  },
  '/gallery': {
    title: 'Gallery – SalonFlow Studio & Transformations',
    description:
      'Browse real salon interiors, dimensional hair styling, bridal artistry, and skincare suites at SalonFlow.',
  },
  '/offers': {
    title: 'Offers & Packages – SalonFlow',
    description:
      'Discover first-visit privileges, hair spa duos, and bridal beauty packages available at SalonFlow.',
  },
  '/contact': {
    title: 'Contact & Hours – SalonFlow',
    description:
      'Visit SalonFlow on Lavelle Road, Bengaluru. View opening hours and concierge contact details.',
  },
  '/book': {
    title: 'Book Appointment – SalonFlow',
    description:
      'Reserve your salon appointment online in real time. Choose your services, preferred stylist, date, and available time slot.',
  },
  '/booking-success': {
    title: 'Booking Confirmed – SalonFlow',
    description: 'Your SalonFlow appointment request summary and calendar details.',
  },
  '/admin': {
    title: 'Admin Dashboard – SalonFlow',
    description: 'SalonFlow salon management, appointments, staff, and analytics console.',
  },
};

function normalizePathname(raw: string): string {
  const trimmed = raw.replace(/\/+$/, '');
  return trimmed || '/';
}

export const RouterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [pathname, setPathname] = useState<string>(() =>
    normalizePathname(window.location.pathname || '/')
  );
  const [navState, setNavState] = useState<RouteNavState>({});

  useEffect(() => {
    const onPop = () => {
      setPathname(normalizePathname(window.location.pathname || '/'));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    const base = pathname.startsWith('/admin') ? '/admin' : pathname;
    const meta = ROUTE_META[base] || ROUTE_META['/'];
    document.title = meta.title;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute('content', meta.description);
  }, [pathname]);

  const navigate = useCallback((to: string, state: RouteNavState = {}) => {
    const cleanPath = normalizePathname(to.startsWith('/') ? to : `/${to}`);
    window.history.pushState({}, '', cleanPath);
    setPathname(cleanPath);
    setNavState(state);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <RouterContext.Provider value={{ pathname, navState, navigate }}>
      {children}
    </RouterContext.Provider>
  );
};

export function useRouter(): RouterContextValue {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error('useRouter must be used inside RouterProvider');
  return ctx;
}
