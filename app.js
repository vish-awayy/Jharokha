{
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const apOf = c => AIRPORTS.find(a => a.code === String(c || '').trim().toUpperCase());
const acOf = id => AIRCRAFT.find(a => a.id === id) || AIRCRAFT[0];
const sideWord = s => s === 'L' ? 'left' : 'right';
const other = s => s === 'L' ? 'R' : 'L';
const hm = m => { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return h ? `${h}h ${String(r).padStart(2, '0')}m` : `${r}m`; };
const store = { get(k) { try { return JSON.parse(localStorage.getItem('jk_' + k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('jk_' + k, JSON.stringify(v)); } catch (e) {} } };
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------- sky ----------------
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * Math.max(0, Math.min(1, t))));
const ZEN = [[-18, [4, 7, 20]], [-10, [10, 17, 46]], [-5, [24, 33, 82]], [-1, [44, 58, 118]], [3, [56, 88, 150]], [10, [44, 104, 176]], [30, [34, 98, 176]]];
const HOR = [[-18, [10, 16, 40]], [-10, [30, 32, 76]], [-5, [106, 62, 112]], [-1, [222, 112, 98]], [3, [244, 160, 100]], [10, [150, 186, 214]], [30, [104, 160, 210]]];
const pal = (P, el) => { if (el <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (el <= P[i][0]) return mix(P[i - 1][1], P[i][1], (el - P[i - 1][0]) / (P[i][0] - P[i - 1][0])); return P[P.length - 1][1]; };
const rgb = c => `rgb(${c.join(',')})`;
const skyMid = el => rgb(mix(pal(ZEN, el), pal(HOR, el), 0.55));
(() => { // stars, fixed pattern
  let s = 7, out = ''; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 140; i++) out += `<circle cx="${r() * 1600}" cy="${r() * 760}" r="${(r() * 1.2 + .3).toFixed(2)}" fill="#fff" opacity="${(r() * .7 + .2).toFixed(2)}"/>`;
  const st = $('#stars'); st.setAttribute('viewBox', '0 0 1600 1000'); st.setAttribute('preserveAspectRatio', 'xMidYMid slice'); st.innerHTML = out;
})();
function setSky(el, sideSign) {
  const z = pal(ZEN, el), h = pal(HOR, el);
  $('#sky').style.background = `linear-gradient(180deg, ${rgb(z)} 0%, ${rgb(mix(z, h, .55))} 55%, ${rgb(h)} 100%)`;
  $('#stars').style.opacity = el < -6 ? Math.min(1, (-6 - el) / 8) : 0;
  const x = sideSign < -0.25 ? 16 : sideSign > 0.25 ? 84 : 50;
  const y = el < -3 ? 110 : el < 0 ? 96 : Math.max(8, 92 - el * 1.4);
  const a = el < -3 ? 0 : el < 0 ? (el + 3) / 3 * .55 : el < 30 ? .55 : .35;
  $('#glow').style.background = `radial-gradient(circle at ${x}% ${y}%, rgba(255,214,150,${a}) 0, rgba(255,170,100,${a * .45}) 12%, rgba(255,150,90,0) 42%)`;
}
document.documentElement.style.background = '#0d1838';

// ---------------- search screen ----------------
const tomorrow = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
const saved = store.get('form') || {};
const state = { o: saved.o || 'SFO', d: saved.d || 'CDG', date: saved.date || tomorrow, time: saved.time || '15:40', ac: saved.ac || 'B77W', mode: saved.mode || 'best', delay: 0, minute: 0, wind: 'unknown', fnum: saved.fnum || '', useRoute: !!saved.useRoute, flight: null, legs: null };
$('#ac').innerHTML = AIRCRAFT.map(a => `<option value="${a.id}">${esc(a.name)}</option>`).join('');
$('#try').innerHTML = 'Or try a sample route: ' + EXAMPLES.slice(0, 4).map((e, i) => `<button type="button" data-ex="${i}">${esc(e.o)} to ${esc(e.d)}</button>`).join(' · ');
function fillForm() {
  for (const k of ['o', 'd']) { const a = apOf(state[k]); $('#' + k).value = a ? a.code : ''; $('#' + k + '-city').textContent = a ? a.city : ''; }
  $('#date').value = state.date; $('#fdate').value = state.date; $('#time').value = state.time; $('#ac').value = state.ac; $('#fnum').value = state.fnum;
  $('#fn-fields').classList.toggle('hidden', state.useRoute); $('#route-fields').classList.toggle('hidden', !state.useRoute);
  $('#toggle-route').textContent = state.useRoute ? 'Use a flight number instead' : 'No flight number? Enter the route';
  renderRecent();
  document.querySelectorAll('#modes [data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === state.mode));
}
fillForm();
function autocomplete(k) {
  const inp = $('#' + k), box = $('#f-' + k); let list = null, idx = 0, hits = [];
  const close = () => { if (list) { list.remove(); list = null; } };
  const choose = a => { state[k] = a.code; inp.value = a.code; $('#' + k + '-city').textContent = a.city; close(); $('#err').textContent = ''; };
  const show = () => {
    const q = inp.value.trim().toLowerCase(); close(); if (!q) return;
    hits = AIRPORTS.filter(a => a.code.toLowerCase().startsWith(q) || a.city.toLowerCase().includes(q) || a.name.toLowerCase().includes(q)).slice(0, 6);
    if (!hits.length) return; idx = 0;
    list = document.createElement('div'); list.className = 'sugg'; list.setAttribute('role', 'listbox');
    list.innerHTML = hits.map((a, i) => `<button type="button" role="option" data-i="${i}" class="${i === 0 ? 'on' : ''}"><b>${a.code}</b><span>${esc(a.name)}</span></button>`).join('');
    list.addEventListener('mousedown', e => { const b = e.target.closest('button'); if (b) { e.preventDefault(); choose(hits[+b.dataset.i]); } });
    box.appendChild(list);
  };
  inp.addEventListener('input', show);
  inp.addEventListener('focus', () => inp.select());
  inp.addEventListener('keydown', e => {
    if (!list) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); idx = (idx + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length; list.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === idx)); }
    if (e.key === 'Enter') { e.preventDefault(); choose(hits[idx]); }
    if (e.key === 'Escape') close();
  });
  inp.addEventListener('blur', () => { setTimeout(close, 120); const a = apOf(inp.value); if (a) choose(a); else { const p = apOf(state[k]); inp.value = p ? p.code : ''; } });
}
autocomplete('o'); autocomplete('d');
$('#swap').addEventListener('click', () => { [state.o, state.d] = [state.d, state.o]; fillForm(); });
$('#date').addEventListener('change', e => state.date = e.target.value || tomorrow);
$('#fdate').addEventListener('change', e => state.date = e.target.value || tomorrow);
$('#fnum').addEventListener('input', e => { state.fnum = e.target.value.toUpperCase(); $('#err').textContent = ''; });
$('#toggle-route').addEventListener('click', () => { state.useRoute = !state.useRoute; $('#err').textContent = ''; $('#legs').innerHTML = ''; fillForm(); });
$('#time').addEventListener('change', e => state.time = e.target.value || '12:00');
$('#ac').addEventListener('change', e => state.ac = e.target.value);
document.querySelectorAll('#modes [data-mode]').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
function setMode(m) { state.mode = m; fillForm(); store.set('form', Object.assign(store.get('form') || {}, { mode: m })); if (run) { run = compute(state.delay); base = compute(0); state.minute = startMinute(run); renderResult(); } }
// Open the scrubber on the moment that matters, else the first daylight minute
function startMinute(r) { if (r.pick.at != null) return r.pick.at; const i = r.pts.findIndex(p => p.up); return i >= 0 ? i : Math.min(30, r.mins); }
$('#try').addEventListener('click', e => { const i = e.target.dataset.ex; if (i == null) return; const x = EXAMPLES[+i]; Object.assign(state, { o: x.o, d: x.d, time: x.time, ac: x.ac, useRoute: true }); fillForm(); });
$('#form').addEventListener('submit', e => { e.preventDefault(); submit(); });

