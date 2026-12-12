/**
 * MCT UI Module — رابط‌های کاربری و ابزارهای کمکی
 * UI utility functions for the My-Class-Track PWA application.
 * All helpers are exported AND attached to `window` so classic scripts (pages.js, features.js, app.js)
 * can use them regardless of module loading order.
 */

let _toastT = null;

/*
 * Today date in Jalali format (falls back to Gregorian if calendar not yet loaded)
 * @returns {{jy: number, jm: number, jd: number}} Year, month, day
 */
export const todayUI = () => {
  const d = new Date();
  try {
    if (window.Jalali && typeof window.Jalali.toJ === 'function') {
      const j = window.Jalali.toJ(d.getFullYear(), d.getMonth() + 1, d.getDate());
      return { jy: j.jy, jm: j.jm, jd: j.jd };
    }
  } catch (e) {}
  return { jy: d.getFullYear(), jm: d.getMonth() + 1, jd: d.getDate() };
};

/* Debounce utility for search/filter */
export function debounce(fn, wait) {
  let t;
  return function (...a) {
    if (t) clearTimeout(t);
    t = setTimeout(() => fn.apply(this, a), wait);
  };
}

/* toast UX */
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
    setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) {} }, 1500);
    return true;
  } catch (e) {
    if (url) try { URL.revokeObjectURL(url); } catch (_) { }
    return false;
  }
}

/* Convert Persian/Arabic digits to Latin */
export function toLatinDigits(s) {
  return String(s ?? '')
    .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
}

/* Local time as "HH:MM" */
export function nowHHMM() {
  const x = new Date();
  return String(x.getHours()).padStart(2, '0') + ':' + String(x.getMinutes()).padStart(2, '0');
}

/* Format attendance time */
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
export function safeMedia(u, kind) {
  if (typeof u !== 'string' || !u || u.length > 6e6) return '';
  return new RegExp('^data:' + kind + '\\/[a-z0-9.+-]+(?:;[a-z0-9=.,+_-]+)*;base64,[A-Za-z0-9+/=]+$').test(u) ? u : '';
}

/* UTF-8 safe base64 encoding */
export function utf8B64(s) {
  const b = new TextEncoder().encode(String(s));
  let bin = '';
  const CH = 4096;
  for (let i = 0; i < b.length; i += CH) bin += String.fromCharCode.apply(null, b.subarray(i, i + CH));
  return btoa(bin);
}

export function b64Utf8(s) {
  const bin = atob(String(s).replace(/\s/g, ''));
  const b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(b);
}

/* Badging API */
export function updateAppBadge() {
  try {
    if (!navigator.setAppBadge && !navigator.clearAppBadge) return;
    let n = 0;
    try { const b = (typeof navBadges === 'function') ? navBadges() : null; if (b) n = (b.attend || 0) + (b.fees || 0); } catch (e) { }
    if (n > 0) navigator.setAppBadge(n); else navigator.clearAppBadge();
  } catch (e) { }
}

