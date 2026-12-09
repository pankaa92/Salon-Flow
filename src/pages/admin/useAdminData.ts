import { useCallback, useEffect, useState } from 'react';
import {
  fetchAccessInvites,
  fetchAllAppointments,
  fetchAllCustomers,
  fetchAllPayments,
  fetchAllStaffLeaves,
  fetchAppointmentEvents,
  fetchNotifications,
  fetchProfiles,
  syncCustomersFromAppointments,
} from '../../services/salonService';
import {
  AccessInvite,
  Appointment,
  AppointmentEvent,
  CustomerRecord,
  NotificationLog,
  PaymentRecord,
  StaffLeave,
  UserProfile,
} from '../../types/salon';

export function useAdminData(enabled: boolean) {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [events, setEvents] = useState<AppointmentEvent[]>([]);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [leaves, setLeaves] = useState<StaffLeave[]>([]);
  const [notifications, setNotifications] = useState<NotificationLog[]>([]);
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [invites, setInvites] = useState<AccessInvite[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    setError(null);
    try {
      const [apts, evts, custs, pays, lvs, notifs, profs, invs] = await Promise.all([
        fetchAllAppointments(),
        fetchAppointmentEvents(),
        fetchAllCustomers(),
        fetchAllPayments(),
        fetchAllStaffLeaves(),
        fetchNotifications(),
        fetchProfiles(),
        fetchAccessInvites(),
      ]);
      setAppointments(apts);
      setEvents(evts);
      setCustomers(custs);
      setPayments(pays);
      setLeaves(lvs);
      setNotifications(notifs);
      setProfiles(profs);
      setInvites(invs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin records.');
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const syncCustomers = useCallback(async () => {
    await syncCustomersFromAppointments(appointments);
    const updated = await fetchAllCustomers();
    setCustomers(updated);
  }, [appointments]);

  return {
    appointments,
    events,
    customers,
    payments,
    leaves,
    notifications,
    profiles,
    invites,
    loading,
    error,
    reload: loadAll,
    syncCustomers,
  };
}
