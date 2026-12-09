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
      setScrolled(window.scrollY > 32);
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
    <div className="min-h-screen flex flex-col bg-[#06060B] text-[#F5F6FA]">
      {/* Bold Floating Luxury Header — NEON PULSE Premium */}
      <div className="fixed top-2.5 sm:top-4 inset-x-0 z-40 px-3 sm:px-6 pointer-events-none">
        <header
          className={`pointer-events-auto max-w-7xl mx-auto rounded-xs border transition-all duration-200 ${
            scrolled || mobileMenuOpen
              ? 'bg-[#06060B]/95 backdrop-blur-xl border-[#00E5FF]/45 shadow-[0_18px_48px_rgba(0,0,0,0.85),0_0_24px_rgba(0,229,255,0.10)]'
              : 'bg-[#080912]/90 backdrop-blur-xl border-[#00E5FF]/30 shadow-[0_14px_40px_rgba(0,0,0,0.72),0_0_18px_rgba(0,229,255,0.06)]'
          }`}
        >
          <div className="px-4 sm:px-7 h-14 sm:h-[68px] flex items-center justify-between gap-8">
            {/* Zone 1: Brand Emblem + Wordmark */}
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

            {/* Zone 2: Bold Single-Line Navigation */}
            <nav
              aria-label="Primary Navigation"
              className="hidden lg:flex items-center gap-7 text-xs font-bold uppercase tracking-[0.15em] text-[#D7DCEF]"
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
                    className={`whitespace-nowrap shrink-0 py-1.5 transition-colors border-b-2 ${
                      active
                        ? 'text-[#00E5FF] border-[#00E5FF]'
                        : 'border-transparent hover:text-white hover:border-[#A78BFA]/85'
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
            </nav>

            {/* Zone 3: Bold Primary CTA + Mobile Menu Trigger */}
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => handleNav('/book')}
                className="hidden sm:inline-flex items-center justify-center px-5 sm:px-6 py-2.5 bg-[#00E5FF] text-[#06060B] hover:bg-[#5CF0FF] shadow-[0_0_22px_rgba(0,229,255,0.22)] text-[11px] font-bold uppercase tracking-[0.16em] transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                Book Appointment
              </button>
              <button
                type="button"
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="lg:hidden p-2 border border-[#00E5FF]/40 bg-[#0D0E17] text-white hover:border-[#00E5FF] transition-colors"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Drawer */}
          {mobileMenuOpen && (
            <div className="lg:hidden border-t border-[#23263E] bg-[#06060B] text-[#F5F6FA] px-5 py-4 space-y-1">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav(item.path);
                  }}
                  className={`block px-2 py-2.5 text-xs uppercase tracking-[0.16em] font-bold border-b border-[#191B2E] ${
                    pathname === item.path ? 'text-[#00E5FF]' : 'text-[#D7DCEF]'
                  }`}
                >
                  {item.label}
                </a>
              ))}
              <div className="pt-3">
                <button
                  type="button"
                  onClick={() => handleNav('/book')}
                  className="w-full py-3 px-4 bg-[#00E5FF] text-[#06060B] text-xs uppercase tracking-[0.18em] font-bold"
                >
                  Book Appointment
                </button>
              </div>
            </div>
          )}
        </header>
      </div>

      <main className={`flex-1 pb-14 sm:pb-0 ${isHome ? '' : 'pt-20 sm:pt-24'}`}>{children}</main>

      {/* Compact NEON PULSE Footer */}
      <footer className="bg-[#030307] text-[#F5F6FA] border-t border-[#23263E]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-5">
            <SalonLogo
              salonName={settings.salonName}
              logoUrl={settings.logoUrl}
              variant="footer"
            />
            <p className="mt-3 text-xs sm:text-sm text-[#A1A6C2] leading-relaxed max-w-sm">
              {settings.footerNote || settings.tagline}
            </p>
          </div>

          <div className="md:col-span-4 text-xs sm:text-sm text-[#D7DCEF]/85 space-y-1.5">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#00E5FF] mb-2">
              Studio
            </p>
            <p className="text-[#A1A6C2]">
              {settings.address}, {settings.city}
            </p>
            <p>
              <a href={`tel:${settings.phone}`} className="hover:text-[#00E5FF] transition-colors">
                {settings.phone}
              </a>
              <span aria-hidden="true" className="text-[#777D9E]"> · </span>
              <a href={`mailto:${settings.email}`} className="hover:text-[#00E5FF] transition-colors">
                {settings.email}
              </a>
            </p>
          </div>

          <div className="md:col-span-3 flex flex-col gap-2 text-xs sm:text-sm text-[#D7DCEF]/85">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#00E5FF] mb-1">
              Quick Links
            </p>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              <a
                href="/services"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('/services');
                }}
                className="hover:text-[#00E5FF] transition-colors"
              >
                Services
              </a>
              <a
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('/contact');
                }}
                className="hover:text-[#00E5FF] transition-colors"
              >
                Hours &amp; Contact
              </a>
              <a
                href="/admin"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('/admin');
                }}
                className="text-[#A78BFA] hover:text-[#00E5FF] transition-colors"
              >
                Admin Portal
              </a>
            </div>
          </div>
        </div>

        <div className="border-t border-[#1A1C2E]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#777D9E]">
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
        <div className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-[#06060B]/95 backdrop-blur-md border-t border-[#23263E] px-4 py-2.5">
          <button
            type="button"
            onClick={() => handleNav('/book')}
            className="w-full py-2.5 bg-[#00E5FF] text-[#06060B] text-xs uppercase tracking-[0.18em] font-bold"
          >
            Book Appointment
          </button>
        </div>
      )}
    </div>
  );
};
