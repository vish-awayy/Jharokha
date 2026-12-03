// "Your flight story": the flight told in order, plus the countries and seas the route crosses.
{
const { $, esc, hm, cap, sideWord } = JK;
const R = () => JK.run;
const COUNTRIES_URL = 'https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-110m.json';
const NICE = { 'United States of America': 'the United States', 'United Kingdom': 'the United Kingdom', 'Dem. Rep. Congo': 'DR Congo', 'Central African Rep.': 'the Central African Republic', 'W. Sahara': 'Western Sahara', 'Bosnia and Herz.': 'Bosnia and Herzegovina', 'Dominican Rep.': 'the Dominican Republic', 'S. Sudan': 'South Sudan', 'Eq. Guinea': 'Equatorial Guinea', 'Solomon Is.': 'the Solomon Islands', 'N. Cyprus': 'Cyprus', 'Falkland Is.': 'the Falkland Islands', 'Fr. S. Antarctic Lands': 'the French Southern Lands', 'Netherlands': 'the Netherlands', 'Philippines': 'the Philippines', 'United Arab Emirates': 'the UAE', 'Bahamas': 'the Bahamas', 'Czechia': 'Czechia', 'Macedonia': 'North Macedonia', 'eSwatini': 'Eswatini' };
const nice = n => NICE[n] || n;
// Rough sea and ocean names by position (only used where no country is below)
function water(lat, lon) {
  const box = (a, b, c, d) => lat > a && lat < b && lon > c && lon < d;
  if (lat > 66) return 'the Arctic Ocean'; if (lat < -55) return 'the Southern Ocean';
  if (box(40, 47, 27, 42)) return 'the Black Sea'; if (box(36, 46, 27, 36) && lat > 40.5) return 'the Black Sea'; if (box(30, 46, -6, 36)) return 'the Mediterranean'; if (box(12, 30, 32, 44)) return 'the Red Sea'; if (box(23, 31, 47, 57)) return 'the Persian Gulf';
  if (box(36, 47, 46, 55)) return 'the Caspian Sea'; if (box(53, 66, 9, 30)) return 'the Baltic Sea';
  if (box(51, 61, -4, 9)) return 'the North Sea'; if (box(5, 25, 50, 78)) return 'the Arabian Sea'; if (box(5, 23, 80, 95)) return 'the Bay of Bengal';
  if (box(0, 25, 105, 121)) return 'the South China Sea'; if (box(18, 31, -98, -80)) return 'the Gulf of Mexico'; if (box(9, 22, -88, -60)) return 'the Caribbean';
  if (box(50, 66, -95, -75)) return 'Hudson Bay'; if (box(33, 46, 124, 142) && lon < 131) return 'the Sea of Japan';
  if (lon >= 20 && lon < 120 && lat < 25) return 'the Indian Ocean';
  if (lon > -82 && lon < 20 && !(lat < 8 && lon < -78)) return 'the Atlantic';
  return 'the Pacific';
}
let shapes = null, loading = null;
async function loadShapes() {
  if (shapes || !window.topojson || !window.d3) return shapes;
  if (!loading) loading = fetch(COUNTRIES_URL).then(r => r.json()).then(t => { shapes = topojson.feature(t, t.objects.countries).features.map(f => ({ f, name: nice(f.properties.name), b: d3.geoBounds(f) })); return shapes; }).catch(() => null);
  return loading;
}
function countryAt(lat, lon) {
  for (const s of shapes) { const [[x0, y0], [x1, y1]] = s.b; if (lat < y0 - .5 || lat > y1 + .5) continue; if (x0 <= x1 && (lon < x0 - .5 || lon > x1 + .5)) continue; if (d3.geoContains(s.f, [lon, lat])) return s.name; }
  return null;
}
// Segments of the route over each country or sea, in order
function regions(r) {
  if (r.regions) return r.regions; if (!shapes) return null;
  const step = 3, segs = [];
  for (let i = 0; i <= r.mins; i += step) {
    const p = r.pts[i], c = countryAt(p.lat, p.lon), name = c || water(p.lat, p.lon), last = segs[segs.length - 1];
    if (last && last.name === name) last.to = i; else segs.push({ name, water: !c, from: i, to: i });
  }
  // fold very short blips into their neighbours
  const clean = [];
  for (const s of segs) { if (s.to - s.from < 9 && clean.length) { clean[clean.length - 1].to = s.to; continue; } const last = clean[clean.length - 1]; if (last && last.name === s.name) last.to = s.to; else clean.push({ ...s }); }
  r.regions = clean; return clean;
}
function regionAt(m) { const r = R(), list = r && regions(r); if (!list) return null; const s = list.find(x => m >= x.from && m <= x.to + 3); return s ? s.name : null; }
// Places worth naming on cards: countries crossed between the two ends
function overList(r, n = 3) { const list = regions(r); if (!list) return []; return list.slice(1, -1).filter(s => !s.water && s.to - s.from >= 15).map(s => s.name).filter((v, i, a) => a.indexOf(v) === i).slice(0, n); }
function overText(r) { const l = overList(r); if (!l.length) return ''; return 'Over ' + (l.length === 1 ? l[0] : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]); }

