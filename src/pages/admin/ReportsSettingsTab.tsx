import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Mail, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSalon } from '../../context/SalonContext';
import {
  deleteAccessInviteAdmin,
  deleteProfileAdmin,
  saveAccessInviteAdmin,
  saveProfileAdmin,
  saveSalonSettings,
} from '../../services/salonService';
import {
  AccessInvite,
  Appointment,
  DayKey,
  NotificationLog,
  PaymentRecord,
  SalonSettings,
  UserProfile,
} from '../../types/salon';
import { formatCurrency } from '../../utils/formatting';

interface ReportsTabProps {
  appointments: Appointment[];
  payments: PaymentRecord[];
  notifications: NotificationLog[];
}

export const ReportsTab: React.FC<ReportsTabProps> = ({
  appointments,
  payments,
  notifications,
}) => {
  const { settings, staff } = useSalon();

  const summary = useMemo(() => {
    const activeApts = appointments.filter((a) => a.status !== 'cancelled');
    const cancelledCount = appointments.filter((a) => a.status === 'cancelled').length;
    const completedCount = appointments.filter((a) => a.status === 'completed').length;
    const grossScheduled = activeApts.reduce((sum, a) => sum + (a.totalAmount || 0), 0);
    const collectedNet = payments.reduce(
      (sum, p) => sum + (p.paymentStatus === 'refunded' ? -p.amount : p.amount),
      0
    );

    const byMethodMap: Record<string, number> = {
      upi: 0,
      cash: 0,
      card: 0,
      online: 0,
      other: 0,
    };
    for (const p of payments) {
      const sign = p.paymentStatus === 'refunded' ? -1 : 1;
      byMethodMap[p.paymentMethod] = (byMethodMap[p.paymentMethod] || 0) + sign * p.amount;
    }

    const byMethod = Object.entries(byMethodMap).map(([method, amount]) => ({
      method: method.toUpperCase(),
      amount,
    }));

    const stylistStats = staff.map((member) => {
      const memberApts = activeApts.filter((a) => a.staffId === member.id);
      const bookedMinutes = memberApts.reduce(
        (sum, a) => sum + Math.max(0, a.endMinutes - a.startMinutes),
        0
      );
      const billedValue = memberApts.reduce((sum, a) => sum + (a.totalAmount || 0), 0);
      const collectedValue = memberApts
        .filter((a) => a.paymentStatus !== 'refunded')
        .reduce((sum, a) => sum + (a.paidAmount || 0), 0);
      return {
        id: member.id,
        name: member.fullName,
        bookings: memberApts.length,
        hoursBooked: (bookedMinutes / 60).toFixed(1),
        billedValue,
        collectedValue,
      };
    });

    return {
      totalBookings: appointments.length,
      activeCount: activeApts.length,
      completedCount,
      cancelledCount,
      grossScheduled,
      collectedNet,
      byMethod,
      stylistStats,
    };
  }, [appointments, payments, staff]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-white">
          Reports &amp; Notification Audit
        </h2>
        <p className="text-xs text-[#A39B95] mt-0.5">
          Financial collections, stylist utilization, and email notification queue status. Cancelled bookings are excluded from revenue totals.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="admin-card rounded-sm p-5">
          <p className="text-xs font-medium text-[#A39B95]">Net Revenue Collected</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-white tabular-nums">
            {formatCurrency(summary.collectedNet, settings.currency)}
          </p>
          <p className="mt-1 text-xs text-[#B7A18D]">Payments minus refunds</p>
        </div>
        <div className="admin-card rounded-sm p-5">
          <p className="text-xs font-medium text-[#A39B95]">Active Booking Value</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-white tabular-nums">
            {formatCurrency(summary.grossScheduled, settings.currency)}
          </p>
          <p className="mt-1 text-xs text-[#D4CBC3]">Excludes cancelled bookings</p>
        </div>
        <div className="admin-card rounded-sm p-5">
          <p className="text-xs font-medium text-[#A39B95]">Completed Visits</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-white tabular-nums">
            {summary.completedCount}
          </p>
          <p className="mt-1 text-xs text-[#8FB99C] tabular-nums">
            Out of {summary.activeCount} active bookings
          </p>
        </div>
        <div className="admin-card rounded-sm p-5 border-[#713B4C]/45">
          <p className="text-xs font-medium text-[#A39B95]">Cancelled Visits</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-white tabular-nums">
            {summary.cancelledCount}
          </p>
          <p className="mt-1 text-xs text-[#D98296] tabular-nums">
            Total recorded: {summary.totalBookings}
          </p>
        </div>
      </div>

      {/* Payment Breakdown + Stylist Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 admin-card rounded-sm p-6">
          <h3 className="text-sm font-semibold text-white mb-1">
            Collections by Payment Method
          </h3>
          <p className="text-xs text-[#A39B95] mb-5">Net totals ({settings.currency})</p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.byMethod}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(183, 161, 141, 0.12)" vertical={false} />
                <XAxis dataKey="method" tick={{ fontSize: 11, fill: '#87807A' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#87807A' }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(183, 161, 141, 0.06)' }}
                  contentStyle={{
                    backgroundColor: '#111113',
                    border: '1px solid rgba(183, 161, 141, 0.28)',
                    borderRadius: '2px',
                    color: '#F4F1EE',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="amount" name={`Collected (${settings.currency})`} fill="#713B4C" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 admin-card rounded-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-[#B7A18D]/15">
            <h3 className="text-sm font-semibold text-white">
              Stylist Utilization &amp; Value
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#1E1E21] text-[#B7A18D] border-b border-[#B7A18D]/18">
                <tr>
                  <th className="py-3.5 px-4 font-medium">Stylist</th>
                  <th className="py-3.5 px-4 font-medium text-right">Bookings</th>
                  <th className="py-3.5 px-4 font-medium text-right">Booked Hours</th>
                  <th className="py-3.5 px-4 font-medium text-right">Scheduled Value</th>
                  <th className="py-3.5 px-4 font-medium text-right">Collected</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#B7A18D]/12">
                {summary.stylistStats.map((st) => (
                  <tr key={st.id} className="hover:bg-[#1E1E21]/70 transition-colors">
                    <td className="py-3.5 px-4 font-medium text-white">{st.name}</td>
                    <td className="py-3.5 px-4 text-right tabular-nums text-[#D4CBC3]">{st.bookings}</td>
                    <td className="py-3.5 px-4 text-right tabular-nums text-[#D4CBC3]">{st.hoursBooked} hrs</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#D4CBC3]">
                      {formatCurrency(st.billedValue, settings.currency)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#B7A18D]">
                      {formatCurrency(st.collectedValue, settings.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Notification Queue Log */}
      <div className="admin-card rounded-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-[#B7A18D]/15 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#B7A18D]" />
              Notification Event Log
            </h3>
            <p className="text-xs text-[#A39B95] mt-0.5">
              Booking confirmations, reschedules, and receipts queued for your email dispatch provider. WhatsApp delivery remains an optional future integration.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#1E1E21] text-[#B7A18D] border-b border-[#B7A18D]/18">
              <tr>
                <th className="py-3.5 px-4 font-medium">Ref</th>
                <th className="py-3.5 px-4 font-medium">Event</th>
                <th className="py-3.5 px-4 font-medium">Recipient</th>
                <th className="py-3.5 px-4 font-medium">Subject &amp; Preview</th>
                <th className="py-3.5 px-4 font-medium">Dispatch Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#B7A18D]/12">
              {notifications.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#A39B95]">
                    Notification events will appear here when bookings or payments are recorded.
                  </td>
                </tr>
              ) : (
                notifications.map((ntf) => (
                  <tr key={ntf.id} className="hover:bg-[#1E1E21]/70 transition-colors">
                    <td className="py-3.5 px-4 font-mono tabular-nums text-[#B7A18D]">{ntf.bookingReference || '—'}</td>
                    <td className="py-3.5 px-4 capitalize text-[#D4CBC3]">{ntf.notificationType.replace(/_/g, ' ')}</td>
                    <td className="py-3.5 px-4 text-[#D4CBC3]">{ntf.recipient}</td>
                    <td className="py-3.5 px-4 max-w-md">
                      <p className="font-medium text-white">{ntf.subject}</p>
                      <p className="text-[#A39B95] truncate">{ntf.bodyPreview}</p>
                    </td>
                    <td className="py-3.5 px-4 text-[#D4CBC3]">
                      {ntf.deliveryStatus === 'pending_provider'
                        ? 'Queued (awaiting email provider)'
                        : 'Logged'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

interface SettingsTabProps {
  profiles: UserProfile[];
  invites: AccessInvite[];
  onReload: () => Promise<void>;
}

const WEEK_DAYS: { key: DayKey; label: string }[] = [
  { key: 'mon', label: 'Monday' },
  { key: 'tue', label: 'Tuesday' },
  { key: 'wed', label: 'Wednesday' },
  { key: 'thu', label: 'Thursday' },
  { key: 'fri', label: 'Friday' },
  { key: 'sat', label: 'Saturday' },
  { key: 'sun', label: 'Sunday' },
];

export const SettingsTab: React.FC<SettingsTabProps> = ({ profiles, invites, onReload }) => {
  const { isOwner, user } = useAuth();
  const { settings, refreshCatalog } = useSalon();
  const [draft, setDraft] = useState<SalonSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<'staff' | 'owner'>('staff');

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      await saveSalonSettings(draft);
      await refreshCatalog(true);
      setSavedMsg('Salon scheduling rules, opening hours, and notification preferences saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddOperator = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedEmail = newEmail.trim().toLowerCase();
    if (!newName.trim() || !normalizedEmail) return;
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      const existingProfile = profiles.find(
        (p) => p.email.trim().toLowerCase() === normalizedEmail
      );
      if (existingProfile) {
        await saveProfileAdmin(
          {
            uid: existingProfile.uid,
            fullName: newName.trim(),
            email: normalizedEmail,
            role: newRole,
            isActive: true,
            inviteId: existingProfile.inviteId,
          },
          false
        );
        setSavedMsg(`Updated portal access for ${normalizedEmail}.`);
      } else {
        await saveAccessInviteAdmin({
          email: normalizedEmail,
          fullName: newName.trim(),
          role: newRole,
          isActive: true,
        });
        setSavedMsg(
          `Access granted for ${normalizedEmail}. They can now open /admin and click "Sign in with Google".`
        );
      }
      setNewName('');
      setNewEmail('');
      await onReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to grant team access.');
    } finally {
      setSaving(false);
    }
  };

  const toggleOperatorActive = async (prof: UserProfile) => {
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      await saveProfileAdmin(
        {
          uid: prof.uid,
          fullName: prof.fullName,
          email: prof.email,
          role: prof.role,
          isActive: !prof.isActive,
          inviteId: prof.inviteId,
        },
        false
      );
      await onReload();
      setSavedMsg(`Updated portal status for ${prof.fullName}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update operator status.');
    } finally {
      setSaving(false);
    }
  };

  const toggleInviteActive = async (inv: AccessInvite) => {
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      await saveAccessInviteAdmin({
        email: inv.email,
        fullName: inv.fullName,
        role: inv.role,
        isActive: !inv.isActive,
      });
      await onReload();
      setSavedMsg(`Updated invite status for ${inv.email}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update invite status.');
    } finally {
      setSaving(false);
    }
  };

  const profileEmails = new Set(profiles.map((p) => p.email.trim().toLowerCase()));
  const pendingInvites = invites.filter(
    (inv) => !profileEmails.has(inv.email.trim().toLowerCase())
  );

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-white">
          Operations &amp; Access Settings
        </h2>
        <p className="text-xs text-[#A39B95] mt-0.5">
          Configure salon opening hours, slot intervals, booking policies, email alerts, and dashboard team permissions.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-sm bg-[#713B4C]/20 border border-[#713B4C]/60 text-xs text-[#F3D7E0]">
          {error}
        </div>
      )}
      {savedMsg && (
        <div className="p-3.5 rounded-sm bg-[#274032]/40 border border-[#456B55] text-xs text-[#CDE6D6]">
          {savedMsg}
        </div>
      )}

      <form onSubmit={handleSaveSettings} className="space-y-6">
        {/* Opening Hours */}
        <div className="admin-card rounded-sm p-6 space-y-4">
          <h3 className="text-sm font-semibold text-white">Salon Opening Hours</h3>
          <div className="space-y-2.5">
            {WEEK_DAYS.map(({ key, label }) => {
              const entry = draft.openingHours[key];
              return (
                <div
                  key={key}
                  className="flex flex-wrap items-center gap-4 text-xs py-2 border-b border-[#B7A18D]/12 last:border-b-0"
                >
                  <label className="w-32 flex items-center gap-2 font-medium text-white">
                    <input
                      type="checkbox"
                      checked={entry.isOpen}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          openingHours: {
                            ...draft.openingHours,
                            [key]: { ...entry, isOpen: e.target.checked },
                          },
                        })
                      }
                    />
                    {label}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      disabled={!entry.isOpen}
                      value={entry.openTime}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          openingHours: {
                            ...draft.openingHours,
                            [key]: { ...entry, openTime: e.target.value },
                          },
                        })
                      }
                      className="px-2.5 py-1.5 rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE] disabled:opacity-40"
                    />
                    <span className="text-[#87807A]">to</span>
                    <input
                      type="time"
                      disabled={!entry.isOpen}
                      value={entry.closeTime}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          openingHours: {
                            ...draft.openingHours,
                            [key]: { ...entry, closeTime: e.target.value },
                          },
                        })
                      }
                      className="px-2.5 py-1.5 rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE] disabled:opacity-40"
                    />
                  </div>
                  {!entry.isOpen && <span className="text-[#87807A]">Closed</span>}
                </div>
              );
            })}
          </div>
        </div>

        {/* Scheduling & Policies */}
        <div className="admin-card rounded-sm p-6 space-y-4">
          <h3 className="text-sm font-semibold text-white">
            Booking Intervals &amp; Policies
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#D4CBC3] mb-1">Timezone</label>
              <input
                type="text"
                value={draft.timezone}
                onChange={(e) => setDraft({ ...draft, timezone: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D4CBC3] mb-1">Currency Code</label>
              <input
                type="text"
                value={draft.currency}
                onChange={(e) => setDraft({ ...draft, currency: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D4CBC3] mb-1">Slot Interval (min)</label>
              <input
                type="number"
                min={5}
                max={120}
                step={5}
                value={draft.slotIntervalMinutes}
                onChange={(e) =>
                  setDraft({ ...draft, slotIntervalMinutes: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D4CBC3] mb-1">Turnover Buffer (min)</label>
              <input
                type="number"
                min={0}
                max={60}
                step={5}
                value={draft.bufferMinutes}
                onChange={(e) => setDraft({ ...draft, bufferMinutes: Number(e.target.value) })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D4CBC3] mb-1">Min Advance Notice (min)</label>
              <input
                type="number"
                min={0}
                max={10080}
                value={draft.minNoticeMinutes}
                onChange={(e) =>
                  setDraft({ ...draft, minNoticeMinutes: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D4CBC3] mb-1">Max Booking Window (days)</label>
              <input
                type="number"
                min={1}
                max={365}
                value={draft.maxAdvanceDays}
                onChange={(e) => setDraft({ ...draft, maxAdvanceDays: Number(e.target.value) })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-medium text-[#D4CBC3] mb-1">Cancellation Policy</label>
              <textarea
                rows={2}
                value={draft.cancellationPolicy}
                onChange={(e) => setDraft({ ...draft, cancellationPolicy: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D4CBC3] mb-1">Rescheduling Policy</label>
              <textarea
                rows={2}
                value={draft.reschedulingPolicy}
                onChange={(e) => setDraft({ ...draft, reschedulingPolicy: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
              />
            </div>
          </div>
        </div>

        {/* Notifications */}
        <div className="admin-card rounded-sm p-6 space-y-4">
          <h3 className="text-sm font-semibold text-white">
            Email &amp; WhatsApp Preferences
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#E5DFDA]">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={draft.notificationPrefs.emailOnNewBooking}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    notificationPrefs: {
                      ...draft.notificationPrefs,
                      emailOnNewBooking: e.target.checked,
                    },
                  })
                }
              />
              Queue email on new online booking
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={draft.notificationPrefs.emailOnConfirm}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    notificationPrefs: {
                      ...draft.notificationPrefs,
                      emailOnConfirm: e.target.checked,
                    },
                  })
                }
              />
              Queue email on confirmation
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={draft.notificationPrefs.emailOnReschedule}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    notificationPrefs: {
                      ...draft.notificationPrefs,
                      emailOnReschedule: e.target.checked,
                    },
                  })
                }
              />
              Queue email on reschedule
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={draft.notificationPrefs.emailOnCancel}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    notificationPrefs: {
                      ...draft.notificationPrefs,
                      emailOnCancel: e.target.checked,
                    },
                  })
                }
              />
              Queue email on cancellation
            </label>
          </div>
          <div className="p-3.5 rounded-sm bg-[#111113] border border-[#B7A18D]/15 text-xs text-[#D4CBC3]">
            <strong className="text-white">WhatsApp Integration (Planned):</strong>{' '}
            {draft.notificationPrefs.whatsappNotice ||
              'WhatsApp Business API provider not yet connected; email notifications remain queued in the event log.'}
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-sm admin-btn-primary text-xs font-semibold cursor-pointer"
            >
              {saving ? 'Saving Settings...' : 'Save Settings'}
            </button>
          </div>
        </div>
      </form>

      {/* Owner-Only RBAC Profiles & Email Invites */}
      {isOwner && (
        <div className="admin-card rounded-sm p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#B7A18D]" />
            <div>
              <h3 className="text-sm font-semibold text-white">
                Admin &amp; Staff Portal Access
              </h3>
              <p className="text-xs text-[#A39B95]">
                Grant portal access using a team member&apos;s Google email. Their account activates automatically when they sign in at /admin.
              </p>
            </div>
          </div>

          <form
            onSubmit={handleAddOperator}
            className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-medium text-[#D4CBC3] mb-1">Full Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Ananya Rao"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D4CBC3] mb-1">Google Email *</label>
              <input
                type="email"
                required
                placeholder="team@gmail.com"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D4CBC3] mb-1">Role</label>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as 'staff' | 'owner')}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
              >
                <option value="staff">Staff</option>
                <option value="owner">Owner</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-sm admin-btn-primary text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Grant Access
            </button>
          </form>

          <div className="divide-y divide-[#B7A18D]/12">
            {profiles.map((prof) => (
              <div
                key={prof.uid}
                className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <p className="font-medium text-white">
                    {prof.fullName}
                    <span className="text-[#B7A18D] font-semibold uppercase ml-2">
                      {prof.role}
                    </span>
                    <span className="text-[#87807A] font-normal ml-2">
                      · {prof.isActive ? 'Active' : 'Disabled'}
                    </span>
                  </p>
                  <p className="text-[#A39B95]">{prof.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={prof.uid === user?.uid || saving}
                    onClick={() => toggleOperatorActive(prof)}
                    className="px-3 py-1.5 rounded-sm bg-[#111113] border border-[#B7A18D]/25 hover:border-[#B7A18D] text-[#E5DFDA] disabled:opacity-40 cursor-pointer"
                  >
                    {prof.isActive ? 'Disable' : 'Enable'}
                  </button>
                  {prof.uid !== user?.uid && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={async () => {
                        setSaving(true);
                        setError(null);
                        try {
                          await deleteProfileAdmin(prof.uid, prof.email);
                          await onReload();
                        } catch (err) {
                          setError(
                            err instanceof Error ? err.message : 'Unable to remove operator.'
                          );
                        } finally {
                          setSaving(false);
                        }
                      }}
                      className="p-1.5 rounded-sm bg-[#713B4C]/18 border border-[#713B4C]/55 text-[#E9BCCB] cursor-pointer"
                      aria-label={`Remove ${prof.fullName}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}

            {pendingInvites.map((inv) => (
              <div
                key={inv.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <p className="font-medium text-white">
                    {inv.fullName}
                    <span className="text-[#B7A18D] font-semibold uppercase ml-2">
                      {inv.role}
                    </span>
                    <span className="text-[#87807A] font-normal ml-2">
                      · {inv.isActive ? 'Invited (awaiting Google sign-in)' : 'Invite paused'}
                    </span>
                  </p>
                  <p className="text-[#A39B95]">{inv.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => toggleInviteActive(inv)}
                    className="px-3 py-1.5 rounded-sm bg-[#111113] border border-[#B7A18D]/25 hover:border-[#B7A18D] text-[#E5DFDA] disabled:opacity-40 cursor-pointer"
                  >
                    {inv.isActive ? 'Pause' : 'Resume'}
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={async () => {
                      setSaving(true);
                      setError(null);
                      try {
                        await deleteAccessInviteAdmin(inv.id);
                        await onReload();
                      } catch (err) {
                        setError(
                          err instanceof Error ? err.message : 'Unable to revoke invite.'
                        );
                      } finally {
                        setSaving(false);
                      }
                    }}
                    className="p-1.5 rounded-sm bg-[#713B4C]/18 border border-[#713B4C]/55 text-[#E9BCCB] cursor-pointer"
                    aria-label={`Revoke invite for ${inv.email}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
