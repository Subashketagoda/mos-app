import type { Appointment } from '../types/salon';

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function minutesToTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTime12h(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(dateISO: string, deltaDays: number): string {
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function formatReadableDate(dateISO: string): string {
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDuration(mins: number): string {
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

/**
 * Checks whether a candidate booking overlaps any active appointment for the same staff on the same date.
 * Cancelled and no_show appointments do not block the chair.
 */
export function findBookingConflict(
  appointments: Appointment[],
  candidate: {
    id?: string;
    staffId: string;
    date: string;
    startTime: string;
    durationMinutes: number;
  }
): Appointment | undefined {
  const start = timeToMinutes(candidate.startTime);
  const end = start + candidate.durationMinutes;

  return appointments.find((appt) => {
    if (appt.id === candidate.id) return false;
    if (appt.staffId !== candidate.staffId) return false;
    if (appt.date !== candidate.date) return false;
    if (appt.status === 'cancelled' || appt.status === 'no_show') return false;

    const aStart = timeToMinutes(appt.startTime);
    const aEnd = aStart + appt.durationMinutes;
    return start < aEnd && end > aStart;
  });
}

export function findNextAvailableSlot(
  appointments: Appointment[],
  staffId: string,
  date: string,
  durationMinutes: number,
  fromTime: string,
  closeTime: string,
  stepMinutes = 15
): string | null {
  const startMin = Math.ceil(timeToMinutes(fromTime) / stepMinutes) * stepMinutes;
  const closeMin = timeToMinutes(closeTime);

  for (let t = startMin; t + durationMinutes <= closeMin; t += stepMinutes) {
    const candidateTime = minutesToTime(t);
    const conflict = findBookingConflict(appointments, {
      staffId,
      date,
      startTime: candidateTime,
      durationMinutes,
    });
    if (!conflict) {
      return candidateTime;
    }
  }
  return null;
}
