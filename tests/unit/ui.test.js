/**
 * MCT UI Module Unit Tests
 * Tests for UI utility functions
 */
import { test } from 'node:test';
import assert from 'node:assert';

// Mock browser globals
function defineGlobal(name, value) {
  Object.defineProperty(globalThis, name, { value, writable: true, configurable: true });
}

defineGlobal('window', {
  addEventListener: () => {},
  removeEventListener: () => {},
  location: { origin: 'http://localhost', search: '' },
  localStorage: {
    store: {},
    getItem(key) { return this.store[key] || null; },
    setItem(key, val) { this.store[key] = String(val); },
    removeItem(key) { delete this.store[key]; },
    clear() { this.store = {}; },
  },
  crypto: {
    subtle: {
      generateKey: async () => ({}),
      exportKey: async () => ({}),
      importKey: async () => ({}),
      encrypt: async () => new ArrayBuffer(0),
      decrypt: async () => new ArrayBuffer(0),
    },
    getRandomValues: (arr) => { for (let i = 0; i < arr.length; i++) arr[i] = i; return arr; },
  },
  TextEncoder: class { encode(s) { return new Uint8Array(Buffer.from(s)); } },
  TextDecoder: class { decode(b) { return Buffer.from(b).toString(); } },
  btoa: (s) => Buffer.from(s).toString('base64'),
  atob: (s) => Buffer.from(s, 'base64').toString(),
  navigator: { vibrate: () => true },
  document: {
    querySelector: () => null,
    createElement: () => ({ style: {}, appendChild: () => {}, remove: () => {}, click: () => {} }),
    body: { appendChild: () => {} },
  },
  URL: { createObjectURL: () => '', revokeObjectURL: () => {} },
  Blob: class {},
  FileReader: class {},
});
/* helpers of ui.js use bare `document` */
defineGlobal('document', window.document);

const { debounce, toastUx, downloadBlob, toLatinDigits, nowHHMM, fmtAttTime, safeMedia, safeHtml, utf8B64, b64Utf8, esc, escAttr, escJs, toast, celebrate, haptic, copyTxt, shareTxt, avatar, waLink, callBtns, playAud, audBtn, recordVoice, ICONS, todayUI } = await import('../../js/modules/ui.js');

test('debounce - returns a function that delays execution', async () => {
  let callCount = 0;
  const fn = () => callCount++;
  const debounced = debounce(fn, 50);
  
  debounced();
  debounced();
  debounced();
  assert.equal(callCount, 0, 'Should not call immediately');
  
  await new Promise(r => setTimeout(r, 100));
  assert.equal(callCount, 1, 'Should call once after delay');
});

test('toLatinDigits - converts Persian digits', () => {
  assert.equal(toLatinDigits('۱۲۳'), '123');
  assert.equal(toLatinDigits('۴۵۶'), '456');
  assert.equal(toLatinDigits('۷۸۹'), '789');
  assert.equal(toLatinDigits('۰'), '0');
  assert.equal(toLatinDigits('abc'), 'abc');
});

test('toLatinDigits - converts Arabic digits', () => {
  assert.equal(toLatinDigits('٠١٢٣'), '0123');
  assert.equal(toLatinDigits('٤٥٦٧'), '4567');
  assert.equal(toLatinDigits('٨٩'), '89');
});

test('nowHHMM - returns time in HH:MM format', () => {
  const result = nowHHMM();
  assert.ok(/^\d{2}:\d{2}$/.test(result), 'Should match HH:MM format');
});

test('fmtAttTime - returns empty for null/undefined', () => {
  assert.equal(fmtAttTime(null), '');
  assert.equal(fmtAttTime(undefined), '');
  assert.equal(fmtAttTime(''), '');
});

test('fmtAttTime - returns value for non-timestamp strings', () => {
  assert.equal(fmtAttTime('19:00'), '19:00');
  assert.equal(fmtAttTime('some text'), 'some text');
});

test('fmtAttTime - converts 12-14 digit timestamps', () => {
  // 12-digit timestamp (milliseconds since epoch)
  const ts = String(Date.now());
  const result = fmtAttTime(ts);
  assert.ok(/^\d{2}:\d{2}$/.test(result), 'Should convert timestamp to HH:MM');
});

test('safeMedia - returns empty for invalid URLs', () => {
  assert.equal(safeMedia('', 'image'), '');
  assert.equal(safeMedia(null, 'image'), '');
  assert.equal(safeMedia(undefined, 'image'), '');
  assert.equal(safeMedia('not-a-data-url', 'image'), '');
  assert.equal(safeMedia('data:image/png;base64,INVALID!', 'image'), '');
});