// idle sky on the search screen: a slow dusk breathing
let idle = null, idleT = 0;
function startIdle() { stopIdle(); const tick = () => { idleT += 0.012; setSky(2.5 + Math.sin(idleT) * 3.5, 0); }; tick(); if (!reduce) idle = setInterval(tick, 60); }
function stopIdle() { if (idle) clearInterval(idle); idle = null; }
startIdle();

// ---------------- compute ----------------
let run = null, base = null;
function compute(delay) {
  let o, d, ac, mins, dep;
  if (state.flight && !state.useRoute) {
    const f = state.flight; o = f.o; d = f.d; ac = f.ac; mins = f.mins; dep = f.dep + delay * 6e4;
  } else {
    o = apOf(state.o); d = apOf(state.d);
    if (!o || !d || o === d) return null;
    ac = acOf(state.ac); mins = estDuration(o, d);
    dep = localToUtc(state.date, state.time, o.tz) + delay * 6e4;
  }
  const pts = simulate(o, d, dep, mins, ac), a = analyse(pts), ev = events(pts);
  return { o, d, ac, mins, dep, pts, a, ev, pick: pick(state.mode, a, ac, ev, o, d, mins) };
}
// Turn an API airport into our airport shape, borrowing runway data when we have it
function apFromApi(x) {
  const known = x.iata ? AIRPORTS.find(a => a.code === x.iata) : null;
  if (x.lat == null || x.lon == null || !x.tz) return known;
  return { code: x.iata || x.icao, name: x.name || (known && known.name) || x.iata, city: x.city || (known && known.city) || x.iata, lat: x.lat, lon: x.lon, tz: x.tz, rw: known ? known.rw : null, def: known ? known.def : undefined };
}
function acFromModel(m) {
  const s = String(m || '').toUpperCase(), t = id => Object.assign({}, acOf(id), { name: m || acOf(id).name });
  if (/787/.test(s)) return t('B789'); if (/777/.test(s)) return t('B77W'); if (/A?350/.test(s)) return t('A359');
  if (/A?330|A?339/.test(s)) return t('A333'); if (/A?380/.test(s)) return t('A388'); if (/A?321/.test(s)) return t('A321');
  if (/A?32[0N]|A?319/.test(s)) return t('A320'); if (/A?220|BCS/.test(s)) return t('A220'); if (/MAX|7M8|38M/.test(s)) return t('B38M');
  if (/737/.test(s)) return t('B738');
  return Object.assign({}, acOf('A320'), { name: m ? m + ' (generic cabin)' : 'Aircraft not confirmed yet' });
}
function useLeg(leg, number) {
  const o = apFromApi(leg.from), d = apFromApi(leg.to);
  if (!o || !d) { $('#err').textContent = `We can't place ${leg.from.iata || leg.from.icao} or ${leg.to.iata || leg.to.icao} on the map yet. Try entering the route instead.`; return false; }
  const depS = Date.parse(leg.depUtc), arrS = Date.parse(leg.arrUtc);
  const depR = leg.depRevisedUtc ? Date.parse(leg.depRevisedUtc) : NaN, arrR = leg.arrRevisedUtc ? Date.parse(leg.arrRevisedUtc) : NaN;
  const dep = isNaN(depR) ? depS : depR, arr = isNaN(arrR) ? arrS : arrR;
  if (isNaN(dep) || isNaN(arr) || arr <= dep) { $('#err').textContent = 'The schedule for this flight is incomplete. Try entering the route instead.'; return false; }
  state.flight = { o, d, ac: acFromModel(leg.aircraft), mins: Math.round((arr - dep) / 6e4), dep, number: leg.number || number, airline: leg.airline, late: isNaN(depR) ? 0 : Math.round((depR - depS) / 6e4), aircraftKnown: !!leg.aircraft };
  return true;
}
// Which airport's clock to use for a moment: the nearer end of the flight
function zoneFor(i, mins, o, d) { return i < mins / 2 ? o : d; }
function when(e, mins, o, d) { const z = zoneFor(e.p.i, mins, o, d); return `${fmtTime(e.p.t, z.tz)} ${z.city} time`; }
const cap = s => s[0].toUpperCase() + s.slice(1);
function pick(mode, a, ac, ev, o, d, mins) {
  let s, why = '', note = '', warn = false, at = null;
  const evSide = e => { const w = where(e.p.rel); return w === 'left' ? 'L' : w === 'right' ? 'R' : null; };
  const shade = () => {
    s = a.shadeSide === 'either' ? 'L' : a.shadeSide;
    const ds = s === 'L' ? a.directL : a.directR, dn = s === 'L' ? a.directR : a.directL;
    if (a.day === 0) why = 'Dark the whole way. Either side works.';
    else if (a.shadeSide === 'either') why = 'The sun splits evenly. Either side works.';
    else if (dn > ds * 1.25 + 5) why = `${hm(dn)} of direct sun on the other side. ${ds ? hm(ds) : 'None'} on yours.`;
    else why = 'Both sides see sun, but yours gets the gentler kind.';
  };
  if (mode === 'best') {
    const sideEv = ev.find(e => evSide(e));
    const land = NOTES.filter(n => n.ap === d.code && n.when === 'arr' && (n.side === 'L' || n.side === 'R') && (n.rw ? n.rw === d.def : n.fromWest ? o.lon < 135 : false));
    if (sideEv) { s = evSide(sideEv); at = sideEv.p.i; why = `${cap(sideEv.kind)} on your side at ${when(sideEv, mins, o, d)}.`; }
    else if (a.auroraMins >= 40) { s = a.auroraL >= a.auroraR ? 'L' : 'R'; why = `${hm(a.auroraMins)} of dark northern sky on your side. Aurora if it's a strong night.`; }
    else if (a.goldL + a.goldR >= 6) { s = a.goldL >= a.goldR ? 'L' : 'R'; why = `Golden light on your side for ${hm(Math.max(a.goldL, a.goldR))}.`; }
    else if (land.length) { s = land[0].side; at = Math.max(0, mins - 8); why = `Best for the landing: ${land[0].text.replace(/^(Left|Right) side: /, '')}`; }
    else if (ev.length) { shade(); at = ev[0].p.i; why = `${cap(ev[0].kind)} at ${when(ev[0], mins, o, d)}, ${where(ev[0].p.rel)} the plane, so both sides see it. You get the shadier one.`; }
    else { shade(); why = 'No sunrise or sunset on this flight. ' + why; }
    const mine = s === 'L' ? a.directL : a.directR, theirs = s === 'L' ? a.directR : a.directL;
    if (mine > theirs + 20) warn = true;
  }
  else if (mode === 'golden' && a.goldL + a.goldR >= 4) { s = a.goldL >= a.goldR ? 'L' : 'R'; const e = ev.find(x => evSide(x) === s); if (e) at = e.p.i; why = e ? `${cap(e.kind)} on your side at ${when(e, mins, o, d)}.` : `Golden light on your side for ${hm(s === 'L' ? a.goldL : a.goldR)}.`; }
  else if (mode === 'aurora' && a.auroraMins >= 20) { s = a.auroraL >= a.auroraR ? 'L' : 'R'; why = `${hm(a.auroraMins)} of dark northern sky on your side. It still needs a strong aurora night.`; }
  else { if (mode !== 'shade') note = { golden: 'No sunrise or sunset on this flight, so this is the shade pick.', aurora: 'Too little dark northern sky for an aurora, so this is the shade pick.', glory: 'Showing the shade pick.' }[mode] || ''; shade(); }
  const letters = ac.layout.replace(/ /g, ''), letter = s === 'L' ? letters[0] : letters[letters.length - 1];
  return { s, letter, row: Math.max(4, ac.wing[0] - 4), why, note, warn, at };
}

