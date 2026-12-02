/**
 * MCT Calendar Module - TypeScript Declarations
 * Jalali (Persian) Calendar Implementation
 */

/** Jalali date object */
export interface JalaliDate {
  jy: number;
  jm: number;
  jd: number;
}

/** Gregorian date object */
export interface GregorianDate {
  gy: number;
  gm: number;
  gd: number;
}

/** Calendar utility functions */
export interface JalaliUtils {
  /** Convert Gregorian to Jalali */
  toJ: (gy: number, gm: number, gd: number) => JalaliDate;
  /** Convert Jalali to Gregorian */
  toG: (jy: number, jm: number, jd: number) => GregorianDate;
  /** Get month length in days */
  mLen: (jy: number, jm: number) => number;
  /** Get today in Jalali */
  today: () => JalaliDate;
  /** Format Jalali date as string */
  fmt: (date: JalaliDate) => string;
  /** Convert digits to Persian */
  toFa: (num: string | number) => string;
  /** Create sortable key from Jalali date */
  toKey: (date: JalaliDate) => string;
  /** Parse key back to Jalali date */
  fromKey: (key: string) => JalaliDate;
  /** Get day of week (0=Saturday, 6=Friday) */
  dow: (date: JalaliDate) => number;
  /** Persian month names */
  MN: readonly string[];
  /** Persian day names */
  DN: readonly string[];
}

/** Global Jalali namespace */
declare global {
  interface Window {
    Jalali: JalaliUtils;
  }
}

export const toJ: JalaliUtils['toJ'];
export const toG: JalaliUtils['toG'];
export const mLen: JalaliUtils['mLen'];
export const today: JalaliUtils['today'];
export const fmt: JalaliUtils['fmt'];
export const toFa: JalaliUtils['toFa'];
export const toKey: JalaliUtils['toKey'];
export const fromKey: JalaliUtils['fromKey'];
export const dow: JalaliUtils['dow'];
export const MN: JalaliUtils['MN'];
export const DN: JalaliUtils['DN'];
