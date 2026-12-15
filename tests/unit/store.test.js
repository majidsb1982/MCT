import { test } from 'node:test';
import assert from 'node:assert';

/**
 * MCT Store Layer Unit Tests
 * تست واحد لایه ذخیره‌سازی داده‌ها (Store) — بارگذاری ماژول core.js به‌صورت ESM
 */

/* ============ Mock browser globals ============ */
function defineGlobal(name, value) {
  Object.defineProperty(globalThis, name, { value, writable: true, configurable: true });
}

defineGlobal('window', {
  addEventListener: () => {},
  removeEventListener: () => {},
  location: { origin: 'http://localhost', search: '' },
  matchMedia: () => ({ matches: false, addEventListener: () => {} }),
});
defineGlobal('document', {
  addEventListener: () => {},
  removeEventListener: () => {},
  createElement: () => ({}),
  querySelector: () => null,
  body: { appendChild: () => {} },
  documentElement: {
    classList: { add: () => {}, remove: () => {}, toggle: () => {} },
    contains: () => false,
  },
  location: { origin: 'http://localhost', search: '' },
  getElementById: () => null,
});
defineGlobal('navigator', { onLine: true, userAgent: 'test' });
defineGlobal('localStorage', {
  _store: {},
  getItem(k) {
    return this._store[k] || null;
  },
  setItem(k, v) {
    this._store[k] = String(v);
  },
  removeItem(k) {
    delete this._store[k];
  },
  clear() {
    this._store = {};
  },
});
defineGlobal('self', globalThis);
defineGlobal('caches', {
  keys: () => Promise.resolve([]),
  open: () =>
    Promise.resolve({ match: () => Promise.resolve(undefined), put: () => Promise.resolve() }),
});
defineGlobal('Notification', { permission: 'default' });
/* Web Crypto mock — encryption layer degrades gracefully without real crypto */
defineGlobal('crypto', {
  subtle: {
    generateKey: async () => ({}),
    exportKey: async () => ({}),
    importKey: async () => ({}),
    // encrypt/decrypt mirrorsBytes: برای تست دوره encrypt→decrypt باز می‌گرداند
    encrypt: async (_iv, _key, pt) => new Uint8Array(pt).slice(),
    decrypt: async (_iv, _key, ct) => new Uint8Array(ct),
  },
  getRandomValues: arr => {
    for (let i = 0; i < arr.length; i++) arr[i] = (i * 7 + 3) % 256;
    return arr;
  },
});
defineGlobal('TextEncoder', class {
  encode(s) { return new Uint8Array(Buffer.from(s, 'utf8')); }
});
defineGlobal('TextDecoder', class {
  decode(b) { return Buffer.from(b).toString('utf8'); }
});
defineGlobal('btoa', s => Buffer.from(s, 'latin1').toString('base64'));
defineGlobal('atob', s => Buffer.from(s, 'base64').toString('latin1'));

// Load core.js which defines Store on window
await import('../../js/core.js');
const Store = globalThis.window.Store;
assert.ok(Store, 'core.js should expose window.Store');

test('Store.load initializes with default data when no localStorage', async () => {
  const data = Store.get();
  assert.ok(data);
  assert.strictEqual(data.v, 27);
  assert.ok(Array.isArray(data.members));
  assert.ok(Array.isArray(data.classes));
  assert.ok(data.settings);
  assert.strictEqual(data.users[0].status, 'active');
});

test('Store.save and Store.get round-trip', async () => {
  const d = Store.get();
  d.settings.className = 'تست کلاس';
  assert.strictEqual(await Store.save(), true);

  const retrieved = Store.get();
  assert.strictEqual(retrieved.settings.className, 'تست کلاس');
});

