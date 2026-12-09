import React, { useState } from 'react';
import { Calendar, Pencil, Plus, Trash2, X } from 'lucide-react';
import { SafeImage } from '../../components/common/SafeImage';
import { useSalon } from '../../context/SalonContext';
import {
  deleteStaffLeaveAdmin,
  saveStaffAdmin,
  saveStaffLeaveAdmin,
} from '../../services/salonService';
import { Appointment, DayKey, StaffLeave, StaffMember } from '../../types/salon';
import { formatMinutesToTime, formatReadableDate } from '../../utils/formatting';

interface StaffTabProps {
  leaves: StaffLeave[];
  appointments: Appointment[];
  onReload: () => Promise<void>;
}

const DAYS: { key: DayKey; label: string }[] = [
  { key: 'mon', label: 'Mon' },
  { key: 'tue', label: 'Tue' },
  { key: 'wed', label: 'Wed' },
  { key: 'thu', label: 'Thu' },
  { key: 'fri', label: 'Fri' },
  { key: 'sat', label: 'Sat' },
  { key: 'sun', label: 'Sun' },
];

const DEFAULT_SCHEDULE: StaffMember['schedule'] = {
  mon: { isWorking: false, startTime: '10:00', endTime: '20:00' },
  tue: { isWorking: true, startTime: '10:00', endTime: '20:00' },
  wed: { isWorking: true, startTime: '10:00', endTime: '20:00' },
  thu: { isWorking: true, startTime: '10:00', endTime: '20:00' },
  fri: { isWorking: true, startTime: '10:00', endTime: '20:00' },
  sat: { isWorking: true, startTime: '09:30', endTime: '20:30' },
  sun: { isWorking: true, startTime: '10:00', endTime: '19:00' },
};

