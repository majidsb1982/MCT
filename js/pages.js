/**
 * MCT Pages — صفحات UI
 */
'use strict';

/**
 * MCT App — صفحات، روتینگ، قابلیت‌ها (v20)
 * App — بعد از core.js
 */
const Pages = {};
let route = 'home';
async function saveStoreSafe() {
  try {
    return (await Store.save()) !== false;
  } catch (e) {
    return false;
  }
}
const UI = {
  callOnly: false,
  doneTab: false,
  filter: '',
  repFull: false,
  feeTab: 0,
  loading: false,
};

function validSessionKey(key) {
  if (typeof key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
  const { jy, jm, jd } = Jalali.fromKey(key);
  return (
    Number.isInteger(jy) && jy >= 1 && jy <= 9999 &&
    Number.isInteger(jm) && jm >= 1 && jm <= 12 &&
    Number.isInteger(jd) && jd >= 1 && jd <= Jalali.mLen(jy, jm)
  );
}
function sessionSel() {
  const key = Store.get()._lastSession;
  return validSessionKey(key) ? key : '';
}
function curKey() {
  const scheduled = nextClass();
  if (scheduled && scheduled.date) {
    const key = Jalali.toKey(scheduled.date);
    if (validSessionKey(key)) return key;
  }
  return Jalali.toKey(Jalali.today());
}
function curFeeKey() {
  const selected = document.getElementById('feeSessionSelect')?.value;
  if (validSessionKey(selected)) return selected;
  return sessionSel() || curKey();
}

/* ============ UX Enhancements: Skeleton & Empty States ============ */
/* لودر beschreibt برای ایجاد احساس سرعت در بارگذاری لیست‌ها */
function skeletonHTML(count = 5) {
  let h = '';
  for (let i = 0; i < count; i++) {
    h +=
      '<div class="mem skeleton-row" style="animation:skel 1.4s infinite"><div class="avatar skeleton-avatar"></div><div class="mem-main"><div class="mem-name skeleton-text" style="width:60%"></div><div class="mem-meta skeleton-text" style="width:40%;margin-top:4px"></div></div><div class="mem-actions skeleton-text" style="width:30%"></div></div>';
  }
  return '<div class="card skeleton-list">' + h + '</div>';
}
function emptyStateWithAction(msg, actionLabel, actionFn, icon = '✓') {
  const fnName = actionFn || 'go';
  return (
    '<div class="card empty-state-card"><div class="empty-state-mark" aria-hidden="true">' +
    icon +
    '</div><h3>هنوز موردی برای نمایش نیست</h3><p>' +
    esc(msg) +
    '</p><button type="button" class="btn p" onclick="' +
    fnName +
    "('members')\">" +
    esc(actionLabel || '+ رفتن به اعضا') +
    '</button></div>'
  );
}
/* نشان میانبرهای صفحه‌کلید در نوار پایین */
function keyboardShortcutsHint() {
  return '<div class="kbd-hint noprint" style="font-size:.7em;color:var(--tx2);padding:4px 8px;background:var(--sf2);border-radius:6px;display:inline-block;margin-top:6px"><span class="kbd">Ctrl+K</span> دستورات · <span class="kbd">H A F M W T S O R</span> ناوبری · <span class="kbd">Esc</span> بستن</div>';
}
function resetUI() {
  UI.callOnly = false;
  UI.doneTab = false;
  UI.filter = '';
  UI.feeTab = 0;
  window._hwA = null;
  /* تایمر شمارش معکوس خانه باید با تغییر مسیر متوقف شود تا در پس‌زمینه اجرا نماند */
  if (window._cdTimer) {
    clearInterval(window._cdTimer);
    window._cdTimer = null;
  }
}

function filterBar(placeholder) {
  return (
    '<div class="row" style="margin-bottom:8px"><input type="search" enterkeyhint="search" name="list-filter" aria-label="' +
    placeholder +
    '" placeholder="🔍 ' +
    placeholder +
    '" value="' +
    esc(UI.filter) +
    '" oninput="debouncedListFilter(this.value)" style="flex:1"></div>'
  );
}
function listFilter(v) {
  UI.filter = v;
  const items = document.querySelectorAll('.mblk,.member-block,.attend-item');
  items.forEach(b => {
    const n = b.querySelector('b');
    if (!n) return;
    const display = !v || n.textContent.includes(v) ? '' : 'none';
    b.style.display = display;
  });
}
window.listFilter = listFilter;

/* ---- خانه ---- */

function navBadges() {
  try {
    const c = myPendingCount();
    return { attend: c.attend || 0, fees: c.fee || 0 };
  } catch (e) {
    return { attend: 0, fees: 0 };
  }
}
function pageTitleFor(r) {
  const map = {
    home: 'خانه',
    attend: 'حضور',
    fees: 'شهریه',
    members: 'اعضا',
    homework: 'تکالیف',
    tasks: 'وظایف',
    settings: 'تنظیمات',
    help: 'راهنما',
    more: 'بخش‌ها',
    reports: 'گزارش‌ها',
    login: 'ورود',
    entry: 'نوبت ۲',
  };
  return map[r] || 'MCT';
}
function buildNavHTML() {
  const badges = navBadges();
  return NAV.filter(n => can(n[0]))
    .map(n => {
      let badge = '';
      if (n[0] === 'attend' && badges.attend > 0)
        badge = '<i class="nav-badge">' + Jalali.toFa(badges.attend) + '</i>';
      if (n[0] === 'fees' && badges.fees > 0)
        badge = '<i class="nav-badge">' + Jalali.toFa(badges.fees) + '</i>';
      return (
        '<button type="button" class="' +
        (route === n[0] ? 'on' : '') +
        '" onclick="go(\'' +
        n[0] +
        '\')" aria-label="' +
        n[1] +
        '" aria-current="' +
        (route === n[0] ? 'page' : 'false') +
        '">' +
        n[2] +
        badge +
        '<span>' +
        n[1] +
        '</span></button>'
      );
    })
    .join('');
}

Pages.more = function (el) {
  const groups = [
    {
      title: 'کارهای تکمیلی',
      items: [
        ['📡', 'گزارش‌ها و ارتباطات', 'گزارش حامی، پیام‌ها و استوری', "go('reports')"],
        ['⚙️', 'تنظیمات برنامه', 'کلاس، کاربران و ظاهر', "go('settings')"],
        ['📖', 'راهنما', 'راهنمای استفاده و توضیحات', "go('help')"],
      ],
    },
    {
      title: 'ابزارهای مدیریتی',
      items: [
        ['🧩', 'تقسیم‌بندی وظایف', 'وظایف جلسه و مسئول هر کار', "go('tasks')"],
        ['💾', 'پشتیبان‌گیری', 'ذخیره فایل نسخه پشتیبان', 'backup()'],
        ['🔄', 'انتقال اطلاعات بین دستگاه‌ها', 'ساخت یا ورود کد همگام‌سازی', 'compactSyncExport()'],
        ['📦', 'تحویل شیفت', 'خلاصه کارهای باقی‌مانده برای همکار', 'handoffPackage()'],
        ['⌘', 'جستجوی دستورات', 'پیدا کردن سریع عملیات برنامه', 'openCommandPalette()'],
      ],
    },
  ];
  let h =
    '<div class="more-hero-compact"><button type="button" class="members-help-btn" onclick="go(\'help\')" aria-label="راهنما" title="راهنما">?</button></div>';
  groups.forEach((group, index) => {
    h +=
      '<section class="more-group" aria-labelledby="more-group-' +
      index +
      '">' +
      (index === 0
        ? '<h3 id="more-group-' + index + '" class="more-group-title">' + group.title + '</h3>'
        : '') +
      '<div class="more-list">';
    group.items.forEach(item => {
      h +=
        '<button type="button" class="more-item" onclick="' +
        item[3] +
        '"><span class="mi-ico">' +
        item[0] +
        '</span><span class="mi-txt"><b>' +
        item[1] +
        '</b><span>' +
        item[2] +
        '</span></span><span class="mi-go" aria-hidden="true">←</span></button>';
    });
    h += '</div></section>';
  });
  h += '<p class="more-footnote">برای خانه، حضور، شهریه و اعضا از نوار پایین استفاده کن.</p>';
  el.innerHTML = h;
};
Pages.reports = function (el) {
  let h =
    '<div class="card hero"><h3>📡 گزارش و ارتباطات</h3><p style="opacity:.9;font-size:.9em;margin:0">گزارش‌های جلسه و هماهنگی مسئولان.</p></div>';
  h += '<div class="sec-label">ارسال گزارش</div><div class="hub-grid">';
  [
    ['📤', 'نوبت ۱', 'گزارش تماس قبلی', 'reportRoundToHami(1)'],
    ['📤', 'نوبت ۲', 'گزارش پشت در', 'reportRoundToHami(2)'],
    ['💰', 'شهریه', 'گزارش پرداخت‌ها', 'reportFeesToHami()'],
    ['🤝', 'خلاصه انسانی', 'گزارش حمایتگر', 'humanHamiSummary()'],
    ['📊', 'هفتگی', 'چند جلسه اخیر', 'weeklyDigest()'],
    ['📸', 'استوری', 'کارت تصویری', 'shareStoryCard()'],
  ].forEach(t => {
    h +=
      '<button type="button" class="hub-tile" onclick="' +
      t[3] +
      '"><span class="ht-ico">' +
      t[0] +
      '</span><span class="ht-title">' +
      t[1] +
      '</span><span class="ht-sub">' +
      t[2] +
      '</span></button>';
  });
  h += '</div><div class="sec-label">یادآوری و ابزارهای مدیریتی</div><div class="hub-grid">';
  [
    ['💬', 'یادآوری حضور', 'واتساپ اعضا', 'attendRemindWA()'],
    ['💚', 'یادآوری شهریه', 'واتساپ بدهکاران', 'remindUnpaidWA()'],
    ['📈', 'آمار و روند', 'خلاصه حضور و مقایسه جلسات', "openReportPanel('stats')"],
    ['🧭', 'گردش کار', 'کارهای باز و مسئولان دوره', "openReportPanel('workflow')"],
    ['🤝', 'پیگیری حمایتی', 'اولویت پیگیری و هماهنگی حامی‌ها', "openReportPanel('support')"],
    ['🛡', 'سلامت اطلاعات', 'کیفیت داده، پشتیبان و فعالیت‌ها', "openReportPanel('system')"],
  ].forEach(t => {
    h +=
      '<button type="button" class="hub-tile" onclick="' +
      t[3] +
      '"><span class="ht-ico">' +
      t[0] +
      '</span><span class="ht-title">' +
      t[1] +
      '</span><span class="ht-sub">' +
      t[2] +
      '</span></button>';
  });
  h += '</div>';
  el.innerHTML = h;
};
function openReportPanel(kind) {
  const titles = {
    stats: 'آمار و روند جلسات',
    workflow: 'گردش کار و مسئولان',
    support: 'پیگیری حمایتی',
    system: 'سلامت اطلاعات و نگهداری',
  };
  let body = '';
  if (kind === 'stats') {
    body =
      kpiRowHTML() +
      sessionCompareHTML() +
      heatmapHTML() +
      '<div class="card"><h3>تحلیل جزئی‌تر</h3><p class="stat-line">میانگین حضور و روند تغییرات جلسات.</p><button type="button" class="btn p" onclick="showInsights()">📊 باز کردن تحلیل کامل</button></div>';
  } else if (kind === 'workflow') {
    body = workflowStripHTML() + myTasksBannerHTML() + periodSummaryHTML();
  } else if (kind === 'support') {
    body = roleDashboardHTML();
  } else if (kind === 'system') {
    body = dataHealthHTML() + activityHTML();
  } else {
    return;
  }
  const o = modal(
    '<h3 style="font-weight:800">' +
      titles[kind] +
      '</h3>' +
      body +
      '<div class="row" style="margin-top:12px"><button type="button" class="btn ghost" id="reportPanelClose" style="flex:1">بستن</button></div>'
  );
  const close = $('#reportPanelClose', o);
  if (close) close.onclick = () => o.remove();
  o.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button && button.id !== 'reportPanelClose') o.remove();
  });
}
window.openReportPanel = openReportPanel;

window.openCalendarSettings = function () {
  const d = Store.get();
  let view = Jalali.today(),
    selected = Jalali.today();
  const o = modal(
    '<div class="calendar-popup" dir="rtl" style="min-width:0;max-width:640px"><div style="display:flex;align-items:center;gap:8px;justify-content:space-between"><h2 style="margin:0;font-size:1.15rem">تقویم و جلسات</h2><button type="button" class="btn sm ghost" id="calClose">بستن</button></div><div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin:14px 0"><button type="button" class="btn sm ghost" id="calPrev" aria-label="ماه قبل">‹ ماه قبل</button><b id="calMonth"></b><button type="button" class="btn sm ghost" id="calNext" aria-label="ماه بعد">ماه بعد ›</button></div><div id="calGrid" style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px"></div><div id="calDetails" class="card" style="margin-top:12px;padding:12px"></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button type="button" class="btn p" id="calAttend" style="flex:1">ثبت حضور این تاریخ</button><button type="button" class="btn ghost" id="calExport">خروجی تقویم</button><button type="button" class="btn ghost" id="calManage">مدیریت کلاس‌ها</button></div></div>'
  );
  const $ = id => o.querySelector('#' + id);
  const keyOf = j => Jalali.toKey(j);
  const isoOf = j => {
    const g = Jalali.toG(j.jy, j.jm, j.jd);
    return g.gy + '-' + String(g.gm).padStart(2, '0') + '-' + String(g.gd).padStart(2, '0');
  };
  function draw() {
    $('calMonth').textContent = Jalali.MN[view.jm - 1] + ' ' + Jalali.toFa(view.jy);
    const todayKey = keyOf(Jalali.today()),
      selectedKey = keyOf(selected),
      offset = Jalali.dow({ jy: view.jy, jm: view.jm, jd: 1 }),
      len = Jalali.mLen(view.jy, view.jm);
    let html = Jalali.DN.map(
      n =>
        '<div style="text-align:center;font-size:.78rem;font-weight:700;padding:5px 0">' +
        n +
        '</div>'
    ).join('');
    for (let i = 0; i < offset; i++) html += '<div aria-hidden="true"></div>';
    for (let day = 1; day <= len; day++) {
      const j = { jy: view.jy, jm: view.jm, jd: day },
        key = keyOf(j),
        dow = Jalali.dow(j),
        iso = isoOf(j);
      const weekly = (d.classes || []).some(
        c =>
          Number(c.dow) === dow &&
          (!c.startDate || iso >= c.startDate) &&
          (!c.endDate || iso <= c.endDate)
      );
      const extra = (d.extra || []).some(ex => ex && ex.key === key);
      const marked = weekly || extra,
        chosen = key === selectedKey,
        isToday = key === todayKey;
      const style =
        'min-height:42px;border:1px solid ' +
        (chosen ? 'var(--primary,#2563eb)' : isToday ? '#0d9488' : 'var(--line,#dbe2ee)') +
        ';border-radius:10px;background:' +
        (chosen
          ? 'var(--primary-soft,#e8f1ff)'
          : isToday
            ? 'rgba(13,148,136,.08)'
            : 'var(--card,#fff)') +
        ';color:var(--text,#1f2937);font:inherit;padding:4px 1px;cursor:pointer';
      html +=
        '<button type="button" data-calday="' +
        day +
        '" aria-label="' +
        Jalali.fmt(j) +
        (marked ? '، جلسه دارد' : '') +
        '" style="' +
        style +
        '"><span>' +
        Jalali.toFa(day) +
        '</span>' +
        (marked
          ? '<span style="display:block;color:' +
            (extra ? '#d97706' : '#0d9488') +
            ';font-size:.75rem;line-height:1.2">●</span>'
          : '<span style="display:block;height:.75rem"></span>') +
        '</button>';
    }
    $('calGrid').innerHTML = html;
    $('calDetails').innerHTML = detailsFor(selected);
    $('calGrid')
      .querySelectorAll('[data-calday]')
      .forEach(
        b =>
          (b.onclick = () => {
            selected = { jy: view.jy, jm: view.jm, jd: Number(b.dataset.calday) };
            draw();
          })
      );
  }
  function detailsFor(j) {
    const key = keyOf(j),
      dow = Jalali.dow(j),
      iso = isoOf(j);
    const weekly = (d.classes || []).filter(
      c =>
        Number(c.dow) === dow &&
        (!c.startDate || iso >= c.startDate) &&
        (!c.endDate || iso <= c.endDate)
    );
    const extra = (d.extra || []).filter(ex => ex && ex.key === key);
    const s = (d.sessions || {})[key] || {},
      f = (d.fees || {})[key] || {};
    const attCount = Object.values(s).filter(x => x && (x.p1 || x.p2)).length;
    const feeCount = Object.values(f).filter(x => x && x.paid).length;
    let h = '<b>' + Jalali.DN[dow] + '، ' + Jalali.fmt(j) + '</b>';
    if (weekly.length)
      h +=
        '<p style="margin:7px 0">کلاس هفتگی: ' +
        weekly.map(c => Jalali.toFa(c.start || '') + ' تا ' + Jalali.toFa(c.end || '')).join('، ') +
        '</p>';
    if (extra.length)
      h +=
        '<p style="margin:7px 0">جلسه تاریخ‌دار: ' +
        extra.map(x => Jalali.toFa(x.start || '') + ' تا ' + Jalali.toFa(x.end || '')).join('، ') +
        '</p>';
    if (!weekly.length && !extra.length)
      h +=
        '<p class="stat-line" style="margin:7px 0">برای این تاریخ کلاسی در برنامه ثبت نشده است.</p>';
    h +=
      '<p class="stat-line" style="margin:7px 0">ثبت‌های حضور: ' +
      Jalali.toFa(attCount) +
      ' · پرداخت‌های ثبت‌شده: ' +
      Jalali.toFa(feeCount) +
      '</p>';
    return h;
  }
  $('calClose').onclick = () => o.remove();
  $('calPrev').onclick = () => {
    view.jm--;
    if (view.jm < 1) {
      view.jm = 12;
      view.jy--;
    }
    draw();
  };
  $('calNext').onclick = () => {
    view.jm++;
    if (view.jm > 12) {
      view.jm = 1;
      view.jy++;
    }
    draw();
  };
  $('calAttend').onclick = () => {
    const key = keyOf(selected);
    o.remove();
    if (typeof setSel === 'function') setSel(key);
    go('attend');
  };
  $('calExport').onclick = () => {
    if (typeof exportICS === 'function') exportICS();
    else toast('خروجی تقویم در دسترس نیست');
  };
  $('calManage').onclick = () => {
    o.remove();
    window._mctSettingsOpenGroup = 'calendar';
    go('settings');
  };
  draw();
};

