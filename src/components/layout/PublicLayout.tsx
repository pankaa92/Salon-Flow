import React, { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useRouter } from '../../context/RouterContext';
import { useSalon } from '../../context/SalonContext';
import { SalonLogo } from '../common/SalonLogo';

const NAV_LINKS = [
  { label: 'Home', path: '/' },
  { label: 'Services', path: '/services' },
  { label: 'Artists', path: '/team' },
  { label: 'Gallery', path: '/gallery' },
  { label: 'Offers', path: '/offers' },
  { label: 'Contact', path: '/contact' },
];

export const PublicLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { pathname, navigate } = useRouter();
  const { settings } = useSalon();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const isHome = pathname === '/';

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNav = (path: string) => {
    setMobileMenuOpen(false);
    navigate(path);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#101010] text-[#C7C1B8]">
      {/* Architectural Floating Header — Dark Luxury & Champagne Gold */}
      <div className="fixed top-3 sm:top-4 inset-x-0 z-40 px-3 sm:px-6 pointer-events-none">
        <header
          className={`pointer-events-auto max-w-7xl mx-auto border transition-colors duration-200 ${
            scrolled || mobileMenuOpen
              ? 'bg-[#101010] border-[#C6A56B]/45'
              : 'bg-[#101010]/95 border-[#2C2823]'
          }`}
        >
          <div className="px-4 sm:px-7 h-14 sm:h-[68px] flex items-center justify-between gap-8">
            {/* Zone 1: Brand Crest + Wordmark */}
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                handleNav('/');
              }}
              className="whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity"
            >
              <SalonLogo
                salonName={settings.salonName}
                logoUrl={settings.logoUrl}
                variant="header"
              />
            </a>

            {/* Zone 2: Manrope Single-Line Navigation */}
            <nav
              aria-label="Primary Navigation"
              className="hidden lg:flex items-center gap-7 font-sans text-xs font-medium uppercase tracking-[0.16em] text-[#C7C1B8]"
            >
              {NAV_LINKS.map((item) => {
                const active = pathname === item.path;
                return (
                  <a
                    key={item.path}
                    href={item.path}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNav(item.path);
                    }}
                    className={`whitespace-nowrap shrink-0 py-1.5 transition-colors border-b ${
                      active
                        ? 'text-[#D8BD8B] border-[#C6A56B]'
                        : 'border-transparent hover:text-white hover:border-[#C6A56B]/60'
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
            </nav>

            {/* Zone 3: Champagne Gold Primary CTA + Mobile Menu Trigger */}
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => handleNav('/book')}
                className="hidden sm:inline-flex items-center justify-center px-5 sm:px-6 py-2.5 bg-[#C6A56B] text-[#101010] hover:bg-[#D8BD8B] text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Book Appointment
              </button>
              <button
                type="button"
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="lg:hidden p-2 border border-[#2C2823] bg-[#191919] text-white hover:border-[#C6A56B] transition-colors"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Drawer */}
          {mobileMenuOpen && (
            <div className="lg:hidden border-t border-[#2A2621] bg-[#101010] text-[#C7C1B8] px-5 py-4 space-y-1">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav(item.path);
                  }}
                  className={`block px-2 py-2.5 text-xs uppercase tracking-[0.16em] font-medium border-b border-[#1E1C19] ${
                    pathname === item.path ? 'text-[#D8BD8B]' : 'text-[#C7C1B8]'
                  }`}
                >
                  {item.label}
                </a>
              ))}
              <div className="pt-3">
                <button
                  type="button"
                  onClick={() => handleNav('/book')}
                  className="w-full py-3 px-4 bg-[#C6A56B] text-[#101010] hover:bg-[#D8BD8B] text-xs uppercase tracking-[0.18em] font-semibold transition-colors"
                >
                  Book Appointment
                </button>
              </div>
            </div>
          )}
        </header>
      </div>

      <main className={`flex-1 pb-14 sm:pb-0 ${isHome ? '' : 'pt-20 sm:pt-24'}`}>{children}</main>

      {/* Architectural Dark Footer */}
      <footer className="bg-[#191919] text-[#C7C1B8] border-t border-[#2A2621]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-5">
            <SalonLogo
              salonName={settings.salonName}
              logoUrl={settings.logoUrl}
              variant="footer"
            />
            <p className="mt-3 text-xs sm:text-sm text-[#A89B8A] leading-relaxed max-w-sm">
              {settings.footerNote || settings.tagline}
            </p>
          </div>

          <div className="md:col-span-4 text-xs sm:text-sm text-[#C7C1B8] space-y-1.5">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#C6A56B] font-semibold mb-2">
              Studio
            </p>
            <p className="text-[#C7C1B8]">
              {settings.address}, {settings.city}
            </p>
            <p>
              <a href={`tel:${settings.phone}`} className="hover:text-[#D8BD8B] transition-colors">
                {settings.phone}
              </a>
              <span aria-hidden="true" className="text-[#A89B8A]"> · </span>
              <a href={`mailto:${settings.email}`} className="hover:text-[#D8BD8B] transition-colors">
                {settings.email}
              </a>
            </p>
          </div>

          <div className="md:col-span-3 flex flex-col gap-2 text-xs sm:text-sm text-[#C7C1B8]">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#C6A56B] font-semibold mb-1">
              Quick Links
            </p>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              <a
                href="/services"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('/services');
                }}
                className="hover:text-[#D8BD8B] transition-colors"
              >
                Services
              </a>
              <a
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('/contact');
                }}
                className="hover:text-[#D8BD8B] transition-colors"
              >
                Hours &amp; Contact
              </a>
              <a
                href="/admin"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('/admin');
                }}
                className="text-[#C6A56B] hover:text-[#D8BD8B] transition-colors"
              >
                Admin Portal
              </a>
            </div>
          </div>
        </div>

        <div className="border-t border-[#26231F] bg-[#101010]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#A89B8A]">
            <span>
              © {new Date().getFullYear()} {settings.salonName}. All rights reserved.
            </span>
            <span>
              {settings.city} · {settings.timezone}
            </span>
          </div>
        </div>
      </footer>

      {/* Mobile Sticky Bottom CTA */}
      {pathname !== '/book' && (
        <div className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-[#101010] border-t border-[#2A2621] px-4 py-2.5">
          <button
            type="button"
            onClick={() => handleNav('/book')}
            className="w-full py-2.5 bg-[#C6A56B] text-[#101010] hover:bg-[#D8BD8B] text-xs uppercase tracking-[0.18em] font-semibold"
          >
            Book Appointment
          </button>
        </div>
      )}
    </div>
  );
};
