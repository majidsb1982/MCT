/**
 * MCT App — نقش‌ها، روتینگ، bootstrap
 */
'use strict';

const ROLE_LABEL = { admin: 'مدیر', support: 'حامی', follow: 'پیگیر', view: 'مشاهده‌گر' };

const ROLE_PERMS = {
  admin: {
    home: 1,
    attend: 1,
    fees: 1,
    members: 1,
    homework: 1,
    tasks: 1,
    settings: 1,
    help: 1,
    more: 1,
    reports: 1,
    privateNotes: 1,
    delete: 1,
    backup: 1,
    report: 1,
    shareSupport: 1,
    edit: 1,
  },
  support: {
    home: 1,
    attend: 1,
    fees: 0,
    members: 1,
    homework: 1,
    tasks: 1,
    settings: 0,
    help: 1,
    more: 1,
    reports: 1,
    privateNotes: 0,
    delete: 0,
    backup: 0,
    report: 1,
    shareSupport: 1,
    edit: 0,
  },
  follow: {
    home: 1,
    attend: 1,
    fees: 1,
    members: 1,
    homework: 1,
    tasks: 1,
    settings: 0,
    help: 1,
    more: 1,
    reports: 1,
    privateNotes: 0,
    delete: 0,
    backup: 0,
    report: 1,
    shareSupport: 1,
    edit: 1,
  },
  view: {
    home: 1,
    attend: 1,
    fees: 0,
    members: 1,
    homework: 1,
    tasks: 1,
    settings: 0,
    help: 1,
    more: 1,
    reports: 1,
    privateNotes: 0,
    delete: 0,
    backup: 0,
    report: 1,
    shareSupport: 0,
    edit: 0,
  },
};

/* ============ v9: گردش‌کار گروه درمانی ============ */
function periodPeople(role) {
  const d = Store.get();
  const p = d.period || {};
  const ids =
    role === 'attend' ? p.attendIds : role === 'fee' ? p.feeIds : role === 'hw' ? p.hwIds : [];
  return (ids || []).map(id => d.members.find(m => m.id === id)).filter(Boolean);
}
function periodSummaryHTML() {
  const d = Store.get();
  const p = d.period || { title: 'دوره جاری' };
  const fmt = ids => {
    const names = (ids || [])
      .map(id => {
        const m = d.members.find(x => x.id === id);
        return m ? m.name : null;
      })
      .filter(Boolean);
    return names.length ? names.map(esc).join('، ') : '— هنوز تعیین نشده';
  };
  const hamis = d.members.filter(m => (m.roles || []).includes('support'));
  let h = '<div class="card period-card fade-up"><h3>📋 ' + esc(p.title || 'دوره جاری') + '</h3>';
  h +=
    '<div class="hami-tip">🤝 <b>حامی‌ها</b> اعضای قدیمی‌اند که قبلاً مسئول بوده‌اند و الان پشتیبان مسئولان جدید و رابط اعضا با درمانگر هستند. گزارش‌ها برای آن‌هاست.</div>';
  h += '<p class="role-assign"><b>پیگیری حضور:</b> ' + fmt(p.attendIds) + '</p>';
  h += '<p class="role-assign"><b>شهریه:</b> ' + fmt(p.feeIds) + '</p>';
  h += '<p class="role-assign"><b>تکالیف:</b> ' + fmt(p.hwIds) + '</p>';
  if (hamis.length)
    h +=
      '<p class="role-assign"><b>حامی‌های این کلاس:</b> ' +
      hamis.map(m => esc(m.name)).join('، ') +
      '</p>';
  if (p.note) h += '<p class="stat-line">' + esc(p.note) + '</p>';
  if (can('settings'))
    h +=
      '<button class="btn sm ghost" style="margin-top:6px" onclick="periodForm()">✏️ تنظیم دوره و مسئولان</button>';
  h += '</div>';
  return h;
}
function periodForm() {
  if (!requirePerm('settings', 'فقط مدیر/درمانگر دوره را تنظیم می‌کند')) return;
  const d = Store.get();
  const p = d.period || { title: 'دوره جاری', attendIds: [], feeIds: [], hwIds: [], note: '' };
  const opts = selected => {
    selected = selected || [];
    return d.members
      .map(
        m =>
          '<option value="' +
          m.id +
          '" ' +
          (selected.includes(m.id) ? 'selected' : '') +
          '>' +
          esc(m.name) +
          '</option>'
      )
      .join('');
  };
  const o = modal(
    '<h3 style="font-weight:800">📋 دوره و مسئولان</h3>' +
      '<div class="hami-tip">با نظر درمانگر در هر دوره مسئولان عوض می‌شوند. حامی‌ها همان اعضای قدیمی با نقش «حامی» در پروفایل‌اند.</div>' +
      '<label>عنوان دوره</label><input id="perTitle" value="' +
      esc(p.title || '') +
      '" placeholder="مثلاً دوره بهار ۱۴۰۵">' +
      '<label>مسئولان پیگیری حضور (می‌توانید چند نفر)</label><select id="perAtt" multiple size="4" style="min-height:90px">' +
      opts(p.attendIds) +
      '</select>' +
      '<label>مسئولان شهریه</label><select id="perFee" multiple size="4" style="min-height:90px">' +
      opts(p.feeIds) +
      '</select>' +
      '<label>مسئول تکالیف</label><select id="perHw" multiple size="3" style="min-height:70px">' +
      opts(p.hwIds) +
      '</select>' +
      '<label>یادداشت دوره</label><input id="perNote" value="' +
      esc(p.note || '') +
      '" placeholder="اختیاری">' +
      '<div class="row" style="margin-top:12px"><button class="btn p" style="flex:1" id="perSave">💾 ذخیره</button><button class="btn ghost" id="perCl">انصراف</button></div>'
  );
  $('#perCl', o).onclick = () => o.remove();
  $('#perSave', o).onclick = async () => {
    const pick = id => [...o.querySelectorAll('#' + id + ' option:checked')].map(x => x.value);
    const hadPeriod = Object.prototype.hasOwnProperty.call(d, 'period');
    const previousPeriod = hadPeriod ? JSON.parse(JSON.stringify(d.period)) : null;
    const previousRoles = d.members.map(m => ({
      id: m.id,
      had: Object.prototype.hasOwnProperty.call(m, 'roles'),
      value: Array.isArray(m.roles) ? m.roles.slice() : m.roles,
    }));
    d.period = {
      title: ($('#perTitle', o).value || 'دوره جاری').trim(),
      attendIds: pick('perAtt'),
      feeIds: pick('perFee'),
      hwIds: pick('perHw'),
      note: ($('#perNote', o).value || '').trim(),
    };
    // Keep historical roles; add the current workflow assignments.
    d.members.forEach(m => {
      m.roles = Array.isArray(m.roles) ? m.roles : [];
      const set = (role, ids) => {
        if (ids.includes(m.id) && !m.roles.includes(role)) m.roles.push(role);
      };
      set('attend', d.period.attendIds);
      set('fee', d.period.feeIds);
      set('hw', d.period.hwIds);
    });
    let saved = false;
    try {
      saved = (await Store.save()) !== false;
    } catch (e) {
      saved = false;
    }
    if (!saved) {
      if (hadPeriod) d.period = previousPeriod;
      else delete d.period;
      d.members.forEach(m => {
        const old = previousRoles.find(x => x.id === m.id);
        if (!old) return;
        if (old.had) m.roles = old.value;
        else delete m.roles;
      });
      toast('⚠️ دوره ذخیره نشد؛ اطلاعات قبلی حفظ شد');
      return;
    }
    o.remove();
    render();
    toast('✅ دوره ذخیره شد');
  };
}

/* گزارش نوبت مشخص به حامی‌ها */
function reportRoundToHami(ph) {
  try {
    logActivity('گزارش نوبت ' + ph + ' به حامی');
  } catch (e) {}
  if (!requirePerm('shareSupport', 'اجازه ارسال گزارش ندارید')) return;
  const d = Store.get();
  const key = sessionSel() || curKey();
  if (!key) {
    toast('جلسه مشخص نیست');
    return;
  }
  const s = d.sessions[key] || {};
  const g = { present: [], delay: [], absent: [], problem: [], online: [], none: [] };
  for (const m of d.members) {
    const st = ph === 2 ? (s[m.id] || {}).p2 : (s[m.id] || {}).p1;
    (g[st || 'none'] || g.none).push(m);
  }
  const roundName = ph === 1 ? 'نوبت ۱ — تماس قبلی (روز/ساعت‌های قبل)' : 'نوبت ۲ — پشت در کلاس';
  const lines = [];
  lines.push('🤝 گزارش به حامی‌ها');
  lines.push(d.settings.className || 'کلاس');
  lines.push(roundName);
  lines.push('جلسه: ' + Jalali.fmt(Jalali.fromKey(key)));
  lines.push('');
  const block = (title, arr, icon) => {
    if (!arr.length) return;
    lines.push(icon + ' ' + title + ' (' + Jalali.toFa(arr.length) + '):');
    arr.forEach(m => {
      const ex = s[m.id] || {};
      let t = '• ' + m.name;
      const status = ph === 2 ? ex.p2 : ex.p1;
      const time = ph === 2 ? ex.time2 : ex.time;
      const note = ph === 2 ? ex.note2 || '' : ex.note || '';
      if (status === 'delay' && time) t += ' (ساعت ' + Jalali.toFa(time) + ')';
      // Only share a note for a non-present status; notes may contain personal information.
      if (status && status !== 'present' && note) t += ' — ' + note;
      lines.push(t);
    });
    lines.push('');
  };
  block('حاضر', g.present, '✅');
  block('تأخیر', g.delay, '⏰');
  block('بدون حضور', g.absent, '📭');
  block('مشکل / نیاز هماهنگی', g.problem, '💬');
  block('آنلاین', g.online, '💻');
  block('هنوز ثبت‌نشده', g.none, '—');
  lines.push(
    '— گزارش مربوط به همین جلسه است؛ یادداشت‌ها ممکن است اطلاعات شخصی داشته باشند، پیش از ارسال بازبینی کنید. —'
  );
  const txt = lines.join('\n');
  const o = modal(
    '<h3 style="font-weight:800">📤 گزارش ' +
      esc(roundName) +
      '</h3>' +
      '<p class="role-hint">این متن برای حامی‌هاست: پشتیبان مسئولان جدید و رابط با درمانگر.</p>' +
      '<textarea id="rndRep" rows="12" readonly style="font-size:.88em">' +
      esc(txt) +
      '</textarea>' +
      '<div class="row" style="margin-top:10px"><button class="btn p" style="flex:1" id="rrCopy">📋 کپی</button><button class="btn g" style="flex:1" id="rrShare">📤 ارسال</button></div>'
  );
  $('#rrCopy', o).onclick = () => copyTxt(txt);
  $('#rrShare', o).onclick = () => shareTxt(txt);
}

/* چک‌لیست در کلاس برای اعلام به درمانگر */
function doorKey() {
  const k = sessionSel() || curKey();
  return k || Jalali.toKey(Jalali.today());
}
function doorState() {
  const d = Store.get();
  const k = doorKey();
  d.doorChecks = d.doorChecks || {};
  if (!d.doorChecks[k]) d.doorChecks[k] = {};
  return d.doorChecks[k];
}
async function changeDoorCheck(min) {
  const d = Store.get(),
    key = doorKey(),
    field = String(min);
  const hadBucket = Object.prototype.hasOwnProperty.call(d.doorChecks || {}, key);
  const hadValue = hadBucket && Object.prototype.hasOwnProperty.call(d.doorChecks[key], field);
  const previous = hadValue ? d.doorChecks[key][field] : undefined;
  d.doorChecks = d.doorChecks || {};
  d.doorChecks[key] = d.doorChecks[key] || {};
  d.doorChecks[key][field] = !d.doorChecks[key][field];
  let saved = false;
  try {
    saved = (await Store.save()) !== false;
  } catch (e) {
    saved = false;
  }
  if (!saved) {
    if (hadValue) d.doorChecks[key][field] = previous;
    else delete d.doorChecks[key][field];
    if (!hadBucket && d.doorChecks[key] && !Object.keys(d.doorChecks[key]).length)
      delete d.doorChecks[key];
    toast('⚠️ یادآوری ذخیره نشد؛ وضعیت قبلی حفظ شد');
    return null;
  }
  return !!d.doorChecks[key][field];
}
async function toggleDoorCheck(min) {
  const checked = await changeDoorCheck(min);
  if (checked === null) return;
  if (route === 'entry') renderEntry();
  else render();
  if (!checked) return;
  const msg =
    min === 3 ? '🚪 وقت باز کردن در کلاس' : '📣 به درمانگر بگویید: ' + min + ' دقیقه تا شروع';
  toast(msg);
}
function doorChecklistHTML() {
  const st = doorState();
  const items = [
    [15, 'به درمانگر بگویید: ۱۵ دقیقه مانده'],
    [8, 'به درمانگر بگویید: ۸ دقیقه مانده'],
    [5, 'به درمانگر بگویید: ۵ دقیقه مانده'],
    [3, '🚪 در کلاس را باز کنید'],
  ];
  let h = '<div class="card"><h3>🚪 یادآور پشت در (برای درمانگر)</h3>';
  h +=
    '<p class="stat-line">در ۴ نوبت زمان باقی‌مانده را اعلام کنید؛ در ۳ دقیقه در را باز کنید.</p><div class="door-check">';
  items.forEach(([min, act]) => {
    const done = !!st[String(min)];
    h +=
      '<div class="door-item' +
      (done ? ' done' : '') +
      '"><span class="min">' +
      Jalali.toFa(min) +
      '</span><span class="act">' +
      act +
      '</span>';
    h +=
      '<button type="button" class="btn sm ' +
      (done ? 'ghost' : 'p') +
      '" data-door-check="' +
      min +
      '">' +
      (done ? '✓' : 'ثبت') +
      '</button></div>';
  });
  h += '</div></div>';
  return h;
}
function bindDoorChecklist(container) {
  if (!container) return;
  container.querySelectorAll('[data-door-check]').forEach(btn => {
    btn.onclick = () => {
      const min = Number(btn.getAttribute('data-door-check'));
      const checked = changeDoorCheck(min);
      container.innerHTML = doorChecklistHTML();
      bindDoorChecklist(container);
      if (checked === null || !checked) return;
      const msg =
        min === 3 ? '🚪 وقت باز کردن در کلاس' : '📣 به درمانگر بگویید: ' + min + ' دقیقه تا شروع';
      toast(msg);
    };
  });
}
function showDoorChecklist() {
  const o = modal(
    '<div id="doorChecklistDialog"></div><button type="button" class="btn ghost" id="doorChecklistClose" style="width:100%;margin-top:8px">بستن</button>'
  );
  const host = o.querySelector('#doorChecklistDialog');
  host.innerHTML = doorChecklistHTML();
  bindDoorChecklist(host);
  const close = o.querySelector('#doorChecklistClose');
  if (close) close.onclick = () => o.remove();
}
window.showDoorChecklist = showDoorChecklist;

/* مهلت شهریه: یک روز قبل از کلاس */
function feeDeadlineInfo() {
  const d = Store.get();
  const raw = d.settings.feeDeadlineDays,
    parsed = Number(raw);
  const days = raw != null && Number.isFinite(parsed) && parsed >= 0 ? parsed : 1;
  const nc = nextClass();
  if (!nc) return { ok: true, text: 'کلاسی تنظیم نشده', overdue: [], days };
  const deadline = new Date(nc.t.getTime() - days * 864e5);
  const now = new Date();
  const key = Jalali.toKey(nc.date);
  const f = d.fees[key] || {};
  const overdue = d.members.filter(m => !(f[m.id] && f[m.id].paid));
  const past = now >= deadline;
  return {
    ok: !past || !overdue.length,
    past,
    deadline,
    nc,
    key,
    overdue,
    days,
    text: past
      ? 'مهلت واریز گذشته — ' + Jalali.toFa(overdue.length) + ' نفر هنوز واریز نکرده‌اند'
      : 'مهلت واریز: تا ' +
        Jalali.fmt(
          Jalali.toJ(deadline.getFullYear(), deadline.getMonth() + 1, deadline.getDate())
        ) +
        (days === 1 ? ' (یک روز قبل از کلاس)' : ' (' + Jalali.toFa(days) + ' روز قبل از کلاس)'),
  };
}
function reportFeesToHami() {
  if (!requirePerm('shareSupport')) return;
  const d = Store.get();
  const info = feeDeadlineInfo();
  const key = curFeeKey();
  const lines = [];
  lines.push('💰 گزارش شهریه برای حامی‌ها');
  lines.push(d.settings.className || 'کلاس');
  if (key) lines.push('جلسه: ' + Jalali.fmt(Jalali.fromKey(key)));
  lines.push(info.key === key ? info.text : 'وضعیت پرداخت مربوط به جلسه انتخاب‌شده است.');
  lines.push('');
  const f = key ? d.fees[key] || {} : {};
  const paid = [],
    unpaid = [];
  d.members.forEach(m => {
    (f[m.id] && f[m.id].paid ? paid : unpaid).push(m);
  });
  if (paid.length) {
    lines.push('✅ واریز شده (' + Jalali.toFa(paid.length) + '):');
    paid.forEach(m => lines.push('• ' + m.name));
    lines.push('');
  }
  if (unpaid.length) {
    lines.push('⏳ هنوز واریز نشده (' + Jalali.toFa(unpaid.length) + '):');
    unpaid.forEach(m => lines.push('• ' + m.name));
    lines.push('');
  }
  lines.push('— مسئولان شهریه این دوره می‌توانند اکسل را جدا خروجی بگیرند —');
  const txt = lines.join('\n');
  const o = modal(
    '<h3 style="font-weight:800">📤 گزارش شهریه به حامی‌ها</h3><textarea rows="12" readonly id="feeHami">' +
      esc(txt) +
      '</textarea><div class="row" style="margin-top:10px"><button class="btn p" style="flex:1" id="fhC">📋 کپی</button><button class="btn g" style="flex:1" id="fhS">📤 ارسال</button></div>'
  );
  $('#fhC', o).onclick = () => copyTxt(txt);
  $('#fhS', o).onclick = () => shareTxt(txt);
}

/* ============ v12: قابلیت‌های جدید ============ */
const DEFAULT_TEMPLATES = {
  attend:
    'سلام {name}، یادآوری کلاس {class} در {date} ساعت {time}. لطفاً تأیید حضور بدهید. ممنون 🙏',
  fee: 'سلام {name}، یادآوری واریز شهریه کلاس {class} تا قبل از {date}. پس از واریز فیش را ارسال کنید. سپاس',
  hami: 'گزارش برای حامی‌ها — {class} — {date}\nجزئیات در پیام بعدی.',
};
function getTemplates() {
  const d = Store.get();
  return Object.assign({}, DEFAULT_TEMPLATES, (d.settings && d.settings.msgTemplates) || {});
}
function fillTpl(tpl, vars) {
  let s = tpl || '';
  Object.keys(vars || {}).forEach(k => {
    s = s.split('{' + k + '}').join(vars[k] == null ? '' : String(vars[k]));
  });
  return s;
}
function storageInfo() {
  try {
    const data = Store.get();
    const stored = localStorage.getItem('mct:data');
    const serialized = stored || JSON.stringify(data);
    const bytes = typeof Blob === 'function' ? new Blob([serialized]).size : serialized.length * 2;
    const kb = Math.round(bytes / 1024);
    return {
      ok: true,
      kb,
      mb: (bytes / (1024 * 1024)).toFixed(2),
      pct: Math.min(100, Math.round((bytes / (5 * 1024 * 1024)) * 100)),
      sessions: Object.keys(data.sessions || {}).length,
      members: Array.isArray(data.members) ? data.members.length : 0,
    };
  } catch (error) {
    return { ok: false, kb: 0, mb: '0.00', pct: 0, sessions: 0, members: 0 };
  }
}
async function persistAppChange(rollback) {
  try {
    if ((await Store.save()) !== false) return true;
  } catch (e) {}
  try {
    if (typeof rollback === 'function') rollback();
  } catch (e) {}
  return false;
}

