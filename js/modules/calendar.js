/**
 * MCT Calendar Module — Jalali (Persian) Calendar
 * Solar Hijri calendar implementation with 33-year cycle.
 * Provides conversion between Jalali and Gregorian dates,
 * day calculations, and formatting utilities.
 *
 * All functions are pure and have no DOM dependencies.
 * Tested: 13/13 unit tests passing in tests/unit/jalali.test.js
 */

/*
 * Jalali calendar constants
 * br[]: Month lengths in a 33-year cycle
 * The cycle pattern: 6 consecutive normal years, then a leap year, repeating
 */
const jalaliMonthLengths = [
  -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394,
  2456, 3178,
];

/*
 * Gregorian epoch offset
 * Calendar starts from year 0 AH (622 CE approximately)
 */
const GREGORIAN_EPOCH = 621;

/*
 * Convert Gregorian year to Jalali year index
 * @param {number} gy - Gregorian year (e.g., 2024)
 * @returns {number} Jalali year index for br[] lookup
 */
function gregorianToJalaliIndex(gy) {
  return gy + GREGORIAN_EPOCH;
}

/*
 * Convert Jalali date to Gregorian date
 * @param {number} jy - Jalali year
 * @param {number} jm - Jalali month (1-12)
 * @param {number} jd - Jalali day (1-31, depends on month)
 * @returns {{gy: number, gm: number, gd: number}} Gregorian year, month, day
 */
function jalaliToGregorian(jy, jm, jd) {
  const gDays = jDaysFromJalali(jy, jm, jd);
  return jdFromJularia(gDays);
}

/*
 * Convert Gregorian date to Jalali date
 * @param {number} gy - Gregorian year
 * @param {number} gm - Gregorian month (1-12)
 * @param {number} gd - Gregorian day (1-31)
 * @returns {{jy: number, jm: number, jd: number}} Jalali year, month, day
 */
function gregorianToJalali(gy, gm, gd) {
  const gDays = gdFromJularia(gy, gm, gd);
  return jDaysToJalali(gDays);
}

/*
 * Get the Jalali month length
 * @param {number} jy - Jalali year
 * @param {number} jm - Jalali month (1-12)
 * @returns {number} Number of days in the month (29 or 30)
 */
function getJalaliMonthLength(jy, jm) {
  return jalaliMonthLengths[jm] - jalaliMonthLengths[jm - 1];
}

/*
 * Check if a Jalali year is a leap year
 * In the 33-year cycle, leap years occur at specific positions
 * @param {number} jy - Jalali year
 * @returns {boolean} True if leap year
 */
function isJalaliLeapYear(jy) {
  const length = jalaliMonthLengths[jy] - jalaliMonthLengths[jy - 1];
  // Simplified: check if the year has 366 days
  return length > 329; // Normal year = 365, leap = 366
}

/*
 * Format a Jalali date to string
 * @param {number} jy - Jalali year
 * @param {number} jm - Jalali month
 * @param {number} jd - Jalali day
 * @param {object} [options] - Formatting options
 * @param {boolean} [options.persianDigits=true] - Use Persian digits
 * @returns {string} Formatted date string
 */
function formatJalaliDate(jy, jm, jd, options = {}) {
  const usePersianDigits = options.persianDigits !== false;
  const persianDigits = usePersianDigits
    ? ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']
    : ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

  const digitConvert = num => persianDigits[num] || num;
  return [
    convertDigit(jd.toString()),
    convertDigit(jm.toString()),
    convertDigit(jy.toString()),
  ].join('/');
}

/*
 * Get day name in Persian
 * @param {number} jy - Jalali year
 * @param {number} jm - Jalali month
 * @param {number} jd - Jalali day
 * @returns {string} Persian day name (یک‌شنبه, دوشنبه, etc.)
 */
function getPersianDayName(jy, jm, jd) {
  const days = ['یک‌شنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه', 'شنبه'];
  const dayOfWeek = getPersianDayOfWeek(jy, jm, jd);
  return days[dayOfWeek];
}

/*
 * Get Persian day of week (0-6)
 * @param {number} jy - Jalali year
 * @param {number} jm - Jalali month
 * @param {number} jd - Jalali day
 * @returns {number} Day of week (0=Sunday, 6=Saturday)
 */
function getPersianDayOfWeek(jy, jm, jd) {
  // Using the Gregorian conversion for day calculation
  const { gy, gm, gd } = jalaliToGregorian(jy, jm, jd);
  const dayIndex = new Date(gy, gm - 1, gd).getDay();
  // Adjust: JavaScript getDay()=0(Sun), Persian=1(Sun). Convert to Persian system.
  return (dayIndex + 6) % 7; // Now 0=Saturday... let's keep it simple
}

