// Story studio: 1080x1920 cards for Instagram stories and WhatsApp status, plus a moving story video.
{
const { $, esc, hm, when, sideWord } = JK;
const W = 1080, H = 1920;
const AIR = window.JK_AIRLINES || {}, Q = new URLSearchParams(location.search);
const SH = { tpl: 'depart', photo: null, seat: false, caption: '', badges: true, theme: AIR[Q.get('airline')] ? Q.get('airline') : null, logos: {}, logoWhite: true };
const SHOWAIR = !!SH.theme; // airline styles are a partner concept: only on ?airline= links
const T = () => SH.theme && AIR[SH.theme];
const ACC = () => (T() ? T().accent : '#ffd08a');
// Airline colours over the flight's own sky, so the card still carries the light of that flight
function tint(ctx, alpha = .8) {
  const t = T(); if (!t) return;
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, t.c1); g.addColorStop(1, t.c2);
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
}
// The partner's logo, drawn white by default so any official file reads on the airline colour
function logoImage(id) {
  const im = SH.logos[id]; if (!im) return null; if (!SH.logoWhite) return im;
  const c = document.createElement('canvas'); c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height;
  const x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); return c;
}
// Fixed line on every airline-styled card
function concept(ctx) { const t = T(); if (!t) return; txt(ctx, `Concept by Jharokha · not affiliated with ${t.name}`, W / 2, H - 46, 24, 400, .62, 'center'); }
const TPLS = [['before', 'Before the flight'], ['after', 'After the flight'], ['depart', 'Taking off'], ['ticket', 'Sky pass'], ['route', 'Route'], ['photo', 'Window photo'], ['landed', 'Landed']];

