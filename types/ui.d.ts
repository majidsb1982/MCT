/**
 * MCT UI Module - TypeScript Declarations
 * UI utilities and helpers
 */

import { JalaliDate } from './calendar';

/** Member object for UI functions */
export interface UIMember {
  id: string;
  name: string;
  fname?: string;
  lname?: string;
  phones?: string[];
  photo?: string;
  voice?: string;
  consentPhoto?: boolean;
  consentContact?: boolean;
  roles?: string[];
  group?: string;
  note?: string;
  privateNote?: string;
  needs?: string[];
  careFlag?: boolean;
  supporterId?: string | null;
  streak?: number;
}

/** UI utility functions */
export interface UIUtils {
  debounce: <T extends (...args: unknown[]) => unknown>(fn: T, wait: number) => T;
  toastUx: (msg: string, type?: string, ms?: number) => HTMLElement;
  downloadBlob: (blob: Blob, filename?: string) => boolean;
  toLatinDigits: (s: string | number) => string;
  nowHHMM: () => string;
  fmtAttTime: (v: string | number | null) => string;
  safeMedia: (u: string, kind: 'image' | 'audio') => string;
  utf8B64: (s: string) => string;
  b64Utf8: (s: string) => string;
  updateAppBadge: () => void;
  toggleFS: () => void;
  fsOn: () => void;
  fsOff: () => void;
  esc: (s: string) => string;
  escAttr: (s: string) => string;
  escJs: (s: string) => string;
  safeHtml: (s: string) => string;
  toast: (m: string) => void;
  celebrate: (m: string) => void;
  haptic: (ms?: number) => void;
  copyTxt: (t: string) => Promise<void>;
  shareTxt: (t: string) => Promise<void>;
  avatar: (m: UIMember, consentPhoto?: boolean, privacyOn?: boolean) => string;
  waLink: (p: string) => string;
  callBtns: (m: UIMember) => string;
  playAud: (src: string) => void;
  audBtn: (src: string, label?: string) => string;
  recordVoice: (cb: (result: string | null) => void, cur?: string | null) => void;
  ICONS: {
    phone: string;
    wa: string;
  };
  initVirtualScroll: (containerSelector: string, itemSelector?: string) => { refresh: () => void } | undefined;
  renderMemberList: (el: HTMLElement, members: UIMember[], key: string, sessionData: Record<string, unknown>) => void;
  today: () => JalaliDate;
}

/** Global UI namespace */
declare global {
  interface Window {
    debounce: UIUtils['debounce'];
    toastUx: UIUtils['toastUx'];
    downloadBlob: UIUtils['downloadBlob'];
    toLatinDigits: UIUtils['toLatinDigits'];
    nowHHMM: UIUtils['nowHHMM'];
    fmtAttTime: UIUtils['fmtAttTime'];
    safeMedia: UIUtils['safeMedia'];
    utf8B64: UIUtils['utf8B64'];
    b64Utf8: UIUtils['b64Utf8'];
    updateAppBadge: UIUtils['updateAppBadge'];
    toggleFS: UIUtils['toggleFS'];
    fsOn: UIUtils['fsOn'];
    fsOff: UIUtils['fsOff'];
    esc: UIUtils['esc'];
    escAttr: UIUtils['escAttr'];
    escJs: UIUtils['escJs'];
    safeHtml: UIUtils['safeHtml'];
    toast: UIUtils['toast'];
    celebrate: UIUtils['celebrate'];
    haptic: UIUtils['haptic'];
    copyTxt: UIUtils['copyTxt'];
    shareTxt: UIUtils['shareTxt'];
    avatar: UIUtils['avatar'];
    waLink: UIUtils['waLink'];
    callBtns: UIUtils['callBtns'];
    playAud: UIUtils['playAud'];
    audBtn: UIUtils['audBtn'];
    recordVoice: UIUtils['recordVoice'];
    ICONS: UIUtils['ICONS'];
    initVirtualScroll: UIUtils['initVirtualScroll'];
    renderMemberList: UIUtils['renderMemberList'];
  }
}

export const debounce: UIUtils['debounce'];
export const toastUx: UIUtils['toastUx'];
export const downloadBlob: UIUtils['downloadBlob'];
export const toLatinDigits: UIUtils['toLatinDigits'];
export const nowHHMM: UIUtils['nowHHMM'];
export const fmtAttTime: UIUtils['fmtAttTime'];
export const safeMedia: UIUtils['safeMedia'];
export const utf8B64: UIUtils['utf8B64'];
export const b64Utf8: UIUtils['b64Utf8'];
export const updateAppBadge: UIUtils['updateAppBadge'];
export const toggleFS: UIUtils['toggleFS'];
export const fsOn: UIUtils['fsOn'];
export const fsOff: UIUtils['fsOff'];
export const esc: UIUtils['esc'];
export const escAttr: UIUtils['escAttr'];
export const escJs: UIUtils['escJs'];
export const safeHtml: UIUtils['safeHtml'];
export const toast: UIUtils['toast'];
export const celebrate: UIUtils['celebrate'];
export const haptic: UIUtils['haptic'];
export const copyTxt: UIUtils['copyTxt'];
export const shareTxt: UIUtils['shareTxt'];
export const avatar: UIUtils['avatar'];
export const waLink: UIUtils['waLink'];
export const callBtns: UIUtils['callBtns'];
export const playAud: UIUtils['playAud'];
export const audBtn: UIUtils['audBtn'];
export const recordVoice: UIUtils['recordVoice'];
export const ICONS: UIUtils['ICONS'];
export const initVirtualScroll: UIUtils['initVirtualScroll'];
export const renderMemberList: UIUtils['renderMemberList'];
export const today: UIUtils['today'];
