// Jharokha engine: sun position, route, seat scoring. Pure functions, no DOM.
const R = Math.PI / 180, D = 180 / Math.PI;
const norm = a => ((a % 360) + 360) % 360;

// Solar position (NOAA-style low-precision, good to ~0.5 deg)
function sunPos(t, lat, lon) {
  const n = t / 864e5 + 2440587.5 - 2451545.0;
  const L = norm(280.460 + 0.9856474 * n), g = norm(357.528 + 0.9856003 * n) * R;
  const lam = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * R;
  const eps = (23.439 - 4e-7 * n) * R;
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam));
  const dec = Math.asin(Math.sin(eps) * Math.sin(lam));
  const gmst = norm((18.697374558 + 24.06570982441908 * n) * 15);
  const ha = (gmst + lon) * R - ra;
  const la = lat * R;
  const el = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha));
  const az = Math.atan2(-Math.cos(dec) * Math.sin(ha), Math.sin(dec) * Math.cos(la) - Math.cos(dec) * Math.cos(ha) * Math.sin(la));
  return { el: el * D, az: norm(az * D), subLat: dec * D, subLon: ((ra * D - gmst + 540) % 360) - 180 };
}

// Time zones: local wall time in an IANA zone -> UTC ms
function tzOffset(t, tz) {
  const p = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(t));
  const v = k => +p.find(x => x.type === k).value;
  return Date.UTC(v('year'), v('month') - 1, v('day'), v('hour'), v('minute'), v('second')) - t;
}
function localToUtc(dateStr, timeStr, tz) {
  const [y, m, d] = dateStr.split('-').map(Number), [hh, mm] = timeStr.split(':').map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  let t = guess - tzOffset(guess, tz);
  t = guess - tzOffset(t, tz);
  return t;
}
function fmtTime(t, tz) {
  return new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(t));
}

// Great circle
function gcDist(a, b) {
  const p1 = a.lat * R, p2 = b.lat * R, dl = (b.lon - a.lon) * R;
  return Math.acos(Math.min(1, Math.sin(p1) * Math.sin(p2) + Math.cos(p1) * Math.cos(p2) * Math.cos(dl)));
}
function gcPoint(a, b, f, d) {
  const p1 = a.lat * R, l1 = a.lon * R, p2 = b.lat * R, l2 = b.lon * R;
  const A = Math.sin((1 - f) * d) / Math.sin(d), B = Math.sin(f * d) / Math.sin(d);
  const x = A * Math.cos(p1) * Math.cos(l1) + B * Math.cos(p2) * Math.cos(l2);
  const y = A * Math.cos(p1) * Math.sin(l1) + B * Math.cos(p2) * Math.sin(l2);
  const z = A * Math.sin(p1) + B * Math.sin(p2);
  return { lat: Math.atan2(z, Math.hypot(x, y)) * D, lon: Math.atan2(y, x) * D };
}
function bearing(a, b) {
  const p1 = a.lat * R, p2 = b.lat * R, dl = (b.lon - a.lon) * R;
  return norm(Math.atan2(Math.sin(dl) * Math.cos(p2), Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl)) * D);
}
const kmOf = rad => rad * 6371;
function estDuration(a, b) { return Math.round(kmOf(gcDist(a, b)) / 850 * 60 + 35); }

// Apparent horizon dip at altitude (deg): ~1.76 arcmin * sqrt(metres)
const dip = m => 1.76 * Math.sqrt(Math.max(0, m)) / 60;

// Build minute-by-minute flight
function simulate(o, dst, depUtc, mins, ac) {
  const d = gcDist(o, dst), pts = [];
  const climb = Math.min(22, mins / 3), desc = Math.min(25, mins / 3);
  for (let i = 0; i <= mins; i++) {
    const f = i / mins, p = d > 1e-6 ? gcPoint(o, dst, f, d) : { lat: o.lat, lon: o.lon };
    const q = d > 1e-6 ? gcPoint(o, dst, Math.min(1, f + 1e-3), d) : p;
    const hdg = i === mins ? (pts.length ? pts[pts.length - 1].hdg : 0) : bearing(p, q);
    const alt = i < climb ? 11000 * i / climb : i > mins - desc ? 11000 * (mins - i) / desc : 11000;
    const phase = i < climb ? 'climb' : i > mins - desc ? 'descent' : 'cruise';
    const t = depUtc + i * 6e4, s = sunPos(t, p.lat, p.lon);
    const rel = norm(s.az - hdg), side = Math.sin(rel * R); // >0 right, <0 left
    const hz = -dip(alt), up = s.el > hz;
    // how hard the sun comes through a side window
    let ef = 0;
    if (up) ef = s.el < 0 ? 0.7 : s.el < 30 ? 1 : s.el < 60 ? 1 - (s.el - 30) / 30 * 0.75 : 0.12;
    const pw = phase === 'cruise' ? 1 : 2;
    const winMul = ac && ac.dimmable ? 1.3 : 1;
    const right = ef * Math.max(0, side) * pw * winMul, left = ef * Math.max(0, -side) * pw * winMul;
    pts.push({ i, t, ...p, hdg, alt, phase, el: s.el, az: s.az, rel, side, up, hz, ef, right, left, sub: [s.subLon, s.subLat] });
  }
  return pts;
}

