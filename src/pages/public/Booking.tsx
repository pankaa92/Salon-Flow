import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Sparkles,
  User,
} from 'lucide-react';
import { SafeImage } from '../../components/common/SafeImage';
import { useRouter } from '../../context/RouterContext';
import { useSalon } from '../../context/SalonContext';
import {
  generateAvailableSlots,
  getEligibleStaffForServices,
  isStaffOnBlock,
} from '../../services/availabilityService';
import { createPublicBooking, fetchSlotLocksForDate } from '../../services/salonService';
import { SlotLock } from '../../types/salon';
import {
  addDaysToDateStr,
  formatCurrency,
  formatMinutesToTime,
  formatReadableDate,
  getDayKeyFromDateStr,
  getTodayDateStr,
  normalizePhone,
} from '../../utils/formatting';

const STEPS = [
  '01. Services',
  '02. Artist',
  '03. Date',
  '04. Time',
  '05. Details',
];

export const Booking: React.FC = () => {
  const { navState, navigate } = useRouter();
  const {
    settings,
    categories,
    services,
    staff,
    staffBlocks,
    isInitializedInFirestore,
  } = useSalon();

  const [step, setStep] = useState(0);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>(
    () => navState.preselectedServiceIds || []
  );
  const [selectedStaffId, setSelectedStaffId] = useState<string>(
    () => navState.preselectedStaffId || 'any'
  );
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedStartMinutes, setSelectedStartMinutes] = useState<number | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [specialRequests, setSpecialRequests] = useState(() =>
    navState.preselectedOfferTitle ? `Interested in offer: ${navState.preselectedOfferTitle}` : ''
  );

  const [slotLocks, setSlotLocks] = useState<SlotLock[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [calendarMonthOffset, setCalendarMonthOffset] = useState(0);

  const activeServices = useMemo(() => services.filter((s) => s.isActive), [services]);
  const selectedServices = useMemo(
    () => activeServices.filter((s) => selectedServiceIds.includes(s.id)),
    [activeServices, selectedServiceIds]
  );

  const totalDuration = useMemo(
    () => selectedServices.reduce((sum, s) => sum + s.durationMinutes, 0),
    [selectedServices]
  );
  const totalAmount = useMemo(
    () => selectedServices.reduce((sum, s) => sum + (s.discountedPrice ?? s.price), 0),
    [selectedServices]
  );

  const eligibleStaff = useMemo(
    () => getEligibleStaffForServices(staff, selectedServices),
    [staff, selectedServices]
  );

  useEffect(() => {
    if (
      selectedStaffId !== 'any' &&
      selectedServices.length > 0 &&
      !eligibleStaff.some((s) => s.id === selectedStaffId)
    ) {
      setSelectedStaffId('any');
    }
  }, [eligibleStaff, selectedServices.length, selectedStaffId]);

  const todayStr = useMemo(() => getTodayDateStr(settings.timezone), [settings.timezone]);
  const maxDateStr = useMemo(
    () => addDaysToDateStr(todayStr, Math.max(1, settings.maxAdvanceDays || 45)),
    [todayStr, settings.maxAdvanceDays]
  );

  const isDateBookable = (dateStr: string): boolean => {
    if (dateStr < todayStr || dateStr > maxDateStr) return false;
    const dayKey = getDayKeyFromDateStr(dateStr);
    const salonDay = settings.openingHours[dayKey];
    if (!salonDay || !salonDay.isOpen) return false;

    const candidates =
      selectedStaffId === 'any'
        ? eligibleStaff
        : eligibleStaff.filter((s) => s.id === selectedStaffId);

    return candidates.some((member) => {
      const sched = member.schedule?.[dayKey];
      if (!sched || !sched.isWorking) return false;
      return !isStaffOnBlock(member.id, dateStr, staffBlocks);
    });
  };

  useEffect(() => {
    if (!selectedDate) {
      setSlotLocks([]);
      return;
    }
    let cancelled = false;
    setLoadingSlots(true);
    setErrorMessage(null);
    fetchSlotLocksForDate(selectedDate)
      .then((locks) => {
        if (!cancelled) setSlotLocks(locks);
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMessage(
            err instanceof Error ? err.message : 'Unable to check slot availability.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingSlots(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedDate]);

  const availableSlots = useMemo(() => {
    if (!selectedDate || selectedServices.length === 0) return [];
    return generateAvailableSlots({
      dateStr: selectedDate,
      selectedServices,
      selectedStaffId,
      allStaff: staff,
      settings,
      staffBlocks,
      slotLocks,
    });
  }, [selectedDate, selectedServices, selectedStaffId, staff, settings, staffBlocks, slotLocks]);

  const calendarDays = useMemo(() => {
    const [y, m] = todayStr.split('-').map(Number);
    const firstOfMonth = new Date(Date.UTC(y, m - 1 + calendarMonthOffset, 1));
    const year = firstOfMonth.getUTCFullYear();
    const month = firstOfMonth.getUTCMonth();
    const startWeekday = firstOfMonth.getUTCDay();
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

    const monthLabel = new Intl.DateTimeFormat('en-IN', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(firstOfMonth);

    const cells: ({ dateStr: string; dayNum: number; bookable: boolean } | null)[] = [];
    for (let i = 0; i < startWeekday; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({
        dateStr,
        dayNum: d,
        bookable: isDateBookable(dateStr),
      });
    }
    return { monthLabel, cells };
  }, [todayStr, calendarMonthOffset, selectedStaffId, eligibleStaff, staffBlocks, settings]);

  const toggleService = (id: string) => {
    setSelectedStartMinutes(null);
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMessage(null);

    if (selectedServices.length === 0) {
      setErrorMessage('Please select at least one service.');
      return;
    }
    if (!selectedDate || selectedStartMinutes === null) {
      setErrorMessage('Please choose an available date and time.');
      return;
    }
    if (customerName.trim().length < 2) {
      setErrorMessage('Please enter your full name (at least 2 characters).');
      return;
    }
    const cleanDigits = normalizePhone(customerPhone);
    if (cleanDigits.length < 7) {
      setErrorMessage('Please enter a valid mobile number.');
      return;
    }
    if (customerEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
      setErrorMessage('Please enter a valid email address or leave it blank.');
      return;
    }

    const chosenSlot = availableSlots.find((s) => s.startMinutes === selectedStartMinutes);
    if (!chosenSlot || chosenSlot.eligibleStaffIds.length === 0) {
      setErrorMessage('That time slot is no longer available. Please choose another.');
      return;
    }

    const candidateStaff = staff.filter((s) => chosenSlot.eligibleStaffIds.includes(s.id));

    setSubmitting(true);
    try {
      const created = await createPublicBooking({
        customerName,
        customerPhone,
        customerEmail,
        specialRequests,
        selectedServices,
        candidateStaff,
        dateStr: selectedDate,
        startMinutes: selectedStartMinutes,
        bufferMinutes: settings.bufferMinutes,
      });

      sessionStorage.setItem('salonflow_last_booking', JSON.stringify(created));
      navigate('/booking-success', { bookingResult: created });
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Could not complete your booking. Please try again.'
      );
      try {
        const fresh = await fetchSlotLocksForDate(selectedDate);
        setSlotLocks(fresh);
      } catch {
        // ignore refresh failure
      }
    } finally {
      setSubmitting(false);
    }
  };

  const filteredServices = useMemo(
    () =>
      activeServices.filter(
        (s) => categoryFilter === 'all' || s.categoryId === categoryFilter
      ),
    [activeServices, categoryFilter]
  );

  return (
    <div className="bg-[#06060B] text-[#F5F6FA]">
      {/* NEON PULSE Architectural Header */}
      <section className="bg-[#030307] text-white py-10 lg:py-12 border-b border-[#23263E]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#00E5FF] font-semibold mb-2">
            Private Reservation
          </p>
          <h1 className="font-serif text-[clamp(2.15rem,4vw,3.25rem)] font-normal text-white">
            Book Your Experience
          </h1>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 lg:py-10">
        {!isInitializedInFirestore && (
          <div className="mb-8 p-4 bg-[#131524] border border-[#00E5FF]/35 text-[#F5F6FA] text-sm flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-[#00E5FF] shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-white">Salon catalogue is currently in preview mode.</p>
              <p className="text-xs text-[#A1A6C2] mt-1">
                Sign in as the salon owner in the Admin Portal and initialize the live database before accepting customer reservations.
              </p>
            </div>
          </div>
        )}

        {/* Editorial Progress Rail */}
        <div className="grid grid-cols-2 sm:grid-cols-5 border border-[#23263E] bg-[#0D0E17] mb-10">
          {STEPS.map((label, idx) => {
            const canJump =
              idx === 0 ||
              (idx === 1 && selectedServices.length > 0) ||
              (idx === 2 && selectedServices.length > 0 && eligibleStaff.length > 0) ||
              (idx === 3 && Boolean(selectedDate)) ||
              (idx === 4 && selectedStartMinutes !== null);
            const active = step === idx;
            return (
              <button
                key={label}
                type="button"
                disabled={!canJump}
                onClick={() => canJump && setStep(idx)}
                className={`py-3.5 px-4 text-left text-[11px] uppercase tracking-[0.16em] font-medium border-b sm:border-b-0 sm:border-r last:border-r-0 border-[#23263E] transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#00E5FF] text-[#06060B] font-bold'
                    : canJump
                      ? 'bg-[#0D0E17] text-[#F5F6FA] hover:bg-[#131524] cursor-pointer'
                      : 'bg-[#06060B]/60 text-[#4D5270] cursor-not-allowed'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mb-6 p-4 bg-[#22101B] border border-[#F43F5E]/60 text-[#FFE4EA] text-sm flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#FB7185]" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Step Panel */}
          <div className="lg:col-span-8 bg-[#0D0E17] border border-[#23263E] p-5 sm:p-8">
            {/* STEP 1: Select Service(s) */}
            {step === 0 && (
              <div>
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                  <div>
                    <h2 className="font-serif text-3xl text-white">Select Treatments</h2>
                    <p className="text-sm text-[#A1A6C2] mt-1">
                      Combine one or more services for a bespoke studio visit.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCategoryFilter('all')}
                      className={`px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] font-medium whitespace-nowrap cursor-pointer ${
                        categoryFilter === 'all'
                          ? 'bg-[#00E5FF] text-[#06060B] font-bold'
                          : 'bg-[#06060B] border border-[#23263E] text-[#A1A6C2] hover:border-[#00E5FF] hover:text-white'
                      }`}
                    >
                      All
                    </button>
                    {categories
                      .filter((c) => c.isActive)
                      .map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setCategoryFilter(c.id)}
                          className={`px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] font-medium whitespace-nowrap cursor-pointer ${
                            categoryFilter === c.id
                              ? 'bg-[#00E5FF] text-[#06060B] font-bold'
                              : 'bg-[#06060B] border border-[#23263E] text-[#A1A6C2] hover:border-[#00E5FF] hover:text-white'
                          }`}
                        >
                          {c.name}
                        </button>
                      ))}
                  </div>
                </div>

                <div className="divide-y divide-[#23263E] border-y border-[#23263E]">
                  {filteredServices.map((srv) => {
                    const isSelected = selectedServiceIds.includes(srv.id);
                    const effectivePrice = srv.discountedPrice ?? srv.price;
                    return (
                      <div
                        key={srv.id}
                        className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-[#A78BFA] font-medium">
                            <span>{srv.categoryName}</span>
                            <span aria-hidden="true" className="text-[#777D9E]">·</span>
                            <span className="tabular-nums text-[#777D9E]">
                              {srv.durationMinutes} min
                            </span>
                          </div>
                          <h3 className="font-serif text-2xl text-white mt-1">{srv.name}</h3>
                          <p className="text-xs sm:text-sm text-[#A1A6C2] mt-1 max-w-xl leading-relaxed">
                            {srv.description}
                          </p>
                        </div>
                        <div className="flex items-center justify-between sm:justify-end gap-5 shrink-0">
                          <span className="font-serif text-xl text-white tabular-nums">
                            {formatCurrency(effectivePrice, settings.currency)}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleService(srv.id)}
                            className={`px-5 py-2.5 text-[11px] uppercase tracking-[0.16em] font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                              isSelected
                                ? 'bg-[#12152E] border border-[#00E5FF] text-[#00E5FF]'
                                : 'border border-[#23263E] bg-[#06060B] text-[#F5F6FA] hover:border-[#00E5FF] hover:text-white'
                            }`}
                          >
                            {isSelected ? (
                              <>
                                <Check className="w-3.5 h-3.5" /> Selected
                              </>
                            ) : (
                              'Select'
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-8 flex justify-end">
                  <button
                    type="button"
                    disabled={selectedServices.length === 0}
                    onClick={() => setStep(1)}
                    className="px-7 py-3.5 bg-[#00E5FF] text-[#06060B] text-xs uppercase tracking-[0.18em] font-bold hover:bg-[#5CF0FF] transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    Continue to Artist
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: Select Stylist */}
            {step === 1 && (
              <div>
                <h2 className="font-serif text-3xl text-white">Choose Your Artist</h2>
                <p className="text-sm text-[#A1A6C2] mt-1 mb-7">
                  Showing specialists qualified for your selected combination.
                </p>

                {eligibleStaff.length === 0 ? (
                  <div className="p-6 bg-[#131524] border border-[#23263E] text-sm text-[#A1A6C2]">
                    No single artist performs this exact service combination together. Please book Hair and Nail/Skin treatments separately, or call our concierge.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedStaffId('any');
                        setSelectedDate('');
                        setSelectedStartMinutes(null);
                      }}
                      className={`p-5 border text-left transition-colors cursor-pointer ${
                        selectedStaffId === 'any'
                          ? 'border-[#00E5FF] bg-[#12152E]'
                          : 'border-[#23263E] bg-[#06060B] hover:border-[#00E5FF]/55'
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 bg-[#131524] border border-[#23263E] text-[#00E5FF] flex items-center justify-center shrink-0">
                          <Sparkles className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-serif text-2xl text-white">Any Available Artist</p>
                          <p className="text-xs text-[#A1A6C2] mt-0.5">
                            Earliest availability across {eligibleStaff.length} specialists
                          </p>
                        </div>
                      </div>
                    </button>

                    {eligibleStaff.map((member) => (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() => {
                          setSelectedStaffId(member.id);
                          setSelectedDate('');
                          setSelectedStartMinutes(null);
                        }}
                        className={`p-5 border text-left transition-colors cursor-pointer ${
                          selectedStaffId === member.id
                            ? 'border-[#00E5FF] bg-[#12152E]'
                            : 'border-[#23263E] bg-[#06060B] hover:border-[#00E5FF]/55'
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-14 h-14 overflow-hidden bg-[#131524] shrink-0">
                            <SafeImage
                              src={member.profileImageUrl}
                              alt={member.fullName}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div>
                            <p className="font-serif text-2xl text-white">{member.fullName}</p>
                            <p className="text-xs text-[#A78BFA] mt-0.5">{member.designation}</p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                <div className="mt-8 pt-6 border-t border-[#23263E] flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(0)}
                    className="px-5 py-3 border border-[#23263E] bg-[#06060B] text-xs uppercase tracking-[0.16em] font-medium text-[#D7DCEF] hover:border-[#00E5FF] cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={eligibleStaff.length === 0}
                    onClick={() => setStep(2)}
                    className="px-7 py-3.5 bg-[#00E5FF] text-[#06060B] text-xs uppercase tracking-[0.18em] font-bold hover:bg-[#5CF0FF] disabled:opacity-40 cursor-pointer"
                  >
                    Continue to Date
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: Select Date */}
            {step === 2 && (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-4 mb-7">
                  <div>
                    <h2 className="font-serif text-3xl text-white">Select Date</h2>
                    <p className="text-sm text-[#A1A6C2] mt-1">
                      Reservations open {settings.maxAdvanceDays} days ahead ({settings.timezone}).
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Previous month"
                      disabled={calendarMonthOffset <= 0}
                      onClick={() => setCalendarMonthOffset((o) => Math.max(0, o - 1))}
                      className="p-2.5 border border-[#23263E] bg-[#06060B] text-[#D7DCEF] hover:border-[#00E5FF] disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-xs uppercase tracking-[0.16em] font-medium text-white min-w-[140px] text-center">
                      {calendarDays.monthLabel}
                    </span>
                    <button
                      type="button"
                      aria-label="Next month"
                      disabled={calendarMonthOffset >= 3}
                      onClick={() => setCalendarMonthOffset((o) => Math.min(3, o + 1))}
                      className="p-2.5 border border-[#23263E] bg-[#06060B] text-[#D7DCEF] hover:border-[#00E5FF] disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-2 text-center text-[11px] uppercase tracking-[0.14em] text-[#777D9E] mb-3">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                    <div key={d} className="py-1 font-medium">
                      {d}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-2">
                  {calendarDays.cells.map((cell, idx) => {
                    if (!cell) return <div key={`empty-${idx}`} />;
                    const active = selectedDate === cell.dateStr;
                    return (
                      <button
                        key={cell.dateStr}
                        type="button"
                        disabled={!cell.bookable}
                        onClick={() => {
                          setSelectedDate(cell.dateStr);
                          setSelectedStartMinutes(null);
                        }}
                        className={`h-12 text-sm tabular-nums transition-colors ${
                          active
                            ? 'bg-[#00E5FF] text-[#06060B] font-bold'
                            : cell.bookable
                              ? 'bg-[#131524] text-[#F5F6FA] border border-[#23263E] hover:border-[#00E5FF] cursor-pointer'
                              : 'bg-[#080910] text-[#3B4059] border border-transparent cursor-not-allowed'
                        }`}
                      >
                        {cell.dayNum}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-8 pt-6 border-t border-[#23263E] flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-5 py-3 border border-[#23263E] bg-[#06060B] text-xs uppercase tracking-[0.16em] font-medium text-[#D7DCEF] hover:border-[#00E5FF] cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={!selectedDate}
                    onClick={() => setStep(3)}
                    className="px-7 py-3.5 bg-[#00E5FF] text-[#06060B] text-xs uppercase tracking-[0.18em] font-bold hover:bg-[#5CF0FF] disabled:opacity-40 cursor-pointer"
                  >
                    View Times
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: Select Time */}
            {step === 3 && (
              <div>
                <h2 className="font-serif text-3xl text-white">Select Time</h2>
                <p className="text-sm text-[#A1A6C2] mt-1 mb-7">
                  Available arrivals on {formatReadableDate(selectedDate)} · {totalDuration} min duration
                </p>

                {loadingSlots ? (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <div key={n} className="h-12 bg-[#131524] border border-[#23263E] animate-pulse" />
                    ))}
                  </div>
                ) : availableSlots.length === 0 ? (
                  <div className="p-6 bg-[#131524] border border-[#23263E] text-sm text-[#A1A6C2]">
                    No slots remain on {formatReadableDate(selectedDate)} for this duration. Try another date or choose Any Available Artist.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {availableSlots.map((slot) => {
                      const active = selectedStartMinutes === slot.startMinutes;
                      return (
                        <button
                          key={slot.startMinutes}
                          type="button"
                          onClick={() => setSelectedStartMinutes(slot.startMinutes)}
                          className={`py-3.5 px-3 text-sm font-medium tabular-nums transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#00E5FF] text-[#06060B] font-bold'
                              : 'bg-[#131524] border border-[#23263E] text-[#F5F6FA] hover:border-[#00E5FF]'
                          }`}
                        >
                          {formatMinutesToTime(slot.startMinutes)}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="mt-8 pt-6 border-t border-[#23263E] flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="px-5 py-3 border border-[#23263E] bg-[#06060B] text-xs uppercase tracking-[0.16em] font-medium text-[#D7DCEF] hover:border-[#00E5FF] cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={selectedStartMinutes === null}
                    onClick={() => setStep(4)}
                    className="px-7 py-3.5 bg-[#00E5FF] text-[#06060B] text-xs uppercase tracking-[0.18em] font-bold hover:bg-[#5CF0FF] disabled:opacity-40 cursor-pointer"
                  >
                    Guest Details
                  </button>
                </div>
              </div>
            )}

            {/* STEP 5: Customer Details */}
            {step === 4 && (
              <form onSubmit={handleBookingSubmit} className="space-y-6">
                <div>
                  <h2 className="font-serif text-3xl text-white">Guest Details</h2>
                  <p className="text-sm text-[#A1A6C2] mt-1">
                    No account needed. Present your booking reference upon arrival.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="bk-name"
                      className="block text-[11px] uppercase tracking-[0.16em] font-semibold text-[#00E5FF] mb-2"
                    >
                      Full Name *
                    </label>
                    <input
                      id="bk-name"
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Aditi Sharma"
                      className="w-full px-4 py-3 border border-[#23263E] bg-[#06060B] text-sm text-[#F5F6FA] placeholder:text-[#777D9E] focus:border-[#00E5FF] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="bk-phone"
                      className="block text-[11px] uppercase tracking-[0.16em] font-semibold text-[#00E5FF] mb-2"
                    >
                      Mobile Number *
                    </label>
                    <input
                      id="bk-phone"
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+91 98450 00000"
                      className="w-full px-4 py-3 border border-[#23263E] bg-[#06060B] text-sm text-[#F5F6FA] placeholder:text-[#777D9E] focus:border-[#00E5FF] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="bk-email"
                    className="block text-[11px] uppercase tracking-[0.16em] font-semibold text-[#00E5FF] mb-2"
                  >
                    Email Address (optional)
                  </label>
                  <input
                    id="bk-email"
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="aditi@example.com"
                    className="w-full px-4 py-3 border border-[#23263E] bg-[#06060B] text-sm text-[#F5F6FA] placeholder:text-[#777D9E] focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="bk-notes"
                    className="block text-[11px] uppercase tracking-[0.16em] font-semibold text-[#00E5FF] mb-2"
                  >
                    Consultation Notes (optional)
                  </label>
                  <textarea
                    id="bk-notes"
                    rows={3}
                    value={specialRequests}
                    onChange={(e) => setSpecialRequests(e.target.value)}
                    placeholder="Hair texture preferences, allergies, or bridal preview notes..."
                    className="w-full px-4 py-3 border border-[#23263E] bg-[#06060B] text-sm text-[#F5F6FA] placeholder:text-[#777D9E] focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>

                <div className="p-4 bg-[#131524] border border-[#23263E] text-xs text-[#A1A6C2] leading-relaxed">
                  <span className="font-semibold text-white">Policy: </span>
                  {settings.cancellationPolicy}
                </div>

                <div className="pt-4 border-t border-[#23263E] flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="px-5 py-3 border border-[#23263E] bg-[#06060B] text-xs uppercase tracking-[0.16em] font-medium text-[#D7DCEF] hover:border-[#00E5FF] cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || !isInitializedInFirestore}
                    className="px-8 py-3.5 bg-[#00E5FF] text-[#06060B] text-xs uppercase tracking-[0.18em] font-bold hover:bg-[#5CF0FF] shadow-[0_0_24px_rgba(0,229,255,0.24)] disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? 'Confirming...' : 'Confirm Reservation'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Sticky Appointment Summary */}
          <aside className="lg:col-span-4 bg-[#0D0E17] border border-[#23263E] p-7 lg:sticky lg:top-24">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#00E5FF] font-semibold mb-1">
              Summary
            </p>
            <h2 className="font-serif text-3xl text-white pb-5 border-b border-[#23263E]">
              Your Visit
            </h2>

            {selectedServices.length === 0 ? (
              <p className="py-6 text-sm text-[#A1A6C2]">
                Select treatments to calculate duration and total.
              </p>
            ) : (
              <div className="py-5 space-y-3 border-b border-[#23263E]">
                {selectedServices.map((srv) => (
                  <div key={srv.id} className="flex items-start justify-between gap-3 text-sm">
                    <div>
                      <p className="font-medium text-white">{srv.name}</p>
                      <p className="text-xs text-[#777D9E] tabular-nums">{srv.durationMinutes} min</p>
                    </div>
                    <span className="font-medium text-[#D7DCEF] tabular-nums shrink-0">
                      {formatCurrency(srv.discountedPrice ?? srv.price, settings.currency)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="py-5 space-y-3 text-sm border-b border-[#23263E]">
              <div className="flex items-center justify-between text-[#A1A6C2]">
                <span className="inline-flex items-center gap-2">
                  <User className="w-3.5 h-3.5 text-[#A78BFA]" /> Artist
                </span>
                <span className="text-white font-medium">
                  {selectedStaffId === 'any'
                    ? 'Any Available'
                    : staff.find((s) => s.id === selectedStaffId)?.fullName || 'Selected'}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#A1A6C2]">
                <span className="inline-flex items-center gap-2">
                  <CalendarIcon className="w-3.5 h-3.5 text-[#A78BFA]" /> Date
                </span>
                <span className="text-white font-medium">
                  {selectedDate ? formatReadableDate(selectedDate) : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#A1A6C2]">
                <span className="inline-flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-[#A78BFA]" /> Arrival
                </span>
                <span className="text-white font-medium tabular-nums">
                  {selectedStartMinutes !== null
                    ? formatMinutesToTime(selectedStartMinutes)
                    : '—'}
                </span>
              </div>
            </div>

            <div className="pt-5 flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#777D9E]">
                  Estimated Total
                </p>
                <p className="text-xs text-[#777D9E] tabular-nums mt-0.5">
                  {totalDuration} min total
                </p>
              </div>
              <p className="font-serif text-3xl text-[#00E5FF] tabular-nums">
                {formatCurrency(totalAmount, settings.currency)}
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