// ---------------- result screen ----------------
async function submit() {
  $('#err').textContent = ''; $('#legs').innerHTML = '';
  if (!state.useRoute) {
    const num = ($('#fnum').value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    state.date = $('#fdate').value || tomorrow;
    if (!/^[A-Z0-9]{2,3}\d{1,4}[A-Z]?$/.test(num)) { $('#err').textContent = 'Type a flight number like AI 173 or BA 286.'; return; }
    state.fnum = num; const btn = $('#go'); btn.disabled = true; btn.textContent = 'Looking up your flight';
    let data = null;
    try { const r = await fetch(`/api/flight?number=${encodeURIComponent(num)}&date=${state.date}`); data = await r.json(); if (!r.ok) throw new Error(data && data.error); }
    catch (e) { $('#err').textContent = (e && e.message) || 'Could not look up that flight. Try again, or enter the route instead.'; btn.disabled = false; btn.textContent = 'Find my seat'; return; }
    btn.disabled = false; btn.textContent = 'Find my seat';
    if (data.legs.length > 1) {
      $('#legs').innerHTML = '<span class="try">This flight has more than one leg. Pick yours:</span> ' + data.legs.map((l, i) => `<button type="button" class="pill" data-leg="${i}">${esc(l.from.iata || l.from.icao)} to ${esc(l.to.iata || l.to.icao)}${l.depLocal ? ' · ' + esc(l.depLocal.slice(5, 16).replace(' ', ', ')) : ''}</button>`).join('');
      $('#legs').onclick = e => { const b = e.target.closest('[data-leg]'); if (b && useLeg(data.legs[+b.dataset.leg], num)) submit2(); };
      return;
    }
    if (!useLeg(data.legs[0], num)) return;
  } else state.flight = null;
  submit2();
}
function submit2() {
  const r = compute(0);
  if (!r) { $('#err').textContent = 'Choose two different airports from the list.'; return; }
  state.delay = 0; run = r; base = r; state.minute = startMinute(r);
  store.set('form', { o: state.o, d: state.d, date: state.date, time: state.time, ac: state.ac, mode: state.mode, fnum: state.fnum, useRoute: state.useRoute });
  if (state.flight && !state.useRoute) addRecent({ fnum: state.fnum, date: state.date, label: `${state.flight.number} · ${state.flight.o.code} to ${state.flight.d.code}` });
  state.wind = 'unknown'; state.windAuto = null;
  stopIdle(); $('#s-search').classList.add('hidden'); $('#s-result').classList.remove('hidden'); window.scrollTo(0, 0);
  renderResult(); fetchWind();
}
// Recent flight searches, kept only in this browser
function getRecent() { return store.get('recent') || []; }
function addRecent(r) { const list = getRecent().filter(x => !(x.fnum === r.fnum && x.date === r.date)); list.unshift(r); store.set('recent', list.slice(0, 4)); }
function renderRecent() {
  const list = state.useRoute ? [] : getRecent();
  $('#recent').innerHTML = list.map((r, i) => `<button type="button" data-r="${i}">${esc(r.label)} · ${esc(new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(r.date + 'T12:00Z')))}</button>`).join('');
}
$('#recent').addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (!b) return; const r = getRecent()[+b.dataset.r]; state.fnum = r.fnum; state.date = r.date; fillForm(); submit(); });
// Wind forecast at the arrival airport and hour (Open-Meteo, no key needed)
async function fetchWind() {
  const r = run; if (!r || !r.d.rw) return;
  const arr = r.dep + r.mins * 6e4, days = (arr - Date.now()) / 864e5;
  if (days < -0.1 || days > 15) return;
  const day = new Date(arr).toISOString().slice(0, 10);
  try {
    const u = `https://api.open-meteo.com/v1/forecast?latitude=${r.d.lat.toFixed(3)}&longitude=${r.d.lon.toFixed(3)}&hourly=wind_speed_10m,wind_direction_10m&wind_speed_unit=kmh&timezone=GMT&start_date=${day}&end_date=${day}`;
    const j = await (await fetch(u)).json(), hr = new Date(arr).getUTCHours();
    const kmh = j.hourly.wind_speed_10m[hr], deg = j.hourly.wind_direction_10m[hr];
    if (typeof kmh !== 'number' || typeof deg !== 'number' || run !== r) return;
    state.windAuto = { kmh: Math.round(kmh), deg: Math.round(deg) }; renderTiles();
  } catch (e) { /* forecast is optional */ }
}
const compass = d => ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(((d % 360) + 360) % 360 / 45) % 8];
function windFrom() { if (state.wind !== 'unknown') return +state.wind; if (state.windAuto && state.windAuto.kmh >= 8) return state.windAuto.deg; return null; }
$('#back').addEventListener('click', () => { stopPlay(); $('#s-result').classList.add('hidden'); $('#s-search').classList.remove('hidden'); fillForm(); startIdle(); });
function renderResult() {
  const { o, d, pick: p, ac, dep } = run;
  const date = new Intl.DateTimeFormat('en-GB', { timeZone: o.tz, day: 'numeric', month: 'short' }).format(new Date(dep));
  const f = state.flight && !state.useRoute ? state.flight : null;
  $('#rl1').textContent = `${f ? f.number + ' · ' : ''}${o.code} → ${d.code}`;
  $('#rl2').textContent = `${date} · ${fmtTime(dep, o.tz)} · ${ac.name}${f && f.late > 0 ? ` · ${hm(f.late)} late` : ''}`;
  $('#seat').innerHTML = `<small>Sit in</small>${p.row}${p.letter}`;
  const letters = ac.layout.replace(/ /g, ''), L = p.s === 'L' ? letters[0] : letters[letters.length - 1];
  $('#side').innerHTML = `${cap(sideWord(p.s))} window, ahead of the wing.<span class="backup" style="display:block">Backup: any ${L} seat outside rows ${ac.wing[0]} to ${ac.wing[1]}.</span>`;
  $('#why').textContent = p.why + (p.note ? ' ' + p.note : '');
  $('#chiprow').innerHTML = (p.warn ? '<button type="button" class="chip2" id="warnchip">More sun on this side. Switch to Shade</button>' : '') + (f && !f.aircraftKnown ? '<span class="chip2" style="cursor:default">Aircraft not confirmed yet</span>' : '');
  const w = $('#warnchip'); if (w) w.addEventListener('click', () => setMode('shade'));
  fillForm(); renderTiles(); renderNow();
}
function strip(n = 20) { return 'linear-gradient(90deg,' + Array.from({ length: n + 1 }, (_, k) => skyMid(run.pts[Math.round(k / n * (run.pts.length - 1))].el) + ` ${k / n * 100}%`).join(',') + ')'; }
function tzShift() { let h = (tzOffset(run.dep, run.d.tz) - tzOffset(run.dep, run.o.tz)) / 36e5; if (h > 12) h -= 24; if (h < -12) h += 24; return h; }
function renderTiles() {
  const { a, ev, d, ac, pick: p, mins, o } = run;
  const mine = p.s === 'L' ? a.directL : a.directR, theirs = p.s === 'L' ? a.directR : a.directL;
  const e0 = ev[0], z0 = e0 ? zoneFor(e0.p.i, mins, o, d) : null;
  const first = a.day >= mins && mins > 300 ? { k: 'Endless day', v: 'All flight', s: 'The sun never sets' }
    : e0 ? { k: cap(e0.kind), v: fmtTime(e0.p.t, z0.tz), s: `${z0.city} time · ${where(e0.p.rel) === 'ahead' || where(e0.p.rel) === 'behind' ? where(e0.p.rel) : where(e0.p.rel) + ' side'}` }
    : { k: 'In the sky', v: a.day ? 'Daylight' : 'Night', s: 'No sunrise or sunset' };
  let land;
  const wf = windFrom();
  if (!d.rw) land = { v: 'No data yet', s: `${d.code} coming soon` };
  else if (wf != null) { const b = landingDir(d, wf), n = NOTES.find(x => x.ap === d.code && x.when === 'arr' && x.rw === b.id && x.side !== 'either'); land = { v: `Runway ${b.id}`, s: n ? `${sideWord(n.side) === 'left' ? 'Left' : 'Right'} side for the view` : `Wind from the ${compass(wf)}` }; }
  else if (d.def) land = { v: `Runway ${d.def}`, s: 'Usual runway' };
  else land = { v: 'Wind decides', s: 'Tap to pick the wind' };
  const h = tzShift();
  const T = (id, k, v, s, cls = '', extra = '') => `<button type="button" class="glass tile ${cls}" data-sheet="${id}"><span class="k">${k}</span><span class="v">${v}</span>${extra}${s ? `<span class="s">${s}</span>` : ''}</button>`;
  $('#tiles').innerHTML =
    T('timeline', 'Sun on your side', mine ? hm(mine) : 'None', `${theirs ? hm(theirs) : 'None'} on the other side`) +
    T('moments', first.k, first.v, first.s) +
    T('landing', `Landing in ${esc(d.city)}`, land.v, land.s) +
    T('cabin', 'Cabin', esc(ac.name.replace('Airbus ', '').replace('Boeing ', '').replace(' (generic cabin)', '')), ac.dimmable ? 'Dimmable windows' : `Wing: rows ${ac.wing[0]} to ${ac.wing[1]}`) +
    T('route', 'Route', `${Math.round(kmOf(gcDist(o, d))).toLocaleString('en')} km`, `${hm(mins)} in the air`) +
    T('clock', 'Body clock', Math.abs(h) < 3 ? 'Easy' : `${h > 0 ? '+' : ''}${h}h`, Math.abs(h) < 3 ? 'Few time zones' : `Light plan for flying ${h > 0 ? 'east' : 'west'}`) +
    T('share', 'Share', 'Make a story card', '', 'full', `<div class="mini" style="background:${strip(30)}"></div>`);
}
$('#sharebtn').addEventListener('click', () => openSheet('share'));
$('#tiles').addEventListener('click', e => { const t = e.target.closest('[data-sheet]'); if (t) openSheet(t.dataset.sheet); });

