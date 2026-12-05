/**
 * MCT Calendar Module — Jalali (Persian) Calendar
 * Solar Hijri calendar implementation with 33-year cycle.
 * Provides conversion between Jalali and Gregorian dates,
 * day calculations, and formatting utilities.
 *
 * All functions are pure and have no DOM dependencies.
 * Tested: tests/unit/jalali.test.js
 */

/*
 * Jalali calendar constants
 * br[]: cumulative day offsets per year within the 33-year leap cycle.
 */
const br = [
  -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394,
  2456, 3178,
];

const div = (a, b) => Math.trunc(a / b);
const mod = (a, b) => a - Math.trunc(a / b) * b;

/*
 * Leap years inside the 33-year cycle occur at Jalali years where
 * jy % 33 is one of 1, 5, 9, 13, 17, 22, 26, 30.
 */
function isJalaliLeapYear(jy) {
  return [1, 5, 9, 13, 17, 22, 26, 30].indexOf(((jy % 33) + 33) % 33) >= 0;
}

/*
 * Calculates intermediate leap-cycle data for a Jalali year.
 * @returns {leap, gy, march}
 */
function cal(jy) {
  let gy = jy + 621,
    lJ = -14,
    jp = br[0],
    jm,
    jump = 0,
    n,
    i;
  for (i = 1; i < br.length; i++) {
    jm = br[i];
    jump = jm - jp;
    if (jy < jm) break;
    lJ += div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  n = jy - jp;
  lJ += div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) lJ++;
  const lG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + lJ - lG;
  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
  let leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;
  return { leap, gy, march };
}

/*
 * Days from Gregorian epoch to a Gregorian date (Julian-day style number).
 */
const g2d = (gy, gm, gd) => {
  let d =
    div((gy + div(gm - 8, 6) + 100100) * 1461, 4) +
    div(153 * mod(gm + 9, 12) + 2, 5) +
    gd -
    34840408;
  return d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
};

/*
 * Gregorian date from days number.
 */
const d2g = j => {
  let jj = 4 * j + 139361631;
  jj = jj + div(div(4 * j + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(jj, 1461), 4) * 5 + 308;
  return {
    gd: div(mod(i, 153), 5) + 1,
    gm: mod(div(i, 153), 12) + 1,
    gy: div(jj, 1461) - 100100 + div(8 - (mod(div(i, 153), 12) + 1), 6),
  };
};

/*
 * Jalali date from days number.
 */
function d2j(jdn) {
  const gy = d2g(jdn).gy;
  let jy = gy - 621;
  const r = cal(jy);
  const j1 = g2d(gy, 3, r.march);
  let k = jdn - j1;
  if (k >= 0) {
    if (k <= 185) return { jy, jm: 1 + div(k, 31), jd: mod(k, 31) + 1 };
    k -= 186;
  } else {
    jy--;
    k += 179;
    if (r.leap === 1) k++;
  }
  return { jy, jm: 7 + div(k, 30), jd: mod(k, 30) + 1 };
}

/*
 * Convert Gregorian date to Jalali date.
 * @returns {{jy: number, jm: number, jd: number}}
 */
function gregorianToJalali(gy, gm, gd) {
  return d2j(g2d(gy, gm, gd));
}

/*
 * Convert Jalali date to Gregorian date.
 * @returns {{gy: number, gm: number, gd: number}}
 */
function jalaliToGregorian(jy, jm, jd) {
  const r = cal(jy);
  return d2g(g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1);
}

/*
 * Get the Jalali month length (29 or 30 days).
 * First six months: 31, months 7-11: 30, Esfand: 29/30 by leap year.
 * @returns {number} Number of days in the month
 */
function getJalaliMonthLength(jy, jm) {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isJalaliLeapYear(jy) ? 30 : 29;
}

/*
 * Get today's date in Jalali.
 * @returns {{jy: number, jm: number, jd: number}}
 */
function today() {
  const d = new Date();
  return gregorianToJalali(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

/*
 * Persian/Arabic digits to Latin digits.
 */
function toLatinDigits(s) {
  return String(s ?? '')
    .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
}

/*
 * Format a Jalali date object to "jy/jm/jd" with optional Persian digits.
 * @param {object} j - {jy, jm, jd}
 * @param {object} [options]
 * @param {boolean} [options.persianDigits=true]
 * @returns {string}
 */
function formatJalaliDate(j, options = {}) {
  const usePersianDigits = options.persianDigits !== false;
  const digits = usePersianDigits ? ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'] : ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
  const digitConvert = num => String(num).replace(/\d/g, d => digits[+d] || d);
  return [digitConvert(String(j.jy)), digitConvert(String(j.jm).padStart(2, '0')), digitConvert(String(j.jd).padStart(2, '0'))].join('/');
}

/*
 * Convert digits of a string to Persian digits.
 */
function toFa(s) {
  const digits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(s ?? '').replace(/\d/g, d => digits[+d] || d);
}

/*
 * Jalali date key string "YYYY-MM-DD" and its inverse.
 */
function toKey(j) {
  return `${j.jy}-${String(j.jm).padStart(2, '0')}-${String(j.jd).padStart(2, '0')}`;
}
function fromKey(k) {
  const p = String(k ?? '').split('-');
  return { jy: Number(p[0]) || 0, jm: Number(p[1]) || 0, jd: Number(p[2]) || 0 };
}

/*
 * Persian day name for a Jalali date.
 */
function getPersianDayName(jy, jm, jd) {
  const dayIndex = getPersianDayOfWeek(jy, jm, jd);
  return DN[dayIndex];
}

/*
 * Persian day of week (0 = Saturday, 6 = Friday).
 * Accepts (jy, jm, jd) or a single {jy, jm, jd} object.
 */
function getPersianDayOfWeek(jy, jm, jd) {
  if (jy != null && typeof jy === 'object' && !Array.isArray(jy)) {
    jd = jy.jd;
    jm = jy.jm;
    jy = jy.jy;
  }
  const { gy, gm, gd } = jalaliToGregorian(jy, jm, jd);
  return (new Date(gy, gm - 1, gd).getDay() + 1) % 7;
}

/*
 * Persian month names (0-indexed: MN[0] = فروردین).
 */
const MN = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];

/*
 * Persian day names (0-indexed: DN[0] = شنبه).
 */
const DN = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه'];

/* Legacy day-count helpers (kept for compatibility; conversions above are authoritative) */
function jDaysFromJalali(jy, jm, jd) {
  const g = jalaliToGregorian(jy, jm, jd);
  const start = d2g(g2d(g.gy, 1, 1));
  return d2g(g) - start;
}
function jDaysToJalali(gDays) {
  const d = new Date(Date.UTC(1970, 0, 1 + gDays));
  return gregorianToJalali(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}
function gdFromJularia(gy, gm, gd) {
  return g2d(gy, gm, gd);
}

/* Aliases expected by core.js / Jalali global */
const toJ = gregorianToJalali;
const toG = jalaliToGregorian;
const mLen = getJalaliMonthLength;
const fmt = formatJalaliDate;
const dow = getPersianDayOfWeek;

/* Export all utilities for use in the application */
export {
  gregorianToJalali,
  jalaliToGregorian,
  getJalaliMonthLength,
  isJalaliLeapYear,
  formatJalaliDate,
  getPersianDayName,
  getPersianDayOfWeek,
  jDaysFromJalali,
  jDaysToJalali,
  gdFromJularia,
  toLatinDigits,
  toJ,
  toG,
  mLen,
  today,
  fmt,
  toFa,
  toKey,
  fromKey,
  dow,
  MN,
  DN,
};
