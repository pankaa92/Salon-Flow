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
    <div className="bg-[#06060B] text-[#F5F6FA]">
      <section className="bg-[#030307] text-white py-10 lg:py-14 border-b border-[#23263E]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#00E5FF] font-semibold mb-2">
            Concierge &amp; Hours
          </p>
          <h1 className="font-serif text-[clamp(2.25rem,4vw,3.5rem)] font-normal leading-tight text-white">
            Contact &amp; Atelier
          </h1>
          <p className="mt-2.5 text-sm text-[#A1A6C2] max-w-xl leading-relaxed">
            Connect with our concierge for bridal consultations, group suites, or schedule enquiries.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-[#0D0E17] border border-[#23263E] p-6 sm:p-8 space-y-5">
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#00E5FF] font-semibold mb-1.5">
                Studio Address
              </p>
              <h2 className="font-serif text-3xl text-white">{settings.salonName}</h2>
              <p className="mt-2.5 text-sm text-[#A1A6C2] flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#00E5FF] shrink-0 mt-0.5" />
                <span>
                  {settings.address}, {settings.city}, {settings.state} {settings.postalCode}
                </span>
              </p>
            </div>

            <div className="space-y-2.5 text-sm border-t border-[#23263E] pt-5">
              <p className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-[#A78BFA]" />
                <a href={`tel:${settings.phone}`} className="text-[#F5F6FA] hover:text-[#00E5FF] transition-colors">
                  {settings.phone}
                </a>
              </p>
              <p className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-[#A78BFA]" />
                <a href={`mailto:${settings.email}`} className="text-[#F5F6FA] hover:text-[#00E5FF] transition-colors">
                  {settings.email}
                </a>
              </p>
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <a
                href={`tel:${settings.phone}`}
                className="px-5 py-2.5 bg-[#00E5FF] text-[#06060B] text-[11px] uppercase tracking-[0.16em] font-bold inline-flex items-center gap-2 hover:bg-[#5CF0FF] transition-colors"
              >
                <Phone className="w-3.5 h-3.5" />
                Call Concierge
              </a>
              {whatsappClean && (
                <a
                  href={`https://wa.me/${whatsappClean}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-2.5 border border-[#23263E] bg-[#06060B] text-[#F5F6FA] text-[11px] uppercase tracking-[0.16em] font-medium inline-flex items-center gap-2 hover:border-[#00E5FF] transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#00E5FF]" />
                  WhatsApp
                </a>
              )}
            </div>
          </div>

          {(settings.instagramUrl || settings.facebookUrl) && (
            <div className="bg-[#0D0E17] border border-[#23263E] p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-serif text-2xl text-white">Social Channels</h3>
                <p className="text-xs text-[#A1A6C2] mt-1">
                  Editorial colour, skin rituals, and bridal lookbooks.
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.16em] font-medium">
                {settings.instagramUrl && (
                  <a
                    href={settings.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-[#06060B] border border-[#23263E] text-[#D7DCEF] hover:border-[#00E5FF] hover:text-white transition-colors"
                  >
                    Instagram
                  </a>
                )}
                {settings.facebookUrl && (
                  <a
                    href={settings.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-[#06060B] border border-[#23263E] text-[#D7DCEF] hover:border-[#00E5FF] hover:text-white transition-colors"
                  >
                    Facebook
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 bg-[#0D0E17] border border-[#23263E] p-6 sm:p-8">
          <h2 className="font-serif text-3xl text-white mb-5">Opening Hours</h2>
          <div className="divide-y divide-[#23263E] text-sm">
            {DAYS_ORDERED.map(({ key, label }) => {
              const entry = settings.openingHours[key];
              return (
                <div key={key} className="py-3 flex items-center justify-between">
                  <span className="font-medium text-[#F5F6FA]">{label}</span>
                  <span className="text-[#A1A6C2] tabular-nums">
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
    </div>
  );
};