function logActivity(text) {
  try {
    const d = Store.get();
    d.activityLog = d.activityLog || [];
    const u = currentUser();
    d.activityLog.unshift({
      t: Date.now(),
      by: u ? u.name : '—',
      text: String(text).slice(0, 120),
    });
    if (d.activityLog.length > 80) d.activityLog = d.activityLog.slice(0, 80);
    // Activity history is best-effort; do not leak an unhandled async rejection.
    void Store.save().catch(() => {});
  } catch (e) {}
}
function sessionCompareHTML() {
  const d = Store.get();
  const keys = Object.keys(d.sessions || {})
    .sort()
    .reverse();
  if (keys.length < 1) return '';
  const calc = key => {
    const s = d.sessions[key] || {};
    let p = 0,
      a = 0,
      n = d.members.length || 1;
    d.members.forEach(m => {
      const st = (s[m.id] || {}).p2 || (s[m.id] || {}).p1;
      if (st === 'present' || st === 'delay' || st === 'online') p++;
      else if (st === 'absent' || st === 'problem') a++;
    });
    return { key, pct: Math.round((p / n) * 100), p, a };
  };
  const cur = calc(keys[0]);
  const prev = keys[1] ? calc(keys[1]) : null;
  let h = '<div class="card fade-up"><h3>📊 مقایسه جلسات</h3><div class="compare-grid">';
  h +=
    '<div class="box"><div class="stat-line">آخرین جلسه</div><div class="n">' +
    Jalali.toFa(cur.pct) +
    '٪</div><div class="stat-line">' +
    Jalali.fmt(Jalali.fromKey(cur.key)) +
    '</div></div>';
  if (prev)
    h +=
      '<div class="box"><div class="stat-line">جلسه قبل</div><div class="n">' +
      Jalali.toFa(prev.pct) +
      '٪</div><div class="stat-line">' +
      (cur.pct - prev.pct >= 0 ? '+' : '') +
      Jalali.toFa(cur.pct - prev.pct) +
      '٪ نسبت به قبل</div></div>';
  else h += '<div class="box"><div class="stat-line">جلسه قبل</div><div class="n">—</div></div>';
  h += '</div></div>';
  return h;
}
function backupReminderHTML() {
  const d = Store.get();
  const last = d.settings.lastBackupAt;
  const week = 7 * 864e5;
  if (last && Date.now() - last < week) return '';
  return '<div class="backup-banner noprint">💾 بیش از یک هفته از آخرین پشتیبان گذشته (یا هنوز نگرفته‌اید). از تنظیمات پشتیبان بگیرید تا داده از دست نرود. <button class="btn sm ghost" onclick="backup()">⬇️ پشتیبان الان</button></div>';
}
function activityHTML() {
  const d = Store.get();
  const log = (d.activityLog || []).slice(0, 6);
  if (!log.length) return '';
  let h = '<div class="card noprint"><h3>📝 فعالیت‌های اخیر</h3>';
  log.forEach(a => {
    const dt = new Date(a.t);
    const t =
      Jalali.toFa(dt.getHours()) + ':' + Jalali.toFa(String(dt.getMinutes()).padStart(2, '0'));
    h +=
      '<div class="activity-item"><b>' +
      esc(a.by) +
      '</b> — ' +
      esc(a.text) +
      ' <span class="shortcut-hint">' +
      t +
      '</span></div>';
  });
  h += '</div>';
  return h;
}
function onlineBadgeHTML() {
  const on = navigator.onLine;
  return (
    '<span class="online-dot' +
    (on ? '' : ' off') +
    '" title="' +
    (on ? 'آنلاین' : 'آفلاین') +
    '"></span>' +
    (on ? 'آنلاین' : 'آفلاین')
  );
}
function waMsg(phone, text) {
  if (!phone) {
    toast('شماره ندارد');
    return;
  }
  const url = waLink(phone);
  const base = url.split('?')[0];
  const full = base + '?text=' + encodeURIComponent(text || '');
  window.open(full, '_blank');
}
/* ساعت کلاس برای یک جلسه مشخص — متن پیام‌ها باید با همان جلسهٔ انتخاب‌شده بخواند */
function sessionScheduleFor(key) {
  const d = Store.get();
  if (!key || !validSessionKey(key)) return { time: '' };
  const weekly = (d.classes || []).find(c => Number(c.dow) === Jalali.dow(Jalali.fromKey(key)));
  const extra = (d.extra || []).find(x => x && x.key === key);
  return { time: (extra && extra.start) || (weekly && weekly.start) || '' };
}
function remindUnpaidWA() {
  if (!requirePerm('fees')) return;
  const d = Store.get();
  /* شهریهٔ جلسهٔ انتخاب‌شده، نه همیشه جلسهٔ بعدی — جلوگیری از ارسال یادآوری برای جلسهٔ اشتباه */
  const key = curFeeKey();
  const f = key ? d.fees[key] || {} : {};
  const unpaid = d.members.filter(m => !(f[m.id] && f[m.id].paid) && (m.phones || [])[0]);
  if (!unpaid.length) {
    toast('همه پرداخت کرده‌اند یا شماره ندارند');
    return;
  }
  const tpl = getTemplates().fee;
  const vars = {
    class: d.settings.className || 'کلاس',
    date: key ? Jalali.fmt(Jalali.fromKey(key)) : '',
    time: sessionScheduleFor(key).time,
  };
  // open first; show list modal for rest
  const o = modal(
    '<h3 style="font-weight:800">📤 یادآوری شهریه واتساپ</h3><p class="role-hint">برای هر نفر پیام آماده با الگوی پیش‌فرض باز می‌شود.</p>' +
      unpaid
        .map(
          m =>
            '<div class="mem"><b>' +
            esc(m.name) +
            '</b><button class="btn sm g" style="margin-right:auto" data-wa="' +
            esc((m.phones || [])[0]) +
            '" data-name="' +
            esc(m.name) +
            '">واتساپ</button></div>'
        )
        .join('') +
      '<button class="btn ghost" style="width:100%;margin-top:8px" id="waCl">بستن</button>'
  );
  $('#waCl', o).onclick = () => o.remove();
  o.querySelectorAll('[data-wa]').forEach(b => {
    b.onclick = () => {
      const msg = fillTpl(tpl, Object.assign({}, vars, { name: b.getAttribute('data-name') }));
      waMsg(b.getAttribute('data-wa'), msg);
      logActivity('یادآوری شهریه واتساپ: ' + b.getAttribute('data-name'));
    };
  });
}
function attendRemindWA() {
  if (!requirePerm('attend')) return;
  const d = Store.get();
  const key = sessionSel() || curKey();
  if (!key) {
    toast('جلسه مشخص نیست');
    return;
  }
  const s = d.sessions[key] || {};
  const need = d.members.filter(m => {
    const st = (s[m.id] || {}).p1;
    return !st && (m.phones || [])[0];
  });
  if (!need.length) {
    toast('مورد ثبت‌نشده با شماره نیست');
    return;
  }
  const tpl = getTemplates().attend;
  const vars = {
    class: d.settings.className || 'کلاس',
    date: Jalali.fmt(Jalali.fromKey(key)),
    time: sessionScheduleFor(key).time,
  };
  const o = modal(
    '<h3 style="font-weight:800">📞 پیامک/واتساپ یادآوری حضور</h3>' +
      need
        .map(
          m =>
            '<div class="mem"><b>' +
            esc(m.name) +
            '</b><button class="btn sm g" style="margin-right:auto" data-wa="' +
            esc((m.phones || [])[0]) +
            '" data-name="' +
            esc(m.name) +
            '">واتساپ</button></div>'
        )
        .join('') +
      '<button class="btn ghost" style="width:100%;margin-top:8px" id="waCl2">بستن</button>'
  );
  $('#waCl2', o).onclick = () => o.remove();
  o.querySelectorAll('[data-wa]').forEach(b => {
    b.onclick = () => {
      waMsg(
        b.getAttribute('data-wa'),
        fillTpl(tpl, Object.assign({}, vars, { name: b.getAttribute('data-name') }))
      );
      logActivity('یادآوری حضور: ' + b.getAttribute('data-name'));
    };
  });
}
function editTemplates() {
  if (!requirePerm('settings')) return;
  const t = getTemplates();
  const o = modal(
    '<h3 style="font-weight:800">📝 الگوهای پیام</h3><p class="role-hint">متغیرها: {name} {class} {date} {time}</p>' +
      '<label>یادآوری حضور</label><textarea id="tplA" rows="3">' +
      esc(t.attend) +
      '</textarea>' +
      '<label>یادآوری شهریه</label><textarea id="tplF" rows="3">' +
      esc(t.fee) +
      '</textarea>' +
      '<label>سربرگ گزارش حامی</label><textarea id="tplH" rows="2">' +
      esc(t.hami) +
      '</textarea>' +
      '<div class="row" style="margin-top:10px"><button class="btn p" style="flex:1" id="tplS">💾 ذخیره</button><button class="btn ghost" id="tplC">انصراف</button></div>'
  );
  $('#tplC', o).onclick = () => o.remove();
  $('#tplS', o).onclick = async () => {
    const d = Store.get();
    const previous = d.settings.msgTemplates;
    d.settings.msgTemplates = {
      attend: $('#tplA', o).value,
      fee: $('#tplF', o).value,
      hami: $('#tplH', o).value,
    };
    let saved = false;
    try {
      saved = (await Store.save()) !== false;
    } catch (e) {
      saved = false;
    }
    if (!saved) {
      if (previous === undefined) delete d.settings.msgTemplates;
      else d.settings.msgTemplates = previous;
      toast('⚠️ الگوها ذخیره نشد؛ مقادیر قبلی حفظ شدند');
      return;
    }
    o.remove();
    toast('✅ الگوها ذخیره شد');
    logActivity('ویرایش الگوهای پیام');
  };
}
async function toggleAutoTheme() {
  const d = Store.get(),
    previous = !!d.settings.autoTheme,
    previousTheme = d.settings.theme;
  d.settings.autoTheme = !previous;
  let saved = false;
  try {
    saved = (await Store.save()) !== false;
  } catch (e) {
    saved = false;
  }
  if (!saved) {
    d.settings.autoTheme = previous;
    if (previousTheme === undefined) delete d.settings.theme;
    else d.settings.theme = previousTheme;
    applyTheme();
    toast('⚠️ تنظیم تم خودکار ذخیره نشد؛ تنظیم قبلی حفظ شد');
    return;
  }
  applyAutoTheme();
  toast(d.settings.autoTheme ? 'تم خودکار روشن شد' : 'تم خودکار خاموش شد');
  render();
}
async function applyAutoTheme() {
  const d = Store.get();
  if (!d.settings.autoTheme) return true;
  const h = new Date().getHours();
  const dark = h >= 19 || h < 7;
  if (document.body.classList.contains('dark') !== dark) {
    const previousTheme = d.settings.theme;
    d.settings.theme = dark ? 'dark' : 'light';
    if (!(await persistAppChange(() => { d.settings.theme = previousTheme; }))) {
      applyTheme();
      return false;
    }
  }
  return true;
}
// Keyboard shortcuts desktop
function bindShortcuts() {
  if (window._mctKeys) return;
  window._mctKeys = true;
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openCommandPalette();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
      e.preventDefault();
      try {
        backup();
      } catch (err) {}
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === '/') {
      e.preventDefault();
      const f = document.querySelector("#app input[name='list-filter']");
      if (f) f.focus();
      return;
    }
    if (
      e.target &&
      (e.target.tagName === 'INPUT' ||
        e.target.tagName === 'TEXTAREA' ||
        e.target.tagName === 'SELECT')
    )
      return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const map = {
      h: 'home',
      a: 'attend',
      f: 'fees',
      m: 'members',
      w: 'homework',
      t: 'tasks',
      s: 'settings',
      g: 'help',
      o: 'more',
      r: 'reports',
    };
    const k = e.key.toLowerCase();
    if (map[k] && route !== 'login' && route !== 'entry') {
      e.preventDefault();
      go(map[k]);
    }
    if (k === 'e' && route !== 'login' && route !== 'entry' && can('attend')) {
      e.preventDefault();
      openEntry();
    }
    if (k === 'n' && route !== 'login' && route !== 'entry' && can('edit')) {
      e.preventDefault();
      memberForm();
    }
    if (k === '?' || k === '/') {
      e.preventDefault();
      go('help');
    }
  });
}
async function markBackupDone() {
  const d = Store.get();
  const previous = d.settings.lastBackupAt;
  d.settings.lastBackupAt = Date.now();
  if (!(await persistAppChange(() => { d.settings.lastBackupAt = previous; }))) {
    toast('⚠️ زمان آخرین پشتیبان ذخیره نشد');
    return false;
  }
  return true;
}

