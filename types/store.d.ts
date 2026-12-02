/**
 * MCT Store Module - TypeScript Declarations
 * Data layer, encryption, IndexedDB
 */

import { JalaliDate } from './calendar';

/** Storage key constants */
export interface StorageKeys {
  DATA: string;
  ENCRYPTION_KEY: string;
  MEDIA: string;
  RECOVERY_PREFIX: string;
}

export const STORAGE_KEYS: StorageKeys;

/** Default state version */
export const STATE_VERSION: number;

/** Member entity */
export interface Member {
  id: string;
  name: string;
  fname?: string;
  lname?: string;
  phones: string[];
  birth?: JalaliDate;
  roles?: string[];
  group?: string;
  note?: string;
  privateNote?: string;
  needs?: string[];
  careFlag?: boolean;
  supporterId?: string | null;
  consentContact?: boolean;
  consentPhoto?: boolean;
  photo?: string | null;
  voice?: string | null;
  streak?: number;
}

/** Class schedule */
export interface ClassSchedule {
  dow: number; // 0-6
  start: string; // "HH:MM"
  end: string; // "HH:MM"
  startDate?: string; // ISO date
  endDate?: string; // ISO date
}

/** Session attendance record */
export interface SessionRecord {
  p1?: string | null; // status: 'present' | 'absent' | 'delay' | 'online' | 'excused'
  p2?: string | null;
  time?: string; // "HH:MM"
  time2?: string;
  note?: string;
  note2?: string;
  a1?: string; // audio data URL
  a2?: string;
}

/** Fee payment record */
export interface FeeRecord {
  paid?: boolean;
  date?: string; // Jalali key
  note?: string;
  fc?: string; // follow-up status: 'promised' | 'noanswer' | 'paid'
}

/** User account */
export interface User {
  id: string;
  name: string;
  pin: string;
  role: 'admin' | 'member';
}

/** Period/term definition */
export interface Period {
  title: string;
  attendIds: string[];
  feeIds: string[];
  hwIds: string[];
  note: string;
}

/** Assignment of duties */
export interface Assignments {
  attend: Record<string, string>;
  fee: Record<string, string>;
}

/** Application settings */
export interface Settings {
  theme: string | null;
  fs: string;
  color: string;
  alarmTimes: number[];
  sound: boolean;
  className: string;
  maxSessions: number;
  privacyMode: boolean;
  hidePrivateInReports: boolean;
  requireLogin: boolean;
  quickConfirm: boolean;
  feeDeadlineDays: number;
  lastBackupAt: string | null;
  autoTheme: boolean;
  a11y: boolean;
  focusMode: boolean;
  onlyMine: boolean;
  oled: boolean;
  smartSort: boolean;
}

/** Main store state */
export interface StoreState {
  v: number;
  members: Member[];
  classes: ClassSchedule[];
  extra: JalaliDate[];
  sessions: Record<string, Record<string, SessionRecord>>;
  fees: Record<string, Record<string, FeeRecord>>;
  homework: HomeworkItem[];
  tasks: TaskItem[];
  groups: string[];
  users: User[];
  currentUserId: string | null;
  period: Period;
  doorChecks: Record<string, unknown>;
  activityLog: ActivityLogEntry[];
  assignments: Assignments;
  pinned: string[];
  sessionNotes: Record<string, string>;
  undoStack: unknown[];
  settings: Settings;
  timer: unknown | null;
}

/** Homework item */
export interface HomeworkItem {
  id: string;
  key: string;
  text: string;
  audio?: string;
  createdAt: number;
}

/** Task item */
export interface TaskItem {
  id: string;
  title: string;
  mid?: string;
  key?: string;
  done: boolean;
  by?: string;
  at: number;
}

/** Activity log entry */
export interface ActivityLogEntry {
  type: string;
  data: unknown;
  at: number;
  by?: string;
}

/** Store API */
export interface StoreAPI {
  get: () => StoreState;
  save: () => Promise<boolean>;
  reset: () => boolean;
  importObj: (input: unknown) => boolean;
  uid: () => string;
}

/** Default state */
export const DEFAULT_STATE: StoreState;

/** Generate unique ID */
export function newId(): string;

/** Encryption functions */
export async function encryptData(plaintext: string): Promise<string>;
export async function decryptData(ciphertext: string): Promise<string>;
export async function ensureEncKey(): Promise<CryptoKey | null>;

/** IndexedDB functions */
export async function openIDB(): Promise<IDBDatabase | null>;
export async function idbPut(key: string, blob: Blob): Promise<string>;
export async function idbGet(key: string): Promise<Blob | null>;
export async function idbDel(key: string): Promise<void>;

/** Global Store namespace */
declare global {
  interface Window {
    Store: StoreAPI;
    encryptData: typeof encryptData;
    decryptData: typeof decryptData;
    ensureEncKey: typeof ensureEncKey;
    openIDB: typeof openIDB;
    idbPut: typeof idbPut;
    idbGet: typeof idbGet;
    idbDel: typeof idbDel;
  }
}
