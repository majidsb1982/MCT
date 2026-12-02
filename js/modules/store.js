/**
 * MCT Store Module — لایه داده، رمزگذاری، IndexedDB
 * استخراج شده از js/core.js برای ماژول‌بندی
 */
import { today, toKey, fromKey } from './calendar.js';

const KEY = "mct:data";

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

const DEF = {
  v: 25,
  members: [],
  classes: [{ dow: 3, start: "19:00", end: "21:00" }],
  extra: [],
  sessions: {},
  fees: {},
  homework: [],
  tasks: [],
  groups: ["عمومی"],
  users: [{ id: "u-admin", name: "مدیر", pin: "0000", role: "admin" }],
  currentUserId: null,
  period: { title: "دوره جاری", attendIds: [], feeIds: [], hwIds: [], note: "" },
  doorChecks: {},
  activityLog: [],
  assignments: { attend: {}, fee: {} },
  pinned: [],
  sessionNotes: {},
  undoStack: [],
  settings: {
    theme: null, fs: "m", color: "blue", alarmTimes: [15, 8, 5, 3], sound: false,
    className: "کلاس من", maxSessions: 40, privacyMode: false, hidePrivateInReports: true,
    requireLogin: false, quickConfirm: true, feeDeadlineDays: 1, lastBackupAt: null,
    autoTheme: false, a11y: false, focusMode: false, onlyMine: false, oled: false, smartSort: true
  },
  timer: null
};

/* ============ Encryption Layer for localStorage ============ */
const ENC_KEY_NAME = "mct:enc:key";
let _encKey = null;

async function getEncKey() {
  if (_encKey) return _encKey;
  try {
    const stored = localStorage.getItem(ENC_KEY_NAME);
    if (stored) {
      _encKey = await crypto.subtle.importKey(
        "jwk",
        JSON.parse(stored),
        { name: "AES-GCM", length: 256 },
        false,
        ["encrypt", "decrypt"]
      );
      return _encKey;
    }
  } catch (e) { /* fallback to no encryption */ }
  return null;
}

async function ensureEncKey() {
  if (_encKey) return _encKey;
  _encKey = await getEncKey();
  if (!_encKey) {
    const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
    const jwk = await crypto.subtle.exportKey("jwk", key);
    localStorage.setItem(ENC_KEY_NAME, JSON.stringify(jwk));
    _encKey = key;
  }
  return _encKey;
}

async function encryptData(plaintext) {
  try {
    const key = await ensureEncKey();
    if (!key) return plaintext;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(plaintext);
    const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, key, encoded);
    const combined = new Uint8Array(iv.length + ciphertext.byteLength);
    combined.set(iv);
    combined.set(new Uint8Array(ciphertext), iv.length);
    return btoa(String.fromCharCode(...combined));
  } catch (e) {
    return plaintext;
  }
}

async function decryptData(ciphertextB64) {
  try {
    const key = await ensureEncKey();
    if (!key) return ciphertextB64;
    const combined = new Uint8Array(atob(ciphertextB64).split('').map(c => c.charCodeAt(0)));
    const iv = combined.slice(0, 12);
    const ciphertext = combined.slice(12);
    const plaintext = await crypto.subtle.decrypt({ name: "AES-GCM", iv: iv }, key, ciphertext);
    return new TextDecoder().decode(plaintext);
  } catch (e) {
    return ciphertextB64;
  }
}

/* ============ IndexedDB Layer for Large Media ============ */
const IDB_NAME = "mct-media";
const IDB_STORE = "media";
let _idb = null;
let _idbReady = null;

function openIDB() {
  if (_idbReady) return _idbReady;
  _idbReady = new Promise((resolve, reject) => {
    if (!window.indexedDB) { resolve(null); return; }
    const req = window.indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => { req.result.createObjectStore(IDB_STORE, { keyPath: "id" }); };
    req.onsuccess = () => { _idb = req.result; resolve(_idb); };
    req.onerror = () => { resolve(null); };
  });
  return _idbReady;
}

