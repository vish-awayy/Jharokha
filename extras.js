// Flight badges, window mode (live sky for the plane) and calendar reminders.
{
const { $, esc, hm, cap, sideWord } = JK;
const R = () => JK.run;
const RAD = Math.PI / 180;

// ---------------- badges ----------------
function localNaive(t, tz) { return t + tzOffset(t, tz); }
function badges() {
  const r = R(); if (!r) return [];
  const { pts, a, ev, mins, o, d, dep } = r, out = [];
  const add = (t, why) => out.push({ t, why });
  if (pts.some((p, k) => k && Math.sign(p.lat) !== Math.sign(pts[k - 1].lat))) add('Crossed the equator', 'From one half of the world to the other.');
  if (pts.some((p, k) => k && Math.abs(p.lon - pts[k - 1].lon) > 180)) add('Crossed the date line', 'Where the calendar flips a whole day.');
  const maxLat = Math.max(...pts.map(p => p.lat)), minLat = Math.min(...pts.map(p => p.lat));
  if (maxLat >= 66.56) add('Over the Arctic Circle', `Up to ${Math.round(maxLat)}° north.`);
  else if (maxLat >= 60) add('Polar route', `Up to ${Math.round(maxLat)}° north.`);
  if (minLat <= -66.56) add('Over the Antarctic Circle', `Down to ${Math.round(-minLat)}° south.`);
  const arr = dep + mins * 6e4;
  if (localNaive(arr, d.tz) < localNaive(dep, o.tz)) add('Time traveller', 'You land before you took off, by the local clocks.');
  if (a.day >= mins && mins > 300) add('Chasing the sun', 'The sun never sets on this flight.');
  const ss = ev.filter(e => e.kind === 'sunset').length, sr = ev.length - ss;
  if (ss >= 2) add('Two sunsets', 'You see the sun go down twice.');
  else if (sr >= 2) add('Two sunrises', 'You see the sun come up twice.');
  else if (ss && sr) add('Sunset and sunrise', 'The full show in one flight.');
  if (a.day === 0 && mins >= 120) add('Night flight', 'Dark all the way. Look for stars.');
  if (a.auroraMins >= 40) add('Aurora window', `${hm(a.auroraMins)} of dark northern sky.`);
  const h = Math.abs(JK.tzShift()); if (h >= 5) add(`${h} time zones`, 'Your body clock will notice.');
  if (mins >= 720) add('Ultra long haul', `${hm(mins)} in the air.`);
  const regs = JK.regions && JK.regions(); if (regs) { const n = new Set(regs.filter(s => !s.water).map(s => s.name)).size; if (n >= 4) add(`Over ${n} countries`, 'Along the shortest route.'); }
  // Cities the route passes near (from our airport list), in route order
  const near = [];
  for (const ap of AIRPORTS) {
    if (ap.extra) continue; // only well-known cities, not every small airfield
    if (ap.code === o.code || ap.code === d.code || near.some(n => n.city === ap.city)) continue;
    if (kmOf(gcDist(ap, o)) < 400 || kmOf(gcDist(ap, d)) < 400) continue;
    let best = 1e9, at = 0; for (let k = 0; k < pts.length; k += 6) { const km = kmOf(gcDist(ap, pts[k])); if (km < best) { best = km; at = k; } }
    if (best < 140) near.push({ city: ap.city, at });
  }
  near.sort((x, y) => x.at - y.at).slice(0, 2).forEach(n => add(`Passes near ${n.city}`, 'Look down if the sky is clear.'));
  return out;
}
function renderBadges() {
  const el = $('#badges'), list = badges();
  el.innerHTML = list.length ? list.map(b => `<span class="badge" title="${esc(b.why)}">${esc(b.t)}</span>`).join('') : '';
  el.classList.toggle('hidden', !list.length);
}
JK.hooks.push(renderBadges);
window.JKX = { badges, renderBadges };

// ---------------- calendar reminders (.ics) ----------------
const stamp = t => new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const icsEsc = s => String(s).replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
function moments() {
  const r = R(), out = [];
  r.ev.forEach(e => { const w = where(e.p.rel); out.push({ i: e.p.i, t: e.p.t, short: cap(e.kind), sub: w === 'left' || w === 'right' ? `On your ${w}` : `${w === 'ahead' ? 'Ahead of' : 'Behind'} the plane, both sides see it`, title: `${cap(e.kind)} ${w === 'left' || w === 'right' ? 'on your ' + w : (w === 'ahead' ? 'ahead of' : 'behind') + ' the plane'}`, dur: 20 }); });
  const dark = r.pts.find(p => p.el < -12 && Math.abs(p.lat) > 55);
  if (r.a.auroraMins >= 40 && dark) { const as = sideWord(r.a.auroraL >= r.a.auroraR ? 'L' : 'R'); out.push({ i: dark.i, t: dark.t, short: 'Aurora window', sub: `Look ${as}. Needs a strong aurora night`, title: `Aurora window opens (${as} side)`, dur: Math.min(240, r.a.auroraMins) }); }
  out.push({ i: r.mins, t: r.dep + r.mins * 6e4, title: `Landing in ${r.d.city}`, dur: 10, landing: true });
  return out.sort((x, y) => x.i - y.i);
}
function buildIcs() {
  const r = R(), now = stamp(Date.now()), lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Jharokha//Window seat//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  moments().forEach((m, k) => {
    const start = m.landing ? m.t - 25 * 6e4 : m.t - 2 * 6e4;
    lines.push('BEGIN:VEVENT', `UID:${stamp(r.dep)}-${k}-${r.o.code}${r.d.code}@jharokha`, `DTSTAMP:${now}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(start + m.dur * 6e4)}`,
      `SUMMARY:${icsEsc((m.landing ? 'Window: ' : 'Look out: ') + m.title)}`, `DESCRIPTION:${icsEsc(`${r.o.code} to ${r.d.code}. Times assume the flight leaves on schedule. Made with Jharokha.`)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(m.title)}`, 'TRIGGER:-PT10M', 'END:VALARM', 'END:VEVENT');
  });
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
function downloadIcs() {
  const r = R(), blob = new Blob([buildIcs()], { type: 'text/calendar' }), url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = `jharokha-${r.o.code}-${r.d.code}.ics`.toLowerCase(); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 8000);
}
const baseMoments = JK.SHEETS.moments;
JK.SHEETS.moments = {
  html: () => baseMoments.html() + `<div class="btnrow" style="margin-top:18px"><button type="button" class="go" id="ics">Add reminders to my calendar</button></div><p class="src" style="margin-top:8px">Alerts 10 minutes before each moment. They work in airplane mode.</p>`,
  after: () => { if (baseMoments.after) baseMoments.after(); $('#ics').addEventListener('click', () => { downloadIcs(); $('#ics').textContent = 'Downloaded. Open it to add.'; }); },
};