/* ============ v13: انسان‌محور + شبکه اجتماعی + هوشمند ============ */
function presenceStreak(id) {
  const d = Store.get();
  const keys = Object.keys(d.sessions || {})
    .sort()
    .reverse();
  let s = 0;
  for (const k of keys) {
    const st = (d.sessions[k][id] || {}).p2 || (d.sessions[k][id] || {}).p1;
    /* حضور آنلاین هم جزو استریک حضور است (v129) */
    if (st === 'present' || st === 'delay' || st === 'online') s++;
    else break;
  }
  return s;
}
function streakBadge(id) {
  const n = presenceStreak(id);
  if (n < 3) return '';
  return '<span class="streak" title="حضور پیاپی">🔥 ' + Jalali.toFa(n) + '</span>';
}
function smartNextActionHTML() {
  const d = Store.get();
  const nc = nextClass();
  const key = sessionSel() || curKey();
  const s = key ? d.sessions[key] || {} : {};
  const f = key ? d.fees[key] || {} : {};
  const un1 = d.members.filter(m => !(s[m.id] || {}).p1).length;
  const un2 = d.members.filter(m => !(s[m.id] || {}).p2).length;
  const unp = d.members.filter(m => !(f[m.id] && f[m.id].paid)).length;
  let title = 'پیشنهاد هوشمند',
    body = '',
    act = '';
  const now = Date.now();
  const msToClass = nc ? nc.t - now : null;
  if (msToClass != null && msToClass > 0 && msToClass < 45 * 6e4) {
    title = 'الان وقت نوبت ۲ است';
    body = 'کمتر از ۴۵ دقیقه تا کلاس — پشت در تماس بگیرید و چک‌لیست درمانگر را بزنید.';
    act = '<button class="btn sm p" onclick="openEntry()">🚪 نوبت ۲</button>';
  } else if (un1 > 0 && (msToClass == null || msToClass > 2 * 36e5)) {
    title = 'نوبت ۱ ناتمام';
    body = Jalali.toFa(un1) + ' نفر هنوز در تماس قبلی ثبت نشده‌اند.';
    act =
      '<button class="btn sm p" onclick="go(\'attend\')">📞 ادامه نوبت ۱</button> <button class="btn sm ghost" onclick="attendRemindWA()">💬 واتساپ</button>';
  } else if (unp > 0) {
    title = 'پیگیری شهریه';
    body = Jalali.toFa(unp) + ' نفر هنوز واریز نکرده‌اند.';
    act =
      '<button class="btn sm p" onclick="go(\'fees\')">💰 شهریه</button> <button class="btn sm ghost" onclick="remindUnpaidWA()">💚 یادآوری</button>';
  } else if (un2 > 0 && msToClass != null && msToClass < 864e5) {
    title = 'آماده‌سازی نوبت ۲';
    body = 'نوبت ۱ خوب پیش رفته؛ برای پشت در آماده شوید.';
    act = '<button class="btn sm p" onclick="openEntry()">ورود به نوبت ۲</button>';
  } else {
    title = 'وضعیت پایدار';
    body = 'کار فوری نیست. می‌توانید گزارش به حامی‌ها یا پشتیبان بگیرید.';
    act =
      '<button class="btn sm ghost" onclick="reportRoundToHami(1)">📤 گزارش</button> <button class="btn sm ghost" onclick="backup()">💾 پشتیبان</button>';
  }
  return (
    '<div class="next-action fade-up noprint"><div class="na-title">✨ ' +
    title +
    '</div><div style="font-size:.88em;margin-bottom:8px">' +
    body +
    '</div><div class="row" style="flex-wrap:wrap;gap:6px">' +
    act +
    '</div></div>'
  );
}
function celebrateConfetti() {
  const c = document.createElement('div');
  c.className = 'celebrate';
  const colors = ['#2563eb', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#38bdf8'];
  for (let i = 0; i < 40; i++) {
    const p = document.createElement('i');
    p.style.left = Math.random() * 100 + '%';
    p.style.background = colors[i % colors.length];
    p.style.animationDelay = Math.random() * 0.8 + 's';
    p.style.width = 6 + Math.random() * 8 + 'px';
    p.style.height = 6 + Math.random() * 8 + 'px';
    c.appendChild(p);
  }
  document.body.appendChild(c);
  setTimeout(() => c.remove(), 2800);
  try {
    navigator.vibrate && navigator.vibrate([40, 30, 40, 30, 80]);
  } catch (e) {}
}
function checkSessionComplete() {
  const d = Store.get();
  const key = sessionSel() || curKey();
  if (!key || !d.members.length) return;
  const s = d.sessions[key] || {};
  const all = d.members.every(m => (s[m.id] || {}).p1 || (s[m.id] || {}).p2);
  if (all) {
    celebrateConfetti();
    toast('🎉 همه ثبت شدند — عالی بود!');
    logActivity('تکمیل ثبت حضور جلسه');
  }
}
function tgShare(text) {
  const url = 'https://t.me/share/url?url=&text=' + encodeURIComponent(text);
  window.open(url, '_blank');
}
function shareNative(text, title) {
  if (navigator.share) {
    navigator.share({ title: title || 'MCT', text: text }).catch(() => {});
  } else {
    copyTxt(text);
  }
}
function buildStoryCard(kind) {
  // kind: attend | fees
  const d = Store.get();
  const key = sessionSel() || curKey();
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  // gradient bg
  const g = ctx.createLinearGradient(0, 0, 0, 1920);
  g.addColorStop(0, '#1d4ed8');
  g.addColorStop(0.5, '#2563eb');
  g.addColorStop(1, '#0ea5e9');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1080, 1920);
  // soft circles
  ctx.fillStyle = 'rgba(255,255,255,.06)';
  ctx.beginPath();
  ctx.arc(200, 400, 300, 0, 6.3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(900, 1400, 400, 0, 6.3);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 54px Tahoma,sans-serif';
  ctx.fillText(d.settings.className || 'کلاس', 540, 280);
  ctx.font = '32px Tahoma,sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  const dateStr = key ? Jalali.fmt(Jalali.fromKey(key)) : Jalali.fmt(Jalali.today());
  ctx.fillText(dateStr, 540, 360);
  let title = 'گزارش حضور',
    lines = [];
  if (kind === 'fees') {
    title = 'گزارش شهریه';
    const f = key ? d.fees[key] || {} : {};
    const paid = d.members.filter(m => f[m.id] && f[m.id].paid).length;
    const un = d.members.length - paid;
    lines = ['پرداخت‌شده: ' + paid, 'باقی‌مانده: ' + un, 'کل اعضا: ' + d.members.length];
  } else {
    const s = key ? d.sessions[key] || {} : {};
    let p = 0,
      del = 0,
      ab = 0,
      pr = 0,
      on = 0;
    d.members.forEach(m => {
      const st = (s[m.id] || {}).p2 || (s[m.id] || {}).p1;
      if (st === 'present') p++;
      else if (st === 'delay') del++;
      else if (st === 'absent') ab++;
      else if (st === 'problem') pr++;
      else if (st === 'online') on++;
    });
    lines = [
      'حاضر: ' + p,
      'تأخیر: ' + del,
      'آنلاین: ' + on,
      'بدون حضور: ' + ab,
      'نیاز هماهنگی: ' + pr,
    ];
  }
  ctx.font = 'bold 64px Tahoma,sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(title, 540, 520);
  ctx.font = 'bold 48px Tahoma,sans-serif';
  lines.forEach((ln, i) => {
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    ctx.fillText(ln, 540, 680 + i * 100);
  });
  ctx.font = '28px Tahoma,sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,.7)';
  ctx.fillText('My-Class-Track · برای حامی‌ها', 540, 1750);
  ctx.fillText('با احترام و حفظ حریم اعضا', 540, 1800);
  return canvas;
}
function shareStoryCard(kind) {
  kind = kind || 'attend';
  const canvas = buildStoryCard(kind);
  const o = modal(
    '<h3 style="font-weight:800">📸 کارت استوری</h3><p class="role-hint">برای وضعیت واتساپ، تلگرام یا اینستاگرام — بدون جزئیات محرمانه.</p><div class="story-preview"><canvas id="storyCv" width="1080" height="1920" style="width:100%"></canvas></div>' +
      '<div class="share-grid" style="margin-top:10px">' +
      '<button class="btn p" id="stDl">⬇️ دانلود تصویر</button>' +
      '<button class="btn g" id="stWa">واتساپ</button>' +
      '<button class="btn ghost" id="stTg">تلگرام</button>' +
      '<button class="btn ghost" id="stSh">اشتراک</button></div>'
  );
  const cv = $('#storyCv', o);
  cv.getContext('2d').drawImage(canvas, 0, 0);
  const blobP = new Promise(res => canvas.toBlob(res, 'image/png'));
  $('#stDl', o).onclick = async () => {
    const b = await blobP;
    if (!b || !downloadBlob(b, 'mct-story.png')) {
      toast('⚠️ ساخت تصویر ناموفق بود');
      return;
    }
    logActivity('دانلود کارت استوری');
  };
  $('#stWa', o).onclick = () => {
    // WhatsApp can't attach image via URL easily; download + tip
    toast('تصویر را دانلود کنید و در وضعیت واتساپ بگذارید');
    $('#stDl', o).click();
  };
  $('#stTg', o).onclick = () => {
    toast('تصویر را دانلود و در تلگرام بفرستید');
    $('#stDl', o).click();
  };
  $('#stSh', o).onclick = async () => {
    const b = await blobP;
    const file = new File([b], 'mct-story.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator
        .share({ files: [file], title: 'گزارش کلاس', text: 'گزارش بدون جزئیات محرمانه' })
        .catch(() => {});
    } else if (navigator.share) {
      navigator
        .share({ title: 'گزارش کلاس', text: 'کارت استوری را از اپ ذخیره کنید' })
        .catch(() => {});
    } else toast('اشتراک فایل در این مرورگر پشتیبانی نمی‌شود — دانلود کنید');
  };
}
function humanHamiSummary() {
  const d = Store.get();
  const key = sessionSel() || curKey();
  if (!key) {
    toast('جلسه نیست');
    return;
  }
  const s = d.sessions[key] || {};
  let p = 0,
    del = 0,
    ab = 0,
    pr = 0,
    on = 0,
    none = 0;
  d.members.forEach(m => {
    const st = (s[m.id] || {}).p2 || (s[m.id] || {}).p1;
    if (st === 'present') p++;
    else if (st === 'delay') del++;
    else if (st === 'absent') ab++;
    else if (st === 'problem') pr++;
    else if (st === 'online') on++;
    else none++;
  });
  const total = d.members.length || 1;
  const pct = Math.round(((p + del + on) / total) * 100);
  let tone = 'وضعیت کلی خوب است.';
  if (pct < 60) tone = 'نیاز به پیگیری حمایتگرانه داریم.';
  else if (pct < 80) tone = 'وضعیت قابل قبول است؛ چند نفر را نرم پیگیری کنیم.';
  const text = [
    '🤝 خلاصه انسانی برای حامی‌ها',
    d.settings.className || 'کلاس',
    'تاریخ: ' + Jalali.fmt(Jalali.fromKey(key)),
    '',
    'حدود ' + Jalali.toFa(pct) + '٪ اعضا حاضر یا با تأخیر هماهنگ شده‌اند.',
    tone,
    p ? 'حاضر: ' + Jalali.toFa(p) : '',
    del ? 'تأخیر: ' + Jalali.toFa(del) : '',
    ab ? 'بدون حضور: ' + Jalali.toFa(ab) : '',
    pr ? 'نیاز هماهنگی: ' + Jalali.toFa(pr) : '',
    none ? 'هنوز نامشخص: ' + Jalali.toFa(none) : '',
    '',
    '— بدون ذکر جزئیات محرمانه —',
  ]
    .filter(Boolean)
    .join('\n');
  const o = modal(
    '<h3 style="font-weight:800">🤝 خلاصه انسانی</h3><textarea rows="12" readonly id="humSum">' +
      esc(text) +
      '</textarea>' +
      '<div class="share-grid" style="margin-top:10px">' +
      '<button class="btn p" id="hsCopy">📋 کپی</button>' +
      '<button class="btn g" id="hsWa">واتساپ</button>' +
      '<button class="btn ghost" id="hsTg">تلگرام</button>' +
      '<button class="btn ghost" id="hsSh">اشتراک</button></div>'
  );
  $('#hsCopy', o).onclick = () => copyTxt(text);
  $('#hsWa', o).onclick = () =>
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
  $('#hsTg', o).onclick = () => tgShare(text);
  $('#hsSh', o).onclick = () => shareNative(text, 'خلاصه حامی');
  logActivity('خلاصه انسانی برای حامی');
}
async function toggleFocusMode() {
  const d = Store.get();
  const previous = !!d.settings.focusMode;
  d.settings.focusMode = !previous;
  let saved = false;
  try {
    saved = await Store.save();
  } catch (error) {
    saved = false;
  }
  if (!saved) {
    d.settings.focusMode = previous;
    toast('ذخیرهٔ حالت تمرکز انجام نشد؛ تغییرات حفظ نشد');
    return false;
  }
  document.body.classList.toggle('focus-on', !!d.settings.focusMode);
  toast(d.settings.focusMode ? '🎯 حالت تمرکز پشت در روشن' : 'حالت تمرکز خاموش');
  if (route === 'entry') renderEntry();
  else render();
  return true;
}
async function toggleA11y() {
  const d = Store.get();
  const previous = !!d.settings.a11y;
  d.settings.a11y = !previous;
  if (!(await persistAppChange(() => { d.settings.a11y = previous; }))) {
    document.body.classList.toggle('a11y-on', previous);
    toast('⚠️ تنظیم دسترسی‌پذیری ذخیره نشد؛ مقدار قبلی حفظ شد');
    return false;
  }
  document.body.classList.toggle('a11y-on', !!d.settings.a11y);
  toast(d.settings.a11y ? 'دسترسی‌پذیری بیشتر فعال شد' : 'حالت عادی');
  render();
  return true;
}
function applyA11yFocus() {
  const d = Store.get();
  document.body.classList.toggle('a11y-on', !!(d.settings && d.settings.a11y));
  document.body.classList.toggle(
    'focus-on',
    !!(d.settings && d.settings.focusMode && route === 'entry')
  );
}

/* ============ v14: تقسیم وظایف ============ */
function assignMap(kind) {
  const d = Store.get();
  d.assignments = d.assignments || { attend: {}, fee: {} };
  if (!d.assignments[kind]) d.assignments[kind] = {};
  return d.assignments[kind];
}
function myAssigneeId() {
  const u = currentUser();
  if (!u) return null;
  const d = Store.get();
  if (u.memberId) return u.memberId;
  const m = d.members.find(x => x.name === u.name);
  return m ? m.id : 'user:' + u.id;
}
function isMine(kind, memberId) {
  const map = assignMap(kind);
  const aid = map[memberId];
  if (!aid) return true;
  return aid === myAssigneeId();
}
function assigneeName(kind, memberId) {
  const map = assignMap(kind);
  const aid = map[memberId];
  if (!aid) return '';
  const d = Store.get();
  if (String(aid).indexOf('user:') === 0) {
    const uid = aid.slice(5);
    const u = (d.users || []).find(x => x.id === uid);
    return u ? u.name : '';
  }
  const m = d.members.find(x => x.id === aid);
  return m ? m.name : '';
}
function periodLeadIds(kind) {
  const d = Store.get();
  const p = d.period || {};
  const configured = kind === 'fee' ? p.feeIds || [] : p.attendIds || [];
  const validIds = new Set(d.members.map(m => m.id));
  // Ignore deleted/stale IDs and duplicates so tasks are never assigned to a missing member.
  let leadIds = [...new Set(configured)].filter(id => validIds.has(id));
  if (!leadIds.length) {
    const role = kind === 'fee' ? 'fee' : 'attend';
    leadIds = [...new Set(d.members.filter(m => (m.roles || []).includes(role)).map(m => m.id))];
  }
  return leadIds;
}
async function autoSplitTasks(kind) {
  kind = kind || 'attend';
  const d = Store.get();
  const leadIds = periodLeadIds(kind);
  if (leadIds.length < 1) {
    toast('اول مسئولان این دوره را در کارت دوره مشخص کنید');
    return false;
  }
  const map = assignMap(kind);
  const previous = { ...map };
  Object.keys(map).forEach(k => delete map[k]);
  const members = d.members
    .slice()
    .sort((a, b) => String(a.name).localeCompare(String(b.name), 'fa'));
  members.forEach((m, i) => {
    map[m.id] = leadIds[i % leadIds.length];
  });
  if (!(await persistAppChange(() => {
    Object.keys(map).forEach(k => delete map[k]);
    Object.assign(map, previous);
  }))) {
    toast('⚠️ تقسیم وظایف ذخیره نشد؛ وضعیت قبلی حفظ شد');
    return false;
  }
  logActivity('تقسیم خودکار ' + (kind === 'fee' ? 'شهریه' : 'حضور'));
  toast('✅ تقسیم بین ' + Jalali.toFa(leadIds.length) + ' مسئول');
  render();
  return true;
}
async function clearSplit(kind) {
  kind = kind || 'attend';
  const d = Store.get();
  d.assignments = d.assignments || { attend: {}, fee: {} };
  const previous = { ...(d.assignments[kind] || {}) };
  d.assignments[kind] = {};
  if (!(await persistAppChange(() => { d.assignments[kind] = previous; }))) {
    toast('⚠️ پاک‌کردن تقسیم ذخیره نشد؛ وضعیت قبلی حفظ شد');
    return false;
  }
  toast('تقسیم پاک شد');
  render();
  return true;
}
function workloadHTML(kind) {
  const d = Store.get();
  const leadIds = periodLeadIds(kind);
  if (!leadIds.length)
    return '<p class="stat-line">مسئولی تعریف نشده — از کارت دوره اضافه کنید.</p>';
  const map = assignMap(kind);
  const key = sessionSel() || curKey();
  const bag = key ? (kind === 'fee' ? d.fees[key] || {} : d.sessions[key] || {}) : {};
  let h = '<div class="workload-card">';
  leadIds.forEach(lid => {
    const lead = d.members.find(m => m.id === lid);
    const name = lead ? lead.name : lid;
    const assigned = d.members.filter(m => map[m.id] === lid);
    let done = 0;
    assigned.forEach(m => {
      if (kind === 'fee') {
        if (bag[m.id] && bag[m.id].paid) done++;
      } else {
        // A member is complete only after both attendance rounds are recorded.
        const attendance = bag[m.id] || {};
        if (attendance.p1 && attendance.p2) done++;
      }
    });
    const pct = assigned.length ? Math.round((done / assigned.length) * 100) : 0;
    h +=
      '<div class="wl-row"><span><b>' +
      esc(name) +
      '</b> · ' +
      Jalali.toFa(assigned.length) +
      ' نفر</span><div class="progress-mini"><i style="width:' +
      pct +
      '%"></i></div><span>' +
      Jalali.toFa(done) +
      '/' +
      Jalali.toFa(assigned.length) +
      '</span></div>';
  });
  const un = d.members.filter(m => !map[m.id]);
  if (un.length) h += '<p class="stat-line">تقسیم‌نشده: ' + Jalali.toFa(un.length) + '</p>';
  h += '</div>';
  return h;
}
function onlyMineToggleHTML(kind) {
  const d = Store.get();
  const on = !!d.settings.onlyMine;
  return (
    '<div class="mine-toggle noprint"><label style="display:flex;align-items:center;gap:8px;margin:0"><input type="checkbox" id="onlyMineCb" ' +
    (on ? 'checked' : '') +
    ' style="width:auto;min-height:0"> فقط وظایف من</label>' +
    '<button class="btn sm ghost" type="button" id="btnAutoSplit">⚖ تقسیم</button>' +
    '<button class="btn sm ghost" type="button" id="btnShowWL">📊 بارکار</button></div>'
  );
}
function wireMineToggle(kind) {
  kind = kind || 'attend';
  const cb = document.getElementById('onlyMineCb');
  if (cb)
    cb.onchange = async () => {
      const d = Store.get();
      const previous = !!d.settings.onlyMine;
      d.settings.onlyMine = !!cb.checked;
      if (!(await persistAppChange(() => {
        d.settings.onlyMine = previous;
        cb.checked = previous;
      }))) {
        toast('⚠️ فیلتر ذخیره نشد؛ مقدار قبلی حفظ شد');
        return false;
      }
      render();
      return true;
    };
  const b = document.getElementById('btnAutoSplit');
  if (b) b.onclick = () => autoSplitTasks(kind);
  const w = document.getElementById('btnShowWL');
  if (w)
    w.onclick = () => {
      const o = modal(
        '<h3 style="font-weight:800">📊 بار کار ' +
          (kind === 'fee' ? 'شهریه' : 'حضور') +
          '</h3>' +
          workloadHTML(kind) +
          '<div class="row" style="margin-top:12px;gap:6px;flex-wrap:wrap"><button class="btn sm p" id="wlSplit">⚖ تقسیم مساوی</button><button class="btn sm ghost" id="wlClear">پاک کردن</button><button class="btn sm ghost" id="wlCl">بستن</button></div>'
      );
      const cl = $('#wlCl', o);
      if (cl) cl.onclick = () => o.remove();
      const sp = $('#wlSplit', o);
      if (sp)
        sp.onclick = () => {
          autoSplitTasks(kind);
          o.remove();
        };
      const cr = $('#wlClear', o);
      if (cr)
        cr.onclick = () => {
          clearSplit(kind);
          o.remove();
        };
    };
}
function filterMembersForMe(list, kind) {
  const d = Store.get();
  if (!d.settings.onlyMine) return list;
  return list.filter(m => isMine(kind, m.id));
}
function assigneeChip(kind, mid) {
  const n = assigneeName(kind, mid);
  if (!n) return '';
  return '<span class="assignee-chip">👤 ' + esc(n) + '</span> ';
}
function myPendingCount() {
  const d = Store.get();
  // Follow the explicitly selected session first; only fall back to the next scheduled class.
  const key = sessionSel() || curKey();
  const s = key ? d.sessions[key] || {} : {};
  const f = key ? d.fees[key] || {} : {};
  // Badge tracks the round the user is actually working in (door entry counts p2, everything else p1)
  const ph = route === 'entry' ? 'p2' : 'p1';
  let a = 0,
    fee = 0;
  d.members.forEach(m => {
    const attendance = s[m.id] || {};
    if (isMine('attend', m.id)) {
      if (ph === 'p2') {
        if (!attendance.p2) a++;
      } else if (!attendance.p1) a++;
    }
    if (isMine('fee', m.id) && !(f[m.id] && f[m.id].paid)) fee++;
  });
  return { attend: a, fee: fee };
}
function myTasksBannerHTML() {
  const d = Store.get();
  const hasSplit = Object.keys(assignMap('attend')).length + Object.keys(assignMap('fee')).length;
  if (!hasSplit && !d.settings.onlyMine) return '';
  const c = myPendingCount();
  let h = '<div class="card fade-up noprint"><h3>🧩 وظایف من در این دوره</h3>';
  h +=
    '<p class="stat-line">حضور باز: <b>' +
    Jalali.toFa(c.attend) +
    '</b> · شهریه باز: <b>' +
    Jalali.toFa(c.fee) +
    '</b></p>';
  h += '<div class="row" style="flex-wrap:wrap;gap:6px;margin-top:6px">';
  h += '<button class="btn sm p" onclick="go(\'attend\')">📞 حضور</button>';
  h += '<button class="btn sm ghost" onclick="go(\'fees\')">💰 شهریه</button>';
  h += '<button class="btn sm ghost" id="homeSplitBtn">⚖ تقسیم خودکار حضور</button>';
  h += '</div></div>';
  return h;
}
function wireHomeSplit() {
  const b = document.getElementById('homeSplitBtn');
  if (b) b.onclick = () => autoSplitTasks('attend');
}

/* ============ v15: پیشرفته ============ */
async function togglePin(id) {
  /* v129: یک مسیر واحد سنجاق — همان togglePinMember که هر دو آرایه را هم‌گام نگه می‌دارد */
  if (typeof togglePinMember === 'function') {
    return togglePinMember(id);
  }
  const d = Store.get(),
    hadPinned = Array.isArray(d.pinned),
    previous = hadPinned ? d.pinned.slice() : [];
  d.pinned = previous.slice();
  const i = d.pinned.indexOf(id);
  if (i >= 0) d.pinned.splice(i, 1);
  else d.pinned.push(id);
  let saved = false;
  try {
    saved = (await Store.save()) !== false;
  } catch (e) {
    saved = false;
  }
  if (!saved) {
    if (hadPinned) d.pinned = previous;
    else delete d.pinned;
    toast('⚠️ تغییر ترتیب ذخیره نشد؛ وضعیت قبلی حفظ شد');
    return;
  }
  render();
}

function smartSortMembers(list, kind) {
  const d = Store.get();
  // Explicit user-chosen sort wins over the smart ordering (shared across all lists).
  if (typeof memberSortMode !== 'undefined' && memberSortMode !== 'smart')
    return sortMemberList(list);
  if (!d.settings.smartSort) return list;
  const key = sessionSel() || curKey();
  const s = key ? (kind === 'fee' ? d.fees[key] || {} : d.sessions[key] || {}) : {};
  const pinned = d.pinned || [];
  return list.slice().sort((a, b) => {
    const pa = pinned.indexOf(a.id) >= 0 ? 0 : 1;
    const pb = pinned.indexOf(b.id) >= 0 ? 0 : 1;
    if (pa !== pb) return pa - pb;
    let da = 0,
      db = 0;
    if (kind === 'fee') {
      da = s[a.id] && s[a.id].paid ? 1 : 0;
      db = s[b.id] && s[b.id].paid ? 1 : 0;
    } else {
      da = (s[a.id] || {}).p1 || (s[a.id] || {}).p2 ? 1 : 0;
      db = (s[b.id] || {}).p1 || (s[b.id] || {}).p2 ? 1 : 0;
    }
    if (da !== db) return da - db; // pending first
    const ma = isMine(kind, a.id) ? 0 : 1;
    const mb = isMine(kind, b.id) ? 0 : 1;
    if (ma !== mb) return ma - mb;
    return String(a.name).localeCompare(String(b.name), 'fa');
  });
}
function copyPrevSession() {
  if (!requirePerm('attend') && !requirePerm('edit')) return;
  const d = Store.get();
  const keys = Object.keys(d.sessions || {}).sort();
  const cur = sessionSel() || curKey();
  if (!cur) {
    toast('جلسه جاری نیست');
    return;
  }
  const prev = keys.filter(k => k < cur).pop();
  if (!prev) {
    toast('جلسه قبلی برای کپی نیست');
    return;
  }
  confirm2('وضعیت حضور جلسه قبل روی این جلسه کپی شود؟ (فقط خانه‌های خالی پر می‌شوند)', async () => {
    const hadTarget = Object.prototype.hasOwnProperty.call(d.sessions, cur);
    const previousTarget = hadTarget ? JSON.parse(JSON.stringify(d.sessions[cur])) : null;
    d.sessions[cur] = d.sessions[cur] || {};
    let n = 0;
    d.members.forEach(m => {
      const src = d.sessions[prev][m.id];
      if (!src) return;
      const dst = (d.sessions[cur][m.id] = d.sessions[cur][m.id] || {});
      if (!dst.p1 && src.p1) {
        dst.p1 = src.p1;
        n++;
      }
    });
    let saved = false;
    try {
      saved = (await Store.save()) !== false;
    } catch (e) {
      saved = false;
    }
    if (!saved) {
      if (hadTarget) d.sessions[cur] = previousTarget;
      else delete d.sessions[cur];
      toast('⚠️ کپی حضور ذخیره نشد؛ اطلاعات جلسه حفظ شد');
      return;
    }
    logActivity('کپی از جلسه قبل: ' + n);
    toast('✅ ' + Jalali.toFa(n) + ' مورد از جلسه قبل');
    render();
  });
}
async function saveSessionNote() {
  const d = Store.get();
  const key = sessionSel() || curKey();
  if (!key) return;
  const el = document.getElementById('sessNote');
  if (!el) return;
  const hadNotes = Object.prototype.hasOwnProperty.call(d, 'sessionNotes'),
    hadNote = hadNotes && Object.prototype.hasOwnProperty.call(d.sessionNotes, key),
    previous = hadNote ? d.sessionNotes[key] : undefined;
  d.sessionNotes = d.sessionNotes || {};
  d.sessionNotes[key] = el.value.trim();
  let saved = false;
  try {
    saved = (await Store.save()) !== false;
  } catch (err) {
    saved = false;
  }
  if (!saved) {
    if (hadNote) d.sessionNotes[key] = previous;
    else delete d.sessionNotes[key];
    if (!hadNotes) delete d.sessionNotes;
    el.value = previous || '';
    toast('⚠️ یادداشت جلسه ذخیره نشد؛ متن قبلی حفظ شد');
    return;
  }
  toast('یادداشت جلسه ذخیره شد');
  logActivity('یادداشت جلسه');
}
function sessionNoteHTML() {
  const d = Store.get();
  const key = sessionSel() || curKey();
  if (!key) return '';
  const note = (d.sessionNotes || {})[key] || '';
  return (
    '<div class="card noprint"><h3>📝 یادداشت مشترک جلسه</h3><p class="stat-line">برای هماهنگی بین مسئولان — محرمانه پزشکی نیست</p>' +
    '<textarea class="session-note" id="sessNote" placeholder="مثلاً: امروز باران است؛ تأخیر محتمل">' +
    esc(note) +
    '</textarea>' +
    '<button class="btn sm p" style="margin-top:6px" type="button" id="btnSaveNote">💾 ذخیره یادداشت</button></div>'
  );
}
function wireSessionNote() {
  const b = document.getElementById('btnSaveNote');
  if (b) b.onclick = () => saveSessionNote();
}
function transferMyTasks(kind) {
  kind = kind || 'attend';
  const d = Store.get();
  const leads = periodLeadIds(kind).filter(id => id !== myAssigneeId());
  if (!leads.length) {
    toast('مسئول دیگری برای انتقال نیست');
    return;
  }
  const map = assignMap(kind);
  let opts = leads
    .map(id => {
      const m = d.members.find(x => x.id === id);
      return '<option value="' + id + '">' + (m ? m.name : id) + '</option>';
    })
    .join('');
  const o = modal(
    '<h3 style="font-weight:800">🔄 انتقال وظایف من</h3><p class="role-hint">اعضای سهم من به مسئول دیگر منتقل می‌شوند.</p>' +
      '<label>انتقال به</label><select id="trTo">' +
      opts +
      '</select>' +
      '<div class="row" style="margin-top:12px"><button class="btn p" style="flex:1" id="trGo">انتقال</button><button class="btn ghost" id="trCl">انصراف</button></div>'
  );
  $('#trCl', o).onclick = () => o.remove();
  $('#trGo', o).onclick = async () => {
    const to = $('#trTo', o).value;
    const me = myAssigneeId();
    let n = 0;
    const previousMap = Object.assign({}, map);
    d.members.forEach(m => {
      if (map[m.id] === me) {
        map[m.id] = to;
        n++;
      }
    });
    let saved = false;
    try {
      saved = (await Store.save()) !== false;
    } catch (e) {
      saved = false;
    }
    if (!saved) {
      Object.keys(map).forEach(k => delete map[k]);
      Object.assign(map, previousMap);
      toast('⚠️ انتقال وظایف ذخیره نشد؛ تقسیم قبلی حفظ شد');
      return;
    }
    o.remove();
    toast('✅ ' + Jalali.toFa(n) + ' وظیفه منتقل شد');
    logActivity('انتقال وظایف');
    render();
  };
}
function weeklyDigest() {
  const d = Store.get();
  const keys = Object.keys(d.sessions || {})
    .sort()
    .reverse()
    .slice(0, 4);
  let lines = [
    '📊 خلاصه هفتگی — ' + (d.settings.className || 'کلاس'),
    'تاریخ تهیه: ' + Jalali.fmt(Jalali.today()),
    '',
  ];
  keys.forEach(k => {
    const s = d.sessions[k] || {};
    let p = 0,
      t = d.members.length || 1;
    d.members.forEach(m => {
      const st = (s[m.id] || {}).p2 || (s[m.id] || {}).p1;
      if (st === 'present' || st === 'delay' || st === 'online') p++;
    });
    lines.push(
      Jalali.fmt(Jalali.fromKey(k)) +
        ' — حضور تقریبی ' +
        Jalali.toFa(Math.round((p / t) * 100)) +
        '٪ (' +
        Jalali.toFa(p) +
        '/' +
        Jalali.toFa(t) +
        ')'
    );
  });
  const note = (d.period && d.period.note) || '';
  if (note) lines.push('', 'یادداشت دوره: ' + note);
  lines.push('', '— مناسب ارسال به حامی‌ها —');
  const text = lines.join('\n');
  const o = modal(
    '<h3 style="font-weight:800">📊 خلاصه هفتگی</h3><textarea rows="12" readonly id="wdTx">' +
      esc(text) +
      '</textarea>' +
      '<div class="share-grid" style="margin-top:10px"><button class="btn p" id="wdC">📋 کپی</button><button class="btn g" id="wdW">واتساپ</button><button class="btn ghost" id="wdT">تلگرام</button></div>'
  );
  $('#wdC', o).onclick = () => copyTxt(text);
  $('#wdW', o).onclick = () =>
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
  $('#wdT', o).onclick = () => tgShare(text);
  logActivity('خلاصه هفتگی');
}
function openCommandPalette() {
  if (route === 'login') return;
  const existing = document.querySelector('.cmd-overlay');
  if (existing) {
    existing.remove();
    return;
  }
  const memActs = (Store.get().members || [])
    .slice(0, 40)
    .map(m => ({ k: 'روند: ' + m.name, fn: () => showMemberTimeline(m.id) }));
  const actions = memActs.concat([
    { k: 'خانه', fn: () => go('home') },
    { k: 'حضور / نوبت ۱', fn: () => go('attend') },
    { k: 'نوبت ۲ پشت در', fn: () => openEntry() },
    { k: 'شهریه', fn: () => go('fees') },
    { k: 'اعضا', fn: () => go('members') },
    { k: 'تکالیف', fn: () => go('homework') },
    { k: 'وظایف جلسه', fn: () => go('tasks') },
    { k: 'تنظیمات', fn: () => go('settings') },
    { k: 'راهنما', fn: () => go('help') },
    { k: 'عضو جدید', fn: () => memberForm() },
    { k: 'تغییر تم روشن/تیره', fn: () => toggleTheme() },
    { k: 'حالت حریم خصوصی', fn: () => togglePrivacyMode() },
    { k: 'چک‌لیست پشت در', fn: () => showDoorChecklist() },
    { k: 'انتخاب چندنفره', fn: () => openBatchPicker() },
    { k: 'خروجی اکسل حضور', fn: () => exportCSV('attend', sessionSel() || curKey() || '') },
    { k: 'چاپ گزارش حضور', fn: () => printAttendReport() },
    { k: 'تقسیم وظایف حضور', fn: () => autoSplitTasks('attend') },
    { k: 'تقسیم وظایف شهریه', fn: () => autoSplitTasks('fee') },
    { k: 'گزارش نوبت ۱ به حامی', fn: () => reportRoundToHami(1) },
    { k: 'گزارش نوبت ۲ به حامی', fn: () => reportRoundToHami(2) },
    { k: 'خلاصه انسانی حامی', fn: () => humanHamiSummary() },
    { k: 'خلاصه هفتگی', fn: () => weeklyDigest() },
    { k: 'کارت استوری', fn: () => shareStoryCard() },
    { k: 'کپی از جلسه قبل', fn: () => copyPrevSession() },
    { k: 'پشتیبان', fn: () => backup() },
    { k: 'انتقال وظایف من', fn: () => transferMyTasks('attend') },
    { k: 'بسته تحویل شیفت', fn: () => handoffPackage('attend') },
    { k: 'همگام‌سازی فشرده', fn: () => compactSyncExport() },
    { k: 'مرکز ارتباطات', fn: () => communicationHub() },
    { k: 'ثبت دسته‌ای حاضر', fn: () => batchSetAtt('present') },
    { k: 'بازگشت آخرین عمل', fn: () => performUndo() },
  ]);
  const ov = document.createElement('div');
  ov.className = 'cmd-overlay';
  ov.innerHTML =
    '<div class="cmd-box"><input id="cmdIn" placeholder="جستجوی دستور… (Ctrl+K)" autocomplete="off"><div id="cmdList"></div><div class="cmd-foot" aria-hidden="true">↑↓ حرکت · Enter اجرا · Esc بستن</div></div>';
  document.body.appendChild(ov);
  const input = $('#cmdIn', ov),
    list = $('#cmdList', ov);
  let sel = 0,
    filtered = actions;
  const draw = () => {
    list.innerHTML =
      filtered
        .slice(0, 10)
        .map(
          (a, i) =>
            '<div class="cmd-item' +
            (i === sel ? ' on' : '') +
            '" data-i="' +
            i +
            '"><span>' +
            esc(a.k) +
            '</span></div>'
        )
        .join('') || '<div class="cmd-item">موردی نیست</div>';
    list.querySelectorAll('.cmd-item[data-i]').forEach(el => {
      el.onclick = () => {
        filtered[Number(el.getAttribute('data-i'))].fn();
        ov.remove();
      };
    });
  };
  const filter = () => {
    const q = input.value.trim();
    filtered = actions.filter(a => !q || a.k.indexOf(q) >= 0);
    sel = 0;
    draw();
  };
  input.oninput = filter;
  input.onkeydown = e => {
    if (e.key === 'Escape') {
      ov.remove();
      return;
    }
    if (e.key === 'ArrowDown') {
      sel = Math.min(sel + 1, filtered.length - 1);
      draw();
      e.preventDefault();
    }
    if (e.key === 'ArrowUp') {
      sel = Math.max(sel - 1, 0);
      draw();
      e.preventDefault();
    }
    if (e.key === 'Enter' && filtered[sel]) {
      filtered[sel].fn();
      ov.remove();
    }
  };
  ov.onclick = e => {
    if (e.target === ov) ov.remove();
  };
  filter();
  setTimeout(() => input.focus(), 50);
}
async function toggleOled() {
  const d = Store.get();
  const previous = { oled: !!d.settings.oled, theme: d.settings.theme };
  d.settings.oled = !previous.oled;
  if (d.settings.oled) d.settings.theme = 'dark';
  if (!(await persistAppChange(() => {
    d.settings.oled = previous.oled;
    d.settings.theme = previous.theme;
  }))) {
    applyOled();
    applyTheme();
    toast('⚠️ تنظیم OLED ذخیره نشد؛ مقدار قبلی حفظ شد');
    return false;
  }
  document.body.classList.toggle('oled', !!d.settings.oled);
  toast(d.settings.oled ? 'OLED تیره فعال' : 'OLED خاموش');
  render();
  return true;
}
function applyOled() {
  const d = Store.get();
  document.body.classList.toggle('oled', !!(d.settings && d.settings.oled));
}
function reassignMember(kind, mid) {
  const d = Store.get();
  const leads = periodLeadIds(kind);
  if (!leads.length) {
    toast('مسئولی در دوره نیست');
    return;
  }
  const map = assignMap(kind);
  const o = modal(
    '<h3 style="font-weight:800">👤 تعیین مسئول</h3><select id="raSel"><option value="">— بدون تقسیم —</option>' +
      leads
        .map(id => {
          const m = d.members.find(x => x.id === id);
          return (
            '<option value="' +
            id +
            '" ' +
            (map[mid] === id ? 'selected' : '') +
            '>' +
            (m ? esc(m.name) : id) +
            '</option>'
          );
        })
        .join('') +
      '</select>' +
      '<div class="row" style="margin-top:12px"><button class="btn p" style="flex:1" id="raOk">تأیید</button><button class="btn ghost" id="raCl">انصراف</button></div>'
  );
  $('#raCl', o).onclick = () => o.remove();
  $('#raOk', o).onclick = async () => {
    const v = $('#raSel', o).value;
    const had = Object.prototype.hasOwnProperty.call(map, mid),
      previous = map[mid];
    if (!v) delete map[mid];
    else map[mid] = v;
    let saved = false;
    try {
      saved = (await Store.save()) !== false;
    } catch (e) {
      saved = false;
    }
    if (!saved) {
      if (had) map[mid] = previous;
      else delete map[mid];
      toast('⚠️ تعیین مسئول ذخیره نشد؛ تقسیم قبلی حفظ شد');
      return;
    }
    o.remove();
    render();
  };
}

/* ============ v16: عملیات پیشرفته ============ */
const _undoUI = { timer: null };
/* افزودن یک یا چند رکورد بازگشت بدون ذخیره‌سازی — سقف ۳۰ رکورد در یک جا نگهداری می‌شود */
function addUndoEntries(entries) {
  const d = Store.get();
  d.undoStack = (d.undoStack || []).concat(entries.map(e => Object.assign({ t: Date.now() }, e)));
  if (d.undoStack.length > 30) d.undoStack = d.undoStack.slice(-30);
}
async function pushUndo(entry, opts) {
  const d = Store.get();
  const previous = (d.undoStack || []).slice();
  addUndoEntries([entry]);
  if (!(await persistAppChange(() => { d.undoStack = previous; }))) {
    toast('⚠️ سابقهٔ بازگشت ذخیره نشد');
    return false;
  }
  /* ارگونومی: وقتی پیام اختصاصی‌تر toastUndo نمایش داده می‌شود، نوار عمومی بازگشت بی‌صدا می‌ماند تا دو ویجت روی هم نیفتند */
  if (!(opts && opts.silent)) showUndoBar(entry.label || 'عملیات');
  return true;
}
function showUndoBar(label) {
  let bar = document.getElementById('undoBar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'undoBar';
    bar.className = 'undo-bar';
    bar.innerHTML =
      '<span id="undoLbl"></span><button type="button" id="undoBtn">↩ بازگشت</button>';
    document.body.appendChild(bar);
    document.getElementById('undoBtn').onclick = () => performUndo();
  }
  document.getElementById('undoLbl').textContent = label + ' — ۸ ثانیه برای بازگشت';
  bar.classList.add('show');
  clearTimeout(_undoUI.timer);
  _undoUI.timer = setTimeout(() => bar.classList.remove('show'), 8000);
}
async function performUndo() {
  const d = Store.get();
  const previousStack = (d.undoStack || []).slice();
  const u = (d.undoStack || []).pop();
  if (!u) {
    toast('چیزی برای بازگشت نیست');
    return false;
  }
  const bucketName = u.type === 'att' ? 'sessions' : 'fees';
  const hadBucket = Object.prototype.hasOwnProperty.call(d, bucketName);
  const bucket = d[bucketName] || (d[bucketName] = {});
  const hadGroup = Object.prototype.hasOwnProperty.call(bucket, u.key);
  const previousGroup = hadGroup ? { ...bucket[u.key] } : null;
  if (u.type === 'att' || u.type === 'fee') {
    bucket[u.key] = bucket[u.key] || {};
    if (u.prev == null) delete bucket[u.key][u.mid];
    else bucket[u.key][u.mid] = u.prev;
  }
  if (!(await persistAppChange(() => {
    d.undoStack = previousStack;
    if (hadGroup) bucket[u.key] = previousGroup;
    else delete bucket[u.key];
    if (!hadBucket && Object.keys(bucket).length === 0) delete d[bucketName];
  }))) {
    toast('⚠️ بازگشت ذخیره نشد؛ اطلاعات قبلی حفظ شد');
    return false;
  }
  document.getElementById('undoBar') && document.getElementById('undoBar').classList.remove('show');
  toast('↩ بازگردانده شد');
  render();
  return true;
}
function absenceRisk(id) {
  const d = Store.get();
  const keys = Object.keys(d.sessions || {})
    .sort()
    .reverse()
    .slice(0, 8);
  if (keys.length < 3) return 0;
  let abs = 0,
    total = 0;
  keys.forEach(k => {
    const st = (d.sessions[k][id] || {}).p2 || (d.sessions[k][id] || {}).p1;
    if (!st) return;
    total++;
    if (st === 'absent' || st === 'problem') abs++;
  });
  if (total < 3) return 0;
  return abs / total;
}
function riskChip(id) {
  const r = absenceRisk(id);
  if (r >= 0.5) return '<span class="assignee-chip risk-hi">ریسک بالا</span> ';
  if (r >= 0.3) return '<span class="assignee-chip risk-mid">نیاز توجه</span> ';
  return '';
}
function teamBoardHTML(kind) {
  kind = kind || 'attend';
  const d = Store.get();
  const leads = periodLeadIds(kind);
  if (!leads.length) return '';
  const map = assignMap(kind);
  const key = sessionSel() || curKey();
  const bag = key ? (kind === 'fee' ? d.fees[key] || {} : d.sessions[key] || {}) : {};
  let h =
    '<div class="card noprint"><h3>👥 تابلوی تیم ' +
    (kind === 'fee' ? 'شهریه' : 'حضور') +
    '</h3><div class="team-board">';
  leads.forEach(lid => {
    const lead = d.members.find(x => x.id === lid);
    const name = lead ? lead.name : lid;
    const assigned = d.members.filter(m => map[m.id] === lid);
    let done = 0;
    assigned.forEach(m => {
      if (kind === 'fee') {
        if (bag[m.id] && bag[m.id].paid) done++;
      } else if ((bag[m.id] || {}).p1 || (bag[m.id] || {}).p2) done++;
    });
    const pct = assigned.length ? Math.round((done / assigned.length) * 100) : 0;
    const me = lid === myAssigneeId() ? ' <span class="badge b-p">شما</span>' : '';
    h +=
      '<div class="tb"><div class="row" style="justify-content:space-between"><b>' +
      esc(name) +
      '</b>' +
      me +
      '<span>' +
      Jalali.toFa(pct) +
      '٪</span></div>' +
      '<div class="progress-mini" style="margin-top:6px"><i style="width:' +
      pct +
      '%"></i></div>' +
      '<div class="stat-line" style="margin-top:4px">' +
      Jalali.toFa(done) +
      ' از ' +
      Jalali.toFa(assigned.length) +
      ' انجام شده</div></div>';
  });
  h += '</div></div>';
  return h;
}
function handoffPackage(kind) {
  kind = kind || 'attend';
  const d = Store.get();
  const me = myAssigneeId();
  const map = assignMap(kind);
  const key = sessionSel() || curKey();
  // Pending list limited to the items the current user is responsible for.
  const minePending = d.members.filter(m => {
    if (!isMine(kind, m.id)) return false;
    if (kind === 'fee') {
      const f = key ? d.fees[key] || {} : {};
      return !(f[m.id] && f[m.id].paid);
    }
    const s = key ? d.sessions[key] || {} : {};
    return !(s[m.id] || {}).p1;
  });
  let lines = [
    '📦 بسته تحویل شیفت — ' + (kind === 'fee' ? 'شهریه' : 'حضور'),
    d.settings.className || 'کلاس',
    key ? 'جلسه: ' + Jalali.fmt(Jalali.fromKey(key)) : '',
    'از طرف: ' + ((currentUser() || {}).name || ''),
    '',
    'باقی‌مانده‌ها:',
  ];
  minePending.forEach(m =>
    lines.push('• ' + m.name + ((m.phones || [])[0] ? ' — ' + m.phones[0] : ''))
  );
  if (!minePending.length) lines.push('• مورد بازی نیست');
  lines.push('', 'لطفاً ادامه دهید. — ارسال از MCT');
  const text = lines.join('\n');
  const o = modal(
    '<h3 style="font-weight:800">📦 تحویل شیفت</h3><textarea rows="12" readonly>' +
      esc(text) +
      '</textarea>' +
      '<div class="share-grid" style="margin-top:10px"><button class="btn p" id="hoC">📋 کپی</button><button class="btn g" id="hoW">واتساپ</button><button class="btn ghost" id="hoTr">🔄 انتقال رسمی</button></div>'
  );
  $('#hoC', o).onclick = () => copyTxt(text);
  $('#hoW', o).onclick = () =>
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
  $('#hoTr', o).onclick = () => {
    o.remove();
    transferMyTasks(kind);
  };
  logActivity('بسته تحویل شیفت');
}
function showMemberTimeline(id) {
  const d = Store.get();
  const m = d.members.find(x => x.id === id);
  if (!m) return;
  const keys = Object.keys(d.sessions || {})
    .sort()
    .reverse()
    .slice(0, 12);
  const lbl = {
    present: '✅ حاضر',
    delay: '⏰ تأخیر',
    absent: '📭 بدون حضور',
    problem: '💬 مشکل',
    online: '💻 آنلاین',
  };
  let h = '<div class="timeline">';
  if (!keys.length) h += '<div class="tl-item">هنوز جلسه‌ای نیست</div>';
  keys.forEach(k => {
    const st = (d.sessions[k][id] || {}).p2 || (d.sessions[k][id] || {}).p1;
    h +=
      '<div class="tl-item"><b>' +
      Jalali.fmt(Jalali.fromKey(k)) +
      '</b> — ' +
      (st ? lbl[st] || st : '—') +
      '</div>';
  });
  h += '</div>';
  const r = absenceRisk(id);
  const o = modal(
    '<h3 style="font-weight:800">📅 ' +
      esc(m.name) +
      '</h3>' +
      (r >= 0.3
        ? '<p class="assignee-chip risk-mid">الگوی نیاز به توجه: ' +
          Jalali.toFa(Math.round(r * 100)) +
          '٪</p>'
        : '') +
      h +
      '<button class="btn ghost" style="width:100%;margin-top:8px" id="tlCl">بستن</button>'
  );
  $('#tlCl', o).onclick = () => o.remove();
}

/* ============ v17: فیلتر، دسته، نقشه حرارت، مربی تماس ============ */
window._batchSel = window._batchSel || new Set();
window._listFilter = window._listFilter || 'all';
function setListFilter(f) {
  window._listFilter = f;
  render();
}
/* v129: نوار انتخاب چندنفره فقط وقتی انتخابی وجود دارد ساخته می‌شود */
function ensureBatchBar() {
  if (!window._batchSel.size) return;
  const app = document.getElementById('app');
  if (!app || document.getElementById('batchBar')) return;
  app.insertAdjacentHTML('afterbegin', batchBarHTML());
}
function toggleBatchPick(id) {
  if (window._batchSel.has(id)) window._batchSel.delete(id);
  else window._batchSel.add(id);
  ensureBatchBar();
  // update UI without full render if possible
  document
    .querySelectorAll('.mem[data-mid="' + id + '"]')
    .forEach(el => el.classList.toggle('pick', window._batchSel.has(id)));
  const bar = document.getElementById('batchBar');
  if (bar) {
    bar.classList.toggle('on', window._batchSel.size > 0);
    const c = document.getElementById('batchCount');
    if (c) c.textContent = Jalali.toFa(window._batchSel.size);
  }
}
function clearBatch() {
  window._batchSel = new Set();
  render();
}
async function batchSetAtt(st) {
  if (!window._batchSel.size) {
    toast('کسی انتخاب نشده');
    return;
  }
  if (!requirePerm('attend', 'اجازه ثبت حضور ندارید')) return;
  if (STK.indexOf(st) < 0) {
    toast('⚠️ وضعیت نامعتبر است');
    return;
  }
  const key = sessionSel() || curKey();
  if (!key) {
    toast('جلسه مشخص نیست');
    return;
  }
  const d = Store.get(),
    ids = [...window._batchSel];
  const hadBucket = Object.prototype.hasOwnProperty.call(d.sessions, key);
  const beforeBucket = hadBucket ? JSON.parse(JSON.stringify(d.sessions[key])) : null;
  const beforeUndo = JSON.parse(JSON.stringify(d.undoStack || []));
  const previousLast = d._lastSession;
  d._lastSession = key;
  d.sessions[key] = d.sessions[key] || {};
  const entries = [];
  ids.forEach(mid => {
    const prev = d.sessions[key][mid] ? JSON.parse(JSON.stringify(d.sessions[key][mid])) : null;
    entries.push({ t: Date.now(), type: 'att', key, mid, prev, label: 'دسته‌ای' });
    const cur = (d.sessions[key][mid] = d.sessions[key][mid] || {});
    cur.p1 = st;
    cur.time = nowHHMM();
    cur.by = (currentUser() || {}).name || '';
  });
  /* یک نوشتن واحد به‌جای یک ذخیره‌سازی برای هر عضو — خطا هم به‌صورت اتمی برگشت می‌خورد */
  addUndoEntries(entries);
  let saved = false;
  try {
    saved = (await Store.save()) !== false;
  } catch (e) {
    saved = false;
  }
  if (!saved) {
    if (hadBucket) d.sessions[key] = beforeBucket;
    else delete d.sessions[key];
    d.undoStack = beforeUndo;
    if (previousLast === undefined) delete d._lastSession;
    else d._lastSession = previousLast;
    toast('⚠️ ثبت گروهی ذخیره نشد؛ وضعیت قبلی حضور حفظ شد');
    return;
  }
  window._batchSel = new Set();
  toast('✅ ' + Jalali.toFa(ids.length) + ' نفر: ' + (ST.lbl[st] || st));
  logActivity('ثبت دسته‌ای ' + st);
  render();
}
function filterChipsHTML() {
  const f = window._listFilter || 'all';
  const items = [
    ['all', 'همه'],
    ['mine', 'وظایف من'],
    ['risk', 'نیاز توجه'],
    ['pin', 'پین'],
    ['open', 'باز'],
  ];
  return (
    '<div class="filter-chips noprint">' +
    items
      .map(
        ([k, l]) =>
          '<button type="button" class="' +
          (f === k ? 'on' : '') +
          '" onclick="setListFilter(\'' +
          k +
          '\')">' +
          l +
          '</button>'
      )
      .join('') +
    '</div>'
  );
}
function applyListFilter(list, kind) {
  const f = window._listFilter || 'all';
  const d = Store.get();
  const key = sessionSel() || curKey();
  const s = key ? d.sessions[key] || {} : {};
  if (f === 'all') return list;
  if (f === 'mine') return list.filter(m => isMine(kind, m.id));
  if (f === 'risk') return list.filter(m => absenceRisk(m.id) >= 0.3);
  if (f === 'pin') return list.filter(m => isPinned(m.id));
  if (f === 'open') {
    if (kind === 'fee') {
      const fees = key ? d.fees[key] || {} : {};
      return list.filter(m => !(fees[m.id] && fees[m.id].paid));
    }
    return list.filter(m => !((s[m.id] || {}).p1 || (s[m.id] || {}).p2));
  }
  return list;
}
function openBatchPicker() {
  const d = Store.get();
  let list = applyListFilter(filterMembersForMe(d.members.slice(), 'attend'), 'attend');
  list = smartSortMembers(list, 'attend');
  const o = modal(
    '<h3 style="font-weight:800">☑ انتخاب چندنفره</h3><div style="max-height:50vh;overflow:auto" id="bpList">' +
      list
        .map(
          m =>
            '<label class="mem" style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-id="' +
            m.id +
            '" ' +
            (window._batchSel.has(m.id) ? 'checked' : '') +
            ' style="width:auto;min-height:0"> ' +
            esc(m.name) +
            '</label>'
        )
        .join('') +
      '</div><div class="row" style="margin-top:10px;gap:6px;flex-wrap:wrap">' +
      '<button class="btn sm p" id="bpP">حاضر</button><button class="btn sm ghost" id="bpD">تأخیر</button><button class="btn sm ghost" id="bpA">غایب</button><button class="btn sm ghost" id="bpX">بستن</button></div>'
  );
  const collect = () => {
    window._batchSel = new Set();
    o.querySelectorAll('input[data-id]:checked').forEach(c =>
      window._batchSel.add(c.getAttribute('data-id'))
    );
  };
  $('#bpP', o).onclick = () => {
    collect();
    o.remove();
    batchSetAtt('present');
  };
  $('#bpD', o).onclick = () => {
    collect();
    o.remove();
    batchSetAtt('delay');
  };
  $('#bpA', o).onclick = () => {
    collect();
    o.remove();
    batchSetAtt('absent');
  };
  $('#bpX', o).onclick = () => o.remove();
}
function batchBarHTML() {
  return (
    '<div class="batch-bar noprint on" id="batchBar"><span>انتخاب: <b id="batchCount">۰</b></span>' +
    '<button class="btn sm p" type="button" onclick="batchSetAtt(\'present\')">حاضر</button>' +
    '<button class="btn sm ghost" type="button" onclick="batchSetAtt(\'delay\')">تأخیر</button>' +
    '<button class="btn sm ghost" type="button" onclick="batchSetAtt(\'absent\')">غایب</button>' +
    '<button class="btn sm ghost" type="button" onclick="batchSetAtt(\'online\')">آنلاین</button>' +
    '<button class="btn sm ghost" type="button" onclick="openBatchPicker()">☑ انتخاب</button> <button class="btn sm ghost" type="button" onclick="clearBatch()">لغو</button></div>'
  );
}
function heatmapHTML() {
  const d = Store.get();
  const keys = Object.keys(d.sessions || {})
    .sort()
    .reverse()
    .slice(0, 8)
    .reverse();
  if (keys.length < 2) return '';
  let cells = '';
  keys.forEach(k => {
    const s = d.sessions[k] || {};
    let p = 0,
      t = d.members.length || 1;
    d.members.forEach(m => {
      const st = (s[m.id] || {}).p2 || (s[m.id] || {}).p1;
      if (st === 'present' || st === 'delay' || st === 'online') p++;
    });
    const pct = p / t;
    let cls = 'h0';
    if (pct >= 0.9) cls = 'h3';
    else if (pct >= 0.75) cls = 'h2';
    else if (pct >= 0.5) cls = 'h1';
    else if (pct >= 0.3) cls = 'h4';
    else cls = 'h5';
    cells +=
      '<i class="' +
      cls +
      '" title="' +
      Jalali.fmt(Jalali.fromKey(k)) +
      ' — ' +
      Math.round(pct * 100) +
      '%"></i>';
  });
  return (
    '<div class="card noprint"><h3>🌡️ نقشه ۸ جلسه اخیر</h3><div class="heat">' +
    cells +
    '</div><p class="stat-line">سبز = حضور خوب · زرد/قرمز = نیاز توجه</p></div>'
  );
}
function kpiRowHTML() {
  const d = Store.get();
  const key = sessionSel() || curKey();
  const s = key ? d.sessions[key] || {} : {};
  const f = key ? d.fees[key] || {} : {};
  let openA = 0,
    openF = 0,
    done = 0;
  d.members.forEach(m => {
    if (!((s[m.id] || {}).p1 || (s[m.id] || {}).p2)) openA++;
    else done++;
    if (!(f[m.id] && f[m.id].paid)) openF++;
  });
  return (
    '<div class="kpi-row noprint"><div class="kpi"><div class="n">' +
    Jalali.toFa(openA) +
    '</div><div class="l">حضور باز</div></div>' +
    '<div class="kpi"><div class="n">' +
    Jalali.toFa(openF) +
    '</div><div class="l">شهریه باز</div></div>' +
    '<div class="kpi"><div class="n">' +
    Jalali.toFa(done) +
    '</div><div class="l">ثبت‌شده</div></div></div>'
  );
}
function callCoach(m) {
  const r = absenceRisk(m.id);
  if (r >= 0.5)
    return '<div class="coach">💡 با لحن حمایتگر تماس بگیرید؛ سابقه عدم حضور اخیر دارد.</div>';
  if (r >= 0.3) return '<div class="coach">💡 یادآوری ملایم کافی است؛ الگوی نامنظم داشته.</div>';
  if (isPinned(m.id)) return '<div class="coach">📌 عضو پین‌شده — اولویت هماهنگی.</div>';
  return '';
}
function stampAtt(cur) {
  cur.time = nowHHMM();
  cur.by = (currentUser() || {}).name || '';
  return cur;
}
function compactSyncExport() {
  const d = Store.get();
  const key = sessionSel() || curKey();
  const payload = {
    v: 25,
    key,
    className: d.settings.className,
    sessions: key ? d.sessions[key] : null,
    fees: key ? d.fees[key] : null,
    assignments: d.assignments,
    period: d.period,
    at: Date.now(),
  };
  const text = utf8B64(JSON.stringify(payload));
  const o = modal(
    '<h3 style="font-weight:800">🔗 همگام‌سازی فشرده</h3><p class="role-hint">این کد را برای همکار بفرستید تا وضعیت جلسه و تقسیم کار را وارد کند.</p>' +
      '<textarea rows="6" id="syncOut" readonly>' +
      text +
      '</textarea>' +
      '<div class="row" style="margin-top:8px;gap:6px"><button class="btn p" style="flex:1" id="syC">📋 کپی</button><button class="btn ghost" id="syI">وارد کردن کد</button></div>'
  );
  $('#syC', o).onclick = () => copyTxt(text);
  $('#syI', o).onclick = () => {
    o.remove();
    const o2 = modal(
      '<h3 style="font-weight:800">وارد کردن همگام</h3><textarea rows="6" id="syncIn" placeholder="کد را بچسبانید"></textarea>' +
        '<button class="btn p" style="width:100%;margin-top:8px" id="syGo">ادغام</button>'
    );
    $('#syGo', o2).onclick = async () => {
      let d = null,
        snapshot = null,
        committed = false;
      try {
        const raw = b64Utf8($('#syncIn', o2).value.trim());
        const p = JSON.parse(raw);
        if (!p || typeof p !== 'object' || Array.isArray(p)) throw new Error('invalid payload');
        if ((p.sessions || p.fees) && !validSessionKey(p.key))
          throw new Error('invalid session key');
        if (
          p.sessions &&
          (!p.sessions || typeof p.sessions !== 'object' || Array.isArray(p.sessions))
        )
          throw new Error('invalid sessions');
        if (p.fees && (!p.fees || typeof p.fees !== 'object' || Array.isArray(p.fees)))
          throw new Error('invalid fees');
        if (p.assignments && (typeof p.assignments !== 'object' || Array.isArray(p.assignments)))
          throw new Error('invalid assignments');
        if (
          p.assignments &&
          p.assignments.attend &&
          (typeof p.assignments.attend !== 'object' || Array.isArray(p.assignments.attend))
        )
          throw new Error('invalid attendance assignments');
        if (
          p.assignments &&
          p.assignments.fee &&
          (typeof p.assignments.fee !== 'object' || Array.isArray(p.assignments.fee))
        )
          throw new Error('invalid fee assignments');
        if (p.period && (typeof p.period !== 'object' || Array.isArray(p.period)))
          throw new Error('invalid period');
        d = Store.get();
        snapshot = {
          sessions: JSON.parse(JSON.stringify(d.sessions || {})),
          fees: JSON.parse(JSON.stringify(d.fees || {})),
          assignments: JSON.parse(JSON.stringify(d.assignments || { attend: {}, fee: {} })),
          hadPeriod: Object.prototype.hasOwnProperty.call(d, 'period'),
          period: d.period ? JSON.parse(JSON.stringify(d.period)) : null,
        };
        if (p.sessions && p.key) {
          d.sessions = d.sessions || {};
          d.sessions[p.key] = Object.assign({}, d.sessions[p.key] || {}, p.sessions);
        }
        if (p.fees && p.key) {
          d.fees = d.fees || {};
          d.fees[p.key] = Object.assign({}, d.fees[p.key] || {}, p.fees);
        }
        if (p.assignments) {
          d.assignments = d.assignments || { attend: {}, fee: {} };
          d.assignments.attend = Object.assign(
            {},
            d.assignments.attend || {},
            p.assignments.attend || {}
          );
          d.assignments.fee = Object.assign({}, d.assignments.fee || {}, p.assignments.fee || {});
        }
        if (p.period) d.period = Object.assign({}, d.period || {}, p.period);
        let saved = false;
        try {
          saved = (await Store.save()) !== false;
        } catch (e) {
          saved = false;
        }
        if (!saved) {
          d.sessions = snapshot.sessions;
          d.fees = snapshot.fees;
          d.assignments = snapshot.assignments;
          if (snapshot.hadPeriod) d.period = snapshot.period;
          else delete d.period;
          toast('⚠️ همگام‌سازی ذخیره نشد؛ اطلاعات قبلی حفظ شد');
          return;
        }
        committed = true;
        o2.remove();
        try {
          logActivity('وارد کردن همگام فشرده');
        } catch (e) {}
        try {
          render();
        } catch (e) {
          toast('همگام‌سازی ذخیره شد؛ برای نمایش تازه صفحه را باز کنید');
          return;
        }
        toast('✅ همگام‌سازی انجام شد');
      } catch (e) {
        if (!committed && d && snapshot) {
          d.sessions = snapshot.sessions;
          d.fees = snapshot.fees;
          d.assignments = snapshot.assignments;
          if (snapshot.hadPeriod) d.period = snapshot.period;
          else delete d.period;
        }
        toast(
          committed
            ? 'همگام‌سازی ذخیره شد، اما نمایش صفحه نیاز به تازه‌سازی دارد'
            : 'کد نامعتبر است یا ساختار آن پشتیبانی نمی‌شود'
        );
      }
    };
  };
}

/* ============ v18: مرکز ارتباطات + سلامت داده ============ */
function communicationHub() {
  const o = modal(
    '<h3 style="font-weight:800">📡 مرکز ارتباطات</h3><p class="role-hint">گزارش‌ها و پیام‌ها با حفظ حریم خصوصی (بدون یادداشت محرمانه).</p>' +
      '<div class="share-grid">' +
      '<button class="btn p" id="c1">📤 نوبت ۱ → حامی</button>' +
      '<button class="btn p" id="c2">📤 نوبت ۲ → حامی</button>' +
      '<button class="btn g" id="c3">💰 شهریه → حامی</button>' +
      '<button class="btn ghost" id="c4">🤝 خلاصه انسانی</button>' +
      '<button class="btn ghost" id="c5">📊 هفتگی</button>' +
      '<button class="btn ghost" id="c6">📦 تحویل شیفت</button>' +
      '<button class="btn ghost" id="c7">📸 استوری</button>' +
      '<button class="btn ghost" id="c8">🔗 همگام فشرده</button>' +
      '<button class="btn ghost" id="c9">💬 یادآوری حضور</button>' +
      '<button class="btn ghost" id="c10">💚 یادآوری شهریه</button>' +
      '</div><button class="btn ghost" style="width:100%;margin-top:10px" id="cCl">بستن</button>'
  );
  const map = {
    c1: () => reportRoundToHami(1),
    c2: () => reportRoundToHami(2),
    c3: () => reportFeesToHami(),
    c4: () => humanHamiSummary(),
    c5: () => weeklyDigest(),
    c6: () => handoffPackage('attend'),
    c7: () => shareStoryCard(),
    c8: () => compactSyncExport(),
    c9: () => attendRemindWA(),
    c10: () => remindUnpaidWA(),
  };
  Object.keys(map).forEach(id => {
    const b = $('#' + id, o);
    if (b)
      b.onclick = () => {
        o.remove();
        map[id]();
      };
  });
  $('#cCl', o).onclick = () => o.remove();
}
function dataHealthHTML() {
  const d = Store.get();
  const issues = [];
  if (!d.members.length) issues.push('هنوز عضوی ثبت نشده');
  if (!(d.classes && d.classes.length)) issues.push('ساعت کلاس در تنظیمات خالی است');
  const noPhone = d.members.filter(m => !(m.phones || []).filter(Boolean).length).length;
  if (noPhone) issues.push(Jalali.toFa(noPhone) + ' نفر بدون شماره');
  const leadsA = periodLeadIds('attend');
  if (!leadsA.length) issues.push('مسئول حضور دوره مشخص نشده');
  const last = d.settings.lastBackupAt;
  if (!last || Date.now() - last > 7 * 864e5) issues.push('پشتیبان بیش از ۷ روز پیش (یا هرگز)');
  if (!issues.length)
    return '<div class="card noprint"><h3>✅ سلامت داده</h3><p class="stat-line">آماده کار — مورد بحرانی نیست.</p></div>';
  return (
    '<div class="card noprint"><h3>🩺 سلامت داده</h3><ul style="margin:0;padding-right:18px;font-size:.88em;color:var(--tx2)">' +
    issues.map(x => '<li>' + esc(x) + '</li>').join('') +
    '</ul>' +
    '<div class="row" style="margin-top:8px;gap:6px;flex-wrap:wrap"><button class="btn sm p" onclick="go(\'settings\')">تنظیمات</button><button class="btn sm ghost" onclick="backup()">پشتیبان</button><button class="btn sm ghost" onclick="communicationHub()">ارتباطات</button></div></div>'
  );
}
function workflowStripHTML() {
  return (
    '<div class="card noprint"><h3>🧭 گردش کار جلسه</h3><p class="stat-line" style="line-height:1.7">① نوبت ۱ تماس قبلی → ② پیگیری شهریه تا یک روز قبل → ③ نوبت ۲ پشت در → ④ یادآور ۱۵/۸/۵/۳ به درمانگر → ⑤ گزارش به حامی‌ها</p>' +
    '<div class="row" style="flex-wrap:wrap;gap:6px">' +
    '<button class="btn sm p" onclick="go(\'attend\')">① حضور</button>' +
    '<button class="btn sm ghost" onclick="go(\'fees\')">② شهریه</button>' +
    '<button class="btn sm ghost" onclick="openEntry()">③ نوبت ۲</button>' +
    '<button class="btn sm ghost" onclick="communicationHub()">⑤ گزارش</button></div></div>'
  );
}

function currentUser() {
  const d = Store.get();
  const users = Array.isArray(d.users) ? d.users : [];
  if (!users.length) return { id: 'u-admin', name: 'مدیر', role: 'admin', status: 'active' };
  const activeUsers = users.filter(user => user && user.status !== 'inactive');
  if (d.currentUserId) {
    const user = activeUsers.find(item => item.id === d.currentUserId);
    if (user) return user;
  }
  if (!d.settings.requireLogin)
    return activeUsers.find(user => user.role === 'admin') || activeUsers[0] || null;
  return null;
}
function getEffectivePermissions(user) {
  const role = user && user.role;
  const rolePermissions =
    role && Object.prototype.hasOwnProperty.call(ROLE_PERMS, role) ? ROLE_PERMS[role] : null;
  const effective = Object.fromEntries(
    Object.keys(ROLE_PERMS.admin).map(permission => [
      permission,
      !!(rolePermissions && rolePermissions[permission]),
    ])
  );
  (Array.isArray(user && user.permissionGrants) ? user.permissionGrants : []).forEach(permission => {
    if (Object.prototype.hasOwnProperty.call(effective, permission)) effective[permission] = true;
  });
  return effective;
}
function canUser(user, perm) {
  if (
    !user ||
    user.status === 'inactive' ||
    typeof perm !== 'string' ||
    !Object.prototype.hasOwnProperty.call(ROLE_PERMS.admin, perm)
  )
    return false;
  const permissions = getEffectivePermissions(user);
  if (perm === 'more' || perm === 'reports')
    return !!(permissions.more || permissions.reports || permissions.home || permissions.help);
  return permissions[perm] === true;
}
function can(perm) {
  return canUser(currentUser(), perm);
}
function requirePerm(perm, msg) {
  if (can(perm)) return true;
  toast('⛔ ' + (msg || 'دسترسی ندارید'));
  return false;
}
function isActiveAdministrator(user) {
  return !!user && user.role === 'admin' && user.status !== 'inactive';
}
function sanitizeAdminAuditState(state) {
  if (!state || typeof state !== 'object') return null;
  const grants = Array.isArray(state.permissionGrants)
    ? [...new Set(state.permissionGrants.filter(permission =>
        typeof permission === 'string' &&
        Object.prototype.hasOwnProperty.call(ROLE_PERMS.admin, permission)
      ))]
    : [];
  return {
    status: state.status === 'inactive' ? 'inactive' : 'active',
    role: typeof state.role === 'string' ? state.role.slice(0, 40) : '',
    permissionGrants: grants,
  };
}
function appendAdminAuditEvent(input) {
  if (!input || input.outcome !== 'success') return null;
  const data = Store.get();
  const actor = (data.users || []).find(user => user && user.id === input.actorId);
  const allowedActions = ['user.deactivate', 'user.restore', 'permission.grant', 'permission.revoke'];
  if (!actor || !canUser(actor, 'settings') || !allowedActions.includes(input.action)) return null;
  const targetIds = [...new Set(
    (Array.isArray(input.targetIds) ? input.targetIds : [])
      .filter(id => typeof id === 'string' && id.length > 0 && id.length <= 128)
  )].slice(0, 50);
  if (!targetIds.length) return null;
  const parsedDate = input.occurredAt ? new Date(input.occurredAt) : new Date();
  const event = {
    id: Store.uid(),
    actorId: actor.id,
    action: input.action,
    targetIds,
    before: sanitizeAdminAuditState(input.before),
    after: sanitizeAdminAuditState(input.after),
    occurredAt: Number.isNaN(parsedDate.getTime()) ? new Date().toISOString() : parsedDate.toISOString(),
    outcome: 'success',
  };
  data.adminAuditLog = Array.isArray(data.adminAuditLog) ? data.adminAuditLog : [];
  data.adminAuditLog.unshift(event);
  if (data.adminAuditLog.length > 200) data.adminAuditLog = data.adminAuditLog.slice(0, 200);
  return event;
}
function countActiveAdministrators(data = Store.get()) {
  const users = data && Array.isArray(data.users) ? data.users : [];
  return users.filter(user => user && user.role === 'admin' && user.status !== 'inactive').length;
}
async function deactivateUser(userId, actor = currentUser()) {
  const data = Store.get();
  const persistedActor = getPersistedAdministrator(actor, data);
  if (!persistedActor) {
    toast('⛔ فقط مدیر فعال ثبت‌شده می‌تواند کاربر را غیرفعال کند');
    return false;
  }
  const target = (data.users || []).find(user => user.id === userId);
  if (!target || target.status === 'inactive') return false;
  if (target.id === actor.id) {
    toast('برای جلوگیری از قفل‌شدن حساب، امکان غیرفعال‌کردن کاربر فعلی وجود ندارد');
    return false;
  }
  if (target.role === 'admin' && target.status !== 'inactive' && countActiveAdministrators(data) <= 1) {
    toast('⛔ آخرین مدیر فعال قابل غیرفعال‌سازی نیست');
    return false;
  }
  const previous = { ...target };
  const previousAudit = Array.isArray(data.adminAuditLog) ? data.adminAuditLog.slice() : [];
  let saved = false;
  target.status = 'inactive';
  target.deactivatedAt = new Date().toISOString();
  target.deactivatedBy = persistedActor.id;
  const auditEvent = appendAdminAuditEvent({
    actorId: persistedActor.id,
    action: 'user.deactivate',
    targetIds: [target.id],
    before: previous,
    after: target,
    occurredAt: target.deactivatedAt,
    outcome: 'success',
  });
  if (!auditEvent) {
    Object.keys(target).forEach(key => delete target[key]);
    Object.assign(target, previous);
    data.adminAuditLog = previousAudit;
    return false;
  }
  try {
    saved = (await Store.save()) !== false;
  } catch (error) {
    saved = false;
  }
  if (!saved) {
    Object.keys(target).forEach(key => delete target[key]);
    Object.assign(target, previous);
    data.adminAuditLog = previousAudit;
    toast('⚠️ غیرفعال‌سازی ذخیره نشد؛ اطلاعات قبلی حفظ شد');
    return false;
  }
  render();
  toast('کاربر غیرفعال شد؛ سوابق او حفظ شده است');
  return true;
}
async function restoreUser(userId, actor = currentUser()) {
  const data = Store.get();
  const persistedActor = getPersistedAdministrator(actor, data);
  if (!persistedActor) {
    toast('⛔ فقط مدیر فعال ثبت‌شده می‌تواند کاربر را بازیابی کند');
    return false;
  }
  const target = (data.users || []).find(user => user.id === userId);
  if (!target || target.status !== 'inactive') return false;
  const previous = { ...target };
  const previousAudit = Array.isArray(data.adminAuditLog) ? data.adminAuditLog.slice() : [];
  target.status = 'active';
  delete target.deactivatedAt;
  delete target.deactivatedBy;
  const auditEvent = appendAdminAuditEvent({
    actorId: persistedActor.id,
    action: 'user.restore',
    targetIds: [target.id],
    before: previous,
    after: target,
    outcome: 'success',
  });
  if (!auditEvent) {
    Object.keys(target).forEach(key => delete target[key]);
    Object.assign(target, previous);
    data.adminAuditLog = previousAudit;
    return false;
  }
  let saved = false;
  try {
    saved = (await Store.save()) !== false;
  } catch (error) {
    saved = false;
  }
  if (!saved) {
    Object.keys(target).forEach(key => delete target[key]);
    Object.assign(target, previous);
    data.adminAuditLog = previousAudit;
    toast('⚠️ بازیابی ذخیره نشد؛ اطلاعات قبلی حفظ شد');
    return false;
  }
  render();
  toast('کاربر با موفقیت بازیابی شد');
  return true;
}

let userBatchInProgress = false;
function getPersistedAdministrator(actor, data = Store.get()) {
  const signedIn = currentUser();
  if (!actor || !signedIn || actor.id !== signedIn.id) return null;
  const persisted = (data.users || []).find(user => user && user.id === signedIn.id);
  return persisted && persisted.status !== 'inactive' && canUser(persisted, 'settings')
    ? persisted
    : null;
}
function previewUserBatchAction(userIds, action, payload = {}, actor = currentUser()) {
  const data = Store.get();
  const persistedActor = getPersistedAdministrator(actor, data);
  const ids = [...new Set((Array.isArray(userIds) ? userIds : []).filter(id => typeof id === 'string'))];
  const targets = ids.map(userId => {
    const user = (data.users || []).find(item => item.id === userId);
    let reason = '';
    if (!persistedActor) reason = 'فقط مدیر فعال ثبت‌شده مجاز است';
    else if (!user) reason = 'کاربر پیدا نشد';
    else if (action === 'deactivate') {
      if (user.status === 'inactive') reason = 'کاربر از قبل غیرفعال است';
      else if (user.id === persistedActor.id) reason = 'غیرفعال‌سازی حساب مدیرِ واردشده مجاز نیست';
      else if (user.role === 'admin' && user.status !== 'inactive' && countActiveAdministrators(data) <= 1)
        reason = 'آخرین مدیر فعال قابل غیرفعال‌سازی نیست';
    } else if (action === 'restore') {
      if (user.status !== 'inactive') reason = 'کاربر از قبل فعال است';
    } else if (action === 'grantCapability' || action === 'revokeCapability') {
      if (user.status === 'inactive') reason = 'برای کاربر غیرفعال مجوز تغییر نمی‌کند';
      const capability = payload && payload.capability;
      if (
        typeof capability !== 'string' ||
        !Object.prototype.hasOwnProperty.call(ROLE_PERMS.admin, capability)
      ) reason = 'قابلیت انتخاب‌شده معتبر نیست';
      else {
        const grants = Array.isArray(user.permissionGrants) ? user.permissionGrants : [];
        const basePermissions = getEffectivePermissions({ ...user, permissionGrants: [] });
        if (action === 'grantCapability') {
          if (canUser(user, capability)) reason = 'این قابلیت از قبل فعال است';
        } else if (!grants.includes(capability)) {
          reason = basePermissions[capability]
            ? 'مجوز پایهٔ نقش قابل لغو نیست'
            : 'این قابلیت به‌صورت افزوده اعطا نشده است';
        }
      }
    } else reason = 'نوع عملیات پشتیبانی نمی‌شود';
    return {
      userId,
      name: user ? user.name : '',
      eligible: !reason,
      reason,
      before: user
        ? {
            status: user.status || 'active',
            role: user.role,
            permissionGrants: Array.isArray(user.permissionGrants) ? [...user.permissionGrants] : [],
          }
        : null,
    };
  });
  return {
    action,
    total: targets.length,
    eligible: targets.filter(target => target.eligible),
    blocked: targets.filter(target => !target.eligible),
    targets,
  };
}
async function applyUserBatchAction(userIds, action, payload = {}, actor = currentUser()) {
  const ids = [...new Set((Array.isArray(userIds) ? userIds : []).filter(id => typeof id === 'string'))];
  if (userBatchInProgress)
    return {
      success: 0,
      failed: 0,
      busy: true,
      results: [],
    };
  userBatchInProgress = true;
  const results = [];
  try {
    for (const userId of ids) {
      const data = Store.get();
      const persistedActor = getPersistedAdministrator(actor, data);
      const preview = previewUserBatchAction([userId], action, payload, persistedActor);
      const target = preview.targets[0];
      if (!target || !target.eligible) {
        results.push({ userId, success: false, reason: target ? target.reason : 'کاربر پیدا نشد' });
        continue;
      }
      let ok = false;
      if (action === 'deactivate') ok = await deactivateUser(userId, persistedActor);
      else if (action === 'restore') ok = await restoreUser(userId, persistedActor);
      else {
        const user = (Store.get().users || []).find(item => item.id === userId);
        if (!user || !getPersistedAdministrator(persistedActor)) {
          results.push({ userId, success: false, reason: 'مجوز مدیر معتبر نیست' });
          continue;
        }
        const previous = { ...user };
        const previousAudit = Array.isArray(Store.get().adminAuditLog)
          ? Store.get().adminAuditLog.slice()
          : [];
        const grants = Array.isArray(user.permissionGrants) ? [...user.permissionGrants] : [];
        if (action === 'grantCapability') grants.push(payload.capability);
        else grants.splice(grants.indexOf(payload.capability), 1);
        user.permissionGrants = [...new Set(grants)];
        const auditEvent = appendAdminAuditEvent({
          actorId: persistedActor.id,
          action: action === 'grantCapability' ? 'permission.grant' : 'permission.revoke',
          targetIds: [userId],
          before: previous,
          after: user,
          outcome: 'success',
        });
        if (!auditEvent) {
          Object.keys(user).forEach(key => delete user[key]);
          Object.assign(user, previous);
          Store.get().adminAuditLog = previousAudit;
          results.push({ userId, success: false, reason: 'ثبت سابقهٔ مدیریتی ممکن نشد' });
          continue;
        }
        try {
          ok = (await Store.save()) !== false;
        } catch (error) {
          ok = false;
        }
        if (!ok) {
          Object.keys(user).forEach(key => delete user[key]);
          Object.assign(user, previous);
          Store.get().adminAuditLog = previousAudit;
        } else render();
      }
      results.push({
        userId,
        success: ok,
        reason: ok ? '' : 'ذخیره‌سازی ناموفق بود؛ تغییر بازگردانده شد',
      });
    }
  } finally {
    userBatchInProgress = false;
  }
  const success = results.filter(result => result.success).length;
  return { success, failed: results.length - success, busy: false, results };
}
function showUserBatchPreview(action, payload = {}, userIds = [...(window._mctSelectedUserIds || [])]) {
  if (!requirePerm('settings')) return false;
  const preview = previewUserBatchAction(userIds, action, payload, currentUser());
  const actionLabels = {
    deactivate: 'غیرفعال‌سازی کاربران',
    restore: 'بازیابی کاربران',
    grantCapability: 'اعطای مجوز افزوده',
    revokeCapability: 'لغو مجوز افزوده',
  };
  const rows = preview.targets.map(target =>
    '<div class="user-batch-preview-row"><b>' +
    esc(target.name || target.userId) +
    '</b><span class="' +
    (target.eligible ? 'text-ok' : 'text-warn') +
    '">' +
    (target.eligible ? 'قابل اجرا' : esc(target.reason)) +
    '</span></div>'
  ).join('');
  const previewDialog = modal(
    '<h3 style="font-weight:800">' + esc(actionLabels[action] || 'بازبینی عملیات') + '</h3>' +
    '<p class="role-hint">پیش از تأیید، همهٔ کاربران و موارد مسدودشده را بررسی کنید. هنوز هیچ تغییری اعمال نشده است.</p>' +
    '<div class="user-batch-preview-list">' + (rows || '<p>کاربری انتخاب نشده است.</p>') + '</div>' +
    '<p class="stat-line">قابل اجرا: ' + Jalali.toFa(preview.eligible.length) +
    ' · مسدود: ' + Jalali.toFa(preview.blocked.length) + '</p>' +
    '<div class="row user-batch-preview-actions"><button type="button" class="btn p" id="userBatchConfirm" ' +
    (preview.eligible.length ? '' : 'disabled') +
    '>تأیید و اجرا</button><button type="button" class="btn ghost" id="userBatchCancel">انصراف</button></div>'
  );
  const previewPanel = previewDialog.panel || previewDialog;
  const previewOverlay = previewDialog.overlay || previewPanel;
  const cancel = previewPanel.querySelector('#userBatchCancel');
  if (cancel) cancel.onclick = () => previewOverlay.remove();
  const confirm = previewPanel.querySelector('#userBatchConfirm');
  if (confirm) confirm.onclick = async () => {
    confirm.disabled = true;
    const eligibleIds = preview.eligible.map(target => target.userId);
    const result = await applyUserBatchAction(eligibleIds, action, payload, currentUser());
    const failedIds = [
      ...preview.blocked.map(target => target.userId),
      ...result.results.filter(item => !item.success).map(item => item.userId),
    ];
    window._mctSelectedUserIds = new Set(failedIds);
    previewOverlay.remove();
    render();
    const resultRows = [
      ...preview.blocked.map(target =>
        '<div class="user-batch-preview-row"><b>' + esc(target.name || target.userId) +
        '</b><span class="text-warn">انجام نشد: ' + esc(target.reason) + '</span></div>'
      ),
      ...result.results.map(item => {
        const target = preview.targets.find(entry => entry.userId === item.userId);
        return '<div class="user-batch-preview-row"><b>' +
          esc(target ? target.name : item.userId) +
          '</b><span class="' + (item.success ? 'text-ok' : 'text-warn') + '">' +
          (item.success ? 'موفق' : 'ناموفق: ' + esc(item.reason)) +
          '</span></div>';
      }),
    ].join('');
    const resultDialog = modal(
      '<h3 style="font-weight:800">نتیجهٔ عملیات گروهی</h3>' +
      '<p class="role-hint">موفق: ' + Jalali.toFa(result.success) +
      ' · ناموفق یا مسدود: ' + Jalali.toFa(preview.blocked.length + result.failed) + '</p>' +
      '<div class="user-batch-preview-list">' + resultRows + '</div>' +
      '<button type="button" class="btn p" id="userBatchResultClose" style="width:100%;margin-top:10px">بستن</button>'
    );
    const resultPanel = resultDialog.panel || resultDialog;
    const resultOverlay = resultDialog.overlay || resultPanel;
    const close = resultPanel.querySelector('#userBatchResultClose');
    if (close) close.onclick = () => resultOverlay.remove();
  };
  return true;
}
window.showUserBatchPreview = showUserBatchPreview;
async function logoutUser() {
  const d = Store.get(),
    previous = d.currentUserId;
  d.currentUserId = null;
  let saved = false;
  try {
    saved = (await Store.save()) !== false;
  } catch (e) {
    saved = false;
  }
  if (!saved) {
    d.currentUserId = previous;
    toast('⚠️ خروج ذخیره نشد؛ وضعیت حساب تغییر نکرد');
    return;
  }
  if (d.settings.requireLogin) {
    route = 'login';
    render();
  } else toast('از حساب خارج شدید');
}
/* محدودسازی تلاش ورود — رمز ۴ رقمی ذاتاً قابل حدس است؛ پس از ۵ تلاش ناموفق،
   ورود با تأخیر فزاینده قفل می‌شود (در همین نشست؛ با بازکردن دوباره اپ بازنشانی می‌شود). */
/* PIN security: PBKDF2-HMAC-SHA-256 with a per-user 128-bit random salt. */
const PIN_ITER = 600000;
const LEGACY_PIN_ITER = 60000;
function randSalt() {
  const bytes = new Uint8Array(16);
  if (!globalThis.crypto || !globalThis.crypto.getRandomValues) throw new Error('Secure randomness is unavailable');
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}
async function hashPin(pin, salt, iterations = PIN_ITER) {
  try {
    const rounds = Number(iterations);
    if (!/^\d{4}$/.test(String(pin)) || !/^[0-9a-f]{32}$/i.test(String(salt))) return null;
    if (!Number.isSafeInteger(rounds) || rounds < 1000 || rounds > PIN_ITER) return null;
    if (!globalThis.crypto || !globalThis.crypto.subtle || typeof TextEncoder !== 'function') return null;
    const key = await globalThis.crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(String(pin)),
      { name: 'PBKDF2' },
      false,
      ['deriveBits']
    );
    const bits = await globalThis.crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: new Uint8Array(String(salt).match(/../g).map(byte => parseInt(byte, 16))),
        iterations: rounds,
        hash: 'SHA-256',
      },
      key,
      256
    );
    return Array.from(new Uint8Array(bits), byte => byte.toString(16).padStart(2, '0')).join('');
  } catch (error) {
    return null;
  }
}
const PIN_MAX_FAILS = 5;
const _pinFails = Object.create(null);
function pinLockSeconds(userId) {
  const rec = _pinFails[userId];
  if (!rec || !rec.until) return 0;
  return Math.max(0, Math.ceil((rec.until - Date.now()) / 1000));
}
function recordPinFail(userId) {
  const rec = _pinFails[userId] || (_pinFails[userId] = { fails: 0, until: 0 });
  rec.fails++;
  if (rec.fails >= PIN_MAX_FAILS)
    rec.until = Date.now() + Math.min(3e5, 15e3 * Math.pow(2, rec.fails - PIN_MAX_FAILS));
}
async function loginUser(userId, pin) {
  const d = Store.get();
  const u = d.users.find(x => x.id === userId);
  if (!u) {
    toast('کاربر یافت نشد');
    return false;
  }
  if (u.status === 'inactive') {
    toast('این کاربر غیرفعال است و امکان ورود ندارد');
    return false;
  }
  const wait = pinLockSeconds(userId);
  if (wait > 0) {
    toast('⏳ تلاش بیش از حد؛ ' + Jalali.toFa(wait) + ' ثانیه دیگر دوباره امتحان کنید');
    return false;
  }
  /* ارقام فارسی/عربی هم پذیرفته می‌شوند — کاربر موبایل فارسی اغلب با کیبورد فارسی رمز می‌زند */
  pin = toLatinDigits(pin);
  const originalUser = Object.assign({}, u);
  let ok = false;
  if (u.pinHash && u.pinHash.h && u.pinHash.s) {
    const rounds = Number(u.pinHash.i) || LEGACY_PIN_ITER;
    const h = await hashPin(pin, u.pinHash.s, rounds);
    ok = !!h && h === u.pinHash.h;
    if (ok && rounds < PIN_ITER) {
      const salt = randSalt(),
        upgraded = await hashPin(pin, salt, PIN_ITER);
      if (upgraded) u.pinHash = { h: upgraded, s: salt, i: PIN_ITER };
    }
  } else {
    ok = toLatinDigits(u.pin) === pin;
    if (ok) {
      const salt = randSalt(),
        upgraded = await hashPin(pin, salt, PIN_ITER);
      if (!upgraded) {
        toast('⚠️ مرورگر امکان ارتقای امن رمز را ندارد؛ از مرورگر به‌روز و امن استفاده کنید');
        return false;
      }
      delete u.pin;
      u.pinHash = { h: upgraded, s: salt, i: PIN_ITER };
    }
  }
  if (!ok) {
    recordPinFail(u.id);
    const left = pinLockSeconds(u.id);
    toast(
      left > 0
        ? '⏳ رمز نادرست — ورود برای ' + Jalali.toFa(left) + ' ثانیه قفل شد'
        : '⚠️ رمز نادرست'
    );
    return false;
  }
  delete _pinFails[u.id];
  const previous = d.currentUserId;
  d.currentUserId = u.id;
  let saved = false;
  try {
    saved = (await Store.save()) !== false;
  } catch (e) {
    saved = false;
  }
  if (!saved) {
    Object.keys(u).forEach(k => delete u[k]);
    Object.assign(u, originalUser);
    d.currentUserId = previous;
    toast('⚠️ ورود ذخیره نشد؛ اطلاعات قبلی حفظ شد');
    return false;
  }
  route = 'home';
  resetUI();
  render();
  toast('سلام ' + u.name + ' 👋');
  return true;
}