test('Store.importObj validates structure', async () => {
  // Invalid: array instead of object
  let threw = false;
  try {
    await Store.importObj([1, 2, 3]);
  } catch (e) {
    threw = true;
  }
  assert.strictEqual(threw, true);

  // Invalid: missing members array
  threw = false;
  try {
    await Store.importObj({});
  } catch (e) {
    threw = true;
  }
  assert.strictEqual(threw, true);

  // Valid import
  const valid = {
    v: 25,
    members: [{ id: 'm1', name: ' تست ', phones: [], roles: [], group: 'عمومی' }],
    classes: [{ dow: 3, start: '19:00', end: '21:00' }],
    settings: { color: 'blue' },
  };
  assert.doesNotThrow(async () => await Store.importObj(valid));
  const after = Store.get();
  assert.strictEqual(after.members[0].name, 'تست');
});

test('Store.importObj rejects reserved member IDs', async () => {
  const invalid = {
    v: 25,
    members: [{ id: '__proto__', name: 'Bad' }],
    classes: [],
    settings: {},
  };
  let threw = false;
  try {
    await Store.importObj(invalid);
  } catch (e) {
    threw = true;
  }
  assert.strictEqual(threw, true);
});

test('Store.reset restores defaults', async () => {
  const d = Store.get();
  d.settings.className = 'modified';
  await Store.save();

  const resetOk = await Store.reset();
  assert.strictEqual(resetOk, true);
  const after = Store.get();
  assert.strictEqual(after.settings.className, 'کلاس من');
});

test('Store.uid generates unique IDs', async () => {
  const id1 = Store.uid();
  const id2 = Store.uid();
  assert.strictEqual(typeof id1, 'string');
  assert.notStrictEqual(id1, id2);
  assert.ok(id1.length > 0);
});

test('decodeStoredData reads encrypted and legacy plaintext state safely', async () => {
  const { encryptData, decodeStoredData } = await import('../../js/modules/store.js');
  const state = { v: 25, members: [{ id: 'm1', name: 'عضو نمونه' }] };
  const encrypted = await encryptData(JSON.stringify(state));
  assert.deepStrictEqual(await decodeStoredData(encrypted), state);
  assert.deepStrictEqual(await decodeStoredData(JSON.stringify(state)), state);
  await assert.rejects(() => decodeStoredData('mct:e1:invalid-envelope'));
});

test('core reload decrypts persisted data before parsing it', async () => {
  const { encryptData } = await import('../../js/modules/store.js?v=132');
  const state = {
    ...Store.get(),
    members: [{ id: 'persisted-member', name: 'عضو ذخیره‌شده' }],
  };
  localStorage.setItem('mct:data', await encryptData(JSON.stringify(state)));
  await import('../../js/core.js?encrypted-reload-test');
  assert.strictEqual(globalThis.window.Store.get().members[0].id, 'persisted-member');
  assert.strictEqual(globalThis.window.MCT_STORAGE_RECOVERY_REQUIRED, false);
});

test('unreadable encrypted data is preserved and writes stay blocked until backup import', async () => {
  const raw = 'mct:e1:broken-envelope';
  localStorage.setItem('mct:data', raw);
  await import('../../js/core.js?corrupt-reload-test');
  assert.strictEqual(globalThis.window.MCT_STORAGE_RECOVERY_REQUIRED, true);
  assert.strictEqual(localStorage.getItem('mct:data:recovery'), raw);
  assert.strictEqual(await globalThis.window.Store.save(), false);
  assert.strictEqual(localStorage.getItem('mct:data'), raw);

  const recovered = {
    v: 25,
    members: [{ id: 'recovered-member', name: 'عضو بازیابی‌شده' }],
    classes: [],
    settings: {},
  };
  assert.strictEqual(await globalThis.window.Store.importObj(recovered), true);
  assert.strictEqual(globalThis.window.MCT_STORAGE_RECOVERY_REQUIRED, false);
  assert.strictEqual(globalThis.window.Store.get().members[0].id, 'recovered-member');
});

