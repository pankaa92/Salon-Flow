/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy } from 'react';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { PublicLayout } from './components/layout/PublicLayout';
import { AuthProvider } from './context/AuthContext';
import { RouterProvider, useRouter } from './context/RouterContext';
import { SalonProvider } from './context/SalonContext';
import { Booking } from './pages/public/Booking';
import { BookingSuccess } from './pages/public/BookingSuccess';
import { Contact } from './pages/public/Contact';
import { Gallery } from './pages/public/Gallery';
import { Home } from './pages/public/Home';
import { Offers } from './pages/public/Offers';
import { Services } from './pages/public/Services';
import { Team } from './pages/public/Team';

const AdminPortal = lazy(() =>
  import('./pages/admin/AdminPortal').then((m) => ({ default: m.AdminPortal }))
);

const AppRoutes: React.FC = () => {
  const { pathname } = useRouter();

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#090909] text-[#F4F1EE] flex items-center justify-center text-xs uppercase tracking-[0.2em]">
            Loading Atelier Portal...
          </div>
        }
      >
        <AdminPortal />
      </Suspense>
    );
  }

  let page: React.ReactNode;
  switch (pathname) {
    case '/':
      page = <Home />;
      break;
    case '/services':
      page = <Services />;
      break;
    case '/team':
      page = <Team />;
      break;
    case '/gallery':
      page = <Gallery />;
      break;
    case '/offers':
      page = <Offers />;
      break;
    case '/contact':
      page = <Contact />;
      break;
    case '/book':
      page = <Booking />;
      break;
    case '/booking-success':
      page = <BookingSuccess />;
      break;
    default:
      page = <Home />;
      break;
  }

  return <PublicLayout>{page}</PublicLayout>;
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <SalonProvider>
          <RouterProvider>
            <AppRoutes />
          </RouterProvider>
        </SalonProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