// ---------- helpers ----------
const R = () => JK.run;
const font = (size, weight = 400) => `${weight} ${size}px Inter, system-ui, sans-serif`;
function txt(ctx, s, x, y, size, weight = 400, alpha = 1, align = 'left', ls = 0) {
  ctx.font = font(size, weight); ctx.fillStyle = `rgba(255,255,255,${alpha})`; ctx.textAlign = align;
  try { ctx.letterSpacing = ls + 'px'; } catch (e) {}
  ctx.fillText(s, x, y);
  try { ctx.letterSpacing = '0px'; } catch (e) {}
}
// Shrink text until it fits a width
function fit(ctx, s, max, size, weight) { let z = size; ctx.font = font(z, weight); while (z > 24 && ctx.measureText(s).width > max) { z -= 4; ctx.font = font(z, weight); } return z; }
// Wrap to at most n lines
function wrap(ctx, s, x, y, max, size, weight = 300, alpha = 1, lh = 1.15, n = 3) {
  ctx.font = font(size, weight); const words = String(s).split(/\s+/); let line = '', lines = [];
  for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > max && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line); lines = lines.slice(0, n);
  lines.forEach((l, i) => txt(ctx, l, x, y + i * size * lh, size, weight, alpha));
  return y + lines.length * size * lh;
}
const skyAt = i => { const r = R(); return r.pts[Math.max(0, Math.min(r.pts.length - 1, i))].el; };
function skyStops(ctx, x0, y0, x1, y1, n = 24) { const r = R(), g = ctx.createLinearGradient(x0, y0, x1, y1); for (let k = 0; k <= n; k++) g.addColorStop(k / n, JK.skyMid(r.pts[Math.round(k / n * (r.pts.length - 1))].el)); return g; }
// Full sky for one moment: zenith to horizon, plus stars at night
function skyFill(ctx, el, w = W, h = H) {
  const z = JK.pal(JK.ZEN, el), hz = JK.pal(JK.HOR, el), g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, JK.rgb(z)); g.addColorStop(.55, JK.rgb(JK.mix(z, hz, .55))); g.addColorStop(1, JK.rgb(hz));
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  if (el < -6) { let s = 11; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280; ctx.fillStyle = '#fff'; for (let i = 0; i < 160; i++) { ctx.globalAlpha = Math.min(1, (-6 - el) / 8) * (rnd() * .7 + .2); ctx.beginPath(); ctx.arc(rnd() * w, rnd() * h * .8, rnd() * 2.2 + .6, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
}
function brand(ctx, y = 150) {
  const t = T();
  if (t) {
    const im = logoImage(SH.theme);
    if (im) { const s = Math.min(420 / im.width, 120 / im.height); const h = im.height * s; ctx.drawImage(im, 90, y - 70 + (120 - h) / 2, im.width * s, h); }
    else txt(ctx, t.name, 90, y + 14, fit(ctx, t.name, 560, 50, 600), 600, 1);
    txt(ctx, 'with jharokha', W - 90, y + 6, 28, 400, .75, 'right');
    return;
  }
  ctx.save(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(90, y + 18); ctx.lineTo(90, y - 22); ctx.arc(112, y - 22, 22, Math.PI, 0); ctx.lineTo(134, y + 18); ctx.stroke();
  ctx.fillStyle = '#ffb25e'; ctx.beginPath(); ctx.arc(112, y - 10, 8, 0, 7); ctx.fill(); ctx.restore();
  txt(ctx, 'jharokha', 156, y + 10, 38, 500, .95);
  txt(ctx, location.host.replace(/^www\./, ''), W - 90, y + 6, 26, 400, .7, 'right');
}
function plane(ctx, x, y, s = 1, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.fillStyle = '#fff'; ctx.beginPath();
  ctx.moveTo(0, -34); ctx.lineTo(8, -10); ctx.lineTo(34, 6); ctx.lineTo(34, 14); ctx.lineTo(8, 6); ctx.lineTo(6, 26); ctx.lineTo(14, 34); ctx.lineTo(-14, 34); ctx.lineTo(-6, 26); ctx.lineTo(-8, 6); ctx.lineTo(-34, 14); ctx.lineTo(-34, 6); ctx.lineTo(-8, -10); ctx.closePath(); ctx.fill(); ctx.restore();
}
function stripBar(ctx, x, y, w, h, marker) {
  const r = R(); ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.clip(); ctx.fillStyle = skyStops(ctx, x, 0, x + w, 0); ctx.fillRect(x, y, w, h); ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.stroke();
  r.ev.forEach(e => { const ex = x + e.p.i / r.mins * w; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, y + h / 2, 7, 0, 7); ctx.fill(); txt(ctx, e.kind, ex, y + h + 40, 26, 400, .85, 'center'); });
  if (marker != null) { const mx = x + marker / r.mins * w; ctx.fillStyle = '#fff'; ctx.fillRect(mx - 2, y - 14, 4, h + 28); }
}
function facts() {
  const r = R(), { o, d, dep, mins, a, ev, pick: p } = r;
  const day = new Intl.DateTimeFormat('en-GB', { timeZone: o.tz, weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(dep));
  const h = JK.tzShift(), sunsets = ev.filter(e => e.kind === 'sunset').length, sunrises = ev.length - sunsets;
  const km = Math.round(kmOf(gcDist(o, d))).toLocaleString('en');
  const highlight = a.day >= mins && mins > 300 ? 'Chasing the sun. It never sets on this flight.'
    : ev.length ? (w => `${ev[0].kind === 'sunset' ? 'Sunset' : 'Sunrise'} ${/into/.test(w) ? w : 'at ' + w}`)(when(ev[0], mins, o, d))
    : a.day ? 'Daylight all the way' : 'A night flight under the stars';
  const daysTo = Math.ceil((dep - Date.now()) / 864e5);
  const countdown = daysTo > 1 ? `In ${daysTo} days` : daysTo === 1 ? 'Tomorrow' : dep > Date.now() ? 'Today' : null;
  return { day, h, sunsets, sunrises, km, highlight, seat: `${p.row}${p.letter}`, side: sideWord(p.s), countdown, badges: (window.JKX && JKX.badges ? JKX.badges() : []) };
}
const quickCaptions = () => { const r = R(); return ['Off we go', 'Ghar ja raha hoon', `Next stop: ${r.d.city}`, `${r.d.city}, here I come`, 'Window seat, always', 'Udd chale']; };

// ---------- templates ----------
function caption(ctx, y, size = 64) { if (!SH.caption) return y; return wrap(ctx, SH.caption, 90, y, W - 180, size, 300, 1, 1.12, 2) + 10; }
function drawDepart(ctx, at) {
  const r = R(), { o, d, dep, mins } = r, f = facts();
  ctx.fillStyle = skyStops(ctx, 0, 0, 0, H); ctx.fillRect(0, 0, W, H); ctx.fillStyle = 'rgba(8,14,34,.28)'; ctx.fillRect(0, 0, W, H);
  tint(ctx, .74); brand(ctx);
  let y = SH.caption ? caption(ctx, 360) : (txt(ctx, f.countdown ? f.countdown : 'Taking off', 90, 420, 44, 400, .85), 420);
  const top = Math.max(640, y + 220);
  txt(ctx, o.code, 84, top, 230, 200, 1, 'left', -8);
  txt(ctx, `${o.city} · ${fmtTime(dep, o.tz)}`, 92, top + 75, 40, 400, .85);
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 4; ctx.setLineDash([2, 18]); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(140, top + 150); ctx.lineTo(140, top + 370); ctx.stroke(); ctx.restore();
  plane(ctx, 140, top + 260, 1, Math.PI);
  txt(ctx, d.code, 84, top + 610, 230, 200, 1, 'left', -8);
  txt(ctx, `${d.city} · ${fmtTime(dep + mins * 6e4, d.tz)} local`, 92, top + 685, 40, 400, .85);
  ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.beginPath(); ctx.roundRect(70, 1480, W - 140, 300, 40); ctx.fill();
  const cols = [['Date', f.day], ['In the sky', hm(mins)], SH.seat ? ['Seat', f.seat] : ['Distance', f.km + ' km']];
  cols.forEach(([k, v], i) => { const x = 120 + i * 300; txt(ctx, k, x, 1555, 30, 400, .7); txt(ctx, v, x, 1615, 48, 400, 1); });
  txt(ctx, f.highlight, 120, 1720, 34, 400, .92);
}
function drawTicket(ctx) {
  const r = R(), { o, d, dep, mins } = r, f = facts();
  skyFill(ctx, skyAt(Math.round(mins / 2)));
  ctx.fillStyle = 'rgba(8,14,34,.22)'; ctx.fillRect(0, 0, W, H);
  tint(ctx, .8); brand(ctx);
  if (SH.caption) caption(ctx, 330, 60);
  // ticket body with two notches
  const x = 70, y = 520, w = W - 140, h = 1180, cut = 870;
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, 44); ctx.clip();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.moveTo(x + 34, y + cut); ctx.arc(x, y + cut, 34, 0, Math.PI * 2); ctx.moveTo(x + w + 34, y + cut); ctx.arc(x + w, y + cut, 34, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fill('evenodd'); ctx.restore();
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x, y, w, h, 44); ctx.stroke(); ctx.restore();
  txt(ctx, 'SKY PASS', x + 60, y + 90, 30, 600, .75, 'left', 6);
  txt(ctx, f.day, x + w - 60, y + 90, 32, 400, .85, 'right');
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3; ctx.setLineDash([2, 14]); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + 60, y + 165); ctx.lineTo(x + w / 2 - 60, y + 165); ctx.moveTo(x + w / 2 + 60, y + 165); ctx.lineTo(x + w - 60, y + 165); ctx.stroke(); ctx.restore();
  plane(ctx, x + w / 2, y + 165, .85, Math.PI / 2);
  txt(ctx, o.code, x + 56, y + 335, 160, 200, 1, 'left', -6); txt(ctx, d.code, x + w - 56, y + 335, 160, 200, 1, 'right', -6);
  txt(ctx, o.city, x + 62, y + 392, 34, 400, .85); txt(ctx, d.city, x + w - 62, y + 392, 34, 400, .85, 'right');
  const rows = [['Departs', fmtTime(dep, o.tz)], ['Arrives', fmtTime(dep + mins * 6e4, d.tz)], ['In the sky', hm(mins)]];
  rows.forEach(([k, v], i) => { const cx = x + 60 + i * ((w - 120) / 3); txt(ctx, k, cx, y + 480, 28, 400, .7); txt(ctx, v, cx, y + 540, 52, 300, 1); });
  const rows2 = [['Window', SH.seat ? f.seat : f.side + ' side'], ['Distance', f.km + ' km'], ['Time zones', Math.abs(f.h) < 1 ? 'Same' : `${f.h > 0 ? '+' : ''}${f.h}h`]];
  rows2.forEach(([k, v], i) => { const cx = x + 60 + i * ((w - 120) / 3); txt(ctx, k, cx, y + 640, 28, 400, .7); txt(ctx, v, cx, y + 700, 44, 300, 1); });
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.setLineDash([10, 12]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 50, y + cut); ctx.lineTo(x + w - 50, y + cut); ctx.stroke(); ctx.restore();
  // "sky barcode": one bar per slice of the flight, coloured by the sky outside
  const n = 64, bw = (w - 120) / n;
  for (let k = 0; k < n; k++) { ctx.fillStyle = JK.skyMid(skyAt(Math.round(k / (n - 1) * mins))); const bh = 120 + 60 * Math.abs(Math.sin(k * 1.7)); ctx.fillRect(x + 60 + k * bw, y + cut + 50 + (180 - bh) / 2, Math.max(2, bw - 3), bh); }
  txt(ctx, f.highlight, x + 60, y + h - 50, 30, 400, .85);
}
function globe(ctx, cx, cy, S, i, labels = true) {
  const r = R(), { o, d, mins } = r, mid = r.pts[Math.floor(r.pts.length / 2)];
  if (!window.d3) return;
  {
    const proj = d3.geoOrthographic().scale(S / 2).translate([cx, cy]).rotate([-mid.lon, -Math.max(-60, Math.min(60, mid.lat)) * .8]).clipAngle(90), path = d3.geoPath(proj, ctx);
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, S / 2, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); path(d3.geoGraticule10()); ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 1; ctx.stroke();
    if (window.__land) { ctx.beginPath(); path(window.__land); ctx.fillStyle = 'rgba(255,255,255,.32)'; ctx.fill(); }
    const p = r.pts[i], anti = [p.sub[0] + 180, -p.sub[1]];
    ctx.beginPath(); path(d3.geoCircle().center(anti).radius(90)()); ctx.fillStyle = 'rgba(3,8,22,.4)'; ctx.fill();
    const line = arr => ({ type: 'LineString', coordinates: arr.map(q => [q.lon, q.lat]) });
    ctx.beginPath(); path(line(r.pts.filter((_, k) => k % 4 === 0 || k === mins))); ctx.setLineDash([3, 12]); ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 4; ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); path(line(r.pts.slice(0, i + 1).filter((_, k) => k % 3 === 0).concat([p]))); ctx.strokeStyle = ACC(); ctx.lineWidth = 8; ctx.stroke();
    const pin = (q, label) => { const xy = proj([q.lon, q.lat]); if (!xy) return; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(xy[0], xy[1], 10, 0, 7); ctx.fill(); if (labels) txt(ctx, label, xy[0] + 18, xy[1] - 16, Math.round(S / 22), 600, 1); };
    pin(o, o.code); pin(d, d.code);
    const xy = proj([p.lon, p.lat]); if (xy) { ctx.fillStyle = ACC(); ctx.beginPath(); if (i < mins) { ctx.arc(xy[0], xy[1], 18, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.stroke(); } }
    ctx.restore();
  }
}
function drawRoute(ctx, at) {
  const r = R(), { o, d, mins } = r, f = facts();
  const i = at == null ? Math.round(mins / 2) : at;
  skyFill(ctx, skyAt(i));
  ctx.fillStyle = 'rgba(8,14,34,.25)'; ctx.fillRect(0, 0, W, H);
  tint(ctx, .78); brand(ctx);
  let y = SH.caption ? caption(ctx, 340) : 330;
  globe(ctx, W / 2, Math.max(860, y + 480), 880, i);
  txt(ctx, `${o.city} to ${d.city}`, 90, 1560, fit(ctx, `${o.city} to ${d.city}`, W - 180, 76, 300), 300, 1);
  txt(ctx, `${f.km} km · ${hm(mins)} · ${f.day}`, 92, 1630, 36, 400, .85);
  const ov = JK.overText ? JK.overText(r) : '';
  txt(ctx, ov || f.highlight, 92, 1700, fit(ctx, ov || f.highlight, W - 184, 32, 400), 400, .8);
}
function drawPhoto(ctx) {
  const r = R(), f = facts(), p = r.pts[Math.min(JK.state.minute, r.pts.length - 1)];
  if (SH.photo) { const im = SH.photo, s = Math.max(W / im.width, H / im.height), w = im.width * s, h = im.height * s; ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); }
  else { skyFill(ctx, p.el); txt(ctx, 'Add your window photo', W / 2, H / 2 - 40, 52, 300, .9, 'center'); txt(ctx, 'Tap "Choose photo" below', W / 2, H / 2 + 20, 34, 400, .7, 'center'); }
  let g = ctx.createLinearGradient(0, H * .5, 0, H); g.addColorStop(0, 'rgba(6,10,26,0)'); g.addColorStop(1, 'rgba(6,10,26,.78)'); ctx.fillStyle = g; ctx.fillRect(0, H * .5, W, H * .5);
  if (T()) { ctx.save(); ctx.globalAlpha = .9; ctx.fillStyle = T().c1; ctx.fillRect(0, 0, W, 250); ctx.restore(); }
  g = ctx.createLinearGradient(0, 0, 0, 420); g.addColorStop(0, 'rgba(6,10,26,.5)'); g.addColorStop(1, 'rgba(6,10,26,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 420);
  brand(ctx);
  if (SH.caption) caption(ctx, 300, 60);
  txt(ctx, `${r.o.code} → ${r.d.code}`, 84, 1410, 140, 200, 1, 'left', -4);
  const lat = `${Math.abs(p.lat).toFixed(0)}°${p.lat >= 0 ? 'N' : 'S'} ${Math.abs(p.lon).toFixed(0)}°${p.lon >= 0 ? 'E' : 'W'}`;
  const sun = !p.up ? 'night outside' : `sun ${Math.max(0, Math.round(p.el))}° up, ${where(p.rel)}`;
  const z = JK.zoneFor(p.i, r.mins, r.o, r.d);
  txt(ctx, `${fmtTime(p.t, z.tz)} ${z.city} time · near ${lat} · ${sun}`, 92, 1480, fit(ctx, `${fmtTime(p.t, z.tz)} ${z.city} time · near ${lat} · ${sun}`, W - 184, 32, 400), 400, .88);
  stripBar(ctx, 90, 1560, W - 180, 56, JK.state.minute);
  txt(ctx, `${f.day} · ${hm(r.mins)} flight${SH.seat ? ' · seat ' + f.seat : ''}`, 92, 1760, 32, 400, .8);
}
function drawLanded(ctx) {
  const r = R(), { d, mins } = r, f = facts();
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0a1230'); g.addColorStop(1, JK.skyMid(r.pts[r.pts.length - 1].el)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  tint(ctx, .82); brand(ctx);
  txt(ctx, SH.caption ? '' : 'Landed in', 90, 410, 56, 300, .85);
  if (SH.caption) caption(ctx, 330, 56);
  txt(ctx, d.city, 84, 570, fit(ctx, d.city, W - 170, 190, 200), 200, 1, 'left', -6);
  stripBar(ctx, 90, 680, W - 180, 100);
  txt(ctx, 'The sky outside my window, start to finish', 90, 880, 30, 400, .7);
  const stats = [[hm(mins), 'in the sky'], [f.km + ' km', 'flown'], [Math.abs(f.h) < 1 ? 'Same' : `${f.h > 0 ? '+' : ''}${f.h}h`, 'time zones'], [`${f.sunsets} · ${f.sunrises}`, 'sunsets · sunrises']];
  stats.forEach(([v, k], i) => { const x = 90 + (i % 2) * 460, y = 1050 + Math.floor(i / 2) * 210; txt(ctx, v, x, y, 92, 200, 1, 'left', -3); txt(ctx, k, x + 4, y + 54, 32, 400, .75); });
  if (SH.badges && f.badges.length) {
    let bx = 90, by = 1500; ctx.font = font(30, 500);
    f.badges.slice(0, 4).forEach(b => { const w = ctx.measureText(b.t).width + 56; if (bx + w > W - 90) { bx = 90; by += 84; } ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.beginPath(); ctx.roundRect(bx, by, w, 64, 32); ctx.fill(); txt(ctx, b.t, bx + 28, by + 43, 30, 500, 1); bx += w + 16; });
  }
  txt(ctx, `${r.o.code} to ${d.code} · ${f.day}${SH.seat ? ' · seat ' + f.seat : ''}`, 90, 1780, 34, 400, .85);
}
// ---------- before and after: the flight as a story, for social media ----------
const KIND = { sunset: '#ff8a5c', sunrise: '#ffb25e', aurora: '#7dffc4', glory: '#ffd08a', water: '#8ec8ff', land: '#d9c7a0' };
// The moments worth a line on the card: sky events first, then the places below, in flight order
function moments(n = 6) {
  const rows = (JK.storyRows ? JK.storyRows() : []).filter(x => KIND[x.kind]);
  const sky = rows.filter(x => !['land', 'water'].includes(x.kind)), places = rows.filter(x => ['land', 'water'].includes(x.kind));
  return sky.concat(places.slice(0, Math.max(0, n - sky.length))).slice(0, n).sort((a, b) => a.i - b.i);
}
function placesSeen() {
  const regs = (JK.regions && JK.regions()) || [], land = [...new Set(regs.filter(x => !x.water).map(x => x.name))], sea = [...new Set(regs.filter(x => x.water && x.to - x.from >= 25).map(x => x.name))];
  return { land, sea };
}
const listText = l => l.length < 2 ? (l[0] || '') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];
function drawBefore(ctx) {
  const r = R(), { o, d, dep, mins } = r, f = facts();
  ctx.fillStyle = skyStops(ctx, 0, 0, 0, H); ctx.fillRect(0, 0, W, H); ctx.fillStyle = 'rgba(8,14,34,.42)'; ctx.fillRect(0, 0, W, H);
  tint(ctx, .74); brand(ctx);
  let y = SH.caption ? caption(ctx, 340, 60) : (txt(ctx, f.countdown || 'Up next', 90, 380, 44, 400, .85), 380);
  y += 150;
  txt(ctx, `${o.code} → ${d.code}`, 84, y, 150, 200, 1, 'left', -5);
  txt(ctx, `${o.city} to ${d.city} · ${fmtTime(dep, o.tz)}`, 92, y + 70, fit(ctx, `${o.city} to ${d.city} · ${fmtTime(dep, o.tz)}`, W - 184, 40, 400), 400, .85);
  y += 130;
  const list = moments(6), step = 128, block = 90 + Math.max(1, list.length) * step, room = 1620 - y;
  const spare = room - block - 40;
  if (spare > 360) { const S = Math.min(620, spare - 40); globe(ctx, W / 2, y + S / 2 + 10, S, 0); y += S + 60; }
  else y += Math.max(0, (room - block) / 2);
  txt(ctx, 'What my window will show', 90, y + 20, 46, 500, 1);
  const top = y + 120;
  if (!list.length) txt(ctx, f.highlight, 90, top, 40, 300, .9);
  if (list.length > 1) { ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(337, top - 10, 3, step * (list.length - 1) + 20); }
  list.forEach((m, k) => {
    const yy = top + k * step, st = JK.stamp(m.i);
    txt(ctx, st.big, 290, yy + 14, 42, 300, 1, 'right'); txt(ctx, st.small, 290, yy + 54, 24, 400, .65, 'right');
    ctx.fillStyle = KIND[m.kind]; ctx.beginPath(); ctx.arc(338, yy, 14, 0, 7); ctx.fill();
    txt(ctx, m.t, 380, yy + 16, fit(ctx, m.t, W - 470, 46, 400), 400, 1);
  });
  ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.beginPath(); ctx.roundRect(70, 1660, W - 140, 130, 36); ctx.fill();
  const win = SH.seat ? `Seat ${f.seat}` : `${f.side[0].toUpperCase() + f.side.slice(1)} window`;
  txt(ctx, `${win} · ${hm(mins)} · ${f.day}`, W / 2, 1740, fit(ctx, `${win} · ${hm(mins)} · ${f.day}`, W - 220, 40, 400), 400, 1, 'center');
}
function drawAfter(ctx) {
  const r = R(), { o, d, mins } = r, f = facts(), pl = placesSeen();
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0a1230'); g.addColorStop(1, JK.skyMid(r.pts[r.pts.length - 1].el)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  tint(ctx, .82); brand(ctx);
  let y = SH.caption ? caption(ctx, 330, 56) : (txt(ctx, 'What I saw from my window', 90, 360, 44, 400, .85), 360);
  y += 50;
  if (SH.photo) {
    const im = SH.photo, bx = 70, bw = W - 140, bh = 560, sc = Math.max(bw / im.width, bh / im.height);
    ctx.save(); ctx.beginPath(); ctx.roundRect(bx, y, bw, bh, 44); ctx.clip(); ctx.drawImage(im, bx + (bw - im.width * sc) / 2, y + (bh - im.height * sc) / 2, im.width * sc, im.height * sc); ctx.restore();
    y += bh + 130;
  } else if (window.d3) { globe(ctx, W / 2, y + 360, 680, mins); y += 830; }
  else { stripBar(ctx, 90, y + 40, W - 180, 90); y += 300; }
  const head = `${o.city} → ${d.city}`;
  txt(ctx, head, 84, y, fit(ctx, head, W - 170, 100, 200), 200, 1, 'left', -3);
  y += 130;
  const tz = Math.abs(f.h) < 1 ? null : `${f.h > 0 ? '+' : ''}${f.h}h`;
  const stats = [[hm(mins), 'in the sky'], [f.km, 'km flown'], pl.land.length ? [String(pl.land.length), pl.land.length === 1 ? 'country below' : 'countries below'] : tz ? [tz, 'time change'] : [String(f.sunsets + f.sunrises), 'sunsets & sunrises']];
  stats.forEach(([v, k], i) => { const x = 90 + i * 310; txt(ctx, v, x, y, fit(ctx, v, 290, 64, 300), 300, 1); txt(ctx, k, x + 2, y + 46, 26, 400, .72); });
  y += 140;
  const sea = pl.sea.length ? `Across ${listText(pl.sea)}.` : '';
  const over = pl.land.length ? `Over ${listText(pl.land)}. ${sea}`.trim() : (sea || f.highlight);
  wrap(ctx, over, 90, y, W - 180, 40, 300, .92, 1.25, Math.max(1, Math.floor((1750 - y) / 50)));
  txt(ctx, `${o.code} to ${d.code} · ${f.day}${SH.seat ? ' · seat ' + f.seat : ''}`, 90, 1800, 32, 400, .8);
}
const DRAW = { before: drawBefore, after: drawAfter, depart: drawDepart, ticket: drawTicket, route: drawRoute, photo: drawPhoto, landed: drawLanded };
async function ensureAssets() {
  try { await Promise.all([document.fonts.load('200 100px Inter'), document.fonts.load('300 60px Inter'), document.fonts.load('400 40px Inter'), document.fonts.load('600 30px Inter')]); } catch (e) {}
  if (JK.loadPlaces) { try { await JK.loadPlaces(); } catch (e) {} }
  if (!window.__land && window.topojson) { try { const t = await (await fetch('https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-110m.json')).json(); window.__land = topojson.feature(t, t.objects.land); } catch (e) {} }
}
async function paint(c = $('#card')) { if (!c) return; await ensureAssets(); const ctx = c.getContext('2d'); ctx.clearRect(0, 0, W, H); DRAW[SH.tpl](ctx); concept(ctx); }

