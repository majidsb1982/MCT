/**
 * MCT Core — Entry point (ES Modules)
 * import می‌کند از ماژول‌ها و globals را برای pages.js, features.js, app.js ایجاد می‌کند
 */
import {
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
} from './modules/calendar.js?v=135';
import {
  encryptData,
  decryptData,
  decodeStoredData,
  ensureEncKey,
  openIDB,
  idbPut,
  idbGet,
  idbDel,
  StoreModule,
  DEF,
  newId,
} from './modules/store.js?v=135';
import { nextClass as calculateNextClass } from './modules/schedule.js?v=135';

// ============ Expose Calendar as Jalali (global) ============
window.Jalali = { toJ, toG, mLen, today, fmt, toFa, toKey, fromKey, dow, MN, DN };

// ============ Expose Store (global) ============
let data;
let loadError = null;
let saveQueue = Promise.resolve();
const KEY = 'mct:data';

function migrateUserLifecycle(target) {
  if (Number(target.v) >= 26) return target;
  target.users = Array.isArray(target.users) ? target.users : [];
  target.users.forEach(user => {
    if (user && typeof user === 'object' && user.status == null) user.status = 'active';
  });
  target.v = 26;
  return target;
}

const ADMIN_AUDIT_CAPABILITIES = new Set([
  'home', 'attend', 'fees', 'members', 'homework', 'tasks', 'settings', 'help',
  'more', 'reports', 'privateNotes', 'delete', 'backup', 'report', 'shareSupport', 'edit',
]);

function sanitizeImportedAdminAuditState(state) {
  if (!state || typeof state !== 'object' || Array.isArray(state)) return null;
  const permissionGrants = Array.isArray(state.permissionGrants)
    ? [...new Set(
        state.permissionGrants
          .filter(permission => ADMIN_AUDIT_CAPABILITIES.has(permission))
          .slice(0, 50)
      )]
    : [];
  return {
    status: state.status === 'inactive' ? 'inactive' : 'active',
    role: typeof state.role === 'string' ? state.role.slice(0, 40) : '',
    permissionGrants,
  };
}

function sanitizeImportedAdminAuditEvent(event) {
  if (!event || typeof event !== 'object' || Array.isArray(event)) return null;
  const allowedActions = ['user.deactivate', 'user.restore', 'permission.grant', 'permission.revoke'];
  if (
    typeof event.id !== 'string' || !event.id.length || event.id.length > 128 ||
    typeof event.actorId !== 'string' || !event.actorId.length || event.actorId.length > 128 ||
    !allowedActions.includes(event.action) ||
    event.outcome !== 'success' ||
    !Array.isArray(event.targetIds)
  ) return null;

  const targetIds = [...new Set(
    event.targetIds.filter(id => typeof id === 'string' && id.length > 0 && id.length <= 128)
  )].slice(0, 50);
  const occurredAt = new Date(event.occurredAt);
  if (!targetIds.length || Number.isNaN(occurredAt.getTime())) return null;

  return {
    id: event.id,
    actorId: event.actorId,
    action: event.action,
    targetIds,
    before: sanitizeImportedAdminAuditState(event.before),
    after: sanitizeImportedAdminAuditState(event.after),
    occurredAt: occurredAt.toISOString(),
    outcome: 'success',
  };
}

function migrateAdminAudit(target) {
  target.adminAuditLog = Array.isArray(target.adminAuditLog)
    ? target.adminAuditLog.map(sanitizeImportedAdminAuditEvent).filter(Boolean).slice(0, 200)
    : [];
  if (Number(target.v) < 27) target.v = 27;
  return target;
}