Pages.home = function (el) {
  const d = Store.get(),
    nc = nextClass();
  const today = new Date(),
    j = Jalali.toJ(today.getFullYear(), today.getMonth() + 1, today.getDate());
  const dayName = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'][
    today.getDay()
  ];
  const dateLabel =
    dayName +
    '، ' +
    Jalali.toFa(j.jd) +
    ' ' +
    (Jalali.MN[j.jm - 1] || '') +
    ' ' +
    Jalali.toFa(j.jy);
  let cd = '';
  if (nc) {
    const diff = nc.t - Date.now();
    if (diff > 0) {
      const totalMinutes = Math.max(1, Math.ceil(diff / 6e4)),
        dd = Math.floor(totalMinutes / 1440),
        hh = Math.floor((totalMinutes % 1440) / 60),
        mm = totalMinutes % 60;
      if (dd > 0)
        cd = Jalali.toFa(dd) + ' روز' + (hh ? ' و ' + Jalali.toFa(hh) + ' ساعت' : '') + ' دیگر';
      else if (hh > 0)
        cd = Jalali.toFa(hh) + ' ساعت' + (mm ? ' و ' + Jalali.toFa(mm) + ' دقیقه' : '') + ' دیگر';
      else cd = Jalali.toFa(mm) + ' دقیقه دیگر';
    } else cd = 'کلاس در جریان است';
  }
  const pending = navBadges();
  const unAttendance = pending.attend;
  const unP = pending.fees;
  const hw = typeof pendingHomeworkCount === 'function' ? pendingHomeworkCount() : 0;
  const openTasks = typeof pendingTasksCount === 'function' ? pendingTasksCount() : 0;
  const count = n => (n > 99 ? '۹۹+' : Jalali.toFa(n));
  // Stats cards — dashboard overview
  const _u = typeof currentUser === 'function' ? currentUser() : null;
  let h =
    '<section class="home-android-head"><button type="button" class="home-menu" onclick="go(\'more\')" aria-label="بخش‌های بیشتر" title="بخش‌های بیشتر">☰</button><div class="home-head-title"><div class="home-date">' +
    esc(dateLabel) +
    '</div><div class="home-greeting">' +
    esc(_u && _u.name ? 'سلام، ' + _u.name + ' 👋' : 'پیگیری جلسات') +
    '</div></div></section>';
  h +=
    '<div class="stat-grid"><div class="stat-card primary"><span class="stat-value">' +
    count(unAttendance) +
    '</span><span class="stat-label">حضور ثبت‌نشده</span></div><div class="stat-card success"><span class="stat-value">' +
    count(unP) +
    '</span><span class="stat-label">شهریه پرداخت‌نشده</span></div><div class="stat-card warn"><span class="stat-value">' +
    count(hw) +
    '</span><span class="stat-label">تکالیف در انتظار</span></div><div class="stat-card bad"><span class="stat-value">' +
    count(openTasks) +
    '</span><span class="stat-label">وظایف انجام‌نشده</span></div></div>';
  h +=
    '<section class="home-next-card"><div class="home-next-label"><span class="home-live-dot"></span> تا جلسه بعدی</div>';
  if (nc) {
    h +=
      '<div class="home-next-name">' +
      esc(d.settings.className || 'جلسه گروه درمانی') +
      '</div><div class="home-next-date">' +
      esc(Jalali.DN[nc.c.dow]) +
      ' ' +
      esc(Jalali.fmt(nc.date)) +
      ' · ' +
      Jalali.toFa(nc.c.start) +
      (nc.c.end ? ' تا ' + Jalali.toFa(nc.c.end) : '') +
      '</div><div class="home-countdown">' +
      esc(cd) +
      '</div>';
  } else
    h +=
      '<div class="home-next-name">برنامه جلسه تعریف نشده</div><button type="button" class="btn sm" onclick="go(\'settings\')">تنظیم برنامه</button>';
  h += '</section><div class="home-shortcut-grid">';
  const tiles = [
    ['attend', 'حضور', 'calendar', unAttendance, 'ثبت وضعیت اعضا'],
    ['fees', 'شهریه', 'wallet', unP, 'پیگیری پرداخت‌ها'],
    ['homework', 'تکالیف', 'tasks', hw, 'تکالیف جلسه'],
    ['tasks', 'وظایف', 'clip', openTasks, 'تقسیم وظایف جلسه'],
    ['calendar', 'تقویم و مناسبت‌ها', 'schedule', 0, 'تقویم جلالی، مناسبت‌ها و کلاس‌ها'],
  ];
  tiles.forEach(t => {
    const badge =
      (t[0] === 'attend' || t[0] === 'fees' || t[0] === 'tasks') && t[3] > 0
        ? '<span class="home-shortcut-badge" aria-label="' +
          Jalali.toFa(t[3]) +
          ' مورد نیازمند پیگیری">' +
          count(t[3]) +
          '</span>'
        : '';
    const icons = {
      calendar:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 15l2 2 5-5"/></svg>',
      wallet:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 9h18M16 14h2"/></svg>',
      tasks:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M8 11l2 2 5-4M8 17h8"/></svg>',
      clip: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 12l2 2 4-4M9 17h6"/></svg>',
      schedule:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M12 13v4l3 1"/></svg>',
    };
    h +=
      '<button type="button" class="home-shortcut home-shortcut-' +
      t[2] +
      '" onclick="' +
      (t[0] === 'calendar' ? 'openCalendarSettings()' : "go(\'" + t[0] + "\')") +
      '">' +
      badge +
      '<span class="home-shortcut-icon" aria-hidden="true">' +
      icons[t[2]] +
      '</span><b>' +
      t[1] +
      '</b><small>' +
      t[4] +
      '</small></button>';
  });
  h +=
    '</div><button type="button" class="home-reminder" aria-label="یادآور درمانگر" onclick="showDoorChecklist()"><span class="home-reminder-icon">◷</span><span><b>یادآوری‌ها</b><small>یادآوری ورود، تماس و پیگیری جلسه</small></span><span class="home-reminder-arrow">‹</span></button>';
  h += keyboardShortcutsHint();
  el.innerHTML = h;
  window._cdTimer && clearInterval(window._cdTimer);
  if (nc)
    window._cdTimer = setInterval(() => {
      if (route === 'home') Pages.home(el);
    }, 60000);
};
/* ---- دکمه‌های تماس (چند شماره) ---- */
function callBtns(m) {
  if (m.consentContact === false)
    return '<span style="margin-right:auto;font-size:.75em;color:var(--tx2)">بدون رضایت تماس</span>';
  const ps = (m.phones || []).filter(Boolean);
  if (!ps.length) return '<span style="margin-right:auto"></span>';
  let h = '';
  ps.slice(0, 3).forEach((p, i) => {
    const idx = i > 0 ? Jalali.toFa(i + 1) : '';
    h +=
      '<a class="btn sm g" style="' +
      (i === 0 ? 'margin-right:auto;' : '') +
      'min-width:40px" href="tel:' +
      esc(p) +
      '" aria-label="تماس' +
      (idx ? ' ' + idx : '') +
      ' با ' +
      esc(m.name) +
      '">' +
      ICONS.phone +
      (idx ? '<sub style="font-size:.7em">' + idx + '</sub>' : '') +
      '</a>' +
      '<a class="btn sm" style="min-width:40px;background:#25d366;color:#fff" href="' +
      waLink(p) +
      '" target="_blank" rel="noopener" aria-label="واتساپ' +
      (idx ? ' ' + idx : '') +
      ' ' +
      esc(m.name) +
      '">' +
      ICONS.wa +
      (idx ? '<sub style="font-size:.7em">' + idx + '</sub>' : '') +
      '</a>';
  });
  return h;
}

/* ---- بلوک عضو ---- */
function memberRow(m, ph, cur, key) {
  const st = cur[ph];
  const tF = ph === 'p1' ? 'time' : 'time2',
    nF = ph === 'p1' ? 'note' : 'note2',
    aF = ph === 'p1' ? 'a1' : 'a2';
  let h =
    '<div class="mem' +
    (st === 'present' || st === 'online' ? ' done' : '') +
    '">' +
    avatar(m) +
    '<b>' +
    esc(m.name) +
    '</b>' +
    callBtns(m);
  if (ph === 'p2') {
    h +=
      '<span class="badge ' +
      (ST.cls[cur.p1] || 'b-m') +
      '">تماس: ' +
      ST.lbl[cur.p1 || 'none'] +
      '</span>';
  } else
    h += '<span class="badge ' + (ST.cls[st] || 'b-m') + '">' + ST.lbl[st || 'none'] + '</span>';
  h += '</div>';
  h += '<div class="row" style="gap:4px;margin-bottom:8px">';
  STK.forEach((k, i) => {
    const hint = ph === 'p2' && k === 'present' && st !== k ? ' hint1' : '';
    h +=
      '<button class="st-btn' +
      (st === k ? ' on' + (i + 1) : hint) +
      '" data-key="' +
      key +
      '" data-mid="' +
      m.id +
      '" data-ph="' +
      ph +
      '" data-s="' +
      k +
      '">' +
      STL[i] +
      '</button>';
  });
  h += '</div>';
  if (st === 'delay')
    h +=
      '<input type="time" name="delay-time-' +
      m.id +
      '" aria-label="ساعت تأخیر ' +
      esc(m.name) +
      '" class="ex-input" data-key="' +
      key +
      '" data-mid="' +
      m.id +
      '" data-ph="' +
      ph +
      '" data-f="' +
      tF +
      '" value="' +
      fmtAttTime(cur[tF]) +
      '" style="margin-bottom:6px">';
  if (st && st !== 'present')
    h +=
      '<input name="note-' +
      m.id +
      '" aria-label="یادداشت برای ' +
      esc(m.name) +
      '" class="ex-input" placeholder="یادداشت (اختیاری)" data-key="' +
      key +
      '" data-mid="' +
      m.id +
      '" data-ph="' +
      ph +
      '" data-f="' +
      nF +
      '" value="' +
      esc(cur[nF] || '') +
      '" style="margin-bottom:6px">';
  if (st && st !== 'present')
    h +=
      '<div class="row" style="margin:-2px 0 8px;gap:6px"><button class="btn sm ghost" data-mic="1" data-key="' +
      key +
      '" data-mid="' +
      m.id +
      '" data-ph="' +
      ph +
      '" aria-label="ضبط یادداشت صوتی">🎙 صدا</button>' +
      audBtn(cur[aF], 'پخش یادداشت صوتی') +
      '</div>';
  return h;
}
const block = (m, ph, cur, key) =>
  '<div class="mblk" data-mid="' + m.id + '">' + memberRow(m, ph, cur, key) + '</div>';
function doneRow(m, key, cur, ph) {
  const st = cur[ph];
  const t = ph === 'p1' ? cur.time : cur.time2;
  const nF = ph === 'p1' ? 'note' : 'note2',
    tF = ph === 'p1' ? 'time' : 'time2';
  let extra = '';
  if (st === 'delay')
    extra +=
      '<input type="time" name="delay-time-' +
      m.id +
      '" aria-label="ساعت تأخیر ' +
      esc(m.name) +
      '" class="ex-input" data-key="' +
      key +
      '" data-mid="' +
      m.id +
      '" data-ph="' +
      ph +
      '" data-f="' +
      tF +
      '" value="' +
      fmtAttTime(cur[tF]) +
      '" style="margin:6px 0">';
  if (st && st !== 'present')
    extra +=
      '<input name="note-' +
      m.id +
      '" aria-label="یادداشت برای ' +
      esc(m.name) +
      '" class="ex-input" placeholder="دلیل یا یادداشت (اختیاری)" data-key="' +
      key +
      '" data-mid="' +
      m.id +
      '" data-ph="' +
      ph +
      '" data-f="' +
      nF +
      '" value="' +
      esc(cur[nF] || '') +
      '" style="margin:6px 0">';
  return (
    '<div class="mblk" data-mid="' +
    m.id +
    '"><div class="mem done">' +
    avatar(m) +
    '<b>' +
    esc(m.name) +
    '</b><span class="badge ' +
    (ST.cls[st] || 'b-m') +
    '" style="margin-right:auto">' +
    ST.lbl[st || 'none'] +
    (t ? ' — ' + Jalali.toFa(fmtAttTime(t)) : '') +
    '</span><button class="btn sm ghost" data-restore="1" data-mid="' +
    m.id +
    '" data-key="' +
    key +
    '" data-ph="' +
    ph +
    '" aria-label="بازگرداندن ' +
    esc(m.name) +
    '">↩️ بازگردانی</button></div>' +
    extra +
    '</div>'
  );
}
async function restoreAtt(key, mid, ph) {
  const d = Store.get(),
    cur = (d.sessions[key] || {})[mid];
  if (!cur) return;
  const previous = JSON.parse(JSON.stringify(cur));
  cur[ph] = null;
  if (ph === 'p1') {
    delete cur.time;
    delete cur.note;
    delete cur.a1;
  } else {
    delete cur.time2;
    delete cur.note2;
    delete cur.a2;
  }
  let saved = false;
  try {
    saved = await saveStoreSafe();
  } catch (err) {
    saved = false;
  }
  if (!saved) {
    d.sessions[key][mid] = previous;
    render();
    toast('⚠️ ذخیره نشد؛ وضعیت قبلی حفظ شد');
    return;
  }
  render();
  toast('↩️ ' + ((d.members.find(m => m.id === mid) || {}).name || '') + ' به لیست برگشت');
}

/* ---- نوبت ۱: تماس‌های قبلی ---- */
Pages.attend = function (el) {
  const d = Store.get();
  if (!d.members.length) {
    el.innerHTML =
      '<div class="card"><h3>📞 پیگیری تماس‌های قبل از جلسه</h3></div>' +
      emptyState('اول از تب «اعضا» اعضا را اضافه کن');
    return;
  }
  const key = sessionSel() || '',
    s = d.sessions[key] || {};
  let done = d.members.filter(m => (s[m.id] || {}).p1);
  let need = d.members.filter(m => !(s[m.id] || {}).p1);
  done = smartSortMembers(applyListFilter(filterMembersForMe(done, 'attend'), 'attend'), 'attend');
  need = smartSortMembers(applyListFilter(filterMembersForMe(need, 'attend'), 'attend'), 'attend');
  const pct = d.members.length ? Math.round((done.length / d.members.length) * 100) : 0;
  const pastKeys = [
    ...new Set([
      ...Object.keys(d.sessions || {}),
      ...Object.keys(d.fees || {}),
      ...(Array.isArray(d.homework) ? d.homework.map(x => x && x.key).filter(Boolean) : []),
    ]),
  ]
    .filter(k => k !== key && validSessionKey(k))
    .sort()
    .reverse();
  let sel =
    '<select name="session-select" aria-label="انتخاب جلسه" onchange="setSel(this.value)" style="flex:1;font-weight:700">';
  sel +=
    '<option value="' +
    key +
    '"' +
    (key === curKey() ? ' selected' : '') +
    '>' +
    (key === curKey() ? '📅 جلسه بعد: ' : 'جلسه: ') +
    (key ? Jalali.fmt(Jalali.fromKey(key)) : '—') +
    '</option>';
  for (const k of pastKeys)
    sel +=
      '<option value="' +
      k +
      '"' +
      (k === key ? ' selected' : '') +
      '>جلسه گذشته: ' +
      Jalali.fmt(Jalali.fromKey(k)) +
      '</option>';
  sel += '</select>';
  let h =
    '<div class="card"><h3>📞 پیگیری تماس‌های قبل از جلسه</h3>' +
    '<div class="row" style="margin-bottom:8px">' +
    sel +
    '</div>';
  h +=
    '<div class="progress"><i style="width:' +
    pct +
    '%"></i></div><p class="stat-line">ثبت‌شده: <b style="color:var(--p)">' +
    Jalali.toFa(done.length) +
    '</b> از ' +
    Jalali.toFa(d.members.length) +
    '</p>' +
    '<div class="row" style="margin:10px 0 6px"><button class="chip' +
    (!UI.doneTab ? ' on' : '') +
    '" style="flex:1" onclick="setDoneTab(false)">⏳ ثبت‌نشده (' +
    Jalali.toFa(need.length) +
    ')</button><button class="chip' +
    (UI.doneTab ? ' on' : '') +
    '" style="flex:1" onclick="setDoneTab(true)">✓ ثبت‌شده (' +
    Jalali.toFa(done.length) +
    ')</button></div>' +
    '<div class="row" style="margin-bottom:6px;gap:6px;flex-wrap:wrap">' +
    filterBar('جستجوی نام در لیست') +
    sortSelectHTML('مرتب‌سازی لیست حضور') +
    '</div>' +
    '<button class="btn p sm" onclick="openEntry()">🚪 نوبت ۲ پشت در</button><button class="btn g sm" onclick="reportRoundToHami(1)">📤 گزارش به حامی</button><button class="btn ghost sm" onclick="showReport(1)" aria-label="گزارش">📨</button><button class="btn ghost sm" onclick="printAttendReport()" aria-label="چاپ گزارش">🖨</button><button class="btn ghost sm" onclick="exportCSV(\'attend\',\'' +
    key +
    '\')" aria-label="خروج اکسل">📊</button><button class="btn ghost sm" onclick="memberForm()" aria-label="افزودن عضو جدید">＋ عضو</button><button class="btn ghost sm" onclick="openBatchPicker()" aria-label="انتخاب چندنفره">☑</button></div>';
  const fl = UI.filter;
  if (UI.doneTab) {
    const dl = fl ? done.filter(m => m.name.includes(fl)) : done;
    h +=
      '<div class="card">' +
      (dl.length
        ? dl.map(m => doneRow(m, key, s[m.id] || {}, 'p1')).join('')
        : '<div class="empty">هنوز چیزی ثبت نشده</div>') +
      '</div>';
  } else {
    const nl = fl ? need.filter(m => m.name.includes(fl)) : need;
    h +=
      '<div class="card">' +
      (nl.length
        ? nl.map(m => block(m, 'p1', s[m.id] || {}, key)).join('')
        : '<div class="empty">🎉 همه ثبت شده‌اند!</div>') +
      '</div>';
  }
  el.innerHTML = h;
  wireMineToggle('attend');
  wireSessionNote();
  // Initialize virtual scrolling for large member lists
  if (d.members.length > 20) {
    const memberList = el.querySelector('.card:last-child');
    if (memberList) {
      const items = memberList.querySelectorAll('.mblk');
      if (items.length > 20) {
        const container = memberList.parentElement;
        const containerHeight = container ? container.clientHeight : 0;
        const visibleCount = Math.max(1, Math.ceil(containerHeight / 60));

        // Hide items outside visible range
        items.forEach((it, i) => {
          it.style.display = i < visibleCount ? '' : 'none';
        });

        // Add scroll event to show more items on scroll
        let timeout = null;
        memberList.addEventListener(
          'scroll',
          () => {
            clearTimeout(timeout);
            timeout = setTimeout(() => {
              const scrollTop = memberList.scrollTop;
              const scrollHeight = memberList.scrollHeight - containerHeight;
              const percent = scrollHeight > 0 ? scrollTop / scrollHeight : 0;
              const startIdx = Math.max(0, Math.floor(percent * items.length));
              items.forEach((it, i) => {
                it.style.display = i >= startIdx && i < startIdx + visibleCount ? '' : 'none';
              });
            }, 100);
          },
          { passive: true }
        );
      }
    }
  }
  try {
    document.querySelectorAll('.mem[data-mid]').forEach(el => {
      el.addEventListener('click', e => {
        if (e.target.closest('button,a,input,select,textarea,label')) return;
        if (e.shiftKey || window._batchMode) {
          e.preventDefault();
          toggleBatchPick(el.getAttribute('data-mid'));
        }
      });
      el.addEventListener('contextmenu', e => {
        e.preventDefault();
        toggleBatchPick(el.getAttribute('data-mid'));
      });
      /* ارگونومی لمسی: نگه‌داشتن انگشت روی ردیف عضو = انتخاب چندنفره (هم‌ارز راست‌کلیک دسکتاپ) */
      if (window.PointerEvent) {
        let lp = null;
        el.addEventListener('pointerdown', ev => {
          if (ev.pointerType === 'mouse') return;
          lp = setTimeout(() => {
            lp = null;
            if (el.closest('button,a,input,select,textarea,label')) return;
            toggleBatchPick(el.getAttribute('data-mid'));
            if (navigator.vibrate) navigator.vibrate(20);
          }, 550);
        });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach(t =>
          el.addEventListener(t, () => {
            if (lp) {
              clearTimeout(lp);
              lp = null;
            }
          })
        );
      }
    });
  } catch (e) {}
};
function setDoneTab(v) {
  UI.doneTab = v;
  UI.filter = '';
  render();
}
window.setDoneTab = setDoneTab;
async function setSel(k) {
  const d = Store.get(),
    previous = d._lastSession;
  if (k !== '' && !validSessionKey(k)) {
    toast('⚠️ تاریخ جلسه معتبر نیست؛ انتخاب قبلی حفظ شد');
    return;
  }
  d._lastSession = k;
  let saved = false;
  try {
    saved = await saveStoreSafe();
  } catch (err) {
    saved = false;
  }
  if (!saved) {
    if (previous === undefined) delete d._lastSession;
    else d._lastSession = previous;
    toast('⚠️ انتخاب جلسه ذخیره نشد؛ انتخاب قبلی حفظ شد');
    return;
  }
  resetUI();
  render();
}
window.setSel = setSel;

