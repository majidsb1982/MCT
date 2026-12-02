/**
 * MCT Calendar Module — تقویم شمسی (Jalali)
 * استخراج شده از js/core.js برای ماژول‌بندی
 */

/* ============ تقویم شمسی (jalaali) ============ */
const br = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
const div = (a, b) => ~~(a / b);
const mod = (a, b) => a - ~~(a / b) * b;

function cal(jy) {
  let gy = jy + 621, lJ = -14, jp = br[0], jm, jump = 0, n, i;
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
  let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408;
  return d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
};

const d2g = j => {
  let jj = 4 * j + 139361631;
  jj = jj + div(div(4 * j + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(jj, 1461), 4) * 5 + 308;
  return { gd: div(mod(i, 153), 5) + 1, gm: mod(div(i, 153), 12) + 1, gy: div(jj, 1461) - 100100 + div(8 - (mod(div(i, 153), 12) + 1), 6) };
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

const mLen = (jy, jm) => jm <= 6 ? 31 : jm <= 11 ? 30 : (cal(jy).leap === 0 ? 30 : 29);

const MN = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];
const DN = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];

const toFa = s => String(s).replace(/\d/g, d => "۰۱۲۳۴۵۶۷۸۹"[d]);

const fmt = j => toFa(j.jy + "/" + String(j.jm).padStart(2, "0") + "/" + String(j.jd).padStart(2, "0"));

const today = () => { const d = new Date(); return toJ(d.getFullYear(), d.getMonth() + 1, d.getDate()); };

const toKey = j => j.jy + "-" + String(j.jm).padStart(2, "0") + "-" + String(j.jd).padStart(2, "0");

const fromKey = k => { const p = k.split("-"); return { jy: +p[0], jm: +p[1], jd: +p[2] }; };

const dow = j => { const g = toG(j.jy, j.jm, j.jd); return (new Date(g.gy, g.gm - 1, g.gd).getDay() + 1) % 7; };

const toJ = (gy, gm, gd) => d2j(g2d(gy, gm, gd));

export { cal, g2d, d2g, d2j, toG, mLen, MN, DN, toFa, fmt, today, toKey, fromKey, dow, toJ };