// ---------------- window mode ----------------
const WM = { open: false, minute: 0, timer: null, gps: null, gpsMinute: null, playing: false, lock: null, lastNext: null };
function liveMinute() { const r = R(); return (Date.now() - r.dep) / 6e4; }
function isLive() { const m = liveMinute(); return m >= -20 && m <= R().mins + 20; }
function nearestMinute(lat, lon) { const r = R(); let best = 1e9, at = 0; for (const p of r.pts) { const d = gcDist({ lat, lon }, p); if (d < best) { best = d; at = p.i; } } return { at, km: kmOf(best) }; }
function drawWM() {
  const r = R(); if (!r) return;
  const m = Math.max(0, Math.min(r.mins, Math.round(WM.minute))), p = r.pts[m];
  JK.state.minute = m; JK.setSky(p.el, p.up ? p.side : 0); JK.renderNow();
  const w = where(p.rel), status = !p.up ? 'Night outside' : (w === 'ahead' || w === 'behind') ? `Sun ${w}, ${Math.max(0, Math.round(p.el))}° up` : `Sun on your ${w}, ${Math.max(0, Math.round(p.el))}° up`;
  const here = JK.regionAt ? JK.regionAt(m) : null;
  $('#wm-status').textContent = here ? `Over ${here} · ${status}` : status;
  const next = moments().find(x => x.i > m);
  if (next) {
    const left = next.i - m;
    $('#wm-k').textContent = next.landing ? 'Next' : 'Coming up';
    $('#wm-big').textContent = next.landing ? `Landing in ${hm(left)}` : `${next.short} in ${hm(left)}`;
    $('#wm-sub').textContent = next.landing ? `${r.d.city} · ${fmtTime(next.t, r.d.tz)} local` : next.sub;
    if (WM.lastNext && WM.lastNext !== next.title && WM.mode === 'live' && navigator.vibrate) navigator.vibrate([200, 100, 200]);
    WM.lastNext = next.title;
  } else { $('#wm-k').textContent = 'Welcome to'; $('#wm-big').textContent = r.d.city; $('#wm-sub').textContent = 'Make your landed card from Share.'; }
  $('#wm-fill').style.width = (m / r.mins * 100) + '%';
  $('#wm-left').textContent = `${hm(m)} flown`;
  $('#wm-right').textContent = `${hm(r.mins - m)} to go`;
  $('#wm-mode').textContent = WM.mode === 'live' ? (WM.gpsMinute != null ? 'Live · GPS' : 'Live · by the clock') : 'Preview';
}
function tick() {
  if (WM.mode === 'live') WM.minute = WM.gpsMinute != null ? WM.gpsMinute : liveMinute();
  else if (WM.playing) { WM.minute += Math.max(1, R().mins / 600); if (WM.minute >= R().mins) { WM.minute = R().mins; WM.playing = false; $('#wm-play').textContent = 'Play again'; } }
  drawWM();
}
async function openWM() {
  const r = R(); if (!r) return;
  WM.open = true; WM.mode = isLive() ? 'live' : 'preview'; WM.gpsMinute = null; WM.lastNext = null;
  WM.minute = WM.mode === 'live' ? liveMinute() : 0; WM.playing = WM.mode === 'preview';
  $('#wm').classList.remove('hidden'); document.body.classList.add('wm-on');
  $('#wm-ctl').innerHTML = WM.mode === 'live'
    ? `<button type="button" class="ghostbtn" id="wm-gps">Use my location</button>`
    : `<button type="button" class="ghostbtn" id="wm-play">Pause</button><span class="src">Not in the air yet, so this is a preview of your flight.</span>`;
  const play = $('#wm-play'); if (play) play.addEventListener('click', () => { if (WM.minute >= r.mins) WM.minute = 0; WM.playing = !WM.playing; play.textContent = WM.playing ? 'Pause' : 'Play'; });
  const gps = $('#wm-gps'); if (gps) gps.addEventListener('click', () => {
    if (!navigator.geolocation) { gps.textContent = 'No GPS on this device'; return; }
    gps.textContent = 'Finding you…';
    WM.gps = navigator.geolocation.watchPosition(pos => { const n = nearestMinute(pos.coords.latitude, pos.coords.longitude); if (n.km < 600) { WM.gpsMinute = n.at; gps.textContent = 'Following your position'; } else gps.textContent = 'You seem far from this route'; drawWM(); },
      () => { gps.textContent = 'Location not available'; }, { enableHighAccuracy: true, maximumAge: 30000, timeout: 60000 });
  });
  try { if (navigator.wakeLock) WM.lock = await navigator.wakeLock.request('screen'); } catch (e) { WM.lock = null; }
  drawWM(); clearInterval(WM.timer); WM.timer = setInterval(tick, WM.mode === 'live' ? 15000 : 60);
  $('#wm-close').focus();
}
function closeWM() {
  WM.open = false; clearInterval(WM.timer); if (WM.gps != null && navigator.geolocation) navigator.geolocation.clearWatch(WM.gps); WM.gps = null;
  if (WM.lock) { WM.lock.release().catch(() => {}); WM.lock = null; }
  $('#wm').classList.add('hidden'); document.body.classList.remove('wm-on');
}
$('#wm-close').addEventListener('click', closeWM);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && WM.open) closeWM(); });
document.addEventListener('visibilitychange', async () => { if (WM.open && document.visibilityState === 'visible' && navigator.wakeLock && !WM.lock) { try { WM.lock = await navigator.wakeLock.request('screen'); } catch (e) {} } });
JK.openWM = openWM;
JK.extraTiles = () => { const live = R() && isLive(); return `<button type="button" class="glass tile full wmtile" data-sheet="window"><span class="k">Window mode</span><span class="v">${live ? 'You are flying. Open it' : 'Live sky for the plane'}</span><span class="s">Countdowns to every moment. Works offline once opened.</span></button>`; };
JK.ics = buildIcs; JK.downloadIcs = downloadIcs;
}