/* ---- ثبت ورود ---- */
async function openEntry() {
  const d = Store.get(),
    nc = nextClass();
  if (!nc) {
    toast('⚠️ اول کلاس را در تنظیمات ثبت کنید');
    return;
  }
  /* Keep normal mobile viewport; do not force focus zoom. */
  const target = nc.t.getTime();
  const previousLast = d._lastSession,
    previousTimer = d.timer ? JSON.parse(JSON.stringify(d.timer)) : null;
  d._lastSession = Jalali.toKey(nc.date);
  if (!d.timer || d.timer.target !== target) d.timer = { target, fired: [] };
  if (!(await saveStoreSafe())) {
    if (previousLast === undefined) delete d._lastSession;
    else d._lastSession = previousLast;
    if (previousTimer) d.timer = previousTimer;
    else delete d.timer;
    toast('⚠️ نوبت شروع نشد؛ ذخیره‌سازی ناموفق بود');
    return;
  }
  route = 'entry';
  resetUI();
  UI.callOnly = true;
  pushState();
  renderEntry();
}
function renderEntry() {
  const d = Store.get();
  if (!d.timer || !d.timer.target) {
    route = 'home';
    render();
    return;
  }
  const target = d.timer.target,
    key = d._lastSession || sessionSel(),
    s = d.sessions[key] || {};
  const done = d.members.filter(m => (s[m.id] || {}).p2);
  const need = d.members.filter(m => !(s[m.id] || {}).p2);
  const el = $('#app');
  el.innerHTML =
    '<div class="entry-head"><div class="row" style="justify-content:space-between"><button class="btn sm" onclick="exitEntry()">✕ خروج</button><button class="btn sm" onclick="showReport(2)">📨 گزارش</button></div>' +
    '<div style="text-align:center;font-weight:800;margin-top:2px;opacity:.9;font-size:.92em">نوبت ۲ — پشت در کلاس</div>' +
    '<div style="text-align:center;margin:6px 0"><button class="chip" style="background:#fff;color:#1d4ed8" onclick="reportRoundToHami(2)">📤 گزارش این نوبت به حامی‌ها</button></div>' +
    '<div class="timer-sm" id="cd">--:--</div>' +
    '<div class="row" style="justify-content:center;gap:6px;flex-wrap:wrap"><button class="chip" style="background:#10b981;color:#fff;border:none" onclick="allPresent()">✅ همه حاضر شدند</button>' +
    '<button class="chip" style="background:' +
    (UI.callOnly ? '#fff' : 'rgba(255,255,255,.16)') +
    ';color:' +
    (UI.callOnly ? '#1d4ed8' : '#fff') +
    '" onclick="toggleEntryFilter()">🎯 فقط ثبت‌نشده‌ها</button></div></div>' +
    '<div class="entry-body">' +
    '<div class="row" style="margin-bottom:8px"><button class="chip' +
    (!UI.doneTab ? ' on' : '') +
    '" style="flex:1" onclick="setDoneTab(false)">⏳ ثبت‌نشده (' +
    Jalali.toFa(need.length) +
    ')</button><button class="chip' +
    (UI.doneTab ? ' on' : '') +
    '" style="flex:1" onclick="setDoneTab(true)">✓ ثبت‌شده (' +
    Jalali.toFa(done.length) +
    ')</button></div>' +
    filterBar('جستجوی نام') +
    sortSelectHTML('مرتب‌سازی لیست');
  const fl = UI.filter;
  if (UI.doneTab) {
    const dl = fl ? done.filter(m => m.name.includes(fl)) : done;
    el.innerHTML +=
      '<div class="card">' +
      (dl.length
        ? dl.map(m => doneRow(m, key, s[m.id] || {}, 'p2')).join('')
        : '<div class="empty">هنوز چیزی ثبت نشده</div>') +
      '</div>';
  } else {
    const nl = fl ? need.filter(m => m.name.includes(fl)) : need;
    el.innerHTML +=
      '<div class="card">' +
      (nl.length
        ? nl.map(m => block(m, 'p2', s[m.id] || {}, key)).join('')
        : '<div class="empty">🎉 همه حاضرند!</div>') +
      '</div>';
  }
  el.innerHTML += '</div>';
  fitEntryHeader();
  try {
    decorateHelpHints(el);
  } catch (e) {}
  tick();
  window._t && clearInterval(window._t);
  window._t = setInterval(tick, 1000);
  window._tick = tick;
  async function tick() {
    const r = target - Date.now(),
      cd = $('#cd');
    if (!cd) return;
    if (r <= 0) {
      cd.textContent = 'شروع شد! 🎬';
      window._t && clearInterval(window._t);
      return;
    }
    const mm = ~~(r / 6e4),
      ss = ~~((r % 6e4) / 1e3);
    cd.textContent = Jalali.toFa(mm) + ':' + Jalali.toFa(String(ss).padStart(2, '0'));
    const d2 = Store.get(),
      times = d2.settings.alarmTimes || [15, 8, 5, 3];
    for (const th of times)
      if (r <= th * 6e4 && !(d2.timer.fired || []).includes(th) && r > th * 6e4 - 10 * 6e4) {
        d2.timer.fired = (d2.timer.fired || []).concat(th);
        if (!(await saveStoreSafe()))
          toast('⚠️ هشدار نمایش داده می‌شود، اما ثبت آن برای این نوبت ذخیره نشد');
        showBigAlert(th);
      }
  }
}
document.addEventListener('visibilitychange', () => {
  if (route === 'entry' && !document.hidden && window._tick) window._tick();
});
function toggleEntryFilter() {
  UI.callOnly = !UI.callOnly;
  UI.filter = '';
  renderEntry();
}
function exitEntry() {
  window._t && clearInterval(window._t);
  window._tick = null;
  resetUI();
  fsOff();
  if (history.state && history.state.route) history.back();
  else {
    route = 'home';
    render();
  }
}
async function allPresent() {
  const d = Store.get(),
    key = d._lastSession || sessionSel();
  if (!key) {
    toast('⚠️ جلسه‌ای برای ثبت حضور انتخاب نشده است');
    return;
  }
  const hadSession = Object.prototype.hasOwnProperty.call(d.sessions, key);
  const before = hadSession ? JSON.parse(JSON.stringify(d.sessions[key])) : null;
  d.sessions[key] = d.sessions[key] || {};
  let n = 0;
  for (const m of d.members) {
    const cur = (d.sessions[key][m.id] = d.sessions[key][m.id] || {});
    if (!cur.p2) {
      cur.p2 = 'present';
      n++;
    }
  }
  if (!(await saveStoreSafe())) {
    if (hadSession) d.sessions[key] = before;
    else delete d.sessions[key];
    renderEntry();
    toast('⚠️ ثبت گروهی ذخیره نشد؛ وضعیت قبلی حضور حفظ شد');
    return;
  }
  renderEntry();
  celebrate('🎉 ' + Jalali.toFa(n) + ' نفر حاضر علامت خوردند!');
}
window.allPresent = allPresent;

/* ---- شهریه (سه تب) ---- */
Pages.fees = function (el) {
  if (!can('fees')) {
    el.innerHTML = '<div class="card"><div class="empty">⛔ به بخش شهریه دسترسی ندارید</div></div>';
    return;
  }
  const d = Store.get();
  const feeInfo = feeDeadlineInfo();
  if (!d.members.length) {
    el.innerHTML = emptyState('اول از تب «اعضا» اعضا را اضافه کن');
    return;
  }
  const key = curFeeKey(),
    f = d.fees[key] || {};
  const feeDeadlineText =
    feeInfo.key === key ? feeInfo.text : 'مهلت خودکار فقط برای جلسهٔ بعد محاسبه می‌شود.';
  const np = d.members.filter(m => !(f[m.id] && f[m.id].paid)).length;
  const pct = d.members.length ? Math.round(((d.members.length - np) / d.members.length) * 100) : 0;
  let unpaid = d.members.filter(m => !(f[m.id] && f[m.id].paid));
  unpaid = smartSortMembers(filterMembersForMe(unpaid, 'fee'), 'fee');
  const follow = unpaid.filter(m => !(f[m.id] || {}).fc);
  const contacted = d.members.filter(m => (f[m.id] && f[m.id].paid) || (f[m.id] || {}).fc);
  const feeKeys = [
    ...new Set(
      [
        key,
        ...Object.keys(d.fees || {}),
        ...Object.keys(d.sessions || {}),
        ...(Array.isArray(d.homework) ? d.homework.map(x => x && x.key).filter(Boolean) : []),
      ].filter(k => validSessionKey(k))
    ),
  ]
    .sort()
    .reverse();
  let feeSel =
    '<label for="feeSessionSelect">جلسهٔ مربوط به این شهریه</label><select id="feeSessionSelect" name="fee-session" aria-label="انتخاب جلسه برای شهریه" onchange="setSel(this.value)" style="width:100%;margin-bottom:8px">' +
    feeKeys
      .map(
        k =>
          '<option value="' +
          k +
          '"' +
          (k === key ? ' selected' : '') +
          '>جلسه: ' +
          Jalali.fmt(Jalali.fromKey(k)) +
          '</option>'
      )
      .join('') +
    '</select>';
  let h =
    feeSel +
    '<div class="card fee-summary"><div class="row" style="justify-content:space-between;align-items:center"><div><b>💰 خلاصه شهریه جلسه</b><div class="stat-line">جلسه: ' +
    (key ? Jalali.fmt(Jalali.fromKey(key)) : 'جلسه تنظیم نشده') +
    ' · مهلت: ' +
    esc(feeDeadlineText) +
    '</div></div><b>' +
    (np ? '⏳ ' + Jalali.toFa(np) + ' پرداخت‌نشده' : '✅ تسویه کامل') +
    '</b></div><div class="progress"><i style="width:' +
    pct +
    '%"></i></div><button class="btn g" type="button" id="btnFeeHami" style="width:100%;margin-top:8px">📤 گزارش شهریه به حامی‌ها</button></div>' +
    '<div class="row" style="margin:6px 0 8px;flex-wrap:wrap"><button class="btn sm ghost" type="button" id="btnFeeXls">⬇️ خروجی اکسل</button><button class="btn sm ghost" type="button" onclick="feeReport()">📨 مشاهده گزارش</button><button class="btn sm ghost" type="button" onclick="window.print()">🖨️ چاپ / PDF</button></div>' +
    '<div class="row" style="margin:4px 0 10px"><button class="chip' +
    (UI.feeTab === 0 ? ' on' : '') +
    '" style="flex:1" onclick="setFeeTab(0)">💰 پرداخت‌ها</button><button class="chip' +
    (UI.feeTab === 1 ? ' on' : '') +
    '" style="flex:1" onclick="setFeeTab(1)">📞 پیگیری (' +
    Jalali.toFa(follow.length) +
    ')</button><button class="chip' +
    (UI.feeTab === 2 ? ' on' : '') +
    '" style="flex:1" onclick="setFeeTab(2)">✓ انجام‌شده (' +
    Jalali.toFa(contacted.length) +
    ')</button></div>' +
    filterBar('جستجوی نام') +
    sortSelectHTML('مرتب‌سازی لیست');
  const fl = UI.filter;
  const pick = arr => (fl ? arr.filter(m => m.name.includes(fl)) : arr);
  if (UI.feeTab === 0) {
    const list = pick(d.members);
    h += '<div class="card">';
    for (const m of list) {
      const st = f[m.id];
      /* mblk: جستجوی نام در تب پرداخت‌ها هم کار می‌کند (v129) */
      h +=
        '<div class="mblk" data-mid="' +
        m.id +
        '"><div class="mem payrow" data-key="' +
        key +
        '" data-mid="' +
        m.id +
        '" role="button" aria-label="تغییر وضعیت پرداخت ' +
        esc(m.name) +
        '">' +
        avatar(m) +
        '<b>' +
        esc(m.name) +
        '</b>';
      h +=
        st && st.paid
          ? '<span class="badge b-ok" style="margin-right:auto">پرداخت شد ✅</span>'
          : '<span class="badge b-bad" style="margin-right:auto">پرداخت نشده</span>';
      h += '</div>';
      if (st && st.paid)
        h +=
          '<input name="fee-note-' +
          m.id +
          '" aria-label="یادداشت فیش ' +
          esc(m.name) +
          '" class="fee-note" data-key="' +
          key +
          '" data-mid="' +
          m.id +
          '" placeholder="یادداشت فیش (مثلاً: عکس در واتساپ)" value="' +
          esc(st.note || '') +
          '" style="margin:-4px 0 8px;font-size:.9em">';
      h += '</div>';
    }
    h += '</div>';
  } else if (UI.feeTab === 1) {
    const list = pick(follow);
    h +=
      '<div class="card">' +
      (list.length
        ? list.map(m => feeCallRow(m, key, f[m.id] || {})).join('')
        : '<div class="empty">🎉 همه پیگیری شده‌اند!</div>') +
      '</div>';
  } else {
    const list = pick(contacted);
    h +=
      '<div class="card">' +
      (list.length
        ? list.map(m => feeDoneRow(m, key, f[m.id] || {})).join('')
        : '<div class="empty">هنوز کسی پیگیری نشده</div>') +
      '</div>';
  }
  el.innerHTML = h;
  wireMineToggle('fee');
  const bfh = document.getElementById('btnFeeHami');
  if (bfh) bfh.onclick = () => reportFeesToHami();
  const bfx = document.getElementById('btnFeeXls');
  if (bfx) bfx.onclick = () => exportCSV('fees', key);
};
function feeCallRow(m, key, cur) {
  return (
    '<div class="mblk" data-mid="' +
    m.id +
    '"><div class="mem">' +
    avatar(m) +
    '<b>' +
    esc(m.name) +
    '</b>' +
    (m.phones && m.phones.filter(Boolean).length
      ? callBtns(m)
      : '<span style="margin-right:auto"></span>') +
    '<span class="badge b-bad">پرداخت نشده</span></div>' +
    '<div class="row" style="gap:4px;margin-bottom:8px">' +
    '<button class="st-btn' +
    (cur.fc === 'promised' ? ' on2' : '') +
    '" data-fst="1" data-key="' +
    key +
    '" data-mid="' +
    m.id +
    '" data-s="promised">🗣 قول داد</button>' +
    '<button class="st-btn' +
    (cur.fc === 'noanswer' ? ' on3' : '') +
    '" data-fst="1" data-key="' +
    key +
    '" data-mid="' +
    m.id +
    '" data-s="noanswer">📵 جواب نداد</button>' +
    '<button class="st-btn' +
    (cur.paid ? ' on1' : ' hint1') +
    '" data-fst="1" data-key="' +
    key +
    '" data-mid="' +
    m.id +
    '" data-s="paid">✅ پرداخت کرد</button>' +
    '</div>' +
    (cur.fc
      ? '<input name="fee-cnote-' +
        m.id +
        '" aria-label="یادداشت پیگیری ' +
        esc(m.name) +
        '" class="fee-note" data-key="' +
        key +
        '" data-mid="' +
        m.id +
        '" placeholder="یادداشت (اختیاری)" value="' +
        esc(cur.note || '') +
        '" style="margin-bottom:6px">'
      : '') +
    '</div>'
  );
}
function feeDoneRow(m, key, cur) {
  const lbl = cur.paid
    ? 'پرداخت شد ✅'
    : cur.fc === 'promised'
      ? '🗣 قول داده'
      : cur.fc === 'noanswer'
        ? '📵 بی‌پاسخ'
        : '💬 پیگیری شده';
  return (
    '<div class="mblk" data-mid="' +
    m.id +
    '"><div class="mem done">' +
    avatar(m) +
    '<b>' +
    esc(m.name) +
    '</b><span class="badge ' +
    (cur.paid ? 'b-ok' : 'b-m') +
    '" style="margin-right:auto">' +
    lbl +
    '</span><button class="btn sm ghost" data-restorefee="1" data-key="' +
    key +
    '" data-mid="' +
    m.id +
    '" aria-label="بازگرداندن ' +
    esc(m.name) +
    '">↩️ بازگردانی</button></div></div>'
  );
}
function setFeeTab(v) {
  UI.feeTab = v;
  UI.filter = '';
  render();
}
async function feeStatus(key, mid, st) {
  const d = Store.get(),
    hadBucket = Object.prototype.hasOwnProperty.call(d.fees, key),
    hadRecord = hadBucket && Object.prototype.hasOwnProperty.call(d.fees[key], mid),
    previous = hadRecord ? JSON.parse(JSON.stringify(d.fees[key][mid])) : null,
    previousLast = d._lastFee;
  d.fees[key] = d.fees[key] || {};
  const cur = (d.fees[key][mid] = d.fees[key][mid] || {});
  if (cur.fc === st && st !== 'paid') cur.fc = null;
  else {
    cur.fc = st;
    if (st === 'paid' && !cur.paid) {
      cur.paid = true;
      cur.date = Jalali.toKey(Jalali.today());
    }
  }
  d._lastFee = key;
  let saved = false;
  try {
    saved = await saveStoreSafe();
  } catch (err) {
    saved = false;
  }
  if (!saved) {
    if (hadRecord) d.fees[key][mid] = previous;
    else delete d.fees[key][mid];
    if (!hadBucket) delete d.fees[key];
    if (previousLast === undefined) delete d._lastFee;
    else d._lastFee = previousLast;
    render();
    toast('⚠️ پیگیری شهریه ذخیره نشد؛ اطلاعات قبلی حفظ شد');
    return;
  }
  const y = window.scrollY;
  render();
  window.scrollTo(0, y);
  if (d.members.length && d.members.every(m => (d.fees[key][m.id] || {}).paid))
    celebrate('🎉 شهریه این جلسه کامل شد!');
}
async function restoreFee(key, mid) {
  const d = Store.get(),
    cur = (d.fees[key] || {})[mid];
  if (!cur) return;
  const previous = JSON.parse(JSON.stringify(cur));
  cur.fc = null;
  let saved = false;
  try {
    saved = await saveStoreSafe();
  } catch (err) {
    saved = false;
  }
  if (!saved) {
    d.fees[key][mid] = previous;
    render();
    toast('⚠️ ذخیره نشد؛ وضعیت قبلی حفظ شد');
    return;
  }
  render();
}
window.setFeeTab = setFeeTab;

/* ---- تکالیف (دو تب + جستجو + صدا + ویرایش) ---- */
Pages.homework = function (el) {
  /* sectioned */ const d = Store.get();
  let h =
    '<div class="row" style="margin-bottom:10px"><button class="chip' +
    (!UI.doneTab ? ' on' : '') +
    '" style="flex:1" onclick="setDoneTab(false)">➕ تکلیف جدید</button><button class="chip' +
    (UI.doneTab ? ' on' : '') +
    '" style="flex:1" onclick="setDoneTab(true)">📚 آرشیو (' +
    Jalali.toFa(d.homework.length) +
    ')</button></div>';
  if (!UI.doneTab) {
    h +=
      '<div class="card"><h3>📚 تکلیف جدید</h3><label>جلسه (تاریخ)</label>' +
      '<input id="hwDate" name="hw-date" readonly placeholder="انتخاب تاریخ" value="' +
      (sessionSel()
        ? Jalali.fmt(Jalali.fromKey(sessionSel()))
        : nextClass()
          ? Jalali.fmt(nextClass().date)
          : '') +
      '" data-key="' +
      (sessionSel() || '') +
      '" onclick="pickHWDate()" style="cursor:pointer">' +
      '<label>متن تکلیف</label><textarea id="hwText" name="hw-text" placeholder="تکلیف این هفته را بنویسید…"></textarea>' +
      '<div class="row hw-audio-actions" style="margin-top:8px">' +
      speechBtn('hwText') +
      '<button type="button" class="btn sm ghost" id="hwMic" aria-label="ضبط یادداشت صوتی">🎙 ضبط صدا</button><span id="hwV"></span></div>' +
      '<div class="row" style="margin-top:10px"><button class="btn p" style="flex:1" onclick="saveHW()">💾 ذخیره</button></div></div>';
  } else {
    h += filterBar('جستجوی تکالیف');
    const list = d.homework
      .filter(w => !UI.filter || String((w && w.text) || '').includes(UI.filter))
      .sort((a, b) => String((b && b.key) || '').localeCompare(String((a && a.key) || '')));
    h += list.length
      ? list.map(hwItem).join('')
      : '<div class="card"><div class="empty">موردی یافت نشد</div></div>';
  }
  el.innerHTML = h;
  const mic = document.getElementById('hwMic');
  if (mic) {
    const upd = () => {
      document.getElementById('hwV').innerHTML = audBtn(window._hwA, 'پخش');
      const p = document.querySelector('#hwV [data-aud]');
      if (p) p.onclick = () => playAud(window._hwA);
    };
    mic.onclick = () =>
      recordVoice(res => {
        window._hwA = res;
        upd();
      }, window._hwA);
    upd();
  }
};
function hwItem(hw) {
  const hasKey = !!(hw && hw.key && validSessionKey(hw.key));
  const dateLabel = hasKey ? Jalali.fmt(Jalali.fromKey(hw.key)) : 'بدون تاریخ جلسه';
  return (
    '<div class="card"><div class="row" style="justify-content:space-between"><b style="color:var(--p)">' +
    dateLabel +
    '</b><span class="noprint row" style="gap:6px">' +
    audBtn(hw.audio, 'پخش تکلیف') +
    '<button class="btn sm ghost" onclick="copyHW(\'' +
    hw.id +
    '\')" aria-label="ارسال">📤</button>' +
    '<button class="btn sm ghost" onclick="hwEdit(\'' +
    hw.id +
    '\')" aria-label="ویرایش">✏️</button>' +
    '<button class="btn sm ghost" onclick="delHW(\'' +
    hw.id +
    '\')" aria-label="حذف">🗑</button></span></div>' +
    '<p style="white-space:pre-wrap;margin:8px 0 0">' +
    esc(hw.text) +
    '</p></div>'
  );
}
function hwEdit(id) {
  const d = Store.get();
  const hw = d.homework.find(x => x.id === id);
  if (!hw) return;
  const o = modal(
    "<h3 style='font-weight:800'>✏️ ویرایش تکلیف</h3><label>متن</label><textarea id='heT' style='min-height:120px'>" +
      esc(hw.text) +
      "</textarea><div class='row' style='margin-top:12px'><button class='btn p' style='flex:1' id='heOk'>💾 ذخیره</button><button class='btn ghost' id='heCl'>انصراف</button></div>"
  );
  document.getElementById('heCl').onclick = () => o.remove();
  document.getElementById('heOk').onclick = async () => {
    const t = document.getElementById('heT').value.trim();
    if (!t) {
      toast('⚠️ متن خالی است');
      return;
    }
    const previous = hw.text;
    hw.text = t;
    if (!(await saveStoreSafe())) {
      hw.text = previous;
      render();
      toast('⚠️ ویرایش ذخیره نشد؛ متن قبلی حفظ شد');
      return;
    }
    o.remove();
    render();
    toast('✅ ویرایش شد');
  };
}
window.hwEdit = hwEdit;

