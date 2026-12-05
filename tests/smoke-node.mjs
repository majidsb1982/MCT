// MCT Node smoke simulation — verifies module load order + core navigation
// without a real browser. Runs: ui.js -> core.js -> pages.js -> features.js -> app.js
// then exercises the home route and next-session calculation.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.env.MCT_ROOT || new URL('../', import.meta.url).pathname;
let errors = [];
const runtimeErrors = [];
const originalWarn = console.warn.bind(console);
const originalError = console.error.bind(console);
console.warn = (...args) => { if (args.some(value => value instanceof Error)) runtimeErrors.push(...args.filter(value => value instanceof Error)); originalWarn(...args); };
console.error = (...args) => { if (args.some(value => value instanceof Error)) runtimeErrors.push(...args.filter(value => value instanceof Error)); originalError(...args); };

function defineGlobal(name, value) {
  Object.defineProperty(globalThis, name, { value, writable: true, configurable: true });
}

const store = {};
defineGlobal('localStorage', {
  getItem(k) { return store[k] || null; },
  setItem(k, v) { store[k] = String(v); },
  removeItem(k) { delete store[k]; },
  clear() { Object.keys(store).forEach(k => delete store[k]); },
});
defineGlobal('crypto', {
  subtle: {
    generateKey: async () => ({ k: 'mock' }),
    exportKey: async () => ({ k: 'mock' }),
    importKey: async () => ({ k: 'mock' }),
    encrypt: async () => new ArrayBuffer(8),
    decrypt: async () => new Uint8Array([0]),
  },
  getRandomValues: arr => { for (let i = 0; i < arr.length; i++) arr[i] = i % 256; return arr; },
});
defineGlobal('TextEncoder', class { encode(s) { return new Uint8Array(Buffer.from(s, 'utf8')); } });
defineGlobal('TextDecoder', class { decode(b) { return Buffer.from(b).toString('utf8'); } });
defineGlobal('btoa', s => Buffer.from(s, 'latin1').toString('base64'));
defineGlobal('atob', s => Buffer.from(s, 'base64').toString('latin1'));

const el = (props = {}) => ({
  style: { setProperty() {}, removeProperty() {} },
  classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
  addEventListener() {},
  removeEventListener() {},
  setAttribute() {},
  getAttribute() { return null; },
  children: [],
  appendChild() {},
  remove() {},
  click() {},
  innerHTML: '',
  set innerHTML(v) { props.innerHTML = v; },
  get innerHTML() { return props.innerHTML || ''; },
  ...props,
});
const themeMeta = el({ setAttribute() {} });
const toastEl = el();
const appEl = el();
const navEl = el();
defineGlobal('document', {
  addEventListener() {}, removeEventListener() {},
  createElement() { return el(); },
  querySelector(s) {
    if (s === 'meta[name="theme-color"]') return themeMeta;
    const m = String(s).match(/^#([\w-]+)$/);
    return m ? this.getElementById(m[1]) : null;
  },
  querySelectorAll() { return []; },
  getElementById(id) {
    if (id === 'app') return appEl;
    if (id === 'toast') return toastEl;
    if (id === 'nav') return navEl;
    if (id === 'hdr') return el();
    if (id === 'themeBtn') return el();
    return null;
  },
  body: el({ appendChild(c) {} }),
  documentElement: el({ classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } } }),
  location: { origin: 'http://localhost', search: '' },
});
const windowMock = {
  addEventListener() {}, removeEventListener() {},
  location: { origin: 'http://localhost', search: '', href: '/' },
  matchMedia: () => ({ matches: false, addEventListener() {} }),
  history: { pushState() {}, replaceState() {}, state: null, back() {} },
  navigator: { onLine: true, userAgent: 'test', vibrate() {}, share() { return Promise.reject(); } },
};
defineGlobal('window', new Proxy(windowMock, {
  get(t, k) { return k in t ? t[k] : globalThis[k]; },
  set(t, k, v) { t[k] = v; globalThis[k] = v; return true; },
}));
defineGlobal('self', globalThis);
defineGlobal('matchMedia', () => ({ matches: false, addEventListener() {} }));
Object.keys(windowMock).forEach(k => {
  if (k !== 'window' && !(k in globalThis)) Object.defineProperty(globalThis, k, {
    get() { return windowMock[k]; },
    set(v) { windowMock[k] = v; },
    configurable: true,
  });
});
defineGlobal('caches', { keys: () => Promise.resolve([]), open: () => Promise.resolve({ match: () => Promise.resolve(undefined), put: () => Promise.resolve() }) });
defineGlobal('Notification', { permission: 'default' });
defineGlobal('URL', { createObjectURL: () => '', revokeObjectURL() {} });
defineGlobal('Blob', class {});
defineGlobal('FileReader', class {});
defineGlobal('indexedDB', { open: () => Promise.reject(new Error('no indexeddb in smoke')) });

function report(e) { errors.push(e); console.log('ERROR:', e && e.message ? e.message : String(e)); }

await import(path.join(ROOT, 'js/modules/ui.js'));
await import(path.join(ROOT, 'js/core.js'));

const classic = fs.readFileSync(path.join(ROOT, 'js/pages.js'), 'utf8') + '\n'
  + fs.readFileSync(path.join(ROOT, 'js/features.js'), 'utf8') + '\n'
  + fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8');
try { globalThis.eval(classic); } catch (e) { report(new Error('classic bundle: ' + (e && e.message ? e.message : e))); }

async function goPromise(route) {
  return new Promise(resolve => {
    try { globalThis.go(route); resolve(); } catch (e) { report(new Error('go(' + route + '): ' + e.message)); resolve(); }
    setTimeout(resolve, 0);
  });
}

await goPromise('home');
if (typeof window.nextClass !== 'function') report(new Error('nextClass helper is unavailable'));
if (!window.nextClass()) report(new Error('Default weekly schedule did not produce a next class'));

const d = globalThis.window.Store.get();
console.log('Store v:', d.v, 'members:', d.members.length, 'settings.theme:', d.settings.theme);
await globalThis.window.Store.save();
console.log('localStorage keys:', Object.keys(store).length);

const failures = errors.length + runtimeErrors.length;
console.log(failures === 0 ? '\nSMOKE OK' : '\nSMOKE FAILED (' + failures + ' errors)');
process.exit(failures === 0 ? 0 : 1);
