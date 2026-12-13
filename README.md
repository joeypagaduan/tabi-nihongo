# Tabi Nihongo 旅日本語

A small, offline-friendly web app for learning enough Japanese for a trip: reading kana, getting by with survival phrases, and understanding common signs and menus.

## Features
- **Home:** greeting, trip countdown, daily goal ring, streak, "Continue" cards for unfinished practice, the next level to do, search across everything, and quick links.
- **Practice:**
  - **Path:** 20 levels in 4 stages (Survival basics → Reading kana → Getting by → Confident traveler). Pass a level (70%+) to unlock the next.
  - **Situations:** restaurant, trains, shopping, hotel, directions, emergencies, and MagicCon packs.
  - **Words:** about 90 common everyday words in 5 groups.
  - **Drills:** hiragana, katakana, signs, listening, and review of your mistakes.
  - **Difficulty grows per item:** multiple choice with reading hints → without hints → English to Japanese → listening → typing the romaji. Later stages start harder, and missed items come back at the end of a session as easier questions.
  - **Resumable sessions:** every deck keeps its own session, saved after each answer, so several can be in progress at once and you can leave and come back.
- **Learn:** reference for Kana, Phrases (with how-it-works guides for trains and restaurants), Words, Signs, and MagicCon.
- **Saved:** starred items, with a full-screen "show to staff" mode.
- **Title screen** with the app name, “Travel Japanese”, developer credit and version.
- **Settings** (gear, top right): Display (theme, accent color incl. custom picker, gradient themes, text size, romaji, kana readings, daily goal, trip countdown, speech speed, auto-play), Profile, About (version history) and Share (share link, copy link, QR code).
- **Slang:** 42 friendly, casual expressions (reactions, chatting, feelings, gamer & con slang) with Practice decks.
- **Show cards:** big-print phrases for staff with a reply pad and writing pad; allergy & diet card builder; your own cards (taxi address, hotel).
- **Getting to MagicCon:** step-by-step Tokyo Station → Kaihin-Makuhari → Makuhari Messe, with station words and a practice deck.
- **Money:** yen converter (live rate when online, offline fallback), tax calculator, price-tag words, coins & notes.
- **Numbers drills:** prices, 〜人, 〜つ, 〜時/分, 〜枚, 〜番線.
- **Hotel cards:** hotel name, address and phone in Japanese with stay dates; shows “Please take me to this hotel” with a call button.
- **Help & emergency:** 110, 119, the Japan Visitor Hotline and the U.S. Embassy one tap from Home, plus big-print help phrases and tonight's hotel.
- **Practice buddies:** link accounts with a 6-character code, a QR code (`qr.js`, built in) or a `#join/CODE` link (scanning uses the browser's QR reader or the bundled jsQR in `lib/`, Apache-2.0) to see each other's day on Home (`teams/{code}` in Firestore; only a small summary is shared).
- **Dino mode:** a per-person setting with jungle colors, dino icons, a roar and a running cartoon T-rex for celebrations, dino greetings and praise, and a Dino tab and drill with 40 dinosaur words and phrases.
- **Speaking practice:** mic button on cards and “Say it” questions in Practice, checked with the browser's speech recognition (Chrome, Edge, Safari; needs internet).
- **Kanji for signs:** 40 sign kanji with readings and real-sign examples, plus drills.
- **Trip planner:** pre-trip checklist (with your own items) and a day-by-day itinerary with the MagicCon schedule; synced.
- **Weekly progress:** answers per day vs goal, 8-week totals, streaks, items known, reviews due.
- **Install tip:** Add-to-Home-Screen instructions (or one-tap install) on Home and in Settings → Share.
- **Spaced review:** missed items return after 1, 3, 7, 14, 30, 60 days; "Due today" on Home.
- **Flight countdown:** set departure date, time and time zone; Home shows days left or a live timer (days + h:m:s, or total h:m:s).
- **Profile photos:** add, crop and sync a photo per person (Settings → Profile).
- **Profiles:** tap the avatar (top right) to switch people or change settings. Each person has their own progress, sessions, saved items and trip date.
- **Optional sync:** a profile can sign in with Google to keep everything, including open sessions, in sync across devices (Firebase Auth and Firestore).
- **Works offline:** a service worker caches everything. Use "Add to Home Screen" on your phone.

Audio uses the browser's built-in Japanese text-to-speech. Progress is stored in `localStorage` on your device, per profile.

## Run locally
No build step. Plain HTML, CSS and JS (`app.js` core and views, `practice.js` practice engine, `sync.js` cloud sync, `data.js` content). Serve the folder:
```
python3 -m http.server 8000
```
Then open http://localhost:8000.

## Deploying changes
Push to `main`; GitHub Pages redeploys automatically. See *Versioning & releases* below.

## Sync timing
When signed in: local changes upload 1.5 s after they happen (and immediately when the app is backgrounded); failed uploads retry with backoff (5 s → 2 min); changes from other devices arrive live via a Firestore listener while the app is open, plus on reopen and reconnect. Status and a Sync now button are in Settings → Profile.

## Versioning & releases
The version number and the in-app changelog (Settings → About) live in `version.js`. For every release:
1. Bump `APP_VERSION`: minor version (1.5.0) for new features, patch version (1.4.1) for fixes.
2. Add an entry at the top of `CHANGELOG` listing what was added, changed and removed.

The service worker names its cache after `APP_VERSION`, so installed copies update automatically. New versions are fetched with the HTTP cache bypassed, the app checks for updates whenever it's reopened (and every 30 minutes), and it reloads itself (after any practice question in progress) with an "Updated to version …" message.

## Cloud sync (Firebase)
- `firebase-config.js` holds the public web config. Set it to `null` to turn sync off.
- `sync.js` loads the Firebase SDK only when a config is present. Each profile uses its own Firebase app instance, so different people can be signed in on one device. Data goes to `users/{uid}` in Firestore.
- `firestore.rules` limits each user to their own document, and lets buddy-team members share only their own summary. Deploy with `firebase deploy --only firestore:rules`.
- In the Firebase console (Authentication), the **Google** sign-in provider must be enabled, and the site's domain must be in **Authorized domains**.

## Regenerating kana readings

`readings.js` holds kana readings for phrases, signs, slang and MagicCon items, used to check speaking practice. After changing that content:

```sh
npm i kuromoji@0.1.2   # in any scratch folder, once
NODE_PATH=<that folder>/node_modules node tools/gen-readings.js data.js /tmp/readings.json
node tools/check-readings.js data.js /tmp/readings.json   # lists readings that disagree with the romaji
```

Fix the mismatches by hand when merging into `readings.js` (the dictionary sometimes picks the wrong reading, e.g. 二人 as ににん).