/* ---- وظایف (تقسیم‌بندی کارهای جلسه بین اعضا) ---- */
Pages.tasks = function (el) {
  const d = Store.get();
  if (!d.members.length) {
    el.innerHTML =
      '<div class="card"><h3>🧩 تقسیم‌بندی وظایف</h3></div>' +
      emptyState('اول از تب «اعضا» اعضا را اضافه کن');
    return;
  }
  const key = sessionSel() || '';
  const all = d.tasks || [];
  const sessionTasks = all.filter(t => t.key === key);
  const generalTasks = all.filter(t => !t.key);
  const open = all.filter(t => !t.done).length;
  let h =
    '<div class="card"><h3>🧩 تقسیم‌بندی وظایف</h3>' +
    '<p class="stat-line">جلسه: <b>' +
    (key ? Jalali.fmt(Jalali.fromKey(key)) : '—') +
    '</b> · وظایف باز: <b>' +
    Jalali.toFa(open) +
    '</b> از ' +
    Jalali.toFa(all.length) +
    '</p>' +
    '<label>عنوان وظیفه</label><input id="tkTitle" name="task-title" placeholder="مثلاً: خرید میان‌وعده / چیدمان صندلی‌ها" aria-label="عنوان وظیفه">' +
    '<label>مسئول (اختیاری — بعداً هم می‌توانید تقسیم کنید)</label><select id="tkWho" name="task-assignee" aria-label="مسئول وظیفه"><option value="">— بدون مسئول —</option>' +
    d.members.map(m => '<option value="' + m.id + '">' + esc(m.name) + '</option>').join('') +
    '</select>' +
    '<div class="row" style="margin-top:10px;gap:6px;flex-wrap:wrap"><button class="btn p sm" onclick="addTask()">＋ افزودن وظیفه</button><button class="btn g sm" onclick="autoSplitSessionTasks()">⚖ تقسیم خودکار بین اعضا</button><button class="btn ghost sm" onclick="clearDoneTasks()">🧹 پاک‌کردن انجام‌شده‌ها</button></div></div>';
  const row = t => {
    const mm = t.mid ? d.members.find(x => x.id === t.mid) : null;
    return (
      '<div class="mblk" data-tid="' +
      t.id +
      '"><div class="mem' +
      (t.done ? ' done' : '') +
      '">' +
      '<input type="checkbox" name="task-done-' +
      t.id +
      '" ' +
      (t.done ? 'checked' : '') +
      ' onchange="toggleTaskDone(\'' +
      t.id +
      '\')" aria-label="انجام شد: ' +
      esc(t.title) +
      '" style="width:auto;min-height:0;flex:none">' +
      '<b style="flex:1;' +
      (t.done ? 'text-decoration:line-through;opacity:.6' : '') +
      '">' +
      esc(t.title) +
      '</b>' +
      (t.key
        ? '<span class="mem-muted">📅 ' + Jalali.toFa(Jalali.fmt(Jalali.fromKey(t.key))) + '</span>'
        : '') +
      '<select onchange="setTaskAssignee(\'' +
      t.id +
      '\',this.value)" aria-label="مسئول وظیفه: ' +
      esc(t.title) +
      '" style="min-width:110px"><option value="">— مسئول —</option>' +
      d.members
        .map(
          x =>
            '<option value="' +
            x.id +
            '"' +
            (t.mid === x.id ? ' selected' : '') +
            '>' +
            esc(x.name) +
            '</option>'
        )
        .join('') +
      '</select>' +
      '<button class="btn sm ghost ico-btn" onclick="delTask(\'' +
      t.id +
      '\')" aria-label="حذف وظیفه">🗑</button></div>' +
      (mm ? '<div class="row" style="margin-top:4px;gap:4px">' + callBtns(mm) + '</div>' : '') +
      '</div>'
    );
  };
  /* v129: وظایف به‌تفکیک مسئول — هر نفر با آواتار و شمار باز/کل؛ بدون مسئول بخش خودش را دارد */
  const taskGroupHTML = (tasks, emptyMsg) => {
    if (!tasks.length) return '<div class="empty">' + emptyMsg + '</div>';
    const byMember = new Map();
    const none = [];
    tasks.forEach(t => {
      if (t.mid) byMember.set(t.mid, (byMember.get(t.mid) || []).concat([t]));
      else none.push(t);
    });
    let out = '';
    d.members.forEach(m => {
      const list = byMember.get(m.id);
      if (!list) return;
      byMember.delete(m.id);
      const openN = list.filter(t => !t.done).length;
      out +=
        '<div class="task-person">' +
        avatar(m) +
        '<b style="flex:1;min-width:0">' +
        esc(m.name) +
        '</b>' +
        '<span class="tp-count' +
        (openN ? ' tp-open' : '') +
        '">' +
        (openN ? Jalali.toFa(openN) + ' باز از ' + Jalali.toFa(list.length) : 'انجام شد ✓') +
        '</span></div>' +
        list.map(row).join('');
    });
    byMember.forEach(list => {
      none.push.apply(none, list);
    }); /* مسئول حذف‌شده → بدون مسئول */
    if (none.length) {
      out +=
        '<div class="task-person"><span class="tp-avatar" aria-hidden="true">؟</span><b style="flex:1;min-width:0">بدون مسئول</b><span class="tp-count tp-open">' +
        Jalali.toFa(none.filter(t => !t.done).length) +
        ' باز از ' +
        Jalali.toFa(none.length) +
        '</span></div>' +
        none.map(row).join('');
    }
    return out;
  };
  h +=
    '<div class="sec-label">وظایف این جلسه (' +
    Jalali.toFa(sessionTasks.length) +
    ')</div><div class="card">' +
    taskGroupHTML(sessionTasks, 'برای این جلسه وظیفه‌ای نیست') +
    '</div>';
  h +=
    '<div class="sec-label">وظایف عمومی (' +
    Jalali.toFa(generalTasks.length) +
    ')</div><div class="card">' +
    taskGroupHTML(generalTasks, 'وظیفه عمومی ثبت نشده') +
    '</div>';
  el.innerHTML = h;
};
async function addTask() {
  if (!requirePerm('edit', 'اجازه افزودن وظیفه ندارید')) return;
  const d = Store.get();
  const box = document.getElementById('tkTitle');
  const title = ((box && box.value) || '').trim();
  if (!title) {
    toast('⚠️ عنوان وظیفه را بنویسید');
    return;
  }
  const whoEl = document.getElementById('tkWho');
  const t = {
    id: Store.uid(),
    title,
    mid: (whoEl && whoEl.value) || '',
    key: sessionSel() || '',
    done: false,
    by: (currentUser() || {}).name || '',
    at: Date.now(),
  };
  d.tasks = d.tasks || [];
  d.tasks.push(t);
  if (!(await saveStoreSafe())) {
    d.tasks.pop();
    render();
    toast('⚠️ ذخیره وظیفه ناموفق بود');
    return;
  }
  render();
  toast('✅ وظیفه اضافه شد');
}
async function delTask(id) {
  if (!requirePerm('delete', 'اجازه حذف ندارید')) return;
  const d = Store.get();
  d.tasks = d.tasks || [];
  const i = d.tasks.findIndex(t => t.id === id);
  if (i < 0) return;
  const removed = d.tasks.splice(i, 1)[0];
  if (!(await saveStoreSafe())) {
    d.tasks.splice(i, 0, removed);
    render();
    toast('⚠️ حذف وظیفه ذخیره نشد');
    return;
  }
  render();
  toast('🗑 وظیفه حذف شد');
}
async function toggleTaskDone(id) {
  const d = Store.get();
  d.tasks = d.tasks || [];
  const t = d.tasks.find(x => x.id === id);
  if (!t) return;
  const prev = t.done;
  t.done = !t.done;
  if (!(await saveStoreSafe())) {
    t.done = prev;
    render();
    toast('⚠️ ذخیره نشد؛ وضعیت قبلی حفظ شد');
    return;
  }
  render();
}
async function setTaskAssignee(id, mid) {
  const d = Store.get();
  d.tasks = d.tasks || [];
  const t = d.tasks.find(x => x.id === id);
  if (!t) return;
  const prev = t.mid;
  t.mid = mid || '';
  if (!(await saveStoreSafe())) {
    t.mid = prev;
    render();
    toast('⚠️ ذخیره نشد؛ مسئول قبلی حفظ شد');
    return;
  }
  render();
}
async function autoSplitSessionTasks() {
  if (!requirePerm('edit', 'اجازه تقسیم وظایف ندارید')) return;
  const d = Store.get();
  d.tasks = d.tasks || [];
  const key = sessionSel() || '';
  const open = d.tasks.filter(t => t.key === key && !t.done);
  if (!open.length) {
    toast('⚠️ وظیفه بازی برای این جلسه نیست — اول وظیفه اضافه کنید');
    return;
  }
  const members = d.members.slice();
  if (!members.length) return;
  const snapshot = d.tasks.map(t => ({ id: t.id, mid: t.mid }));
  let n = 0;
  open.forEach(t => {
    if (!t.mid) {
      t.mid = members[n % members.length].id;
      n++;
    }
  });
  if (!n) {
    toast('• همه وظایف این جلسه مسئول دارند');
    return;
  }
  if (!(await saveStoreSafe())) {
    snapshot.forEach(s => {
      const t = d.tasks.find(x => x.id === s.id);
      if (t) t.mid = s.mid;
    });
    render();
    toast('⚠️ تقسیم ذخیره نشد');
    return;
  }
  try {
    logActivity('تقسیم خودکار وظایف جلسه');
  } catch (e) {}
  render();
  toast('⚖ ' + Jalali.toFa(n) + ' وظیفه بین اعضا تقسیم شد');
}
async function clearDoneTasks() {
  if (!requirePerm('delete', 'اجازه حذف ندارید')) return;
  const d = Store.get();
  d.tasks = d.tasks || [];
  const before = d.tasks.length;
  const kept = d.tasks.filter(t => !t.done);
  if (kept.length === before) {
    toast('• وظیفه انجام‌شده‌ای نیست');
    return;
  }
  const prev = d.tasks;
  d.tasks = kept;
  if (!(await saveStoreSafe())) {
    d.tasks = prev;
    render();
    toast('⚠️ ذخیره نشد؛ لیست قبلی حفظ شد');
    return;
  }
  render();
  toast('🧹 وظایف انجام‌شده پاک شد');
}
function pendingTasksCount() {
  try {
    const d = Store.get();
    return (d.tasks || []).filter(t => !t.done).length;
  } catch (e) {
    return 0;
  }
}
function pendingHomeworkCount() {
  try {
    const d = Store.get();
    const key =
      typeof sessionSel === 'function'
        ? sessionSel() || (typeof curKey === 'function' ? curKey() : null)
        : typeof curKey === 'function'
          ? curKey()
          : null;
    const list = Array.isArray(d.homework) ? d.homework : [];
    if (key) return list.filter(h => h && h.key === key).length;
    return list.length;
  } catch (e) {
    return 0;
  }
}
window.addTask = addTask;
window.delTask = delTask;
window.toggleTaskDone = toggleTaskDone;
window.setTaskAssignee = setTaskAssignee;
window.autoSplitSessionTasks = autoSplitSessionTasks;
window.clearDoneTasks = clearDoneTasks;
window.pendingTasksCount = pendingTasksCount;
window.pendingHomeworkCount = pendingHomeworkCount;

/* ---- اعضا ---- */
Pages.members = function (el) {
  el.innerHTML =
    '<div class="card hero members-hero"><div class="members-hero-title"><h3>👥 اعضا</h3><button type="button" class="members-help-btn" onclick="showMembersHelp()" aria-label="راهنمای صفحه اعضا" title="راهنمای صفحه اعضا">?</button></div></div>' +
    '<div class="card"><div class="sec-label">جستجو و افزودن</div><div class="row"><input type="search" enterkeyhint="search" id="mSearch" name="member-search" aria-label="جستجوی نام عضو" placeholder="🔍 جستجوی نام…" oninput="renderMembers(this.value)" style="flex:1"><button class="btn p" onclick="memberForm()" aria-label="افزودن عضو جدید">＋</button></div>' +
    '<div class="row" style="margin-top:8px;gap:6px;flex-wrap:wrap"><button class="btn ghost sm" onclick="exportMembersCSV()">📊 خروجی کامل</button><button class="btn ghost sm" onclick="document.getElementById(\'mimp\').click()">⬆️ ورود</button><input type="file" id="mimp" class="sr" accept=".csv,text/csv" onchange="importMembersCSV(this)">' +
    sortSelectHTML(
      'مرتب‌سازی اعضا',
      "memberSortMode=this.value;renderMembers(document.getElementById('mSearch').value)"
    ) +
    '</div>' +
    '<div class="role-legend">' +
    '<span class="role-ico" title="پیگیری حضور">📞</span><span class="leg">حضور</span>' +
    '<span class="role-ico" title="شهریه">💰</span><span class="leg">شهریه</span>' +
    '<span class="role-ico" title="تکالیف">📋</span><span class="leg">تکلیف</span>' +
    '<span class="role-ico" title="حامی">🤝</span><span class="leg">حامی</span>' +
    '</div></div><div class="sec-label">فهرست اعضا</div><div id="mList"></div>';
  renderMembers('');
  /* Persistent add action stays available after saving each member. */
  if (!document.getElementById('mct-add-member-bar')) {
    const addBar = document.createElement('div');
    addBar.id = 'mct-add-member-bar';
    addBar.className = 'members-add-bar';
    addBar.innerHTML =
      '<button type="button" class="btn p" onclick="memberForm()">＋ ثبت عضو جدید</button>';
    el.appendChild(addBar);
  }
};