// ---------------- plane + scrub ----------------
function renderNow() {
  const p = run.pts[Math.min(state.minute, run.pts.length - 1)];
  setSky(p.el, p.up ? p.side : 0);
  const rel = p.rel, R0 = 160, cx = 200, cy = 200, rad = rel * Math.PI / 180;
  const sx = cx + R0 * Math.sin(rad), sy = cy - R0 * Math.cos(rad);
  const lit = p.up ? (p.side < -0.25 ? 'L' : p.side > 0.25 ? 'R' : null) : null;
  const win = side => Array.from({ length: 12 }, (_, i) => `<circle cx="${side === 'L' ? 191 : 209}" cy="${118 + i * 12}" r="2.1" fill="${lit === side ? '#ffd08a' : 'rgba(255,255,255,.35)'}"/>`).join('');
  const k = Math.max(.2, p.ef);
  $('#plane').innerHTML = `<svg viewBox="0 0 400 400" role="img" aria-label="The sun's position around the plane">
    <defs><radialGradient id="sunG"><stop offset="0" stop-color="#fff6dc"/><stop offset=".35" stop-color="#ffd08a"/><stop offset="1" stop-color="#ffb25e" stop-opacity="0"/></radialGradient>
    <linearGradient id="ray" gradientUnits="userSpaceOnUse" x1="${sx}" y1="${sy}" x2="${cx}" y2="${cy}"><stop offset="0" stop-color="#ffd9a0" stop-opacity=".55"/><stop offset="1" stop-color="#ffd9a0" stop-opacity="0"/></linearGradient></defs>
    <circle cx="200" cy="200" r="${R0}" fill="none" stroke="rgba(255,255,255,.18)" stroke-dasharray="1 7" stroke-linecap="round"/>
    ${p.up ? `<path d="M${sx} ${sy} L${cx + 26 * Math.cos(rad)} ${cy + 26 * Math.sin(rad)} L${cx - 26 * Math.cos(rad)} ${cy - 26 * Math.sin(rad)} Z" fill="url(#ray)" opacity="${.5 + .5 * k}"/>` : ''}
    <g fill="rgba(255,255,255,.92)">
      <path d="M200 92c6 0 9 12 9 26v118c0 16-4 32-9 40-5-8-9-24-9-40V118c0-14 3-26 9-26z"/>
      <path d="M191 176L92 222v9l99-20zM209 176l99 46v9l-99-20z" opacity=".85"/>
      <path d="M193 262l-26 15v6l27-8zM207 262l26 15v6l-27-8z" opacity=".85"/>
    </g>
    ${win('L')}${win('R')}
    ${p.up ? `<circle cx="${sx}" cy="${sy}" r="${36 + 10 * k}" fill="url(#sunG)"/><circle cx="${sx}" cy="${sy}" r="11" fill="#fff6dc"/>` : `<circle cx="${sx}" cy="${sy}" r="7" fill="none" stroke="rgba(255,255,255,.45)"/>`}
    <text x="200" y="24" text-anchor="middle" class="tiny">nose</text><text x="22" y="204" class="tiny">left</text><text x="378" y="204" text-anchor="end" class="tiny">right</text>
  </svg>`;
  const w0 = where(rel), elT = p.el < 0 ? 'on the horizon' : `${Math.round(p.el)}° up`;
  const status = !p.up ? 'Night outside' : w0 === 'ahead' || w0 === 'behind' ? `Sun ${w0}, ${elT}` : `Sun on the ${w0}, ${elT}${p.el < 20 ? ', low' : p.el > 60 ? ', overhead' : ''}`;
  $('#now').innerHTML = `<span><b>${esc(status)}</b></span><span>${fmtTime(p.t, run.o.tz)} ${run.o.code} · ${fmtTime(p.t, run.d.tz)} ${run.d.code} · ${hm(state.minute)} in</span>`;
  $('#scrub').max = run.mins; $('#scrub').value = state.minute;
}
$('#scrub').addEventListener('input', e => { state.minute = +e.target.value; renderNow(); });
let timer = null;
function stopPlay() { if (timer) clearInterval(timer); timer = null; $('#playicon').innerHTML = '<path d="M4 2.5v11l9-5.5z" fill="#14203f"/>'; }
$('#play').addEventListener('click', () => {
  if (timer) return stopPlay();
  if (state.minute >= run.mins) state.minute = 0;
  $('#playicon').innerHTML = '<path d="M4 3h3v10H4zM9 3h3v10H9z" fill="#14203f"/>';
  timer = setInterval(() => { state.minute = Math.min(run.mins, state.minute + Math.max(1, Math.round(run.mins / (reduce ? 15 : 300)))); renderNow(); if (state.minute >= run.mins) stopPlay(); }, reduce ? 500 : 40);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeSheet();
  if (!run || $('#s-result').classList.contains('hidden') || /INPUT|SELECT/.test(e.target.tagName)) return;
  if (e.key === 'ArrowRight') { state.minute = Math.min(run.mins, state.minute + 5); renderNow(); }
  if (e.key === 'ArrowLeft') { state.minute = Math.max(0, state.minute - 5); renderNow(); }
});

// ---------------- sheets ----------------
const sheet = $('#sheet'), veil = $('#veil'), body = $('#sheet-body');
let lastFocus = null;
function openSheet(kind) {
  lastFocus = document.activeElement;
  body.innerHTML = SHEETS[kind].html();
  veil.classList.remove('hidden'); requestAnimationFrame(() => { veil.classList.add('on'); sheet.classList.add('on'); });
  sheet.scrollTop = 0; (SHEETS[kind].after || (() => {}))(); setTimeout(() => $('#close').focus(), 50);
}
function closeSheet() { sheet.classList.remove('on'); veil.classList.remove('on'); setTimeout(() => veil.classList.add('hidden'), 260); if (lastFocus) lastFocus.focus(); }
$('#close').addEventListener('click', closeSheet); veil.addEventListener('click', closeSheet);
const src = (url, t = 'Source') => `<a href="${url}" target="_blank" rel="noopener">${t}</a>`;

