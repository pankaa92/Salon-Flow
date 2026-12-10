import React, { useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Plus, RefreshCw, Search, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSalon } from '../../context/SalonContext';
import {
  createWalkInAppointmentAdmin,
  rescheduleAppointmentAdmin,
  updateAppointmentStatusAdmin,
} from '../../services/salonService';
import { Appointment, AppointmentEvent, AppointmentStatus } from '../../types/salon';
import {
  addDaysToDateStr,
  formatCurrency,
  formatMinutesToTime,
  formatReadableDate,
  getTodayDateStr,
  timeStringToMinutes,
} from '../../utils/formatting';

interface AppointmentsTabProps {
  appointments: Appointment[];
  events: AppointmentEvent[];
  onReload: () => Promise<void>;
  showWalkInOnMount?: boolean;
  onWalkInHandled?: () => void;
}

type ViewMode = 'list' | 'daily' | 'weekly' | 'calendar';

export const AppointmentsTab: React.FC<AppointmentsTabProps> = ({
  appointments,
  events,
  onReload,
  showWalkInOnMount = false,
  onWalkInHandled,
}) => {
  const { user } = useAuth();
  const { settings, services, staff } = useSalon();
  const todayStr = getTodayDateStr(settings.timezone);

  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [staffFilter, setStaffFilter] = useState<string>('all');
  const [serviceFilter, setServiceFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [focusDate, setFocusDate] = useState<string>(todayStr);

  const [selectedApt, setSelectedApt] = useState<Appointment | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    apt: Appointment;
    status: AppointmentStatus;
    label: string;
  } | null>(null);

  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [rescheduleStaffId, setRescheduleStaffId] = useState('');
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('11:00');

  const [showWalkIn, setShowWalkIn] = useState(showWalkInOnMount);
  const [walkInName, setWalkInName] = useState('');
  const [walkInPhone, setWalkInPhone] = useState('');
  const [walkInEmail, setWalkInEmail] = useState('');
  const [walkInNotes, setWalkInNotes] = useState('');
  const [walkInServiceIds, setWalkInServiceIds] = useState<string[]>([]);
  const [walkInStaffId, setWalkInStaffId] = useState('');
  const [walkInDate, setWalkInDate] = useState(todayStr);
  const [walkInTime, setWalkInTime] = useState('11:00');

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  React.useEffect(() => {
    if (showWalkInOnMount) {
      setShowWalkIn(true);
      onWalkInHandled?.();
    }
  }, [showWalkInOnMount, onWalkInHandled]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return appointments.filter((a) => {
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (staffFilter !== 'all' && a.staffId !== staffFilter) return false;
      if (serviceFilter !== 'all' && !a.items.some((i) => i.serviceId === serviceFilter)) {
        return false;
      }
      if (dateFilter && a.dateStr !== dateFilter) return false;
      if (!q) return true;
      return (
        a.customerName.toLowerCase().includes(q) ||
        a.customerPhone.toLowerCase().includes(q) ||
        a.bookingReference.toLowerCase().includes(q) ||
        a.staffName.toLowerCase().includes(q)
      );
    });
  }, [appointments, searchTerm, statusFilter, staffFilter, serviceFilter, dateFilter]);

  const handleStatusChange = async (apt: Appointment, status: AppointmentStatus) => {
    setBusy(true);
    setFeedback(null);
    try {
      await updateAppointmentStatusAdmin({
        appointment: apt,
        newStatus: status,
        actorEmail: user?.email || 'admin',
        bufferMinutes: settings.bufferMinutes,
      });
      setConfirmAction(null);
      setSelectedApt(null);
      await onReload();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to update appointment.');
    } finally {
      setBusy(false);
    }
  };

  const openReschedule = (apt: Appointment) => {
    setRescheduleTarget(apt);
    setRescheduleStaffId(apt.staffId);
    setRescheduleDate(apt.dateStr);
    const h = String(Math.floor(apt.startMinutes / 60)).padStart(2, '0');
    const m = String(apt.startMinutes % 60).padStart(2, '0');
    setRescheduleTime(`${h}:${m}`);
  };

  const handleRescheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget) return;
    const newStaff = staff.find((s) => s.id === rescheduleStaffId);
    if (!newStaff) return;

    setBusy(true);
    setFeedback(null);
    try {
      await rescheduleAppointmentAdmin({
        appointment: rescheduleTarget,
        newStaff,
        newDateStr: rescheduleDate,
        newStartMinutes: timeStringToMinutes(rescheduleTime),
        bufferMinutes: settings.bufferMinutes,
        actorEmail: user?.email || 'admin',
      });
      setRescheduleTarget(null);
      setSelectedApt(null);
      await onReload();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Reschedule failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleWalkInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosenServices = services.filter((s) => walkInServiceIds.includes(s.id));
    const chosenStaff = staff.find((s) => s.id === walkInStaffId);
    if (chosenServices.length === 0 || !chosenStaff) {
      setFeedback('Please choose at least one service and a stylist.');
      return;
    }

    setBusy(true);
    setFeedback(null);
    try {
      await createWalkInAppointmentAdmin({
        customerName: walkInName,
        customerPhone: walkInPhone,
        customerEmail: walkInEmail,
        specialRequests: walkInNotes,
        services: chosenServices,
        staffMember: chosenStaff,
        dateStr: walkInDate,
        startMinutes: timeStringToMinutes(walkInTime),
        bufferMinutes: settings.bufferMinutes,
        actorEmail: user?.email || 'admin',
      });
      setShowWalkIn(false);
      setWalkInName('');
      setWalkInPhone('');
      setWalkInEmail('');
      setWalkInNotes('');
      setWalkInServiceIds([]);
      await onReload();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Could not create walk-in booking.');
    } finally {
      setBusy(false);
    }
  };

  const weeklyDates = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDaysToDateStr(focusDate, i)),
    [focusDate]
  );

  const monthPrefix = focusDate.slice(0, 7);
  const monthlyList = useMemo(
    () => filtered.filter((a) => a.dateStr.startsWith(monthPrefix)),
    [filtered, monthPrefix]
  );

  const calendarMonthData = useMemo(() => {
    const [yearStr, monthStr] = focusDate.split('-');
    const year = Number(yearStr);
    const monthIndex = Number(monthStr) - 1;
    const firstDay = new Date(Date.UTC(year, monthIndex, 1));
    const startWeekday = firstDay.getUTCDay();
    const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
    const monthLabel = new Intl.DateTimeFormat('en-IN', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(firstDay);

    const cells: ({ dateStr: string; dayNum: number; appointments: Appointment[] } | null)[] = [];
    for (let i = 0; i < startWeekday; i += 1) cells.push(null);

    const byDate = new Map<string, Appointment[]>();
    for (const apt of monthlyList) {
      const existing = byDate.get(apt.dateStr);
      if (existing) {
        existing.push(apt);
      } else {
        byDate.set(apt.dateStr, [apt]);
      }
    }
    for (const list of byDate.values()) {
      list.sort((a, b) => a.startMinutes - b.startMinutes);
    }

    for (let d = 1; d <= daysInMonth; d += 1) {
      const dateStr = `${yearStr}-${monthStr}-${String(d).padStart(2, '0')}`;
      cells.push({
        dateStr,
        dayNum: d,
        appointments: byDate.get(dateStr) || [],
      });
    }

    while (cells.length % 7 !== 0) cells.push(null);

    const activeDays = cells.filter(
      (c): c is { dateStr: string; dayNum: number; appointments: Appointment[] } =>
        Boolean(c && c.appointments.length > 0)
    );

    return { monthLabel, cells, activeDays };
  }, [focusDate, monthlyList]);

  const shiftFocusMonth = (delta: number) => {
    const [yearStr, monthStr] = focusDate.split('-');
    const dt = new Date(Date.UTC(Number(yearStr), Number(monthStr) - 1 + delta, 1));
    setFocusDate(
      `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-01`
    );
  };

  const openWalkInForDate = (dateStr: string) => {
    setWalkInDate(dateStr);
    setShowWalkIn(true);
  };

  const aptEvents = selectedApt
    ? events.filter((e) => e.appointmentId === selectedApt.id)
    : [];

  const statusTextClass = (status: AppointmentStatus) => {
    if (status === 'confirmed') return 'text-[#D4B883]';
    if (status === 'completed') return 'text-[#6ED3A5]';
    if (status === 'cancelled' || status === 'no_show') return 'text-[#E598A8]';
    return 'text-[#E3BE7A]';
  };

  const VIEW_OPTIONS: { id: ViewMode; label: string }[] = [
    { id: 'list', label: 'List' },
    { id: 'daily', label: 'Daily' },
    { id: 'weekly', label: 'Weekly' },
    { id: 'calendar', label: 'Calendar' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-white">Appointments</h2>
          <p className="text-xs text-[#96ABA2] mt-0.5">
            Confirm, reschedule, assign stylists, or add walk-in visits.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-sm bg-[#0A1612] border border-[#D4B883]/20">
            {VIEW_OPTIONS.map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setViewMode(mode.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-xs transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === mode.id
                    ? 'bg-[#0E5A43] text-white border border-[#D4B883]/30'
                    : 'text-[#96ABA2] hover:text-white'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowWalkIn(true)}
            className="px-4 py-2 rounded-sm admin-btn-primary text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Walk-In
          </button>
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-sm bg-[#6B2737]/25 border border-[#9E475B]/60 text-xs text-[#F6CFD7]">
          {feedback}
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="admin-card rounded-sm p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#7C9289] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Name, phone, ref..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5] placeholder:text-[#7C9289] focus:border-[#D4B883] focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
          className="px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5] focus:border-[#D4B883] focus:outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
          <option value="no_show">No Show</option>
        </select>
        <select
          value={staffFilter}
          onChange={(e) => setStaffFilter(e.target.value)}
          aria-label="Filter by stylist"
          className="px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5] focus:border-[#D4B883] focus:outline-none"
        >
          <option value="all">All Stylists</option>
          {staff.map((s) => (
            <option key={s.id} value={s.id}>
              {s.fullName}
            </option>
          ))}
        </select>
        <select
          value={serviceFilter}
          onChange={(e) => setServiceFilter(e.target.value)}
          aria-label="Filter by service"
          className="px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5] focus:border-[#D4B883] focus:outline-none"
        >
          <option value="all">All Services</option>
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter by date"
            className="flex-1 px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5] focus:border-[#D4B883] focus:outline-none"
          />
          {dateFilter && (
            <button
              type="button"
              onClick={() => setDateFilter('')}
              className="text-xs text-[#D4B883] hover:text-white cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* View Modes */}
      {viewMode === 'daily' && (
        <div className="admin-card rounded-sm p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-white">
              Daily Schedule — {formatReadableDate(focusDate)}
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-label="Previous day"
                onClick={() => setFocusDate(addDaysToDateStr(focusDate, -1))}
                className="p-1.5 rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#E2ECE7] hover:border-[#D4B883] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setFocusDate(todayStr)}
                className="px-2.5 py-1.5 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#D4B883] hover:text-white cursor-pointer"
              >
                Today
              </button>
              <input
                type="date"
                value={focusDate}
                onChange={(e) => setFocusDate(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
              <button
                type="button"
                aria-label="Next day"
                onClick={() => setFocusDate(addDaysToDateStr(focusDate, 1))}
                className="p-1.5 rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#E2ECE7] hover:border-[#D4B883] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {staff.map((member) => {
              const list = filtered
                .filter((a) => a.dateStr === focusDate && a.staffId === member.id)
                .sort((a, b) => a.startMinutes - b.startMinutes);
              return (
                <div
                  key={member.id}
                  className="rounded-sm bg-[#0A1612] border border-[#D4B883]/16 p-4"
                >
                  <p className="text-sm font-semibold text-white mb-3">{member.fullName}</p>
                  {list.length === 0 ? (
                    <p className="text-xs text-[#7C9289]">No appointments</p>
                  ) : (
                    <div className="space-y-2">
                      {list.map((apt) => (
                        <button
                          key={apt.id}
                          type="button"
                          onClick={() => setSelectedApt(apt)}
                          className="w-full text-left p-3 rounded-sm bg-[#0F1E19] border border-[#D4B883]/18 hover:border-[#D4B883]/60 text-xs transition-colors cursor-pointer"
                        >
                          <p className="font-mono font-semibold text-[#D4B883] tabular-nums">
                            {formatMinutesToTime(apt.startMinutes)}
                          </p>
                          <p className="font-medium text-white mt-0.5">{apt.customerName}</p>
                          <p className="text-[#96ABA2] truncate">
                            {apt.items.map((i) => i.serviceNameSnapshot).join(', ')}
                          </p>
                          <p className={`mt-1 capitalize font-medium ${statusTextClass(apt.status)}`}>
                            {apt.status.replace('_', ' ')}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {viewMode === 'weekly' && (
        <div className="admin-card rounded-sm p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-white">Weekly Schedule</h3>
              <p className="text-xs text-[#96ABA2] mt-0.5">
                {formatReadableDate(weeklyDates[0])} – {formatReadableDate(weeklyDates[6])}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-label="Previous week"
                onClick={() => setFocusDate(addDaysToDateStr(focusDate, -7))}
                className="p-1.5 rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#E2ECE7] hover:border-[#D4B883] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setFocusDate(todayStr)}
                className="px-2.5 py-1.5 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#D4B883] hover:text-white cursor-pointer"
              >
                Today
              </button>
              <input
                type="date"
                value={focusDate}
                onChange={(e) => setFocusDate(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
              <button
                type="button"
                aria-label="Next week"
                onClick={() => setFocusDate(addDaysToDateStr(focusDate, 7))}
                className="p-1.5 rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#E2ECE7] hover:border-[#D4B883] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
            {weeklyDates.map((d) => {
              const isToday = d === todayStr;
              const dayList = filtered
                .filter((a) => a.dateStr === d)
                .sort((a, b) => a.startMinutes - b.startMinutes);
              return (
                <div
                  key={d}
                  className={`rounded-sm bg-[#0A1612] border p-3 ${
                    isToday ? 'border-[#147256]' : 'border-[#D4B883]/16'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-2">
                    <button
                      type="button"
                      onClick={() => {
                        setFocusDate(d);
                        setViewMode('daily');
                      }}
                      className={`text-left text-xs font-semibold hover:text-[#D4B883] transition-colors cursor-pointer ${
                        isToday ? 'text-[#6ED3A5]' : 'text-white'
                      }`}
                    >
                      {formatReadableDate(d)}
                    </button>
                    <button
                      type="button"
                      title="Add walk-in on this date"
                      aria-label={`Add walk-in for ${formatReadableDate(d)}`}
                      onClick={() => openWalkInForDate(d)}
                      className="p-1 rounded-xs text-[#7C9289] hover:text-white hover:bg-[#0F1E19] cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  {dayList.length === 0 ? (
                    <p className="text-xs text-[#7C9289]">Open</p>
                  ) : (
                    <div className="space-y-1.5">
                      {dayList.map((apt) => (
                        <button
                          key={apt.id}
                          type="button"
                          onClick={() => setSelectedApt(apt)}
                          className="w-full text-left p-2 rounded-xs bg-[#0F1E19] border border-[#D4B883]/18 hover:border-[#D4B883]/60 text-xs transition-colors cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <p className="font-mono tabular-nums font-medium text-[#D4B883]">
                              {formatMinutesToTime(apt.startMinutes)}
                            </p>
                            <span className={`text-[10px] capitalize ${statusTextClass(apt.status)}`}>
                              {apt.status.replace('_', ' ')}
                            </span>
                          </div>
                          <p className="truncate font-medium text-white mt-0.5">{apt.customerName}</p>
                          <p className="truncate text-[#96ABA2]">{apt.staffName}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {viewMode === 'calendar' && (
        <div className="admin-card rounded-sm p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-white">
                {calendarMonthData.monthLabel}
              </h3>
              <p className="text-xs text-[#96ABA2] mt-0.5 tabular-nums">
                {monthlyList.length} appointment{monthlyList.length === 1 ? '' : 's'} shown in this month
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => shiftFocusMonth(-1)}
                className="p-1.5 rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#E2ECE7] hover:border-[#D4B883] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setFocusDate(todayStr)}
                className="px-2.5 py-1.5 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#D4B883] hover:text-white cursor-pointer"
              >
                Today
              </button>
              <input
                type="date"
                value={focusDate}
                onChange={(e) => setFocusDate(e.target.value)}
                aria-label="Jump to date"
                className="px-3 py-1.5 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
              <button
                type="button"
                aria-label="Next month"
                onClick={() => shiftFocusMonth(1)}
                className="p-1.5 rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#E2ECE7] hover:border-[#D4B883] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Desktop 7-Column Calendar Grid */}
          <div className="hidden md:block">
            <div className="grid grid-cols-7 gap-2 mb-2 text-center text-[11px] uppercase tracking-[0.14em] font-medium text-[#D4B883]">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                <div key={day} className="py-1.5 bg-[#0A1612] border border-[#D4B883]/14 rounded-xs">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-2">
              {calendarMonthData.cells.map((cell, idx) => {
                if (!cell) {
                  return (
                    <div
                      key={`empty-${idx}`}
                      className="min-h-[132px] rounded-sm bg-[#081310]/65 border border-[#D4B883]/10"
                    />
                  );
                }

                const isToday = cell.dateStr === todayStr;
                const visibleApts = cell.appointments.slice(0, 3);
                const overflowCount = Math.max(0, cell.appointments.length - visibleApts.length);

                return (
                  <div
                    key={cell.dateStr}
                    className={`group min-h-[132px] rounded-sm bg-[#0A1612] border p-2.5 flex flex-col ${
                      isToday ? 'border-[#147256]' : 'border-[#D4B883]/16'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-2">
                      <button
                        type="button"
                        onClick={() => {
                          setFocusDate(cell.dateStr);
                          setViewMode('daily');
                        }}
                        title={`Open daily schedule for ${formatReadableDate(cell.dateStr)}`}
                        className={`inline-flex items-center justify-center min-w-[24px] h-6 px-1.5 rounded-xs text-xs font-mono tabular-nums font-semibold transition-colors cursor-pointer ${
                          isToday
                            ? 'bg-[#0E5A43] text-white border border-[#D4B883]/45'
                            : 'text-[#E2ECE7] hover:bg-[#132620] hover:text-white'
                        }`}
                      >
                        {cell.dayNum}
                      </button>

                      <button
                        type="button"
                        title={`Add walk-in on ${formatReadableDate(cell.dateStr)}`}
                        aria-label={`Add walk-in on ${formatReadableDate(cell.dateStr)}`}
                        onClick={() => openWalkInForDate(cell.dateStr)}
                        className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 rounded-xs text-[#96ABA2] hover:text-white hover:bg-[#0F1E19] transition-opacity cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    {cell.appointments.length === 0 ? (
                      <p className="text-[11px] text-[#5C736B] mt-1">Open</p>
                    ) : (
                      <div className="space-y-1.5 flex-1">
                        {visibleApts.map((apt) => (
                          <button
                            key={apt.id}
                            type="button"
                            onClick={() => setSelectedApt(apt)}
                            className="w-full text-left p-1.5 rounded-xs bg-[#0F1E19] border border-[#D4B883]/18 hover:border-[#D4B883]/65 text-[11px] transition-colors cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-mono tabular-nums font-semibold text-[#D4B883]">
                                {formatMinutesToTime(apt.startMinutes)}
                              </span>
                              <span className={`text-[10px] capitalize truncate ${statusTextClass(apt.status)}`}>
                                {apt.status.replace('_', ' ')}
                              </span>
                            </div>
                            <p className="truncate font-medium text-white leading-tight mt-0.5">
                              {apt.customerName}
                            </p>
                            <p className="truncate text-[#96ABA2] text-[10px] leading-tight">
                              {apt.staffName}
                            </p>
                          </button>
                        ))}
                        {overflowCount > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setFocusDate(cell.dateStr);
                              setViewMode('daily');
                            }}
                            className="w-full py-1 text-center text-[11px] font-medium text-[#D4B883] hover:text-white bg-[#0F1E19]/75 border border-[#D4B883]/18 rounded-xs cursor-pointer"
                          >
                            +{overflowCount} more
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Mobile Compact Agenda Fallback for Month Calendar */}
          <div className="md:hidden space-y-3">
            {calendarMonthData.activeDays.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#96ABA2]">
                No appointments scheduled in {calendarMonthData.monthLabel}.
              </p>
            ) : (
              calendarMonthData.activeDays.map((day) => (
                <div
                  key={day.dateStr}
                  className={`rounded-sm bg-[#0A1612] border p-3.5 space-y-2 ${
                    day.dateStr === todayStr ? 'border-[#147256]' : 'border-[#D4B883]/16'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-white">
                      {formatReadableDate(day.dateStr)}
                    </p>
                    <button
                      type="button"
                      onClick={() => openWalkInForDate(day.dateStr)}
                      className="text-[11px] text-[#D4B883] hover:text-white inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> Walk-In
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {day.appointments.map((apt) => (
                      <button
                        key={apt.id}
                        type="button"
                        onClick={() => setSelectedApt(apt)}
                        className="w-full text-left p-2.5 rounded-xs bg-[#0F1E19] border border-[#D4B883]/18 hover:border-[#D4B883]/60 text-xs transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono tabular-nums font-medium text-[#D4B883]">
                            {formatMinutesToTime(apt.startMinutes)}
                          </span>
                          <span className={`capitalize text-[11px] ${statusTextClass(apt.status)}`}>
                            {apt.status.replace('_', ' ')}
                          </span>
                        </div>
                        <p className="font-medium text-white mt-0.5">{apt.customerName}</p>
                        <p className="text-[#96ABA2]">{apt.staffName}</p>
                      </button>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {viewMode === 'list' && (
        <div className="admin-card rounded-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#132620] text-[#D4B883] border-b border-[#D4B883]/18">
                <tr>
                  <th className="py-3.5 px-4 font-medium">Ref</th>
                  <th className="py-3.5 px-4 font-medium">Customer</th>
                  <th className="py-3.5 px-4 font-medium">Services</th>
                  <th className="py-3.5 px-4 font-medium">Stylist</th>
                  <th className="py-3.5 px-4 font-medium">Date &amp; Time</th>
                  <th className="py-3.5 px-4 font-medium text-right">Amount</th>
                  <th className="py-3.5 px-4 font-medium">Status</th>
                  <th className="py-3.5 px-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D4B883]/12">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-[#96ABA2]">
                      No appointments match the current filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map((apt) => (
                    <tr key={apt.id} className="hover:bg-[#142822]/70 transition-colors">
                      <td className="py-3.5 px-4 font-mono tabular-nums text-[#D4B883]">
                        {apt.bookingReference}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-white">{apt.customerName}</p>
                        <p className="text-[#96ABA2] tabular-nums">{apt.customerPhone}</p>
                      </td>
                      <td className="py-3.5 px-4 max-w-[220px] truncate text-[#D2DDD7]">
                        {apt.items.map((i) => i.serviceNameSnapshot).join(', ')}
                      </td>
                      <td className="py-3.5 px-4 text-[#D2DDD7]">{apt.staffName}</td>
                      <td className="py-3.5 px-4 tabular-nums text-[#D2DDD7]">
                        {formatReadableDate(apt.dateStr)} · {formatMinutesToTime(apt.startMinutes)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-white">
                        {formatCurrency(apt.totalAmount, settings.currency)}
                      </td>
                      <td className={`py-3.5 px-4 capitalize font-medium ${statusTextClass(apt.status)}`}>
                        {apt.status.replace('_', ' ')}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedApt(apt)}
                          className="px-3 py-1.5 rounded-sm bg-[#0A1612] border border-[#D4B883]/25 hover:border-[#D4B883] text-xs font-medium text-[#E2ECE7] hover:text-white transition-colors cursor-pointer"
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detail / Manage Modal */}
      {selectedApt && (
        <div className="fixed inset-0 z-50 bg-[#07110E]/82 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#0F1E19] rounded-sm border border-[#D4B883]/28 max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto space-y-5 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-xs font-medium text-[#D4B883]">{selectedApt.bookingReference}</p>
                <h3 className="text-lg font-semibold text-white mt-0.5">
                  {selectedApt.customerName}
                </h3>
                <p className="text-xs text-[#96ABA2]">{selectedApt.customerPhone}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApt(null)}
                className="p-1.5 rounded-sm hover:bg-white/10 text-[#96ABA2] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-sm bg-[#0A1612] border border-[#D4B883]/18 text-xs space-y-1.5 text-[#D2DDD7]">
              <p>
                <strong className="text-white">Stylist:</strong> {selectedApt.staffName}
              </p>
              <p>
                <strong className="text-white">When:</strong> {formatReadableDate(selectedApt.dateStr)} at{' '}
                {formatMinutesToTime(selectedApt.startMinutes)} –{' '}
                {formatMinutesToTime(selectedApt.endMinutes)}
              </p>
              <p>
                <strong className="text-white">Services:</strong>{' '}
                {selectedApt.items.map((i) => i.serviceNameSnapshot).join(', ')}
              </p>
              <p>
                <strong className="text-white">Total / Paid:</strong>{' '}
                {formatCurrency(selectedApt.totalAmount, settings.currency)} /{' '}
                {formatCurrency(selectedApt.paidAmount, settings.currency)} (
                {selectedApt.paymentStatus.replace('_', ' ')})
              </p>
              {selectedApt.specialRequests && (
                <p>
                  <strong className="text-white">Notes:</strong> {selectedApt.specialRequests}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {selectedApt.status === 'pending' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleStatusChange(selectedApt, 'confirmed')}
                  className="px-3.5 py-2 rounded-sm bg-[#0E5A43] border border-[#2B8A68] hover:bg-[#147256] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" /> Confirm
                </button>
              )}
              {(selectedApt.status === 'pending' || selectedApt.status === 'confirmed') && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => openReschedule(selectedApt)}
                    className="px-3.5 py-2 rounded-sm admin-btn-primary text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Reschedule / Reassign
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleStatusChange(selectedApt, 'completed')}
                    className="px-3.5 py-2 rounded-sm bg-[#0A1612] border border-[#D4B883]/25 hover:border-[#D4B883] text-[#E2ECE7] text-xs font-medium cursor-pointer"
                  >
                    Mark Completed
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      setConfirmAction({
                        apt: selectedApt,
                        status: 'no_show',
                        label: 'Mark as No-Show',
                      })
                    }
                    className="px-3.5 py-2 rounded-sm bg-[#0A1612] border border-[#D4B883]/35 text-[#E3BE7A] text-xs font-medium cursor-pointer"
                  >
                    No-Show
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      setConfirmAction({
                        apt: selectedApt,
                        status: 'cancelled',
                        label: 'Cancel / Reject Appointment',
                      })
                    }
                    className="px-3.5 py-2 rounded-sm bg-[#6B2737]/25 border border-[#9E475B]/55 text-[#F6CFD7] text-xs font-medium cursor-pointer"
                  >
                    Cancel Booking
                  </button>
                </>
              )}
            </div>

            {aptEvents.length > 0 && (
              <div className="pt-4 border-t border-[#D4B883]/16">
                <h4 className="text-xs font-semibold text-white mb-2">Appointment History</h4>
                <div className="space-y-1.5 text-xs text-[#96ABA2]">
                  {aptEvents.map((ev) => (
                    <p key={ev.id}>
                      <span className="font-medium text-[#E2ECE7]">{ev.summary}</span> ({ev.actorEmail})
                    </p>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Destructive Action Confirmation Dialog */}
      {confirmAction && (
        <div className="fixed inset-0 z-[60] bg-[#07110E]/82 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#0F1E19] rounded-sm border border-[#D4B883]/28 max-w-sm w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-semibold text-white">{confirmAction.label}?</h3>
            <p className="text-xs text-[#96ABA2]">
              This will update {confirmAction.apt.bookingReference} and release the reserved stylist time slots.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 rounded-sm border border-[#D4B883]/25 bg-[#0A1612] text-[#E2ECE7] text-xs font-medium cursor-pointer"
              >
                Keep Booking
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleStatusChange(confirmAction.apt, confirmAction.status)}
                className="px-4 py-2 rounded-sm bg-[#6B2737] hover:bg-[#823244] border border-[#9E475B]/60 text-white text-xs font-medium cursor-pointer"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reschedule / Assign Stylist Modal */}
      {rescheduleTarget && (
        <div className="fixed inset-0 z-[60] bg-[#07110E]/82 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleRescheduleSubmit}
            className="bg-[#0F1E19] rounded-sm border border-[#D4B883]/28 max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-lg font-semibold text-white">
              Reschedule {rescheduleTarget.bookingReference}
            </h3>
            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Stylist</label>
              <select
                value={rescheduleStaffId}
                onChange={(e) => setRescheduleStaffId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              >
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={rescheduleDate}
                  onChange={(e) => setRescheduleDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Start Time</label>
                <input
                  type="time"
                  required
                  value={rescheduleTime}
                  onChange={(e) => setRescheduleTime(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="px-4 py-2 rounded-sm border border-[#D4B883]/25 bg-[#0A1612] text-[#E2ECE7] text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-sm admin-btn-primary text-xs font-medium cursor-pointer"
              >
                Save New Time
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Walk-In Appointment Modal */}
      {showWalkIn && (
        <div className="fixed inset-0 z-50 bg-[#07110E]/82 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleWalkInSubmit}
            className="bg-[#0F1E19] rounded-sm border border-[#D4B883]/28 max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Add Walk-In Appointment</h3>
              <button
                type="button"
                onClick={() => setShowWalkIn(false)}
                className="p-1.5 rounded-sm hover:bg-white/10 text-[#96ABA2] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Customer Name *</label>
                <input
                  type="text"
                  required
                  value={walkInName}
                  onChange={(e) => setWalkInName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Mobile Number *</label>
                <input
                  type="tel"
                  required
                  value={walkInPhone}
                  onChange={(e) => setWalkInPhone(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Services *</label>
              <div className="max-h-36 overflow-y-auto border border-[#D4B883]/20 bg-[#0B1713] rounded-sm p-2.5 space-y-1">
                {services
                  .filter((s) => s.isActive)
                  .map((s) => (
                    <label key={s.id} className="flex items-center gap-2 text-xs py-1 text-[#E2ECE7]">
                      <input
                        type="checkbox"
                        checked={walkInServiceIds.includes(s.id)}
                        onChange={(e) =>
                          setWalkInServiceIds((prev) =>
                            e.target.checked ? [...prev, s.id] : prev.filter((id) => id !== s.id)
                          )
                        }
                      />
                      <span className="flex-1">{s.name}</span>
                      <span className="font-mono tabular-nums text-[#D4B883]">
                        {formatCurrency(s.discountedPrice ?? s.price, settings.currency)}
                      </span>
                    </label>
                  ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Stylist *</label>
                <select
                  required
                  value={walkInStaffId}
                  onChange={(e) => setWalkInStaffId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
                >
                  <option value="">Select stylist</option>
                  {staff
                    .filter((s) => s.isActive)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.fullName}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Date *</label>
                <input
                  type="date"
                  required
                  value={walkInDate}
                  onChange={(e) => setWalkInDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Time *</label>
                <input
                  type="time"
                  required
                  value={walkInTime}
                  onChange={(e) => setWalkInTime(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Notes</label>
              <input
                type="text"
                value={walkInNotes}
                onChange={(e) => setWalkInNotes(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowWalkIn(false)}
                className="px-4 py-2 rounded-sm border border-[#D4B883]/25 bg-[#0A1612] text-[#E2ECE7] text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-sm admin-btn-primary text-xs font-medium cursor-pointer"
              >
                {busy ? 'Saving...' : 'Create Walk-In'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