/* ---- تنظیمات ---- */
Pages.settings = function (el) {
  if (!can('settings')) {
    el.innerHTML =
      '<div class="card"><p>فقط مدیر به تنظیمات دسترسی دارد.</p><button class="btn ghost" onclick="logoutUser()">خروج</button></div>';
    return;
  }
  const d = Store.get(),
    DAYS = Jalali.DN,
    st = d.settings;
  const cls = d.classes
    .map(
      (c, i) =>
        '<div class="mem"><div class="stat-ico">🗓</div><b>' +
        DAYS[c.dow] +
        ' — ' +
        Jalali.toFa(c.start) +
        ' تا ' +
        Jalali.toFa(c.end) +
        '</b><button class="btn sm d" style="margin-right:auto" onclick="delClass(' +
        i +
        ')">حذف</button></div>'
    )
    .join('');
  const extras = (d.extra || [])
    .map(
      (ex, i) =>
        '<div class="mem"><div class="stat-ico">📅</div><b>' +
        Jalali.fmt(Jalali.fromKey(ex.key)) +
        ' — ' +
        Jalali.toFa(ex.start) +
        ' تا ' +
        Jalali.toFa(ex.end) +
        '</b><button class="btn sm d" style="margin-right:auto" onclick="delExtra(' +
        i +
        ')">حذف</button></div>'
    )
    .join('');
  const COLORS = [
    ['blue', 'آبی', '#2563eb'],
    ['teal', 'فیروزه‌ای', '#0d9488'],
    ['purple', 'بنفش', '#7c3aed'],
    ['warm', 'گرم', '#ea580c'],
  ];
  const sz = JSON.stringify(d).length / 1024;
  el.innerHTML =
    '<div class="card"><h3>🗓 کلاس‌های هفتگی</h3>' +
    (cls || '<p class="stat-line">کلاسی ثبت نشده</p>') +
    '<div class="class-calendar-fields"><label for="cDate">تاریخ شروع کلاس</label><input type="text" id="cDate" aria-label="تاریخ شروع کلاس شمسی" placeholder="انتخاب تاریخ شمسی" readonly onclick="pickClassDate(\'cDate\')"><label for="cEndDate">تاریخ پایان (اختیاری)</label><input type="text" id="cEndDate" aria-label="تاریخ پایان کلاس شمسی" placeholder="انتخاب تاریخ شمسی (اختیاری)" readonly onclick="pickClassDate(\'cEndDate\')"></div><div class="row" style="margin-top:10px"><select id="cDow" style="flex:1.2" aria-label="روز هفته">' +
    DAYS.map((n, i) => '<option value="' + i + '">' + n + '</option>').join('') +
    '</select><input type="time" id="cS" name="class-start" aria-label="ساعت شروع" value="19:00" style="flex:1"><input type="time" id="cE" name="class-end" aria-label="ساعت پایان" value="21:00" style="flex:1"><button class="btn p sm" onclick="addClass()" aria-label="افزودن کلاس">＋</button></div></div>' +
    '<div class="card"><h3>📅 جلسات خاص (جبرانی / تعطیلات)</h3>' +
    (extras || '<p class="stat-line">جلسه خاصی ثبت نشده</p>') +
    '<div class="row" style="margin-top:8px"><button class="btn p sm" style="flex:1" onclick="addExtra()">➕ جلسه با تاریخ مشخص</button></div></div>' +
    '<div class="card"><h3>🎨 رنگ برنامه</h3><div class="row">' +
    COLORS.map(
      c =>
        '<button class="swatch' +
        (st.color === c[0] ? ' on' : '') +
        '" style="background:linear-gradient(135deg,' +
        c[2] +
        ',#fff3)" onclick="setColor(\'' +
        c[0] +
        '\')" aria-label="رنگ ' +
        c[1] +
        '"></button>'
    ).join('') +
    '</div>' +
    '<p class="stat-line" style="margin:8px 0 0">' +
    ({
      blue: 'آبی — آرام و رسمی',
      teal: 'فیروزه‌ای — تازه و شاداب',
      purple: 'بنفش — مدرن',
      warm: 'گرم — صمیمی',
    }[st.color] || '') +
    '</p></div>' +
    '<div class="card"><h3>⏰ تایمر ثبت ورود</h3><label>لحظه‌های یادآوری (دقیقه، با کاما)</label>' +
    '<input id="alarmIn" name="alarm-times" value="' +
    st.alarmTimes.join(',') +
    '" dir="ltr" inputmode="numeric" aria-label="لحظه‌های یادآوری">' +
    '<div class="row" style="margin-top:8px"><button class="chip' +
    (st.sound ? ' on' : '') +
    '" onclick="toggleSound()">' +
    (st.sound ? '🔔 صدا روشن' : '🔕 صدا خاموش') +
    '</button><span class="stat-line">ویبره همیشه فعال است</span></div></div>' +
    '<div class="card"><h3>🎨 نمایش</h3><label>تم</label><div class="row"><button class="btn sm ' +
    (theme() === 'dark' ? 'p' : 'ghost') +
    '" onclick="setTheme(\'dark\')">🌙 تیره</button><button class="btn sm ' +
    (theme() === 'light' ? 'p' : 'ghost') +
    '" onclick="setTheme(\'light\')">☀️ روشن</button></div>' +
    '<label>اندازه متن</label><div class="row">' +
    [
      ['s', 'کوچک'],
      ['m', 'متوسط'],
      ['l', 'بزرگ'],
    ]
      .map(
        f =>
          '<button class="btn sm ' +
          (st.fs === f[0] ? 'p' : 'ghost') +
          '" onclick="setFS(\'' +
          f[0] +
          '\')">' +
          f[1] +
          '</button>'
      )
      .join('') +
    '</div></div>' +
    '<div class="card"><h3>💾 پشتیبان و همگام‌سازی</h3><div class="focus-banner" style="margin:0 0 10px">⚠️ داده‌ها فقط در همین مرورگر است!</div></div>' +
    '<div class="card"><h3>🏫 نام کلاس</h3><input id="classNameIn" value="' +
    esc(st.className || 'کلاس من') +
    '" placeholder="مثلاً کلاس ریاضی" onchange="setClassName(this.value)" aria-label="نام کلاس"></div>' +
    '<div class="card"><h3>👥 گروه‌ها</h3><div id="grpList" class="row" style="flex-wrap:wrap;gap:6px;margin-bottom:8px"></div><button class="btn sm ghost" onclick="addGroup()">＋ گروه جدید</button></div>' +
    '<div class="card" id="storCard"><h3>💾 فضای ذخیره‌سازی</h3><div id="storBody"></div></div>' +
    '<div class="card"><h3>🔔 هوشمندسازی</h3><div class="row" style="flex-wrap:wrap;gap:8px"><button class="btn sm ghost" onclick="enableNotifs()">🔔 اعلان کلاس</button><button class="btn sm ghost" onclick="togglePrivacyMode()">🔒 حریم خصوصی</button><button class="btn sm ghost" onclick="editTemplates()">📝 الگوهای پیام</button><button class="btn sm ghost" onclick="toggleAutoTheme()">🌓 تم خودکار</button><button class="btn sm ghost" onclick="toggleA11y()">♿ دسترسی‌پذیری</button><button class="btn sm ghost" onclick="toggleOled()">⬛ OLED</button><button class="btn sm ghost" onclick="openCommandPalette()">⌘ دستورات</button><button class="btn sm ghost" onclick="performUndo()">↩ بازگشت</button><button class="btn sm ghost" onclick="handoffPackage()">📦 تحویل شیفت</button><button class="btn sm ghost" onclick="compactSyncExport()">🔗 همگام فشرده</button><button class="btn sm ghost" onclick="communicationHub()">📡 ارتباطات</button><button class="btn sm ghost" onclick="copyPrevSession()">📋 کپی جلسه قبل</button><button class="btn sm ghost" onclick="transferMyTasks()">🔄 انتقال وظایف</button><button class="btn sm ghost" onclick="toggleFocusMode()">🎯 تمرکز پشت‌در</button><button class="btn sm ghost" onclick="shareStoryCard()">📸 کارت استوری</button><button class="btn sm ghost" onclick="exportICS()">📅 خروجی تقویم</button><button class="btn sm ghost" onclick="shareClassCode()">📲 اشتراک QR</button><button class="btn sm ghost" onclick="showInsights()">✨ بینش</button></div><p class="stat-line" style="margin-top:8px">اعلان ۱۵ دقیقه قبل از کلاس · تقویم ICS · اشتراک برنامه</p></div>' +
    '<div class="card"><h3>👥 کاربران و دسترسی</h3><p class="role-hint">استفاده مشترک: برای هر نفر کاربر و رمز جدا بسازید.</p><div class="toggle-row"><span>ورود با رمز اجباری</span><button type="button" class="sw ' +
    (st.requireLogin ? 'on' : '') +
    '" id="swLogin"></button></div><div class="toggle-row"><span>تأیید قبل از کارهای مهم</span><button type="button" class="sw ' +
    (st.quickConfirm !== false ? 'on' : '') +
    '" id="swConfirm"></button></div>' +
    (can('settings')
      ? '<div class="user-bulk-controls"><label for="userFilter">نمایش کاربران</label><select id="userFilter" class="user-filter"><option value="all">همه</option><option value="active">فعال</option><option value="inactive">غیرفعال</option></select><label class="user-select-all-label"><input type="checkbox" id="userSelectAll"> انتخاب همهٔ موارد قابل مشاهده</label><div id="userBatchBar" class="user-batch-bar" hidden><span id="userBatchCount">۰ انتخاب</span><select id="userBatchCapability" aria-label="قابلیت موردنظر">' +
          Object.keys(ROLE_PERMS.admin).map(permission => '<option value="' + esc(permission) + '">' + esc(permission) + '</option>').join('') +
          '</select><button type="button" class="btn sm d" id="userBatchDeactivate">غیرفعال‌سازی</button><button type="button" class="btn sm p" id="userBatchRestore">بازیابی</button><button type="button" class="btn sm ghost" id="userBatchGrant">اعطای مجوز افزوده</button><button type="button" class="btn sm ghost" id="userBatchRevoke">لغو مجوز افزوده</button><button type="button" class="btn sm ghost" id="userBatchClear">پاک‌کردن انتخاب</button></div></div>'
      : '') +
    '<div id="userList" style="margin-top:8px"></div><button class="btn sm p" style="margin-top:8px" id="btnAddUser">＋ کاربر جدید</button> <button class="btn sm ghost" style="margin-top:8px" id="btnLogout">خروج</button></div>' +
    (currentUser() && currentUser().role === 'admin' && currentUser().status !== 'inactive'
      ? '<div class="card" id="adminAuditCard"><h3>🛡 سوابق مدیریتی</h3><p class="role-hint">فقط مدیر فعال می‌تواند این سوابق را مشاهده کند.</p><div id="adminAuditList"></div></div>'
      : '') +
    '<div class="card"><h3>💾 پشتیبان و بازیابی</h3><div class="row"><button class="btn p" style="flex:1" onclick="backup()">⬇️ پشتیبان</button><button class="btn ghost" style="flex:1" onclick="document.getElementById(\'rf\').click()">⬆️ بازیابی</button><input type="file" id="rf" class="sr" accept=".json" onchange="restore(this)"></div>' +
    '<button class="btn g" style="width:100%;margin-top:8px" onclick="shareBackup()">📤 ارسال داده برای همگام‌سازی</button></div>' +
    '<div class="card"><h3>ℹ️ درباره</h3><p class="stat-line">My-Class-Track — نسخه ۱۲۹ (بازبینی کامل، رفع اشکال و بهبود کاربردپذیری) — کاملاً آفلاین<br>حجم داده: ' +
    Jalali.toFa(~~sz) +
    ' کیلوبایت از ~۵ مگابایت</p>' +
    '<button class="btn d" style="width:100%" onclick="wipeAll()">🗑 پاک کردن همه داده‌ها</button></div>';

  /* Settings are presented as a compact shortcut hub; the original controls remain available in their category. */
  const settingsGroups = [
    {
      id: 'calendar',
      title: 'برنامه و تقویم',
      icon: '▦',
      desc: 'کلاس‌های هفتگی و جلسات تاریخ‌دار',
    },
    { id: 'appearance', title: 'ظاهر و رنگ', icon: '◐', desc: 'تم، رنگ و اندازه نوشته' },
    { id: 'reminders', title: 'یادآوری‌ها', icon: '◷', desc: 'تایمر، صدا و اعلان‌ها' },
    { id: 'people', title: 'کلاس و کاربران', icon: '♙', desc: 'نام کلاس، گروه‌ها و دسترسی' },
    { id: 'data', title: 'داده و پشتیبان', icon: '▤', desc: 'ذخیره، بازیابی و فضای داده' },
    { id: 'tools', title: 'ابزارهای تکمیلی', icon: '⚙', desc: 'حریم خصوصی و ابزارهای کمکی' },
  ];
  el.insertAdjacentHTML(
    'afterbegin',
    '<section class="settings-hub" id="settingsHome"><div class="settings-hub-head"><b>تنظیمات</b><span>یک بخش را انتخاب کنید</span></div><div class="settings-shortcut-grid">' +
      settingsGroups
        .map(
          g =>
            '<button type="button" class="settings-shortcut" data-settings-group="' +
            g.id +
            '"><span class="settings-shortcut-icon" aria-hidden="true">' +
            g.icon +
            '</span><b>' +
            g.title +
            '</b><small>' +
            g.desc +
            '</small><span class="settings-shortcut-arrow" aria-hidden="true">‹</span></button>'
        )
        .join('') +
      '</div></section><div id="settingsPanelHead" class="settings-panel-head" hidden><button type="button" class="btn sm ghost" id="settingsBack">→ بازگشت به تنظیمات</button><b id="settingsPanelTitle"></b></div>'
  );
  const settingsCards = [...el.querySelectorAll('.card')];
  function settingsGroup(card) {
    const title = (card.querySelector('h3')?.textContent || '').trim();
    if (title.includes('کلاس‌های هفتگی') || title.includes('جلسات خاص')) return 'calendar';
    if (title.includes('رنگ برنامه') || title.includes('نمایش')) return 'appearance';
    if (title.includes('تایمر ثبت ورود')) return 'reminders';
    if (title.includes('هوشمندسازی')) return 'tools';
    if (
      title.includes('نام کلاس') ||
      title.includes('گروه‌ها') ||
      title.includes('کاربران و دسترسی')
    )
      return 'people';
    if (
      title.includes('فضای ذخیره‌سازی') ||
      title.includes('پشتیبان و بازیابی') ||
      title.includes('پشتیبان و همگام‌سازی') ||
      title.includes('درباره')
    )
      return 'data';
    return 'tools';
  }
  settingsCards.forEach(card => {
    card.dataset.settingsGroup = settingsGroup(card);
    card.hidden = true;
  });
  const settingsHome = document.getElementById('settingsHome'),
    settingsHead = document.getElementById('settingsPanelHead');
  let activeSettingsGroup = null;
  const showSettingsGroup = id => {
    const group = settingsGroups.find(g => g.id === id);
    if (!group) return;
    activeSettingsGroup = id;
    window._mctSettingsOpenGroup = id;
    settingsHome.hidden = true;
    settingsHead.hidden = false;
    document.getElementById('settingsPanelTitle').textContent = group.title;
    settingsCards.forEach(card => (card.hidden = card.dataset.settingsGroup !== id));
    document.getElementById('settingsBack')?.focus();
  };
  el.querySelectorAll('.settings-shortcut[data-settings-group]').forEach(b =>
    b.addEventListener('click', () => showSettingsGroup(b.dataset.settingsGroup))
  );
  if (window._mctSettingsOpenGroup) {
    const requested = window._mctSettingsOpenGroup;
    window._mctSettingsOpenGroup = null;
    showSettingsGroup(requested);
  }
  const settingsBack = document.getElementById('settingsBack');
  if (settingsBack)
    settingsBack.onclick = () => {
      const returnTo = activeSettingsGroup;
      settingsCards.forEach(card => (card.hidden = true));
      settingsHead.hidden = true;
      settingsHome.hidden = false;
      activeSettingsGroup = null;
      window._mctSettingsOpenGroup = null;
      const shortcut = [
        ...settingsHome.querySelectorAll('.settings-shortcut[data-settings-group]'),
      ].find(b => b.dataset.settingsGroup === returnTo);
      if (shortcut) shortcut.focus();
    };
  el.addEventListener('keydown', ev => {
    if (ev.key === 'Escape' && settingsHome.hidden && !settingsHead.hidden) {
      ev.preventDefault();
      settingsBack?.click();
    }
  });
  window.pickClassDate = function (id) {
    const input = document.getElementById(id);
    if (!input) return;
    let cur = null;
    if (input.dataset.iso) {
      const parts = input.dataset.iso.split('-').map(Number);
      if (parts.length === 3) cur = Jalali.toJ(parts[0], parts[1], parts[2]);
    }
    datePick(cur, j => {
      const g = Jalali.toG(j.jy, j.jm, j.jd);
      input.dataset.iso =
        g.gy + '-' + String(g.gm).padStart(2, '0') + '-' + String(g.gd).padStart(2, '0');
      input.value = Jalali.fmt(j);
      if (id === 'cDate') {
        const dw = document.getElementById('cDow');
        if (dw) dw.value = String(Jalali.dow(j));
      }
    });
  };

  const ul = document.getElementById('userList');
  window._mctSelectedUserIds = window._mctSelectedUserIds || new Set();
  window._mctUserFilter = window._mctUserFilter || 'all';
  const userFilter = document.getElementById('userFilter');
  if (userFilter) {
    userFilter.value = window._mctUserFilter;
    userFilter.onchange = () => {
      window._mctUserFilter = userFilter.value;
      window._mctSelectedUserIds.clear();
      render();
    };
  }
  const visibleUsers = (d.users || []).filter(user =>
    window._mctUserFilter === 'all' ||
    (window._mctUserFilter === 'active' && user.status !== 'inactive') ||
    (window._mctUserFilter === 'inactive' && user.status === 'inactive')
  );
  if (ul) {
    ul.innerHTML =
      visibleUsers
        .map(u => {
          const inactive = u.status === 'inactive';
          const roleLabel =
            { admin: 'مدیر', support: 'حامی', follow: 'پیگیر', view: 'مشاهده‌گر' }[u.role] ||
            u.role;
          const selected = window._mctSelectedUserIds.has(u.id);
          const selection = can('settings')
            ? '<label class="user-select-label"><input type="checkbox" class="user-select-checkbox" data-user-id="' +
              esc(u.id) +
              '" aria-label="انتخاب ' +
              esc(u.name) +
              '"' +
              (selected ? ' checked' : '') +
              '><span class="sr">انتخاب کاربر</span></label>'
            : '';
          return (
            '<div class="mem user-setting-row' +
            (inactive ? ' is-inactive' : '') +
            '" data-user-status="' +
            (inactive ? 'inactive' : 'active') +
            '">' +
            selection +
            '<div class="stat-ico">👤</div><div style="flex:1;min-width:0"><b>' +
            esc(u.name) +
            '</b><div class="stat-line">' +
            esc(roleLabel) +
            ' · ' +
            (inactive ? 'غیرفعال' : 'فعال') +
            '</div></div><button type="button" class="btn sm ghost" onclick="userForm(\'' +
            u.id +
            '\')">ویرایش</button>' +
            (inactive
              ? '<button type="button" class="btn sm p" onclick="restoreUser(\'' +
                u.id +
                '\')">بازیابی</button>'
              : '<button type="button" class="btn sm d" onclick="delUser(\'' +
                u.id +
                '\')">غیرفعال‌سازی</button>') +
            '</div>'
          );
        })
        .join('') || '<p class="stat-line">کاربری در این فیلتر ثبت نشده است.</p>';
  }
  const selectionBar = document.getElementById('userBatchBar');
  const selectionCount = document.getElementById('userBatchCount');
  const selectAll = document.getElementById('userSelectAll');
  const syncUserSelection = () => {
    const boxes = [...document.querySelectorAll('.user-select-checkbox')];
    const count = window._mctSelectedUserIds.size;
    if (selectionCount) selectionCount.textContent = Jalali.toFa(count) + ' انتخاب';
    if (selectionBar) selectionBar.hidden = count === 0;
    if (selectAll) {
      selectAll.checked = boxes.length > 0 && boxes.every(box => box.checked);
      selectAll.indeterminate = boxes.some(box => box.checked) && !selectAll.checked;
    }
  };
  document.querySelectorAll('.user-select-checkbox').forEach(box => {
    box.onchange = () => {
      const id = box.dataset.userId;
      if (box.checked) window._mctSelectedUserIds.add(id);
      else window._mctSelectedUserIds.delete(id);
      syncUserSelection();
    };
  });
  if (selectAll) {
    selectAll.checked = visibleUsers.length > 0 && visibleUsers.every(user => window._mctSelectedUserIds.has(user.id));
    selectAll.onchange = () => {
      document.querySelectorAll('.user-select-checkbox').forEach(box => {
        box.checked = selectAll.checked;
        if (box.checked) window._mctSelectedUserIds.add(box.dataset.userId);
        else window._mctSelectedUserIds.delete(box.dataset.userId);
      });
      syncUserSelection();
    };
  }
  if (selectionCount) syncUserSelection();
  const batchAction = (action) => {
    const capability = document.getElementById('userBatchCapability')?.value;
    if (typeof window.showUserBatchPreview === 'function')
      window.showUserBatchPreview(action, { capability }, [...window._mctSelectedUserIds]);
  };
  const bindBatch = (id, action) => {
    const button = document.getElementById(id);
    if (button) button.onclick = () => batchAction(action);
  };
  bindBatch('userBatchDeactivate', 'deactivate');
  bindBatch('userBatchRestore', 'restore');
  bindBatch('userBatchGrant', 'grantCapability');
  bindBatch('userBatchRevoke', 'revokeCapability');
  const clearSelection = document.getElementById('userBatchClear');
  if (clearSelection) clearSelection.onclick = () => {
    window._mctSelectedUserIds.clear();
    render();
  };
  const auditList = document.getElementById('adminAuditList');
  if (auditList) {
    const auditActions = {
      'user.deactivate': 'غیرفعال‌سازی کاربر',
      'user.restore': 'بازیابی کاربر',
      'permission.grant': 'اعطای مجوز افزوده',
      'permission.revoke': 'لغو مجوز افزوده',
    };
    const usersById = new Map((d.users || []).map(user => [user.id, user]));
    auditList.innerHTML =
      (Array.isArray(d.adminAuditLog) ? d.adminAuditLog : [])
        .slice(0, 20)
        .map(event => {
          const actor = usersById.get(event.actorId);
          const targets = (event.targetIds || [])
            .map(id => {
              const target = usersById.get(id);
              return target ? target.name : id;
            })
            .join('، ');
          const date = new Date(event.occurredAt);
          const stamp = Number.isNaN(date.getTime()) ? '' : date.toLocaleString('fa-IR');
          return (
            '<div class="admin-audit-row"><div><b>' +
            esc(auditActions[event.action] || 'عملیات مدیریتی') +
            '</b><div class="stat-line">انجام‌دهنده: ' +
            esc(actor ? actor.name : event.actorId) +
            ' · هدف: ' +
            esc(targets) +
            '</div></div><time class="stat-line">' +
            esc(stamp) +
            '</time></div>'
          );
        })
        .join('') || '<p class="stat-line">هنوز رویداد مدیریتی ثبت نشده است.</p>';
  }
  const addU = document.getElementById('btnAddUser');
  if (addU) addU.onclick = () => userForm();
  const outU = document.getElementById('btnLogout');
  if (outU) outU.onclick = () => logoutUser();
  const swL = document.getElementById('swLogin');
  if (swL)
    swL.onclick = async () => {
      const x = Store.get(),
        previous = x.settings.requireLogin;
      x.settings.requireLogin = !x.settings.requireLogin;
      if (!(await saveStoreSafe())) {
        if (previous === undefined) delete x.settings.requireLogin;
        else x.settings.requireLogin = previous;
        render();
        toast('⚠️ تنظیم ورود ذخیره نشد؛ مقدار قبلی حفظ شد');
        return;
      }
      render();
      toast(x.settings.requireLogin ? 'ورود با رمز فعال شد' : 'ورود با رمز غیرفعال شد');
    };
  const swC = document.getElementById('swConfirm');
  if (swC)
    swC.onclick = async () => {
      const x = Store.get(),
        previous = x.settings.quickConfirm;
      x.settings.quickConfirm = x.settings.quickConfirm === false;
      if (!(await saveStoreSafe())) {
        if (previous === undefined) delete x.settings.quickConfirm;
        else x.settings.quickConfirm = previous;
        render();
        toast('⚠️ تنظیم تأیید ذخیره نشد؛ مقدار قبلی حفظ شد');
        return;
      }
      render();
      toast(x.settings.quickConfirm ? 'تأیید عملیات فعال شد' : 'تأیید عملیات غیرفعال شد');
    };
  const gl = document.getElementById('grpList');
  if (gl) {
    gl.innerHTML = (d.groups || ['عمومی'])
      .map(g => {
        const x = document.createElement('span');
        x.className = 'chip';
        x.style.cursor = 'default';
        x.textContent = g;
        if (g !== 'عمومی') {
          const b = document.createElement('b');
          b.style.cssText = 'cursor:pointer;margin-right:4px';
          b.textContent = ' ✕';
          b.onclick = () => delGroup(g);
          x.appendChild(b);
        }
        gl.appendChild(x);
        return '';
      })
      .join('');
  }
  const sb = document.getElementById('storBody');
  if (sb) {
    const si = storageInfo();
    if (!si.ok) {
      sb.innerHTML =
        '<p class="stat-line" role="status">اطلاعات فضای ذخیره‌سازی قابل خواندن نیست. برای جلوگیری از نمایش آمار گمراه‌کننده، مقدارها پنهان شده‌اند؛ داده‌ها پاک نشده‌اند.</p>';
    } else {
      sb.innerHTML =
        '<p class="stat-line">حجم داده: <b>' +
        Jalali.toFa(si.kb) +
        '</b> کیلوبایت (' +
        si.mb +
        ' MB) — برآورد از ظرفیت معمول مرورگر</p><div class="progress"><i style="width:' +
        Math.min(100, si.pct) +
        '%"></i></div><p class="stat-line">جلسات: ' +
        Jalali.toFa(si.sessions) +
        ' | اعضا: ' +
        Jalali.toFa(si.members) +
        '</p><button class="btn sm ghost" style="margin-top:8px" id="pruneBtn">🧹 پاکسازی جلسات قدیمی</button>';
      const pb = document.getElementById('pruneBtn');
      if (pb) pb.onclick = () => pruneSessions();
      /* سهمیه واقعی از خود مرورگر (Storage Quota API) — جایگزین برآورد ثابت ۵MB (PWA 2026) */
      if (navigator.storage && navigator.storage.estimate) {
        navigator.storage
          .estimate()
          .then(es => {
            if (!sb.isConnected) return;
            const u = es.usage || 0,
              q = es.quota || 0;
            const pct = q ? Math.min(100, Math.round((u / q) * 100)) : 0;
            sb.insertAdjacentHTML(
              'beforeend',
              '<p class="stat-line">فضای واقعی مصرفی اپ (شامل کش آفلاین): <b>' +
                Jalali.toFa(Math.round(u / 1024)) +
                '</b> کیلوبایت از سهمیه حدود <b>' +
                Jalali.toFa(Math.round(q / 1048576)) +
                '</b> مگابایت (' +
                Jalali.toFa(pct) +
                '٪)</p>'
            );
          })
          .catch(() => {});
      }
    }
  }
};