/* ============ v10: راهنما ============ */
function Pages_help(el) {
  el.innerHTML =
    '<div class="page">' +
    '<div class="card"><h3>📖 راهنمای استفاده</h3>' +
    '<p class="role-hint">این اپ برای گروه درمانی است: پیگیری حضور (دو نوبت)، شهریه، تکالیف، و گزارش به حامی‌ها.</p></div>' +
    '<div class="card help-sec"><h4>۱) شروع سریع</h4>' +
    '<div class="help-step"><b>گام ۱:</b> از تنظیمات، نام کلاس و برنامه هفتگی (مثلاً سه‌شنبه ۱۹–۲۱) را ثبت کنید.</div>' +
    '<div class="help-step"><b>گام ۲:</b> در تب اعضا، همه افراد را با شماره تماس اضافه کنید. برای اعضای قدیمی نقش «حامی» را بزنید.</div>' +
    '<div class="help-step"><b>گام ۳:</b> در کارت «دوره» مسئولان حضور، شهریه و تکالیف این دوره را مشخص کنید.</div>' +
    '<div class="help-step"><b>گام ۴:</b> اگر چند نفر با یک دستگاه کار می‌کنند، در تنظیمات کاربر بسازید و «ورود با رمز» را روشن کنید.</div></div>' +
    '<div class="card help-sec"><h4>۲) نوبت ۱ — تماس قبلی</h4>' +
    '<p>چند ساعت یا یک روز قبل از کلاس:</p>' +
    '<ol><li>تب <b>حضور</b> را باز کنید.</li>' +
    '<li>برای هر نفر وضعیت را ثبت کنید: <b>حاضر / تأخیر / غایب / مشکل / آنلاین</b> — عضوی که نمی‌تواند حاضر شود را «آنلاین» بزنید تا در همه گزارش‌ها حضور حساب شود.</li>' +
    '<li>با فهرست «مرتب‌سازی» بالای لیست، اعضا را بر اساس نام، نام خانوادگی، سال یا ماه تولد و شماره تماس بچینید.</li>' +
    '<li>برای ثبت گروهی، دکمه <b>☑</b> (یا نگه‌داشتن انگشت روی ردیف) را استفاده کنید.</li>' +
    '<li>دکمه <b>گزارش به حامی</b> را بزنید و برای حامی‌ها بفرستید.</li></ol></div>' +
    '<div class="card help-sec"><h4>۳) نوبت ۲ — پشت در کلاس</h4>' +
    '<ol><li>حدود ۳۰ دقیقه قبل، از خانه یا حضور وارد <b>نوبت ۲ پشت در</b> شوید.</li>' +
    '<li>تک‌به‌تک تماس بگیرید و وضعیت را ثبت کنید.</li>' +
    '<li>چک‌لیست ۱۵ / ۸ / ۵ / ۳ دقیقه را برای اعلام به درمانگر تیک بزنید؛ در ۳ دقیقه در را باز کنید.</li>' +
    '<li>دوباره <b>گزارش این نوبت به حامی‌ها</b> را ارسال کنید.</li></ol></div>' +
    '<div class="card help-sec"><h4>۴) وظایف و شهریه</h4>' +
    '<p>در تب <b>وظایف</b> کارهای جلسه را بین اعضا تقسیم کنید؛ وظایف هر نفر با نام و عکس او دسته‌بندی می‌شود و «تقسیم خودکار» کارهای باز را بین همه پخش می‌کند.</p>' +
    '<p>مهلت پیش‌فرض شهریه: <b>یک روز قبل از کلاس</b>. اعضا فیش را در واتساپ می‌فرستند؛ شما وضعیت را در اپ ثبت می‌کنید.</p>' +
    '<ol><li>تب شهریه → پرداخت‌شده را تیک بزنید.</li>' +
    '<li>خروجی اکسل بگیرید.</li>' +
    '<li>گزارش شهریه را برای حامی‌ها بفرستید.</li></ol></div>' +
    '<div class="card help-sec"><h4>۵) حامی کیست؟</h4>' +
    '<p>حامی = عضو قدیمی که قبلاً مسئول بوده و الان پشتیبان مسئولان جدید و رابط با درمانگر است. گزارش‌ها برای اوست؛ لازم نیست همیشه وارد اپ شود.</p></div>' +
    '<div class="card help-sec"><h4>۶) نقش‌های ورود به اپ</h4>' +
    '<ul><li><b>مدیر:</b> همه تنظیمات و دوره</li>' +
    '<li><b>پیگیر:</b> حضور و شهریه</li>' +
    '<li><b>حامی (کاربر):</b> مشاهده و گزارش بدون شهریه حساس</li>' +
    '<li><b>مشاهده‌گر:</b> فقط خواندن</li></ul></div>' +
    '<div class="card help-sec"><h4>۷) موبایل و کامپیوتر</h4>' +
    '<p><b>موبایل:</b> منوی پایین؛ دکمه‌های بزرگ؛ مناسب تماس سریع پشت در.</p>' +
    '<p><b>تبلت/کامپیوتر:</b> منوی کناری؛ صفحه عریض‌تر؛ مناسب ساخت گزارش و اکسل.</p>' +
    '<p>روی گوشی می‌توانید اپ را «Add to Home Screen» کنید تا مثل برنامه نصب شود.</p></div>' +
    '<div class="card help-sec"><h4>۸) میان‌برهای سرعت (کامپیوتر)</h4>' +
    '<p>برای کار سریع‌تر با صفحه‌کلید — بدون لمس موس:</p>' +
    '<ul><li><span class="kbd">Ctrl</span>+<span class="kbd">K</span> — پالت دستورات (جستجوی هر عملیات)</li>' +
    '<li><span class="kbd">H</span> خانه · <span class="kbd">A</span> حضور · <span class="kbd">F</span> شهریه · <span class="kbd">M</span> اعضا</li>' +
    '<li><span class="kbd">W</span> تکالیف · <span class="kbd">T</span> وظایف · <span class="kbd">S</span> تنظیمات · <span class="kbd">O</span> بخش‌ها · <span class="kbd">R</span> گزارش‌ها</li>' +
    '<li><span class="kbd">E</span> شروع نوبت ۲ پشت در · <span class="kbd">N</span> عضو جدید · <span class="kbd">?</span> راهنما</li></ul>' +
    '<p class="stat-line">روی موبایل: نگه‌داشتن انگشت روی ردیف هر عضو، آن را برای ثبت گروهی انتخاب می‌کند.</p></div>' +
    '<div class="card help-sec"><h4>۹) نکات ایمنی داده</h4>' +
    '<ul><li>داده روی همین مرورگر/دستگاه است — مرتب <b>پشتیبان</b> بگیرید.</li>' +
    '<li>یادداشت محرمانه در گزارش حامی نمی‌آید.</li>' +
    '<li>حالت حریم خصوصی عکس و شماره را محو می‌کند.</li></ul></div>' +
    '<div class="card"><button class="btn p" style="width:100%;display:block;text-align:center" onclick="openCommandPalette()">⌘ جستجوی سریع دستورات</button><a class="btn ghost" style="width:100%;display:block;text-align:center;text-decoration:none;margin-top:8px" href="docs/GUIDE.md" target="_blank">📖 راهنمای کامل</a><button class="btn ghost" style="width:100%;margin-top:8px" onclick="go(\'home\')">🏠 بازگشت به خانه</button></div>' +
    '</div>';
}
Pages.help = Pages_help;