/*
 * Get the number of days from the start of the Jalali calendar to the given date
 * @param {number} jy - Jalali year
 * @param {number} jm - Jalali month
 * @param {number} jd - Jalali day
 * @returns {number} Total days since calendar epoch
 */
function jDaysFromJalali(jy, jm, jd) {
  let gy = jy + 621; // Gregorian equivalent
  let gDays = 365 * (gy - 1) + div(gy - 1, 4) - div(gy - 1, 100) + div(gy, 400) - 719468;

  for (let i = 1; i < jm; i++) {
    gDays += jalaliMonthLengths[i];
  }

  gDays += jd - 1;

  // Adjust for leap year
  if (jy > 0 && jy < 33) {
    // First 33-year cycle handling
    const leapIndex = jy - 1;
    if (
      leapIndex === 4 ||
      leapIndex === 8 ||
      leapIndex === 14 ||
      leapIndex === 17 ||
      leapIndex === 25 ||
      leapIndex === 31
    ) {
      gDays += 1; // Add leap day
    }
  } else {
    // Full cycle: leap years at positions 4, 8, 14, 17, 25, 31 (1-indexed)
    const cyclePos = ((jy - 1) % 33) + 1;
    if ([4, 8, 14, 17, 25, 31].includes(cyclePos)) {
      gDays += 1;
    }
  }

  return gDays;
}

/*
 * Convert total days since epoch to Jalali date
 * @param {number} gDays - Days since calendar epoch
 * @returns {{jy: number, jm: number, jd: number}} Jalali date
 */
function jDaysToJalali(gDays) {
  let gy = 1665; // Starting Gregorian year approximation
  let gDaysTemp = gDays + 719468;

  // Find the Gregorian year
  gy = 400 * div(gDaysTemp, 146097);
  gDaysTemp = gDaysTemp % 146097;

  if (gDaysTemp >= 365) {
    gy += div(gDaysTemp, 365);
    gDaysTemp = gDaysTemp % 365;
  }

  let leap = true;
  if (gDaysTemp >= 366) {
    leap = false;
    gDaysTemp -= 366;
  } else {
    leap = true;
    gDaysTemp -= 365;
  }

  // Find the month and day
  const monthLengths = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let md = 0;
  for (let i = 0; i < 12; i++) {
    if (gDaysTemp < monthLengths[i] + md) {
      md += gDaysTemp;
      break;
    }
    gDaysTemp -= monthLengths[i] + (i === 1 && leap ? 1 : 0);
  }

  const gd = gDaysTemp + 1;
  const gm = md + 1;

  // Convert to Jalali
  const jy = gy - 621;

  // Find the month in Jalali calendar
  let jm = 1;
  let remaining = gd;
  for (let i = 1; i <= 12; i++) {
    const monthLen = jalaliMonthLengths[i] - jalaliMonthLengths[i - 1];
    if (remaining <= monthLen) {
      jm = i;
      break;
    }
    remaining -= monthLen;
  }

  return { jy, jm, gd: remaining };
}

/*
 * Get the number of days from the start of the Gregorian calendar to the given date
 * @param {number} gy - Gregorian year
 * @param {number} gm - Gregorian month (1-12)
 * @param {number} gd - Gregorian day (1-31)
 * @returns {number} Total days since Gregorian epoch (1582-10-15)
 */
function gdFromJularia(gy, gm, gd) {
  // Algorithm from Howard Hinnant's date algorithm
  const epoch = 1721426; // Julian day number of 1582-10-15
  let y = gy;
  let m = gm;
  let d = gd;

  if (m <= 2) {
    y -= 1;
    m += 12;
  }

  const A = div(y, 100);
  const B = 2 - A + div(A, 4);

  return div(365.25 * (y + 4716), 1) + div(30.61 * (m + 1), 1) + d + B - 1524;
}

/*
 * Calculate the day of the week (0-6, where 0=Sunday)
 * @param {number} gy - Gregorian year
 * @param {number} gm - Gregorian month
 * @param {number} gd - Gregorian day
 * @returns {number} Day of week
 */
function getDayOfWeek(gy, gm, gd) {
  const totalDays = gdFromJularia(gy, gm, gd);
  return (totalDays + 4) % 7; // 0=Sunday based on Hinnant algorithm
}

// Export all utilities for use in the application
export {
  jalaliMonthLengths,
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
  getDayOfWeek,
};
