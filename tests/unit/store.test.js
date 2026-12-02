import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';

/**
 * MCT Store Layer Unit Tests
 * تست واحد لایه ذخیره‌سازی داده‌ها (Store)
 *
 * تست Skiマスک کردن core.js برای تست لایه Store بدون نیاز به مرورگر
 */

// Mock browser globals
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

// Load core.js which defines Store
const coreSrc = readFileSync(new URL('../../js/core.js', import.meta.url), 'utf8');

eval(coreSrc + '\nglobalThis.Store = Store;\nglobalThis.storageInfo = storageInfo;');

test('Store.load initializes with default data when no localStorage', () => {
  const data = Store.get();
  assert.ok(data);
  assert.strictEqual(data.v, 25);
  assert.ok(Array.isArray(data.members));
  assert.ok(Array.isArray(data.classes));
  assert.ok(data.settings);
});

test('Store.save and Store.get round-trip', () => {
  const d = Store.get();
  d.settings.className = 'تست کلاس';
  const saved = Store.save();
  assert.strictEqual(saved, true);

  const retrieved = Store.get();
  assert.strictEqual(retrieved.settings.className, 'تست کلاس');
});

test('Store.importObj validates structure', () => {
  // Invalid: array instead of object
  let threw = false;
  try {
    Store.importObj([1, 2, 3]);
  } catch (e) {
    threw = true;
  }
  assert.strictEqual(threw, true);

  // Invalid: missing members array
  threw = false;
  try {
    Store.importObj({});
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
  assert.doesNotThrow(() => Store.importObj(valid));
  const after = Store.get();
  assert.strictEqual(after.members[0].name, 'تست');
});

test('Store.importObj rejects reserved member IDs', () => {
  const invalid = {
    v: 25,
    members: [{ id: '__proto__', name: 'Bad' }],
    classes: [],
    settings: {},
  };
  let threw = false;
  try {
    Store.importObj(invalid);
  } catch (e) {
    threw = true;
  }
  assert.strictEqual(threw, true);
});

test('Store.reset restores defaults', () => {
  const d = Store.get();
  d.settings.className = 'modified';
  Store.save();

  const resetOk = Store.reset();
  assert.strictEqual(resetOk, true);
  const after = Store.get();
  assert.strictEqual(after.settings.className, 'کلاس من');
});

test('Store.uid generates unique IDs', () => {
  const id1 = Store.uid();
  const id2 = Store.uid();
  assert.strictEqual(typeof id1, 'string');
  assert.notStrictEqual(id1, id2);
  assert.ok(id1.length > 0);
});

test('storageInfo returns valid structure', () => {
  const info = storageInfo();
  assert.ok(info.ok);
  assert.ok(typeof info.bytes === 'number');
  assert.ok(typeof info.kb === 'number');
  assert.ok(typeof info.mb === 'string');
  assert.ok(typeof info.pct === 'number');
});

console.log('✅ Store layer unit tests completed successfully');