function Pages_login(el) {
  const d = Store.get();
  const users = (d.users || []).filter(user => user && user.status !== 'inactive');
  let sel = users[0] ? users[0].id : '';
  let pin = '';
  const draw = () => {
    el.innerHTML =
      '<div class="login-wrap"><div class="login-card fade-up">' +
      '<div class="logo" style="margin:0 auto 12px;width:48px;height:48px;font-size:1.2em">M</div>' +
      '<h2 style="text-align:center">ورود به ' +
      esc(d.settings.className || 'کلاس') +
      '</h2>' +
      '<p class="stat-line" style="text-align:center">سطح دسترسی جدا برای مدیر، حامی، پیگیر و مشاهده‌گر</p>' +
      '<label>کاربر</label><select id="loginUser">' +
      users
        .map(
          u =>
            '<option value="' +
            u.id +
            '" ' +
            (u.id === sel ? 'selected' : '') +
            '>' +
            esc(u.name) +
            ' — ' +
            (ROLE_LABEL[u.role] || u.role) +
            '</option>'
        )
        .join('') +
      '</select>' +
      '<div class="pin-dots" id="pinDots">' +
      [0, 1, 2, 3].map(i => '<i class="' + (i < pin.length ? 'on' : '') + '"></i>').join('') +
      '</div>' +
      '<div class="pin-pad" id="pinPad">' +
      [1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫']
        .map(x => {
          if (x === '') return '<span></span>';
          return '<button type="button" data-k="' + x + '">' + x + '</button>';
        })
        .join('') +
      '</div>' +
      '<p class="safe-tip">رمز پیش‌فرض مدیر: ۰۰۰۰ — از تنظیمات عوض کنید. داده روی همین دستگاه می‌ماند.</p></div></div>';
    $('#loginUser', el).onchange = e => {
      sel = e.target.value;
      pin = '';
      draw();
    };
    el.querySelectorAll('#pinPad button').forEach(b => {
      b.onclick = () => {
        const k = b.getAttribute('data-k');
        if (k === '⌫') {
          pin = pin.slice(0, -1);
          draw();
          return;
        }
        if (pin.length >= 4) return;
        pin += k;
        draw();
        if (pin.length === 4) {
          loginUser(sel, pin).then(ok => {
            if (!ok) {
              pin = '';
              const card = el.querySelector('.login-card');
              if (card) {
                card.classList.add('err-shake');
                setTimeout(() => card.classList.remove('err-shake'), 400);
              }
              draw();
            }
          });
        }
      };
    });
  };
  draw();
}
Pages.login = Pages_login;

async function saveUserForm(id) {
  if (!requirePerm('settings', 'فقط مدیر می‌تواند کاربر تعریف کند')) return false;
  const d = Store.get();
  const name = (($('#uName') && $('#uName').value) || '').trim();
  const pin = toLatinDigits((($('#uPin') && $('#uPin').value) || '').trim());
  const role = $('#uRole') ? $('#uRole').value : 'follow';
  if (!name) {
    toast('نام کاربر را وارد کنید');
    return false;
  }
  if (pin && !/^\d{4}$/.test(pin)) {
    toast('رمز باید ۴ رقم باشد');
    return false;
  }
  const previousUsers = d.users.map(u => Object.assign({}, u));
  // رمز هرگز متنی ذخیره نمی‌شود — PBKDF2 با salt تصادفی
  let rec = null;
  if (id) {
    const u = d.users.find(x => x.id === id);
    if (!u) return false;
    if (
      u.status !== 'inactive' &&
      u.role === 'admin' &&
      role !== 'admin' &&
      countActiveAdministrators(d) <= 1
    ) {
      toast('⛔ آخرین مدیر را نمی‌توان از نقش مدیر خارج کرد');
      return false;
    }
    rec = u;
    rec.name = name;
    rec.role = role;
  } else {
    rec = { id: Store.uid(), name: name, role: role, status: 'active' };
    d.users.push(rec);
  }
  if (pin) {
    const s = randSalt();
    const h = await hashPin(pin, s, PIN_ITER);
    if (!h) {
      d.users = previousUsers;
      toast('⚠️ مرورگر امکان ذخیره امن رمز را ندارد؛ از مرورگر به‌روز و امن استفاده کنید');
      return false;
    }
    delete rec.pin;
    rec.pinHash = { h: h, s: s, i: PIN_ITER };
  } else if (rec.pin) {
    // مهاجرت خاموش: رمز متنی قدیمی همین‌جا هش می‌شود
    const old = rec.pin;
    const s = randSalt();
    const h = await hashPin(old, s, PIN_ITER);
    if (h) {
      delete rec.pin;
      rec.pinHash = { h: h, s: s, i: PIN_ITER };
    } else {
      d.users = previousUsers;
      toast('⚠️ رمز قدیمی قابل ارتقای امن نیست؛ ورود به WebCrypto نیاز دارد');
      return false;
    }
  }
  let saved = false;
  try {
    saved = (await Store.save()) !== false;
  } catch (e) {
    saved = false;
  }
  if (!saved) {
    d.users = previousUsers;
    toast('⚠️ اطلاعات کاربر ذخیره نشد؛ اطلاعات قبلی حفظ شد');
    return false;
  }
  render();
  toast('✅ کاربر ذخیره شد');
  return true;
}
function delUser(id) {
  if (!requirePerm('settings')) return false;
  const target = (Store.get().users || []).find(user => user.id === id);
  if (!target || target.status === 'inactive') return false;
  confirm2('این کاربر غیرفعال شود؟ سوابق و اطلاعات او حذف نخواهد شد.', async () => {
    await deactivateUser(id, currentUser());
  });
  return true;
}
function userForm(id) {
  if (!requirePerm('settings')) return;
  const d = Store.get();
  const u = id ? d.users.find(x => x.id === id) : null;
  const o = modal(
    '<h3 style="font-weight:800">' +
      (u ? '✏️ ویرایش کاربر' : '＋ کاربر جدید') +
      '</h3>' +
      '<label>نام</label><input id="uName" value="' +
      esc(u ? u.name : '') +
      '">' +
      '<label>رمز ۴ رقمی</label><input id="uPin" inputmode="numeric" maxlength="4" dir="ltr" placeholder="' +
      (u ? 'برای تغییر، رمز جدید را وارد کنید' : '0000') +
      '">' +
      '<label>نقش / سطح دسترسی</label><select id="uRole">' +
      Object.keys(ROLE_LABEL)
        .map(
          r =>
            '<option value="' +
            r +
            '" ' +
            (u && u.role === r ? 'selected' : '') +
            '>' +
            ROLE_LABEL[r] +
            '</option>'
        )
        .join('') +
      '</select>' +
      '<div class="safe-tip">مدیر: همه چیز · حامی: بدون شهریه و حذف · پیگیر: ثبت حضور/شهریه · مشاهده‌گر: فقط خواندن</div>' +
      '<div class="row" style="margin-top:12px"><button class="btn p" style="flex:1" id="uSave">💾 ذخیره</button><button class="btn ghost" id="uCl">انصراف</button></div>'
  );
  $('#uCl', o).onclick = () => o.remove();
  $('#uSave', o).onclick = async () => {
    if (await saveUserForm(id)) o.remove();
  };
}

/* گزارش امن برای حامی‌ها — بدون یادداشت محرمانه و بدون جزئیات حساس */
function reportForSupporters() {
  if (!requirePerm('shareSupport', 'اجازه ارسال گزارش به حامی را ندارید')) return;
  const d = Store.get();
  const key = sessionSel();
  const q = careQueue();
  let lines = [];
  lines.push('🤝 گزارش حمایتی — ' + (d.settings.className || 'کلاس'));
  lines.push('تاریخ: ' + Jalali.fmt(Jalali.today()));
  if (key) lines.push('جلسه: ' + Jalali.fmt(Jalali.fromKey(key)));
  lines.push('');
  if (q.length) {
    lines.push('اولویت حمایت:');
    q.slice(0, 8).forEach(({ m, abs }) => {
      let t = '• ' + m.name;
      if (abs) t += ' — ' + humanAbsLabel(abs);
      if ((m.needs || []).length)
        t += ' [' + m.needs.map(n => (NEEDS.find(x => x[0] === n) || [n, n])[1]).join('، ') + ']';
      // never privateNote
      lines.push(t);
    });
  } else lines.push('مورد فوری در صف حمایت نیست.');
  lines.push('');
  lines.push('— بدون اطلاعات محرمانه پزشکی/خصوصی —');
  const txt = lines.join('\n');
  const o = modal(
    '<h3 style="font-weight:800">📤 گزارش به حامی‌ها</h3><p class="role-hint">این متن برای اشتراک با حامی‌هاست و یادداشت محرمانه ندارد.</p><textarea id="supRep" rows="10" readonly style="font-size:.9em">' +
      esc(txt) +
      '</textarea><div class="row" style="margin-top:10px"><button class="btn p" style="flex:1" id="srCopy">📋 کپی</button><button class="btn g" style="flex:1" id="srShare">📤 ارسال</button></div>'
  );
  $('#srCopy', o).onclick = () => copyTxt(txt);
  $('#srShare', o).onclick = () => shareTxt(txt);
}

/* جلوگیری از خطای انسانی: تأیید سریع برای عملیات حساس */
function safeConfirm(msg, fn) {
  const d = Store.get();
  if (d.settings.quickConfirm === false) {
    fn();
    return;
  }
  confirm2(msg, fn);
}

/* نوار اقدام سریع */
function quickBarHTML() {
  const u = currentUser();
  if (!u) return '';
  let h = '<div class="quick-bar noprint">';
  if (can('attend')) h += '<button class="btn sm p" onclick="go(\'attend\')">✅ حضور</button>';
  if (can('attend')) h += '<button class="btn sm ghost" onclick="openEntry()">🎬 ثبت ورود</button>';
  if (can('fees')) h += '<button class="btn sm ghost" onclick="go(\'fees\')">💰 شهریه</button>';
  if (can('homework'))
    h += '<button class="btn sm ghost" onclick="go(\'homework\')">📚 تکلیف</button>';
  if (can('shareSupport'))
    h += '<button class="btn sm ghost" onclick="reportRoundToHami(1)">📤 گزارش نوبت۱</button>';
  if (can('shareSupport'))
    h += '<button class="btn sm ghost" onclick="reportRoundToHami(2)">📤 گزارش نوبت۲</button>';
  if (can('fees') && can('shareSupport'))
    h += '<button class="btn sm ghost" onclick="reportFeesToHami()">💰 گزارش شهریه</button>';
  if (can('fees'))
    h += '<button class="btn sm ghost" onclick="remindUnpaidWA()">💚 یادآوری شهریه</button>';
  if (can('attend'))
    h += '<button class="btn sm ghost" onclick="attendRemindWA()">💬 یادآوری حضور</button>';
  if (can('shareSupport'))
    h += '<button class="btn sm ghost" onclick="humanHamiSummary()">🤝 خلاصه حامی</button>';
  if (can('shareSupport'))
    h += '<button class="btn sm ghost" onclick="weeklyDigest()">📊 هفتگی</button>';
  if (can('attend'))
    h += '<button class="btn sm ghost" onclick="handoffPackage()">📦 تحویل شیفت</button>';
  h += '<button class="btn sm ghost" onclick="communicationHub()">📡 ارتباطات</button>';
  if (can('report'))
    h += '<button class="btn sm ghost" onclick="shareStoryCard()">📸 استوری</button>';
  if (can('report'))
    h += '<button class="btn sm ghost" onclick="printAttendReport()">🖨 چاپ</button>';
  h += '<button class="btn sm ghost" onclick="go(\'help\')">📖 راهنما</button>';
  h += '</div>';
  return h;
}
function userBadgeHTML() {
  const u = currentUser();
  if (!u) return '';
  return (
    '<div class="user-chip noprint" onclick="' +
    (can('settings') ? "go(\'settings\')" : 'logoutUser()') +
    '">👤 <b>' +
    esc(u.name) +
    '</b> <span class="role-badge role-' +
    u.role +
    '">' +
    (ROLE_LABEL[u.role] || u.role) +
    '</span> ' +
    onlineBadgeHTML() +
    '</div>'
  );
}

function privacyOn() {
  return !!(Store.get().settings || {}).privacyMode;
}
function applyPrivacy() {
  document.body.classList.toggle('privacy', privacyOn());
}
function maskPhone(p) {
  if (!p) return '';
  if (!privacyOn()) return p;
  const s = String(p).replace(/\s/g, '');
  if (s.length < 6) return '•••';
  return s.slice(0, 3) + '•••' + s.slice(-2);
}
function displayPhones(m) {
  const ps = (m.phones || []).filter(Boolean);
  if (!ps.length) return '';
  return ps
    .map(p => '<span class="phone-mask mask-phone">' + esc(maskPhone(p)) + '</span>')
    .join(' · ');
}
function needTags(m) {
  const ns = m.needs || [];
  if (!ns.length && !m.careFlag) return '';
  let h = '';
  if (m.careFlag) h += '<span class="need-tag support">نیازمند حمایت</span> ';
  ns.forEach(n => {
    const lab = (NEEDS.find(x => x[0] === n) || [n, n])[1];
    h +=
      '<span class="need-tag' +
      (n === 'sensitive' ? ' sensitive' : '') +
      '">' +
      esc(lab) +
      '</span> ';
  });
  return h;
}
function supporterName(m) {
  if (!m.supporterId) return '';
  const s = Store.get().members.find(x => x.id === m.supporterId);
  return s ? s.name : '';
}
async function togglePrivacyMode() {
  const d = Store.get(),
    previous = !!d.settings.privacyMode;
  d.settings.privacyMode = !previous;
  let saved = false;
  try {
    saved = (await Store.save()) !== false;
  } catch (e) {
    saved = false;
  }
  if (!saved) {
    d.settings.privacyMode = previous;
    applyPrivacy();
    toast('⚠️ حالت حریم خصوصی ذخیره نشد؛ تنظیم قبلی حفظ شد');
    return;
  }
  applyPrivacy();
  render();
  toast(
    d.settings.privacyMode
      ? '🔒 حالت حریم خصوصی روشن — عکس و شماره محو شد'
      : 'حالت حریم خصوصی خاموش'
  );
}
function humanAbsLabel(n) {
  if (n <= 0) return '';
  if (n === 1) return 'یک جلسه بدون حضور اخیر';
  if (n <= 3) return Jalali.toFa(n) + ' جلسه بدون حضور — شاید نیاز به تماس حمایتی';
  return Jalali.toFa(n) + ' جلسه بدون حضور — اولویت پیگیری با لحن حمایتگر';
}
function careQueue() {
  const d = Store.get();
  return d.members
    .filter(m => m.careFlag || (m.needs || []).length || absCount(m.id) >= 2)
    .map(m => ({
      m,
      abs: absCount(m.id),
      prio:
        (m.careFlag ? 3 : 0) +
        ((m.needs || []).includes('sensitive') ? 2 : 0) +
        Math.min(absCount(m.id), 5),
    }))
    .sort((a, b) => b.prio - a.prio);
}
function roleDashboardHTML() {
  const d = Store.get();
  const supporters = d.members.filter(m => (m.roles || []).includes('support'));
  const q = careQueue();
  let h = '<div class="card care-card fade-up"><h3>💛 هماهنگی با حامی‌ها</h3>';
  h +=
    '<p class="role-hint">حامی‌ها = اعضای قدیمی پشتیبان مسئولان جدید و رابط با درمانگر. این بخش برای هماهنگی پیگیری‌هاست: اولویت با کرامت فرد است. یادداشت محرمانه هرگز در گزارش عمومی نمی‌آید.</p>';
  if (!q.length) {
    h +=
      '<div class="human-msg">همه در وضعیت پایدار به‌نظر می‌رسند. اگر کسی نیاز به حمایت دارد، از پروفایل عضو «نیازمند حمایت» را علامت بزنید.</div>';
  } else {
    h += '<div class="stagger">';
    q.slice(0, 6).forEach(({ m, abs }) => {
      h +=
        '<div class="task-row" onclick="memberForm(\'' +
        m.id +
        '\')"><div class="stat-ico">' +
        ((m.needs || []).includes('sensitive') ? '🌸' : '🤝') +
        '</div><div><div class="t-title">' +
        esc(m.name) +
        ' ' +
        needTags(m) +
        '</div><div class="t-sub">' +
        esc(humanAbsLabel(abs) || 'پیگیری نرم پیشنهادی');
      const sn = supporterName(m);
      if (sn) h += ' · حامی: ' + esc(sn);
      h += '</div></div><span class="t-go">‹</span></div>';
    });
    h += '</div>';
  }
  if (supporters.length)
    h +=
      '<p class="stat-line" style="margin-top:8px">حامی‌های ثبت‌شده: ' +
      supporters.map(s => esc(s.name)).join('، ') +
      '</p>';
  h +=
    '<div class="row" style="margin-top:8px"><button class="btn sm ghost" onclick="togglePrivacyMode()">' +
    (privacyOn() ? '🔓 نمایش کامل' : '🔒 حالت حریم خصوصی') +
    '</button></div></div>';
  return h;
}

function computeInsights() {
  const d = Store.get(),
    keys = Object.keys(d.sessions || {}).sort();
  const total = d.members.length || 1;
  let presentRate = [],
    absentLeaders = {},
    payRate = 0,
    paidN = 0,
    feeKeys = Object.keys(d.fees || {});
  keys.slice(-8).forEach(k => {
    const s = d.sessions[k] || {};
    let p = 0;
    d.members.forEach(m => {
      const st = (s[m.id] || {}).p2 || (s[m.id] || {}).p1;
      if (st === 'present' || st === 'delay' || st === 'online') p++;
      if (st === 'absent') absentLeaders[m.id] = (absentLeaders[m.id] || 0) + 1;
    });
    presentRate.push(Math.round((p / total) * 100));
  });
  const lastFee = feeKeys.sort().reverse()[0];
  if (lastFee) {
    const f = d.fees[lastFee] || {};
    d.members.forEach(m => {
      if (f[m.id] && f[m.id].paid) paidN++;
    });
    payRate = Math.round((paidN / total) * 100);
  }
  const topAbs = Object.entries(absentLeaders)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id, n]) => {
      const m = d.members.find(x => x.id === id);
      return m ? { name: m.name, n } : null;
    })
    .filter(Boolean);
  const avg = presentRate.length
    ? Math.round(presentRate.reduce((a, b) => a + b, 0) / presentRate.length)
    : 0;
  const trend = presentRate.length >= 2 ? presentRate[presentRate.length - 1] - presentRate[0] : 0;
  return { presentRate, avg, trend, topAbs, payRate, sessions: keys.length, spark: presentRate };
}
function ringSVG(pct, size = 72) {
  const r = 28,
    c = 2 * Math.PI * r,
    off = c - (pct / 100) * c;
  const col = pct >= 80 ? '#10b981' : pct >= 50 ? '#f59e0b' : '#ef4444';
  return (
    '<div class="ring-wrap"><svg width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 72 72"><circle cx="36" cy="36" r="' +
    r +
    '" fill="none" stroke="var(--sf2)" stroke-width="7"/><circle cx="36" cy="36" r="' +
    r +
    '" fill="none" stroke="' +
    col +
    '" stroke-width="7" stroke-linecap="round" stroke-dasharray="' +
    c +
    '" stroke-dashoffset="' +
    off +
    '" style="transition:stroke-dashoffset .6s"/></svg><div class="ring-val">' +
    Jalali.toFa(pct) +
    '٪</div></div>'
  );
}
function sparkHTML(arr) {
  if (!arr || !arr.length) return '';
  const mx = Math.max(100, ...arr);
  return (
    '<div class="spark">' +
    arr
      .map(v => '<i style="height:' + Math.max(8, (v / mx) * 100) + '%" title="' + v + '%"></i>')
      .join('') +
    '</div>'
  );
}

