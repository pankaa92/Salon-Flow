import React, { useMemo } from 'react';
import { CalendarPlus, CheckCircle2, Phone } from 'lucide-react';
import { useRouter } from '../../context/RouterContext';
import { useSalon } from '../../context/SalonContext';
import { Appointment } from '../../types/salon';
import {
  downloadCalendarIcs,
  formatCurrency,
  formatMinutesToTime,
  formatReadableDate,
} from '../../utils/formatting';

export const BookingSuccess: React.FC = () => {
  const { navState, navigate } = useRouter();
  const { settings } = useSalon();

  const appointment = useMemo<Appointment | null>(() => {
    if (navState.bookingResult) return navState.bookingResult as Appointment;
    try {
      const saved = sessionStorage.getItem('salonflow_last_booking');
      return saved ? (JSON.parse(saved) as Appointment) : null;
    } catch {
      return null;
    }
  }, [navState.bookingResult]);

  if (!appointment) {
    return (
      <div className="bg-[#06060B] text-[#F5F6FA] py-20">
        <div className="max-w-xl mx-auto px-5 text-center">
          <h1 className="font-serif text-4xl text-white">No recent booking found</h1>
          <p className="text-sm text-[#A1A6C2] mt-3 mb-7">
            Start a reservation to select your treatments, artist, and arrival time.
          </p>
          <button
            type="button"
            onClick={() => navigate('/book')}
            className="px-7 py-3.5 bg-[#00E5FF] text-[#06060B] text-xs uppercase tracking-[0.18em] font-bold hover:bg-[#5CF0FF] transition-colors cursor-pointer"
          >
            Book Appointment
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#06060B] text-[#F5F6FA] py-14 lg:py-20">
      <div className="max-w-3xl mx-auto px-5 sm:px-8">
        <div className="bg-[#0D0E17] border border-[#00E5FF]/35 p-8 sm:p-12">
          <div className="flex items-center gap-3 text-[#00E5FF] mb-5">
            <CheckCircle2 className="w-6 h-6" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.22em]">
              Reservation Confirmed
            </span>
          </div>

          <h1 className="font-serif text-4xl sm:text-5xl font-normal text-white">
            Thank you, {appointment.customerName}.
          </h1>
          <p className="mt-3 text-sm text-[#A1A6C2] leading-relaxed">
            Your private studio time has been reserved. Share your booking reference upon arrival at {settings.salonName}.
          </p>

          <div className="mt-8 p-6 bg-[#131524] border border-[#23263E] grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#777D9E]">Reference</p>
              <p className="font-mono text-lg font-semibold text-[#00E5FF] tabular-nums mt-1">
                {appointment.bookingReference}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#777D9E]">Date &amp; Time</p>
              <p className="text-sm font-semibold text-white mt-1">
                {formatReadableDate(appointment.dateStr)} · {formatMinutesToTime(appointment.startMinutes)}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#777D9E]">Settlement</p>
              <p className="text-sm font-semibold text-white mt-1 capitalize">
                {appointment.paymentStatus.replace('_', ' ')} · Pay at Salon
              </p>
            </div>
          </div>

          <div className="mt-8 space-y-4 border-b border-[#23263E] pb-7 text-sm">
            <div className="flex justify-between">
              <span className="text-[#A1A6C2]">Artist</span>
              <span className="font-medium text-white">{appointment.staffName}</span>
            </div>
            <div>
              <p className="text-[#A1A6C2] mb-2">Treatments</p>
              <div className="space-y-2">
                {appointment.items.map((item) => (
                  <div key={item.serviceId} className="flex justify-between">
                    <span className="text-[#F5F6FA]">
                      {item.serviceNameSnapshot}{' '}
                      <span className="text-xs text-[#777D9E] tabular-nums">
                        ({item.durationSnapshot} min)
                      </span>
                    </span>
                    <span className="font-medium text-[#D7DCEF] tabular-nums">
                      {formatCurrency(item.priceSnapshot, settings.currency)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="pt-4 border-t border-[#23263E] flex justify-between text-base font-semibold">
              <span className="text-white">Total</span>
              <span className="font-serif text-2xl font-normal text-[#00E5FF] tabular-nums">
                {formatCurrency(appointment.totalAmount, settings.currency)}
              </span>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() =>
                downloadCalendarIcs({
                  bookingReference: appointment.bookingReference,
                  salonName: settings.salonName,
                  address: `${settings.address}, ${settings.city}`,
                  serviceSummary: appointment.items.map((i) => i.serviceNameSnapshot).join(', '),
                  staffName: appointment.staffName,
                  dateStr: appointment.dateStr,
                  startMinutes: appointment.startMinutes,
                  endMinutes: appointment.endMinutes,
                })
              }
              className="px-5 py-3 bg-[#00E5FF] text-[#06060B] text-[11px] uppercase tracking-[0.16em] font-bold inline-flex items-center gap-2 hover:bg-[#5CF0FF] transition-colors cursor-pointer"
            >
              <CalendarPlus className="w-4 h-4" />
              Add to Calendar (.ics)
            </button>

            <a
              href={`tel:${settings.phone}`}
              className="px-5 py-3 border border-[#23263E] bg-[#06060B] text-[#F5F6FA] text-[11px] uppercase tracking-[0.16em] font-medium inline-flex items-center gap-2 hover:border-[#00E5FF] transition-colors"
            >
              <Phone className="w-4 h-4 text-[#00E5FF]" />
              Concierge
            </a>

            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-5 py-3 bg-[#131524] border border-[#23263E] text-[#D7DCEF] text-[11px] uppercase tracking-[0.16em] font-medium hover:border-[#00E5FF] transition-colors cursor-pointer"
            >
              Return Home
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
