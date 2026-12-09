import {
  SalonSettings,
  ServiceItem,
  SlotLock,
  StaffBlock,
  StaffMember,
} from '../types/salon';
import {
  getDayKeyFromDateStr,
  getNowMinutesInTimezone,
  getTodayDateStr,
  timeStringToMinutes,
} from '../utils/formatting';

export const LOCK_BUCKET_MINUTES = 15;

export interface AvailableSlot {
  startMinutes: number;
  endMinutes: number;
  eligibleStaffIds: string[];
}

export function getLockBuckets(
  startMinutes: number,
  endMinutes: number,
  bufferMinutes: number
): number[] {
  const totalEnd = Math.min(1440, endMinutes + Math.max(0, bufferMinutes));
  const firstBucket = Math.floor(startMinutes / LOCK_BUCKET_MINUTES) * LOCK_BUCKET_MINUTES;
  const buckets: number[] = [];
  for (let m = firstBucket; m < totalEnd; m += LOCK_BUCKET_MINUTES) {
    buckets.push(m);
  }
  return buckets;
}

export function isStaffOnBlock(
  staffId: string,
  dateStr: string,
  staffBlocks: StaffBlock[]
): boolean {
  return staffBlocks.some(
    (b) =>
      b.isActive &&
      b.staffId === staffId &&
      dateStr >= b.startDate &&
      dateStr <= b.endDate
  );
}

export function getEligibleStaffForServices(
  staff: StaffMember[],
  selectedServices: ServiceItem[]
): StaffMember[] {
  const activeStaff = staff.filter((s) => s.isActive);
  if (selectedServices.length === 0) return activeStaff;
  const requiredIds = selectedServices.map((s) => s.id);
  return activeStaff.filter((member) =>
    requiredIds.every((id) => member.serviceIds.includes(id))
  );
}

export function isStaffFreeForWindow(params: {
  staffMember: StaffMember;
  dateStr: string;
  startMinutes: number;
  durationMinutes: number;
  settings: SalonSettings;
  staffBlocks: StaffBlock[];
  slotLocks: SlotLock[];
}): boolean {
  const {
    staffMember,
    dateStr,
    startMinutes,
    durationMinutes,
    settings,
    staffBlocks,
    slotLocks,
  } = params;

  if (!staffMember.isActive) return false;
  if (isStaffOnBlock(staffMember.id, dateStr, staffBlocks)) return false;

  const dayKey = getDayKeyFromDateStr(dateStr);
  const salonDay = settings.openingHours[dayKey];
  if (!salonDay || !salonDay.isOpen) return false;

  const staffDay = staffMember.schedule?.[dayKey];
  if (!staffDay || !staffDay.isWorking) return false;

  const salonOpen = timeStringToMinutes(salonDay.openTime);
  const salonClose = timeStringToMinutes(salonDay.closeTime);
  const staffStart = Math.max(salonOpen, timeStringToMinutes(staffDay.startTime));
  const staffEnd = Math.min(salonClose, timeStringToMinutes(staffDay.endTime));

  const endMinutes = startMinutes + durationMinutes;
  if (startMinutes < staffStart || endMinutes > staffEnd) return false;

  // Enforce minimum booking notice on today's date
  const todayStr = getTodayDateStr(settings.timezone);
  if (dateStr < todayStr) return false;
  if (dateStr === todayStr) {
    const nowMins = getNowMinutesInTimezone(settings.timezone);
    if (startMinutes < nowMins + settings.minNoticeMinutes) return false;
  }

  // Check slot lock collisions including buffer
  const candidateEndWithBuffer = endMinutes + Math.max(0, settings.bufferMinutes);
  const staffLocks = slotLocks.filter(
    (l) => l.staffId === staffMember.id && l.dateStr === dateStr
  );

  for (const lock of staffLocks) {
    const overlaps =
      startMinutes < lock.endMinutes && candidateEndWithBuffer > lock.startMinutes;
    if (overlaps) return false;
  }

  return true;
}

export function generateAvailableSlots(params: {
  dateStr: string;
  selectedServices: ServiceItem[];
  selectedStaffId: string; // 'any' or specific staffId
  allStaff: StaffMember[];
  settings: SalonSettings;
  staffBlocks: StaffBlock[];
  slotLocks: SlotLock[];
}): AvailableSlot[] {
  const {
    dateStr,
    selectedServices,
    selectedStaffId,
    allStaff,
    settings,
    staffBlocks,
    slotLocks,
  } = params;

  if (!dateStr || selectedServices.length === 0) return [];

  const dayKey = getDayKeyFromDateStr(dateStr);
  const salonDay = settings.openingHours[dayKey];
  if (!salonDay || !salonDay.isOpen) return [];

  const totalDuration = selectedServices.reduce(
    (sum, s) => sum + (s.durationMinutes || 30),
    0
  );
  if (totalDuration <= 0) return [];

  const eligibleStaff = getEligibleStaffForServices(allStaff, selectedServices);
  const candidateStaff =
    selectedStaffId === 'any'
      ? eligibleStaff
      : eligibleStaff.filter((s) => s.id === selectedStaffId);

  if (candidateStaff.length === 0) return [];

  const openMins = timeStringToMinutes(salonDay.openTime);
  const closeMins = timeStringToMinutes(salonDay.closeTime);
  const interval = Math.max(15, settings.slotIntervalMinutes || 30);

  const slots: AvailableSlot[] = [];

  for (let m = openMins; m + totalDuration <= closeMins; m += interval) {
    const availableIds = candidateStaff
      .filter((member) =>
        isStaffFreeForWindow({
          staffMember: member,
          dateStr,
          startMinutes: m,
          durationMinutes: totalDuration,
          settings,
          staffBlocks,
          slotLocks,
        })
      )
      .map((member) => member.id);

    if (availableIds.length > 0) {
      slots.push({
        startMinutes: m,
        endMinutes: m + totalDuration,
        eligibleStaffIds: availableIds,
      });
    }
  }

  return slots;
}