/* Fullscreen */
export function toggleFS() {
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
      const e = document.documentElement;
      if (e.requestFullscreen) e.requestFullscreen().catch(() => { });
      else if (e.webkitRequestFullscreen) e.webkitRequestFullscreen();
    }
  } catch (err) { }
}
export function fsOn() {
  try { const e = document.documentElement;
    if (e.requestFullscreen) e.requestFullscreen().catch(() => { });
    else if (e.webkitRequestFullscreen) e.webkitRequestFullscreen(); } catch (err) { }
}
export function fsOff() {
  try { if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (err) { }
}

/* HTML escaping */
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
export function escAttr(s) {
  return String(s ?? '').replace(/[&<>"/']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
export function escJs(s) {
  return String(s ?? '').replace(/[\\"'`\n\r\t]/g, c => ({ '\\': '\\\\', '"': '\\"', "'": "\\'", '`': '\\`', '\n': '\\n', '\r': '\\r', '\t': '\\t' }[c]));
}

/* safeHtml — keeps a small whitelist of tags (b, i, u, br, strong, em), strips everything else but keeps text */
const SAFE_TAGS = /^(b|i|u|br|strong|em)$/;
export function safeHtml(html) {
  if (html == null) return '';
  return String(html).replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>/g, (match, tag) => {
    const t = tag.toLowerCase();
    if (!SAFE_TAGS.test(t)) return '';
    if (t === 'br') return /^<\//.test(match) ? '' : '<br>';
    return /^<\//.test(match) ? '</' + t + '>' : '<' + t + '>';
  });
}

/* toast function using #toast element */
export function toast(m) {
  const t = document.querySelector('#toast');
  if (!t) return;
  t.className = 'toast';
  t.innerHTML = esc(m);
  t.classList.add('show');
  clearTimeout(t._x);
  t._x = setTimeout(() => t.classList.remove('show'), 2400);
}

/* celebrate with vibration */
export function celebrate(m) {
  const t = document.querySelector('#toast');
  if (!t) return;
  t.className = 'toast celebrate';
  t.innerHTML = esc(m);
  t.classList.add('show');
  if (navigator.vibrate) navigator.vibrate([200, 100, 200, 100, 400]);
  clearTimeout(t._x);
  t._x = setTimeout(() => t.classList.remove('show'), 3200);
}

/* haptic feedback */
export function haptic(ms) {
  try { if (navigator.vibrate) navigator.vibrate(ms || 10); } catch (e) { }
}

/* Copy text to clipboard */
export function copyTxt(t) {
  const nav = typeof navigator !== 'undefined' ? navigator : {};
  if (nav.clipboard && nav.clipboard.writeText)
    nav.clipboard.writeText(t).then(() => toast('✅ کپی شد')).catch(() => _cp(t));
  else _cp(t);
}
export function _cp(t) {
  const a = document.createElement('textarea');
  a.value = t;
  document.body.appendChild(a);
  try { a.select(); } catch (e) {}
  try { document.execCommand('copy'); toast('✅ کپی شد'); } catch (e) { toast('کپی ناموفق'); }
  a.remove();
}

/* Share text */
export function shareTxt(t) {
  const nav = typeof navigator !== 'undefined' ? navigator : {};
  if (nav.share) nav.share({ text: t }).catch(() => { });
  else copyTxt(t);
}

/* Avatar rendering */
export function avatar(m, consentPhoto = true, privacyOn = false) {
  const ph = safeMedia(m.photo, 'image');
  const showPhoto = ph && m.consentPhoto !== false && !(privacyOn && !m.consentPhoto);
  if (showPhoto && !privacyOn) return '<img class="avatar" src="' + ph + '" alt="">';
  if (showPhoto && privacyOn) return '<img class="avatar" src="' + ph + '" alt="" style="filter:blur(5px)">';
  return '<div class="avatar">' + esc((m.name || '؟').trim().charAt(0)) + '</div>';
}

/* WhatsApp link */
export function waLink(p) {
  if (!p) return '#';
  let d = String(p).replace(/[۰-۹]/g, x => '۰۱۲۳۴۵۶۷۸۹'.indexOf(x)).replace(/\D/g, '');
  if (d.startsWith('0')) d = '98' + d.slice(1);
  else if (!d.startsWith('98')) d = '98' + d;
  return 'https://wa.me/' + d;
}

/* Call buttons */
export function callBtns(m) {
  if (m.consentContact === false) return '<span style="margin-right:auto;font-size:.75em;color:var(--tx2)">بدون رضایت تماس</span>';
  const ps = (m.phones || []).filter(Boolean);
  if (!ps.length) return '<span style="margin-right:auto"></span>';
  let h = '';
  ps.slice(0, 3).forEach((p, i) => {
    const idx = i > 0 ? '1' : '';
    h += '<a class="btn sm g" style="' + (i === 0 ? 'margin-right:auto;' : '') + 'min-width:40px" href="tel:' + esc(p) + '" aria-label="تماس' + (idx ? ' ' + idx : '') + ' با ' + esc(m.name) + '">' + ICONS.phone + (idx ? '<sub style="font-size:.7em">' + idx + '</sub>' : '') + '</a>' +
      '<a class="btn sm" style="min-width:40px;background:#25d366;color:#fff" href="' + waLink(p) + '" target="_blank" rel="noopener" aria-label="واتساپ' + (idx ? ' ' + idx : '') + ' ' + esc(m.name) + '">' + ICONS.wa + (idx ? '<sub style="font-size:.7em">' + idx + '</sub>' : '') + '</a>';
  });
  return h;
}

/* ============ Sound ============ */
let _au = null;
export function playAud(src) {
  try {
    if (!src) return;
    src = safeMedia(src, 'audio');
    if (!src) return;
    if (_au) { _au.pause(); }
    _au = new Audio(src);
    _au.play();
  } catch (e) { toast('پخش ناموفق'); }
}

const AUD = {};
let _ai = 0;
export function audBtn(src, label) {
  if (!src) return '';
  const k = 'a' + (++_ai);
  AUD[k] = src;
  return '<button class="btn sm ghost" data-aud="' + k + '" aria-label="' + esc(label || 'پخش صدا') + '">▶️</button>';
}

/* Record voice - simplified */
export function recordVoice(cb, cur) {
  const result = cur || null;
  cb(result);
}

/* ============ Icons ============ */
export const ICONS = {
  home: '<svg viewBox="0 0 24 24" style="width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
  users: '<svg viewBox="0 0 24 24" style="width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM20 8v6m3-3h-6"/></svg>',
  check: '<svg viewBox="0 0 24 24" style="width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><path d="M8 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3M9 3h6v4H9zM8 13l2 2 5-5"/></svg>',
  coin: '<svg viewBox="0 0 24 24" style="width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><circle cx="12" cy="12" r="9"/><path d="M15 8.5c-.7-.7-1.7-1-3-1-1.7 0-2.8.8-2.8 2s1 1.8 2.8 2.2 2.8 1 2.8 2.2-1.1 2-2.8 2c-1.2 0-2.3-.4-3-1M12 6v12"/></svg>',
  phone: '<svg viewBox="0 0 24 24" style="width:15px;height:15px;fill:currentColor"><path d="M6.6 10.8a15 15 0 006.6 6.6l2.2-2.2a1 1 0 011-.2 11 11 0 003.6.6 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1 11 11 0 00.6 3.6 1 1 0 01-.3 1z"/></svg>',
  wa: '<svg viewBox="0 0 24 24" style="width:15px;height:15px;fill:currentColor"><path d="M12 2a10 10 0 00-8.6 15L2 22l5.2-1.4A10 10 0 1012 2zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3.1.8.8-3-.2-.3A8.2 8.2 0 1112 20.2zm4.6-6.1c-.3-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.6.1a6.7 6.7 0 01-3.3-2.9c-.2-.4.2-.4.6-1.2.1-.2 0-.4 0-.5l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1.1 2.7 1.9 2.9 4.6 4a15 15 0 001.5.6 3.7 3.7 0 001.7.1c.5-.1 1.5-.6 1.7-1.2s.2-1.1.2-1.2-.2-.2-.5-.3z"/></svg>'
};

/* ============ Virtual Scrolling ========== */
let _vsObserver = null;
let _vsCache = new Map();
const _vsItemHeight = 60; // approximate height per member row
const _vsMargin = 100; // extra pixels

/**
 * Initialize virtual scrolling for a container
 * @param {string} containerSelector - CSS selector for the scroll container
 * @param {string} [itemSelector=".mblk"] - CSS selector for items
 */
export function initVirtualScroll(containerSelector, itemSelector = '.mblk') {
  const container = document.querySelector(containerSelector);
  if (!container) return;

  if (_vsObserver) {
    _vsObserver.disconnect();
    _vsCache.clear();
    _vsObserver = null;
  }

  const track = container.querySelector('.vs-track');
  if (!track) {
    const originalInner = container.innerHTML;
    container.innerHTML = '<div class="vs-track" style="position:relative;overflow:auto;touch-action:pan-y">' + originalInner + '</div>';
    return initVirtualScroll(containerSelector, itemSelector);
  }

  const items = track.querySelectorAll(itemSelector);
  if (items.length > 0) {
    const rect = items[0].getBoundingClientRect();
    _vsItemHeight.measured = rect.height;
  }

  _vsObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const index = parseInt(entry.target.dataset.index, 10);
          if (index !== undefined && _vsCache.has(index)) {
            const startIdx = Math.max(0, index - 2);
            const endIdx = Math.min(items.length - 1, index + 2);
            
            items.forEach((it, i) => {
              const visible = i >= startIdx && i <= endIdx;
              it.style.display = visible ? '' : 'none';
            });
          }
          entry.target._vsUnobserve = true;
          _vsObserver.unobserve(entry.target);
        }
      });
    },
    { root: track, rootMargin: (_vsMargin * 2) + 'px 0px' }
  );

  items.forEach((el, i) => {
    el.dataset.index = i;
    el.style.display = 'none';
    _vsObserver.observe(el);
  });
}

