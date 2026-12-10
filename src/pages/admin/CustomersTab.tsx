import React, { useMemo, useState } from 'react';
import { Plus, RefreshCw, Search, X } from 'lucide-react';
import { useSalon } from '../../context/SalonContext';
import { saveCustomerAdmin } from '../../services/salonService';
import { Appointment, CustomerRecord } from '../../types/salon';
import {
  formatCurrency,
  formatMinutesToTime,
  formatReadableDate,
  normalizePhone,
} from '../../utils/formatting';

interface CustomersTabProps {
  customers: CustomerRecord[];
  appointments: Appointment[];
  onReload: () => Promise<void>;
  onSync: () => Promise<void>;
}

export const CustomersTab: React.FC<CustomersTabProps> = ({
  customers,
  appointments,
  onReload,
  onSync,
}) => {
  const { settings } = useSalon();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<CustomerRecord | null>(null);
  const [editing, setEditing] = useState<Partial<CustomerRecord> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.fullName.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q)
    );
  }, [customers, search]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.fullName?.trim() || !editing.phone?.trim()) return;
    setBusy(true);
    try {
      await saveCustomerAdmin(
        {
          id: editing.id || '',
          fullName: editing.fullName.trim(),
          phone: editing.phone.trim(),
          normalizedPhone: normalizePhone(editing.phone),
          email: editing.email?.trim() || '',
          notes: editing.notes?.trim() || '',
          marketingConsent: editing.marketingConsent ?? false,
          totalAppointments: editing.totalAppointments ?? 0,
          totalSpent: editing.totalSpent ?? 0,
          lastAppointmentDate: editing.lastAppointmentDate || '',
        },
        isNew
      );
      setEditing(null);
      await onReload();
    } finally {
      setBusy(false);
    }
  };

  const handleSync = async () => {
    setBusy(true);
    try {
      await onSync();
    } finally {
      setBusy(false);
    }
  };

  const historyForSelected = selected
    ? appointments.filter(
        (a) => normalizePhone(a.customerPhone) === selected.normalizedPhone
      )
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-white">Customers</h2>
          <p className="text-xs text-[#96ABA2] mt-0.5">
            Private directory linked automatically by mobile number to avoid duplicates.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={handleSync}
            className="px-3.5 py-2 rounded-sm border border-[#D4B883]/25 bg-[#0A1612] hover:border-[#D4B883] text-xs font-medium text-[#E2ECE7] hover:text-white inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#D4B883]" />
            Sync from Bookings
          </button>
          <button
            type="button"
            onClick={() => {
              setIsNew(true);
              setEditing({
                id: '',
                fullName: '',
                phone: '',
                email: '',
                notes: '',
                totalAppointments: 0,
                totalSpent: 0,
              });
            }}
            className="px-4 py-2 rounded-sm admin-btn-primary text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Customer
          </button>
        </div>
      </div>

      <div className="relative max-w-sm">
        <Search className="w-3.5 h-3.5 text-[#7C9289] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, phone, email..."
          className="w-full pl-9 pr-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0F1E19] text-[#F4F7F5] placeholder:text-[#7C9289] focus:border-[#D4B883] focus:outline-none"
        />
      </div>

      <div className="admin-card rounded-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#132620] text-[#D4B883] border-b border-[#D4B883]/18">
              <tr>
                <th className="py-3.5 px-4 font-medium">Name</th>
                <th className="py-3.5 px-4 font-medium">Mobile</th>
                <th className="py-3.5 px-4 font-medium">Email</th>
                <th className="py-3.5 px-4 font-medium text-right">Visits</th>
                <th className="py-3.5 px-4 font-medium">Last Visit</th>
                <th className="py-3.5 px-4 font-medium text-right">Total Spend</th>
                <th className="py-3.5 px-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4B883]/12">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#96ABA2]">
                    No customer records found. Click Sync from Bookings or Add Customer.
                  </td>
                </tr>
              ) : (
                filtered.map((cust) => (
                  <tr key={cust.id} className="hover:bg-[#142822]/70 transition-colors">
                    <td className="py-3.5 px-4 font-medium text-white">{cust.fullName}</td>
                    <td className="py-3.5 px-4 tabular-nums text-[#D2DDD7]">{cust.phone}</td>
                    <td className="py-3.5 px-4 text-[#96ABA2]">{cust.email || '—'}</td>
                    <td className="py-3.5 px-4 text-right tabular-nums text-[#D2DDD7]">{cust.totalAppointments}</td>
                    <td className="py-3.5 px-4 tabular-nums text-[#96ABA2]">{cust.lastAppointmentDate || '—'}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-white">
                      {formatCurrency(cust.totalSpent, settings.currency)}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => setSelected(cust)}
                        className="px-2.5 py-1 rounded-sm bg-[#0A1612] border border-[#D4B883]/25 hover:border-[#D4B883] text-[#E2ECE7] hover:text-white cursor-pointer"
                      >
                        History
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsNew(false);
                          setEditing({ ...cust });
                        }}
                        className="px-2.5 py-1 rounded-sm bg-[#0A1612] border border-[#D4B883]/25 hover:border-[#D4B883] text-[#E2ECE7] hover:text-white cursor-pointer"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer History Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-[#07110E]/82 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#0F1E19] rounded-sm border border-[#D4B883]/28 max-w-lg w-full p-6 max-h-[85vh] overflow-y-auto space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-white">{selected.fullName}</h3>
                <p className="text-xs text-[#96ABA2]">
                  {selected.phone} {selected.email ? `· ${selected.email}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-sm hover:bg-white/10 text-[#96ABA2] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {selected.notes && (
              <div className="p-3 rounded-sm bg-[#0A1612] border border-[#D4B883]/18 text-xs text-[#D2DDD7]">
                <strong className="text-white">Internal Notes:</strong> {selected.notes}
              </div>
            )}
            <div className="divide-y divide-[#D4B883]/12">
              {historyForSelected.length === 0 ? (
                <p className="py-4 text-xs text-[#96ABA2]">No appointments linked yet.</p>
              ) : (
                historyForSelected.map((apt) => (
                  <div key={apt.id} className="py-3 text-xs flex justify-between gap-3">
                    <div>
                      <p className="font-medium text-white">
                        {apt.items.map((i) => i.serviceNameSnapshot).join(', ')}
                      </p>
                      <p className="text-[#96ABA2]">
                        {formatReadableDate(apt.dateStr)} · {formatMinutesToTime(apt.startMinutes)} ·{' '}
                        {apt.staffName}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono tabular-nums text-white">
                        {formatCurrency(apt.totalAmount, settings.currency)}
                      </p>
                      <p className="capitalize text-[#D4B883]">{apt.status}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit / Add Customer Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-[#07110E]/82 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-[#0F1E19] rounded-sm border border-[#D4B883]/28 max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">
                {isNew ? 'Add Customer' : 'Edit Customer'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-sm hover:bg-white/10 text-[#96ABA2] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={editing.fullName || ''}
                onChange={(e) => setEditing({ ...editing, fullName: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Mobile *</label>
              <input
                type="tel"
                required
                value={editing.phone || ''}
                onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Email</label>
              <input
                type="email"
                value={editing.email || ''}
                onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D2DDD7] mb-1">Internal Notes</label>
              <textarea
                rows={3}
                value={editing.notes || ''}
                onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
                placeholder="Formula notes, scalp sensitivity, drink preference..."
                className="w-full px-3 py-2 text-xs rounded-sm border border-[#D4B883]/20 bg-[#0B1713] text-[#F4F7F5]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-sm border border-[#D4B883]/25 bg-[#0A1612] text-[#E2ECE7] text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-sm admin-btn-primary text-xs font-medium cursor-pointer"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