async function internalLoad() {
  let raw = null;
  try {
    raw = localStorage.getItem(KEY);
    data = raw === null ? null : await decodeStoredData(raw);
  } catch (e) {
    data = null;
    loadError = e;
    if (raw !== null) {
      try {
        if (!localStorage.getItem(KEY + ':recovery')) localStorage.setItem(KEY + ':recovery', raw);
      } catch (recoveryError) {
        console.error('MCT: failed to preserve stored data for recovery', recoveryError);
      }
    }
    console.error('MCT: stored data could not be decoded; writes are locked to protect the original data.', e);
  }

  if (!data) {
    data = JSON.parse(JSON.stringify(DEF));
    if (loadError) {
      window.MCT_STORAGE_RECOVERY_REQUIRED = true;
      if (typeof window.toast === 'function') {
        window.toast('اطلاعات قبلی قابل خواندن نیست؛ دادهٔ اصلی حفظ شده است. برای ادامه، نسخهٔ پشتیبان معتبر را بازیابی کنید.');
      }
    }
    return;
  }
  window.MCT_STORAGE_RECOVERY_REQUIRED = false;

  // Migration chain (v4 → v27)
  if (data.v < 4) {
    (data.members || []).forEach(m => {
      if (m.phone && !m.phones) m.phones = [m.phone];
      if (!m.phones) m.phones = [];
    });
    data.extra = data.extra || [];
    data.v = 4;
  }
  if (data.v < 5) {
    data.groups = data.groups || ['عمومی'];
    (data.members || []).forEach(m => {
      if (!m.group) m.group = 'عمومی';
    });
    data.v = 5;
  }
  if (data.v < 7) {
    (data.members || []).forEach(m => {
      if (m.privateNote == null) m.privateNote = '';
      if (m.supporterId == null) m.supporterId = null;
      if (m.needs == null) m.needs = [];
      if (m.consentContact == null) m.consentContact = true;
      if (m.consentPhoto == null) m.consentPhoto = true;
      if (m.careFlag == null) m.careFlag = false;
    });
    data.v = 7;
  }
  if (data.v < 8) {
    data.users =
      data.users && data.users.length
        ? data.users
        : [{ id: 'u-admin', name: 'مدیر', pin: '0000', role: 'admin' }];
    if (!data.currentUserId) data.currentUserId = null;
    data.v = 8;
  }
  if (data.v < 9) {
    data.period = data.period || {
      title: 'دوره جاری',
      attendIds: [],
      feeIds: [],
      hwIds: [],
      note: '',
    };
    data.doorChecks = data.doorChecks || {};
    if (data.settings && data.settings.feeDeadlineDays == null) data.settings.feeDeadlineDays = 1;
    data.v = 9;
  }
  if (data.v < 11) {
    data.users =
      data.users && data.users.length
        ? data.users
        : [{ id: 'u-admin', name: 'مدیر', pin: '0000', role: 'admin' }];
    data.period = data.period || {
      title: 'دوره جاری',
      attendIds: [],
      feeIds: [],
      hwIds: [],
      note: '',
    };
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
    if (data.settings && data.settings.lastBackupAt === undefined)
      data.settings.lastBackupAt = null;
    if (data.settings && data.settings.autoTheme == null) data.settings.autoTheme = false;
    data.v = 12;
  }
  if (data.v < 13) {
    if (data.settings) {
      if (data.settings.a11y == null) data.settings.a11y = false;
      if (data.settings.focusMode == null) data.settings.focusMode = false;
    }
    (data.members || []).forEach(m => {
      if (m.streak == null) m.streak = 0;
    });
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
    if (data.settings) {
      if (data.settings.oled == null) data.settings.oled = false;
      if (data.settings.smartSort == null) data.settings.smartSort = true;
    }
    data.v = 15;
  }
  if (data.v < 16) {
    data.undoStack = data.undoStack || [];
    data.v = 16;
  }
  if (data.v < 17) {
    data.v = 17;
  }
  if (data.v < 18) {
    data.activityLog = data.activityLog || [];
    data.assignments = data.assignments || { attend: {}, fee: {} };
    data.pinned = data.pinned || [];
    data.sessionNotes = data.sessionNotes || {};
    data.undoStack = data.undoStack || [];
    data.v = 18;
  }
  if (data.v < 19) {
    data.v = 19;
  }
  if (data.v < 20) {
    data.v = 20;
  }
  if (data.v < 21) {
    data.v = 21;
  }
  if (data.v < 22) {
    data.v = 22;
  }
  if (data.v < 23) {
    data.pinnedMembers = data.pinnedMembers || [];
    data.v = 23;
  }
  if (data.v < 24) {
    data.pinnedMembers = data.pinnedMembers || data.pinned || [];
    data.v = 24;
  }
  if (data.v < 25) {
    data.tasks = data.tasks || [];
    data.v = 25;
  }
  data.settings = Object.assign({}, StoreModule.DEF.settings, data.settings || {});
  data.groups = data.groups || ['عمومی'];
  migrateUserLifecycle(data);
  migrateAdminAudit(data);
}