/* ============ v6: گفتار به متن (Web Speech API) ============ */
let _recog = null,
  _recActive = false;
function speechSupported() {
  return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
}
function startSpeech(targetId) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    toast('⚠️ مرورگر از تشخیص گفتار پشتیبانی نمی‌کند');
    return;
  }
  if (_recActive && _recog) {
    _recog.stop();
    return;
  }
  _recog = new SR();
  _recog.lang = 'fa-IR';
  _recog.interimResults = false;
  _recog.continuous = false;
  _recActive = true;
  const btn = document.querySelector('[data-speech="' + targetId + '"]');
  if (btn) btn.classList.add('rec');
  toast('🎤 صحبت کنید…');
  try {
    if (navigator.vibrate) navigator.vibrate(30);
  } catch (e) {}
  _recog.onresult = e => {
    const t = e.results[0][0].transcript;
    const el = document.getElementById(targetId);
    if (el) {
      el.value = (el.value ? el.value + ' ' : '') + t;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
    toast('✅ متن ثبت شد');
  };
  _recog.onerror = () => toast('⚠️ تشخیص گفتار ناموفق');
  _recog.onend = () => {
    _recActive = false;
    if (btn) btn.classList.remove('rec');
  };
  _recog.start();
}
function speechBtn(targetId) {
  if (!speechSupported()) return '';
  return (
    '<button type="button" class="btn sm ghost chip-mic" data-speech="' +
    targetId +
    '" onclick="startSpeech(\'' +
    targetId +
    '\')" aria-label="گفتار به متن">🎤</button>'
  );
}

