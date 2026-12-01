# Jharokha

Jharokha turns your flight into a story. Type a flight number and it tells you which window seat has the best view, when to look out, and gives you a story card to share.

A *jharokha* is the carved window of Rajasthani and Mughal buildings, made to watch the world outside while staying in the shade.

## What it does

- **Flight-number lookup**: route, times, delays and aircraft from AeroDataBox.
- **Best view**: picks the most special moment on your flight (a sunset on your side, an aurora window, the landing view) and the seat to see it from.
- **Sun engine**: minute-by-minute sun position against the plane's heading, in the browser.
- **Living sky**: the whole screen is the sky outside your window, and it changes as you scrub through the flight.
- **Story cards**: three 1080×1920 cards (before you fly, window photo, after landing), painted in your flight's own sky. Share straight to Instagram on phones.
- **Landing forecast**: the wind forecast for your arrival hour (Open-Meteo) predicts the runway and which side sees the city.
- Cabin heatmap, body-clock light plan, delay check, recent searches.

## How it is built

No framework and no build step.

| File | What it is |
| --- | --- |
| `index.html`, `styles.css` | The page and its styles |
| `app.js` | Interface, sheets and story cards |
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