await internalLoad().catch(() => {
  console.error('MCT: Failed to load data');
});

window.Store = {
  get: () => data,
  save: async () => {
    if (loadError) return false;
    const write = saveQueue.then(async () => {
      // Yield once so the caller of a failed earlier save can roll back before
      // this queued snapshot is captured.
      await new Promise(resolve => setTimeout(resolve, 0));
      let raw;
      try {
        raw = JSON.stringify(data);
      } catch (e) {
        console.error('MCT: Save serialization failed', e);
        return false;
      }
      const encrypted = await encryptData(raw);
      localStorage.setItem(KEY, encrypted);
      return true;
    });
    saveQueue = write.catch(() => false);
    try {
      return await write;
    } catch (e) {
      console.error('MCT: Save failed', e);
      return false;
    }
  },
  reset: async () => {
    if (loadError) return false;
    const previous = data;
    data = JSON.parse(JSON.stringify(DEF));
    let saved = false;
    try {
      saved = (await window.Store.save()) !== false;
    } catch (e) {
      saved = false;
    }
    if (!saved) {
      data = previous;
      return false;
    }
    return true;
  },
  importObj: async input => {
    if (
      !input ||
      typeof input !== 'object' ||
      Array.isArray(input) ||
      !Array.isArray(input.members)
    )
      throw new Error('ساختار فایل پشتیبان معتبر نیست');
    let o;
    try {
      o = JSON.parse(JSON.stringify(input));
    } catch (e) {
      throw new Error('محتوای فایل قابل پردازش نیست');
    }
    const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
    o = Object.assign({}, JSON.parse(JSON.stringify(DEF)), o);
    const arrayKeys = [
      'members',
      'classes',
      'extra',
      'homework',
      'tasks',
      'groups',
      'users',
      'pinned',
      'pinnedMembers',
      'activityLog',
      'adminAuditLog',
      'undoStack',
    ];
    for (const k of arrayKeys)
      if (o[k] != null && !Array.isArray(o[k]))
        throw new Error('ساختار بخش «' + k + '» معتبر نیست');
    for (const k of ['sessions', 'fees', 'doorChecks', 'sessionNotes', 'assignments', 'period'])
      if (o[k] != null && !isObj(o[k])) throw new Error('ساختار بخش «' + k + '» معتبر نیست');
    if (Array.isArray(o.members))
      o.members.forEach(m => {
        if (m && typeof m.name === 'string') m.name = m.name.trim();
        if (m && m.id && ['__proto__', 'prototype', 'constructor'].indexOf(m.id) >= 0)
          throw new Error('شناسه‌ی «' + m.id + '» برای عضو مجاز نیست');
      });
    const previous = data;
    const previousLoadError = loadError;
    data = o;
    loadError = null;
    migrateUserLifecycle(data);
    migrateAdminAudit(data);
    const saved = await window.Store.save();
    if (saved === false) {
      data = previous;
      loadError = previousLoadError;
      return false;
    }
    window.MCT_STORAGE_RECOVERY_REQUIRED = false;
    return true;
  },
  uid: StoreModule.newId,
};

// Shared schedule lookup used by the home countdown and session reminders.
window.nextClass = (now = new Date()) => calculateNextClass(window.Store.get() || {}, now);

// ============ Expose UI helpers (globals) ============
// 공급دهی helpers (debounce, toast, esc, playAud, safeMedia, …) توسط js/modules/ui.js
// (هم‌زمان با core.js لود می‌شود) بر روی window صادر می‌شوند.

// ============ Expose storage helpers ============
window.encryptData = encryptData;
window.decryptData = decryptData;
window.ensureEncKey = ensureEncKey;
window.openIDB = openIDB;
window.idbPut = idbPut;
window.idbGet = idbGet;
window.idbDel = idbDel;
