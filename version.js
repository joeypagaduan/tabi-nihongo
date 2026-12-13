// The app version and the in-app changelog, in one place.
// For every release: bump APP_VERSION and add an entry at the TOP of CHANGELOG
// (minor version for new features, patch version for fixes).
// The service worker reads this file too, so a new version also refreshes the offline cache.
self.APP_VERSION = "1.19.0";

self.CHANGELOG = [
  {
    version: "1.19.0", date: "2026-12-13", title: "Conversations, prices by ear & daily warm-up",
    added: [
      "Conversations: role-play 5 trip moments out loud (card trading at MagicCon, konbini checkout, a ramen shop, hotel check-in, the train to MagicCon). They speak, you answer, and any natural answer counts",
      "Prices by ear: hear a price in Japanese and type the number, in Easy, Medium and Hard, with a Slower button",
      "Today's warm-up: about 2 minutes each day with your due reviews plus 3 phrases for today's plans (or the day's theme), using hear-it-then-say-it",
      "Speaking on your progress page: words said right this week, your speaking streak, shadowing tries, and the items you find hardest to say",
      "A “Speak & listen” section in Practice, and Conversations and Prices by ear in Explore",
    ],
    changed: [
      "Your week on Home shows how many things you said right",
      "Speaking stats sync between your devices",
    ],
    removed: [],
  },
  {
    version: "1.18.0", date: "2026-12-13", title: "Shadowing & speaking feedback",
    added: [
      "Shadowing: the repeat button next to the mic says it, then listens right away so you can repeat it (on cards and in Practice)",
      "Speaking feedback: when it's not quite right, the sounds you said differently, missed or added are highlighted",
      "Phrase cards: after the phrase, the key word is said again slowly (e.g. 駅はどこですか？ … えき). Turn it off in Settings → Audio",
      "Settings → Speaking practice: choose how long a pause ends listening (1 to 2.5 seconds)",
    ],
    changed: [
      "Spaced review now counts speaking: a “Say it” question that took more than one try, or that you heard first, comes back sooner",
      "Trying a card's mic counts too: a right answer counts as practice, and a “Close” or miss brings the item back sooner",
    ],
    removed: [],
  },
  {
    version: "1.17.2", date: "2026-12-13", title: "Speaking practice on iPhone",
    added: [],
    changed: [
      "iPhone: saying a word right is now recognized as correct (it used to show what you said but never mark it)",
      "Speaking: a right answer is accepted as soon as it's heard, and listening stops after a short pause",
      "Tapping the mic to stop now checks what was heard instead of saying nothing was heard",
    ],
    removed: [],
  },
  {
    version: "1.17.1", date: "2026-12-13", title: "Sound on iPhone",
    added: [
      "Settings → Audio: tips for iPhone if you hear nothing (Japanese voice, silent switch)",
    ],
    changed: [
      "iPhone and iPad (Safari and Chrome): word readback and celebration sounds now play; audio is unlocked on your first tap",
      "On iOS 17 and newer, sounds play even with the silent switch on",
      "The Japanese voice is found even when the phone loads its voices late",
    ],
    removed: [],
  },
  {
    version: "1.17.0", date: "2026-12-13", title: "Buddy QR codes",
    added: [
      "Show QR code: your buddy code as a big QR to scan",
      "Scan a QR code: join a buddy by pointing your camera at their QR (works on Android and iPhone)",
      "Buddy links: scanning the QR with the phone's own camera, or opening a shared link, opens the app with the code filled in, ready to join",
    ],
    changed: [
      "Practice buddy section: the code box, Join and Scan buttons are now full width and centered",
      "Sharing your buddy code now includes a link that fills in the code",
    ],
    removed: [],
  },
  {
    version: "1.16.2", date: "2026-12-13", title: "Security hardening",
    added: [],
    changed: [
      "A broken or hand-typed link (with a bad %-code) now opens Home instead of leaving a blank page",
      "Practice-buddy numbers from other people are checked and kept in a sensible range before they're shown",
    ],
    removed: [],
  },
  {
    version: "1.16.1", date: "2026-12-13", title: "Clearer buddy-code error",
    added: [],
    changed: ["Joining with a mistyped buddy code now says to check the code, instead of suggesting the team is full"],
    removed: [],
  },
  {
    version: "1.16.0", date: "2026-12-13", title: "Hotel cards, help & practice buddies",
    added: [
      "Hotel cards (Show cards → Hotels): your hotel's name, address and phone in Japanese with check-in and check-out dates. Shows “Please take me to this hotel” for taxi drivers, with a button to call the hotel",
      "Help & emergency page, one tap from the Help button on Home: call 110, 119, the 24-hour English Japan Visitor Hotline or the U.S. Embassy; show tonight's hotel or the embassy address; and big-print phrases for getting help, being lost and feeling sick",
      "Practice buddies (Settings → Profile): link with someone using a 6-character code and see each other's day on Home, with answers vs goal and streaks, plus a celebration when you've all met your goals. Only that summary is shared",
      "Hotel card and Help tiles in Explore",
    ],
    changed: [],
    removed: [],
  },
  {
    version: "1.15.0", date: "2026-12-12", title: "Dino mode 🦖",
    added: [
      "Dino mode (Settings → Display → Dino mode), per person: jungle green colors, a little dino peeking over the logo, and footprint, egg and bone icons on Home",
      "A cartoon T-rex runs across the screen with a がおー！ when you say something right and when you meet your daily goal. Tap answers leave dino footprints",
      "Dino sounds: T-rex roar (the default), raptor chirp and stomps",
      "Dino tab in Learn and a Dinosaurs drill in Practice: 40 dinosaur words and phrases, from 恐竜 and ティラノサウルス to 化石 and “What's your favorite dinosaur?”",
      "Dino greetings and praise (がおー！, Dino-mite!, Roar-some!, Stomped your goal!), and a dinosaur walking past the logo on the title screen",
    ],
    changed: [
      "Turning dino mode off puts your previous colors, sound and celebration back",
    ],
    removed: [],
  },
  {
    version: "1.14.1", date: "2026-12-12", title: "Lesson progress syncs reliably",
    added: [],
    changed: [
      "Fixed: if anything synced from another device while you were in a lesson, the rest of your answers in that lesson weren't saved or synced",
      "A lesson open on two devices now follows along: answer on one, and the other moves to the same question",
      "A sync arriving while the mic is listening no longer drops what you said",
    ],
    removed: [],
  },
  {
    version: "1.14.0", date: "2026-12-12", title: "Tidier display settings",
    added: [
      "Settings → Display is split into five sections you can open and close: Appearance, Learning, Trip countdown, Audio and Speaking practice. Each one shows its current settings, so you can see everything at a glance",
    ],
    changed: [
      "Speaking practice has its own section, and its animation and sound choices only show when it's on",
    ],
    removed: [],
  },
  {
    version: "1.13.0", date: "2026-12-12", title: "Celebrations for speaking",
    added: [
      "When you say a word or phrase right: fireworks, a flame or sparks, plus a sound",
      "Settings → Display → Audio: pick the animation (Fireworks, Flame, Sparks) and the sound (Chime, Temple bell, Fireworks, Coin, Taiko drum, Sparkle, Level up, or Off). Tap one to preview it",
    ],
    changed: [],
    removed: [
      "The Practice tile on Explore (it's in the bottom bar)",
    ],
  },
  {
    version: "1.12.0", date: "2026-12-12", title: "Explore tab",
    added: [
      "Explore tab in the bottom bar, with every section of the app (show cards, money, trip planner, kanji, slang and more)",
    ],
    changed: [
      "Show cards, Money and Trip planner highlight the Explore tab while open",
    ],
    removed: [
      "The Explore tiles on Home (now in the Explore tab), so Home is shorter",
    ],
  },
  {
    version: "1.11.0", date: "2026-12-12", title: "Speaking practice",
    added: [
      "Speaking practice: tap the mic on any phrase, word, sign, slang or MagicCon card, say it in Japanese, and see what was heard with Great / Close / Try again",
      "“Say it” questions in Practice for items you already know, with 3 tries, a “Show the Japanese” hint and a “Can't talk now” button that switches the rest of the session to tap answers",
      "Speaking practice switch in Settings → Display → Audio",
      "Kana readings for every phrase, so the check works whether the recognizer writes kanji or kana",
    ],
    changed: [],
    removed: [],
  },
  {
    version: "1.10.0", date: "2026-12-12", title: "Kanji, trip planner, install & weekly recap",
    added: [
      "Kanji for signs (Learn → Kanji): 40 kanji you'll see at stations, shops and on warnings, each with readings and an example from a real sign, plus a short guide",
      "Four kanji drills in Practice → Drills",
      "Trip planner (Home → Trip planner): a pre-trip checklist (before you go, packing, when you land) you can add your own items to, and a day-by-day itinerary with a one-tap MagicCon schedule. Both sync across devices",
      "Install tip: a card on Home explaining how to add the app to your home screen (with a one-tap Install button where the browser supports it). Also in Settings → Share",
      "Weekly progress (Home → Your week): answers per day with your goal line, last 8 weeks, days goal met, streak and best streak, items known and learned this week, reviews due and levels complete",
      "Kanji for signs and Trip planner tiles on Home",
    ],
    changed: [
      "Search on Home now includes kanji",
    ],
    removed: [],
  },
  {
    version: "1.9.1", date: "2026-12-12", title: "Faster updates & live sync",
    added: [
      "Live sync: while you're signed in, changes from your other devices appear within a second or two, without reopening the app",
      "Sync status in Settings → Profile (synced, saving, offline, or couldn't sync) with a Sync now button",
      "A short “Updated to version …” message after the app updates itself",
    ],
    changed: [
      "Updates arrive reliably: the app always fetches fresh files for a new version, and checks for updates each time you return to it and every 30 minutes",
      "An update waits until you finish the practice question you're on",
      "Failed uploads (like on hotel Wi-Fi) now retry automatically, and anything changed offline uploads as soon as you reconnect",
    ],
    removed: [],
  },
  {
    version: "1.9.0", date: "2026-12-12", title: "Getting to MagicCon, money & numbers",
    added: [
      "Getting there (Learn → MagicCon): step-by-step from Tokyo Station to Makuhari Messe, which trains to take and which to skip, plus 16 words and phrases from the station and train",
      "“Getting to MagicCon” practice deck under Situations",
      "Money page: yen converter for USD, CAD, EUR, GBP and AUD (updates the rate when online, works offline), quick price guide, tax calculator, coins & notes, and money tips",
      "Price tag words (税込, 税抜, 万, 割引, 現金のみ…) in Learn → Signs and on the Money page",
      "Numbers drills: prices in yen, people (〜人), things (〜つ), times (〜時, 〜分), cards & tickets (〜枚) and train platforms (〜番線), plus a Numbers mix",
      "Money and Numbers tiles on Home",
    ],
    changed: [],
    removed: [],
  },
  {
    version: "1.8.0", date: "2026-12-12", title: "Show cards, allergy card & spaced review",
    added: [
      "Show cards: 33 ready-made phrases in big print to hand to staff (help, restaurant, getting around, hotel, shops & MagicCon, emergency)",
      "Reply pad on every full-screen card: staff point to an answer (yes, no, we have it, over there…) and you see it in English. There's also a pad they can write or draw on",
      "Allergy & diet card: pick allergies (shrimp, peanuts, wheat, dairy…) and diets (vegetarian, vegan, no pork, no alcohol…), and get a polite card in Japanese, with a severe-allergy option",
      "My cards: save a taxi address, hotel name or any text to show in large print",
      "Spaced review: items you miss come back after 1 day, then 3, 7, 14, 30 and 60 days as you get them right",
      "“Due today” card on Home and Practice, and a note on when the next review is",
      "Show cards and Allergy & diet tiles on Home",
    ],
    changed: [
      "The expand button on any phrase now opens the full-screen card with the reply pad",
      "The “Review mistakes” drill is now “Due for review” and follows the spaced review schedule",
      "The screen stays on while a card is shown (on supported devices)",
    ],
    removed: [],
  },
  {
    version: "1.7.0", date: "2026-12-12", title: "Colors, gradients & celebrations",
    added: [
      "Pick any accent color with a rainbow color slider and a shade slider",
      "Gradient themes for the Home card, buttons, progress bars and title screen: Sunset, Sakura, Ocean, Matcha, Twilight and Mt. Fuji, or make your own from your accent color into any second color",
      "Celebrations: a burst of sparks on every correct answer, and confetti with a “Daily goal met! 目標達成！” banner when you reach your goal",
    ],
    changed: [
      "New Home stat icons: a flickering red and yellow flame for your streak, a red checkmark for known items, and a bullseye that pulses once your goal is met",
      "The title screen shows every time the app opens and stays up for 1.75 seconds",
    ],
    removed: [
      "The Title screen on/off setting (the title screen is now always shown)",
    ],
  },
  {
    version: "1.6.0", date: "2026-12-12", title: "Flight countdown",
    added: [
      "Set your flight's departure date, time and time zone (tap the trip button on Home, or Settings → Profile)",
      "Live countdown timer on Home that ticks every second",
      "Countdown settings in Settings → Display: turn the timer on or off, and show it as days + hours/minutes/seconds or as total hours/minutes/seconds",
      "Pick from common time zones or any time zone in the world. The editor also shows when the flight leaves in this device's time",
    ],
    changed: [
      "“Trip date” is now “Flight departure”. A trip date you already set is kept",
      "The days-left label now counts calendar days in the departure's time zone",
    ],
    removed: [],
  },
  {
    version: "1.5.0", date: "2026-12-12", title: "Profile photos & slang",
    added: [
      "Profile photos: take or choose a photo in Settings → Profile, then drag and zoom to crop it",
      "Your photo shows in the header, the people menu and Settings, and syncs to your other devices",
      "Slang section in Learn: 42 friendly, casual expressions in four groups (reactions, chatting with friends, feelings, and gamer & con slang)",
      "A short guide on when casual Japanese is OK and when to stay polite",
      "Two new Practice decks under Situations: “Chatting with friends” and “Gamer & con slang”",
      "Slang and Share the app tiles on the Home screen",
    ],
    changed: [
      "Search on Home now includes slang",
      "The Listening drill now includes slang",
    ],
    removed: [],
  },
  {
    version: "1.4.0", date: "2026-12-12", title: "Title screen, settings & sharing",
    added: [
      "Title screen with the app name, its English meaning (“Travel Japanese”), developer credit and version number",
      "Settings page (gear button, top right) with Display, Profile, About and Share tabs",
      "Display options: theme (auto, light, dark), accent color, text size, romaji, kana readings, daily goal, speech speed, auto-play audio, and title screen on/off",
      "About tab with this version history",
      "Share tab: share the app link, copy it, or show a QR code to scan in person",
      "Version number on the title screen and in About",
    ],
    changed: [
      "Profile settings (trip date, rename, sync, reset) moved from the avatar menu to Settings → Profile",
      "The romaji switch now applies across the whole app, not just the kana chart",
      "Display settings sync with your Google account along with your progress",
    ],
    removed: [],
  },
  {
    version: "1.3.0", date: "2026-12-12", title: "Practice mode & redesign",
    added: [
      "Practice: a 20-level path in 4 stages, where passing a level (70%+) unlocks the next",
      "Situation packs: restaurant, trains, shopping, hotel, directions, emergencies, and MagicCon",
      "87 common everyday words, with their own practice decks",
      "Drills: hiragana, katakana, signs, listening, and review of your mistakes",
      "Questions that get harder as you learn each item, up to listening and typing the romaji",
      "Resumable sessions: leave a quiz midway and pick it up later, even on another device, with several open at once",
      "Results screen with stars, level unlocks and the items to review",
      "Home screen with daily goal, streak, Continue, Up next and search across everything",
    ],
    changed: [
      "Complete visual redesign with new icons, dark mode and a full-screen quiz player",
      "Navigation simplified to four tabs: Home, Practice, Learn, Saved",
    ],
    removed: [
      "The old Quiz tab (replaced by Practice)",
      "Separate Kana, Phrases, Signs and MagicCon tabs (now all inside Learn)",
      "Trip countdown in the header (now on Home)",
    ],
  },
  {
    version: "1.2.0", date: "2026-12-12", title: "Profiles & cloud sync",
    added: [
      "Profiles, so several people can share one device and keep separate progress",
      "Optional Google sign-in to sync a profile across devices",
    ],
    changed: ["Existing progress moves into the first profile automatically"],
    removed: [],
  },
  {
    version: "1.1.0", date: "2026-12-12", title: "MagicCon Tokyo",
    added: [
      "MagicCon section: event guide (dates, hours, how to get to Makuhari Messe), table phrases, card terms and trading vocabulary",
      "Trains & subway phrases with a how-the-trains-work guide",
      "More restaurant phrases with an etiquette guide",
      "New station and restaurant signs",
      "Magic terms quiz",
    ],
    changed: ["The app refreshes itself when a new version is installed"],
    removed: [],
  },
  {
    version: "1.0.0", date: "2026-12-12", title: "First release",
    added: [
      "Hiragana and katakana charts with audio",
      "About 80 survival phrases with audio and a full-screen “show to staff” mode",
      "About 70 common signs",
      "Multiple-choice quizzes that repeat what you miss",
      "Works offline and installs to your phone's home screen",
    ],
    changed: [],
    removed: [],
  },
];