test('safeMedia - accepts valid image data URLs', () => {
  const valid = 'data:image/png;base64,iVBORw0KGgo=';
  assert.equal(safeMedia(valid, 'image'), valid);
});

test('safeMedia - accepts valid audio data URLs', () => {
  const valid = 'data:audio/webm;base64,GkXfo59ChoEBQveBAU';
  assert.equal(safeMedia(valid, 'audio'), valid);
});

test('safeMedia - rejects URLs longer than 6MB', () => {
  const long = 'data:image/png;base64,' + 'A'.repeat(6000001);
  assert.equal(safeMedia(long, 'image'), '');
});

test('utf8B64 - encodes string to base64', () => {
  const input = 'Hello World';
  const result = utf8B64(input);
  assert.equal(result, Buffer.from(input).toString('base64'));
});

test('utf8B64 - handles Unicode', () => {
  const input = 'سلام دنیا';
  const result = utf8B64(input);
  assert.ok(result.length > 0, 'Should produce output');
  assert.equal(b64Utf8(result), input, 'Should round-trip');
});

test('b64Utf8 - decodes base64 to string', () => {
  const input = 'Hello World';
  const encoded = Buffer.from(input).toString('base64');
  assert.equal(b64Utf8(encoded), input);
});

test('b64Utf8 - handles Unicode', () => {
  const input = 'سلام دنیا';
  const encoded = Buffer.from(input).toString('base64');
  assert.equal(b64Utf8(encoded), input);
});

test('esc - escapes HTML special characters', () => {
  assert.equal(esc('<div>'), '&lt;div&gt;');
  assert.equal(esc('a & b'), 'a &amp; b');
  assert.equal(esc('"quote"'), '&quot;quote&quot;');
  assert.equal(esc("'single'"), "&#39;single&#39;");
  assert.equal(esc('<>&"'), '&lt;&gt;&amp;&quot;');
  assert.equal(esc('normal'), 'normal');
  assert.equal(esc(''), '');
  assert.equal(esc(null), '');
  assert.equal(esc(undefined), '');
});

test('escAttr - escapes attribute values', () => {
  assert.equal(escAttr('"value"'), '&quot;value&quot;');
  assert.equal(escAttr("'value'"), '&#39;value&#39;');
  assert.equal(escAttr('<value>'), '&lt;value&gt;');
  assert.equal(escAttr('normal'), 'normal');
});

test('escJs - escapes JavaScript strings', () => {
  assert.equal(escJs('"'), '\\"');
  assert.equal(escJs("'"), "\\'");
  assert.equal(escJs('`'), '\\`');
  assert.equal(escJs('\\'), '\\\\');
  assert.equal(escJs('\n'), '\\n');
  assert.equal(escJs('\r'), '\\r');
  assert.equal(escJs('\t'), '\\t');
});

test('safeHtml - removes non-whitelisted tags', () => {
  assert.equal(safeHtml('<div>test</div>'), 'test');
  assert.equal(safeHtml('<script>alert(1)</script>'), 'alert(1)');
  assert.equal(safeHtml('<b>bold</b>'), '<b>bold</b>');
  assert.equal(safeHtml('<i>italic</i>'), '<i>italic</i>');
  assert.equal(safeHtml('<u>underline</u>'), '<u>underline</u>');
  assert.equal(safeHtml('<br>'), '<br>');
  assert.equal(safeHtml('<br/>'), '<br>');
  assert.equal(safeHtml('<b onclick="alert(1)" style="color:red">bold</b>'), '<b>bold</b>');
  assert.equal(safeHtml('<img src=x onerror="alert(1)">safe'), 'safe');
  assert.equal(safeHtml('plain text'), 'plain text');
  assert.equal(safeHtml(''), '');
  assert.equal(safeHtml(null), '');
});

test('toast - does nothing if #toast element not found', () => {
  // Just verify it doesn't throw
  assert.doesNotThrow(() => toast('test message'));
});

test('celebrate - does nothing if #toast element not found', () => {
  assert.doesNotThrow(() => celebrate('🎉 test'));
});

test('haptic - handles missing vibrate', () => {
  assert.doesNotThrow(() => haptic());
  assert.doesNotThrow(() => haptic(50));
});

test('copyTxt - handles clipboard API absence', async () => {
  await assert.doesNotThrow(() => copyTxt('test'));
});

