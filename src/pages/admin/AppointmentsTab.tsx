import React, { useMemo, useState } from 'react';
import { Check, Plus, RefreshCw, Search, X } from 'lucide-react';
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

type ViewMode = 'list' | 'daily' | 'weekly' | 'monthly';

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

  const aptEvents = selectedApt
    ? events.filter((e) => e.appointmentId === selectedApt.id)
    : [];

  const statusTextClass = (status: AppointmentStatus) => {
    if (status === 'confirmed') return 'text-[#B7A18D]';
    if (status === 'completed') return 'text-[#8FB99C]';
    if (status === 'cancelled' || status === 'no_show') return 'text-[#D98296]';
    return 'text-[#D4B483]';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-white">Appointments</h2>
          <p className="text-xs text-[#A39B95] mt-0.5">
            Confirm, reschedule, assign stylists, or add walk-in visits.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-sm bg-[#111113] border border-[#B7A18D]/18">
            {(['list', 'daily', 'weekly', 'monthly'] as ViewMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`px-3 py-1.5 text-xs font-medium rounded-xs capitalize transition-colors cursor-pointer ${
                  viewMode === mode
                    ? 'bg-[#713B4C] text-white'
                    : 'text-[#A39B95] hover:text-white'
                }`}
              >
                {mode}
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
        <div className="p-3.5 rounded-sm bg-[#713B4C]/20 border border-[#713B4C]/60 text-xs text-[#F3D7E0]">
          {feedback}
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="admin-card rounded-sm p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#87807A] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Name, phone, ref..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE] placeholder:text-[#87807A] focus:border-[#B7A18D] focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
          className="px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE] focus:border-[#B7A18D] focus:outline-none"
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
          className="px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE] focus:border-[#B7A18D] focus:outline-none"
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
          className="px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE] focus:border-[#B7A18D] focus:outline-none"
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
            className="flex-1 px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE] focus:border-[#B7A18D] focus:outline-none"
          />
          {dateFilter && (
            <button
              type="button"
              onClick={() => setDateFilter('')}
              className="text-xs text-[#B7A18D] hover:text-white cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* View Modes */}
      {viewMode === 'daily' && (
        <div className="admin-card rounded-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">
              Daily Schedule — {formatReadableDate(focusDate)}
            </h3>
            <input
              type="date"
              value={focusDate}
              onChange={(e) => setFocusDate(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {staff.map((member) => {
              const list = filtered
                .filter((a) => a.dateStr === focusDate && a.staffId === member.id)
                .sort((a, b) => a.startMinutes - b.startMinutes);
              return (
                <div
                  key={member.id}
                  className="rounded-sm bg-[#111113] border border-[#B7A18D]/15 p-4"
                >
                  <p className="text-sm font-semibold text-white mb-3">{member.fullName}</p>
                  {list.length === 0 ? (
                    <p className="text-xs text-[#87807A]">No appointments</p>
                  ) : (
                    <div className="space-y-2">
                      {list.map((apt) => (
                        <button
                          key={apt.id}
                          type="button"
                          onClick={() => setSelectedApt(apt)}
                          className="w-full text-left p-3 rounded-sm bg-[#171719] border border-[#B7A18D]/18 hover:border-[#B7A18D]/60 text-xs transition-colors cursor-pointer"
                        >
                          <p className="font-mono font-semibold text-[#B7A18D] tabular-nums">
                            {formatMinutesToTime(apt.startMinutes)}
                          </p>
                          <p className="font-medium text-white mt-0.5">{apt.customerName}</p>
                          <p className="text-[#A39B95] truncate">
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
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Weekly Schedule</h3>
            <input
              type="date"
              value={focusDate}
              onChange={(e) => setFocusDate(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
            {weeklyDates.map((d) => {
              const dayList = filtered
                .filter((a) => a.dateStr === d)
                .sort((a, b) => a.startMinutes - b.startMinutes);
              return (
                <div key={d} className="rounded-sm bg-[#111113] border border-[#B7A18D]/15 p-3">
                  <p className="text-xs font-semibold text-white mb-2">
                    {formatReadableDate(d)}
                  </p>
                  {dayList.length === 0 ? (
                    <p className="text-xs text-[#87807A]">Open</p>
                  ) : (
                    <div className="space-y-1.5">
                      {dayList.map((apt) => (
                        <button
                          key={apt.id}
                          type="button"
                          onClick={() => setSelectedApt(apt)}
                          className="w-full text-left p-2 rounded-xs bg-[#171719] border border-[#B7A18D]/18 hover:border-[#B7A18D]/60 text-xs transition-colors cursor-pointer"
                        >
                          <p className="font-mono tabular-nums font-medium text-[#B7A18D]">
                            {formatMinutesToTime(apt.startMinutes)}
                          </p>
                          <p className="truncate font-medium text-white">{apt.customerName}</p>
                          <p className="truncate text-[#A39B95]">{apt.staffName}</p>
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

      {(viewMode === 'list' || viewMode === 'monthly') && (
        <div className="admin-card rounded-sm overflow-hidden">
          {viewMode === 'monthly' && (
            <div className="p-4 border-b border-[#B7A18D]/15 flex items-center justify-between">
              <span className="text-sm font-semibold text-white">
                Month: {monthPrefix} ({monthlyList.length} bookings)
              </span>
              <input
                type="date"
                value={focusDate}
                onChange={(e) => setFocusDate(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
              />
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#1E1E21] text-[#B7A18D] border-b border-[#B7A18D]/18">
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
              <tbody className="divide-y divide-[#B7A18D]/12">
                {(viewMode === 'monthly' ? monthlyList : filtered).length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-[#A39B95]">
                      No appointments match the current filters.
                    </td>
                  </tr>
                ) : (
                  (viewMode === 'monthly' ? monthlyList : filtered).map((apt) => (
                    <tr key={apt.id} className="hover:bg-[#1E1E21]/70 transition-colors">
                      <td className="py-3.5 px-4 font-mono tabular-nums text-[#B7A18D]">
                        {apt.bookingReference}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-white">{apt.customerName}</p>
                        <p className="text-[#A39B95] tabular-nums">{apt.customerPhone}</p>
                      </td>
                      <td className="py-3.5 px-4 max-w-[220px] truncate text-[#D4CBC3]">
                        {apt.items.map((i) => i.serviceNameSnapshot).join(', ')}
                      </td>
                      <td className="py-3.5 px-4 text-[#D4CBC3]">{apt.staffName}</td>
                      <td className="py-3.5 px-4 tabular-nums text-[#D4CBC3]">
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
                          className="px-3 py-1.5 rounded-sm bg-[#111113] border border-[#B7A18D]/25 hover:border-[#B7A18D] text-xs font-medium text-[#E5DFDA] hover:text-white transition-colors cursor-pointer"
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
        <div className="fixed inset-0 z-50 bg-[#090909]/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#171719] rounded-sm border border-[#B7A18D]/25 max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto space-y-5 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-xs font-medium text-[#B7A18D]">{selectedApt.bookingReference}</p>
                <h3 className="text-lg font-semibold text-white mt-0.5">
                  {selectedApt.customerName}
                </h3>
                <p className="text-xs text-[#A39B95]">{selectedApt.customerPhone}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApt(null)}
                className="p-1.5 rounded-sm hover:bg-white/10 text-[#A39B95] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-sm bg-[#111113] border border-[#B7A18D]/15 text-xs space-y-1.5 text-[#D4CBC3]">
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
                  className="px-3.5 py-2 rounded-sm bg-[#274032] border border-[#456B55] hover:bg-[#31503F] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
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
                    className="px-3.5 py-2 rounded-sm bg-[#111113] border border-[#B7A18D]/25 hover:border-[#B7A18D] text-[#E5DFDA] text-xs font-medium cursor-pointer"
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
                    className="px-3.5 py-2 rounded-sm bg-[#111113] border border-[#D4B483]/35 text-[#D4B483] text-xs font-medium cursor-pointer"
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
                    className="px-3.5 py-2 rounded-sm bg-[#713B4C]/18 border border-[#713B4C]/55 text-[#E9BCCB] text-xs font-medium cursor-pointer"
                  >
                    Cancel Booking
                  </button>
                </>
              )}
            </div>

            {aptEvents.length > 0 && (
              <div className="pt-4 border-t border-[#B7A18D]/15">
                <h4 className="text-xs font-semibold text-white mb-2">Appointment History</h4>
                <div className="space-y-1.5 text-xs text-[#A39B95]">
                  {aptEvents.map((ev) => (
                    <p key={ev.id}>
                      <span className="font-medium text-[#E5DFDA]">{ev.summary}</span> ({ev.actorEmail})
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
        <div className="fixed inset-0 z-[60] bg-[#090909]/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#171719] rounded-sm border border-[#B7A18D]/25 max-w-sm w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-semibold text-white">{confirmAction.label}?</h3>
            <p className="text-xs text-[#A39B95]">
              This will update {confirmAction.apt.bookingReference} and release the reserved stylist time slots.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 rounded-sm border border-[#B7A18D]/25 bg-[#111113] text-[#E5DFDA] text-xs font-medium cursor-pointer"
              >
                Keep Booking
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleStatusChange(confirmAction.apt, confirmAction.status)}
                className="px-4 py-2 rounded-sm admin-btn-primary text-xs font-medium cursor-pointer"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reschedule / Assign Stylist Modal */}
      {rescheduleTarget && (
        <div className="fixed inset-0 z-[60] bg-[#090909]/80 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleRescheduleSubmit}
            className="bg-[#171719] rounded-sm border border-[#B7A18D]/25 max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-lg font-semibold text-white">
              Reschedule {rescheduleTarget.bookingReference}
            </h3>
            <div>
              <label className="block text-xs font-medium text-[#D4CBC3] mb-1">Stylist</label>
              <select
                value={rescheduleStaffId}
                onChange={(e) => setRescheduleStaffId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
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
                <label className="block text-xs font-medium text-[#D4CBC3] mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={rescheduleDate}
                  onChange={(e) => setRescheduleDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D4CBC3] mb-1">Start Time</label>
                <input
                  type="time"
                  required
                  value={rescheduleTime}
                  onChange={(e) => setRescheduleTime(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="px-4 py-2 rounded-sm border border-[#B7A18D]/25 bg-[#111113] text-[#E5DFDA] text-xs font-medium cursor-pointer"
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
        <div className="fixed inset-0 z-50 bg-[#090909]/80 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleWalkInSubmit}
            className="bg-[#171719] rounded-sm border border-[#B7A18D]/25 max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Add Walk-In Appointment</h3>
              <button
                type="button"
                onClick={() => setShowWalkIn(false)}
                className="p-1.5 rounded-sm hover:bg-white/10 text-[#A39B95] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#D4CBC3] mb-1">Customer Name *</label>
                <input
                  type="text"
                  required
                  value={walkInName}
                  onChange={(e) => setWalkInName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D4CBC3] mb-1">Mobile Number *</label>
                <input
                  type="tel"
                  required
                  value={walkInPhone}
                  onChange={(e) => setWalkInPhone(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D4CBC3] mb-1">Services *</label>
              <div className="max-h-36 overflow-y-auto border border-[#B7A18D]/20 bg-[#0E0E10] rounded-sm p-2.5 space-y-1">
                {services
                  .filter((s) => s.isActive)
                  .map((s) => (
                    <label key={s.id} className="flex items-center gap-2 text-xs py-1 text-[#E5DFDA]">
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
                      <span className="font-mono tabular-nums text-[#B7A18D]">
                        {formatCurrency(s.discountedPrice ?? s.price, settings.currency)}
                      </span>
                    </label>
                  ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#D4CBC3] mb-1">Stylist *</label>
                <select
                  required
                  value={walkInStaffId}
                  onChange={(e) => setWalkInStaffId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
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
                <label className="block text-xs font-medium text-[#D4CBC3] mb-1">Date *</label>
                <input
                  type="date"
                  required
                  value={walkInDate}
                  onChange={(e) => setWalkInDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D4CBC3] mb-1">Time *</label>
                <input
                  type="time"
                  required
                  value={walkInTime}
                  onChange={(e) => setWalkInTime(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D4CBC3] mb-1">Notes</label>
              <input
                type="text"
                value={walkInNotes}
                onChange={(e) => setWalkInNotes(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowWalkIn(false)}
                className="px-4 py-2 rounded-sm border border-[#B7A18D]/25 bg-[#111113] text-[#E5DFDA] text-xs font-medium cursor-pointer"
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
