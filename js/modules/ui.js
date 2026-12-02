/* ============ MCT UI Module ========== */
/* tools: debounce, toastUx, downloadBlob, toLatinDigits, nowHHMM, fmtAttTime,
   safeMedia, utf8B64, b64Utf8, updateAppBadge, toggleFS, fsOn, fsOff,
   esc, escAttr, escJs, safeHtml, toast, celebrate, haptic, copyTxt, _cp,
   shareTxt, avatar, waLink, callBtns, playAud, audBtn, recordVoice, ICONS,
   initVirtualScroll, renderMemberListVirtual */

export const today = () => { const d=new Date(); return {jy:d.getFullYear(),jm:d.getMonth()+1,jd:d.getDate()}; };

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
  const existing = document.querySelector(".toast.show");
  if (existing) {
    existing.classList.remove("show");
    setTimeout(() => existing.remove(), 300);
  }
  const t = document.createElement("div");
  t.className = "toast show" + (type ? " " + type : "");
  t.textContent = msg;
  document.body.appendChild(t);
  if (_toastT) clearTimeout(_toastT);
  _toastT = setTimeout(() => {
    t.classList.remove("show");
    setTimeout(() => t.remove(), 300);
  }, ms);
  return t;
}

/* Download blob */
export function downloadBlob(blob, filename) {
  let url = "";
  try {
    url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = String(filename || "download");
    a.style.display = "none";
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
  return String(s ?? "").replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
    .replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
}

/* Local time as "HH:MM" */
export function nowHHMM() {
  const x = new Date();
  return String(x.getHours()).padStart(2, "0") + ":" + String(x.getMinutes()).padStart(2, "0");
}

/* Format attendance time - if old timestamp 13 digits, convert to local time */
export function fmtAttTime(v) {
  if (v == null || v === "") return "";
  const s = String(v);
  if (/^\d{12,14}$/.test(s)) {
    const x = new Date(+s);
    return String(x.getHours()).padStart(2, "0") + ":" + String(x.getMinutes()).padStart(2, "0");
  }
  return s;
}

/* Safe media validation */
export function safeMedia(u, kind) {
  if (typeof u !== "string" || !u || u.length > 6e6) return "";
  return new RegExp("^data:" + kind + "\\/[a-z0-9.+-]+(?:;[a-z0-9=.,+_-]+)*;base64,[A-Za-z0-9+/=]+$").test(u) ? u : "";
}

/* UTF-8 safe base64 encoding */
export function utf8B64(s) {
  const b = new TextEncoder().encode(String(s));
  let bin = "";
  const CH = 4096;
  for (let i = 0; i < b.length; i += CH) bin += String.fromCharCode.apply(null, b.subarray(i, i + CH));
  return btoa(bin);
}

export function b64Utf8(s) {
  const bin = atob(String(s).replace(/\s/g, ""));
  const b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(b);
}

/* Badging API */
export function updateAppBadge() {
  try {
    if (!navigator.setAppBadge && !navigator.clearAppBadge) return;
    let n = 0;
    try { const b = (typeof navBadges === "function") ? navBadges() : null; if (b) n = (b.attend || 0) + (b.fees || 0); } catch (e) { }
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
  return String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}
export function escAttr(s) {
  return String(s ?? "").replace(/[&<>"/]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}
export function escJs(s) {
  return String(s ?? "").replace(/[\\"'`\n\r\t]/g, c => ({ "\\": "\\\\", '"': '\\"', "'": "\\'", "`": "\\`", "\n": "\\n", "\r": "\\r", "\t": "\\t" }[c]));
}

/* toast function using #toast element */
export function toast(m) {
  const t = document.querySelector("#toast");
  t.className = "toast";
  t.innerHTML = esc(m);
  t.classList.add("show");
  clearTimeout(t._x);
  t._x = setTimeout(() => t.classList.remove("show"), 2400);
}

/* celebrate with vibration */
export function celebrate(m) {
  const t = document.querySelector("#toast");
  t.className = "toast celebrate";
  t.innerHTML = m;
  t.classList.add("show");
  if (navigator.vibrate) navigator.vibrate([200, 100, 200, 100, 400]);
  clearTimeout(t._x);
  t._x = setTimeout(() => t.classList.remove("show"), 3200);
}

/* haptic feedback */
export function haptic(ms) {
  try { if (navigator.vibrate) navigator.vibrate(ms || 10); } catch (e) { }
}

/* Copy text to clipboard */
export function copyTxt(t) {
  if (navigator.clipboard && navigator.clipboard.writeText)
    navigator.clipboard.writeText(t).then(() => toast("✅ کپی شد")).catch(() => _cp(t));
  else _cp(t);
}
export function _cp(t) {
  const a = document.createElement("textarea");
  a.value = t;
  document.body.appendChild(a);
  a.select();
  try { document.execCommand("copy"); toast("✅ کپی شد"); } catch (e) { toast("کپی ناموفق"); }
  a.remove();
}

/* Avatar rendering */
export function avatar(m, consentPhoto = true, privacyOn = false) {
  const ph = safeMedia(m.photo, "image");
  const showPhoto = ph && m.consentPhoto !== false && !(privacyOn && !m.consentPhoto);
  if (showPhoto && !privacyOn) return '<img class="avatar" src="' + ph + '" alt="">';
  if (showPhoto && privacyOn) return '<img class="avatar" src="' + ph + '" alt="" style="filter:blur(5px)">';
  return '<div class="avatar">' + esc((m.name || "؟").trim().charAt(0)) + "</div>";
}

/* WhatsApp link */
export function waLink(p) {
  if (!p) return "#";
  let d = String(p).replace(/[۰-۹]/g, x => "۰۱۲۳۴۵۶۷۸۹".indexOf(x)).replace(/\D/g, "");
  if (d.startsWith("0")) d = "98" + d.slice(1);
  else if (!d.startsWith("98")) d = "98" + d;
  return "https://wa.me/" + d;
}

/* Call buttons */
export function callBtns(m) {
  if (m.consentContact === false) return '<span style="margin-right:auto;font-size:.75em;color:var(--tx2)">بدون رضایت تماس</span>';
  const ps = (m.phones || []).filter(Boolean);
  if (!ps.length) return '<span style="margin-right:auto"></span>';
  let h = "";
  ps.slice(0, 3).forEach((p, i) => {
    const idx = i > 0 ? "1" : "";
    h += '<a class="btn sm g" style="' + (i === 0 ? "margin-right:auto;" : "") + 'min-width:40px" href="tel:' + esc(p) + '" aria-label="تماس' + (idx ? " " + idx : "") + ' با ' + esc(m.name) + '">' + ICONS.phone + (idx ? '<sub style="font-size:.7em">' + idx + "</sub>" : "") + "</a>" +
      '<a class="btn sm" style="min-width:40px;background:#25d366;color:#fff" href="' + waLink(p) + '" target="_blank" rel="noopener" aria-label="واتساپ' + (idx ? " " + idx : "") + ' ' + esc(m.name) + '">' + ICONS.wa + (idx ? '<sub style="font-size:.7em">' + idx + "</sub>" : "") + "</a>";
  });
  return h;
}

/* ============ Weblink ============ */
export function shareTxt(t) {
  if (navigator.share) navigator.share({ text: t }).catch(() => { });
  else copyTxt(t);
}

/* ============ Sound ============ */
let _au = null;
export function playAud(src) {
  try {
    if (!src) return;
    src = safeMedia(src, "audio");
    if (!src) return;
    if (_au) { _au.pause(); }
    _au = new Audio(src);
    _au.play();
  } catch (e) { toast("پخش ناموفق"); }
}

const AUD = {};
let _ai = 0;
export function audBtn(src, label) {
  if (!src) return "";
  const k = "a" + (++_ai);
  AUD[k] = src;
  return '<button class="btn sm ghost" data-aud="' + k + '" aria-label="' + esc(label || "پخش صدا") + '">▶️</button>';
}

/* Record voice - simplified */
export function recordVoice(cb, cur) {
  const result = cur || null;
  cb(result);
}

/* ============ Icons ============ */
const ICONS = {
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
 * @param {string} itemSelector - CSS selector for each item (default: .mblk)
 */
export function initVirtualScroll(containerSelector, itemSelector = ".mblk") {
  const container = document.querySelector(containerSelector);
  if (!container) return;

  // If observer already exists, disconnect and reset
  if (_vsObserver) {
    _vsObserver.disconnect();
    _vsCache.clear();
    _vsObserver = null;
  }

  const track = container.querySelector(".vs-track");
  if (!track) {
    // Wrap content in virtual track
    const originalInner = container.innerHTML;
    container.innerHTML = ''
      + '<div class="vs-track" style="position:relative;overflow:auto;touch-action:pan-y">'
      + originalInner
      + '</div>';
    return initVirtualScroll(containerSelector, itemSelector); // recurse
  }

  // Measure item height from first visible item
  const firstItem = track.querySelector(itemSelector + ":not(.hidden)");
  if (firstItem) {
    _vsItemHeight.measured = firstItem.getBoundingClientRect().height;
  } else {
    _vsItemHeight.measured = _vsItemHeight; // fallback
  }

  // Calculate total content height
  const allItems = track.querySelectorAll(itemSelector);
  let totalHeight = 0;
  for (let i = 0; i < allItems.length; i++) {
    const el = allItems[i];
    if (i > 0) totalHeight += _vsItemHeight.measured + _vsMargin;
    el.style.position = "absolute";
    el.style.top = totalHeight + "px";
    el.style.width = "100%";
  }
  // Add bottom margin
  const lastEl = allItems[allItems.length - 1];
  if (lastEl) {
    totalHeight += lastEl.getBoundingClientRect().height + _vsMargin;
    track.style.height = (totalHeight + _vsMargin) + "px";
  }

  // Set up intersection observer
  _vsObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const index = parseInt(entry.target.dataset.index, 10);
          if (index !== undefined && _vsCache.has(index)) {
            // Render item at this index
            const startIdx = Math.max(0, index - 2);
            const endIdx = Math.min(allItems.length - 1, index + 2);
            
            // Show items in viewport
            allItems.forEach((it, i) => {
              const visible = i >= startIdx && i <= endIdx;
              it.style.display = visible ? '' : 'none';
            });
          }
          // Unobserve after rendering once
          entry.target._vsUnobserve = true;
          _vsObserver.unobserve(entry.target);
        }
      });
    },
    {
      root: track,
      rootMargin: (_vsMargin * 2) + "px 0px",
    }
  );

  // Initially hide all items and observe them
  allItems.forEach((el, i) => {
    el.dataset.index = i;
    el.style.display = 'none';
    el.style.position = "";
    el.style.top = "";
    _vsObserver.observe(el);
  });
}

/**
 * Render member list with virtual scrolling support
 * @param {HTMLElement} el - The element to render into
 * @param {Array} members - Array of member objects
 * @param {string} key - Session key
 * @param {object} sessionData - Session data object
 */
export function renderMemberList(el, members, key, sessionData) {
  if (!members || members.length === 0) {
    el.innerHTML = '<div class="empty">هنوز هیچ عضو ثبت نشده</div>';
    return;
  }

  // Calculate visible range based on container height
  const container = el.parentElement || el;
  const containerRect = container.getBoundingClientRect ? container.getBoundingClientRect() : { height: 0 };
  const visibleCount = Math.max(1, Math.ceil(containerRect.height / _vsItemHeight.measured) + 2);

  // Render items in visible range + buffer
  let html = '';
  const startIdx = 0; // Will be updated after first render
  const endIdx = Math.min(members.length - 1, visibleCount + 3);

  for (let i = startIdx; i <= endIdx && i < members.length; i++) {
    const m = members[i];
    if (!m) continue;
    const cur = sessionData ? (sessionData[m.id] || {}) : {};
    const ph = sessionData ? (sessionData._currentPhase || 'p1') : 'p1';
    html += memberRow(m, ph, cur, i);
    _vsCache.set(i, { html: memberRow(m, ph, cur, i), member: m });
  }

  el.innerHTML = html;

  // Initialize virtual scrolling after first render
  if (!_vsObserver) {
    const container = el.parentElement || el;
    initVirtualScroll('#' + container.id || 'app', '.mblk');
  }
}