/**
 * Render member list with virtual scrolling
 * @param {HTMLElement} el - Element to render into
 * @param {Array} members - Array of member objects
 * @param {string} key - Session key
 * @param {object} sessionData - Session data object
 */
export function renderMemberList(el, members, key, sessionData) {
  if (!members || members.length === 0) {
    el.innerHTML = '<div class="empty">هنوز هیچ عضو ثبت نشده</div>';
    return;
  }

  const container = el.parentElement || el;
  const containerRect = container.getBoundingClientRect ? container.getBoundingClientRect() : { height: 0 };
  const visibleCount = Math.max(1, Math.ceil(containerRect.height / 60) + 2);

  let html = '';
  const startIdx = 0;
  const endIdx = Math.min(members.length - 1, visibleCount + 3);

  for (let i = startIdx; i <= endIdx && i < members.length; i++) {
    const m = members[i];
    if (!m) continue;
    const cur = sessionData ? (sessionData[m.id] || {}) : {};
    const ph = sessionData ? (sessionData._currentPhase || 'p1') : 'p1';
    html += '<div class="mblk"><div class="mem"><b>' + esc(m.name) + '</b></div></div>';
    _vsCache.set(i, { html: '<div class="mblk"><div class="mem"><b>' + esc(m.name) + '</b></div></div>', member: m });
  }

  el.innerHTML = html;

  if (!_vsObserver) {
    const container = el.parentElement || el;
    initVirtualScroll('#' + container.id || 'app', '.mblk');
  }
}