async function idbPut(key, blob) {
  const db = await openIDB();
  if (!db) return null;
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readwrite");
    tx.objectStore(IDB_STORE).put({ id: key, data: blob });
    tx.oncomplete = () => resolve(key);
    tx.onerror = () => reject(tx.error);
  });
}

async function idbGet(key) {
  const db = await openIDB();
  if (!db) return null;
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readonly");
    const req = tx.objectStore(IDB_STORE).get(key);
    req.onsuccess = () => resolve(req.result ? req.result.data : null);
    req.onerror = () => reject(tx.error);
  });
}

async function idbDel(key) {
  const db = await openIDB();
  if (!db) return;
  const tx = db.transaction(IDB_STORE, "readwrite");
  tx.objectStore(IDB_STORE).delete(key);
}

/* ============ Store (لایه داده اصلی) ============ */
let data;

function load() {
  let raw = null;
  try {
    raw = localStorage.getItem(KEY);
    data = JSON.parse(raw) || null;
  } catch (e) {
    data = null;
    if (raw) {
      try {
        if (!localStorage.getItem(KEY + ":recovery"))
          localStorage.setItem(KEY + ":recovery", raw);
      } catch (recoveryError) { console.error("MCT: failed to preserve corrupt data", recoveryError); }
      console.error("MCT: stored data is invalid JSON; a recovery copy was attempted.", e);
    }
  }
  if (!data) { data = JSON.parse(JSON.stringify(DEF)); return; }
  if (data.v < 4) {
    (data.members || []).forEach(m => { if (m.phone && !m.phones) m.phones = [m.phone]; if (!m.phones) m.phones = []; });
    data.extra = data.extra || [];
    data.v = 4;
  }
  if (data.v < 5) {
    data.groups = data.groups || ["عمومی"];
    (data.members || []).forEach(m => { if (!m.group) m.group = "عمومی"; });
    data.v = 5;
  }
  if (data.v < 7) {
    (data.members || []).forEach(m => {
      if (m.privateNote == null) m.privateNote = "";
      if (m.supporterId == null) m.supporterId = null;
      if (m.needs == null) m.needs = [];
      if (m.consentContact == null) m.consentContact = true;
      if (m.consentPhoto == null) m.consentPhoto = true;
      if (m.careFlag == null) m.careFlag = false;
    });
    data.v = 7;
  }
  if (data.v < 8) {
    data.users = data.users && data.users.length ? data.users : [{ id: "u-admin", name: "مدیر", pin: "0000", role: "admin" }];
    if (!data.currentUserId) data.currentUserId = null;
    data.v = 8;
  }
  if (data.v < 9) {
    data.period = data.period || { title: "دوره جاری", attendIds: [], feeIds: [], hwIds: [], note: "" };
    data.doorChecks = data.doorChecks || {};
    if (data.settings && data.settings.feeDeadlineDays == null) data.settings.feeDeadlineDays = 1;
    data.v = 9;
  }
  if (data.v < 11) {
    data.users = data.users && data.users.length ? data.users : [{ id: "u-admin", name: "مدیر", pin: "0000", role: "admin" }];
    data.period = data.period || { title: "دوره جاری", attendIds: [], feeIds: [], hwIds: [], note: "" };
    data.doorChecks = data.doorChecks || {};
    (data.members || []).forEach(m => {
      if (!Array.isArray(m.phones)) m.phones = m.phone ? [m.phone] : [];
      if (!m.roles) m.roles = [];
      if (m.consentContact == null) m.consentContact = true;
      if (m.consentPhoto == null) m.consentPhoto = true;
    });
    data.v = 11;
  }
  if (data.v < 12) {
    data.activityLog = data.activityLog || [];
    if (data.settings && data.settings.lastBackupAt === undefined) data.settings.lastBackupAt = null;
    if (data.settings && data.settings.autoTheme == null) data.settings.autoTheme = false;
    data.v = 12;
  }
  if (data.v < 13) {
    if (data.settings) { if (data.settings.a11y == null) data.settings.a11y = false; if (data.settings.focusMode == null) data.settings.focusMode = false; }
    (data.members || []).forEach(m => { if (m.streak == null) m.streak = 0; });
    data.v = 13;
  }
  if (data.v < 14) {
    data.assignments = data.assignments || { attend: {}, fee: {} };
    if (!data.assignments.attend) data.assignments.attend = {};
    if (!data.assignments.fee) data.assignments.fee = {};
    if (data.settings && data.settings.onlyMine == null) data.settings.onlyMine = false;
    data.v = 14;
  }
  if (data.v < 15) {
    data.pinned = data.pinned || [];
    data.sessionNotes = data.sessionNotes || {};
    if (data.settings) { if (data.settings.oled == null) data.settings.oled = false; if (data.settings.smartSort == null) data.settings.smartSort = true; }
    data.v = 15;
  }
  if (data.v < 16) {
    data.undoStack = data.undoStack || [];
    data.v = 16;
  }
  if (data.v < 17) { data.v = 17; }
  if (data.v < 18) {
    data.activityLog = data.activityLog || [];
    data.assignments = data.assignments || { attend: {}, fee: {} };
    data.pinned = data.pinned || [];
    data.sessionNotes = data.sessionNotes || {};
    data.undoStack = data.undoStack || [];
    data.v = 18;
  }
  if (data.v < 19) { data.v = 19; }
  if (data.v < 20) { data.v = 20; }
  if (data.v < 21) { data.v = 21; }
  if (data.v < 22) { data.v = 22; }
  if (data.v < 23) { data.pinnedMembers = data.pinnedMembers || []; data.v = 23; }
  if (data.v < 24) { data.pinnedMembers = data.pinnedMembers || data.pinned || []; data.v = 24; }
  if (data.v < 25) { data.tasks = data.tasks || []; data.v = 25; }
  data.settings = Object.assign({}, DEF.settings, data.settings || {});
  data.groups = data.groups || ["عمومی"];
}