function emptyState(m) {
  return (
    '<div class="card empty-state-card"><div class="empty-state-mark" aria-hidden="true">✓</div><h3>هنوز موردی برای نمایش نیست</h3><p>' +
    esc(m) +
    '</p><button type="button" class="btn p" onclick="go(\'members\')">＋ رفتن به اعضا</button></div>'
  );
}

/* ---- اعضا: عملیات ---- */
function showMembersHelp() {
  const o = modal(
    '<div class="members-help"><div class="members-help-head"><span class="members-help-mark">?</span><div><h3>راهنمای صفحه اعضا</h3><p>مدیریت سریع اعضای کلاس</p></div></div><ul><li>برای افزودن عضو، دکمه ＋ کنار جستجو را بزنید.</li><li>با جستجو می‌توانید عضو موردنظر را سریع پیدا کنید.</li><li>آیکون‌های کنار نام، نقش‌های عضو را نشان می‌دهند: حضور، شهریه، تکلیف و حامی.</li><li>برای اصلاح اطلاعات از دکمه ویرایش استفاده کنید.</li><li>ورود و خروجی اعضا برای انتقال یا نگهداری اطلاعات در دسترس است.</li></ul><button type="button" class="btn p" style="width:100%;margin-top:8px" id="membersHelpDone">متوجه شدم</button></div>'
  );
  o.classList.add('members-help-overlay');
  const b = o.querySelector('#membersHelpDone');
  if (b) b.onclick = () => o.remove();
}
window.showMembersHelp = showMembersHelp;
let memberSortMode = 'name';
/* مرتب‌سازی مشترک برای همه لیست‌ها (اعضا، حضور، شهریه، نوبت ۲) */
function familyName(m) {
  if (m.lname) return m.lname;
  const p = String(m.name || '')
    .trim()
    .split(/\s+/);
  return p.length > 1 ? p[p.length - 1] : p[0] || '';
}
/* نام خانوادگی برای فرم ویرایش — نام تک‌واژه‌ای یعنی نام خانوادگی خالی تا در ذخیره تکرار نشود (v129) */
function lastNameOf(m) {
  if (m.lname) return m.lname;
  const p = String(m.name || '')
    .trim()
    .split(/\s+/);
  return p.length > 1 ? p[p.length - 1] : '';
}
function firstNameOf(m) {
  if (m.fname) return m.fname;
  const p = String(m.name || '')
    .trim()
    .split(/\s+/);
  return p[0] || '';
}
function birthSortKey(m, monthOnly) {
  const b = m.birth;
  if (!b) return '9999-99-99';
  const y = String(b.jy).padStart(4, '0'),
    mo = String(b.jm).padStart(2, '0'),
    da = String(b.jd).padStart(2, '0');
  return monthOnly ? mo + '-' + da : y + '-' + mo + '-' + da;
}
function phoneKey(m) {
  return (m.phones || []).filter(Boolean)[0] || '~~~~~~~~';
}
function sortMemberList(list) {
  const arr = list.slice();
  const fa = (a, b) => String(a).localeCompare(String(b), 'fa');
  if (memberSortMode === 'family')
    arr.sort((a, b) => familyName(a).localeCompare(familyName(b), 'fa') || fa(a.name, b.name));
  else if (memberSortMode === 'birthY' || memberSortMode === 'birth')
    arr.sort((a, b) => birthSortKey(a).localeCompare(birthSortKey(b)) || fa(a.name, b.name));
  else if (memberSortMode === 'birthM')
    arr.sort(
      (a, b) =>
        birthSortKey(a, true).localeCompare(birthSortKey(b, true)) ||
        birthSortKey(a).localeCompare(birthSortKey(b)) ||
        fa(a.name, b.name)
    );
  else if (memberSortMode === 'phone') arr.sort((a, b) => phoneKey(a).localeCompare(phoneKey(b)));
  else arr.sort((a, b) => fa(a.name, b.name));
  return arr;
}
function setSortMode(v) {
  memberSortMode = v;
  render();
}
function sortSelectHTML(aria, onch) {
  const opts = [
    ['smart', 'هوشمند (اول ثبت‌نشده‌ها)'],
    ['name', 'نام'],
    ['family', 'نام خانوادگی'],
    ['birthY', 'سال تولد'],
    ['birthM', 'ماه تولد'],
    ['phone', 'شماره تلفن'],
  ];
  return (
    '<select id="memberSort" aria-label="' +
    (aria || 'مرتب‌سازی لیست') +
    '" onchange="' +
    (onch || 'setSortMode(this.value)') +
    '" style="flex:1;min-width:130px">' +
    opts
      .map(
        o =>
          '<option value="' +
          o[0] +
          '"' +
          (memberSortMode === o[0] ? ' selected' : '') +
          '>مرتب‌سازی: ' +
          o[1] +
          '</option>'
      )
      .join('') +
    '</select>'
  );
}
window.setSortMode = setSortMode;
function renderMembers(q) {
  q = (q || '').trim();
  const d = Store.get();
  let list = d.members.filter(m => !q || m.name.includes(q));
  const pins = d.pinnedMembers || [];
  list = sortMemberList(list);
  list = list
    .slice()
    .sort((a, b) => (pins.indexOf(b.id) >= 0 ? 1 : 0) - (pins.indexOf(a.id) >= 0 ? 1 : 0) || 0);
  $('#mList').innerHTML = list.length
    ? '<div class="card">' +
      list
        .map(m => {
          const rl =
            roleIconsHTML(m.roles) +
            (m.group && m.group !== 'عمومی'
              ? '<span class="role-ico" title="گروه: ' + esc(m.group) + '">🏷</span>'
              : '');
          const p0 = (m.phones || []).filter(Boolean)[0];
          const extraN = (m.phones || []).filter(Boolean).length - 1;
          return (
            '<div class="mem mem-row">' +
            avatar(m) +
            '<div class="mem-main"><div class="mem-name"><b>' +
            esc(m.name) +
            '</b>' +
            needTags(m) +
            rl +
            '</div><div class="mem-meta">' +
            (p0
              ? '<a href="tel:' +
                esc(p0) +
                '" class="mem-phone" aria-label="تماس با ' +
                esc(m.name) +
                '">📞 ' +
                Jalali.toFa(p0) +
                '</a>' +
                (extraN > 0 ? '<span class="mem-extra">+' + Jalali.toFa(extraN) + '</span>' : '')
              : '<span class="mem-muted">بدون شماره</span>') +
            (supporterName(m)
              ? '<span class="mem-muted"> · 🤝 ' + esc(supporterName(m)) + '</span>'
              : '') +
            (m.birth ? '<span class="mem-muted"> · 🎂 ' + Jalali.fmt(m.birth) + '</span>' : '') +
            '</div></div><div class="mem-actions">' +
            audBtn(m.voice, 'پخش یادداشت ' + m.name) +
            '<button class="btn sm ghost ico-btn" onclick="memberForm(\'' +
            m.id +
            '\')" aria-label="ویرایش">✏️</button><button class="btn sm ghost ico-btn" onclick="delMember(\'' +
            m.id +
            '\')" aria-label="حذف">🗑</button></div></div>'
          );
        })
        .join('') +
      '</div>'
    : '<div class="card empty-members-card"><div class="empty"><div class="empty-members-art" aria-hidden="true"><span>م</span><span>ع</span><span>ض</span></div><h3>هنوز عضوی ثبت نشده</h3><p>برای شروع، اولین عضو کلاس را اضافه کنید.</p><button class=btn onclick=memberForm()>＋ افزودن اولین عضو</button></div></div>';
}
/* Canonicalise Persian/Arabic phone digits so validation and duplicate checks agree. */
function latinPhoneDigits(value) {
  return String(value || '')
    .replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}
function canonicalPhone(value) {
  let p = latinPhoneDigits(value).replace(/[\s().-]/g, '');
  if (p.startsWith('+98')) p = '0' + p.slice(3);
  else if (p.startsWith('0098')) p = '0' + p.slice(4);
  else if (p.startsWith('98') && p.length === 12) p = '0' + p.slice(2);
  return p;
}
function validPhone(value) {
  const p = canonicalPhone(value);
  return !p || /^0?9\d{9}$/.test(p) || /^\+?\d{8,15}$/.test(p);
}
function memberForm(id) {
  const d = Store.get(),
    m = id ? d.members.find(x => x.id === id) : null;
  const o = modal(
    "<h3 style='font-weight:800'>" +
      (m ? '✏️ ویرایش عضو' : '＋ عضو جدید') +
      '</h3>' +
      '<div class="ph-pick">' +
      (m && safeMedia(m.photo, 'image')
        ? '<img id="phPrev" src="' + safeMedia(m.photo, 'image') + '" alt="عکس عضو">'
        : '<div class="ph-empty" id="phPrev">👤</div>') +
      '<div style="flex:1"><input type="file" id="phFile" class="sr" accept="image/*" onchange="pickPhoto(this)">' +
      '<div class="row"><button class="btn sm ghost" onclick="document.getElementById(\'phFile\').click()">📷 عکس</button>' +
      (m && safeMedia(m.photo, 'image')
        ? '<button class="btn sm ghost" onclick="delPhoto()">🗑 حذف عکس</button>'
        : '') +
      '</div></div></div>' +
      "<label>نام *</label><input id='fName' name='m-first' autocomplete='off' value='" +
      esc(m ? m.fname || firstNameOf(m) : '') +
      "'>" +
      "<label>نام خانوادگی</label><input id='fLName' name='m-last' autocomplete='off' value='" +
      esc(m ? m.lname || lastNameOf(m) : '') +
      "'>" +
      "<label>شماره‌های تماس (تا ۳ شماره)</label><div id='phList'></div>" +
      "<button type='button' class='btn sm ghost' id='addPh' style='margin:4px 0'>＋ شماره دیگر</button>" +
      "<label>تاریخ تولد (شمسی)</label><input id='fBirth' name='m-birth' readonly placeholder='انتخاب کنید' value='" +
      (m && m.birth ? Jalali.fmt(m.birth) : '') +
      "' onclick='pickBirth()' style='cursor:pointer'>" +
      "<label>نقش‌ها</label><div class='row'>" +
      ROLES.map(
        r =>
          '<label style="display:flex;align-items:center;gap:6px;margin:0"><input type="checkbox" class="fRole" name="m-role-' +
          r[0] +
          '" value="' +
          r[0] +
          '" style="width:auto;min-height:0" ' +
          (m && (m.roles || []).includes(r[0]) ? 'checked' : '') +
          '>' +
          r[1] +
          '</label>'
      ).join('') +
      '</div>' +
      "<label>گروه</label><select id='fGroup' name='m-group' aria-label='گروه عضو'></select>" +
      "<label>یادداشت عمومی <span class='stat-line'>(قابل نمایش در لیست)</span></label><input id='fNote' name='m-note' autocomplete='off' value='" +
      esc(m ? m.note || '' : '') +
      "'>" +
      "<label>🔒 یادداشت محرمانه <span class='stat-line'>(هرگز در گزارش و خروجی نمی‌آید)</span></label><textarea id='fPrivNote' name='m-priv' rows='2' placeholder='فقط برای شما / درمانگر — مثل شرایط حساس، ترجیحات تماس…'>" +
      esc(m ? m.privateNote || '' : '') +
      '</textarea>' +
      "<label>نیازها و مراقبت</label><div class='row' style='flex-wrap:wrap'>" +
      NEEDS.map(
        n =>
          '<label style="display:flex;align-items:center;gap:4px;margin:0 8px 0 0;font-size:.85em"><input type="checkbox" class="fNeed" value="' +
          n[0] +
          '" style="width:auto;min-height:0" ' +
          (m && (m.needs || []).includes(n[0]) ? 'checked' : '') +
          '>' +
          n[1] +
          '</label>'
      ).join('') +
      '</div>' +
      "<label style='display:flex;align-items:center;gap:8px;margin-top:8px'><input type='checkbox' id='fCare' style='width:auto;min-height:0' " +
      (m && m.careFlag ? 'checked' : '') +
      '> علامت «نیازمند حمایت» برای صف حمایتی</label>' +
      "<label>حامی مرتبط</label><select id='fSupp' name='m-supp'><option value=''>— بدون حامی —</option>" +
      d.members
        .filter(x => !m || x.id !== m.id)
        .map(
          x =>
            '<option value="' +
            x.id +
            '" ' +
            (m && m.supporterId === x.id ? 'selected' : '') +
            '>' +
            esc(x.name) +
            '</option>'
        )
        .join('') +
      '</select>' +
      "<div class='priv-banner'>🛡️ رضایت‌ها: با خاموش کردن، در حالت حریم خصوصی محوتر رعایت می‌شود.</div>" +
      "<label style='display:flex;align-items:center;gap:8px'><input type='checkbox' id='fConsC' style='width:auto;min-height:0' " +
      (m && m.consentContact === false ? '' : 'checked') +
      '> رضایت تماس پیگیری</label>' +
      "<label style='display:flex;align-items:center;gap:8px'><input type='checkbox' id='fConsP' style='width:auto;min-height:0' " +
      (m && m.consentPhoto === false ? '' : 'checked') +
      '> رضایت نمایش عکس</label>' +
      "<label>یادداشت صوتی</label><div class='row' style='margin-bottom:8px'><button type='button' class='btn sm ghost' id='vRec'>🎙 ضبط</button><span id='vWrap'></span></div>" +
      "<div class='row' style='margin-top:10px'><button class='btn p' style='flex:1' id='fSave'>💾 ذخیره</button><button class='btn ghost' id='fCancel'>انصراف</button></div>"
  );
  let birth = m ? m.birth : null;
  o._photo = m ? m.photo || null : null;
  const gsel = $('#fGroup', o);
  if (gsel) {
    gsel.innerHTML = (d.groups || ['عمومی'])
      .map(
        g =>
          '<option value="' +
          esc(g) +
          '"' +
          (m && m.group === g ? ' selected' : '') +
          '>' +
          esc(g) +
          '</option>'
      )
      .join('');
  }

  o._voice = m ? m.voice || null : null;
  if (!can('privateNotes')) {
    const pr = $('#fPrivNote', o);
    if (pr) {
      pr.style.display = 'none';
      const labels = [...o.querySelectorAll('label')];
      const lb = labels.find(l => /محرمانه/.test(l.textContent || ''));
      if (lb) lb.style.display = 'none';
    }
  }
  if (!can('edit')) {
    [...o.querySelectorAll('input,select,textarea,button')].forEach(el => {
      if (el.id === 'fCancel') return;
      if (el.id === 'fSave') {
        el.style.display = 'none';
        return;
      }
      el.disabled = true;
    });
  }

  let phones = m ? (m.phones || []).filter(Boolean).slice() : [];
  if (!phones.length) phones = [''];
  const drawPh = () => {
    const c = $('#phList', o);
    c.innerHTML = '';
    phones.forEach((p, i) => {
      const w = document.createElement('div');
      w.className = 'row';
      w.style.marginBottom = '6px';
      w.innerHTML =
        "<input type='tel' dir='ltr' name='m-phone-" +
        i +
        "' aria-label='شماره " +
        (i + 1) +
        "' value='" +
        esc(p) +
        "' style='flex:1'><button type='button' class='btn sm ghost' aria-label='حذف شماره'>✕</button>";
      w.querySelector('input').oninput = e => {
        phones[i] = e.target.value;
      };
      w.querySelector('button').onclick = () => {
        phones.splice(i, 1);
        if (!phones.length) phones = [''];
        drawPh();
      };
      c.appendChild(w);
    });
    $('#addPh', o).style.display = phones.length >= 3 ? 'none' : '';
  };
  drawPh();
  $('#addPh', o).onclick = () => {
    if (phones.length < 3) {
      phones.push('');
      drawPh();
    }
  };
  window.pickBirth = () =>
    datePick(birth, j => {
      birth = j;
      $('#fBirth', o).value = Jalali.fmt(j);
    });
  window.pickPhoto = inp => {
    const f = inp.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas'),
          s = 160;
        c.width = s;
        c.height = s;
        const x = c.getContext('2d'),
          mn = Math.min(img.width, img.height);
        x.drawImage(img, (img.width - mn) / 2, (img.height - mn) / 2, mn, mn, 0, 0, s, s);
        o._photo = c.toDataURL('image/jpeg', 0.72);
        $('#phPrev', o).outerHTML =
          '<img id="phPrev" src="' + safeMedia(o._photo, 'image') + '" alt="عکس عضو">';
      };
      img.src = r.result;
    };
    r.readAsDataURL(f);
    inp.value = '';
  };
  window.delPhoto = () => {
    o._photo = null;
    $('#phPrev', o).outerHTML = '<div class="ph-empty" id="phPrev">👤</div>';
  };
  const updV = () => {
    const w = $('#vWrap', o);
    w.innerHTML = o._voice
      ? '<button type="button" class="btn sm ghost" id="vPlay">▶️ پخش</button><button type="button" class="btn sm ghost" id="vDel">🗑</button>'
      : '';
    const p = $('#vPlay', o);
    if (p) p.onclick = () => playAud(o._voice);
    const dl = $('#vDel', o);
    if (dl)
      dl.onclick = () => {
        o._voice = null;
        updV();
      };
  };
  updV();
  $('#vRec', o).onclick = () =>
    recordVoice(res => {
      o._voice = safeMedia(res, 'audio') || null;
      updV();
    }, o._voice);
  $('#fCancel', o).onclick = () => o.remove();
  $('#fSave', o).onclick = () => {
    const fname = $('#fName', o).value.trim(),
      lname = $('#fLName', o).value.trim();
    const name = (fname + ' ' + lname).trim();
    const phs = phones.map(x => x.trim()).filter(Boolean);
    if (!fname) {
      toast('⚠️ نام را وارد کنید');
      return;
    }
    if (!m && d.members.some(x => x.name === name)) {
      toast('⚠️ عضوی با همین نام از قبل ثبت شده');
      return;
    }
    for (const p of phs) {
      if (!validPhone(p)) {
        toast('⚠️ شماره «' + p + '» معتبر نیست');
        return;
      }
    }
    const canonicalPhones = phs.map(canonicalPhone);
    if (new Set(canonicalPhones).size !== canonicalPhones.length) {
      toast('⚠️ یک شماره تماس بیش از یک‌بار وارد شده است');
      return;
    }
    const duplicateOwners = [];
    d.members
      .filter(x => !m || x.id !== m.id)
      .forEach(x => {
        const existing = (x.phones || []).map(canonicalPhone).filter(Boolean);
        if (
          canonicalPhones.some(p => p && existing.includes(p)) &&
          !duplicateOwners.includes(x.name)
        )
          duplicateOwners.push(x.name);
      });
    const roles = [...o.querySelectorAll('.fRole:checked')].map(c => c.value);
    const grp = ($('#fGroup', o) && $('#fGroup', o).value) || 'عمومی';
    const needs = [...o.querySelectorAll('.fNeed:checked')].map(c => c.value);
    const privEl = $('#fPrivNote', o);
    const careEl = $('#fCare', o);
    const suppEl = $('#fSupp', o);
    const consC = $('#fConsC', o);
    const consP = $('#fConsP', o);
    const obj = {
      name,
      fname,
      lname,
      phones: phs,
      birth,
      roles,
      note: $('#fNote', o).value.trim(),
      privateNote: privEl ? privEl.value.trim() : '',
      needs,
      careFlag: careEl ? careEl.checked : false,
      supporterId: suppEl && suppEl.value ? suppEl.value : null,
      consentContact: consC ? consC.checked : true,
      consentPhoto: consP ? consP.checked : true,
      photo: o._photo,
      voice: o._voice,
      group: grp,
    };
    const commitMember = async () => {
      const previous = m ? JSON.parse(JSON.stringify(m)) : null;
      const savedMember = m ? m : Object.assign({ id: Store.uid() }, obj);
      if (m) Object.assign(m, obj);
      else d.members.push(savedMember);
      if (!(await saveStoreSafe())) {
        if (m) {
          for (const k of Object.keys(m)) delete m[k];
          Object.assign(m, previous);
        } else {
          const at = d.members.indexOf(savedMember);
          if (at >= 0) d.members.splice(at, 1);
        }
        render();
        toast('⚠️ ذخیره عضو ناموفق بود؛ اطلاعات قبلی حفظ شد');
        return;
      }
      o.remove();
      render();
      toast('✅ ذخیره شد');
    };
    if (duplicateOwners.length) {
      confirm2(
        'این شماره با عضو دیگری مشترک است: ' +
          duplicateOwners.join('، ') +
          '. اگر اشتراک شماره عمدی است، ادامه دهید.',
        commitMember
      );
      return;
    }
    commitMember();
  };
}
async function delMember(id) {
  if (!requirePerm('delete', 'اجازه حذف ندارید')) return;
  const d = Store.get();
  const i = d.members.findIndex(m => m.id === id);
  if (i < 0) return;
  const mm = d.members.splice(i, 1)[0];
  if (!(await saveStoreSafe())) {
    d.members.splice(i, 0, mm);
    render();
    toast('⚠️ حذف عضو ذخیره نشد؛ اطلاعات عضو حفظ شد');
    return;
  }
  render();
  toastUndo('🗑 ' + mm.name + ' حذف شد', async () => {
    const at = Math.min(i, d.members.length);
    d.members.splice(at, 0, mm);
    if (!(await saveStoreSafe())) {
      const restored = d.members.indexOf(mm);
      if (restored >= 0) d.members.splice(restored, 1);
      render();
      toast('⚠️ بازگردانی عضو ذخیره نشد؛ وضعیت قبلی حفظ شد');
      return;
    }
    render();
  });
}