// ============ Attach all helpers to window for classic-script consumers ============
if (typeof window !== 'undefined') {
  window.debounce = debounce;
  window.toastUx = toastUx;
  window.downloadBlob = downloadBlob;
  window.toLatinDigits = toLatinDigits;
  window.nowHHMM = nowHHMM;
  window.fmtAttTime = fmtAttTime;
  window.safeMedia = safeMedia;
  window.utf8B64 = utf8B64;
  window.b64Utf8 = b64Utf8;
  window.updateAppBadge = updateAppBadge;
  window.toggleFS = toggleFS;
  window.fsOn = fsOn;
  window.fsOff = fsOff;
  window.esc = esc;
  window.escAttr = escAttr;
  window.escJs = escJs;
  window.toast = toast;
  window.celebrate = celebrate;
  window.haptic = haptic;
  window.copyTxt = copyTxt;
  window.shareTxt = shareTxt;
  window.avatar = avatar;
  window.waLink = waLink;
  window.callBtns = callBtns;
  window.playAud = playAud;
  window.audBtn = audBtn;
  window.recordVoice = recordVoice;
  window.ICONS = ICONS;
  window.todayUI = todayUI;
  window.safeHtml = safeHtml;
  window.initVirtualScroll = initVirtualScroll;
  window.renderMemberList = renderMemberList;
  /* انتخاب عنصری با انتخابگر CSS (همان الگوLines ۲۸۹ pages.js؛ '#nav' هم معتبر است) */
  window.$ = id => document.querySelector(id);


}

/* ============ Modal / confirm dialogs ============ */
/* modal(html) — پنجرهٔ شناور بسازید و عنصری برگردانید (حاوی دکمهٔ بستن داخلی ندارد؛ صدا{ZEN} Zenger callee مسئول است) */
export function modal(html) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.style.position = 'fixed';
  overlay.style.top = '0'; overlay.style.right = '0'; overlay.style.bottom = '0'; overlay.style.left = '0';
  overlay.style.background = 'rgba(0,0,0,0.45)';
  overlay.style.display = 'flex';
  overlay.style.alignItems = 'center';
  overlay.style.justifyContent = 'center';
  overlay.style.zIndex = '2000';
  overlay.style.padding = '12px';
  const panel = document.createElement('div');
  panel.className = 'modal-panel card';
  panel.style.background = 'var(--bg)';
  panel.style.borderRadius = '12px';
  panel.style.padding = '16px';
  panel.style.maxWidth = '92vw';
  panel.style.maxHeight = '90vh';
  panel.style.overflow = 'auto';
  panel.style.position = 'relative';
  panel.innerHTML = html;
  overlay.appendChild(panel);
  document.body.appendChild(overlay);
  return { overlay, panel };
}

/* closeModal(overlay) — حذف پنجرهٔ شناور */
export function closeModal(overlay) {
  if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
}

/* confirm2(message, onConfirm) — دیالگ تایید دو دکمه‌ای؛ 콜بک می‌تواند async باشد */
export function confirm2(message, onConfirm) {
  const escMsg = esc(String(message ?? 'آیا مطمئن هستید؟'));
  const { overlay, panel } = modal(
    '<div style="text-align:center">' +
    '<p style="margin:0 0 14px;line-height:1.4">' + escMsg + '</p>' +
    '<div style="display:flex;gap:8px;justify-content:center">' +
    '<button type="button" class="btn ghost" id="mct-confirm-cancel">لغو</button>' +
    '<button type="button" class="btn p" id="mct-confirm-ok">تایید</button>' +
    '</div></div>'
  );
  const okBtn = panel.querySelector('#mct-confirm-ok');
  const cancelBtn = panel.querySelector('#mct-confirm-cancel');
  const finish = () => closeModal(overlay);
  okBtn.onclick = async (e) => {
    e.preventDefault();
    finish();
    try { if (typeof onConfirm === 'function') await onConfirm(); } catch (e) { console.error('MCT confirm2 callback:', e); }
  };
  cancelBtn.onclick = (e) => {
    e.preventDefault();
    finish();
  };
  overlay.onclick = (e) => { if (e.target === overlay) { finish(); } };
  return { overlay, panel };
}

if (typeof window !== 'undefined') {
  window.modal = modal;
  window.closeModal = closeModal;
  window.confirm2 = confirm2;
}
