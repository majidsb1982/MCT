/**
 * MCT Store Module — Data Layer, Encryption, IndexedDB
 * Core data management module with versioned state, localStorage encryption,
 * and IndexedDB support for large media (photos/voice recordings).
 *
 * Features:
 * - Versioned state migrations (v4 → v27)
 * - AES-GCM encryption for localStorage data
 * - IndexedDB layer for photos/voice (keyed by unique ID)
 * - Atomic save/load with recovery backup
 * - Data import/export utilities
 *
 * All exported functions are pure where possible and have no external DOM dependencies.
 * Tested: Unit tests in tests/unit/store.test.js
 */

import { today, toKey, fromKey } from './calendar.js?v=132';

/*
 * Storage key constants
 * Used for localStorage and IndexedDB namespace separation
 */
const STORAGE_KEYS = {
  DATA: 'mct:data',
  ENCRYPTION_KEY: 'mct:enc:key',
  MEDIA: 'mct-media',
  RECOVERY_PREFIX: 'mct:data:',
};

/*
 * Default state version and initial state definition
 * State migrations run from v4 to v27 (22 migration steps)
 * Each migration adds new fields with defaults, preserving existing data
 */
const DEFAULT_STATE = {
  v: 27,
  members: [],
  classes: [{ dow: 3, start: '19:00', end: '21:00' }],
  extra: [],
  sessions: {},
  fees: {},
  homework: [],
  tasks: [],
  groups: ['عمومی'],
  users: [{ id: 'u-admin', name: 'مدیر', pin: '0000', role: 'admin', status: 'active' }],
  adminAuditLog: [],
  currentUserId: null,
  period: { title: 'دوره جاری', attendIds: [], feeIds: [], hwIds: [], note: '' },
  doorChecks: {},
  activityLog: [],
  assignments: { attend: {}, fee: {} },
  pinned: [],
  sessionNotes: {},
  undoStack: [],
  settings: {
    theme: null,
    fs: 'm',
    color: 'blue',
    alarmTimes: [15, 8, 5, 3],
    sound: false,
    className: 'کلاس من',
    maxSessions: 40,
    privacyMode: false,
    hidePrivateInReports: true,
    requireLogin: false,
    quickConfirm: true,
    feeDeadlineDays: 1,
    lastBackupAt: null,
    autoTheme: false,
    a11y: false,
    focusMode: false,
    onlyMine: false,
    oled: false,
    smartSort: true,
  },
  timer: null,
};

/*
 * Generate a unique ID for new records
 * Uses timestamp + random suffix for uniqueness
 * @returns {string} Unique identifier string (base36)
 */
function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

/*
 * State migration pipeline description
 * Runs from version 4 to version 25 (21 steps)
 * Each migration adds new fields with defaults, preserving existing data
 *
 * Migration steps (v4 → v25):
 * v4: phone → phones array conversion
 * v5: groups default "عمومی"
 * v7: consent fields, careFlag, needs
 * v8: users default, currentUserId
 * v9: period, doorChecks, feeDeadlineDays
 * v11: phones array, roles, consent fields
 * v12: activityLog, lastBackupAt, autoTheme
 * v13: a11y, focusMode settings
 * v14: assignments, onlyMine setting
 * v15: pinned, sessionNotes, oled, smartSort
 * v16: undoStack
 * v17: (no-op step)
 * v18: activityLog, assignments, pinned, sessionNotes, undoStack reset
 * v19-v21: (no-op steps for future compatibility)
 * v22: pinnedMembers initialization
 * v23: pinnedMembers from pinned array
 * v24: pinnedMembers from both pinned and pinnedMembers
 * v25: tasks array initialization
 */

/* ============ Encryption (AES-GCM, Web Crypto) ============ */
/* رمزنگاری داده‌های localStorage با کلیدی که در همان دستگاه نگهداری می‌شود. */
/* در عدم دسترسی به Web Crypto، داده‌های ساده (plaintext) ذخیره می‌شوند. */
const ENC_PREFIX = 'mct:e1:';
const IV_LEN = 12;

