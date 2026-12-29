// GET /api/flight?number=BA286&date=2026-12-12
// Looks up a flight on AeroDataBox (RapidAPI) and returns a small, clean shape.
// The key lives only in the AERODATABOX_KEY environment variable on Vercel.

const HOST = 'aerodatabox.p.rapidapi.com';

const iso = s => (typeof s === 'string' ? s.trim().replace(' ', 'T') : null);
const pickLocal = (side, kind) => {
  if (!side) return null;
  const v = side[kind];
  if (v && typeof v === 'object') return typeof v.local === 'string' ? v.local.trim() : null;
  return typeof side[kind + 'Local'] === 'string' ? side[kind + 'Local'].trim() : null;
};
const pickTime = (side, kind) => {
  if (!side) return null;
  const v = side[kind];
  if (v && typeof v === 'object') return iso(v.utc);
  return iso(side[kind + 'Utc']) || null; // older response shape
};
const airport = side => {
  const a = (side && side.airport) || {};
  const loc = a.location || {};
  return {
    iata: a.iata || null,
    icao: a.icao || null,
    name: a.name || a.shortName || null,
    city: a.municipalityName || a.shortName || a.name || null,
    lat: typeof loc.lat === 'number' ? loc.lat : null,
    lon: typeof loc.lon === 'number' ? loc.lon : null,
    tz: a.timeZone || null,
  };
};

function normalise(data) {
  const list = Array.isArray(data) ? data : [];
  return list.map(f => ({
    number: f.number || null,
    airline: (f.airline && f.airline.name) || null,
    status: f.status || null,
    from: airport(f.departure),
    to: airport(f.arrival),
    depLocal: pickLocal(f.departure, 'scheduledTime'),
    depUtc: pickTime(f.departure, 'scheduledTime'),
    arrUtc: pickTime(f.arrival, 'scheduledTime'),
    depRevisedUtc: pickTime(f.departure, 'revisedTime'),
    arrRevisedUtc: pickTime(f.arrival, 'revisedTime'),
    aircraft: (f.aircraft && f.aircraft.model) || null,
  })).filter(l => l.from.iata || l.from.icao);
}

// The phone app (Capacitor) loads from its own local origin, so allow just those origins
const APP_ORIGINS = ['capacitor://localhost', 'https://localhost', 'http://localhost'];
async function handler(req, res) {
  const origin = req.headers && req.headers.origin;
  if (origin && APP_ORIGINS.includes(origin)) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin'); res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS'); }
  if (req.method === 'OPTIONS') return res.status(204).end();
  const q = req.query || {};
  // Tickets often print BA0286; the service wants BA286
  const number = String(q.number || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^([A-Z]\d|\d[A-Z]|[A-Z]{2,3})0+(?=\d)/, '$1');
  const date = String(q.date || '');
  if (!/^[A-Z0-9]{2,3}\d{1,4}[A-Z]?$/.test(number)) return res.status(400).json({ error: 'That does not look like a flight number. Try something like BA 286 or AI 101.' });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(Date.parse(date + 'T12:00:00Z'))) return res.status(400).json({ error: 'Pick a valid date.' });
  const key = process.env.AERODATABOX_KEY;
  if (!key) return res.status(500).json({ error: 'Flight lookup is not set up yet (missing AERODATABOX_KEY on the server).' });

  const url = `https://${HOST}/flights/number/${encodeURIComponent(number)}/${date}?withAircraftImage=false&withLocation=false`;
  try {
    const r = await fetch(url, { headers: { 'X-RapidAPI-Key': key, 'X-RapidAPI-Host': HOST } });
    if (r.status === 204 || r.status === 404) return res.status(404).json({ error: `We could not find ${number} on ${date}. It may not fly that day, or it may be missing from our flight data. Check the number and the departure date.` });
    if (r.status === 429) return res.status(429).json({ error: 'Too many lookups right now. Try again in a minute.' });
    if (!r.ok) return res.status(502).json({ error: 'The flight data service did not answer. Try again shortly.' });
    const all = normalise(await r.json());
    // The service matches the date at either end of the trip. Keep the flights that depart on the chosen local date.
    const sameDay = all.filter(l => l.depLocal && l.depLocal.slice(0, 10) === date);
    const legs = sameDay.length ? sameDay : all;
    if (!legs.length) return res.status(404).json({ error: `No schedule found for ${number} on ${date}.` });
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
    return res.status(200).json({ number, date, legs });
  } catch (e) {
    return res.status(502).json({ error: 'Could not reach the flight data service.' });
  }
}

module.exports = handler;
module.exports.normalise = normalise;
