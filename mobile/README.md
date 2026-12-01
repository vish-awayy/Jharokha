# Jharokha phone app (iOS and Android)

This folder wraps the Jharokha website in a native app with [Capacitor](https://capacitorjs.com/). The app ships the same files as the site, so it opens instantly and works offline. Flight lookups go to the live site's API (`https://jharokha-three.vercel.app/api/flight`), which allows requests from the app.

## What you need

- **Node.js** (version 20 or newer) on your computer.
- **For iOS:** a Mac with Xcode, and an Apple Developer Program membership to publish (99 USD a year).
- **For Android:** Android Studio, and a Google Play developer account to publish (25 USD once).
- You can test on your own phone before paying for either store.

## Build it

```bash
cd mobile
npm install
npx cap add ios        # first time only
npx cap add android    # first time only
npm run ios            # copies the site, syncs, opens Xcode
npm run android        # copies the site, syncs, opens Android Studio
```

Then press Run in Xcode or Android Studio with your phone plugged in.

To point the app at a different API (for example a preview deploy), set `JK_API_BASE` before syncing: `JK_API_BASE=https://your-preview.vercel.app npm run sync`.

## Notes

- `www/` is generated from the site by `scripts/copy-web.js`; do not edit it by hand.
- This folder is excluded from the Vercel deploy (see `/.vercelignore`).
- Next steps for a store-ready app: the Capacitor Share plugin for sharing cards and videos from inside the app, splash screen and icon sets per platform, and store screenshots.
