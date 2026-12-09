export type DayKey = 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat';

export interface OpeningHourEntry {
  isOpen: boolean;
  openTime: string; // "HH:MM" 24-hour
  closeTime: string; // "HH:MM" 24-hour
}

export interface WhyChooseUsItem {
  title: string;
  description: string;
}

export interface NotificationPrefs {
  emailOnNewBooking: boolean;
  emailOnConfirm: boolean;
  emailOnCancel: boolean;
  emailOnReschedule: boolean;
  emailOnPayment: boolean;
  whatsappEnabled: boolean;
  whatsappNotice: string;
}

export interface SalonSettings {
  salonName: string;
  tagline: string;
  heroHeadline: string;
  heroDescription: string;
  heroImageUrl: string;
  logoUrl: string;
  aboutTitle: string;
  aboutDescription: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  latitude: number;
  longitude: number;
  currency: string;
  timezone: string;
  slotIntervalMinutes: number;
  bufferMinutes: number;
  minNoticeMinutes: number;
  maxAdvanceDays: number;
  cancellationPolicy: string;
  reschedulingPolicy: string;
  instagramUrl: string;
  facebookUrl: string;
  footerNote: string;
  openingHours: Record<DayKey, OpeningHourEntry>;
  whyChooseUs: WhyChooseUsItem[];
  notificationPrefs: NotificationPrefs;
  updatedAt?: unknown;
}

export interface ServiceCategory {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  displayOrder: number;
  isActive: boolean;
  updatedAt?: unknown;
}

export interface ServiceItem {
  id: string;
  categoryId: string;
  categoryName: string;
  name: string;
  description: string;
  price: number;
  discountedPrice: number | null;
  durationMinutes: number;
  imageUrl: string;
  isActive: boolean;
  popular: boolean;
  displayOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StaffScheduleEntry {
  isWorking: boolean;
  startTime: string; // "HH:MM"
  endTime: string; // "HH:MM"
}

export interface StaffMember {
  id: string;
  fullName: string;
  designation: string;
  biography: string;
  experience: string;
  profileImageUrl: string;
  specialisations: string[];
  serviceIds: string[];
  schedule: Record<DayKey, StaffScheduleEntry>;
  isActive: boolean;
  displayOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StaffLeave {
  id: string;
  staffId: string;
  staffName: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  reason: string;
  status: 'approved' | 'pending' | 'cancelled';
  createdAt?: unknown;
}

export interface StaffBlock {
  id: string;
  staffId: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export interface SlotLock {
  id: string;
  staffId: string;
  dateStr: string;
  startMinutes: number;
  endMinutes: number;
  appointmentId: string;
  createdAt?: unknown;
}

export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show';
export type PaymentStatus = 'unpaid' | 'partially_paid' | 'paid' | 'refunded';
export type PaymentMethod = 'cash' | 'upi' | 'card' | 'online' | 'other';

export interface AppointmentServiceSnapshot {
  serviceId: string;
  serviceNameSnapshot: string;
  priceSnapshot: number;
  durationSnapshot: number;
}

export interface Appointment {
  id: string;
  bookingReference: string;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  staffId: string;
  staffName: string;
  dateStr: string;
  startMinutes: number;
  endMinutes: number;
  status: AppointmentStatus;
  totalAmount: number;
  paidAmount: number;
  paymentStatus: PaymentStatus;
  specialRequests?: string;
  items: AppointmentServiceSnapshot[];
  source: 'online' | 'walk_in';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AppointmentEvent {
  id: string;
  appointmentId: string;
  bookingReference?: string;
  actorEmail: string;
  eventType: string;
  summary: string;
  createdAt?: unknown;
}

export interface CustomerRecord {
  id: string;
  fullName: string;
  phone: string;
  normalizedPhone: string;
  email?: string;
  notes?: string;
  marketingConsent?: boolean;
  totalAppointments: number;
  totalSpent: number;
  lastAppointmentDate?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PaymentRecord {
  id: string;
  appointmentId: string;
  bookingReference: string;
  customerName: string;
  amount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: 'paid' | 'refunded';
  transactionReference?: string;
  notes?: string;
  createdAt?: unknown;
}

export interface OfferItem {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  startDate: string;
  endDate: string;
  terms: string;
  isActive: boolean;
  displayOrder: number;
  updatedAt?: unknown;
}

export interface GalleryItem {
  id: string;
  imageUrl: string;
  caption: string;
  category: string;
  displayOrder: number;
  isActive: boolean;
  createdAt?: unknown;
}

export interface TestimonialItem {
  id: string;
  customerName: string;
  serviceUsed: string;
  review: string;
  rating: number;
  isActive: boolean;
  displayOrder: number;
  createdAt?: unknown;
}

export interface NotificationLog {
  id: string;
  appointmentId: string;
  bookingReference?: string;
  notificationType: string;
  channel: 'email' | 'whatsapp_planned';
  recipient: string;
  subject?: string;
  bodyPreview?: string;
  deliveryStatus: 'pending_provider' | 'logged';
  createdAt?: unknown;
}

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  role: 'owner' | 'staff';
  isActive: boolean;
  inviteId?: string;
  createdAt?: unknown;
}

export interface AccessInvite {
  id: string;
  email: string;
  fullName: string;
  role: 'owner' | 'staff';
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

