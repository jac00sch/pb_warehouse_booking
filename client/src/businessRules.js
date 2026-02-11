// South African public holidays for 2026
const SA_HOLIDAYS_2026 = [
  '2026-01-01', // New Year's Day
  '2026-03-21', // Human Rights Day
  '2026-04-03', // Good Friday
  '2026-04-06', // Family Day
  '2026-04-27', // Freedom Day
  '2026-05-01', // Workers' Day
  '2026-06-16', // Youth Day
  '2026-08-09', // National Women's Day
  '2026-09-24', // Heritage Day
  '2026-12-16', // Day of Reconciliation
  '2026-12-25', // Christmas Day
  '2026-12-26', // Day of Goodwill
];

// Operating hours in minutes from midnight
const DAY_START = 9 * 60;       // 09:00
const DAY_END = 16 * 60;        // 16:00

// Blocked periods [start, end) in minutes
const BLOCKED_PERIODS = [
  [10 * 60, 10 * 60 + 30],       // Tea break 10:00–10:30
  [13 * 60, 13 * 60 + 45],       // Lunch break 13:00–13:45
];

export function timeToMinutes(time) {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

export function minutesToTime(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTime12(time) {
  const [h, m] = time.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 || 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

export function getDurationForBoxes(boxes) {
  const n = parseInt(boxes) || 0;
  if (n <= 0) return 0;
  if (n <= 500) return 30;
  if (n <= 1000) return 60;
  if (n <= 1500) return 90;
  return 120;
}

export function formatDuration(minutes) {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (m === 0) return `${h} hr`;
  return `${h} hr ${m} min`;
}

export function isWeekend(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  const day = d.getDay();
  return day === 0 || day === 6;
}

export function isHoliday(dateStr) {
  return SA_HOLIDAYS_2026.includes(dateStr);
}

export function isValidBookingDate(dateStr) {
  if (!dateStr) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const selected = new Date(dateStr + 'T00:00:00');
  if (selected < today) return false;
  if (isWeekend(dateStr)) return false;
  if (isHoliday(dateStr)) return false;
  return true;
}

function rangeOverlapsBlocked(start, end) {
  for (const [bs, be] of BLOCKED_PERIODS) {
    if (start < be && end > bs) return true;
  }
  return false;
}

function rangeOverlapsBookings(start, end, existingBookings) {
  for (const b of existingBookings) {
    const bStart = timeToMinutes(b.startTime);
    const bEnd = bStart + b.duration;
    if (start < bEnd && end > bStart) return true;
  }
  return false;
}

export function getAvailableSlots(duration, existingBookings) {
  if (!duration || duration <= 0) return [];

  const slots = [];
  for (let t = DAY_START; t + duration <= DAY_END; t += 15) {
    const end = t + duration;
    if (rangeOverlapsBlocked(t, end)) continue;
    if (rangeOverlapsBookings(t, end, existingBookings)) continue;
    slots.push(minutesToTime(t));
  }
  return slots;
}

export function getTodayStr() {
  const d = new Date();
  return d.toISOString().split('T')[0];
}

export function formatDateLocale(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-ZA', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
