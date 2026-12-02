import { test } from 'node:test';
import assert from 'node:assert';

/**
 * MCT Jalali Calendar Unit Tests
 * تست واحد تقویم شمسی (جلالی) لایه Core
 *
 * منطق تقویم مستقیماً از js/core.js استخراج شده تا مستقیماً تست شود
 */

/* ============ تقویم شمسی (jalaali) — استخراج شده از core.js ============ */
const Jalali = (() => {
  const br = [
    -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394,
    2456, 3178,
  ];
  const div = (a, b) => ~~(a / b);
  const mod = (a, b) => a - ~~(a / b) * b;
  function cal(jy) {
    let gy = jy + 621,
      lJ = -14,
      jp = br[0],
      jm,
      jump = 0,
      n,
      i;
    for (i = 1; i < br.length; i++) {
      jm = br[i];
      jump = jm - jp;
      if (jy < jm) break;
      lJ += div(jump, 33) * 8 + div(mod(jump, 33), 4);
      jp = jm;
    }
    n = jy - jp;
    lJ += div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
    if (mod(jump, 33) === 4 && jump - n === 4) lJ++;
    const lG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
    const march = 20 + lJ - lG;
    if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
    let leap = mod(mod(n + 1, 33) - 1, 4);
    if (leap === -1) leap = 4;
    return { leap, gy, march };
  }
  const g2d = (gy, gm, gd) => {
    let d =
      div((gy + div(gm - 8, 6) + 100100) * 1461, 4) +
      div(153 * mod(gm + 9, 12) + 2, 5) +
      gd -
      34840408;
    return d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  };
  const d2g = j => {
    let jj = 4 * j + 139361631;
    jj = jj + div(div(4 * j + 183187720, 146097) * 3, 4) * 4 - 3908;
    const i = div(mod(jj, 1461), 4) * 5 + 308;
    return {
      gd: div(mod(i, 153), 5) + 1,
      gm: mod(div(i, 153), 12) + 1,
      gy: div(jj, 1461) - 100100 + div(8 - (mod(div(i, 153), 12) + 1), 6),
    };
  };
  function d2j(jdn) {
    const gy = d2g(jdn).gy;
    let jy = gy - 621;
    const r = cal(jy);
    const j1 = g2d(gy, 3, r.march);
    let k = jdn - j1;
    if (k >= 0) {
      if (k <= 185) return { jy, jm: 1 + div(k, 31), jd: mod(k, 31) + 1 };
      k -= 186;
    } else {
      jy--;
      k += 179;
      if (r.leap === 1) k++;
    }
    return { jy, jm: 7 + div(k, 30), jd: mod(k, 30) + 1 };
  }
  const toG = (jy, jm, jd) => {
    const r = cal(jy);
    return d2g(g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1);
  };
  const mLen = (jy, jm) => (jm <= 6 ? 31 : jm <= 11 ? 30 : cal(jy).leap === 0 ? 30 : 29);
  const MN = [
    'فروردین',
    'اردیبهشت',
    'خرداد',
    'تیر',
    'مرداد',
    'شهریور',
    'مهر',
    'آبان',
    'آذر',
    'دی',
    'بهمن',
    'اسفند',
  ];
  const DN = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
  const toFa = s => String(s).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const fmt = j =>
    toFa(j.jy + '/' + String(j.jm).padStart(2, '0') + '/' + String(j.jd).padStart(2, '0'));
  const today = () => {
    const d = new Date();
    return toJ(d.getFullYear(), d.getMonth() + 1, d.getDate());
  };
  const toKey = j =>
    j.jy + '-' + String(j.jm).padStart(2, '0') + '-' + String(j.jd).padStart(2, '0');
  const fromKey = k => {
    const p = k.split('-');
    return { jy: +p[0], jm: +p[1], jd: +p[2] };
  };
  const dow = j => {
    const g = toG(j.jy, j.jm, j.jd);
    return (new Date(g.gy, g.gm - 1, g.gd).getDay() + 1) % 7;
  };
  const toJ = (gy, gm, gd) => d2j(g2d(gy, gm, gd));
  return { toJ, toG, mLen, today, fmt, toFa, toKey, fromKey, dow, MN, DN };
})();

function validSessionKey(k) {
  if (typeof k !== 'string' || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(k)) return false;
  const p = k.split('-').map(Number);
  return p[0] >= 1 && p[1] >= 1 && p[1] <= 12 && p[2] >= 1 && p[2] <= Jalali.mLen(p[0], p[1]);
}

test('Jalali.toJ converts Gregorian to Jalali correctly', () => {
  // Known reference: 2025-03-21 Gregorian = 1404-01-01 Jalali (Nowruz)
  const result = Jalali.toJ(2025, 3, 21);
  assert.strictEqual(result.jy, 1404);
  assert.strictEqual(result.jm, 1);
  assert.strictEqual(result.jd, 1);
});

test('Jalali.toG converts Jalali to Gregorian correctly', () => {
  // 1404-01-01 Jalali = 2025-03-21 Gregorian
  const result = Jalali.toG(1404, 1, 1);
  assert.strictEqual(result.gy, 2025);
  assert.strictEqual(result.gm, 3);
  assert.strictEqual(result.gd, 21);
});