/* ============ v6: اعلان کلاس (Notification API) ============ */
async function enableNotifs() {
  if (!('Notification' in window)) {
    toast('⚠️ مرورگر از اعلان پشتیبانی نمی‌کند');
    return;
  }
  let p = Notification.permission;
  if (p === 'default') p = await Notification.requestPermission();
  if (p !== 'granted') {
    toast('اجازه اعلان داده نشد');
    return;
  }
  const d = Store.get();
  const previous = !!d.settings.notif;
  d.settings.notif = true;
  if (!(await persistAppChange(() => { d.settings.notif = previous; }))) {
    toast('⚠️ تنظیم اعلان ذخیره نشد؛ وضعیت قبلی حفظ شد');
    return false;
  }
  scheduleClassNotif();
  /* ثبت periodicSync (بهترین‌تلاش) — فقط روی اپ نصب‌شده کروم پشتیبانی می‌شود؛ در غیر این‌صورت روش فعلی کار می‌کند */
  try {
    if (navigator.serviceWorker && navigator.serviceWorker.ready) {
      navigator.serviceWorker.ready
        .then(reg => {
          if (reg.periodicSync)
            reg.periodicSync
              .register('mct-reminder', { minInterval: 6 * 60 * 60 * 1000 })
              .catch(() => {});
        })
        .catch(() => {});
    }
  } catch (e) {}
  toast('✅ اعلان کلاس فعال شد');
}
function scheduleClassNotif() {
  const d = Store.get();
  if (!d.settings.notif || Notification.permission !== 'granted') return;
  const nc = nextClass();
  if (!nc || !nc.t) return;
  const ms = nc.t - Date.now() - 15 * 60e3; // 15 min before
  if (ms < 0 || ms > 864e5 * 2) return;
  _mctPostReminderSnapshot(nc);
  clearTimeout(window._notifT);
  window._notifT = setTimeout(() => {
    try {
      /* وقتی تب پنهان است اعلان از مسیر Service Worker می‌آید — حتی اگر رندر متوقف شده باشد */
      if (document.hidden && navigator.serviceWorker && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({
          type: 'mct-show-reminder',
          title: d.settings.className || 'کلاس',
          body: '۱۵ دقیقه تا شروع کلاس — ساعت ' + (nc.c.start || ''),
        });
      } else {
        new Notification(d.settings.className || 'کلاس', {
          body: '۱۵ دقیقه تا شروع کلاس — ساعت ' + (nc.c.start || ''),
          icon: 'icon-192.svg',
          lang: 'fa',
          dir: 'rtl',
          tag: 'mct-class',
        });
      }
      if (navigator.vibrate) navigator.vibrate([80, 40, 80]);
    } catch (e) {}
  }, ms);
}
/* اسنپ‌شات یادآوری برای Service Worker — مبنای periodicSync وقتی اپ بسته است (PWA 2026) */
function _mctPostReminderSnapshot(nc) {
  try {
    if (!navigator.serviceWorker) return;
    const msg = {
      type: 'mct-reminder-snapshot',
      dueISO: new Date(nc.t - 15 * 60e3).toISOString(),
      windowISO: new Date(nc.t - 15 * 60e3 + 30 * 60e3).toISOString(),
      title: Store.get().settings.className || 'کلاس',
      body: '۱۵ دقیقه تا شروع کلاس — ساعت ' + (nc.c.start || ''),
      tag: 'mct-class',
    };
    if (navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage(msg);
      return;
    }
    navigator.serviceWorker.ready
      .then(reg => {
        if (reg.active) reg.active.postMessage(msg);
      })
      .catch(() => {});
  } catch (e) {}
}

/* ============ v6: نقشه حرارتی حضور ============ */
function attendHeatmap() {
  const d = Store.get(),
    keys = Object.keys(d.sessions || {})
      .sort()
      .slice(-28);
  if (!keys.length) return '<p class="stat-line">هنوز جلسه‌ای ثبت نشده</p>';
  const days = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
  let h = '<div class="heat">' + days.map(x => '<div class="hd">' + x + '</div>').join('');
  // pad start based on first session dow
  const first = Jalali.fromKey(keys[0]);
  const firstDow = Jalali.dow(first);
  for (let i = 0; i < firstDow; i++) h += '<div class="c" style="opacity:.25"></div>';
  keys.forEach(k => {
    const s = d.sessions[k] || {};
    let p = 0,
      t = d.members.length || 1;
    d.members.forEach(m => {
      const st = (s[m.id] || {}).p2 || (s[m.id] || {}).p1;
      if (st === 'present' || st === 'delay' || st === 'online') p++;
    });
    const pct = (p / t) * 100;
    let lv = pct >= 90 ? 'lv4' : pct >= 70 ? 'lv3' : pct >= 40 ? 'lv2' : pct > 0 ? 'lv1' : '';
    const j = Jalali.fromKey(k);
    h +=
      '<div class="c ' +
      lv +
      '" title="' +
      Jalali.fmt(j) +
      ' — ' +
      Math.round(pct) +
      '٪" onclick="setSel(\'' +
      k +
      "');go('attend')\"></div>";
  });
  h += '</div>';
  return h;
}