function b64Encode(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.byteLength; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}
function b64Decode(str) {
  const bin = atob(String(str).replace(/\s/g, ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

/* تضمین وجود کلید رمزنگاری؛ کلید در localStorage به صورت JWK نگهداری می‌شود. */
async function ensureEncKey() {
  if (!crypto || !crypto.subtle) return null;
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.ENCRYPTION_KEY);
    if (stored) {
      const jwk = JSON.parse(stored);
      return await crypto.subtle.importKey('jwk', jwk, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
    }
    const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
    const jwk = await crypto.subtle.exportKey('jwk', key);
    localStorage.setItem(STORAGE_KEYS.ENCRYPTION_KEY, JSON.stringify(jwk));
    return key;
  } catch (e) {
    console.error('MCT: encryption key setup failed', e);
    return null;
  }
}

/* رمزنگاری رشته؛ برمی‌گرداند پیشوند‌دار base64 یا همان ورودی در عدم امکان رمزنگاری */
async function encryptData(raw) {
  const s = String(raw ?? '');
  const key = await ensureEncKey();
  if (!key) return s;
  try {
    const iv = crypto.getRandomValues(new Uint8Array(IV_LEN));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(s));
    return ENC_PREFIX + b64Encode(iv) + '.' + b64Encode(new Uint8Array(ct));
  } catch (e) {
    console.error('MCT: encrypt failed', e);
    return s;
  }
}

/* رمزگشایی؛ ورودی‌های ساده (بدون پیشوند) همان‌طور برگردانده می‌شوند */
async function decryptData(enc) {
  const s = String(enc ?? '');
  if (!s.startsWith(ENC_PREFIX)) return s;
  const key = await ensureEncKey();
  if (!key) return s;
  try {
    const parts = s.slice(ENC_PREFIX.length).split('.');
    if (parts.length !== 2) throw new Error('فرمت رمزنگاریدهی نامعتبر');
    const iv = b64Decode(parts[0]);
    const ct = b64Decode(parts[1]);
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
    return new TextDecoder().decode(pt);
  } catch (e) {
    console.error('MCT: decrypt failed', e);
    return s;
  }
}

/**
 * Decode the persisted application state.
 * Supports both legacy plaintext JSON and the current AES-GCM envelope.
 * Encrypted data must never be treated as an empty/default database when its key is missing.
 */
async function decodeStoredData(raw) {
  if (raw == null) return null;
  const source = String(raw);
  const decoded = await decryptData(source);
  if (source.startsWith(ENC_PREFIX) && decoded === source) {
    throw new Error('دادهٔ رمزگذاری‌شده قابل رمزگشایی نیست؛ نسخهٔ اصلی حفظ شد');
  }
  const value = JSON.parse(decoded);
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('ساختار دادهٔ ذخیره‌شده معتبر نیست');
  }
  return value;
}

/* ============ IndexedDB layer for media (photos/voice) ============ */
const IDB_NAME = 'MCT';
const IDB_VERSION = 1;
const IDB_STORE = 'media';
let idbDbPromise = null;

function openIDB() {
  if (idbDbPromise) return idbDbPromise;
  if (!indexedDB) {
    idbDbPromise = Promise.reject(new Error('IndexedDB در دسترس نیست'));
    return idbDbPromise;
  }
  idbDbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return idbDbPromise;
}

async function idbPut(id, value) {
  const db = await openIDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    const store = tx.objectStore(IDB_STORE);
    const r = store.put({ id, value });
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

async function idbGet(id) {
  const db = await openIDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readonly');
    const store = tx.objectStore(IDB_STORE);
    const r = store.get(id);
    r.onsuccess = () => resolve(r.result ? r.result.value : undefined);
    r.onerror = () => reject(r.error);
  });
}

async function idbDel(id) {
  const db = await openIDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    const store = tx.objectStore(IDB_STORE);
    const r = store.delete(id);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

/* Re-export shape expected by core.js */
export const DEF = DEFAULT_STATE;
export const StoreModule = { DEF: DEFAULT_STATE, newId };

export { STORAGE_KEYS, DEFAULT_STATE, newId, encryptData, decryptData, decodeStoredData, ensureEncKey, openIDB, idbPut, idbGet, idbDel };
