import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_GALLERY,
  DEFAULT_OFFERS,
  DEFAULT_SALON_SETTINGS,
  DEFAULT_SERVICES,
  DEFAULT_STAFF,
  DEFAULT_TESTIMONIALS,
} from '../data/defaultSalonData';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  AccessInvite,
  Appointment,
  AppointmentEvent,
  AppointmentServiceSnapshot,
  AppointmentStatus,
  CustomerRecord,
  GalleryItem,
  NotificationLog,
  OfferItem,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  SalonSettings,
  ServiceCategory,
  ServiceItem,
  SlotLock,
  StaffBlock,
  StaffLeave,
  StaffMember,
  TestimonialItem,
  UserProfile,
} from '../types/salon';
import {
  formatMinutesToTime,
  formatReadableDate,
  generateBookingReference,
  normalizePhone,
} from '../utils/formatting';
import { getLockBuckets, LOCK_BUCKET_MINUTES } from './availabilityService';

export interface PublicCatalogData {
  settings: SalonSettings;
  categories: ServiceCategory[];
  services: ServiceItem[];
  staff: StaffMember[];
  staffBlocks: StaffBlock[];
  offers: OfferItem[];
  gallery: GalleryItem[];
  testimonials: TestimonialItem[];
  isInitializedInFirestore: boolean;
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export async function fetchPublicCatalog(includeInactive = false): Promise<PublicCatalogData> {
  try {
    const settingsSnap = await getDoc(doc(db, 'salon_settings', 'main'));
    if (!settingsSnap.exists()) {
      return {
        settings: DEFAULT_SALON_SETTINGS,
        categories: DEFAULT_CATEGORIES,
        services: DEFAULT_SERVICES,
        staff: DEFAULT_STAFF,
        staffBlocks: [],
        offers: DEFAULT_OFFERS,
        gallery: DEFAULT_GALLERY,
        testimonials: DEFAULT_TESTIMONIALS,
        isInitializedInFirestore: false,
      };
    }

    const rawSettings = settingsSnap.data() as Partial<SalonSettings>;
    const settings: SalonSettings = {
      ...DEFAULT_SALON_SETTINGS,
      ...rawSettings,
      heroHeadline:
        rawSettings.heroHeadline === 'Discover Your Best Look.' || !rawSettings.heroHeadline
          ? DEFAULT_SALON_SETTINGS.heroHeadline
          : rawSettings.heroHeadline,
      heroDescription:
        rawSettings.heroDescription ===
          'Experience exceptional hair, skin and beauty services delivered by professionals who understand your style.' ||
        !rawSettings.heroDescription
          ? DEFAULT_SALON_SETTINGS.heroDescription
          : rawSettings.heroDescription,
      heroImageUrl:
        rawSettings.heroImageUrl === '/src/assets/images/hero_salon_interior_1796794935327.jpg' ||
        !rawSettings.heroImageUrl
          ? DEFAULT_SALON_SETTINGS.heroImageUrl
          : rawSettings.heroImageUrl,
      aboutTitle:
        rawSettings.aboutTitle === 'Crafted around calm luxury and enduring technique.' ||
        !rawSettings.aboutTitle
          ? DEFAULT_SALON_SETTINGS.aboutTitle
          : rawSettings.aboutTitle,
    };

    const catQ = includeInactive
      ? query(collection(db, 'service_categories'), limit(50))
      : query(collection(db, 'service_categories'), where('isActive', '==', true), limit(50));
    const srvQ = includeInactive
      ? query(collection(db, 'services'), limit(100))
      : query(collection(db, 'services'), where('isActive', '==', true), limit(100));
    const stfQ = includeInactive
      ? query(collection(db, 'staff'), limit(50))
      : query(collection(db, 'staff'), where('isActive', '==', true), limit(50));
    const blkQ = includeInactive
      ? query(collection(db, 'staff_blocks'), limit(100))
      : query(collection(db, 'staff_blocks'), where('isActive', '==', true), limit(100));
    const offQ = includeInactive
      ? query(collection(db, 'offers'), limit(50))
      : query(collection(db, 'offers'), where('isActive', '==', true), limit(50));
    const galQ = includeInactive
      ? query(collection(db, 'gallery'), limit(100))
      : query(collection(db, 'gallery'), where('isActive', '==', true), limit(100));
    const tesQ = includeInactive
      ? query(collection(db, 'testimonials'), limit(50))
      : query(collection(db, 'testimonials'), where('isActive', '==', true), limit(50));

    const [catSnap, srvSnap, stfSnap, blkSnap, offSnap, galSnap, tesSnap] = await Promise.all([
      getDocs(catQ),
      getDocs(srvQ),
      getDocs(stfQ),
      getDocs(blkQ),
      getDocs(offQ),
      getDocs(galQ),
      getDocs(tesQ),
    ]);

    const sortByOrder = <T extends { displayOrder?: number }>(arr: T[]) =>
      [...arr].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));