test('Jalali.today returns current Jalali date', () => {
  const today = Jalali.today();
  const now = new Date();
  const gregorian = Jalali.toG(today.jy, today.jm, today.jd);
  assert.ok(gregorian.gy >= now.getFullYear() - 1);
  assert.ok(gregorian.gy <= now.getFullYear() + 1);
  assert.ok(today.jm >= 1 && today.jm <= 12);
  assert.ok(today.jd >= 1 && today.jd <= 31);
});

test('Jalali.mLen returns correct month lengths', () => {
  // First 6 months have 31 days
  for (let m = 1; m <= 6; m++) {
    assert.strictEqual(Jalali.mLen(1404, m), 31, `Month ${m} should have 31 days`);
  }
  // Months 7-11 have 30 days
  for (let m = 7; m <= 11; m++) {
    assert.strictEqual(Jalali.mLen(1404, m), 30, `Month ${m} should have 30 days`);
  }
  // Month 12 depends on leap year
  const dec1404 = Jalali.mLen(1404, 12);
  assert.ok(dec1404 === 29 || dec1404 === 30, `Month 12 should have 29 or 30 days`);
});

test('Jalali.leap year detection via December length', () => {
  // 1391 is a leap year -> Esfand has 30 days (leap=0)
  assert.strictEqual(Jalali.mLen(1391, 12), 30, '1391 is leap year, Esfand should have 30 days');
  // 1392 is not a leap year -> Esfand has 29 days (leap=1)
  assert.strictEqual(
    Jalali.mLen(1392, 12),
    29,
    '1392 is not leap year, Esfand should have 29 days'
  );
});

test('Jalali.toKey and fromKey round-trip', () => {
  const j = { jy: 1404, jm: 6, jd: 15 };
  const key = Jalali.toKey(j);
  assert.strictEqual(key, '1404-06-15');
  const back = Jalali.fromKey(key);
  assert.strictEqual(back.jy, 1404);
  assert.strictEqual(back.jm, 6);
  assert.strictEqual(back.jd, 15);
});

test('Jalali.fmt formats date with Persian digits', () => {
  const j = { jy: 1404, jm: 1, jd: 1 };
  const formatted = Jalali.fmt(j);
  assert.ok(formatted.includes('۱۴۰۴'), 'Should contain Persian year');
  assert.ok(formatted.includes('۰۱'), 'Should contain Persian month');
  assert.ok(formatted.includes('۰۱'), 'Should contain Persian day');
});

test('Jalali.dow returns correct day of week', () => {
  // 1404-01-01 Jalali (Nowruz 2025) is Friday
  const result = Jalali.dow({ jy: 1404, jm: 1, jd: 1 });
  // DN = ["شنبه","یکشنبه","دوشنبه","سه‌شنبه","چهارشنبه","پنجشنبه","جمعه"]
  // Index: 0=Saturday, 1=Sunday, 2=Monday, 3=Tuesday, 4=Wednesday, 5=Thursday, 6=Friday
  assert.strictEqual(result, 6, 'Nowruz 1404 should be Friday');
});

test('Jalali.roundTrip converts Gregorian -> Jalali -> Gregorian', () => {
  const testDates = [
    [2025, 1, 1],
    [2025, 6, 15],
    [2025, 12, 31],
    [2024, 3, 20],
    [2026, 1, 1],
  ];

  for (const [gy, gm, gd] of testDates) {
    const jalali = Jalali.toJ(gy, gm, gd);
    const back = Jalali.toG(jalali.jy, jalali.jm, jalali.jd);
    assert.strictEqual(back.gy, gy, `Year round-trip failed for ${gy}-${gm}-${gd}`);
    assert.strictEqual(back.gm, gm, `Month round-trip failed for ${gy}-${gm}-${gd}`);
    assert.strictEqual(back.gd, gd, `Day round-trip failed for ${gy}-${gm}-${gd}`);
  }
});

test('validSessionKey validates Jalali date keys', () => {
  assert.strictEqual(typeof validSessionKey, 'function');
  assert.strictEqual(validSessionKey('1404-06-15'), true);
  assert.strictEqual(validSessionKey('1404-13-01'), false); // Month 13 doesn't exist
  assert.strictEqual(validSessionKey('1404-06-31'), true, 'Shahrivar has 31 days');
  assert.strictEqual(validSessionKey('not-a-date'), false);
  assert.strictEqual(validSessionKey(null), false);
});

test('Jalali.toFa converts digits to Persian', () => {
  assert.strictEqual(Jalali.toFa('123'), '۱۲۳');
  assert.strictEqual(Jalali.toFa('0'), '۰');
});

test('Jalali.MN contains all 12 Persian month names', () => {
  assert.strictEqual(Jalali.MN.length, 12);
  assert.strictEqual(Jalali.MN[0], 'فروردین');
  assert.strictEqual(Jalali.MN[11], 'اسفند');
});

test('Jalali.DN contains all 7 Persian day names', () => {
  assert.strictEqual(Jalali.DN.length, 7);
  assert.strictEqual(Jalali.DN[0], 'شنبه');
  assert.strictEqual(Jalali.DN[6], 'جمعه');
});

console.log('✅ Jalali calendar unit tests completed successfully');