// ---------------- story rows ----------------
function stamp(i) {
  const r = R(), near = Math.min(i, r.mins - i);
  if (near <= 180) { const z = JK.zoneFor(i, r.mins, r.o, r.d); return { big: fmtTime(r.dep + i * 6e4, z.tz), small: z.code }; }
  return { big: '+' + hm(i).replace(' 00m', ''), small: 'in the air' };
}
function rows(land) {
  const r = R(), { o, d, mins, a, ev } = r, out = [];
  const dep = NOTES.filter(n => n.ap === o.code && n.when === 'dep')[0];
  out.push({ i: 0, kind: 'takeoff', t: `Take-off from ${o.city}`, s: dep ? dep.text : `${cap(sideWord(r.pick.s))} side is your window today.` });
  ev.forEach(e => { const w = where(e.p.rel); out.push({ i: e.p.i, kind: e.kind, t: `${cap(e.kind)} ${w === 'left' || w === 'right' ? 'on the ' + w : w === 'ahead' ? 'ahead of the plane' : 'behind the plane'}`, s: w === 'left' || w === 'right' ? (r.pick.s === (w === 'left' ? 'L' : 'R') ? 'Right outside your window.' : 'On the other side of the plane.') : 'Both sides catch the colours.' }); });
  const dark = r.pts.find(p => p.el < -12 && Math.abs(p.lat) > 55);
  if (a.auroraMins >= 40 && dark) { const s = a.auroraL >= a.auroraR ? 'L' : 'R'; out.push({ i: dark.i, kind: 'aurora', t: 'Aurora window opens', s: `${hm(a.auroraMins)} of dark northern sky, ${sideWord(s)} side. Only on a strong aurora night.` }); }
  if (a.gloryL + a.gloryR >= 20) { const s = a.gloryL >= a.gloryR ? 'L' : 'R', g = r.pts.find(p => p.phase === 'cruise' && p.el > 15 && (s === 'L' ? p.side > .2 : p.side < -.2)); if (g) out.push({ i: g.i, kind: 'glory', t: `Glory chance, ${sideWord(s)} side`, s: "With clouds below, look for a rainbow ring around the plane's shadow." }); }
  const regs = regions(r);
  if (regs) {
    const mid = regs.slice(1, -1).filter(s => s.to - s.from >= (s.water ? 25 : 12));
    const keep = mid.length > 8 ? mid.slice().sort((x, y) => (y.to - y.from) - (x.to - x.from)).slice(0, 8).sort((x, y) => x.from - y.from) : mid;
    keep.forEach(s => out.push({ i: s.from, kind: s.water ? 'water' : 'land', t: `Over ${s.name}`, s: s.water ? `About ${hm(s.to - s.from)} of open water.` : `About ${hm(s.to - s.from)} overhead.` }));
  }
  const ln = land && land.note ? land.note : land && land.v ? `${land.v}${land.s ? ', ' + land.s : ''}.` : '';
  out.push({ i: mins, kind: 'landing', t: `Landing in ${d.city}`, s: ln || 'Shades up for the descent.' });
  return out.sort((x, y) => x.i - y.i || (x.kind === 'takeoff' ? -1 : 0));
}
function render(land) {
  const el = $('#story'); if (!el || !R()) return;
  const list = rows(land);
  el.innerHTML = list.map(x => { const st = stamp(x.i); return `<li data-min="${x.i}" class="k-${x.kind}" tabindex="0" role="button" aria-label="${esc(x.t)}. Show this moment"><span class="when">${esc(st.big)}<small>${esc(st.small)}</small></span><span class="dot"></span><div><b>${esc(x.t)}</b><p>${esc(x.s)}</p></div></li>`; }).join('');
  $('#storynote').textContent = regions(R()) ? 'Places are along the shortest route. Airlines may detour around closed airspace or weather.' : 'Loading the places you fly over…';
  highlight(JK.state.minute);
}
function highlight(m) {
  const items = [...document.querySelectorAll('#story li')]; let cur = null;
  for (const li of items) if (+li.dataset.min <= m) cur = li;
  items.forEach(li => li.classList.toggle('now', li === cur));
}
document.addEventListener('click', e => { const li = e.target.closest('#story li'); if (!li) return; JK.state.minute = +li.dataset.min; JK.renderNow(); window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
document.addEventListener('keydown', e => { const li = e.target.closest && e.target.closest('#story li'); if (li && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); li.click(); } });
let lastLand = null;
JK.renderStory = land => { lastLand = land; render(land); const r = R(); if (!regions(r)) loadShapes().then(s => { if (s && R() === r) { regions(r); render(lastLand); if (window.JKX && JKX.renderBadges) JKX.renderBadges(); } }); };
JK.onNow = m => highlight(m);
JK.regionAt = regionAt; JK.overText = overText; JK.regions = () => R() && regions(R());
// For the before/after cards
JK.storyRows = () => R() ? rows(lastLand) : []; JK.stamp = stamp; JK.overList = overList;
JK.loadPlaces = () => loadShapes().then(s => { if (s && R()) regions(R()); return !!s; });
}