/* ============ v6: خروجی تقویم ICS ============ */
/* متن فیلدهای ICS نباید ویرگول/کاما/خط جدید خام داشته باشد (وگرنه فایل در تقویم‌ها خراب می‌شود) */
function icsText(v) {
  return String(v ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}
function exportICS() {
  const d = Store.get(),
    lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//MCT//My-Class-Track//FA',
      'CALSCALE:GREGORIAN',
    ];
  const name = icsText(d.settings.className || 'کلاس');
  // next 8 weeks of regular classes
  const now = new Date();
  for (let i = 0; i < 56; i++) {
    const dt = new Date(now);
    dt.setDate(now.getDate() + i);
    const dw = (dt.getDay() + 1) % 7;
    const iso =
      dt.getFullYear() +
      '-' +
      String(dt.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(dt.getDate()).padStart(2, '0');
    for (const c of d.classes || []) {
      if (Number(c.dow) !== dw) continue;
      if (c.startDate && iso < c.startDate) continue;
      if (c.endDate && iso > c.endDate) continue;
      const [h, mi] = (c.start || '19:00').split(':').map(Number);
      const [eh, emi] = (c.end || '21:00').split(':').map(Number);
      const start = new Date(dt);
      start.setHours(h, mi, 0, 0);
      const end = new Date(dt);
      end.setHours(eh, emi, 0, 0);
      const fmt = x => {
        const p = n => String(n).padStart(2, '0');
        return (
          x.getFullYear() +
          p(x.getMonth() + 1) +
          p(x.getDate()) +
          'T' +
          p(x.getHours()) +
          p(x.getMinutes()) +
          '00'
        );
      };
      lines.push(
        'BEGIN:VEVENT',
        'UID:mct-' + fmt(start) + '@mct',
        'DTSTAMP:' + fmt(new Date()),
        'DTSTART:' + fmt(start),
        'DTEND:' + fmt(end),
        'SUMMARY:' + name,
        'DESCRIPTION:جلسه کلاس — My-Class-Track',
        'END:VEVENT'
      );
    }
  }
  (d.extra || []).forEach(ex => {
    if (!ex || !ex.key || !validSessionKey(ex.key)) return;
    const j = Jalali.fromKey(ex.key);
    const g = Jalali.toG(j.jy, j.jm, j.jd);
    const [h, mi] = (ex.start || '19:00').split(':').map(Number);
    const [eh, emi] = (ex.end || '21:00').split(':').map(Number);
    const start = new Date(g.gy, g.gm - 1, g.gd, h, mi);
    const end = new Date(g.gy, g.gm - 1, g.gd, eh, emi);
    const fmt = x => {
      const p = n => String(n).padStart(2, '0');
      return (
        x.getFullYear() +
        p(x.getMonth() + 1) +
        p(x.getDate()) +
        'T' +
        p(x.getHours()) +
        p(x.getMinutes()) +
        '00'
      );
    };
    lines.push(
      'BEGIN:VEVENT',
      'UID:mct-ex-' + ex.key + '@mct',
      'DTSTAMP:' + fmt(new Date()),
      'DTSTART:' + fmt(start),
      'DTEND:' + fmt(end),
      'SUMMARY:' + name + ' (جلسه خاص)',
      'END:VEVENT'
    );
  });
  lines.push('END:VCALENDAR');
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  if (!downloadBlob(blob, 'mct-schedule.ics')) {
    toast('⚠️ ساخت فایل تقویم ناموفق بود');
    return;
  }
  toast('✅ تقویم دانلود شد — در تقویم گوشی Import کنید');
}

/* ============ v6: کد اشتراک کلاس (QR via API when online) ============ */
function shareClassCode() {
  const d = Store.get();
  const text =
    'My-Class-Track\n' +
    (d.settings.className || 'کلاس') +
    '\nاعضا: ' +
    d.members.length +
    '\nبرنامه: ' +
    d.classes.map(c => Jalali.DN[c.dow] + ' ' + c.start).join(' | ');
  const o = modal(
    '<h3 style="font-weight:800">📤 اشتراک کلاس</h3><p class="stat-line">کد یا لینک را برای همکار بفرستید</p><div style="text-align:center" id="qrWrap"><div class="skeleton" style="width:160px;height:160px;margin:8px auto"></div></div><textarea id="shareCode" rows="4" readonly style="margin-top:8px;font-size:.85em">' +
      esc(text) +
      '</textarea><div class="row" style="margin-top:10px"><button class="btn p" style="flex:1" id="shCopy">📋 کپی</button><button class="btn ghost" style="flex:1" id="shShare">📤 ارسال</button></div>'
  );
  $('#shCopy', o).onclick = () => copyTxt(text);
  $('#shShare', o).onclick = () => shareTxt(text);
  // QR — تولید کاملاً محلی و آفلاین؛ هیچ داده‌ای به سرور خارجی ارسال نمی‌شود
  try {
    if (
      typeof qrcode === 'function' &&
      qrcode.stringToBytesFuncs &&
      qrcode.stringToBytesFuncs['UTF-8']
    )
      qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
    const qr = qrcode(0, 'M');
    qr.addData(text.slice(0, 300));
    qr.make();
    const w = $('#qrWrap', o);
    if (w) w.innerHTML = '<img class="qr-box" alt="QR" src="' + qr.createDataURL(4, 8) + '">';
  } catch (e) {
    const w = $('#qrWrap', o);
    if (w) w.innerHTML = '<p class="stat-line">QR ساخته نشد — از کپی متن استفاده کنید</p>';
  }
}

/* ============ v6: بینش کامل (مودال) ============ */
function showInsights() {
  const ins = computeInsights();
  const top = ins.topAbs.length
    ? ins.topAbs.map(x => esc(x.name) + ' (' + Jalali.toFa(x.n) + ' غیبت)').join('، ')
    : '—';
  const trendTxt =
    ins.trend > 0
      ? '📈 روند صعودی (+' + Jalali.toFa(ins.trend) + '٪)'
      : ins.trend < 0
        ? '📉 روند نزولی (' + Jalali.toFa(ins.trend) + '٪)'
        : '➡️ روند پایدار';
  modal(
    '<h3 style="font-weight:800">✨ بینش هوشمند <span class="badge-ai">AI</span></h3>' +
      '<div class="row" style="gap:14px;margin:12px 0;align-items:center">' +
      ringSVG(ins.avg) +
      '<div style="flex:1"><b>میانگین حضور</b><div class="stat-line">' +
      trendTxt +
      '</div>' +
      sparkHTML(ins.spark) +
      '</div></div>' +
      '<div class="insight"><div class="ic"><span>جلسات ثبت‌شده</span><b>' +
      Jalali.toFa(ins.sessions) +
      '</b></div><div class="ic"><span>پرداخت شهریه</span><b>' +
      Jalali.toFa(ins.payRate) +
      '٪</b></div></div>' +
      '<p class="stat-line" style="margin-top:8px"><b>بیشترین غیبت:</b> ' +
      top +
      '</p>' +
      '<h3 style="margin-top:14px">🗓 نقشه حضور (۴ هفته)</h3>' +
      attendHeatmap() +
      '<div class="row" style="margin-top:14px;gap:8px"><button class="btn sm ghost" style="flex:1" onclick="exportICS()">📅 خروجی تقویم</button><button class="btn sm ghost" style="flex:1" onclick="shareClassCode()">📲 اشتراک</button></div>'
  );
}

function printAttendReport(key) {
  const d = Store.get();
  key = key || sessionSel();
  if (!key) {
    toast('⚠️ جلسه‌ای انتخاب نشده');
    return;
  }
  const s = d.sessions[key] || {};
  const title =
    (d.settings.className || 'کلاس') + ' — گزارش حضور ' + Jalali.fmt(Jalali.fromKey(key));
  let rows = '';
  for (const m of d.members) {
    const c = s[m.id] || {};
    const p1 = ST.lbl[c.p1 || 'none'],
      p2 = ST.lbl[c.p2 || 'none'];
    rows +=
      '<tr><td>' +
      esc(m.name) +
      '</td><td>' +
      p1 +
      (c.time ? ' (' + Jalali.toFa(fmtAttTime(c.time)) + ')' : '') +
      '</td><td>' +
      p2 +
      (c.time2 ? ' (' + Jalali.toFa(fmtAttTime(c.time2)) + ')' : '') +
      '</td><td>' +
      esc(c.note2 || c.note || '') +
      '</td></tr>';
  }
  const html = `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>${esc(title)}</title>
  <style>
  body{font-family:Tahoma,sans-serif;padding:24px;color:#111;font-size:13px}
  h1{font-size:18px;margin:0 0 4px} .sub{color:#555;margin-bottom:16px}
  table{width:100%;border-collapse:collapse} th,td{border:1px solid #ccc;padding:8px;text-align:right}
  th{background:#f0f4ff} .foot{margin-top:20px;font-size:11px;color:#666}
  @media print{button{display:none}}
  </style></head><body>
  <button onclick="window.print()" style="padding:10px 16px;margin-bottom:12px;font-family:inherit;cursor:pointer">🖨 چاپ / ذخیره PDF</button>
  <h1>${esc(title)}</h1>
  <div class="sub">تعداد اعضا: ${Jalali.toFa(d.members.length)} — تاریخ چاپ: ${Jalali.fmt(Jalali.today())}</div>
  <table><thead><tr><th>نام</th><th>تماس قبلی</th><th>ثبت ورود</th><th>یادداشت</th></tr></thead>
  <tbody>${rows}</tbody></table>
  <div class="foot">My-Class-Track — گزارش خودکار</div>
  <script>setTimeout(()=>window.print(),400)<\/script>
  </body></html>`;
  const w = window.open('', '_blank');
  if (!w) {
    toast('⚠️ پاپ‌آپ مسدود است');
    return;
  }
  w.document.write(html);
  w.document.close();
}

async function setClassName(v) {
  const d = Store.get(),
    previous = d.settings.className;
  d.settings.className = (v || '').trim() || 'کلاس من';
  let saved = false;
  try {
    saved = (await Store.save()) !== false;
  } catch (e) {
    saved = false;
  }
  if (!saved) {
    if (previous === undefined) delete d.settings.className;
    else d.settings.className = previous;
    toast('⚠️ نام کلاس ذخیره نشد؛ مقدار قبلی حفظ شد');
    return;
  }
  document.querySelector('.htitle') &&
    (document.querySelector('.htitle').textContent = d.settings.className);
  toast('✅ نام کلاس ذخیره شد');
}
async function addGroup() {
  const name = prompt('نام گروه جدید:');
  if (!name || !name.trim()) return;
  const d = Store.get(),
    value = name.trim();
  if (d.groups.includes(value)) {
    toast('این گروه از قبل هست');
    return;
  }
  d.groups.push(value);
  let saved = false;
  try {
    saved = (await Store.save()) !== false;
  } catch (e) {
    saved = false;
  }
  if (!saved) {
    d.groups.pop();
    toast('⚠️ گروه ذخیره نشد؛ اطلاعات قبلی حفظ شد');
    return;
  }
  render();
  toast('✅ گروه اضافه شد');
}
function delGroup(g) {
  if (g === 'عمومی') {
    toast('گروه «عمومی» قابل حذف نیست');
    return;
  }
  confirm2('گروه «' + g + '» حذف شود؟ اعضای آن به عمومی منتقل می‌شوند', async () => {
    const d = Store.get(),
      previousGroups = d.groups.slice();
    const previousMembers = d.members
      .filter(m => m.group === g)
      .map(m => ({ id: m.id, group: m.group }));
    d.groups = d.groups.filter(x => x !== g);
    d.members.forEach(m => {
      if (m.group === g) m.group = 'عمومی';
    });
    let saved = false;
    try {
      saved = (await Store.save()) !== false;
    } catch (e) {
      saved = false;
    }
    if (!saved) {
      d.groups = previousGroups;
      previousMembers.forEach(old => {
        const m = d.members.find(x => x.id === old.id);
        if (m) m.group = old.group;
      });
      toast('⚠️ حذف گروه ذخیره نشد؛ گروه و اعضا حفظ شدند');
      return;
    }
    /* اگر فیلتر فعال روی همین گروه بود پاک می‌شود تا لیست گمراه‌کننده نشود (v129) */
    if (typeof UI !== 'undefined' && UI.memberGroup === g) {
      UI.memberGroup = '';
      document.querySelectorAll('.grp-chip').forEach(c => c.classList.toggle('on', !c.dataset.grp));
    }
    render();
  });
}

/* ============ روتر ============ */
const NAV = [
  ['home', 'خانه', ICONS.home],
  ['members', 'اعضا', ICONS.users],
  ['attend', 'حضور', ICONS.check],
  ['fees', 'شهریه', ICONS.coin],
  ['settings', 'تنظیمات', '⚙'],
];
function decorateHelpHints(root) {
  root = root || document;
  const selector = '.role-hint, .hami-tip, .human-msg';
  const decorate = hint => {
    if (!(hint instanceof Element) || hint.dataset.helpDecorated === '1') return;
    const content = hint.innerHTML.trim();
    if (!content) return;
    hint.dataset.helpDecorated = '1';
    hint.hidden = true;
    hint.setAttribute('aria-hidden', 'true');
    hint.classList.add('help-source-hidden');
    let btn = hint.previousElementSibling;
    if (!btn || !btn.classList.contains('hint-toggle')) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hint-toggle';
      btn.textContent = '?';
      btn.setAttribute('aria-label', 'نمایش راهنمای این بخش');
      btn.setAttribute('aria-haspopup', 'dialog');
      btn.setAttribute('aria-expanded', 'false');
      hint.parentNode.insertBefore(btn, hint);
    }
    btn.addEventListener('click', () => {
      document.querySelectorAll('.help-overlay').forEach(old => old.remove());
      const overlay = modal(
        '<section class="help-popover" role="dialog" aria-modal="true" aria-label="راهنمای این بخش"><header class="help-popover-head"><button type="button" class="help-back" aria-label="بازگشت">←</button><b>راهنمای این بخش</b><button type="button" class="help-close" aria-label="بستن و خروج">×</button></header><div class="help-popover-content">' +
          content +
          '</div><footer class="help-popover-actions"><button type="button" class="btn p help-done">متوجه شدم</button></footer></section>'
      );
      overlay.classList.add('help-overlay');
      btn.setAttribute('aria-expanded', 'true');
      const close = () => {
        overlay.remove();
        btn.setAttribute('aria-expanded', 'false');
        btn.focus({ preventScroll: true });
      };
      overlay
        .querySelectorAll('.help-close,.help-back,.help-done')
        .forEach(control => control.addEventListener('click', close));
      overlay.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
          event.preventDefault();
          close();
        }
      });
      const closeButton = overlay.querySelector('.help-close');
      if (closeButton) closeButton.focus();
    });
  };
  if (root.matches && root.matches(selector)) decorate(root);
  root.querySelectorAll(selector).forEach(decorate);
}

function fitEntryHeader() {
  if (route !== 'entry') return;
  const head = document.querySelector('#app .entry-head');
  const body = document.querySelector('#app .entry-body');
  if (!head || !body) return;
  const height = Math.ceil(head.getBoundingClientRect().height);
  document.documentElement.style.setProperty('--entry-head-height', height + 'px');
  body.style.paddingTop = height + 12 + 'px';
}
window.addEventListener('resize', fitEntryHeader, { passive: true });

function render() {
  try {
    const rp = document.querySelector('.route-progress');
    if (rp) rp.remove();
    const bar = document.createElement('div');
    bar.className = 'route-progress';
    document.body.appendChild(bar);
    setTimeout(() => bar.remove(), 400);
  } catch (e) {}

  try {
    applyAutoTheme();
    applyTheme();
    applyColor();
    applyFS();
    applyPrivacy();
    applyA11yFocus();
    applyOled();
    bindShortcuts();
  } catch (e) {
    console.warn(e);
  }
  const d0 = Store.get();
  if (d0.settings && d0.settings.requireLogin && !currentUser() && route !== 'login') {
    route = 'login';
  }
  if (route === 'login') {
    document.getElementById('hdr').style.display = 'none';
    document.getElementById('nav').style.display = 'none';
    const fabL = document.getElementById('fabAi');
    if (fabL) fabL.remove();
    const elL = $('#app');
    elL.className = 'page';
    try {
      Pages.login(elL);
    } catch (e) {
      elL.innerHTML = '<div class="card">خطا در ورود</div>';
    }
    return;
  }
  const ht = document.querySelector('.htitle');
  if (ht) ht.textContent = Store.get().settings.className || 'My-Class-Track';
  const hs = document.querySelector('.hsub');
  if (hs) hs.textContent = typeof pageTitleFor === 'function' ? pageTitleFor(route) : 'گروه درمانی';
  let fab = document.getElementById('fabAi');
  if (route === 'entry') {
    if (fab) fab.remove();
  } else if (!fab) {
    fab = document.createElement('button');
    fab.id = 'fabAi';
    fab.className = 'fab-ai';
    fab.title = 'تقویم و مناسبت‌ها';
    fab.setAttribute('aria-label', 'تقویم و مناسبت‌ها');
    fab.innerHTML = '✨';
    fab.onclick = () => window.openCalendarSettings?.();
    document.querySelector('#hdr .hwrap')?.appendChild(fab);
  }
  try {
    scheduleClassNotif();
  } catch (e) {}
  try {
    updateAppBadge();
  } catch (e) {}
  document.getElementById('hdr').style.display = route === 'entry' ? 'none' : '';
  document.getElementById('nav').style.display = route === 'entry' ? 'none' : '';
  const bb = document.getElementById('backBtn');
  if (bb) bb.style.display = route !== 'home' && route !== 'login' ? '' : 'none';
  if (route === 'entry') {
    try {
      renderEntry();
    } catch (e) {
      console.warn(e);
    }
    return;
  }
  $('#nav').innerHTML = buildNavHTML();
  const el = $('#app');
  el.className = 'page';
  try {
    (Pages[route] || Pages.home)(el);
    wireHomeSplit();
    wireMineToggle(route === 'fees' ? 'fee' : 'attend');
  } catch (err) {
    console.warn(err);
    el.innerHTML =
      '<div class="card"><h3>⚠️ خطا</h3><button class="btn p" onclick="go(\'home\')">خانه</button></div>';
  }
  try {
    decorateHelpHints(el);
  } catch (e) {}
  /* ارگونومی دست: فقط در تغییر مسیر به بالا برگرد؛ ثبت وضعیت یا پرداخت، جای اسکرول کاربر را نگه می‌دارد */
  try {
    if (window._mctLastRoute !== route) {
      window.scrollTo(0, 0);
      window._mctLastRoute = route;
    }
  } catch (e) {}
}
function exitApp() {
  if (route !== 'home') {
    go('home');
    return;
  }
  if (typeof toast === 'function') toast('شما در صفحه خانه هستید');
}
window.exitApp = exitApp;
window.statusStripHTML = statusStripHTML;
window.togglePinMember = togglePinMember;
window.render = render;
window.openEntry = openEntry;
window.exitEntry = exitEntry;
window.toggleEntryFilter = toggleEntryFilter;
window.showReport = showReport;
window.feeReport = feeReport;
window.togglePay = togglePay;
window.exportCSV = exportCSV;
window.pickHWDate = pickHWDate;
window.saveHW = saveHW;
window.delHW = delHW;
window.copyHW = copyHW;
window.memberForm = memberForm;
window.delMember = delMember;
window.renderMembers = renderMembers;
window.addClass = addClass;
window.delClass = delClass;
window.setTheme = setTheme;
window.toggleTheme = toggleTheme;
window.setFS = setFS;
window.backup = backup;
window.restore = restore;
window.wipeAll = wipeAll;
window.copyTxt = copyTxt;
window.toggleCallFilter = toggleCallFilter;
window.setColor = setColor;
window.toggleSound = toggleSound;
window.shareBackup = shareBackup;
window.toggleFS = toggleFS;
window.goBack = goBack;
window.exitApp = exitApp;
window.printAttendReport = printAttendReport;
window.showInsights = showInsights;
window.togglePrivacyMode = togglePrivacyMode;
window.logoutUser = logoutUser;
window.userForm = userForm;
window.delUser = delUser;
window.reportForSupporters = reportForSupporters;
window.reportRoundToHami = reportRoundToHami;
window.reportFeesToHami = reportFeesToHami;
window.periodForm = periodForm;
window.toggleDoorCheck = toggleDoorCheck;
window.loginUser = loginUser;
window.remindUnpaidWA = remindUnpaidWA;
window.attendRemindWA = attendRemindWA;
window.shareStoryCard = shareStoryCard;
window.humanHamiSummary = humanHamiSummary;
window.toggleFocusMode = toggleFocusMode;
window.toggleA11y = toggleA11y;
window.tgShare = tgShare;
window.celebrate = celebrate;
window.autoSplitTasks = autoSplitTasks;
window.clearSplit = clearSplit;
window.openCommandPalette = openCommandPalette;
window.weeklyDigest = weeklyDigest;
window.copyPrevSession = copyPrevSession;
window.transferMyTasks = transferMyTasks;
window.toggleOled = toggleOled;
window.togglePin = togglePin;
window.reassignMember = reassignMember;
window.performUndo = performUndo;
window.handoffPackage = handoffPackage;
window.showMemberTimeline = showMemberTimeline;
window.teamBoardHTML = teamBoardHTML;
window.setListFilter = setListFilter;
window.toggleBatchPick = toggleBatchPick;
window.batchSetAtt = batchSetAtt;
window.clearBatch = clearBatch;
window.openBatchPicker = openBatchPicker;
window.communicationHub = communicationHub;
window.celebrateConfetti = celebrateConfetti;
window.compactSyncExport = compactSyncExport;
window.editTemplates = editTemplates;
window.toggleAutoTheme = toggleAutoTheme;
window.logActivity = logActivity;
window.storageInfo = storageInfo;
window.isActiveAdministrator = isActiveAdministrator;
window.appendAdminAuditEvent = appendAdminAuditEvent;
window.careQueue = careQueue;
window.startSpeech = startSpeech;
window.enableNotifs = enableNotifs;
window.exportICS = exportICS;
window.shareClassCode = shareClassCode;
window.scheduleClassNotif = scheduleClassNotif;
/* pruneSessions در این نسخه پیاده‌سازی نشده؛ ارجاع به آن در مخزن حذف شده است */
window.setClassName = setClassName;
/* storageInfo is exposed by app.js for the settings storage summary. */
window.addGroup = addGroup;
window.delGroup = delGroup;

/* PWA 2026: میان‌برهای manifest (?page=attend و …) — انتخاب صفحهٔ آغازین از پارامتر URL */
(function () {
  try {
    const p = new URLSearchParams(location.search).get('page');
    const valid = [
      'home',
      'attend',
      'fees',
      'members',
      'homework',
      'tasks',
      'settings',
      'help',
      'more',
      'reports',
    ];
    if (p && valid.indexOf(p) >= 0 && can(p)) route = p;
  } catch (e) {}
})();

if (Store.get().settings.requireLogin && !currentUser()) route = 'login';
render();
try {
  scheduleClassNotif();
} catch (e) {}
try {
  updateAppBadge();
} catch (e) {}

/* Service worker registration is centralized in index.html. */
window.addEventListener('online', () => {
  toast('🟢 آنلاین شدید');
  render();
});
window.addEventListener('offline', () => {
  toast('🔴 آفلاین — داده محلی امن است');
  render();
});