test('encryptData/decryptData round-trip', async () => {
  const { encryptData, decryptData } = await import('../../js/modules/store.js');
  const secret = 'دادهٔ رازندهٔ تست ۱۲۳';
  const enc = await encryptData(secret);
  assert.ok(enc.startsWith('mct:e1:'), 'Encrypted value should carry prefix');
  const dec = await decryptData(enc);
  assert.strictEqual(dec, secret, 'Decrypted value should round-trip');
  // Plaintext passes through unchanged
  assert.strictEqual(await decryptData('plain-text'), 'plain-text');
});

test('queued save snapshots reflect rollback from an earlier failed write', async () => {
  const d = Store.get();
  const previousName = d.settings.className;
  const previousTheme = d.settings.theme;
  const originalSetItem = localStorage.setItem;
  let failNextDataWrite = true;
  localStorage.setItem = function (key, value) {
    if (key === 'mct:data' && failNextDataWrite) {
      failNextDataWrite = false;
      throw new Error('simulated storage quota failure');
    }
    return originalSetItem.call(this, key, value);
  };

  try {
    d.settings.className = 'تغییر ناموفق';
    const firstSave = Store.save().then(saved => {
      if (!saved) d.settings.className = previousName;
      return saved;
    });
    d.settings.theme = 'dark';
    const secondSave = Store.save();

    const [firstResult, secondResult] = await Promise.all([firstSave, secondSave]);
    assert.strictEqual(firstResult, false);
    assert.strictEqual(secondResult, true);

    const { decryptData } = await import('../../js/modules/store.js');
    const persisted = JSON.parse(await decryptData(localStorage.getItem('mct:data')));
    assert.strictEqual(persisted.settings.className, previousName);
    assert.strictEqual(persisted.settings.theme, 'dark');
  } finally {
    localStorage.setItem = originalSetItem;
    d.settings.className = previousName;
    d.settings.theme = previousTheme;
  }
});

console.log('✅ Store layer unit tests completed successfully');


test('schema v25 migration marks existing users active without changing identity, role, or PIN material', async () => {
  const legacyUsers = [
    {
      id: 'legacy-admin',
      name: 'مدیر قدیمی',
      role: 'admin',
      pinHash: { h: 'unchanged-hash', s: 'unchanged-salt', i: 1200 },
    },
    { id: 'legacy-support', name: 'حامی قدیمی', role: 'support', pin: '2468' },
    { id: 'legacy-follow', name: 'پیگیر قدیمی', role: 'follow' },
    { id: 'legacy-view', name: 'مشاهده‌گر قدیمی', role: 'view' },
  ];
  const fixture = {
    v: 25,
    users: legacyUsers,
    currentUserId: 'legacy-support',
    members: [],
    classes: [],
    settings: {},
  };

  localStorage.clear();
  localStorage.setItem('mct:data', JSON.stringify(fixture));
  await import('../../js/core.js?user-lifecycle-migration-test');

  const migrated = globalThis.window.Store.get();
  assert.strictEqual(migrated.v, 27);
  assert.strictEqual(migrated.currentUserId, 'legacy-support');
  assert.deepStrictEqual(
    migrated.users.map(user => ({
      id: user.id,
      name: user.name,
      role: user.role,
      status: user.status,
      pin: user.pin,
      pinHash: user.pinHash,
    })),
    [
      {
        id: 'legacy-admin',
        name: 'مدیر قدیمی',
        role: 'admin',
        status: 'active',
        pin: undefined,
        pinHash: { h: 'unchanged-hash', s: 'unchanged-salt', i: 1200 },
      },
      {
        id: 'legacy-support',
        name: 'حامی قدیمی',
        role: 'support',
        status: 'active',
        pin: '2468',
        pinHash: undefined,
      },
      {
        id: 'legacy-follow',
        name: 'پیگیر قدیمی',
        role: 'follow',
        status: 'active',
        pin: undefined,
        pinHash: undefined,
      },
      {
        id: 'legacy-view',
        name: 'مشاهده‌گر قدیمی',
        role: 'view',
        status: 'active',
        pin: undefined,
        pinHash: undefined,
      },
    ]
  );
  assert.strictEqual(
    await globalThis.window.Store.importObj({
      ...fixture,
      users: legacyUsers.map(user => ({ ...user })),
    }),
    true
  );
  const imported = globalThis.window.Store.get();
  assert.strictEqual(imported.v, 27);
  assert.strictEqual(imported.users.every(user => user.status === 'active'), true);
  assert.strictEqual(imported.currentUserId, 'legacy-support');

});