export const StaffTab: React.FC<StaffTabProps> = ({ leaves, appointments, onReload }) => {
  const { staff, services, refreshCatalog } = useSalon();
  const [editing, setEditing] = useState<Partial<StaffMember> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [specialisationsInput, setSpecialisationsInput] = useState('');

  const [leaveStaffId, setLeaveStaffId] = useState('');
  const [leaveStart, setLeaveStart] = useState('');
  const [leaveEnd, setLeaveEnd] = useState('');
  const [leaveReason, setLeaveReason] = useState('');

  const [calendarStaff, setCalendarStaff] = useState<StaffMember | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openNewStaff = () => {
    setIsNew(true);
    setSpecialisationsInput('');
    setEditing({
      id: '',
      fullName: '',
      designation: '',
      biography: '',
      experience: '',
      profileImageUrl: '',
      specialisations: [],
      serviceIds: [],
      schedule: DEFAULT_SCHEDULE,
      isActive: true,
      displayOrder: staff.length + 1,
    });
  };

  const openEditStaff = (member: StaffMember) => {
    setIsNew(false);
    setSpecialisationsInput(member.specialisations.join(', '));
    setEditing(JSON.parse(JSON.stringify(member)) as StaffMember);
  };

  const handleSaveStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.fullName?.trim() || !editing.designation?.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const specs = specialisationsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 10);

      await saveStaffAdmin(
        {
          id: editing.id || '',
          fullName: editing.fullName.trim(),
          designation: editing.designation.trim(),
          biography: editing.biography?.trim() || '',
          experience: editing.experience?.trim() || '',
          profileImageUrl: editing.profileImageUrl?.trim() || '',
          specialisations: specs,
          serviceIds: editing.serviceIds || [],
          schedule: editing.schedule || DEFAULT_SCHEDULE,
          isActive: editing.isActive ?? true,
          displayOrder: Number(editing.displayOrder) || 1,
        },
        isNew
      );
      setEditing(null);
      await refreshCatalog(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save stylist.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    const member = staff.find((s) => s.id === leaveStaffId);
    if (!member || !leaveStart || !leaveEnd) return;
    setBusy(true);
    setError(null);
    try {
      await saveStaffLeaveAdmin({
        staffId: member.id,
        staffName: member.fullName,
        startDate: leaveStart,
        endDate: leaveEnd,
        reason: leaveReason.trim(),
        status: 'approved',
      });
      setLeaveStart('');
      setLeaveEnd('');
      setLeaveReason('');
      await Promise.all([onReload(), refreshCatalog(true)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add holiday/leave.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteLeave = async (id: string) => {
    setBusy(true);
    try {
      await deleteStaffLeaveAdmin(id);
      await Promise.all([onReload(), refreshCatalog(true)]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-white">
            Staff &amp; Schedules
          </h2>
          <p className="text-xs text-[#A39B95] mt-0.5">
            Manage stylist profiles, assigned services, weekly hours, and approved holidays.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewStaff}
          className="px-4 py-2 rounded-sm admin-btn-primary text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Staff Member
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-sm bg-[#713B4C]/20 border border-[#713B4C]/60 text-xs text-[#F3D7E0]">
          {error}
        </div>
      )}

      {/* Staff Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {staff.map((member) => (
          <div
            key={member.id}
            className="admin-card rounded-sm p-5 flex items-start gap-4"
          >
            <div className="w-14 h-14 rounded-sm overflow-hidden bg-[#111113] border border-[#B7A18D]/20 shrink-0">
              <SafeImage
                src={member.profileImageUrl}
                alt={member.fullName}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-white">{member.fullName}</h3>
                  <p className="text-xs font-medium text-[#B7A18D]">{member.designation}</p>
                </div>
                <span className={`text-[11px] font-medium ${member.isActive ? 'text-[#8FB99C]' : 'text-[#87807A]'}`}>
                  {member.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              <p className="text-xs text-[#A39B95] mt-2">
                {member.serviceIds.length} services assigned ·{' '}
                {DAYS.filter((d) => member.schedule?.[d.key]?.isWorking)
                  .map((d) => d.label)
                  .join(', ')}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openEditStaff(member)}
                  className="px-3 py-1.5 rounded-sm bg-[#111113] border border-[#B7A18D]/25 hover:border-[#B7A18D] text-xs font-medium text-[#E5DFDA] hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Pencil className="w-3 h-3" /> Edit Profile &amp; Hours
                </button>
                <button
                  type="button"
                  onClick={() => setCalendarStaff(member)}
                  className="px-3 py-1.5 rounded-sm bg-[#111113] border border-[#B7A18D]/25 hover:border-[#B7A18D] text-xs font-medium text-[#E5DFDA] hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Calendar className="w-3 h-3" /> Calendar
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Holidays & Leave Management */}
      <div className="admin-card rounded-sm p-6 space-y-4">
        <h3 className="text-sm font-semibold text-white">Holidays &amp; Approved Leave</h3>
        <form onSubmit={handleAddLeave} className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
          <div>
            <label className="block text-xs font-medium text-[#D4CBC3] mb-1">Stylist *</label>
            <select
              required
              value={leaveStaffId}
              onChange={(e) => setLeaveStaffId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
            >
              <option value="">Select stylist</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#D4CBC3] mb-1">Start Date *</label>
            <input
              type="date"
              required
              value={leaveStart}
              onChange={(e) => setLeaveStart(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#D4CBC3] mb-1">End Date *</label>
            <input
              type="date"
              required
              value={leaveEnd}
              onChange={(e) => setLeaveEnd(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#D4CBC3] mb-1">Reason</label>
            <input
              type="text"
              value={leaveReason}
              onChange={(e) => setLeaveReason(e.target.value)}
              placeholder="Annual leave"
              className="w-full px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="px-4 py-2 rounded-sm admin-btn-primary text-xs font-medium cursor-pointer"
          >
            Block Dates
          </button>
        </form>

        {leaves.length > 0 && (
          <div className="divide-y divide-[#B7A18D]/12 pt-2">
            {leaves.map((lv) => (
              <div key={lv.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-medium text-white">{lv.staffName}</span>
                  <span className="text-[#A39B95] ml-2 tabular-nums">
                    {lv.startDate} to {lv.endDate}
                  </span>
                  {lv.reason && <span className="text-[#A39B95] ml-2">· {lv.reason}</span>}
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteLeave(lv.id)}
                  className="text-[#D98296] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Staff Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-[#090909]/80 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveStaff}
            className="bg-[#171719] rounded-sm border border-[#B7A18D]/25 max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">
                {isNew ? 'Add Staff Member' : `Edit ${editing.fullName}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-sm hover:bg-white/10 text-[#A39B95] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#D4CBC3] mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={editing.fullName || ''}
                  onChange={(e) => setEditing({ ...editing, fullName: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D4CBC3] mb-1">Designation *</label>
                <input
                  type="text"
                  required
                  value={editing.designation || ''}
                  onChange={(e) => setEditing({ ...editing, designation: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D4CBC3] mb-1">Experience</label>
                <input
                  type="text"
                  value={editing.experience || ''}
                  onChange={(e) => setEditing({ ...editing, experience: e.target.value })}
                  placeholder="e.g., 7 years"
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#D4CBC3] mb-1">Profile Image URL</label>
                <input
                  type="text"
                  value={editing.profileImageUrl || ''}
                  onChange={(e) => setEditing({ ...editing, profileImageUrl: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D4CBC3] mb-1">
                Specialisations (comma separated)
              </label>
              <input
                type="text"
                value={specialisationsInput}
                onChange={(e) => setSpecialisationsInput(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D4CBC3] mb-1">Biography</label>
              <textarea
                rows={2}
                value={editing.biography || ''}
                onChange={(e) => setEditing({ ...editing, biography: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#B7A18D]/20 bg-[#0E0E10] text-[#F4F1EE]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D4CBC3] mb-1.5">Assigned Services</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-36 overflow-y-auto border border-[#B7A18D]/20 bg-[#0E0E10] rounded-sm p-2.5">
                {services.map((s) => (
                  <label key={s.id} className="flex items-center gap-2 text-xs text-[#E5DFDA]">
                    <input
                      type="checkbox"
                      checked={(editing.serviceIds || []).includes(s.id)}
                      onChange={(e) => {
                        const prev = editing.serviceIds || [];
                        setEditing({
                          ...editing,
                          serviceIds: e.target.checked
                            ? [...prev, s.id]
                            : prev.filter((id) => id !== s.id),
                        });
                      }}
                    />
                    <span className="truncate">{s.name}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D4CBC3] mb-1.5">Weekly Working Hours</label>
              <div className="space-y-2 border border-[#B7A18D]/20 bg-[#0E0E10] rounded-sm p-3">
                {DAYS.map(({ key, label }) => {
                  const row = editing.schedule?.[key] || DEFAULT_SCHEDULE[key];
                  return (
                    <div key={key} className="flex items-center gap-3 text-xs text-[#E5DFDA]">
                      <label className="w-20 flex items-center gap-2 font-medium">
                        <input
                          type="checkbox"
                          checked={row.isWorking}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              schedule: {
                                ...(editing.schedule || DEFAULT_SCHEDULE),
                                [key]: { ...row, isWorking: e.target.checked },
                              },
                            })
                          }
                        />
                        {label}
                      </label>
                      <input
                        type="time"
                        disabled={!row.isWorking}
                        value={row.startTime}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            schedule: {
                              ...(editing.schedule || DEFAULT_SCHEDULE),
                              [key]: { ...row, startTime: e.target.value },
                            },
                          })
                        }
                        className="px-2 py-1 rounded-sm border border-[#B7A18D]/20 bg-[#171719] text-[#F4F1EE] disabled:opacity-40"
                      />
                      <span className="text-[#87807A]">to</span>
                      <input
                        type="time"
                        disabled={!row.isWorking}
                        value={row.endTime}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            schedule: {
                              ...(editing.schedule || DEFAULT_SCHEDULE),
                              [key]: { ...row, endTime: e.target.value },
                            },
                          })
                        }
                        className="px-2 py-1 rounded-sm border border-[#B7A18D]/20 bg-[#171719] text-[#F4F1EE] disabled:opacity-40"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-[#E5DFDA]">
              <input
                type="checkbox"
                checked={editing.isActive ?? true}
                onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
              />
              Active for Public Booking
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-sm border border-[#B7A18D]/25 bg-[#111113] text-[#E5DFDA] text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-sm admin-btn-primary text-xs font-medium cursor-pointer"
              >
                {busy ? 'Saving...' : 'Save Stylist'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Staff-Specific Calendar Modal */}
      {calendarStaff && (
        <div className="fixed inset-0 z-50 bg-[#090909]/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#171719] rounded-sm border border-[#B7A18D]/25 max-w-lg w-full p-6 max-h-[85vh] overflow-y-auto space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">
                {calendarStaff.fullName} — Appointments
              </h3>
              <button
                type="button"
                onClick={() => setCalendarStaff(null)}
                className="p-1.5 rounded-sm hover:bg-white/10 text-[#A39B95] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="divide-y divide-[#B7A18D]/12">
              {appointments.filter((a) => a.staffId === calendarStaff.id).length === 0 ? (
                <p className="py-6 text-xs text-[#A39B95]">
                  No appointments scheduled for this stylist yet.
                </p>
              ) : (
                appointments
                  .filter((a) => a.staffId === calendarStaff.id)
                  .map((apt) => (
                    <div key={apt.id} className="py-3 text-xs flex justify-between gap-3">
                      <div>
                        <p className="font-medium text-white">
                          {apt.customerName}{' '}
                          <span className="font-mono text-[#B7A18D]">({apt.bookingReference})</span>
                        </p>
                        <p className="text-[#A39B95]">
                          {formatReadableDate(apt.dateStr)} ·{' '}
                          {formatMinutesToTime(apt.startMinutes)}
                        </p>
                      </div>
                      <span className="capitalize font-medium text-[#D4CBC3]">{apt.status}</span>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
