# Jharokha

Jharokha turns your flight into a story. Type a flight number and it tells you which window seat has the best view, when to look out, and gives you a story card to share.

A *jharokha* is the carved window of Rajasthani and Mughal buildings, made to watch the world outside while staying in the shade.

## What it does

- **Flight-number lookup**: route, times, delays and aircraft from AeroDataBox.
- **Your flight story**: the flight told in order (take-off, countries and seas below, sunset or sunrise, aurora window, landing). Tap a moment and the sky jumps to it.
- **Flight links**: `/?flight=BA286&date=2026-12-03` opens a flight directly; cards and WhatsApp messages carry the link.
- **Before and after cards**: "Before the flight" previews what your window will show (sunset, aurora, the countries below) on a dotted route globe; "After the flight" recaps what you saw, with your window photo or the flown route, the countries and seas crossed and the time in the air. The card maker opens on the right one for the date.
- **Flight Story (standalone concept for airlines)**: `/flight-story.html`. The landing notification, the airline's in-app screen and four card looks: Photo (your photo with the route and stats, Strava-style), Globe, Postcard and a transparent Sticker. One-tap share to WhatsApp Status or Instagram on phones, plus a pretend "posted" screen for pitches. `?airline=swiss&look=globe&lock=0` sets the start.
- **Airline card styles (partner concept)**: story cards in Qatar Airways, Swiss, Delta, IndiGo, Emirates, Air France or Lufthansa colours, with a logo slot (official file added by the presenter, kept on the device) and a fixed "Concept by Jharokha · not affiliated with …" line. `/airlines.html` is the pitch page: the airline's app screen with Jharokha inside, plus live cards. `&airline=qatar` themes any link.
- **Widget**: add `&embed=1` for a compact card an airline or travel app can show in an iframe. See `/embed.html` for a demo booking page.
- **Best view**: picks the most special moment on your flight (a sunset on your side, an aurora window, the landing view) and the seat to see it from.
- **Sun engine**: minute-by-minute sun position against the plane's heading, in the browser.
- **Living sky**: the whole screen is the sky outside your window, and it changes as you scrub through the flight.
- **Story studio**: five 1080×1920 cards (Taking off, Sky pass, Route, Window photo, Landed) for Instagram stories and WhatsApp status, with your own caption or quick English/Hinglish ones. Seat hidden by default.
- **Moving story**: a 7-second video of your flight's sky changing as the plane crosses the globe (MP4 where the browser supports it).
- **Flight badges**: equator, date line, Arctic Circle, time traveller, chasing the sun, two sunsets, cities you pass near, and more.
- **Window mode**: full-screen live sky with countdowns to each moment, by the clock or your phone's GPS. Keeps the screen awake.
- **Calendar reminders**: an .ics file with alerts 10 minutes before each moment, which work in airplane mode.
- **Installable and offline**: add to your home screen; the app shell and map are cached so it opens on the plane.
- **Landing forecast**: the wind forecast for your arrival hour (Open-Meteo) predicts the runway and which side sees the city.
- Cabin heatmap, body-clock light plan, delay check, recent searches.

## How it is built

No framework and no build step.

| File | What it is |
| --- | --- |
| `index.html`, `styles.css` | The page and its styles |
| `app.js` | Search, result screen and detail sheets |
| `studio.js` | Story cards and the moving story |
| `extras.js` | Badges, window mode, calendar reminders |
| `sw.js`, `manifest.webmanifest`, `icons/` | Offline support and home-screen install |
| `mobile/` | iOS and Android app wrapper (Capacitor); see `mobile/README.md` |
| `engine.js` | Sun position, great-circle route, seat scoring |
| `data.js` | Airports, aircraft cabin templates, sourced view notes |
| `api/flight.js` | Vercel serverless function that calls AeroDataBox |

## Deploy on Vercel

1. Import this repo in Vercel. No build settings are needed.
2. Add the environment variable `AERODATABOX_KEY` with your RapidAPI key.
3. Deploy.

Without the key, the site still works with "Enter the route instead".

## Limits

Routes are great-circle estimates. Runway headings and cabin layouts are approximate. Views depend on weather and air traffic control, so every pick is good odds, not a promise.
