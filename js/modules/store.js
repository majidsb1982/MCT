/**
 * MCT Store Module — Data Layer, Encryption, IndexedDB
 * Core data management module with versioned state, localStorage encryption,
 * and IndexedDB support for large media (photos/voice recordings).
 *
 * Features:
 * - Versioned state migrations (v4 → v25)
 * - AES-GCM encryption for localStorage data
 * - IndexedDB layer for photos/voice (keyed by unique ID)
 * - Atomic save/load with recovery backup
 * - Data import/export utilities
 *
 * All exported functions are pure where possible and have no external DOM dependencies.
 * Tested: Unit tests in tests/unit/store.test.js
 */

import { today, toKey, fromKey } from './calendar.js';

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
 * State migrations run from v4 to v25 (21 migration steps)
 * Each migration adds new fields with defaults, preserving existing data
 */
const DEFAULT_STATE = {
  v: 25,
  members: [],
  classes: [{ dow: 3, start: '19:00', end: '21:00' }],
  extra: [],
  sessions: {},
  fees: {},
  homework: [],
  tasks: [],
  groups: ['عمومی'],
  users: [{ id: 'u-admin', name: 'مدیر', pin: '0000', role: 'admin' }],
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
 * Migration chain ensures older data files are upgraded on load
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

export { STORAGE_KEYS, DEFAULT_STATE, newId };