/* ---- جلسات خاص ---- */
function validClassTimeRange(start, end) {
  if (
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(start || '') ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(end || '')
  )
    return false;
  const minutes = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  return minutes(end) > minutes(start);
}
function addExtra() {
  const o = modal(
    "<h3 style='font-weight:800'>➕ جلسه با تاریخ مشخص</h3><label>تاریخ جلسه</label><input id='exD' name='ex-date' readonly placeholder='انتخاب تاریخ' onclick='exPick()' style='cursor:pointer'><label>ساعت شروع</label><input type='time' id='exS' name='ex-start' value='19:00' aria-label='ساعت شروع'><label>ساعت پایان</label><input type='time' id='exE' name='ex-end' value='21:00' aria-label='ساعت پایان'><div class='row' style='margin-top:12px'><button class='btn p' style='flex:1' id='exOk'>💾 ذخیره</button><button class='btn ghost' id='exCl'>انصراف</button></div>"
  );
  let key = null;
  window.exPick = () =>
    datePick(null, j => {
      key = Jalali.toKey(j);
      document.getElementById('exD').value = Jalali.fmt(j);
    });
  document.getElementById('exCl').onclick = () => o.remove();
  document.getElementById('exOk').onclick = async () => {
    if (!key) {
      toast('⚠️ تاریخ را انتخاب کنید');
      return;
    }
    const start = document.getElementById('exS').value,
      end = document.getElementById('exE').value;
    if (!validClassTimeRange(start, end)) {
      toast('⚠️ ساعت پایان باید بعد از ساعت شروع باشد');
      return;
    }
    const d = Store.get();
    d.extra = d.extra || [];
    if (d.extra.some(x => x.key === key)) {
      toast('⚠️ برای این تاریخ جلسه ثبت شده');
      return;
    }
    const added = { key, start, end };
    d.extra.push(added);
    if (!(await saveStoreSafe())) {
      const at = d.extra.indexOf(added);
      if (at >= 0) d.extra.splice(at, 1);
      toast('⚠️ ذخیره جلسه ناموفق بود؛ تغییر ثبت نشد');
      return;
    }
    o.remove();
    render();
    toast('✅ جلسه اضافه شد');
  };
}
function delExtra(i) {
  confirm2('این جلسه حذف شود؟', async () => {
    const d = Store.get();
    d.extra = d.extra || [];
    if (i < 0 || i >= d.extra.length) return;
    const removed = d.extra.splice(i, 1)[0];
    if (!(await saveStoreSafe())) {
      d.extra.splice(i, 0, removed);
      render();
      toast('⚠️ حذف جلسه ذخیره نشد؛ جلسه حفظ شد');
      return;
    }
    render();
  });
}
window.addExtra = addExtra;
window.delExtra = delExtra;

/* ---- حضور ---- */
function toggleCallFilter() {
  UI.callOnly = !UI.callOnly;
  UI.filter = '';
  render();
}
async function setAtt(key, mid, ph, st) {
  const d = Store.get(),
    previousLast = d._lastSession;
  if (!key) {
    toast('⚠️ اول کلاس را در تنظیمات ثبت کنید');
    return;
  }
  d._lastSession = key;
  d.sessions[key] = d.sessions[key] || {};
  const _prev = d.sessions[key][mid] ? JSON.parse(JSON.stringify(d.sessions[key][mid])) : null;
  const cur = (d.sessions[key][mid] = d.sessions[key][mid] || {});
  const tF = ph === 'p1' ? 'time' : 'time2',
    nF = ph === 'p1' ? 'note' : 'note2';
  cur[tF] = nowHHMM();
  cur.by = (currentUser() || {}).name || '';
  const was = cur[ph],
    undoBefore = JSON.parse(JSON.stringify(d.undoStack || []));
  if (cur[ph] === st) {
    cur[ph] = null;
    delete cur[tF];
    delete cur[nF];
    delete cur[ph === 'p1' ? 'a1' : 'a2'];
  } else cur[ph] = st;
  pushUndo({ type: 'att', key: key, mid: mid, prev: _prev, label: 'ثبت حضور' }, { silent: true });
  let saved = false;
  try {
    saved = await saveStoreSafe();
  } catch (err) {
    saved = false;
  }
  if (!saved) {
    if (_prev) d.sessions[key][mid] = _prev;
    else delete d.sessions[key][mid];
    if (!d.sessions[key] || !Object.keys(d.sessions[key]).length) delete d.sessions[key];
    if (previousLast === undefined) delete d._lastSession;
    else d._lastSession = previousLast;
    d.undoStack = undoBefore;
    render();
    toast('⚠️ حضور ذخیره نشد؛ اطلاعات قبلی حفظ شد');
    return;
  }
  const y = window.scrollY;
  if (route === 'entry') renderEntry();
  else render();
  window.scrollTo(0, y);
  if (cur[ph] && was !== cur[ph]) {
    const mm = d.members.find(m => m.id === mid);
    if (!mm) return;
    toastUndo('📝 ' + mm.name + ': ' + ST.lbl[cur[ph]], async () => {
      const c = d.sessions[key][mid];
      if (!c) return;
      const before = JSON.parse(JSON.stringify(c)),
        undoBefore = JSON.parse(JSON.stringify(d.undoStack || []));
      c[ph] = null;
      delete c[ph === 'p1' ? 'time' : 'time2'];
      delete c[ph === 'p1' ? 'note' : 'note2'];
      delete c[ph === 'p1' ? 'a1' : 'a2'];
      let saved = false;
      try {
        saved = await saveStoreSafe();
      } catch (err) {
        saved = false;
      }
      if (!saved) {
        d.sessions[key][mid] = before;
        d.undoStack = undoBefore;
        render();
        toast('⚠️ بازگردانی حضور ذخیره نشد؛ وضعیت قبلی حفظ شد');
        return;
      }
      route === 'entry' ? renderEntry() : render();
    });
  }
  if (
    ph === 'p2' &&
    d.members.length &&
    d.members.every(m => !needsCall((d.sessions[key][m.id] || {}).p2))
  )
    celebrate('🎉 همه اعضا حاضرند — کلاس کامل است!');
}

/* ---- گزارش‌ها ---- */
function reportText(ph, full) {
  const d = Store.get(),
    key = d._lastSession || sessionSel();
  if (!key) return '';
  const s = d.sessions[key] || {},
    g = { present: [], delay: [], absent: [], problem: [], online: [], none: [] };
  for (const m of d.members) {
    const st = ph === 2 ? (s[m.id] || {}).p2 || (s[m.id] || {}).p1 : (s[m.id] || {}).p1;
    (g[st || 'none'] || g.none).push(m);
  }
  const fm = m => {
    const ex = s[m.id] || {};
    let t = m.name;
    if (ex.time || ex.time2) t += ' (حدود ' + Jalali.toFa(fmtAttTime(ex.time2 || ex.time)) + ')';
    else if (ex.note) t += ' (' + ex.note + ')';
    return t;
  };
  const sessionDate = key ? Jalali.fromKey(key) : null,
    icon = { present: '✅', delay: '⏰', absent: '📭', problem: '💬', online: '💻', none: '—' };
  let out =
    '📋 گزارش حضور — ' +
    (sessionDate ? Jalali.fmt(sessionDate) : 'جلسه تنظیم نشده') +
    ' — ' +
    (ph === 1 ? 'نوبت ۱ (تماس‌های قبلی)' : 'نوبت ۲ (ثبت ورود)') +
    '\n';
  const keys = full
    ? ['present', 'delay', 'online', 'absent', 'problem', 'none']
    : ['delay', 'absent', 'problem'];
  for (const k of keys)
    if (g[k].length) out += icon[k] + ' ' + ST.lbl[k] + ': ' + g[k].map(fm).join('، ') + '\n';
  if (!full) {
    const un = g.none.length;
    if (un) out += '❔ ثبت‌نشده: ' + Jalali.toFa(un) + ' نفر\n';
  }
  return out;
}
function feeReportText() {
  const d = Store.get(),
    key = curFeeKey(),
    f = d.fees[key] || {};
  const paid = d.members.filter(m => f[m.id] && f[m.id].paid);
  const un = d.members.filter(m => !(f[m.id] && f[m.id].paid));
  const promised = un.filter(m => (f[m.id] || {}).fc === 'promised');
  const noans = un.filter(m => (f[m.id] || {}).fc === 'noanswer');
  const notYet = un.filter(m => !(f[m.id] || {}).fc);
  const sessionDate = key ? Jalali.fromKey(key) : null;
  return (
    '💰 گزارش شهریه — ' +
    (sessionDate ? Jalali.fmt(sessionDate) : 'جلسه تنظیم نشده') +
    '\n' +
    '✅ پرداخت‌شده (' +
    Jalali.toFa(paid.length) +
    '): ' +
    (paid.map(m => m.name).join('، ') || '—') +
    '\n' +
    '🗣 قول داده (' +
    Jalali.toFa(promised.length) +
    '): ' +
    (promised.map(m => m.name).join('، ') || '—') +
    '\n' +
    '📵 بی‌پاسخ (' +
    Jalali.toFa(noans.length) +
    '): ' +
    (noans.map(m => m.name).join('، ') || '—') +
    '\n' +
    '⏳ پیگیری‌نشده (' +
    Jalali.toFa(notYet.length) +
    '): ' +
    (notYet.map(m => m.name).join('، ') || '—')
  );
}
function showReport(ph) {
  modal(
    "<h3 style='font-weight:800'>📨 گزارش نوبت " +
      ph +
      '</h3>' +
      '<div class="row" style="margin-bottom:8px"><button class="chip' +
      (!UI.repFull ? ' on' : '') +
      '" id="rShort">کوتاه</button><button class="chip' +
      (UI.repFull ? ' on' : '') +
      '" id="rFull">کامل</button></div>' +
      "<textarea style='min-height:190px' readonly id='rpt' name='report-text'></textarea>" +
      "<div class='row' style='margin-top:12px'><button class='btn p' style='flex:1' id='rcp'>📋 کپی</button>" +
      (navigator.share ? "<button class='btn g' style='flex:1' id='rsh'>📤 ارسال</button>" : '') +
      '</div>'
  );
  const upd = () => {
    document.getElementById('rpt').value = reportText(ph, UI.repFull);
    document.getElementById('rShort').classList.toggle('on', !UI.repFull);
    document.getElementById('rFull').classList.toggle('on', UI.repFull);
  };
  upd();
  document.getElementById('rShort').onclick = () => {
    UI.repFull = false;
    upd();
  };
  document.getElementById('rFull').onclick = () => {
    UI.repFull = true;
    upd();
  };
  document.getElementById('rcp').onclick = () => copyTxt(document.getElementById('rpt').value);
  const sh = document.getElementById('rsh');
  if (sh) sh.onclick = () => shareTxt(document.getElementById('rpt').value);
}
function feeReport() {
  const txt = feeReportText();
  modal(
    "<h3 style='font-weight:800'>📨 گزارش شهریه</h3><textarea style='min-height:180px' readonly id='rpt' name='report-text'>" +
      esc(txt) +
      "</textarea><div class='row' style='margin-top:12px'><button class='btn p' style='flex:1' id='rcp'>📋 کپی</button>" +
      (navigator.share ? "<button class='btn g' style='flex:1' id='rsh'>📤 ارسال</button>" : '') +
      '</div>'
  );
  document.getElementById('rcp').onclick = () => copyTxt(txt);
  const sh = document.getElementById('rsh');
  if (sh) sh.onclick = () => shareTxt(txt);
}

/* ---- شهریه: عملیات ---- */
async function togglePay(key, mid) {
  const d = Store.get(),
    hadBucket = Object.prototype.hasOwnProperty.call(d.fees, key),
    hadRecord = hadBucket && Object.prototype.hasOwnProperty.call(d.fees[key], mid),
    previous = hadRecord ? JSON.parse(JSON.stringify(d.fees[key][mid])) : null,
    previousLast = d._lastFee;
  d.fees[key] = d.fees[key] || {};
  const cur = (d.fees[key][mid] = d.fees[key][mid] || {});
  if (cur.paid) {
    cur.paid = false;
    delete cur.date;
  } else {
    cur.paid = true;
    cur.date = Jalali.toKey(Jalali.today());
  }
  if (!cur.paid && !cur.fc && !cur.note) delete d.fees[key][mid];
  d._lastFee = key;
  let saved = false;
  try {
    saved = await saveStoreSafe();
  } catch (err) {
    saved = false;
  }
  if (!saved) {
    if (hadRecord) d.fees[key][mid] = previous;
    else delete d.fees[key][mid];
    if (!hadBucket) delete d.fees[key];
    if (previousLast === undefined) delete d._lastFee;
    else d._lastFee = previousLast;
    render();
    toast('⚠️ ثبت پرداخت ذخیره نشد؛ اطلاعات قبلی حفظ شد');
    return;
  }
  const y = window.scrollY;
  render();
  window.scrollTo(0, y);
  if (d.members.length && d.members.every(m => (d.fees[key][m.id] || {}).paid))
    celebrate('🎉 شهریه این جلسه کامل شد!');
}
async function feeNote(key, mid, v) {
  const d = Store.get(),
    cur = (d.fees[key] || {})[mid];
  if (!cur) {
    toast('⚠️ رکورد پیگیری پیدا نشد؛ دوباره صفحه را باز کنید');
    return;
  }
  const hadNote = Object.prototype.hasOwnProperty.call(cur, 'note'),
    previous = cur.note,
    previousLast = d._lastFee;
  cur.note = v;
  d._lastFee = key;
  let saved = false;
  try {
    saved = await saveStoreSafe();
  } catch (err) {
    saved = false;
  }
  if (!saved) {
    if (hadNote) cur.note = previous;
    else delete cur.note;
    if (previousLast === undefined) delete d._lastFee;
    else d._lastFee = previousLast;
    toast('⚠️ یادداشت ذخیره نشد؛ متن قبلی حفظ شد');
  }
}

/* ---- تکالیف: عملیات ---- */
function pickHWDate() {
  datePick(null, j => {
    const e = document.getElementById('hwDate');
    e.value = Jalali.fmt(j);
    e._j = Jalali.toKey(j);
  });
}
async function saveHW() {
  if (!requirePerm('edit', 'اجازه ثبت تکلیف ندارید')) return;
  const input = document.getElementById('hwText'),
    de = document.getElementById('hwDate');
  if (!input || !de) {
    toast('⚠️ فرم تکلیف آماده نیست؛ صفحه را دوباره باز کنید');
    return;
  }
  const t = input.value.trim();
  if (!t) {
    toast('⚠️ متن تکلیف را بنویسید');
    input.focus();
    return;
  }
  const key =
    de._j || de.dataset.key || Jalali.toKey(nextClass() ? nextClass().date : Jalali.today());
  if (!validSessionKey(key)) {
    toast('⚠️ تاریخ جلسه معتبر نیست؛ تاریخ را دوباره انتخاب کنید');
    return;
  }
  const d = Store.get(),
    list = Array.isArray(d.homework) ? d.homework : (d.homework = []);
  if (
    list.some(
      h =>
        h &&
        h.key === key &&
        String(h.text || '')
          .trim()
          .toLocaleLowerCase() === t.toLocaleLowerCase()
    )
  ) {
    toast('⚠️ تکلیف مشابهی برای همین جلسه ثبت شده است؛ متن یا جلسه را بررسی کنید');
    return;
  }
  const item = { id: Store.uid(), key, text: t, audio: window._hwA || null };
  list.push(item);
  let saved = false;
  try {
    saved = await saveStoreSafe();
  } catch (err) {
    saved = false;
  }
  if (!saved) {
    const i = list.findIndex(h => h.id === item.id);
    if (i >= 0) list.splice(i, 1);
    render();
    toast('⚠️ تکلیف ذخیره نشد؛ اطلاعات قبلی حفظ شد');
    return;
  }
  window._hwA = null;
  render();
  toast('تکلیف این جلسه ذخیره شد');
}
async function delHW(id) {
  if (!requirePerm('delete', 'اجازه حذف تکلیف ندارید')) return;
  const d = Store.get();
  const i = d.homework.findIndex(h => h.id === id);
  if (i < 0) return;
  const hw = d.homework.splice(i, 1)[0];
  let saved = false;
  try {
    saved = await saveStoreSafe();
  } catch (err) {
    saved = false;
  }
  if (!saved) {
    d.homework.splice(i, 0, hw);
    render();
    toast('⚠️ حذف تکلیف ذخیره نشد؛ تکلیف حفظ شد');
    return;
  }
  render();
  toastUndo('🗑 حذف شد', async () => {
    d.homework.splice(Math.min(i, d.homework.length), 0, hw);
    let restored = false;
    try {
      restored = await saveStoreSafe();
    } catch (err) {
      restored = false;
    }
    if (!restored) {
      const at = d.homework.findIndex(x => x.id === hw.id);
      if (at >= 0) d.homework.splice(at, 1);
      render();
      toast('⚠️ بازگردانی ذخیره نشد؛ وضعیت قبلی حفظ شد');
      return;
    }
    render();
  });
}
function copyHW(id) {
  const hw = Store.get().homework.find(h => h.id === id);
  if (!hw) return;
  const when =
    hw.key && validSessionKey(hw.key)
      ? ' جلسه ' + Jalali.fmt(Jalali.fromKey(hw.key)) + ':\n\n'
      : '\n\n';
  shareTxt('📚 تکلیف' + when + hw.text);
}