// ---------- moving story: the flight's sky in ~7 seconds ----------
function drawMoving(ctx, f01) {
  const r = R(), i = Math.round(f01 * r.mins);
  drawRoute(ctx, i);
  const p = r.pts[i], z = JK.zoneFor(i, r.mins, r.o, r.d);
  ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.roundRect(90, 1770, 300, 70, 35); ctx.fill();
  txt(ctx, `${fmtTime(p.t, z.tz)} ${z.code}`, 120, 1818, 34, 500, 1);
  concept(ctx);
}
function pickMime() { const opts = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm']; return opts.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)); }
async function recordMoving(onProgress) {
  const mime = pickMime(); if (!mime) throw new Error('Video recording is not supported in this browser.');
  await ensureAssets();
  const c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d');
  const stream = c.captureStream(30), rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6e6 }), chunks = [];
  rec.ondataavailable = e => e.data.size && chunks.push(e.data);
  const done = new Promise(res => rec.onstop = res);
  drawMoving(ctx, 0); rec.start(250);
  const dur = 7000, t0 = performance.now();
  await new Promise(res => { const step = () => { const k = Math.min(1, (performance.now() - t0) / dur); drawMoving(ctx, k); onProgress && onProgress(k); if (k < 1) requestAnimationFrame(step); else setTimeout(res, 400); }; requestAnimationFrame(step); });
  rec.stop(); await done;
  return new Blob(chunks, { type: mime.split(';')[0] });
}