test('shareTxt - handles share API absence', async () => {
  await assert.doesNotThrow(() => shareTxt('test'));
});

test('avatar - renders avatar for member without photo', () => {
  const m = { name: 'علی' };
  const result = avatar(m);
  assert.ok(result.includes('ع'), 'Should show first letter');
  assert.ok(result.includes('avatar'), 'Should have avatar class');
});

test('avatar - renders member photo when consentPhoto is true', () => {
  const m = { name: 'علی', photo: 'data:image/png;base64,iVBORw0KGgo=', consentPhoto: true };
  const result = avatar(m);
  assert.ok(result.includes('<img'), 'Should render img tag');
  assert.ok(result.includes('data:image/png'), 'Should include photo URL');
});

test('avatar - hides photo when consentPhoto is false', () => {
  const m = { name: 'علی', photo: 'data:image/png;base64,iVBORw0KGgo=', consentPhoto: false };
  const result = avatar(m);
  assert.ok(!result.includes('<img'), 'Should not render img');
});

test('avatar - applies privacy blur', () => {
  const m = { name: 'علی', photo: 'data:image/png;base64,iVBORw0KGgo=', consentPhoto: true };
  const result = avatar(m, true, true);
  assert.ok(result.includes('filter:blur(5px)'), 'Should apply blur filter');
});

test('waLink - creates WhatsApp link', () => {
  const result = waLink('09123456789');
  assert.ok(result.startsWith('https://wa.me/'), 'Should start with wa.me');
  assert.ok(result.includes('98'), 'Should convert to 98 format');
});

test('waLink - handles Persian digits', () => {
  const result = waLink('۰۹۱۲۳۴۵۶۷۸۹');
  assert.ok(result.includes('9123456789'), 'Should convert Persian digits');
});

test('waLink - returns # for empty', () => {
  assert.equal(waLink(''), '#');
  assert.equal(waLink(null), '#');
  assert.equal(waLink(undefined), '#');
});

test('callBtns - returns consent message when consentContact is false', () => {
  const m = { name: 'علی', consentContact: false, phones: ['09123456789'] };
  const result = callBtns(m);
  assert.ok(result.includes('بدون رضایت تماس'), 'Should show consent message');
});

test('callBtns - returns empty when no phones', () => {
  const m = { name: 'علی', phones: [] };
  const result = callBtns(m);
  assert.ok(result.includes('margin-right:auto'), 'Should have empty span');
});

test('callBtns - renders call and WhatsApp buttons', () => {
  const m = { name: 'علی', phones: ['09123456789'] };
  const result = callBtns(m);
  assert.ok(result.includes('tel:'), 'Should have tel link');
  assert.ok(result.includes('wa.me'), 'Should have WhatsApp link');
});

test('playAud - does nothing for empty source', () => {
  assert.doesNotThrow(() => playAud(''));
  assert.doesNotThrow(() => playAud(null));
  assert.doesNotThrow(() => playAud(undefined));
});

test('playAud - validates audio data URL', () => {
  assert.doesNotThrow(() => playAud('not-a-valid-audio'));
});

test('audBtn - returns empty for no source', () => {
  assert.equal(audBtn(''), '');
  assert.equal(audBtn(null), '');
  assert.equal(audBtn(undefined), '');
});

test('audBtn - renders play button', () => {
  const result = audBtn('data:audio/webm;base64,GkXfo59ChoEBQveBAU');
  assert.ok(result.includes('data-aud'), 'Should have data-aud attribute');
  assert.ok(result.includes('▶️'), 'Should have play icon');
});

test('recordVoice - calls callback with current value', () => {
  let result = null;
  recordVoice(r => { result = r; }, 'existing');
  assert.equal(result, 'existing');
});

test('recordVoice - calls callback with null if no current', () => {
  let result = 'initial';
  recordVoice(r => { result = r; });
  assert.equal(result, null);
});

test('ICONS - contains phone and wa SVGs', () => {
  assert.ok(ICONS.phone.includes('<svg'), 'Should have phone SVG');
  assert.ok(ICONS.wa.includes('<svg'), 'Should have WhatsApp SVG');
});

test('todayUI - returns current date', () => {
  const result = todayUI();
  assert.ok(typeof result.jy === 'number', 'Should have jy');
  assert.ok(typeof result.jm === 'number', 'Should have jm');
  assert.ok(typeof result.jd === 'number', 'Should have jd');
});