/* ---- تنظیمات: عملیات ---- */
async function addClass() {
  const d = Store.get();
  const startDate = $('#cDate') ? $('#cDate').dataset.iso || '' : '',
    endDate = $('#cEndDate') ? $('#cEndDate').dataset.iso || '' : '',
    start = $('#cS') ? $('#cS').value : '',
    end = $('#cE') ? $('#cE').value : '';
  if (!validClassTimeRange(start, end)) {
    toast('⚠️ ساعت پایان باید بعد از ساعت شروع باشد');
    return;
  }
  if (startDate && endDate && endDate < startDate) {
    toast('⚠️ تاریخ پایان باید بعد از شروع باشد');
    return;
  }
  const dow = startDate
    ? Jalali.dow(Jalali.toJ(...startDate.split('-').map(Number)))
    : +$('#cDow').value;
  const item = { dow, start, end, startDate, endDate };
  d.classes.push(item);
  if (!(await saveStoreSafe())) {
    const at = d.classes.indexOf(item);
    if (at >= 0) d.classes.splice(at, 1);
    render();
    toast('⚠️ کلاس ذخیره نشد؛ اطلاعات قبلی حفظ شد');
    return;
  }
  render();
  toast('✅ کلاس اضافه شد');
}
function delClass(i) {
  confirm2('این کلاس حذف شود؟', async () => {
    const d = Store.get();
    if (i < 0 || i >= d.classes.length) return;
    const removed = d.classes.splice(i, 1)[0];
    if (!(await saveStoreSafe())) {
      d.classes.splice(i, 0, removed);
      render();
      toast('⚠️ حذف کلاس ذخیره نشد؛ کلاس حفظ شد');
      return;
    }
    render();
  });
}
async function setColor(c) {
  const d = Store.get(),
    previous = d.settings.color;
  if (previous === c) return;
  d.settings.color = c;
  if (!(await saveStoreSafe())) {
    if (previous === undefined) delete d.settings.color;
    else d.settings.color = previous;
    applyColor();
    toast('⚠️ رنگ‌بندی ذخیره نشد؛ انتخاب قبلی حفظ شد');
    return;
  }
  applyColor();
  render();
}
async function toggleSound() {
  const d = Store.get(),
    previous = d.settings.sound;
  d.settings.sound = !d.settings.sound;
  if (!(await saveStoreSafe())) {
    if (previous === undefined) delete d.settings.sound;
    else d.settings.sound = previous;
    toast('⚠️ تنظیم صدا ذخیره نشد؛ مقدار قبلی حفظ شد');
    return;
  }
  render();
}
function theme() {
  return (
    Store.get().settings.theme ||
    (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
  );
}
function applyTheme() {
  const t = theme();
  document.body.classList.toggle('dark', t === 'dark');
  document
    .querySelector('meta[name="theme-color"]')
    .setAttribute('content', t === 'dark' ? '#0b1220' : '#f4f7fe');
  const b = document.getElementById('themeBtn');
  if (b) b.textContent = t === 'light' ? '☀️' : '🌙';
}
function applyColor() {
  const c = Store.get().settings.color || 'blue';
  document.body.classList.remove('c-teal', 'c-purple', 'c-warm');
  if (c !== 'blue') document.body.classList.add('c-' + c);
}
function toggleTheme() {
  setTheme(theme() === 'light' ? 'dark' : 'light');
}
async function setTheme(t) {
  const d = Store.get(),
    previous = d.settings.theme;
  if (previous === t) return;
  d.settings.theme = t;
  if (!(await saveStoreSafe())) {
    if (previous === undefined) delete d.settings.theme;
    else d.settings.theme = previous;
    applyTheme();
    toast('⚠️ پوسته ذخیره نشد؛ انتخاب قبلی حفظ شد');
    return;
  }
  applyTheme();
  render();
}
async function setFS(f) {
  const d = Store.get(),
    previous = d.settings.fs;
  if (previous === f) return;
  d.settings.fs = f;
  if (!(await saveStoreSafe())) {
    if (previous === undefined) delete d.settings.fs;
    else d.settings.fs = previous;
    applyFS();
    toast('⚠️ اندازه نوشته ذخیره نشد؛ مقدار قبلی حفظ شد');
    return;
  }
  applyFS();
  render();
}
function applyFS() {
  document.documentElement.style.setProperty(
    '--fs',
    { s: '13px', m: '15px', l: '17px' }[Store.get().settings.fs || 'm']
  );
}
async function backup() {
  if (!requirePerm('backup', 'فقط مدیر می‌تواند پشتیبان بگیرد')) return;
  try {
    const snapshot = JSON.stringify(Store.get());
    if (!snapshot || snapshot === '{}') throw new Error('اطلاعات پشتیبان خالی است');
    const t = Jalali.today();
    const ok = downloadBlob(
      new Blob([snapshot], { type: 'application/json;charset=utf-8' }),
      'My-Class-Track-Backup-' +
        t.jy +
        '-' +
        String(t.jm).padStart(2, '0') +
        '-' +
        String(t.jd).padStart(2, '0') +
        '.json'
    );
    if (!ok) throw new Error('download failed');
    try {
      await markBackupDone();
    } catch (e) {}
    try {
      logActivity('درخواست تهیه پشتیبان');
    } catch (e) {}
    toast('درخواست دانلود پشتیبان ارسال شد؛ ذخیره‌شدن فایل را در مرورگر بررسی کنید');
  } catch (e) {
    toast('⚠️ آماده‌سازی پشتیبان ناموفق بود؛ فایل دانلود نشد');
  }
}
function shareBackup() {
  if (!requirePerm('backup', 'فقط مدیر می‌تواند پشتیبان بگیرد')) return;
  try {
    if (typeof File !== 'function' || !navigator.share) {
      backup();
      return;
    }
    const file = new File([JSON.stringify(Store.get())], 'My-Class-Track-data.json', {
      type: 'application/json',
    });
    if (!navigator.canShare || !navigator.canShare({ files: [file] })) {
      backup();
      return;
    }
    navigator
      .share({ files: [file], title: 'پشتیبان My-Class-Track' })
      .then(() => toast('درخواست اشتراک‌گذاری باز شد؛ ارسال نهایی را در برنامه مقصد بررسی کنید'))
      .catch(() => toast('اشتراک‌گذاری لغو شد یا در دسترس نیست؛ اطلاعات برنامه تغییری نکرد'));
  } catch (e) {
    toast('⚠️ اشتراک‌گذاری در این دستگاه در دسترس نیست؛ از گزینه دانلود پشتیبان استفاده کنید');
  }
}
function restore(inp) {
  const f = inp && inp.files && inp.files[0];
  if (!f) return;
  if (f.size === 0) {
    toast('⚠️ فایل پشتیبان خالی است');
    inp.value = '';
    return;
  }
  const r = new FileReader();
  r.onerror = () => {
    toast('⚠️ خواندن فایل ناموفق بود');
    inp.value = '';
  };
  r.onload = () => {
    let parsed;
    try {
      parsed = JSON.parse(r.result);
    } catch (e) {
      toast('⚠️ فایل JSON معتبر نیست');
      inp.value = '';
      return;
    }
    confirm2(
      'بازیابی، داده‌های فعلی این برنامه را با اطلاعات فایل جایگزین می‌کند. قبل از ادامه مطمئن شوید از اطلاعات فعلی نسخه پشتیبان دارید. ادامه می‌دهید؟',
      async () => {
        try {
          const ok = await Store.importObj(parsed);
          if (ok !== false) {
            applyTheme();
            applyColor();
            applyFS();
            route = 'home';
            resetUI();
            render();
            toast('✅ بازیابی انجام شد');
          }
        } catch (e) {
          toast('⚠️ ' + (e && e.message ? e.message : 'بازیابی انجام نشد؛ داده فعلی حفظ شد'));
        }
        inp.value = '';
      }
    );
    if (inp) inp.value = '';
  };
  r.readAsText(f);
}
function wipeAll() {
  if (!requirePerm('backup', 'فقط مدیر')) return;
  confirm2('همه داده‌ها پاک شود؟', () =>
    confirm2('واقعاً مطمئنی؟ اول پشتیبان بگیر!', () => {
      if (Store.reset() === false) {
        toast('⚠️ پاک‌سازی ذخیره نشد؛ اطلاعات قبلی حفظ شد');
        return;
      }
      applyTheme();
      applyColor();
      applyFS();
      route = 'home';
      resetUI();
      render();
      toast('همه داده‌ها پاک شد');
    })
  );
}

/* ============ اکسل: خروج و ورود ============ */
function parseCSV(t) {
  t = t.replace(/^\ufeff/, '');
  const rows = [];
  let row = [],
    cur = '',
    q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) {
      if (c === '"') {
        if (t[i + 1] === '"') {
          cur += '"';
          i++;
        } else q = false;
      } else cur += c;
    } else if (c === '"') {
      if (cur !== '') throw new Error('ساختار نقل‌قول در فایل CSV نامعتبر است');
      q = true;
    } else if (c === ',') {
      row.push(cur);
      cur = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      row.push(cur);
      cur = '';
      if (row.some(x => x !== '')) rows.push(row);
      row = [];
    } else cur += c;
  }
  if (q) throw new Error('یک نقل‌قول در فایل CSV بسته نشده است');
  if (cur !== '' || row.length) {
    row.push(cur);
    if (row.some(x => x !== '')) rows.push(row);
  }
  return rows;
}
function dlCSV(rows, name) {
  try {
    const q = v => {
      let s = String(v ?? '');
      if (typeof v === 'string' && /^[\u0000-\u0020]*[=+@-]/.test(s)) s = "'" + s;
      return '"' + s.replace(/"/g, '""') + '"';
    };
    const csv = '\ufeff' + rows.map(r => r.map(q).join(',')).join('\r\n');
    const ok = downloadBlob(
      new Blob([csv], { type: 'text/csv;charset=utf-8' }),
      String(name || 'MCT-export.csv').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_')
    );
    if (!ok) throw new Error('download failed');
    toast('درخواست دانلود فایل CSV ارسال شد؛ ذخیره‌شدن فایل را در سیستم بررسی کنید');
  } catch (e) {
    toast('⚠️ آماده‌سازی خروجی CSV ناموفق بود؛ فایل دانلود نشد');
  }
}
function exportCSV(kind, key) {
  const d = Store.get();
  let rows;
  if (kind === 'fees') {
    const f = d.fees[key] || {};
    rows = [['نام', 'تلفن‌ها', 'وضعیت', 'تاریخ پرداخت', 'پیگیری', 'یادداشت']];
    for (const m of d.members) {
      const st = f[m.id] || {};
      rows.push([
        m.name,
        (m.phones || []).join(' / '),
        st.paid ? 'پرداخت شد' : 'پرداخت نشده',
        st.paid ? st.date : '',
        st.fc === 'promised' ? 'قول داده' : st.fc === 'noanswer' ? 'بی‌پاسخ' : '',
        st.note || '',
      ]);
    }
  } else if (kind === 'attend') {
    const s = d.sessions[key] || {};
    rows = [['نام', 'تلفن‌ها', 'تماس قبلی', 'ساعت', 'یادداشت', 'ثبت ورود', 'ساعت', 'یادداشت']];
    for (const m of d.members) {
      const c = s[m.id] || {};
      rows.push([
        m.name,
        (m.phones || []).join(' / '),
        c.p1 ? ST.lbl[c.p1] : 'ثبت‌نشده',
        fmtAttTime(c.time),
        c.note || '',
        c.p2 ? ST.lbl[c.p2] : 'ثبت‌نشده',
        fmtAttTime(c.time2),
        c.note2 || '',
      ]);
    }
  } else
    rows = [
      ['نام', 'نام خانوادگی', 'تلفن‌ها', 'تولد', 'نقش‌ها', 'گروه', 'یادداشت عمومی', 'نیازها'],
      ...d.members.map(m => [
        firstNameOf(m),
        lastNameOf(m),
        (m.phones || []).join(' / '),
        m.birth ? Jalali.fmt(m.birth) : '',
        (m.roles || []).join('|'),
        m.group || 'عمومی',
        m.note || '',
        (m.needs || []).join('|'),
      ]),
    ];
  dlCSV(rows, kind + '-' + key + '.csv');
}
function exportMembersCSV() {
  exportCSV('members', 'members');
}
function importMembersCSV(inp) {
  const f = inp && inp.files && inp.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const rows = parseCSV(String(r.result || ''));
      if (rows.length < 2) {
        toast('⚠️ فایل خالی است');
        return;
      }
      const normalizeHeader = v =>
        String(v || '')
          .trim()
          .replace(/[يى]/g, 'ی')
          .replace(/ك/g, 'ک')
          .replace(/[\s\u200c_\-]/g, '');
      const headers = rows[0].map(normalizeHeader);
      const findCol = names => {
        for (const n of names) {
          const i = headers.indexOf(normalizeHeader(n));
          if (i >= 0) return i;
        }
        return -1;
      };
      const hasHead = headers.includes(normalizeHeader('نام'));
      const iName = hasHead ? findCol(['نام']) : 0;
      const iPhone = hasHead
        ? findCol(['تلفن‌ها', 'تلفن ها', 'تلفن', 'شماره تماس', 'شماره‌ها', 'شماره', 'موبایل'])
        : 1;
      const iBirth = hasHead ? findCol(['تولد', 'تاریخ تولد']) : 2;
      const iRole = hasHead ? findCol(['نقش‌ها', 'نقش ها', 'نقش']) : 3;
      const iGroup = hasHead ? findCol(['گروه']) : -1;
      const iNote = hasHead ? findCol(['یادداشت عمومی', 'یادداشت', 'توضیحات']) : 4;
      const iNeeds = hasHead ? findCol(['نیازها', 'نیاز']) : -1;
      const iLast = hasHead ? findCol(['نام خانوادگی']) : -1;
      if (iName < 0) {
        toast('⚠️ ستون «نام» در فایل پیدا نشد');
        return;
      }
      const normalizeName = v =>
        String(v || '')
          .trim()
          .replace(/[يى]/g, 'ی')
          .replace(/ك/g, 'ک')
          .replace(/\u200c/g, '')
          .replace(/\s+/g, ' ')
          .toLowerCase();
      const d = Store.get(),
        existingNames = new Set((d.members || []).map(m => normalizeName(m.name)));
      const seenNames = new Set(existingNames),
        candidates = [];
      let skip = 0,
        sharedPhoneCount = 0;
      const phoneOwners = new Map();
      (d.members || []).forEach(m =>
        (m.phones || []).forEach(p => {
          const key = canonicalPhone(p);
          if (key) phoneOwners.set(key, (phoneOwners.get(key) || 0) + 1);
        })
      );
      for (let i = hasHead ? 1 : 0; i < rows.length; i++) {
        const row = rows[i];
        let name = (row[iName] || '').trim();
        /* ستون «نام خانوادگی» اگر بود به نام کامل اضافه می‌شود (خروجی v129) */
        if (iLast >= 0 && (row[iLast] || '').trim() && row[iLast].trim() !== name)
          name = (name + ' ' + row[iLast].trim()).trim();
        if (!name) continue;
        const nameKey = normalizeName(name);
        if (seenNames.has(nameKey)) {
          skip++;
          continue;
        }
        const phones =
          iPhone >= 0
            ? (row[iPhone] || '')
                .split(/[\/؛;|]/)
                .map(x => x.trim())
                .filter(Boolean)
            : [];
        for (const p of phones) {
          if (!validPhone(p)) {
            toast('⚠️ شماره تماس ردیف ' + Jalali.toFa(i + 1) + ' معتبر نیست؛ هیچ عضوی وارد نشد');
            return;
          }
        }
        const phoneKeys = phones.map(canonicalPhone).filter(Boolean);
        if (new Set(phoneKeys).size !== phoneKeys.length) {
          toast('⚠️ در ردیف ' + Jalali.toFa(i + 1) + ' یک شماره تکراری است؛ هیچ عضوی وارد نشد');
          return;
        }
        let birth = null;
        const bs = iBirth >= 0 ? latinPhoneDigits((row[iBirth] || '').trim()) : '';
        if (bs) {
          const bm = bs.match(/^(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})$/);
          const jy = bm ? +bm[1] : 0,
            jm = bm ? +bm[2] : 0,
            jd = bm ? +bm[3] : 0;
          if (
            !bm ||
            jy < 1310 ||
            jy > 1470 ||
            jm < 1 ||
            jm > 12 ||
            jd < 1 ||
            jd > Jalali.mLen(jy, jm)
          ) {
            toast('⚠️ تاریخ تولد ردیف ' + Jalali.toFa(i + 1) + ' معتبر نیست؛ هیچ عضوی وارد نشد');
            return;
          }
          birth = { jy, jm, jd };
        }
        for (const key of phoneKeys) {
          if (phoneOwners.has(key)) sharedPhoneCount++;
          phoneOwners.set(key, (phoneOwners.get(key) || 0) + 1);
        }
        const splitList = value =>
          String(value || '')
            .split(/[|؛;]/)
            .map(x => x.trim())
            .filter(Boolean);
        candidates.push({
          id: Store.uid(),
          name,
          phones,
          birth,
          roles: iRole >= 0 ? splitList(row[iRole]) : [],
          group:
            iGroup >= 0 && String(row[iGroup] || '').trim() ? String(row[iGroup]).trim() : 'عمومی',
          note: iNote >= 0 ? String(row[iNote] || '').trim() : '',
          needs: iNeeds >= 0 ? splitList(row[iNeeds]) : [],
        });
        seenNames.add(nameKey);
      }
      if (!candidates.length) {
        toast('ℹ️ عضو جدیدی برای افزودن پیدا نشد' + (skip ? '؛ نام‌های تکراری رد شدند' : ''));
        return;
      }
      const commit = async () => {
        const hadGroups = Array.isArray(d.groups),
          oldGroups = hadGroups ? d.groups.slice() : null;
        const firstNew = d.members.length;
        if (!hadGroups) d.groups = ['عمومی'];
        candidates.forEach(m => {
          if (m.group && !d.groups.includes(m.group)) d.groups.push(m.group);
        });
        d.members.push(...candidates);
        let saved = false;
        try {
          saved = await saveStoreSafe();
        } catch (e) {
          saved = false;
        }
        if (!saved) {
          d.members.splice(firstNew, candidates.length);
          if (hadGroups) d.groups = oldGroups;
          else delete d.groups;
          render();
          toast('⚠️ افزودن گروهی ذخیره نشد؛ اطلاعات قبلی حفظ شد');
          return;
        }
        render();
        toast(
          '✅ ' +
            Jalali.toFa(candidates.length) +
            ' عضو اضافه شد' +
            (skip ? ' — ' + Jalali.toFa(skip) + ' نام تکراری رد شد' : '')
        );
      };
      if (sharedPhoneCount) {
        confirm2(
          'در ' +
            Jalali.toFa(sharedPhoneCount) +
            ' مورد، شماره تماس بین اعضا مشترک است. اگر عمدی است، واردکردن اعضا را ادامه دهید؟',
          commit
        );
        return;
      }
      commit();
    } catch (e) {
      console.error('MCT CSV import:', e);
      toast('⚠️ خواندن فایل ناموفق بود؛ قالب و ستون‌های فایل را بررسی کنید');
    } finally {
      inp.value = '';
    }
  };
  r.readAsText(f);
}
window.exportMembersCSV = exportMembersCSV;
window.importMembersCSV = importMembersCSV;

/* ---- آلارم ---- */
function showBigAlert(min) {
  const d = Store.get();
  if (d.settings.sound) beep(2);
  if (navigator.vibrate) navigator.vibrate([400, 150, 400]);
  const a = document.createElement('div');
  a.className = 'alert-screen';
  a.innerHTML =
    '<div style="font-size:4em">⏰</div><div class="msg">به دکتر بگویید:<br>' +
    Jalali.toFa(min) +
    " دقیقه مانده</div><button class='btn' style='padding:14px 40px;font-size:1.05em' id='okA'>باشه</button>";
  document.body.appendChild(a);
  document.getElementById('okA').onclick = () => a.remove();
}
let AC = null;
function beep(n) {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    for (let i = 0; i < n; i++) {
      const o = AC.createOscillator(),
        g = AC.createGain();
      o.connect(g);
      g.connect(AC.destination);
      o.frequency.value = 880;
      o.type = 'sine';
      const t = AC.currentTime + i * 0.45;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.5, t + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      o.start(t);
      o.stop(t + 0.4);
    }
  } catch (e) {}
}

/* IndexedDB helpers for media storage */
async function storeMediaInIDB(mediaDataURL, type) {
  if (!mediaDataURL) return null;
  const blob = await (async () => {
    const resp = await fetch(mediaDataURL);
    return await resp.blob();
  })();
  const id = 'mct:media:' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
  await idbPut(id, blob);
  return id;
}

async function getMediaFromIDB(id) {
  if (!id) return null;
  const blob = await idbGet(id);
  if (!blob) return null;
  return URL.createObjectURL(blob);
}

/* Debounced list filter for search performance */
const debouncedListFilter = window.debounce ? window.debounce(listFilter, 300) : listFilter;
window.debouncedListFilter = debouncedListFilter;

/* ============ ناوبری ============ */
function pushState() {
  if (route !== 'home') history.pushState({ route: route }, '');
}
window.pushState = pushState;
function goBack() {
  if (history.state && history.state.route) history.back();
  else go('home');
}
window.goBack = goBack;
window.addEventListener('popstate', e => {
  route = (e.state && e.state.route) || 'home';
  if (Store.get().settings.requireLogin && !currentUser()) route = 'login';
  resetUI();
  window._t && clearInterval(window._t);
  window._tick = null;
  render();
});