// ---------- the sheet ----------
function html() {
  if (!SH.picked && R()) { const now = Date.now(), r = R(); SH.tpl = now < r.dep ? 'before' : now > r.dep + r.mins * 6e4 ? 'after' : 'depart'; }
  return `<h2 id="sheet-title">Share your flight</h2><p class="lead">For your story or WhatsApp status. Painted in your flight's own sky.</p>
  <div class="chips scrollx">${TPLS.map(([k, t]) => `<button type="button" class="pill" data-tpl="${k}" aria-pressed="${SH.tpl === k}">${t}</button>`).join('')}</div>
  ${SHOWAIR ? `<div class="chips scrollx styles" role="group" aria-label="Card style"><button type="button" class="pill small" data-th="" aria-pressed="${!SH.theme}">Jharokha</button>${Object.entries(AIR).map(([k, a]) => `<button type="button" class="pill small" data-th="${k}" aria-pressed="${SH.theme === k}"><i class="sw" style="background:${a.c1}"></i>${esc(a.name)}</button>`).join('')}</div>` : ''}
  <div class="studio"><canvas id="card" width="${W}" height="${H}" aria-label="Story card preview"></canvas>
  <div class="studio-side">
    <div id="photo-ctl" class="${['photo', 'after'].includes(SH.tpl) ? '' : 'hidden'}"><label class="filebtn">Choose photo<input type="file" id="photo" accept="image/*"></label><p class="src">Move the flight slider to when you took it.</p></div>
    <div id="logo-ctl" class="${SH.theme ? '' : 'hidden'}"><label class="filebtn" id="logolbl">Add the airline's logo<input type="file" id="logo" accept="image/png,image/svg+xml,image/webp"></label><label class="toggle"><input type="checkbox" id="logowhite" ${SH.logoWhite ? 'checked' : ''}> Logo in white</label><p class="src">Airline styles are a concept for partners. Use the airline's official logo file; it stays on this device.</p></div>
    <label class="src" for="cap">Caption</label>
    <input id="cap" class="capin" maxlength="60" placeholder="Write your own, or pick one" value="${esc(SH.caption)}">
    <div class="chips qc">${quickCaptions().map(q => `<button type="button" class="pill small" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
    <label class="toggle"><input type="checkbox" id="showseat" ${SH.seat ? 'checked' : ''}> Show my seat</label>
    <div class="btnrow"><button type="button" class="go" id="sharenow">Share</button><button type="button" class="ghostbtn" id="save">Save image</button></div>
    <div class="btnrow"><button type="button" class="ghostbtn" id="movie">Make a moving story</button></div>
    <div class="btnrow"><a class="ghostbtn linkbtn" id="wa" target="_blank" rel="noopener">Send on WhatsApp</a><button type="button" class="ghostbtn" id="copylink">Copy flight link</button></div>
    <p class="src" id="savemsg"></p><video id="mov" class="hidden" playsinline controls loop muted></video>
  </div></div>`;
}
const canShareFiles = type => { try { return !!(navigator.canShare && navigator.canShare({ files: [new File([new Blob(['x'])], 'x', { type })] })); } catch (e) { return false; } };
function download(blob, name) { const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 8000); }
async function shareOrSave(blob, name) {
  const file = new File([blob], name, { type: blob.type });
  if (canShareFiles(blob.type)) { try { await navigator.share({ files: [file], text: `My window for ${R().o.code} to ${R().d.code}: ${JK.flightUrl()}` }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; } }
  download(blob, name); return 'saved';
}
JK.SHEETS.share = { html, after: () => {
  const body = JK.body, msg = t => { $('#savemsg').textContent = t; };
  paint();
  body.querySelectorAll('[data-tpl]').forEach(b => b.addEventListener('click', () => { SH.tpl = b.dataset.tpl; body.querySelectorAll('[data-tpl]').forEach(x => x.setAttribute('aria-pressed', x === b)); SH.picked = true; $('#photo-ctl').classList.toggle('hidden', !['photo', 'after'].includes(SH.tpl)); paint(); }));
  const syncTheme = () => { body.querySelectorAll('[data-th]').forEach(x => x.setAttribute('aria-pressed', (x.dataset.th || null) === SH.theme)); $('#logo-ctl').classList.toggle('hidden', !SH.theme); if (T()) $('#logolbl').firstChild.textContent = SH.logos[SH.theme] ? `Change ${T().name} logo` : `Add the ${T().name} logo`; };
  syncTheme();
  body.querySelectorAll('[data-th]').forEach(b => b.addEventListener('click', () => { SH.theme = b.dataset.th || null; syncTheme(); paint(); }));
  $('#logo').addEventListener('change', e => { const f = e.target.files && e.target.files[0]; if (f && SH.theme) setLogo(SH.theme, URL.createObjectURL(f)).then(() => { syncTheme(); paint(); }); });
  $('#logowhite').addEventListener('change', e => { SH.logoWhite = e.target.checked; paint(); });
  $('#cap').addEventListener('input', e => { SH.caption = e.target.value; paint(); });
  body.querySelectorAll('[data-q]').forEach(b => b.addEventListener('click', () => { SH.caption = b.dataset.q; $('#cap').value = SH.caption; paint(); }));
  $('#showseat').addEventListener('change', e => { SH.seat = e.target.checked; paint(); });
  $('#photo').addEventListener('change', e => { const f = e.target.files && e.target.files[0]; if (!f) return; const im = new Image(); im.onload = () => { SH.photo = im; paint(); }; im.src = URL.createObjectURL(f); });
  const name = ext => `jharokha-${R().o.code}-${R().d.code}-${SH.tpl}.${ext}`.toLowerCase();
  const png = () => new Promise(res => $('#card').toBlob(res, 'image/png'));
  if (!canShareFiles('image/png')) $('#sharenow').classList.add('hidden');
  $('#sharenow').addEventListener('click', async () => { const b = await png(); if (b) msg({ shared: 'Shared.', saved: 'Saved to your device.', cancelled: '' }[await shareOrSave(b, name('png'))]); });
  $('#save').addEventListener('click', async () => { const b = await png(); if (b) { download(b, name('png')); msg('Saved. Add it to your story or status.'); } });
  if (!pickMime() || !HTMLCanvasElement.prototype.captureStream) $('#movie').classList.add('hidden');
  const r0 = R(), waText = `Flying ${r0.o.city} to ${r0.d.city}. See the sky from my window: ${JK.flightUrl()}`;
  $('#wa').href = 'https://wa.me/?text=' + encodeURIComponent(waText);
  $('#copylink').addEventListener('click', async () => { try { await navigator.clipboard.writeText(JK.flightUrl()); msg('Link copied.'); } catch (e) { msg(JK.flightUrl()); } });
  $('#movie').addEventListener('click', async () => {
    const btn = $('#movie'); btn.disabled = true;
    try {
      const blob = await recordMoving(k => { btn.textContent = `Recording ${Math.round(k * 100)}%`; });
      const v = $('#mov'); v.src = URL.createObjectURL(blob); v.classList.remove('hidden'); v.play().catch(() => {});
      btn.textContent = 'Share the moving story'; btn.disabled = false;
      const ext = blob.type.includes('mp4') ? 'mp4' : 'webm';
      btn.onclick = async e => { e.stopImmediatePropagation(); msg({ shared: 'Shared.', saved: ext === 'webm' ? 'Saved. Some apps prefer MP4, so if it will not upload, use the image instead.' : 'Saved to your device.', cancelled: '' }[await shareOrSave(blob, name(ext))]); };
    } catch (e) { btn.textContent = 'Make a moving story'; btn.disabled = false; msg(e.message || 'Could not record the video here.'); }
  }, { once: true });
} };
function setLogo(id, src) { return new Promise(res => { const im = new Image(); im.onload = () => { SH.logos[id] = im; res(true); }; im.onerror = () => res(false); im.src = src; }); }
JK.studio = { SH, paint, recordMoving, setLogo, DRAW };
// Card-only mode for the partner pitch page: /?…&embed=card&tpl=depart&airline=qatar
if (Q.get('embed') === 'card') {
  document.documentElement.classList.add('cardonly');
  if (DRAW[Q.get('tpl')]) SH.tpl = Q.get('tpl');
  JK.hooks.push(() => { let c = $('#cardonly'); if (!c) { c = document.createElement('canvas'); c.id = 'cardonly'; c.width = W; c.height = H; document.body.appendChild(c); } paint(c); });
  JK.studio.repaint = () => paint($('#cardonly'));
}
}