// Side scores and recommendations per mode
function analyse(all) {
  const pts = all.slice(1); // one entry per flown minute
  const sum = (f) => pts.reduce((a, p) => a + f(p), 0);
  const L = sum(p => p.left), Rt = sum(p => p.right);
  const directL = pts.filter(p => p.left > 0.3).length, directR = pts.filter(p => p.right > 0.3).length;
  const lowL = pts.filter(p => p.left > 0.3 && p.el < 20).length, lowR = pts.filter(p => p.right > 0.3 && p.el < 20).length;
  const phaseSun = ph => ({ L: pts.filter(p => p.phase === ph && p.left > 0.3).length, R: pts.filter(p => p.phase === ph && p.right > 0.3).length });
  // golden: sun near the apparent horizon, on a side
  const gold = s => pts.filter(p => p.up && p.el < 8 && (s === 'L' ? p.side < -0.25 : p.side > 0.25)).length;
  // glory: sun high-ish, during cruise, seat on the side away from the sun
  const glory = s => pts.filter(p => p.phase === 'cruise' && p.el > 15 && (s === 'L' ? p.side > 0.2 : p.side < -0.2)).length;
  // aurora: dark sky at high latitude, north-facing side
  const dark = pts.filter(p => p.el < -12 && Math.abs(p.lat) > 55);
  const northSide = s => dark.filter(p => { const rn = Math.sin(norm(0 - p.hdg) * R); return s === 'L' ? rn < -0.3 : rn > 0.3; }).length;
  const day = pts.filter(p => p.up).length, night = pts.length - day;
  // Total glare decides the shade side. When that is close (within 15%), minutes of direct sun decide
  const gap = Math.abs(L - Rt) / Math.max(1, L + Rt), dGap = Math.abs(directL - directR);
  const shadeSide = gap < 0.15 && dGap > 15 ? (directL < directR ? 'L' : 'R') : gap < 0.05 ? 'either' : (L < Rt ? 'L' : 'R');
  return {
    L, R: Rt, directL, directR, lowL, lowR, climb: phaseSun('climb'), descent: phaseSun('descent'),
    goldL: gold('L'), goldR: gold('R'), gloryL: glory('L'), gloryR: glory('R'),
    auroraMins: dark.length, auroraL: northSide('L'), auroraR: northSide('R'), day, night,
    shadeSide,
  };
}

// Sunrise / sunset crossings at the plane's apparent horizon
function events(pts) {
  const ev = [];
  for (let k = 1; k < pts.length; k++) {
    const a = pts[k - 1], b = pts[k];
    const ua = a.el - a.hz, ub = b.el - b.hz;
    if (ua <= 0 && ub > 0) ev.push({ kind: 'sunrise', p: b });
    if (ua > 0 && ub <= 0) ev.push({ kind: 'sunset', p: b });
  }
  return ev;
}
const where = rel => { const s = Math.sin(rel * R), c = Math.cos(rel * R); if (c > 0.85) return 'ahead'; if (c < -0.85) return 'behind'; return s > 0 ? 'right' : 'left'; };

// Runways: pick landing direction from wind-from bearing
function landingDir(ap, windFrom) {
  if (!ap.rw) return null;
  let best = null;
  for (const r of ap.rw) for (const [id, h] of [[r[0], r[1]], [r[2], norm(r[1] + 180)]]) {
    const diff = Math.abs(((h - windFrom + 540) % 360) - 180);
    if (!best || diff < best.diff) best = { id, h, diff };
  }
  return best;
}

if (typeof module !== 'undefined') module.exports = { sunPos, localToUtc, tzOffset, fmtTime, gcDist, simulate, analyse, events, where, estDuration, kmOf, landingDir, norm };
