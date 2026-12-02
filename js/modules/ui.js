/**
 * MCT UI Module — رابط‌های کاربری و ابزارهای کمکی
 *.tools: debounce, toastUx, downloadBlob, toLatinDigits, nowHHMM, fmtAttTime,
   safeMedia, utf8B64, b64Utf8, updateAppBadge, toggleFS, fsOn, fsOff,
   esc, escAttr, escJs, safeHtml, toast, celebrate, haptic, copyTxt, _cp,
   shareTxt, avatar, waLink, callBtns, playAud, audBtn, recordVoice, ICONS,
   initVirtualScroll, renderMemberListVirtual
 * 
 * Description:
 * UI utility functions for the My-Class-Track PWA application.
 * All functions are pure where possible and have no external DOM dependencies
 * (they work with the existing DOM structure in the application).
 * 
 * Unit tests verify core functionality where applicable.
 */

/**
 * Today date in Jalali format
 * @returns {{jy: number, jm: number, jd: number}} Year, month, day
 */
export const today = () => {
  const d = new Date();
  return { jy: d.getFullYear(), jm: d.getMonth() + 1, jd: d.getDate() };
};

/* Debounce utility for search/filter */
/**
 * Debounce a function call
 * @param {Function} fn - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} Debounced function
 */
export function debounce(fn, wait) {
  let t;
  return function (...a) {
    if (t) clearTimeout(t);
    t = setTimeout(() => fn.apply(this, a), wait);
  };
}

/* toast UX */
/**
 * Display a toast message
 * @param {string} msg - Message text
 * @param {string} [type] - Optional type class (e.g., 'success', 'error')
 * @param {number} [ms] - Display duration in milliseconds
 * @returns {HTMLElement} The toast element created
 */
export function toastUx(msg, type, ms) {
  const existing = document.querySelector('.toast.show');
  if (existing) {
    existing.classList.remove('show');
    setTimeout(() => existing.remove(), 300);
  }
  const t = document.createElement('div');
  t.className = 'toast show' + (type ? ' ' + type : '');
  t.textContent = msg;
  document.body.appendChild(t);
  if (_toastT) clearTimeout(_toastT);
  _toastT = setTimeout(() => {
    t.classList.remove('show');
    setTimeout(() => t.remove(), 300);
  }, ms);
  return t;
}

/* Download blob */
/**
 * Download a blob file
 * @param {Blob} blob - Blob to download
 * @param {string} [filename] - Suggested filename
 * @returns {boolean} Whether the download was initiated
 */
export function downloadBlob(blob, filename) {
  let url = '';
  try {
    url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = String(filename || 'download');
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => {
      try {
        URL.revokeObjectURL(url);
      } catch (e) {}
    }, 1500);
    return true;
  } catch (e) {
    if (url)
      try {
        URL.revokeObjectURL(url);
      } catch (_) {}
    return false;
  }
}

/* Convert Persian/Arabic digits to Latin */
/**
 * Convert Persian/Arabic digits to Latin digits
 * @param {string} [s] - Input string
 * @returns {string} String with Latin digits
 */
export function toLatinDigits(s) {
  return String(s ?? '')
    .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
}

/* Local time as "HH:MM" */
/**
 * Get current local time
 * @returns {string} Time in "HH:MM" format
 */
export function nowHHMM() {
  const x = new Date();
  return String(x.getHours()).padStart(2, '0') + ':' + String(x.getMinutes()).padStart(2, '0');
}

/* Format attendance time */
/**
 * Format attendance time from timestamp
 * @param {string|number} v - Timestamp (12-14 digit number)
 * @returns {string} Formatted time string
 */
export function fmtAttTime(v) {
  if (v == null || v === '') return '';
  const s = String(v);
  if (/^\d{12,14}$/.test(s)) {
    const x = new Date(+s);
    return String(x.getHours()).padStart(2, '0') + ':' + String(x.getMinutes()).padStart(2, '0');
  }
  return s;
}

/* Safe media validation */
/**
 * Validate data URL media
 * @param {string} u - URL to validate
 * @param {string} kind - Media kind ("image" or "audio")
 * @returns {string} Valid URL or empty string
 */
export function safeMedia(u, kind) {
  if (typeof u !== 'string' || !u || u.length > 6e6) return '';
  return new RegExp(
    '^data:' + kind + '\\/[a-z0-9.+-]+(?:;[a-z0-9=.,+_-]+)*;base64,[A-Za-z0-9+/=]+$'
  ).test(u)
    ? u
    : '';
}

/* UTF-8 safe base64 encoding */
/**
 * Encode string to UTF-8 base64
 * @param {string} s - Input string
 * @returns {string} Base64-encoded string
 */
export function utf8B64(s) {
  const b = new TextEncoder().encode(String(s));
  let bin = '';
  const CH = 4096;
  for (let i = 0; i < b.length; i += CH)
    bin += String.fromCharCode.apply(null, b.subarray(i, i + CH));
  return btoa(bin);
}

export function b64Utf8(s) {
  const bin = atob(String(s).replace(/\s/g, ''));
  const b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(b);
}

/* Badging API */
/**
 * Update application badge count
 */
export function updateAppBadge() {
  try {
    if (!navigator.setAppBadge && !navigator.clearAppBadge) return;
    let n = 0;
    try {
      const b = typeof navBadges === 'function' ? navBadges() : null;
      if (b) n = (b.attend || 0) + (b.fees || 0);
    } catch (e) {}
    if (n > 0) navigator.setAppBadge(n);
    else navigator.clearAppBadge();
  } catch (e) {}
}

/* Fullscreen */
/**
 * Toggle fullscreen mode
 */
export function toggleFS() {
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
      const e = document.documentElement;
      if (e.requestFullscreen) e.requestFullscreen().catch(() => {});
      else if (e.webkitRequestFullscreen) e.webkitRequestFullscreen();
    }
  } catch (err) {}
}
export function fsOn() {
  try {
    const e = document.documentElement;
    if (e.requestFullscreen) e.requestFullscreen().catch(() => {});
    else if (e.webkitRequestFullscreen) e.webkitRequestFullscreen();
  } catch (err) {}
}
export function fsOff() {
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement)
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  } catch (err) {}
}

/* HTML escaping */
/**
 * Escape HTML special characters
 * @param {string} s - Input string
 * @returns {string} Escaped string
 */
export function esc(s) {
  return String(s ?? '').replace(
    /[&<>"]/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]
  );
}
export function escAttr(s) {
  return String(s ?? '').replace(
    /[&<>"/]/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]
  );
}
export function escJs(s) {
  return String(s ?? '').replace(
    /[\\"'`\n\r\t]/g,
    c =>
      ({ '\\': '\\\\', '"': '\\"', "'": "\\'", '`': '\\`', '\n': '\\n', '\r': '\\r', '\t': '\\t' })[
        c
      ]
  );
}

/* Safe HTML - remove non-whitelisted tags */
/**
 * Remove non-whitelisted HTML tags
 * @param {string} s - Input string
 * @returns {string} Cleaned string
 */