    return {
      settings,
      categories: sortByOrder(
        catSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceCategory, 'id'>) }))
      ),
      services: sortByOrder(
        srvSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceItem, 'id'>) }))
      ),
      staff: sortByOrder(
        stfSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StaffMember, 'id'>) }))
      ),
      staffBlocks: blkSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StaffBlock, 'id'>) })),
      offers: sortByOrder(
        offSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OfferItem, 'id'>) }))
      ),
      gallery: sortByOrder(
        galSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GalleryItem, 'id'>) }))
      ),
      testimonials: sortByOrder(
        tesSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TestimonialItem, 'id'>) }))
      ),
      isInitializedInFirestore: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'salon_settings/main');
  }
}

export async function fetchSlotLocksForDate(dateStr: string): Promise<SlotLock[]> {
  try {
    const q = query(collection(db, 'slot_locks'), where('dateStr', '==', dateStr), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SlotLock, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'slot_locks');
  }
}

export async function initializeSampleSalonData(): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'salon_settings', 'main'), {
      ...DEFAULT_SALON_SETTINGS,
      updatedAt: serverTimestamp(),
    });

    for (const cat of DEFAULT_CATEGORIES) {
      const { id, ...rest } = cat;
      batch.set(doc(db, 'service_categories', id), {
        ...rest,
        updatedAt: serverTimestamp(),
      });
    }

    for (const srv of DEFAULT_SERVICES) {
      const { id, ...rest } = srv;
      batch.set(doc(db, 'services', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const member of DEFAULT_STAFF) {
      const { id, ...rest } = member;
      batch.set(doc(db, 'staff', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const off of DEFAULT_OFFERS) {
      const { id, ...rest } = off;
      batch.set(doc(db, 'offers', id), {
        ...rest,
        updatedAt: serverTimestamp(),
      });
    }

    for (const gal of DEFAULT_GALLERY) {
      const { id, ...rest } = gal;
      batch.set(doc(db, 'gallery', id), {
        ...rest,
        createdAt: serverTimestamp(),
      });
    }

    for (const tes of DEFAULT_TESTIMONIALS) {
      const { id, ...rest } = tes;
      batch.set(doc(db, 'testimonials', id), {
        ...rest,
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'salon_settings/main');
  }
}

export async function createPublicBooking(params: {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  specialRequests: string;
  selectedServices: ServiceItem[];
  candidateStaff: StaffMember[];
  dateStr: string;
  startMinutes: number;
  bufferMinutes: number;
}): Promise<Appointment> {
  const {
    customerName,
    customerPhone,
    customerEmail,
    specialRequests,
    selectedServices,
    candidateStaff,
    dateStr,
    startMinutes,
    bufferMinutes,
  } = params;

  const totalDuration = selectedServices.reduce((s, item) => s + item.durationMinutes, 0);
  const totalAmount = selectedServices.reduce(
    (s, item) => s + (item.discountedPrice ?? item.price),
    0
  );
  const endMinutes = startMinutes + totalDuration;

  const items: AppointmentServiceSnapshot[] = selectedServices.map((s) => ({
    serviceId: s.id,
    serviceNameSnapshot: s.name,
    priceSnapshot: s.discountedPrice ?? s.price,
    durationSnapshot: s.durationMinutes,
  }));

  const buckets = getLockBuckets(startMinutes, endMinutes, bufferMinutes);

  // Try each candidate staff member atomically inside a Firestore transaction
  for (const staffMember of candidateStaff) {
    const appointmentId = makeDocId('apt');
    const bookingReference = generateBookingReference();
    const notifId = makeDocId('ntf');

    try {
      await runTransaction(db, async (tx) => {
        const lockRefs = buckets.map((bucket) =>
          doc(db, 'slot_locks', `${staffMember.id}_${dateStr}_${bucket}`)
        );
        const lockSnaps = await Promise.all(lockRefs.map((ref) => tx.get(ref)));
        if (lockSnaps.some((s) => s.exists())) {
          throw new Error('SLOT_CONFLICT');
        }

        const staffSnap = await tx.get(doc(db, 'staff', staffMember.id));
        if (!staffSnap.exists() || staffSnap.data()?.isActive !== true) {
          throw new Error('STAFF_UNAVAILABLE');
        }

        for (let i = 0; i < buckets.length; i += 1) {
          const bucketStart = buckets[i];
          tx.set(lockRefs[i], {
            staffId: staffMember.id,
            dateStr,
            startMinutes: bucketStart,
            endMinutes: Math.min(1440, bucketStart + LOCK_BUCKET_MINUTES),
            appointmentId,
            createdAt: serverTimestamp(),
          });
        }

        const appointmentPayload = {
          bookingReference,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerEmail: customerEmail.trim(),
          staffId: staffMember.id,
          staffName: staffMember.fullName,
          dateStr,
          startMinutes,
          endMinutes,
          status: 'pending' as AppointmentStatus,
          totalAmount,
          paidAmount: 0,
          paymentStatus: 'unpaid' as PaymentStatus,
          specialRequests: specialRequests.trim(),
          items,
          source: 'online' as const,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        tx.set(doc(db, 'appointments', appointmentId), appointmentPayload);

        const recipient = customerEmail.trim() || customerPhone.trim();
        tx.set(doc(db, 'notifications', notifId), {
          appointmentId,
          bookingReference,
          notificationType: 'new_booking',
          channel: 'email',
          recipient,
          subject: `Booking Request Received (${bookingReference})`,
          bodyPreview: `${customerName.trim()} requested ${items.map((x) => x.serviceNameSnapshot).join(', ')} with ${staffMember.fullName} on ${formatReadableDate(dateStr)} at ${formatMinutesToTime(startMinutes)}.`,
          deliveryStatus: 'pending_provider',
          createdAt: serverTimestamp(),
        });
      });

      return {
        id: appointmentId,
        bookingReference,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim(),
        staffId: staffMember.id,
        staffName: staffMember.fullName,
        dateStr,
        startMinutes,
        endMinutes,
        status: 'pending',
        totalAmount,
        paidAmount: 0,
        paymentStatus: 'unpaid',
        specialRequests: specialRequests.trim(),
        items,
        source: 'online',
      };
    } catch (err) {
      if (err instanceof Error && (err.message === 'SLOT_CONFLICT' || err.message === 'STAFF_UNAVAILABLE')) {
        continue;
      }
      handleFirestoreError(err, OperationType.WRITE, 'appointments');
    }
  }

  throw new Error(
    'This time slot was just reserved by another guest. Please select another available time.'
  );
}

// --- Admin Services ---

export async function saveSalonSettings(settings: SalonSettings): Promise<void> {
  try {
    await setDoc(doc(db, 'salon_settings', 'main'), {
      ...settings,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'salon_settings/main');
  }
}

export async function fetchAllAppointments(): Promise<Appointment[]> {
  try {
    const q = query(collection(db, 'appointments'), orderBy('dateStr', 'desc'), limit(250));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Appointment, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'appointments');
  }
}

export async function fetchAppointmentEvents(appointmentId?: string): Promise<AppointmentEvent[]> {
  try {
    const q = appointmentId
      ? query(
          collection(db, 'appointment_events'),
          where('appointmentId', '==', appointmentId),
          limit(50)
        )
      : query(collection(db, 'appointment_events'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AppointmentEvent, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'appointment_events');
  }
}

export async function fetchAllCustomers(): Promise<CustomerRecord[]> {
  try {
    const q = query(collection(db, 'customers'), orderBy('updatedAt', 'desc'), limit(250));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CustomerRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'customers');
  }
}

export async function fetchAllPayments(): Promise<PaymentRecord[]> {
  try {
    const q = query(collection(db, 'payments'), orderBy('createdAt', 'desc'), limit(250));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'payments');
  }
}

export async function fetchAllStaffLeaves(): Promise<StaffLeave[]> {
  try {
    const q = query(collection(db, 'staff_leaves'), orderBy('startDate', 'desc'), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StaffLeave, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'staff_leaves');
  }
}

export async function fetchNotifications(): Promise<NotificationLog[]> {
  try {
    const q = query(collection(db, 'notifications'), orderBy('createdAt', 'desc'), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationLog, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'notifications');
  }
}

export async function fetchProfiles(): Promise<UserProfile[]> {
  try {
    const q = query(collection(db, 'profiles'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'profiles');
  }
}

export async function upsertCustomerFromAppointment(apt: Appointment): Promise<string> {
  const norm = normalizePhone(apt.customerPhone) || apt.customerPhone.replace(/\W/g, '');
  const custId = `cust_${norm}`;
  try {
    const ref = doc(db, 'customers', custId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        fullName: apt.customerName,
        phone: apt.customerPhone,
        normalizedPhone: norm,
        email: apt.customerEmail || '',
        notes: '',
        marketingConsent: false,
        totalAppointments: 1,
        totalSpent: apt.paidAmount || 0,
        lastAppointmentDate: apt.dateStr,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existing = snap.data() as CustomerRecord;
      await updateDoc(ref, {
        fullName: apt.customerName || existing.fullName,
        email: apt.customerEmail || existing.email || '',
        lastAppointmentDate:
          !existing.lastAppointmentDate || apt.dateStr > existing.lastAppointmentDate
            ? apt.dateStr
            : existing.lastAppointmentDate,
        updatedAt: serverTimestamp(),
      });
    }
    return custId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `customers/${custId}`);
  }
}

export async function syncCustomersFromAppointments(appointments: Appointment[]): Promise<void> {
  const grouped: Record<string, Appointment[]> = {};
  for (const apt of appointments) {
    const norm = normalizePhone(apt.customerPhone);
    if (!norm) continue;
    if (!grouped[norm]) grouped[norm] = [];
    grouped[norm].push(apt);
  }

  for (const [norm, list] of Object.entries(grouped)) {
    const custId = `cust_${norm}`;
    const ref = doc(db, 'customers', custId);
    const snap = await getDoc(ref);
    const latest = [...list].sort((a, b) => b.dateStr.localeCompare(a.dateStr))[0];
    const validCount = list.filter((a) => a.status !== 'cancelled').length;
    const totalSpent = list
      .filter((a) => a.paymentStatus !== 'refunded')
      .reduce((s, a) => s + (a.paidAmount || 0), 0);

    if (!snap.exists()) {
      await setDoc(ref, {
        fullName: latest.customerName,
        phone: latest.customerPhone,
        normalizedPhone: norm,
        email: latest.customerEmail || '',
        notes: '',
        marketingConsent: false,
        totalAppointments: validCount,
        totalSpent,
        lastAppointmentDate: latest.dateStr,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        totalAppointments: validCount,
        totalSpent,
        lastAppointmentDate: latest.dateStr,
        updatedAt: serverTimestamp(),
      });
    }
  }
}

export async function releaseSlotLocksForAppointment(
  appointment: Appointment,
  bufferMinutes: number
): Promise<void> {
  const buckets = getLockBuckets(appointment.startMinutes, appointment.endMinutes, bufferMinutes);
  const batch = writeBatch(db);
  for (const bucket of buckets) {
    const lockRef = doc(db, 'slot_locks', `${appointment.staffId}_${appointment.dateStr}_${bucket}`);
    batch.delete(lockRef);
  }
  await batch.commit();
}

export async function updateAppointmentStatusAdmin(params: {
  appointment: Appointment;
  newStatus: AppointmentStatus;
  actorEmail: string;
  bufferMinutes: number;
  note?: string;
}): Promise<void> {
  const { appointment, newStatus, actorEmail, bufferMinutes, note } = params;
  try {
    const aptRef = doc(db, 'appointments', appointment.id);
    const custId = await upsertCustomerFromAppointment(appointment);

    await updateDoc(aptRef, {
      status: newStatus,
      customerId: custId,
      updatedAt: serverTimestamp(),
    });

    if (newStatus === 'cancelled' || newStatus === 'no_show') {
      await releaseSlotLocksForAppointment(appointment, bufferMinutes);
    }

    await setDoc(doc(db, 'appointment_events', makeDocId('evt')), {
      appointmentId: appointment.id,
      bookingReference: appointment.bookingReference,
      actorEmail,
      eventType: `status_${newStatus}`,
      summary: note || `Status changed from ${appointment.status} to ${newStatus}.`,
      createdAt: serverTimestamp(),
    });

    if (newStatus === 'confirmed' || newStatus === 'cancelled') {
      const recipient = appointment.customerEmail || appointment.customerPhone;
      await setDoc(doc(db, 'notifications', makeDocId('ntf')), {
        appointmentId: appointment.id,
        bookingReference: appointment.bookingReference,
        notificationType: newStatus === 'confirmed' ? 'booking_confirmed' : 'booking_cancelled',
        channel: 'email',
        recipient,
        subject:
          newStatus === 'confirmed'
            ? `Appointment Confirmed (${appointment.bookingReference})`
            : `Appointment Cancelled (${appointment.bookingReference})`,
        bodyPreview: `${appointment.customerName}: ${appointment.items.map((x) => x.serviceNameSnapshot).join(', ')} on ${formatReadableDate(appointment.dateStr)} at ${formatMinutesToTime(appointment.startMinutes)} (${newStatus}).`,
        deliveryStatus: 'pending_provider',
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `appointments/${appointment.id}`);
  }
}

export async function rescheduleAppointmentAdmin(params: {
  appointment: Appointment;
  newStaff: StaffMember;
  newDateStr: string;
  newStartMinutes: number;
  bufferMinutes: number;
  actorEmail: string;
}): Promise<void> {
  const { appointment, newStaff, newDateStr, newStartMinutes, bufferMinutes, actorEmail } = params;
  const duration = appointment.endMinutes - appointment.startMinutes;
  const newEndMinutes = newStartMinutes + duration;

  const oldBuckets = getLockBuckets(appointment.startMinutes, appointment.endMinutes, bufferMinutes);
  const newBuckets = getLockBuckets(newStartMinutes, newEndMinutes, bufferMinutes);

  const oldLockSet = new Set(
    oldBuckets.map((b) => `${appointment.staffId}_${appointment.dateStr}_${b}`)
  );

  try {
    await runTransaction(db, async (tx) => {
      const locksToCreate = newBuckets
        .map((b) => ({
          bucket: b,
          id: `${newStaff.id}_${newDateStr}_${b}`,
        }))
        .filter((item) => !oldLockSet.has(item.id));

      const snaps = await Promise.all(
        locksToCreate.map((item) => tx.get(doc(db, 'slot_locks', item.id)))
      );
      if (snaps.some((s) => s.exists())) {
        throw new Error('The selected new slot conflicts with another appointment.');
      }

      // Delete old locks not reused
      const newLockSet = new Set(newBuckets.map((b) => `${newStaff.id}_${newDateStr}_${b}`));
      for (const b of oldBuckets) {
        const oldId = `${appointment.staffId}_${appointment.dateStr}_${b}`;
        if (!newLockSet.has(oldId)) {
          tx.delete(doc(db, 'slot_locks', oldId));
        }
      }

      // Create new locks
      for (const item of locksToCreate) {
        tx.set(doc(db, 'slot_locks', item.id), {
          staffId: newStaff.id,
          dateStr: newDateStr,
          startMinutes: item.bucket,
          endMinutes: Math.min(1440, item.bucket + LOCK_BUCKET_MINUTES),
          appointmentId: appointment.id,
          createdAt: serverTimestamp(),
        });
      }

      tx.update(doc(db, 'appointments', appointment.id), {
        staffId: newStaff.id,
        staffName: newStaff.fullName,
        dateStr: newDateStr,
        startMinutes: newStartMinutes,
        endMinutes: newEndMinutes,
        status: appointment.status === 'cancelled' ? 'confirmed' : appointment.status,
        updatedAt: serverTimestamp(),
      });

      tx.set(doc(db, 'appointment_events', makeDocId('evt')), {
        appointmentId: appointment.id,
        bookingReference: appointment.bookingReference,
        actorEmail,
        eventType: 'rescheduled',
        summary: `Rescheduled to ${formatReadableDate(newDateStr)} at ${formatMinutesToTime(newStartMinutes)} with ${newStaff.fullName}.`,
        createdAt: serverTimestamp(),
      });

      tx.set(doc(db, 'notifications', makeDocId('ntf')), {
        appointmentId: appointment.id,
        bookingReference: appointment.bookingReference,
        notificationType: 'booking_rescheduled',
        channel: 'email',
        recipient: appointment.customerEmail || appointment.customerPhone,
        subject: `Appointment Rescheduled (${appointment.bookingReference})`,
        bodyPreview: `Updated time: ${formatReadableDate(newDateStr)} at ${formatMinutesToTime(newStartMinutes)} with ${newStaff.fullName}.`,
        deliveryStatus: 'pending_provider',
        createdAt: serverTimestamp(),
      });
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('conflicts')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `appointments/${appointment.id}`);
  }
}

export async function createWalkInAppointmentAdmin(params: {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  specialRequests: string;
  services: ServiceItem[];
  staffMember: StaffMember;
  dateStr: string;
  startMinutes: number;
  bufferMinutes: number;
  actorEmail: string;
}): Promise<Appointment> {
  const {
    customerName,
    customerPhone,
    customerEmail,
    specialRequests,
    services,
    staffMember,
    dateStr,
    startMinutes,
    bufferMinutes,
    actorEmail,
  } = params;

  const duration = services.reduce((s, item) => s + item.durationMinutes, 0);
  const totalAmount = services.reduce((s, item) => s + (item.discountedPrice ?? item.price), 0);
  const endMinutes = startMinutes + duration;
  const items: AppointmentServiceSnapshot[] = services.map((s) => ({
    serviceId: s.id,
    serviceNameSnapshot: s.name,
    priceSnapshot: s.discountedPrice ?? s.price,
    durationSnapshot: s.durationMinutes,
  }));

  const appointmentId = makeDocId('apt');
  const bookingReference = generateBookingReference();
  const buckets = getLockBuckets(startMinutes, endMinutes, bufferMinutes);

  try {
    await runTransaction(db, async (tx) => {
      const lockRefs = buckets.map((b) =>
        doc(db, 'slot_locks', `${staffMember.id}_${dateStr}_${b}`)
      );
      const snaps = await Promise.all(lockRefs.map((ref) => tx.get(ref)));
      if (snaps.some((s) => s.exists())) {
        throw new Error('This stylist already has a booking overlapping that time.');
      }

      for (let i = 0; i < buckets.length; i += 1) {
        tx.set(lockRefs[i], {
          staffId: staffMember.id,
          dateStr,
          startMinutes: buckets[i],
          endMinutes: Math.min(1440, buckets[i] + LOCK_BUCKET_MINUTES),
          appointmentId,
          createdAt: serverTimestamp(),
        });
      }

      tx.set(doc(db, 'appointments', appointmentId), {
        bookingReference,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim(),
        staffId: staffMember.id,
        staffName: staffMember.fullName,
        dateStr,
        startMinutes,
        endMinutes,
        status: 'confirmed',
        totalAmount,
        paidAmount: 0,
        paymentStatus: 'unpaid',
        specialRequests: specialRequests.trim(),
        items,
        source: 'walk_in',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      tx.set(doc(db, 'appointment_events', makeDocId('evt')), {
        appointmentId,
        bookingReference,
        actorEmail,
        eventType: 'walk_in_created',
        summary: `Walk-in appointment created with ${staffMember.fullName}.`,
        createdAt: serverTimestamp(),
      });
    });

    const created: Appointment = {
      id: appointmentId,
      bookingReference,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: customerEmail.trim(),
      staffId: staffMember.id,
      staffName: staffMember.fullName,
      dateStr,
      startMinutes,
      endMinutes,
      status: 'confirmed',
      totalAmount,
      paidAmount: 0,
      paymentStatus: 'unpaid',
      specialRequests: specialRequests.trim(),
      items,
      source: 'walk_in',
    };
    await upsertCustomerFromAppointment(created);
    return created;
  } catch (error) {
    if (error instanceof Error && error.message.includes('overlapping')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, 'appointments');
  }
}

export async function recordPaymentAdmin(params: {
  appointment: Appointment;
  amount: number;
  paymentMethod: PaymentMethod;
  isRefund?: boolean;
  transactionReference?: string;
  notes?: string;
  actorEmail: string;
}): Promise<void> {
  const {
    appointment,
    amount,
    paymentMethod,
    isRefund = false,
    transactionReference = '',
    notes = '',
    actorEmail,
  } = params;

  const paymentId = makeDocId('pay');

  try {
    await runTransaction(db, async (tx) => {
      const aptRef = doc(db, 'appointments', appointment.id);
      const aptSnap = await tx.get(aptRef);
      if (!aptSnap.exists()) throw new Error('Appointment not found.');
      const current = aptSnap.data() as Appointment;

      const nextPaid = isRefund
        ? Math.max(0, (current.paidAmount || 0) - amount)
        : (current.paidAmount || 0) + amount;

      let nextStatus: PaymentStatus = 'unpaid';
      if (isRefund && nextPaid === 0) {
        nextStatus = 'refunded';
      } else if (nextPaid >= current.totalAmount) {
        nextStatus = 'paid';
      } else if (nextPaid > 0) {
        nextStatus = 'partially_paid';
      }

      tx.set(doc(db, 'payments', paymentId), {
        appointmentId: appointment.id,
        bookingReference: appointment.bookingReference,
        customerName: appointment.customerName,
        amount,
        paymentMethod,
        paymentStatus: isRefund ? 'refunded' : 'paid',
        transactionReference: transactionReference.trim(),
        notes: notes.trim(),
        createdAt: serverTimestamp(),
      });

      tx.update(aptRef, {
        paidAmount: nextPaid,
        paymentStatus: nextStatus,
        updatedAt: serverTimestamp(),
      });

      tx.set(doc(db, 'appointment_events', makeDocId('evt')), {
        appointmentId: appointment.id,
        bookingReference: appointment.bookingReference,
        actorEmail,
        eventType: isRefund ? 'payment_refunded' : 'payment_recorded',
        summary: `${isRefund ? 'Refunded' : 'Recorded'} ₹${amount} via ${paymentMethod.toUpperCase()}.`,
        createdAt: serverTimestamp(),
      });

      tx.set(doc(db, 'notifications', makeDocId('ntf')), {
        appointmentId: appointment.id,
        bookingReference: appointment.bookingReference,
        notificationType: 'payment_receipt',
        channel: 'email',
        recipient: appointment.customerEmail || appointment.customerPhone,
        subject: `Payment Receipt (${appointment.bookingReference})`,
        bodyPreview: `${isRefund ? 'Refund' : 'Payment'} of ₹${amount} via ${paymentMethod.toUpperCase()} recorded. Balance status: ${nextStatus.replace('_', ' ')}.`,
        deliveryStatus: 'pending_provider',
        createdAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'payments');
  }
}

// --- CRUD Helpers for Admin Entities ---

export async function saveCategoryAdmin(cat: Omit<ServiceCategory, 'updatedAt'>): Promise<void> {
  try {
    const id = cat.id || makeDocId('cat');
    const { id: _ignored, ...rest } = { ...cat, id };
    await setDoc(doc(db, 'service_categories', id), {
      ...rest,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'service_categories');
  }
}

export async function saveServiceAdmin(
  service: Omit<ServiceItem, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  try {
    const id = service.id || makeDocId('srv');
    const { id: _ignored, ...rest } = { ...service, id };
    if (isNew) {
      await setDoc(doc(db, 'services', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'services', id), {
        ...rest,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'services');
  }
}

export async function deleteServiceAdmin(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'services', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `services/${id}`);
  }
}

export async function saveStaffAdmin(
  member: Omit<StaffMember, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  try {
    const id = member.id || makeDocId('staff');
    const { id: _ignored, ...rest } = { ...member, id };
    if (isNew) {
      await setDoc(doc(db, 'staff', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'staff', id), {
        ...rest,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'staff');
  }
}

export async function deleteStaffAdmin(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'staff', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `staff/${id}`);
  }
}

export async function saveStaffLeaveAdmin(
  leave: Omit<StaffLeave, 'id' | 'createdAt'> & { id?: string }
): Promise<void> {
  try {
    const id = leave.id || makeDocId('leave');
    const { id: _ignored, ...rest } = leave;
    const leaveRef = doc(db, 'staff_leaves', id);
    const existingSnap = await getDoc(leaveRef);
    if (existingSnap.exists()) {
      await updateDoc(leaveRef, { ...rest });
    } else {
      await setDoc(leaveRef, {
        ...rest,
        createdAt: serverTimestamp(),
      });
    }
    await setDoc(doc(db, 'staff_blocks', id), {
      staffId: leave.staffId,
      startDate: leave.startDate,
      endDate: leave.endDate,
      isActive: leave.status === 'approved',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'staff_leaves');
  }
}

export async function deleteStaffLeaveAdmin(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'staff_leaves', id));
    await deleteDoc(doc(db, 'staff_blocks', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `staff_leaves/${id}`);
  }
}

export async function saveCustomerAdmin(
  customer: Omit<CustomerRecord, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  try {
    const norm = normalizePhone(customer.phone) || makeDocId('cust');
    const id = customer.id || `cust_${norm}`;
    const { id: _ignored, ...rest } = customer;
    const custRef = doc(db, 'customers', id);
    const existingSnap = isNew ? await getDoc(custRef) : null;
    if (isNew && !existingSnap?.exists()) {
      await setDoc(custRef, {
        ...rest,
        normalizedPhone: norm,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(custRef, {
        ...rest,
        normalizedPhone: norm,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'customers');
  }
}

export async function saveOfferAdmin(offer: Omit<OfferItem, 'updatedAt'>): Promise<void> {
  try {
    const id = offer.id || makeDocId('off');
    const { id: _ignored, ...rest } = offer;
    await setDoc(doc(db, 'offers', id), {
      ...rest,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'offers');
  }
}

export async function deleteOfferAdmin(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'offers', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `offers/${id}`);
  }
}

export async function saveGalleryItemAdmin(
  item: Omit<GalleryItem, 'createdAt'>,
  isNew: boolean
): Promise<void> {
  try {
    const id = item.id || makeDocId('gal');
    const { id: _ignored, ...rest } = item;
    if (isNew) {
      await setDoc(doc(db, 'gallery', id), {
        ...rest,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'gallery', id), {
        ...rest,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'gallery');
  }
}

export async function deleteGalleryItemAdmin(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'gallery', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `gallery/${id}`);
  }
}

export async function saveTestimonialAdmin(
  item: Omit<TestimonialItem, 'createdAt'>,
  isNew: boolean
): Promise<void> {
  try {
    const id = item.id || makeDocId('tes');
    const { id: _ignored, ...rest } = item;
    if (isNew) {
      await setDoc(doc(db, 'testimonials', id), {
        ...rest,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'testimonials', id), {
        ...rest,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'testimonials');
  }
}

export async function deleteTestimonialAdmin(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'testimonials', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `testimonials/${id}`);
  }
}

export async function emailToInviteId(email: string): Promise<string> {
  const normalized = email.trim().toLowerCase();
  const data = new TextEncoder().encode(normalized);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function fetchAccessInvites(): Promise<AccessInvite[]> {
  try {
    const q = query(collection(db, 'access_invites'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<AccessInvite, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'access_invites');
  }
}

export async function saveAccessInviteAdmin(input: {
  email: string;
  fullName: string;
  role: 'owner' | 'staff';
  isActive: boolean;
}): Promise<string> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const inviteId = await emailToInviteId(normalizedEmail);
  try {
    const ref = doc(db, 'access_invites', inviteId);
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        email: normalizedEmail,
        fullName: input.fullName.trim(),
        role: input.role,
        isActive: input.isActive,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        email: normalizedEmail,
        fullName: input.fullName.trim(),
        role: input.role,
        isActive: input.isActive,
        updatedAt: serverTimestamp(),
      });
    }
    return inviteId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `access_invites/${inviteId}`);
  }
}

export async function deleteAccessInviteAdmin(inviteId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'access_invites', inviteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `access_invites/${inviteId}`);
  }
}

export async function saveProfileAdmin(
  profile: Omit<UserProfile, 'createdAt'>,
  _isNew: boolean
): Promise<void> {
  try {
    const profileRef = doc(db, 'profiles', profile.uid);
    const existingSnap = await getDoc(profileRef);
    const payload: Record<string, unknown> = {
      uid: profile.uid,
      fullName: profile.fullName.trim(),
      email: profile.email.trim(),
      role: profile.role,
      isActive: profile.isActive,
    };
    if (profile.inviteId) {
      payload.inviteId = profile.inviteId;
    }
    if (!existingSnap.exists()) {
      await setDoc(profileRef, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(profileRef, payload);
    }
    if (profile.email.trim()) {
      const inviteId = await emailToInviteId(profile.email);
      const inviteRef = doc(db, 'access_invites', inviteId);
      const inviteSnap = await getDoc(inviteRef);
      if (inviteSnap.exists()) {
        await updateDoc(inviteRef, {
          role: profile.role,
          fullName: profile.fullName.trim(),
          isActive: profile.isActive,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `profiles/${profile.uid}`);
  }
}

export async function deleteProfileAdmin(uid: string, email?: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'profiles', uid));
    if (email && email.trim()) {
      const inviteId = await emailToInviteId(email);
      const inviteRef = doc(db, 'access_invites', inviteId);
      const inviteSnap = await getDoc(inviteRef);
      if (inviteSnap.exists()) {
        await deleteDoc(inviteRef);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `profiles/${uid}`);
  }
}

