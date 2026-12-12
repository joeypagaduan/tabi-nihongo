# Tabi Nihongo 旅日本語

A small, offline-friendly web app for learning enough Japanese for a trip: reading kana, getting by with survival phrases, and understanding common signs and menus.

## Features
- **Kana:** hiragana and katakana charts (including dakuten and combinations). Tap a character to hear it. Colored dots show what you've mastered.
- **Phrases:** around 80 survival phrases (basics, restaurant, getting around, shopping, hotel, emergency, numbers). Each has audio, ★ to save it, and ⤢ to show it full screen to staff.
- **Signs:** around 70 kanji and words you'll see at stations, in shops, on warnings and on menus. You can hide the meanings to test yourself.
- **Quiz:** adaptive multiple choice (hiragana, katakana, signs, phrases, listening). Things you miss come back more often.
- **Works offline:** a service worker caches everything. Use "Add to Home Screen" on your phone.

Audio uses the browser's built-in Japanese text-to-speech. Progress is stored in `localStorage` on your device.

## Run locally
No build step. Serve the folder:
```
python3 -m http.server 8000
```
Then open http://localhost:8000.

## Deploying changes
Push to `main`; GitHub Pages redeploys automatically. Bump `VERSION` in `sw.js` so installed copies pick up the update.
