import React from 'react';
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useSalon } from '../../context/SalonContext';
import { DayKey } from '../../types/salon';
import { formatTime24To12 } from '../../utils/formatting';

const DAYS_ORDERED: { key: DayKey; label: string }[] = [
  { key: 'tue', label: 'Tuesday' },
  { key: 'wed', label: 'Wednesday' },
  { key: 'thu', label: 'Thursday' },
  { key: 'fri', label: 'Friday' },
  { key: 'sat', label: 'Saturday' },
  { key: 'sun', label: 'Sunday' },
  { key: 'mon', label: 'Monday' },
];

export const Contact: React.FC = () => {
  const { settings } = useSalon();
  const whatsappClean = settings.whatsapp.replace(/\D/g, '');

  return (
    <div className="bg-[#101010] text-[#C7C1B8]">
      <section className="bg-[#101010] py-12 lg:py-16 border-b border-[#2A2621]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-3 mb-2.5">
              <span aria-hidden="true" className="w-6 h-[1px] bg-[#C6A56B]" />
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#A89B8A] font-medium">
                Concierge &amp; Hours
              </p>
            </div>
            <h1 className="font-serif text-[clamp(2.35rem,4.2vw,3.75rem)] font-normal leading-tight text-white">
              Contact &amp; Atelier
            </h1>
          </div>
          <p className="text-sm text-[#C7C1B8] max-w-md leading-relaxed">
            Connect with our concierge for bridal consultations, group suites, or schedule enquiries.
          </p>
        </div>
      </section>

      <section className="bg-[#191919] py-10 lg:py-14">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-6">
            <div className="bg-[#202020] border border-[#2C2823] p-6 sm:p-8 space-y-5">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#C6A56B] font-semibold mb-1.5">
                  Studio Address
                </p>
                <h2 className="font-serif text-3xl text-white">{settings.salonName}</h2>
                <p className="mt-2.5 text-sm text-[#C7C1B8] flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#C6A56B] shrink-0 mt-0.5" />
                  <span>
                    {settings.address}, {settings.city}, {settings.state} {settings.postalCode}
                  </span>
                </p>
              </div>

              <div className="space-y-2.5 text-sm border-t border-[#2A2622] pt-5">
                <p className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-[#C6A56B]" />
                  <a href={`tel:${settings.phone}`} className="text-white hover:text-[#D8BD8B] transition-colors">
                    {settings.phone}
                  </a>
                </p>
                <p className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-[#C6A56B]" />
                  <a href={`mailto:${settings.email}`} className="text-white hover:text-[#D8BD8B] transition-colors">
                    {settings.email}
                  </a>
                </p>
              </div>

              <div className="pt-2 flex flex-wrap gap-3">
                <a
                  href={`tel:${settings.phone}`}
                  className="px-5 py-2.5 bg-[#C6A56B] text-[#101010] text-[11px] uppercase tracking-[0.16em] font-semibold inline-flex items-center gap-2 hover:bg-[#D8BD8B] transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  Call Concierge
                </a>
                {whatsappClean && (
                  <a
                    href={`https://wa.me/${whatsappClean}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-5 py-2.5 border border-[#C6A56B]/45 bg-[#101010] text-[#F5F0E8] text-[11px] uppercase tracking-[0.16em] font-semibold inline-flex items-center gap-2 hover:border-[#D8BD8B] transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#C6A56B]" />
                    WhatsApp
                  </a>
                )}
              </div>
            </div>

            {(settings.instagramUrl || settings.facebookUrl) && (
              <div className="bg-[#202020] border border-[#2C2823] p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-serif text-2xl text-white">Social Channels</h3>
                  <p className="text-xs text-[#A89B8A] mt-1">
                    Editorial colour, skin rituals, and bridal lookbooks.
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.16em] font-semibold">
                  {settings.instagramUrl && (
                    <a
                      href={settings.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 bg-[#101010] border border-[#2C2823] text-[#C7C1B8] hover:border-[#C6A56B] hover:text-white transition-colors"
                    >
                      Instagram
                    </a>
                  )}
                  {settings.facebookUrl && (
                    <a
                      href={settings.facebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 bg-[#101010] border border-[#2C2823] text-[#C7C1B8] hover:border-[#C6A56B] hover:text-white transition-colors"
                    >
                      Facebook
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-6 bg-[#202020] border border-[#2C2823] p-6 sm:p-8">
            <h2 className="font-serif text-3xl text-white mb-5">Opening Hours</h2>
            <div className="divide-y divide-[#2A2622] text-sm">
              {DAYS_ORDERED.map(({ key, label }) => {
                const entry = settings.openingHours[key];
                return (
                  <div key={key} className="py-3 flex items-center justify-between">
                    <span className="font-medium text-white">{label}</span>
                    <span className="text-[#C7C1B8] tabular-nums">
                      {entry?.isOpen
                        ? `${formatTime24To12(entry.openTime)} – ${formatTime24To12(entry.closeTime)}`
                        : 'Closed'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