function timelineSvg(W) {
  const H = 150, padL = 70, w = W - padL - 8, n = run.pts.length, X = i => padL + i / run.mins * w, step = Math.max(1, Math.floor(n / w));
  let bars = '';
  for (let i = 0; i < n; i += step) {
    const p = run.pts[i], x = X(i), bw = Math.max(1, w / n * step + .6);
    bars += `<rect x="${x}" y="56" width="${bw}" height="30" fill="${skyMid(p.el)}"/>`;
    if (p.left > .05) bars += `<rect x="${x}" y="22" width="${bw}" height="26" fill="#ffc074" opacity="${Math.min(1, p.left / 2).toFixed(2)}"/>`;
    if (p.right > .05) bars += `<rect x="${x}" y="94" width="${bw}" height="26" fill="#ffc074" opacity="${Math.min(1, p.right / 2).toFixed(2)}"/>`;
  }
  const hrs = run.mins > 600 ? 2 : 1, ticks = [];
  for (let m = 0; m <= run.mins; m += 60 * hrs) ticks.push(m);
  const cur = X(state.minute);
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Sun on each side across the flight">
    <rect x="${padL}" y="22" width="${w}" height="26" rx="6" fill="rgba(255,255,255,.07)"/><rect x="${padL}" y="94" width="${w}" height="26" rx="6" fill="rgba(255,255,255,.07)"/>
    ${bars}
    <text x="0" y="40" class="lbl">Left</text><text x="0" y="76" class="lbl">Sky</text><text x="0" y="112" class="lbl">Right</text>
    ${run.ev.map(e => `<text x="${X(e.p.i)}" y="12" class="tiny" text-anchor="middle">${e.kind}</text><line x1="${X(e.p.i)}" x2="${X(e.p.i)}" y1="16" y2="124" stroke="rgba(255,255,255,.35)" stroke-dasharray="2 3"/>`).join('')}
    ${W < 480 ? '' : ticks.map(m => `<text x="${X(m)}" y="142" class="tiny" text-anchor="middle">${fmtTime(run.dep + m * 6e4, run.o.tz)}</text>`).join('')}
    <line x1="${cur}" x2="${cur}" y1="18" y2="126" stroke="#fff" stroke-width="1.5"/>
  </svg>`;
}
function cabinSvg() {
  const { ac, a, pick: p } = run, cols = ac.layout.split(' '), letters = cols.join('').split('');
  const cw = 13, ch = 12, gap = 9, padT = 28, rows = ac.rows, W = rows * cw + 70;
  let y = padT; const yOf = {};
  cols.forEach((g, gi) => { g.split('').forEach(L => { yOf[L] = y; y += ch; }); if (gi < cols.length - 1) y += gap; });
  const H = y + 26, tot = Math.max(a.L + a.R, 1e-6);
  const tone = L => { if (L !== letters[0] && L !== letters[letters.length - 1]) return null; const v = (L === letters[0] ? a.L : a.R) / tot; return a.L + a.R < 1 ? 'shade' : v > .6 ? 'hot' : v > .4 ? 'warm' : 'shade'; };
  const C = { hot: '#ff9a5a', warm: '#ffd08a', shade: '#a9d6ff' };
  const xOf = r => W - 40 - r * cw, wx0 = xOf(ac.wing[1]), wx1 = xOf(ac.wing[0]) + cw;
  let seats = '';
  for (let r = 1; r <= rows; r++) for (const L of letters) { const t = tone(L); seats += `<rect x="${xOf(r)}" y="${yOf[L]}" width="${cw - 3}" height="${ch - 3}" rx="3" fill="${t ? C[t] : 'rgba(255,255,255,.18)'}" opacity="${t ? .95 : 1}"/>`; }
  const px = xOf(p.row), py = yOf[p.letter];
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Cabin coloured by sun">
    <rect x="${wx0}" y="${padT - 18}" width="${wx1 - wx0}" height="${y - padT + 30}" rx="8" fill="rgba(255,255,255,.08)"/>
    <text x="${(wx0 + wx1) / 2}" y="${padT - 6}" class="tiny" text-anchor="middle">wing</text>
    ${seats}<rect x="${px - 3}" y="${py - 3}" width="${cw + 3}" height="${ch + 3}" rx="4" fill="none" stroke="#fff" stroke-width="2"/>
    <text x="${W - 8}" y="${padT - 6}" class="tiny" text-anchor="end">nose</text>
    <text x="0" y="${yOf[letters[0]] + 9}" class="tiny">left</text><text x="0" y="${yOf[letters[letters.length - 1]] + 9}" class="tiny">right</text>
    ${[1, 10, 20, 30, 40, 50].filter(r => r <= rows).map(r => `<text x="${xOf(r) + 5}" y="${H - 6}" class="tiny" text-anchor="middle">${r}</text>`).join('')}
  </svg>`;
}
function globeSvg(S) {
  if (!window.d3) return '<p class="lead">The globe needs a map library that did not load here.</p>';
  const p = run.pts[state.minute] || run.pts[0], mid = run.pts[Math.floor(run.pts.length / 2)];
  const proj = d3.geoOrthographic().scale(S / 2 - 4).translate([S / 2, S / 2]).rotate([-mid.lon, -Math.max(-60, Math.min(60, mid.lat)) * .8]).clipAngle(90), path = d3.geoPath(proj);
  const anti = [p.sub[0] + 180, -p.sub[1]], line = arr => path({ type: 'LineString', coordinates: arr.map(q => [q.lon, q.lat]) });
  const pin = (xy, t) => xy ? `<circle cx="${xy[0]}" cy="${xy[1]}" r="3.5" fill="#fff"/><text x="${xy[0] + 7}" y="${xy[1] - 7}" font-size="13" fill="#fff" font-family="Inter">${t}</text>` : '';
  const pos = proj([p.lon, p.lat]);
  return `<svg viewBox="0 0 ${S} ${S}" width="${S}" height="${S}" role="img" aria-label="Route on the globe with day and night">
    <circle cx="${S / 2}" cy="${S / 2}" r="${S / 2 - 4}" fill="rgba(120,170,230,.18)"/>
    <path d="${path(d3.geoGraticule10())}" fill="none" stroke="rgba(255,255,255,.1)" stroke-width=".6"/>
    ${window.__land ? `<path d="${path(window.__land)}" fill="rgba(255,255,255,.34)"/>` : ''}
    <path d="${path(d3.geoCircle().center(anti).radius(96)())}" fill="#030816" opacity=".22"/><path d="${path(d3.geoCircle().center(anti).radius(90)())}" fill="#030816" opacity=".45"/>
    <path d="${line(run.pts.filter((_, i) => i % 5 === 0 || i === run.mins))}" fill="none" stroke="#fff" stroke-width="1.3" stroke-dasharray="2 5" stroke-linecap="round" opacity=".8"/>
    <path d="${line(run.pts.slice(0, state.minute + 1).filter((_, i) => i % 5 === 0).concat([p]))}" fill="none" stroke="#ffd08a" stroke-width="2.6" stroke-linecap="round"/>
    ${pin(proj([run.o.lon, run.o.lat]), run.o.code)}${pin(proj([run.d.lon, run.d.lat]), run.d.code)}
    ${pos ? `<circle cx="${pos[0]}" cy="${pos[1]}" r="7" fill="#ffd08a" stroke="#fff" stroke-width="2"/>` : ''}
  </svg>`;
}
function postcardSvg() {
  const { pts, o, d, dep, pick: p, ev } = run, n = 30;
  const stops = Array.from({ length: n + 1 }, (_, k) => `<stop offset="${k / n}" stop-color="${skyMid(pts[Math.round(k / n * (pts.length - 1))].el)}"/>`).join('');
  const date = new Intl.DateTimeFormat('en-GB', { timeZone: o.tz, day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(dep));
  return `<svg viewBox="0 0 640 360" role="img" aria-label="Light postcard"><defs><linearGradient id="pcg">${stops}</linearGradient></defs>
    <rect width="640" height="360" rx="22" fill="url(#pcg)"/>
    <text x="40" y="92" fill="#fff" font-size="64" font-weight="200" letter-spacing="-2" font-family="Inter">${o.code} – ${d.code}</text>
    <text x="42" y="124" fill="#fff" fill-opacity=".85" font-size="15" font-family="Inter">${esc(date)} · seat ${p.row}${p.letter} · ${hm(run.mins)} in the sky</text>
    <line x1="42" x2="598" y1="230" y2="230" stroke="#fff" stroke-opacity=".6" stroke-dasharray="1 6" stroke-linecap="round"/>
    ${ev.map(e => { const x = 42 + e.p.i / run.mins * 556; return `<circle cx="${x}" cy="230" r="4.5" fill="#fff"/><text x="${x}" y="256" fill="#fff" font-size="12" text-anchor="middle" font-family="Inter">${e.kind}</text>`; }).join('')}
    <text x="42" y="322" fill="#fff" fill-opacity=".8" font-size="13" font-family="Inter">The colour outside the window, minute by minute</text>
    <text x="598" y="322" fill="#fff" fill-opacity=".8" font-size="13" text-anchor="end" font-family="Inter">jharokha</text></svg>`;
}
const WINDS = [['unknown', 'Use the forecast'], ['0', 'From the north'], ['45', 'From the north-east'], ['90', 'From the east'], ['135', 'From the south-east'], ['180', 'From the south'], ['225', 'From the south-west'], ['270', 'From the west'], ['315', 'From the north-west']];
function landingHtml() {
  const { o, d } = run, fromWest = NOTES.filter(n => n.ap === d.code && n.fromWest && o.lon < 135);
  const noteRow = n => `<div class="item"><b>${n.side === 'L' ? 'Left side' : n.side === 'R' ? 'Right side' : 'Either side'}</b><p>${esc(n.text.replace(/^(Left|Right|Either) side: /, ''))} <span class="src">${src(n.src)}</span></p></div>`;
  let out = '';
  if (!d.rw) return `<p class="lead">No runway data for ${esc(d.name)} yet.</p>` + fromWest.map(noteRow).join('');
  const wf = windFrom();
  if (wf == null) {
    out += `<p class="lead">${state.windAuto ? `Forecast wind is light (${state.windAuto.kmh} km/h), so the runway is a toss-up.` : 'No forecast yet for your arrival time.'} ${d.def ? `${d.code} usually lands on runway ${d.def}.` : ''}</p>`;
    out += NOTES.filter(n => n.ap === d.code && n.when === 'arr' && n.rw).map(noteRow).join('') + fromWest.map(noteRow).join('');
  } else {
    const b = landingDir(d, wf), conf = b.diff < 35 ? 'Likely' : b.diff < 70 ? 'Fair chance' : 'Toss-up';
    const srcTxt = state.wind === 'unknown' ? `Forecast: wind from the ${compass(wf)}, ${state.windAuto.kmh} km/h at your arrival.` : `Using the wind you picked: from the ${compass(wf)}.`;
    out += `<div class="item"><b>${conf}: runway ${b.id}</b><span class="t">heading about ${Math.round(b.h)}°</span><p>${srcTxt} Planes land into the wind.</p></div>`;
    out += NOTES.filter(n => n.ap === d.code && n.when === 'arr' && n.rw === b.id).map(noteRow).join('') + fromWest.map(noteRow).join('');
  }
  const dep = NOTES.filter(n => n.ap === o.code && n.when === 'dep');
  if (dep.length) out += `<h2 style="font-size:20px;margin-top:22px">Taking off from ${esc(o.city)}</h2>` + dep.map(noteRow).join('');
  return out + `<p class="src" style="margin-top:16px">Wind forecast by ${src('https://open-meteo.com/', 'Open-Meteo')}. Runway headings are approximate, and air traffic control can change the plan.</p>`;
}
function delayHtml() {
  if (!state.delay) return '<p class="lead">Pick a delay to see what changes.</p>';
  const b = base.pick, n = run.pick, out = [];
  out.push(b.s === n.s ? `You still sit on the ${sideWord(n.s)}.` : `Switch to the ${sideWord(n.s)}: seat ${n.row}${n.letter}.`);
  const bs = base.ev.find(e => e.kind === 'sunset'), ns = run.ev.find(e => e.kind === 'sunset');
  if (bs && ns) out.push(`Sunset is now at ${when(ns, run.mins, run.o, run.d)}, ${where(ns.p.rel)} of the plane.`);
  else if (bs && !ns) out.push('You no longer see the sunset in the air.');
  else if (!bs && ns) out.push(`You now catch a sunset, ${where(ns.p.rel)} of the plane.`);
  return `<div class="item"><b>With a ${hm(state.delay)} delay</b><p>${esc(out.join(' '))}</p></div>`;
}
const SHEETS = {
  timeline: { html: () => `<h2 id="sheet-title">Where the sun is</h2><p class="lead">Warm bars: direct sun on that side. Middle strip: the sky outside.</p><div id="tl" class="scroll"></div><h2 style="font-size:20px;margin-top:24px">What if it leaves later?</h2><div class="chips">${[30, 60, 120, 0].map(m => `<button type="button" class="pill" data-d="${m}" aria-pressed="${state.delay === m}">${m ? '+' + hm(m) : 'On time'}</button>`).join('')}</div><div id="dbody">${delayHtml()}</div>`,
    after: () => { const el = $('#tl'); el.innerHTML = timelineSvg(Math.max(320, el.clientWidth)); body.querySelectorAll('[data-d]').forEach(b => b.addEventListener('click', () => { state.delay = +b.dataset.d; run = compute(state.delay); body.querySelectorAll('[data-d]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#dbody').innerHTML = delayHtml(); el.innerHTML = timelineSvg(Math.max(320, el.clientWidth)); renderResult(); })); } },
  moments: { html: () => {
    const { ev, a, o, d } = run, it = [];
    ev.forEach(e => { const w = where(e.p.rel); it.push([e.kind === 'sunset' ? 'Sunset' : 'Sunrise', when(e, run.mins, o, d), w === 'ahead' || w === 'behind' ? `Sun ${w} the plane, so both sides catch the glow.` : `Best from the ${w} side.`]); });
    if (ev.filter(e => e.kind === 'sunset').length > 1) it.unshift(['Two sunsets', 'Rare', 'You will watch the sun go down twice.']);
    if (a.day >= run.mins && run.mins > 300) it.unshift(['Endless day', 'All flight', 'You chase the sun and it never sets.']);
    if (a.gloryL + a.gloryR >= 10) { const s = a.gloryL >= a.gloryR ? 'L' : 'R'; it.push(['Glory chance', `${s === 'L' ? a.gloryL : a.gloryR} cruise min`, `With clouds below, look for a ring of colour around the plane's shadow on the ${sideWord(s)}.`]); }
    if (a.auroraMins >= 20) { const s = a.auroraL >= a.auroraR ? 'L' : 'R'; it.push(['Aurora window', hm(a.auroraMins), `Dark sky above 55° north, on the ${sideWord(s)}. Needs strong activity that night.`]); }
    if (!it.length) it.push(['A calm one', '', 'No sunrise or sunset on this flight.']);
    return `<h2 id="sheet-title">Moments in the sky</h2><p class="lead">What to look out for, and when.</p>` + it.map(([t, w, x]) => `<div class="item"><b>${esc(t)}</b><span class="t">${esc(w)}</span><p>${esc(x)}</p></div>`).join('') + `<p class="src" style="margin-top:14px">${src('https://atoptics.co.uk/blog/opod-glories/', 'About the glory')} · ${src('https://www.afar.com/magazine/how-to-see-the-northern-lights-when-you-fly', 'Aurora from a plane')}</p>`;
  } },
  landing: { html: () => `<h2 id="sheet-title">Landing in ${esc(run.d.city)}</h2><label for="wind" class="src">Forecast wind at your arrival</label><select id="wind">${WINDS.map(([v, t]) => `<option value="${v}" ${state.wind === v ? 'selected' : ''}>${t}</option>`).join('')}</select><div id="landbody">${landingHtml()}</div>`,
    after: () => $('#wind').addEventListener('change', e => { state.wind = e.target.value; $('#landbody').innerHTML = landingHtml(); }) },
  cabin: { html: () => `<h2 id="sheet-title">${esc(run.ac.name)}</h2><p class="lead">${run.ac.dimmable ? `Dimmable windows instead of shades. Even fully dark they let some light and heat through, and crew can lock them, so the shade side matters more here. <span class="src">${src('https://onemileatatime.com/american-airlines-787-window-dimmers/')}</span>` : 'Regular shades. Keep them up for take-off and landing.'}</p><div id="cab" class="scroll"></div><div class="legend"><span><i style="background:#ff9a5a"></i>Most sun</span><span><i style="background:#ffd08a"></i>Some sun</span><span><i style="background:#a9d6ff"></i>Shade</span><span><i style="border:2px solid #fff"></i>Your seat</span></div><p class="src" style="margin-top:12px">Generic layout. Real rows and missing windows vary by airline, so check yours on ${src('https://www.aerolopa.com/', 'aeroLOPA')}.</p>`, after: () => { $('#cab').innerHTML = cabinSvg(); } },
  route: { html: () => `<h2 id="sheet-title">${run.o.code} to ${run.d.code}</h2><p class="lead">Day and night at ${hm(state.minute)} into the flight. Real routes bend around winds and airspace.</p><div id="glb" style="display:flex;justify-content:center"></div>`,
    after: async () => { const el = $('#glb'), draw = () => { el.innerHTML = globeSvg(Math.min(420, el.clientWidth || 360)); }; draw(); if (!window.__land && window.topojson) { try { const t = await (await fetch('https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-110m.json')).json(); window.__land = topojson.feature(t, t.objects.land); draw(); } catch (e) {} } } },
  clock: { html: () => { const h = tzShift(); const dir = h >= 3 ? 'east' : h <= -3 ? 'west' : null; return `<h2 id="sheet-title">Your body clock</h2>` + (dir ? `<p class="lead">You fly ${dir} across ${Math.abs(h)} hours of time zones.</p><div class="item"><b>${dir === 'east' ? 'Move your clock earlier' : 'Move your clock later'}</b><p>${dir === 'east' ? 'Get bright light in your destination morning and keep evenings dim for the first days. Eastward trips are usually the harder ones.' : 'Afternoon and early evening light at your destination helps you stay up later.'}</p></div>` : `<p class="lead">Only ${Math.abs(h)} hour${Math.abs(h) === 1 ? '' : 's'} of time difference. Nothing to plan around.</p>`) + `<p class="src" style="margin-top:14px">Bright light is the strongest lever on the body clock. ${src('https://scientificamerican.com/article/how-to-prevent-jet-lag')}</p>`; } },
  delay: { html: () => `<h2 id="sheet-title">If it is delayed</h2><div class="chips">${[30, 60, 120, 0].map(m => `<button type="button" class="pill" data-d="${m}" aria-pressed="${state.delay === m}">${m ? '+' + hm(m) : 'On time'}</button>`).join('')}</div><div id="dbody">${delayHtml()}</div>`,
    after: () => body.querySelectorAll('[data-d]').forEach(b => b.addEventListener('click', () => { state.delay = +b.dataset.d; run = compute(state.delay); body.querySelectorAll('[data-d]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#dbody').innerHTML = delayHtml(); renderResult(); })) },
  postcard: { html: () => `<h2 id="sheet-title">Your light postcard</h2><p class="lead">Every flight paints its own strip of sky. This is yours.</p><div id="pc">${postcardSvg()}</div><button class="copy" id="copy" type="button">Copy summary</button>`,
    after: () => $('#copy').addEventListener('click', async () => { const p = run.pick; const t = `${run.o.code} to ${run.d.code}: sit in ${p.row}${p.letter}. ${p.why}`; try { await navigator.clipboard.writeText(t); $('#copy').textContent = 'Copied'; } catch (e) { $('#copy').textContent = 'Copy is blocked here'; } }) },
};

// ---------------- share studio (1080 x 1920 story cards) ----------------
const SH = { tpl: 'before', photo: null, seat: true };
function skyStops(ctx, x0, y0, x1, y1, n = 24) { const g = ctx.createLinearGradient(x0, y0, x1, y1); for (let k = 0; k <= n; k++) g.addColorStop(k / n, skyMid(run.pts[Math.round(k / n * (run.pts.length - 1))].el)); return g; }
function txt(ctx, s, x, y, size, weight = 400, alpha = 1, align = 'left', ls = 0) { ctx.font = `${weight} ${size}px Inter, system-ui, sans-serif`; ctx.fillStyle = `rgba(255,255,255,${alpha})`; ctx.textAlign = align; try { ctx.letterSpacing = ls + 'px'; } catch (e) {} ctx.fillText(s, x, y); try { ctx.letterSpacing = '0px'; } catch (e) {} }
function brand(ctx, W) { ctx.save(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(90, 168); ctx.lineTo(90, 128); ctx.arc(112, 128, 22, Math.PI, 0); ctx.lineTo(134, 168); ctx.stroke(); ctx.fillStyle = '#ffb25e'; ctx.beginPath(); ctx.arc(112, 140, 8, 0, 7); ctx.fill(); ctx.restore(); txt(ctx, 'jharokha', 156, 160, 38, 500, .95); }
function stripBar(ctx, x, y, w, h, marker) {
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.clip(); ctx.fillStyle = skyStops(ctx, x, 0, x + w, 0); ctx.fillRect(x, y, w, h); ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.stroke();
  run.ev.forEach(e => { const ex = x + e.p.i / run.mins * w; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, y + h / 2, 7, 0, 7); ctx.fill(); txt(ctx, e.kind, ex, y + h + 40, 26, 400, .85, 'center'); });
  if (marker != null) { const mx = x + marker / run.mins * w; ctx.fillStyle = '#fff'; ctx.fillRect(mx - 2, y - 14, 4, h + 28); }
}
function cardFacts() {
  const { o, d, dep, mins, a, ev, pick: p } = run;
  const day = new Intl.DateTimeFormat('en-GB', { timeZone: o.tz, weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(dep));
  const h = tzShift(), sunsets = ev.filter(e => e.kind === 'sunset').length, sunrises = ev.length - sunsets;
  const km = Math.round(kmOf(gcDist(o, d))).toLocaleString('en');
  const highlight = a.day >= mins && mins > 300 ? 'Chasing the sun. It never sets on this flight.'
    : ev.length ? `${ev[0].kind === 'sunset' ? 'Sunset' : 'Sunrise'} at ${when(ev[0], mins, o, d)}, ${where(ev[0].p.rel) === 'ahead' || where(ev[0].p.rel) === 'behind' ? where(ev[0].p.rel) + ' the plane' : 'on the ' + where(ev[0].p.rel)}`
    : a.day ? 'Daylight all the way' : 'A night flight under the stars';
  return { day, h, sunsets, sunrises, km, highlight, seat: `${p.row}${p.letter}` };
}
function drawBefore(ctx, W, H) {
  const { o, d, dep, mins } = run, f = cardFacts();
  ctx.fillStyle = skyStops(ctx, 0, 0, 0, H); ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(8,14,34,.28)'; ctx.fillRect(0, 0, W, H);
  brand(ctx, W);
  txt(ctx, 'Taking off', 90, 420, 44, 400, .85);
  txt(ctx, o.code, 84, 640, 230, 200, 1, 'left', -8);
  txt(ctx, `${o.city} · ${fmtTime(dep, o.tz)}`, 92, 715, 40, 400, .85);
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 4; ctx.setLineDash([2, 18]); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(140, 790); ctx.lineTo(140, 1010); ctx.stroke(); ctx.restore();
  ctx.save(); ctx.translate(140, 900); ctx.rotate(Math.PI); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(8, -10); ctx.lineTo(34, 6); ctx.lineTo(34, 14); ctx.lineTo(8, 6); ctx.lineTo(6, 26); ctx.lineTo(14, 34); ctx.lineTo(-14, 34); ctx.lineTo(-6, 26); ctx.lineTo(-8, 6); ctx.lineTo(-34, 14); ctx.lineTo(-34, 6); ctx.lineTo(-8, -10); ctx.closePath(); ctx.fill(); ctx.restore();
  txt(ctx, d.code, 84, 1250, 230, 200, 1, 'left', -8);
  txt(ctx, `${d.city} · ${fmtTime(dep + mins * 6e4, d.tz)} local`, 92, 1325, 40, 400, .85);
  ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.beginPath(); ctx.roundRect(70, 1450, W - 140, 330, 40); ctx.fill();
  const cols = [['Date', f.day], ['In the sky', hm(mins)], SH.seat ? ['Seat', f.seat] : ['Distance', f.km + ' km']];
  cols.forEach(([k, v], i) => { const x = 120 + i * 300; txt(ctx, k, x, 1530, 30, 400, .7); txt(ctx, v, x, 1595, 50, 400, 1); });
  txt(ctx, f.highlight, 120, 1710, 34, 400, .92);
}
function drawAfter(ctx, W, H) {
  const { d, mins } = run, f = cardFacts();
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0a1230'); g.addColorStop(1, skyMid(run.pts[run.pts.length - 1].el)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  brand(ctx, W);
  txt(ctx, 'Landed in', 90, 430, 56, 300, .85);
  txt(ctx, d.city, 84, 590, d.city.length > 9 ? 150 : 190, 200, 1, 'left', -6);
  stripBar(ctx, 90, 720, W - 180, 110);
  txt(ctx, 'The sky outside my window, start to finish', 90, 930, 30, 400, .7);
  const stats = [[hm(mins), 'in the sky'], [f.km + ' km', 'flown'], [Math.abs(f.h) < 1 ? 'Same' : `${f.h > 0 ? '+' : ''}${f.h}h`, 'time zones'], [`${f.sunsets} · ${f.sunrises}`, 'sunsets · sunrises']];
  stats.forEach(([v, k], i) => { const x = 90 + (i % 2) * 460, y = 1120 + Math.floor(i / 2) * 230; txt(ctx, v, x, y, 96, 200, 1, 'left', -3); txt(ctx, k, x + 4, y + 56, 32, 400, .75); });
  txt(ctx, `${run.o.code} to ${d.code} · ${f.day}${SH.seat ? ' · seat ' + f.seat : ''}`, 90, 1760, 34, 400, .85);
}
function drawPhoto(ctx, W, H) {
  const f = cardFacts(), p = run.pts[Math.min(state.minute, run.pts.length - 1)];
  if (SH.photo) { const im = SH.photo, s = Math.max(W / im.width, H / im.height), w = im.width * s, h = im.height * s; ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); }
  else { ctx.fillStyle = skyStops(ctx, 0, 0, 0, H); ctx.fillRect(0, 0, W, H); txt(ctx, 'Add your window photo', W / 2, H / 2 - 40, 52, 300, .9, 'center'); txt(ctx, 'Tap "Choose photo" below', W / 2, H / 2 + 20, 34, 400, .7, 'center'); }
  const g = ctx.createLinearGradient(0, H * .5, 0, H); g.addColorStop(0, 'rgba(6,10,26,0)'); g.addColorStop(1, 'rgba(6,10,26,.78)'); ctx.fillStyle = g; ctx.fillRect(0, H * .5, W, H * .5);
  const gt = ctx.createLinearGradient(0, 0, 0, 300); gt.addColorStop(0, 'rgba(6,10,26,.45)'); gt.addColorStop(1, 'rgba(6,10,26,0)'); ctx.fillStyle = gt; ctx.fillRect(0, 0, W, 300);
  brand(ctx, W);
  txt(ctx, `${run.o.code} → ${run.d.code}`, 84, 1410, 140, 200, 1, 'left', -4);
  const lat = `${Math.abs(p.lat).toFixed(0)}°${p.lat >= 0 ? 'N' : 'S'} ${Math.abs(p.lon).toFixed(0)}°${p.lon >= 0 ? 'E' : 'W'}`;
  const sun = !p.up ? 'night outside' : `sun ${Math.max(0, Math.round(p.el))}° up, ${where(p.rel)}`;
  const zt = state.minute < run.mins / 2 ? run.o : run.d;
  txt(ctx, `${fmtTime(p.t, zt.tz)} ${zt.code} time · near ${lat} · ${sun}`, 92, 1480, 32, 400, .88);
  stripBar(ctx, 90, 1560, W - 180, 56, state.minute);
  txt(ctx, `${f.day} · ${hm(run.mins)} flight${SH.seat ? ' · seat ' + f.seat : ''}`, 92, 1760, 32, 400, .8);
}
async function paintCard() {
  const c = $('#card'); if (!c) return; const ctx = c.getContext('2d'), W = 1080, H = 1920;
  try { await document.fonts.load('200 100px Inter'); await document.fonts.load('400 40px Inter'); } catch (e) {}
  ctx.clearRect(0, 0, W, H);
  ({ before: drawBefore, photo: drawPhoto, after: drawAfter })[SH.tpl](ctx, W, H);
}
function shareHtml() {
  const tabs = [['before', 'Before you fly'], ['photo', 'Window photo'], ['after', 'After landing']];
  return `<h2 id="sheet-title">Share your flight</h2><p class="lead">Story-sized cards, painted in your flight's own sky. Nothing is uploaded: the photo stays on your device.</p>
  <div class="chips">${tabs.map(([k, t]) => `<button type="button" class="pill" data-tpl="${k}" aria-pressed="${SH.tpl === k}">${t}</button>`).join('')}</div>
  <div class="studio"><canvas id="card" width="1080" height="1920" aria-label="Story card preview"></canvas>
  <div class="studio-side">
    <div id="photo-ctl" class="${SH.tpl === 'photo' ? '' : 'hidden'}"><label class="filebtn">Choose photo<input type="file" id="photo" accept="image/*"></label><p class="src">The card uses the moment on the flight slider, so move it to when you took the photo.</p></div>
    <label class="toggle"><input type="checkbox" id="showseat" ${SH.seat ? 'checked' : ''}> Show my seat</label>
    <div class="btnrow"><button type="button" class="go" id="sharenow">Share</button><button type="button" class="ghostbtn" id="save">Save image</button></div>
    <p class="src" id="savemsg"></p>
    <div id="fallback"></div>
  </div></div>`;
}
SHEETS.share = { html: shareHtml, after: () => {
  paintCard();
  body.querySelectorAll('[data-tpl]').forEach(b => b.addEventListener('click', () => { SH.tpl = b.dataset.tpl; body.querySelectorAll('[data-tpl]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#photo-ctl').classList.toggle('hidden', SH.tpl !== 'photo'); $('#fallback').innerHTML = ''; paintCard(); }));
  $('#showseat').addEventListener('change', e => { SH.seat = e.target.checked; paintCard(); });
  $('#photo').addEventListener('change', e => { const f = e.target.files && e.target.files[0]; if (!f) return; const url = URL.createObjectURL(f); const im = new Image(); im.onload = () => { SH.photo = im; paintCard(); }; im.src = url; });
  const name = () => `jharokha-${run.o.code}-${run.d.code}-${SH.tpl}.png`.toLowerCase();
  const blobOf = () => new Promise(r => $('#card').toBlob(r, 'image/png'));
  const save = async () => {
    const b = await blobOf(); if (!b) return;
    const url = URL.createObjectURL(b), link = document.createElement('a');
    link.href = url; link.download = name(); document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
    $('#savemsg').textContent = 'Saved. Add it to your story.';
  };
  const canFiles = (() => { try { return !!(navigator.canShare && navigator.canShare({ files: [new File([new Blob(['x'])], 'x.png', { type: 'image/png' })] })); } catch (e) { return false; } })();
  if (!canFiles) $('#sharenow').classList.add('hidden');
  $('#sharenow').addEventListener('click', async () => {
    const b = await blobOf(); if (!b) return;
    const file = new File([b], name(), { type: 'image/png' });
    try { await navigator.share({ files: [file], title: `${run.o.code} to ${run.d.code}` }); } catch (e) { if (e && e.name !== 'AbortError') save(); }
  });
  $('#save').addEventListener('click', save);
} };
}