const save = () => {
  try {
    const raw = JSON.stringify(data);
    localStorage.setItem(KEY, raw);
    return true;
  } catch (e) {
    console.error("MCT: Save failed", e);
    return false;
  }
};

load();

const newStore = () => ({ ...DEF });

const StoreObj = {
  get: () => data,
  save,
  reset: () => {
    const previous = data;
    data = JSON.parse(JSON.stringify(DEF));
    let saved = false;
    try { saved = save() !== false; } catch (e) { saved = false; }
    if (!saved) { data = previous; return false; }
    return true;
  },
  importObj: (input) => {
    if (!input || typeof input !== "object" || Array.isArray(input) || !Array.isArray(input.members))
      throw new Error("ساختار فایل پشتیبان معتبر نیست");
    let o;
    try { o = JSON.parse(JSON.stringify(input)); } catch (e) { throw new Error("محتوای فایل قابل پردازش نیست"); }
    const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
    o = Object.assign({}, JSON.parse(JSON.stringify(DEF)), o);
    const arrayKeys = ["members", "classes", "extra", "homework", "tasks", "groups", "users", "pinned", "pinnedMembers", "activityLog", "undoStack"];
    for (const k of arrayKeys) if (o[k] != null && !Array.isArray(o[k])) throw new Error("ساختار بخش «" + k + "» معتبر نیست");
    for (const k of ["sessions", "fees", "doorChecks", "sessionNotes", "assignments", "period"]) if (o[k] != null && !isObj(o[k])) throw new Error("ساختار بخش «" + k + "» معتبر نیست");
    data = o;
    save();
    return true;
  }
};

export { KEY, newId, DEF, newStore, StoreObj as Store, encryptData, decryptData, ensureEncKey, openIDB, idbPut, idbGet, idbDel };