test('schema v26 migration initializes a dedicated administrative audit log', async () => {
  const fixture = {
    v: 26,
    users: [{ id: 'legacy-admin', name: 'مدیر', role: 'admin', status: 'inactive' }],
    currentUserId: 'legacy-admin',
    members: [],
    classes: [],
    settings: {},
  };
  localStorage.clear();
  localStorage.setItem('mct:data', JSON.stringify(fixture));
  await import('../../js/core.js?admin-audit-migration');

  const migrated = globalThis.window.Store.get();
  assert.strictEqual(migrated.v, 27);
  assert.deepStrictEqual(migrated.adminAuditLog, []);
  assert.strictEqual(migrated.users[0].status, 'inactive');
  assert.strictEqual(migrated.currentUserId, 'legacy-admin');
});


test('administrative audit history survives validated backup import', async () => {
  localStorage.clear();
  await import('../../js/core.js?admin-audit-backup-roundtrip');

  const event = {
    id: 'audit-backup-1',
    actorId: 'audit-admin',
    action: 'user.deactivate',
    targetIds: ['audit-user'],
    before: { status: 'active', role: 'view', permissionGrants: [] },
    after: { status: 'inactive', role: 'view', permissionGrants: [] },
    occurredAt: '2026-12-10T08:00:00.000Z',
    outcome: 'success',
  };
  const imported = await globalThis.window.Store.importObj({
    v: 27,
    members: [],
    users: [{ id: 'audit-admin', name: 'مدیر', role: 'admin', status: 'active' }],
    currentUserId: 'audit-admin',
    adminAuditLog: [event],
    settings: {},
  });

  assert.strictEqual(imported, true);
  assert.deepStrictEqual(globalThis.window.Store.get().adminAuditLog, [event]);
});


test('backup import strips private fields from untrusted administrative audit events', async () => {
  localStorage.clear();
  await import('../../js/core.js?sanitize-imported-admin-audit');

  const imported = await globalThis.window.Store.importObj({
    v: 27,
    members: [],
    users: [{ id: 'audit-admin', name: 'مدیر', role: 'admin', status: 'active' }],
    currentUserId: 'audit-admin',
    settings: {},
    adminAuditLog: [{
      id: 'audit-import-1',
      actorId: 'audit-admin',
      action: 'user.deactivate',
      targetIds: ['audit-target'],
      before: {
        status: 'active',
        role: 'view',
        permissionGrants: ['reports'],
        pin: '1234',
        privateNote: 'یادداشت محرمانه',
      },
      after: {
        status: 'inactive',
        role: 'view',
        permissionGrants: [],
        pinHash: 'secret-hash',
      },
      occurredAt: '2026-12-11T08:00:00.000Z',
      outcome: 'success',
      privateNote: 'یادداشت محرمانه',
      credential: 'secret-token',
    }],
  });

  assert.strictEqual(imported, true);
  assert.deepStrictEqual(globalThis.window.Store.get().adminAuditLog, [{
    id: 'audit-import-1',
    actorId: 'audit-admin',
    action: 'user.deactivate',
    targetIds: ['audit-target'],
    before: { status: 'active', role: 'view', permissionGrants: ['reports'] },
    after: { status: 'inactive', role: 'view', permissionGrants: [] },
    occurredAt: '2026-12-11T08:00:00.000Z',
    outcome: 'success',
  }]);
});
