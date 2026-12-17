import { gregorianToJalali, getPersianDayOfWeek, toKey } from './calendar.js';

function parseStartTime(value) {
  const match = /^(?:([01]\d|2[0-3])):([0-5]\d)$/.exec(String(value || '19:00'));
  return match ? { hours: Number(match[1]), minutes: Number(match[2]) } : null;
}

function toISODate(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

/**
 * Find the next scheduled class occurrence.
 * An extra session overrides a weekly class on the same date.
 */
export function nextClass(schedule = {}, now = new Date(), daysAhead = 370) {
  if (!(now instanceof Date) || !Number.isFinite(now.getTime())) return null;
  const classes = Array.isArray(schedule.classes) ? schedule.classes : [];
  const extras = Array.isArray(schedule.extra) ? schedule.extra : [];
  const horizon = Number.isFinite(Number(daysAhead))
    ? Math.max(0, Math.min(3660, Math.trunc(Number(daysAhead))))
    : 370;
  const firstDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  for (let offset = 0; offset <= horizon; offset += 1) {
    const day = new Date(firstDay);
    day.setDate(firstDay.getDate() + offset);
    const date = gregorianToJalali(day.getFullYear(), day.getMonth() + 1, day.getDate());
    const key = toKey(date);
    const iso = toISODate(day);
    const extra = extras.find(item => item && item.key === key);
    const candidates = extra
      ? [extra]
      : classes.filter(
          item =>
            item &&
            Number(item.dow) === getPersianDayOfWeek(date) &&
            (!item.startDate || iso >= item.startDate) &&
            (!item.endDate || iso <= item.endDate)
        );

    const upcoming = [];
    for (const item of candidates) {
      const time = parseStartTime(item.start);
      if (!time) continue;
      const at = new Date(day);
      at.setHours(time.hours, time.minutes, 0, 0);
      if (at.getTime() >= now.getTime()) upcoming.push({ date, key, t: at, c: item });
    }
    if (upcoming.length) {
      upcoming.sort((a, b) => a.t.getTime() - b.t.getTime());
      return upcoming[0];
    }
  }
  return null;
}

// Bridge the pure scheduler into the legacy classic-script UI.
if (typeof window !== 'undefined') {
  window.nextClass = (now = new Date(), daysAhead = 370) => {
    const data = window.Store && typeof window.Store.get === 'function' ? window.Store.get() : {};
    return nextClass({ classes: data.classes, extra: data.extra }, now, daysAhead);
  };
}
