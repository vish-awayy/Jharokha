{
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const apOf = c => AIRPORTS.find(a => a.code === String(c || '').trim().toUpperCase());
// Search airports by code, city or name; accents do not matter and bigger airports come first
const PLAIN = { ł: 'l', ø: 'o', đ: 'd', ð: 'd', ß: 'ss', æ: 'ae', œ: 'oe', ı: 'i', þ: 'th' };
const fold = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[łøđðßæœıþ]/g, c => PLAIN[c]).replace(/['’‘`.]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\bsaint\b/g, 'st').replace(/\bfort\b/g, 'ft');
const tight = s => s.replace(/ /g, ''); // "Hong Kong" and "Hongkong" are the same place
const splitNames = s => String(s || '').split(';').map(fold).filter(Boolean);
// Each hit says how well it matched: level 0 is the exact name or code, higher is looser
function rankAirports(text) {
  let q = fold(text).replace(/ (international )?airport$/, ''); if (!q) return [];
  const qt = tight(q), hits = [];
  for (const a of AIRPORTS) {
    if (!a.key) { const city = fold(a.city), name = fold(a.name), nick = splitNames(PLACE_NAMES[a.code]), also = splitNames(a.also); a.key = { code: a.code.toLowerCase(), city, name, own: [city, name, ...nick].map(tight), nick: nick.map(tight), also: also.map(tight), words: ' ' + [city, name, ...nick, ...also].join('  '), land: fold(country(a)) }; }
    const k = a.key, size = a.size || 0;
    const own = k.own.includes(qt), nick = k.nick.includes(qt), code = k.code === q, also = k.also.includes(qt);
    if (own || code || also) { hits.push({ a, level: 0, score: size + (code ? .5 : nick ? .2 : own ? 0 : -.5) }); continue; }
    const m = k.city.startsWith(q) || k.name.startsWith(q) ? 2 : k.words.includes(' ' + q) ? 3 : k.code.startsWith(q) ? 4 : k.city.includes(q) || k.name.includes(q) ? 5 : q.length > 3 && k.land.startsWith(q) ? 6 : 9;
    if (m < 9) hits.push({ a, level: m, score: size });
  }
  return hits.sort((x, y) => x.level - y.level || y.score - x.score);
}
const searchAirports = text => rankAirports(text).slice(0, 6).map(h => h.a);
// What typed text means: one airport, or a choice when it could be places far apart
function settleAirport(text) {
  const hits = rankAirports(text), top = hits[0]; if (!top) return {};
  const same = hits.filter(h => h.level === top.level && h.score >= top.score - 1);
  const rivals = same.filter(h => distKm(h.a, top.a) > 150);
  if (!rivals.length && top.level < 4) return { a: top.a };
  const seen = [];
  for (const h of rivals.length ? same : hits) if (!seen.some(s => distKm(s, h.a) < 80)) seen.push(h.a);
  return seen.length > 1 ? { choices: seen.slice(0, 5) } : { a: top.a };
}
function distKm(a, b) { const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(Math.min(1, x))); }
let regionNames = null; try { regionNames = new Intl.DisplayNames(['en'], { type: 'region' }); } catch (e) { /* older browser: no country names */ }
const country = a => { try { return a.cc && regionNames ? regionNames.of(a.cc) : ''; } catch (e) { return ''; } };
const placeOf = a => [a.city, country(a)].filter(Boolean).join(', ');
const acOf = id => AIRCRAFT.find(a => a.id === id) || AIRCRAFT[0];
// Plane not known: longer routes are usually flown by two-aisle jets, shorter ones by one-aisle jets
const likelyAc = (o, d) => distKm(o, d) > 4800 ? Object.assign({}, acOf('A359'), { name: 'Likely a two-aisle jet', guess: true }) : Object.assign({}, acOf('A320'), { name: 'Likely a one-aisle jet', guess: true });
const sideWord = s => s === 'L' ? 'left' : 'right';
const other = s => s === 'L' ? 'R' : 'L';
const hm = m => { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return h ? `${h}h ${String(r).padStart(2, '0')}m` : `${r}m`; };
const store = { get(k) { try { return JSON.parse(localStorage.getItem('jk_' + k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('jk_' + k, JSON.stringify(v)); } catch (e) {} } };
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const EMBEDQ = new URLSearchParams(location.search).get('embed'), EMBED = EMBEDQ === '1';
if (EMBED) document.documentElement.classList.add('embed');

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
function setSky(el, sideSign, gx) {
  const z = pal(ZEN, el), h = pal(HOR, el);
  $('#sky').style.background = `linear-gradient(180deg, ${rgb(z)} 0%, ${rgb(mix(z, h, .55))} 55%, ${rgb(h)} 100%)`;
  $('#stars').style.opacity = el < -6 ? Math.min(1, (-6 - el) / 8) : 0;
  const x = gx != null ? gx : sideSign < -0.25 ? 16 : sideSign > 0.25 ? 84 : 50;
  const y = el < -3 ? 110 : el < 0 ? 96 : Math.max(8, 92 - el * 1.4);
  const a = el < -3 ? 0 : el < 0 ? (el + 3) / 3 * .55 : el < 30 ? .55 : .35;
  $('#glow').style.background = `radial-gradient(circle at ${x}% ${y}%, rgba(255,214,150,${a}) 0, rgba(255,170,100,${a * .45}) 12%, rgba(255,150,90,0) 42%)`;
  const cl = $('#clouds'); if (cl) { const day = Math.max(0, Math.min(1, (el + 6) / 14)); cl.style.opacity = (.16 + .5 * day).toFixed(2); cl.style.setProperty('--cloud', el < 2 ? `rgba(255,${190 + Math.round(day * 40)},${170 + Math.round(day * 60)},.9)` : 'rgba(255,255,255,.95)'); }
}
document.documentElement.style.background = '#0d1838';

// ---------------- search screen ----------------
// Dates on the visitor's own calendar, not UTC
const localDay = (plus = 0) => { const n = new Date(), p = x => String(x).padStart(2, '0'); const t = new Date(n.getFullYear(), n.getMonth(), n.getDate() + plus); return `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())}`; };
const tomorrow = localDay(1);
const saved = store.get('form') || {};
const state = { o: saved.o || 'SFO', d: saved.d || 'CDG', date: saved.date >= localDay() ? saved.date : tomorrow, // a remembered date that has passed resets
  time: saved.time || '15:40', ac: saved.acSet && saved.ac || '', mode: saved.mode || 'best', delay: 0, minute: 0, wind: 'unknown', fnum: saved.fnum || '', useRoute: !!saved.useRoute, flight: null, legs: null };
$('#ac').innerHTML = '<option value="">Not sure</option>' + AIRCRAFT.map(a => `<option value="${a.id}">${esc(a.name)}</option>`).join('');
$('#try').innerHTML = 'Or try a sample route: ' + EXAMPLES.slice(0, 4).map((e, i) => `<button type="button" data-ex="${i}">${esc(e.o)} to ${esc(e.d)}</button>`).join(' · ');
function fillForm() {
  for (const k of ['o', 'd']) { const a = apOf(state[k]); $('#' + k).value = a ? a.code : ''; $('#' + k + '-city').textContent = a ? placeOf(a) : ''; }
  $('#date').value = state.date; $('#fdate').value = state.date; $('#time').value = state.time; $('#ac').value = state.ac; $('#fnum').value = state.fnum;
  $('#fn-fields').classList.toggle('hidden', state.useRoute); $('#route-fields').classList.toggle('hidden', !state.useRoute);
  $('#toggle-route').textContent = state.useRoute ? 'Use a flight number instead' : 'No flight number? Enter the route';
  renderRecent();
  document.querySelectorAll('#modes [data-mode], #want [data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === state.mode));
}
fillForm();
function autocomplete(k) {
  const inp = $('#' + k), box = $('#f-' + k); let list = null, idx = 0, hits = [];
  const close = () => { if (list) { list.remove(); list = null; } };
  const choose = a => { if (state[k] && state[k] !== a.code) state.ac = $('#ac').value = ''; // a plane picked for another route no longer applies
    state[k] = a.code; inp.value = a.code; $('#' + k + '-city').textContent = placeOf(a); close(); $('#err').textContent = ''; };
  const show = () => {
    close(); hits = searchAirports(inp.value);
    if (!hits.length) return; idx = 0;
    list = document.createElement('div'); list.className = 'sugg'; list.setAttribute('role', 'listbox');
    list.innerHTML = hits.map((a, i) => `<button type="button" role="option" data-i="${i}" class="${i === 0 ? 'on' : ''}"><b>${a.code}</b><span>${esc(a.name)}<small>${esc(placeOf(a))}</small></span></button>`).join('');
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
  // Settle on what was typed: the one place it clearly means, else ask, else say we do not know it
  const commit = () => {
    close(); const text = inp.value.trim(), now = apOf(state[k]);
    if (!text || (now && text === now.code)) { inp.value = now ? now.code : ''; return null; } // empty or already chosen
    const { a, choices } = settleAirport(text);
    if (a) { choose(a); return null; }
    if (state[k]) state.ac = $('#ac').value = '';
    state[k] = ''; $('#' + k + '-city').textContent = choices ? 'Which one?' : 'Airport not found';
    return { text, choices, choose };
  };
  inp.addEventListener('blur', () => setTimeout(commit, 120));
  return commit;
}
const commitAirports = [autocomplete('o'), autocomplete('d')];
$('#swap').addEventListener('click', () => { commitAirports.forEach(f => f()); [state.o, state.d] = [state.d, state.o]; fillForm(); });
$('#date').addEventListener('change', e => state.date = e.target.value || tomorrow);
$('#fdate').addEventListener('change', e => state.date = e.target.value || tomorrow);
$('#fnum').addEventListener('input', e => { state.fnum = e.target.value.toUpperCase(); $('#err').textContent = ''; });
$('#toggle-route').addEventListener('click', () => { state.useRoute = !state.useRoute; $('#err').textContent = ''; $('#legs').innerHTML = ''; fillForm(); });
$('#time').addEventListener('change', e => state.time = e.target.value || '12:00');
$('#ac').addEventListener('change', e => { const v = e.target.value; commitAirports.forEach(f => f()); state.ac = e.target.value = v; }); // settle the route first, so it cannot clear this choice
document.querySelectorAll('#modes [data-mode]').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
// On the home screen the choice only prepares the search; on a result it re-picks the seat
document.querySelectorAll('#want [data-mode]').forEach(b => b.addEventListener('click', () => { state.mode = b.dataset.mode; document.querySelectorAll('#want [data-mode]').forEach(x => x.setAttribute('aria-pressed', x === b)); store.set('form', Object.assign(store.get('form') || {}, { mode: state.mode })); }));
function setMode(m) { state.mode = m; fillForm(); store.set('form', Object.assign(store.get('form') || {}, { mode: m })); if (run) { run = compute(state.delay); base = compute(0); state.minute = startMinute(run); renderResult(); } }
// Open the scrubber on the moment that matters, else the first daylight minute
function startMinute(r) { if (r.pick.at != null) return r.pick.at; const i = r.pts.findIndex(p => p.up); return i >= 0 ? i : Math.min(30, r.mins); }
$('#try').addEventListener('click', e => { const i = e.target.dataset.ex; if (i == null) return; const x = EXAMPLES[+i]; Object.assign(state, { o: x.o, d: x.d, time: x.time, ac: x.ac, useRoute: true }); fillForm(); });
$('#form').addEventListener('submit', e => { e.preventDefault(); submit(); });

// idle sky on the search screen: a slow dusk breathing
let idle = null, idleT = 1.2;
function startIdle() {
  stopIdle(); document.body.classList.add('home');
  const tick = () => { idleT += reduce ? 0 : 0.0079; const k = (Math.sin(idleT) + 1) / 2; setSky(-14 + 34 * k, 0, 18 + 64 * ((idleT / (2 * Math.PI)) % 1)); };
  tick(); if (!reduce) idle = setInterval(tick, 60);
}
function stopIdle() { if (idle) clearInterval(idle); idle = null; document.body.classList.remove('home'); }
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
    ac = state.ac ? acOf(state.ac) : likelyAc(o, d); mins = estDuration(o, d);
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
  if (/ATR|DASH|Q400|DHC|TURBOPROP|SAAB/.test(s)) return t('ATR7'); if (/EMBRAER|E1[79]\d|E2|ERJ|CRJ|CANADAIR/.test(s)) return t('E175');
  if (/747/.test(s)) return t('B748'); if (/767/.test(s)) return t('B763'); if (/757/.test(s)) return t('B752');
  if (/787/.test(s)) return t('B789'); if (/777/.test(s)) return t('B77W'); if (/A?350/.test(s)) return t('A359');
  if (/A?3[34]\d/.test(s)) return t('A333'); if (/A?380/.test(s)) return t('A388'); if (/A?321/.test(s)) return t('A321');
  if (/A?32[0N]|A?319/.test(s)) return t('A320'); if (/A?220|BCS/.test(s)) return t('A220'); if (/MAX|7M8|38M/.test(s)) return t('B38M');
  if (/737/.test(s)) return t('B738');
  return Object.assign({}, acOf('A320'), { name: m ? m + ' (generic cabin)' : 'Aircraft not confirmed yet' });
}
function useLeg(leg, number) {
  const o = apFromApi(leg.from), d = apFromApi(leg.to);
  if (!o || !d) { const miss = [!o && (leg.from.iata || leg.from.icao), !d && (leg.to.iata || leg.to.icao)].filter(Boolean).join(' and '); $('#err').textContent = `We can't place ${miss} on the map yet. Try entering the route instead.`; offerRoute(); return false; }
  const depS = Date.parse(leg.depUtc), arrS = Date.parse(leg.arrUtc);
  const depR = leg.depRevisedUtc ? Date.parse(leg.depRevisedUtc) : NaN, arrR = leg.arrRevisedUtc ? Date.parse(leg.arrRevisedUtc) : NaN;
  const dep = isNaN(depR) ? depS : depR, arr = isNaN(arrR) ? arrS : arrR;
  if (isNaN(dep) || isNaN(arr) || arr <= dep) { $('#err').textContent = 'The schedule for this flight is incomplete. Try entering the route instead.'; return false; }
  state.leg = leg; state.flight = { o, d, ac: leg.aircraft ? acFromModel(leg.aircraft) : likelyAc(o, d), mins: Math.round((arr - dep) / 6e4), dep, number: leg.number || number, airline: leg.airline, late: isNaN(depR) ? 0 : Math.round((depR - depS) / 6e4), aircraftKnown: !!leg.aircraft };
  return true;
}
// Which airport's clock to use for a moment: the nearer end of the flight
function zoneFor(i, mins, o, d) { return i < mins / 2 ? o : d; }
function when(e, mins, o, d) {
  const i = e.p.i, near = Math.min(i, mins - i);
  if (near > 180) return `${hm(i)} into the flight`;
  const z = zoneFor(i, mins, o, d); return `${fmtTime(e.p.t, z.tz)} ${z.city} time`;
}
const cap = s => s[0].toUpperCase() + s.slice(1);
const rel = w => w === 'ahead' ? 'ahead of the plane' : w === 'behind' ? 'behind the plane' : 'on the ' + w;
function pick(mode, a, ac, ev, o, d, mins) {
  let s, why = '', note = '', warn = false, at = null;
  const evSide = e => { const w = where(e.p.rel); return w === 'left' ? 'L' : w === 'right' ? 'R' : null; };
  const shade = () => {
    s = a.shadeSide === 'either' ? 'L' : a.shadeSide;
    const ds = s === 'L' ? a.directL : a.directR, dn = s === 'L' ? a.directR : a.directL;
    if (a.day === 0) why = 'Dark the whole way. Either side works.';
    else if (a.shadeSide === 'either') why = a.directL + a.directR ? `Similar sun on both sides: ${hm(a.directL)} left, ${hm(a.directR)} right. Either side works.` : 'Very little direct sun on either side. Either works.';
    else if (dn > ds * 1.25 + 5) why = `${hm(dn)} of direct sun on the other side. ${ds ? hm(ds) : 'None'} on yours.`;
    else why = ds > dn + 5 ? `Your side gets longer sun (${hm(ds)}, not ${hm(dn)}), but it is weaker overall.` : ds + dn ? `Close call for direct sun: ${hm(ds)} on your side, ${hm(dn)} on the other.` : 'Very little direct sun on either side. Yours gets a touch less.';
  };
  if (mode === 'best') {
    const sideEv = ev.find(e => evSide(e));
    const land = NOTES.filter(n => n.ap === d.code && n.when === 'arr' && (n.side === 'L' || n.side === 'R') && (n.rw ? n.rw === d.def : n.fromWest ? o.lon < 135 : false));
    if (sideEv) { s = evSide(sideEv); at = sideEv.p.i; const w = when(sideEv, mins, o, d); why = `${cap(sideEv.kind)} on your side, ${/into/.test(w) ? w : 'at ' + w}.`; }
    else if (a.auroraMins >= 40) { s = a.auroraL >= a.auroraR ? 'L' : 'R'; why = `${hm(a.auroraMins)} of dark northern sky on your side. Aurora if it's a strong night.`; }
    else if (a.goldL + a.goldR >= 6) { s = a.goldL >= a.goldR ? 'L' : 'R'; why = `Golden light on your side for ${hm(Math.max(a.goldL, a.goldR))}.`; }
    else if (land.length) { s = land[0].side; at = Math.max(0, mins - 8); why = `Best for the landing: ${land[0].text.replace(/^(Left|Right) side: /, '')}`; }
    else if (ev.length) { shade(); at = ev[0].p.i; why = `${cap(ev[0].kind)} ${rel(where(ev[0].p.rel))} (${when(ev[0], mins, o, d)}), so both sides see it. You get the shadier side.`; }
    else { shade(); why = 'No sunrise or sunset on this flight. ' + why; }
    const mine = s === 'L' ? a.directL : a.directR, theirs = s === 'L' ? a.directR : a.directL;
    if (mine > theirs + 20) warn = true;
  }
  else if (mode === 'golden' && a.goldL + a.goldR >= 4) { s = a.goldL >= a.goldR ? 'L' : 'R'; const e = ev.find(x => evSide(x) === s); if (e) at = e.p.i; why = e ? `${cap(e.kind)} on your side, ${when(e, mins, o, d).replace(/^(\d\d:\d\d)/, 'at $1')}.` : `Golden light on your side for ${hm(s === 'L' ? a.goldL : a.goldR)}.`; }
  else if (mode === 'aurora' && a.auroraMins >= 20) { s = a.auroraL >= a.auroraR ? 'L' : 'R'; why = `${hm(a.auroraMins)} of dark northern sky on your side. It still needs a strong aurora night.`; }
  else { if (mode !== 'shade') note = { golden: 'No sunrise or sunset on this flight, so this is the shade pick.', aurora: 'Too little dark northern sky for an aurora, so this is the shade pick.', glory: 'Showing the shade pick.' }[mode] || ''; shade(); }
  const letters = ac.layout.replace(/ /g, ''), letter = s === 'L' ? letters[0] : letters[letters.length - 1];
  return { s, letter, row: ac.highWing ? ac.wing[1] + 2 : Math.max(4, ac.wing[0] - 4), why, note, warn, at };
}

// ---------------- result screen ----------------
// When a lookup fails, offer the way that always works
function offerRoute() {
  $('#legs').innerHTML = '<button type="button" class="pill" id="useroute">Enter the route instead</button>';
  $('#legs').onclick = e => { if (!e.target.closest('#useroute')) return; state.useRoute = true; $('#err').textContent = ''; $('#legs').innerHTML = ''; fillForm(); $('#o').focus(); };
}
// Never guess between places far apart: show them and let the traveller pick
function askAirport({ text, choices, choose }) {
  if (!choices) { $('#err').textContent = `We could not find "${text}". Try the nearest big city or the airport code.`; return; }
  $('#err').textContent = `Which "${text}" do you mean?`;
  $('#legs').innerHTML = choices.map((a, i) => `<button type="button" class="pill" data-ap="${i}">${esc(placeOf(a))} (${a.code})</button>`).join(' ');
  $('#legs').onclick = e => { const b = e.target.closest('[data-ap]'); if (b) { choose(choices[+b.dataset.ap]); submit(); } };
}
async function submit() {
  $('#err').textContent = ''; $('#legs').innerHTML = '';
  if (!state.useRoute) {
    const num = ($('#fnum').value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    state.date = $('#fdate').value || tomorrow;
    if (!/^[A-Z0-9]{2,3}\d{1,4}[A-Z]?$/.test(num)) { $('#err').textContent = 'Type a flight number like BA 286 or AI 101.'; return; }
    state.fnum = num; const btn = $('#go'); btn.disabled = true; btn.textContent = 'Looking up your flight';
    let data = null;
    try { const r = await fetch(`${window.JK_API_BASE || ''}/api/flight?number=${encodeURIComponent(num)}&date=${state.date}`); data = await r.json(); if (!r.ok) throw new Error(data && data.error); }
    catch (e) { $('#err').textContent = (e && e.message) || 'Could not look up that flight.'; offerRoute(); btn.disabled = false; btn.textContent = 'Find my seat'; return; }
    btn.disabled = false; btn.textContent = 'Find my seat';
    if (data.legs.length > 1) {
      $('#legs').innerHTML = '<span class="try">This flight has more than one leg. Pick yours:</span> ' + data.legs.map((l, i) => `<button type="button" class="pill" data-leg="${i}">${esc(l.from.iata || l.from.icao)} to ${esc(l.to.iata || l.to.icao)}${l.depLocal ? ' · ' + esc(new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(l.depLocal.slice(0, 10) + 'T12:00Z')) + ', ' + l.depLocal.slice(11, 16)) : ''}</button>`).join('');
      $('#legs').onclick = e => { const b = e.target.closest('[data-leg]'); if (b && useLeg(data.legs[+b.dataset.leg], num)) submit2(); };
      return;
    }
    if (!useLeg(data.legs[0], num)) return;
  } else {
    state.flight = null;
    const open = commitAirports.map(f => f()).find(Boolean); if (open) { askAirport(open); return; }
  }
  submit2();
}
function submit2() {
  const r = compute(0);
  if (!r) { $('#err').textContent = 'Choose two different airports from the list.'; return; }
  state.delay = 0; run = r; base = r; state.minute = startMinute(r);
  store.set('form', { o: state.o, d: state.d, date: state.date, time: state.time, ac: state.ac, acSet: !!state.ac, mode: state.mode, fnum: state.fnum, useRoute: state.useRoute });
  if (state.flight && !state.useRoute) addRecent({ fnum: state.fnum, date: state.date, label: `${state.flight.number} · ${state.flight.o.code} to ${state.flight.d.code}`, leg: state.leg });
  state.wind = 'unknown'; state.windAuto = null;
  stopIdle(); $('#s-search').classList.add('hidden'); $('#s-result').classList.remove('hidden'); window.scrollTo(0, 0);
  if (!EMBEDQ) try { history.replaceState(null, '', flightPath()); } catch (e) {}
  renderResult(); fetchWind();
}
// Links to a flight, so it can be shared, embedded or opened from a booking email
function flightPath() {
  if (state.flight && !state.useRoute) return `/?flight=${encodeURIComponent(state.fnum)}&date=${state.date}`;
  return `/?from=${state.o}&to=${state.d}&date=${state.date}&time=${encodeURIComponent(state.time)}${state.ac ? '&ac=' + state.ac : ''}`;
}
function flightUrl() { return location.origin + flightPath(); }
// Recent flight searches, kept only in this browser
function getRecent() { return store.get('recent') || []; }
function addRecent(r) { const list = getRecent().filter(x => !(x.fnum === r.fnum && x.date === r.date)); list.unshift(r); store.set('recent', list.slice(0, 4)); }
function renderRecent() {
  const list = state.useRoute ? [] : getRecent();
  $('#recent').innerHTML = list.map((r, i) => `<button type="button" data-r="${i}">${esc(r.label)} · ${esc(new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(r.date + 'T12:00Z')))}</button>`).join('');
}
$('#recent').addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (!b) return; const r = getRecent()[+b.dataset.r]; state.fnum = r.fnum; state.date = r.date; state.useRoute = false; fillForm(); if (r.leg && useLeg(r.leg, r.fnum)) submit2(); else submit(); });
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
$('#back').addEventListener('click', () => { try { history.replaceState(null, '', '/'); } catch (e) {} stopPlay(); $('#s-result').classList.add('hidden'); $('#s-search').classList.remove('hidden'); fillForm(); startIdle(); });
function renderResult() {
  const { o, d, pick: p, ac, dep } = run;
  const date = new Intl.DateTimeFormat('en-GB', { timeZone: o.tz, day: 'numeric', month: 'short' }).format(new Date(dep));
  const f = state.flight && !state.useRoute ? state.flight : null;
  $('#rl1').textContent = `${f ? f.number + ' · ' : ''}${o.code} → ${d.code}`;
  $('#rl2').textContent = `${date} · ${fmtTime(dep, o.tz)} · ${ac.name}${f && f.late > 0 ? ` · ${hm(f.late)} late` : ''}`;
  $('#seat').innerHTML = `<small>Sit in</small>${p.row}${p.letter}`;
  const letters = ac.layout.replace(/ /g, ''), L = p.s === 'L' ? letters[0] : letters[letters.length - 1];
  $('#side').innerHTML = ac.highWing ? `${cap(sideWord(p.s))} window, behind the propellers.<span class="backup" style="display:block">Backup: any ${L} seat behind row ${ac.wing[1]}.</span>` : `${cap(sideWord(p.s))} window, ahead of the wing.<span class="backup" style="display:block">Backup: any ${L} seat outside rows ${ac.wing[0]} to ${ac.wing[1]}.</span>`;
  $('#why').textContent = p.why + (p.note ? ' ' + p.note : '');
  $('#chiprow').innerHTML = (p.warn ? '<button type="button" class="chip2" id="warnchip">More sun on this side. Switch to Shade</button>' : '') + (run.ac.guess ? '<span class="chip2" style="cursor:default">Plane not confirmed. Check the row on your seat map</span>' : '');
  const w = $('#warnchip'); if (w) w.addEventListener('click', () => setMode('shade'));
  fillForm(); renderTiles(); renderNow();
  if (EMBED) { let c = $('#embedcta'); if (!c) { c = document.createElement('a'); c.id = 'embedcta'; c.target = '_blank'; c.rel = 'noopener'; c.className = 'go'; $('#why').after(c); } c.href = flightUrl(); c.textContent = 'See your full flight story'; if (window.JK_AIRLINES && JK_AIRLINES[new URLSearchParams(location.search).get('airline')]) { let s = $('#embedshare'); if (!s) { s = document.createElement('button'); s.type = 'button'; s.id = 'embedshare'; s.className = 'go'; s.textContent = 'Share your flight story'; s.addEventListener('click', () => openSheet('share')); c.before(s); } c.className = 'ghostbtn linkbtn'; } }
  JK.hooks.forEach(f => { try { f(); } catch (e) { console.error(e); } });
}
function strip(n = 20) { return 'linear-gradient(90deg,' + Array.from({ length: n + 1 }, (_, k) => skyMid(run.pts[Math.round(k / n * (run.pts.length - 1))].el) + ` ${k / n * 100}%`).join(',') + ')'; }
function tzShift() { let h = (tzOffset(run.dep, run.d.tz) - tzOffset(run.dep, run.o.tz)) / 36e5; if (h > 12) h -= 24; if (h < -12) h += 24; return h; }
function renderTiles() {
  const { a, d, ac, mins, o } = run;
  let land;
  const wf = windFrom();
  if (!d.rw) land = { v: '', s: '' };
  else if (wf != null) { const b = landingDir(d, wf), n = NOTES.find(x => x.ap === d.code && x.when === 'arr' && x.rw === b.id && x.side !== 'either'); land = { v: `Likely runway ${b.id}`, s: `wind from the ${compass(wf)}`, note: n ? `Likely runway ${b.id}. ${n.text}` : `Likely runway ${b.id}, with the wind from the ${compass(wf)}.` }; }
  else if (state.windAuto) land = { v: 'Light winds', s: d.def ? `usually runway ${d.def}` : 'the runway is a toss-up' };
  else if (d.def) land = { v: `Usually runway ${d.def}`, s: 'forecast opens 2 weeks out' };
  else land = { v: 'Runway depends on the wind', s: 'forecast opens 2 weeks out' };
  const h = tzShift(), km = Math.round(kmOf(gcDist(o, d))).toLocaleString('en');
  const pill = (id, t) => `<button type="button" class="pill" data-sheet="${id}">${t}</button>`;
  $('#tiles').innerHTML = `<div class="glass storybox">
      <div class="storyhead"><h2>Your flight story</h2><span>${km} km · ${hm(mins)}${Math.abs(h) >= 1 ? ` · ${h > 0 ? '+' : ''}${h}h time change` : ''}</span></div>
      <ol class="story" id="story"></ol>
      <p class="storynote" id="storynote"></p>
      <div class="btnrow"><button type="button" class="ghostbtn" id="icsbtn">Add reminders to my calendar</button></div>
    </div>
    <div class="more">${pill('timeline', 'Sun on each side')}${pill('cabin', 'Cabin and seats')}${pill('landing', 'Landing forecast')}${pill('route', 'Globe')}${pill('clock', 'Body clock')}</div>`;
  if (JK.renderStory) JK.renderStory(land);
  const ib = $('#icsbtn'); if (ib) ib.addEventListener('click', () => { if (JK.downloadIcs) { JK.downloadIcs(); ib.textContent = 'Downloaded. Open it to add'; } });
}
$('#sharebtn').addEventListener('click', () => openSheet('share'));
$('#storybtn').addEventListener('click', () => openSheet('share'));
$('#wmbtn').addEventListener('click', () => { if (JK.openWM) JK.openWM(); });
$('#tiles').addEventListener('click', e => { const t = e.target.closest('[data-sheet]'); if (!t) return; if (t.dataset.sheet === 'window') { if (JK.openWM) JK.openWM(); return; } openSheet(t.dataset.sheet); });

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
  if (JK.onNow) JK.onNow(state.minute);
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
  if (bs && ns) { const w = when(ns, run.mins, run.o, run.d); out.push(`Sunset is now ${/into/.test(w) ? w : 'at ' + w}, ${rel(where(ns.p.rel))}.`); }
  else if (bs && !ns) out.push('You no longer see the sunset in the air.');
  else if (!bs && ns) out.push(`You now catch a sunset, ${rel(where(ns.p.rel))}.`);
  return `<div class="item"><b>With a ${hm(state.delay)} delay</b><p>${esc(out.join(' '))}</p></div>`;
}
const SHEETS = {
  timeline: { html: () => `<h2 id="sheet-title">Where the sun is</h2><p class="lead">Warm bars: direct sun on that side. Middle strip: the sky outside.</p><div id="tl" class="scroll"></div><h2 style="font-size:20px;margin-top:24px">What if it leaves later?</h2><div class="chips">${[30, 60, 120, 0].map(m => `<button type="button" class="pill" data-d="${m}" aria-pressed="${state.delay === m}">${m ? '+' + hm(m) : 'On time'}</button>`).join('')}</div><div id="dbody">${delayHtml()}</div>`,
    after: () => { const el = $('#tl'); el.innerHTML = timelineSvg(Math.max(320, el.clientWidth)); body.querySelectorAll('[data-d]').forEach(b => b.addEventListener('click', () => { state.delay = +b.dataset.d; run = compute(state.delay); body.querySelectorAll('[data-d]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#dbody').innerHTML = delayHtml(); el.innerHTML = timelineSvg(Math.max(320, el.clientWidth)); renderResult(); })); } },
  moments: { html: () => {
    const { ev, a, o, d } = run, it = [];
    ev.forEach(e => { const w = where(e.p.rel); it.push([e.kind === 'sunset' ? 'Sunset' : 'Sunrise', when(e, run.mins, o, d), w === 'ahead' || w === 'behind' ? `Sun ${rel(w)}, so both sides catch the glow.` : `Best from the ${w} side.`]); });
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

// ---------------- shared handles for studio.js and extras.js ----------------
const JK = window.JK = {
  flightUrl, EMBED,
  get run() { return run; }, state, $, esc, hm, cap, when, zoneFor, sideWord, tzShift, skyMid, pal, ZEN, HOR, rgb, mix,
  SHEETS, openSheet, closeSheet, get body() { return body; }, store, setSky, renderNow, hooks: [],
};
if (window.JK_API_BASE) document.documentElement.classList.add('native');
// Run after every script on the page has loaded (story, studio and extras register hooks)
function whenReady(f) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => f()); else setTimeout(() => f(), 0); }
// Open a flight straight from the link: ?flight=BA286&date=2026-12-03, or ?from=SFO&to=LHR&date=…&time=…&ac=…
{
  const q = new URLSearchParams(location.search), f = (q.get('flight') || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), dt = q.get('date');
  const okDate = /^\d{4}-\d{2}-\d{2}$/.test(dt || '') && !isNaN(Date.parse(dt + 'T12:00:00Z'));
  if (f && okDate) { Object.assign(state, { fnum: f, date: dt, useRoute: false }); fillForm(); whenReady(submit); }
  else if (apOf(q.get('from')) && apOf(q.get('to')) && okDate) { Object.assign(state, { o: q.get('from').toUpperCase(), d: q.get('to').toUpperCase(), date: dt, time: /^\d\d:\d\d$/.test(q.get('time') || '') ? q.get('time') : state.time, ac: AIRCRAFT.some(x => x.id === q.get('ac')) ? q.get('ac') : '', useRoute: true }); fillForm(); whenReady(submit); }
}
if (!window.JK_API_BASE && 'serviceWorker' in navigator && location.protocol === 'https:') window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
