"use strict";
// Tabi Nihongo core: storage & profiles, content index, speech, shared UI,
// router, and the Home / Learn / Saved views. Practice lives in practice.js.

// ---------- Storage ----------
const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem("tn:" + key); return v == null ? fallback : JSON.parse(v); }
    catch { return fallback; }
  },
  set(key, val) { try { localStorage.setItem("tn:" + key, JSON.stringify(val)); } catch {} },
};

// ---------- Profiles ----------
// Global keys: tn:profiles, tn:active. Each profile's data lives under tn:p:<id>:<key>.
const newId = () => Math.random().toString(36).slice(2, 10);

function loadProfiles() {
  const list = store.get("profiles", null);
  if (list && list.length) return list;
  const id = newId();
  // Move data saved by the single-user version into the first profile.
  for (const k of ["ui", "favs", "stats", "tripDate"]) {
    const v = localStorage.getItem("tn:" + k);
    if (v != null) { localStorage.setItem(`tn:p:${id}:${k}`, v); localStorage.removeItem("tn:" + k); }
  }
  store.set("profiles", [{ id, name: "Me" }]);
  store.set("active", id);
  return store.get("profiles", []);
}
const profiles = loadProfiles();
let activeId = store.get("active", profiles[0].id);
if (!profiles.some((p) => p.id === activeId)) activeId = profiles[0].id;
const profile = () => profiles.find((p) => p.id === activeId);
const saveProfiles = () => store.set("profiles", profiles);

// Keys that sync to the cloud when a profile is signed in.
const SYNCED = ["favs", "stats", "tripDate", "sessions", "progress", "activity", "settings", "photo", "flight", "diet", "cards", "checklist", "plan", "knownLog", "hotels", "team", "sayLog", "sayStats", "talk", "warmup"];
const pstore = {
  get: (key, fallback, pid = activeId) => store.get(`p:${pid}:${key}`, fallback),
  set(key, val, pid = activeId) {
    store.set(`p:${pid}:${key}`, val);
    if (SYNCED.includes(key)) {
      const now = Date.now();
      store.set(`p:${pid}:updatedAt`, now);
      store.set(`p:${pid}:at:${key}`, now); // per-field time, so sync can pick the newest of each
      window.dispatchEvent(new CustomEvent("tn:changed", { detail: { pid } }));
    }
  },
};

function switchProfile(id) {
  store.set("active", id);
  location.hash = "#home";
  location.reload();
}

const ui = Object.assign({
  script: "hira", romaji: true, learn: "phrases", practiceTab: "path",
  phraseCat: "Basics", wordCat: "Essentials", slangCat: "Reactions", kanjiCat: "Entrances & directions", signCat: "Doors & facilities", mtgCat: "MagicCon Tokyo", dinoCat: "Dinosaurs", maskSigns: false,
}, pstore.get("ui", {}));
const saveUi = () => pstore.set("ui", ui);
const favs = new Set(pstore.get("favs", []));
const stats = pstore.get("stats", {});       // itemId -> {c: correct, w: wrong}
const activity = pstore.get("activity", {}); // "YYYY-MM-DD" -> answers that day
const guideOpen = {};

// ---------- Settings (per profile, synced) ----------
const APP_URL = "https://joeypagaduan.github.io/tabi-nihongo/";
const DEFAULT_SETTINGS = {
  countdownLive: true, countdownStyle: "dhms",
  theme: "system", accent: "red", textSize: "md", romaji: true, kanaHints: true,
  dailyGoal: 20, speechRate: "normal", autoplay: true, speaking: true, listenPause: "1.5", keyWord: true, cheerAnim: "fireworks", cheerSound: "chime", dino: false,
  customAccent: { h: 200, l: 42 }, gradient: "off", gradTo: { h: 35, l: 48 },
};
const ACCENTS = { red: ["Hinomaru red", "#c8102e"], indigo: ["Indigo", "#4f46e5"], teal: ["Teal", "#0f8b8d"], purple: ["Wisteria", "#7c3aed"], sumi: ["Sumi ink", "#3f3f46"] };
const TEXT_SIZES = { sm: "15px", md: "16px", lg: "18px", xl: "20px" };
const SPEECH_RATES = { slow: 0.65, normal: 0.85, fast: 1 };
const settings = Object.assign({}, DEFAULT_SETTINGS, ui.romaji === false ? { romaji: false } : {}, pstore.get("settings", {}));

// Gradient themes: [name, start, end]. "custom" runs from the accent color to a color of your choosing.
const GRADIENTS = {
  sunset: ["Sunset", "#e11d48", "#f59e0b"],
  sakura: ["Sakura", "#be185d", "#f472b6"],
  ocean: ["Ocean", "#0369a1", "#6366f1"],
  matcha: ["Matcha", "#166534", "#65a30d"],
  jungle: ["Jungle", "#2e7d32", "#b45309", "#558b2f 45%"], // dino mode only; mostly green with an amber corner
  twilight: ["Twilight", "#6d28d9", "#db2777"],
  fuji: ["Mt. Fuji", "#1e3a8a", "#0891b2"],
};
// Custom colors are hue + shade, kept dark enough for white text to stay readable.
const hsl = (c) => `hsl(${Math.round(c?.h ?? 200)} 80% ${Math.min(56, Math.max(22, c?.l ?? 42))}%)`;
function themeVars() {
  const v = {};
  const custom = settings.accent === "custom";
  if (custom) {
    const c = hsl(settings.customAccent);
    Object.assign(v, { "--accent": c, "--accent-hi": `color-mix(in srgb, ${c} 82%, white)`,
      "--accent-dark": `color-mix(in srgb, ${c} 62%, black)`, "--accent-light": `color-mix(in srgb, ${c} 62%, white)` });
  }
  const g = settings.gradient;
  if (g === "custom" || GRADIENTS[g]) {
    const [a, b, mid] = g === "custom" ? ["var(--accent)", hsl(settings.gradTo)] : GRADIENTS[g].slice(1);
    const stops = `${a}, ${mid ? mid + ", " : ""}${b}`;
    Object.assign(v, { "--grad": `linear-gradient(135deg, ${stops})`, "--grad-bar": `linear-gradient(90deg, ${stops})`,
      "--btn-bg": `linear-gradient(135deg, ${stops})` });
  }
  return v;
}
const THEME_VARS = ["--accent", "--accent-hi", "--accent-dark", "--accent-light", "--grad", "--grad-bar", "--btn-bg"];

function applySettings() {
  const root = document.documentElement;
  if (settings.theme === "light" || settings.theme === "dark") root.dataset.theme = settings.theme;
  else delete root.dataset.theme;
  root.dataset.accent = ACCENTS[settings.accent] || settings.accent === "custom" || settings.accent === "dino" ? settings.accent : "red";
  root.classList.toggle("dino", !!settings.dino);
  const vars = themeVars();
  for (const k of THEME_VARS) vars[k] ? root.style.setProperty(k, vars[k]) : root.style.removeProperty(k);
  root.style.fontSize = TEXT_SIZES[settings.textSize] || "16px";
  document.body.classList.toggle("no-romaji", !settings.romaji);
  document.body.classList.toggle("no-kana", !settings.kanaHints);
  const dark = settings.theme === "dark" || (settings.theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  $("#themeColor")?.setAttribute("content", dark ? "#121214" : "#f6f4f1");
  // Read by the inline script in index.html before first paint.
  store.set("boot", { theme: settings.theme, accent: settings.accent, fontSize: TEXT_SIZES[settings.textSize], vars, dino: !!settings.dino });
}
function saveSettings() { pstore.set("settings", { ...settings }); applySettings(); }

// ---------- Helpers ----------
const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const toKata = (s) => s.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
// Links can carry a broken %-escape (typed by hand or truncated); keep the raw text instead of crashing.
const safeDecode = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

const ICON_PATHS = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/>',
  practice: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  bookmark: '<path d="M6 3h12v18l-6-4.5L6 21z"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.8-1.7H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z"/><circle cx="7.5" cy="11" r="1.2" fill="currentColor"/><circle cx="10" cy="7" r="1.2" fill="currentColor"/><circle cx="14.5" cy="7" r="1.2" fill="currentColor"/>',
  dino: '<path d="M4 20v-3.5c0-2.5 1.6-4.4 4-5.2V8.5C8 5.5 10.2 3 13.5 3h2.8C18.9 3 21 5 21 7.6v.6c0 .9-.7 1.6-1.6 1.6H16v2.4c0 3.7-2.2 6.4-5.4 7.3L9 20"/><path d="M8 20v-2.5M12 19.6V17"/><circle cx="16.5" cy="6.4" r=".9" fill="currentColor"/><path d="M13 13.4l2 1.4"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  bed: '<path d="M3 18V6M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="2"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17" cy="9" r="2.6"/><path d="M16 14.2c3.2-.4 5.5 1.9 5.5 5.3"/>',
  sos: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6"/><circle cx="12" cy="16.5" r=".8" fill="currentColor"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/>',
  speaker: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
  expand: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
  back: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
  sync: '<path d="M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4"/>',
  swap: '<path d="M7 4v16M7 20l-3-3M7 20l3-3M17 20V4M17 4l-3 3M17 4l3 3"/>',
  pencil: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
  showcard: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M7 10h10M7 14h6"/>',
  diet: '<path d="M7 3v8a2 2 0 0 0 4 0V3M9 11v10M17 21V3c-2 1.5-3 4-3 7s1 3 3 3"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  check: '<path d="M5 12.5 10 17 19 7"/>',
  flame: '<path d="M12 22c4 0 7-3 7-7 0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-3 2-5 5-5 8 0 4 3 7 7 7z"/>',
  plane: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
  more: '<circle cx="5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="19" cy="12" r="1.3" fill="currentColor"/>',
  play: '<path d="M7 4v16l13-8z"/>',
  repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
  gear: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 17h4v4h-4"/>',
};
const icon = (name, cls = "") =>
  `<svg class="i ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name]}</svg>`;

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove("show"), 2600);
}

// ---------- Content index ----------
// Every learnable thing becomes an item: {id, kind, ja, kana?, ro, en, note?, cat}.
const ITEMS = new Map();
const add = (it) => (ITEMS.set(it.id, it), it);

const KANA_GROUPS = [
  ["base1", KANA_ROWS.slice(0, 5)], ["base2", KANA_ROWS.slice(5)], ["daku", DAKUTEN_ROWS], ["yoon", YOON_ROWS],
];
function kanaList(script) {
  return KANA_GROUPS.flatMap(([group, rows]) => rows.flat().filter(Boolean).map(([k, r]) => add({
    id: `${script}:${k}`, kind: "kana", script, group, ja: script === "kata" ? toKata(k) : k, ro: r, en: r,
    cat: script === "kata" ? "Katakana" : "Hiragana",
  })));
}
const KANA_HIRA = kanaList("hira");
const KANA_KATA = kanaList("kata");
const fromTable = (table, prefix, kind) => Object.entries(table).flatMap(([cat, list]) =>
  list.map(([ja, ro, en, note]) => add({ id: prefix + ja, kind, cat, ja, ro, en, note })));
const ALL_PHRASES = fromTable(PHRASES, "p:", "phrase");
const ALL_SIGNS = fromTable(SIGNS, "s:", "sign");
const ALL_MTG = fromTable(MTG, "m:", "mtg");
const ALL_WORDS = Object.entries(WORDS).flatMap(([cat, list]) =>
  list.map(([ja, kana, ro, en, note]) => add({ id: "w:" + ja, kind: "word", cat, ja, kana, ro, en, note })));
const ALL_SLANG = fromTable(SLANG, "sl:", "slang");
const ALL_KANJI = Object.entries(KANJI).flatMap(([cat, list]) =>
  list.map(([ja, kana, ro, en, note]) => add({ id: "k:" + ja, kind: "kanji", cat, ja, kana, ro, en, note })));
const ALL_DINO = Object.entries(DINO).flatMap(([cat, list]) =>
  list.map(([ja, kana, ro, en, note]) => add({ id: "dn:" + ja, kind: "dino", cat, ja, kana: kana || undefined, ro, en, note })));
const REFERENCE = [...ALL_WORDS, ...ALL_PHRASES, ...ALL_SLANG, ...ALL_SIGNS, ...ALL_KANJI, ...ALL_MTG];

// ---------- Mastery ----------
const itemScore = (id) => { const s = stats[id]; return s ? s.c - s.w * 1.5 : 0; };
function mastery(id) { // 0 new, 1 learning, 2 getting it, 3 mastered
  const s = stats[id]; if (!s) return 0;
  const sc = itemScore(id);
  return sc >= 5 ? 3 : sc >= 2 ? 2 : s.c > 0 ? 1 : 0;
}
function itemLevel(id) { // drives question difficulty, 0..4
  const sc = itemScore(id);
  return sc < 1 ? 0 : sc < 2 ? 1 : sc < 4 ? 2 : sc < 6 ? 3 : 4;
}
const knownIn = (items) => items.filter((it) => mastery(it.id) >= 2).length;

function streak() {
  let n = 0;
  const d = new Date();
  if (!activity[dayKey(d)]) d.setDate(d.getDate() - 1); // today doesn't break the streak yet
  while (activity[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

// ---------- Speech ----------
// iPhone notes (all iOS browsers are Safari underneath): voices often load late and
// onvoiceschanged may never fire, so the voice is picked again whenever it's needed;
// speak() straight after cancel() is silently dropped, so it waits a beat after a cancel;
// and the first speech has to come from a tap (Cheer's unlock primes it).
let jaVoice = null;
function pickVoice() {
  const voices = speechSynthesis.getVoices().filter((v) => /^ja/i.test(v.lang.replace("_", "-")));
  jaVoice = voices.find((v) => /google|kyoko|otoya|nanami|natural/i.test(v.name)) || voices[0] || jaVoice;
}
if ("speechSynthesis" in window) { pickVoice(); speechSynthesis.addEventListener?.("voiceschanged", pickVoice); }
const canSpeak = () => {
  if (!("speechSynthesis" in window)) return false;
  if (!jaVoice) pickVoice();
  return !!jaVoice;
};

function speakable(text) {
  let t = String(text).split(" → ")[0].replace(/[＿_◯]+/g, "");
  const m = t.match(/^\S+ ([ぁ-ゟ]+)$/); // "一 いち" -> "いち"
  if (m) t = m[1];
  return t.replace(/ \/ /g, "、");
}
let lastUtterances = []; // keep references: iOS can garbage-collect a playing utterance
let speakToken = 0;
// speak(text, { then: [more text, said slowly], onend }) — onend runs once everything has been
// said (never when it was cut off by something else speaking), with a timer in case iOS never says.
function speak(text, { then = [], onend, slow = false } = {}) {
  if (!("speechSynthesis" in window)) { onend?.(); return; }
  if (!jaVoice) pickVoice();
  window.Cheer?.unlock();
  const token = ++speakToken, rate = slow ? SPEECH_RATES.slow * 0.9 : SPEECH_RATES[settings.speechRate] || 0.85;
  const mk = (t, r) => {
    const u = new SpeechSynthesisUtterance(speakable(t));
    u.lang = "ja-JP"; u.rate = r;
    if (jaVoice) u.voice = jaVoice;
    return u;
  };
  const us = [mk(text, rate), ...then.map((t) => mk(t, SPEECH_RATES.slow * 0.9))];
  lastUtterances = us;
  if (onend) {
    const chars = us.reduce((n, u) => n + u.text.length, 0);
    let guard = 0;
    const fire = () => { clearTimeout(guard); if (token !== speakToken) return; speakToken++; onend(); };
    const last = us[us.length - 1];
    last.onend = fire;
    last.onerror = (e) => { if (e.error === "interrupted" || e.error === "canceled") clearTimeout(guard); else fire(); };
    guard = setTimeout(fire, 2500 + chars * 450 / rate);
  }
  const go = () => { if (token === speakToken || !onend) us.forEach((u) => speechSynthesis.speak(u)); };
  const busy = speechSynthesis.speaking || speechSynthesis.pending;
  if (busy) speechSynthesis.cancel();
  speechSynthesis.resume(); // iOS can get stuck paused
  if (busy) setTimeout(go, 80);
  else go();
}
const itemSpeech = (it) => (it.kana ? it.kana.split(" / ")[0] : it.ja);
const speakItem = (it) => speak(itemSpeech(it));

// The key word in a phrase: a common word that is written in it and whose reading is in the
// phrase's reading too (so 店 isn't picked out of 店内). Words with kanji or katakana win over
// short hiragana ones like どこ or これ. Returned as kana, to be said slowly after the phrase.
const toHira = (s) => String(s).replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
const keyWords = new Map();
function keyWord(it) {
  if (!["phrase", "mtg", "slang", "sign"].includes(it.kind) || it.ja.includes(" / ")) return null;
  if (keyWords.has(it.id)) return keyWords.get(it.id);
  const reading = READINGS[it.ja] ?? (/^[ぁ-ゟァ-ヿー\s、。？！?!/]+$/.test(it.ja) ? it.ja : null);
  let best = null, bestScore = 0;
  if (reading) {
    const rh = toHira(reading);
    for (const w of ALL_WORDS) for (const j of w.ja.split(" / ")) {
      if (j === it.ja || j === "何" || !it.ja.includes(j)) continue; // 何 is the question, not the topic
      const k = (w.kana || j).split(" / ").map(toHira).find((x) => rh.includes(x));
      if (!k || k.length < 2) continue;
      const strong = /[一-龯ァ-ヶ]/.test(j);
      if (!strong && j.length <= 2) continue;
      const sc = k.length + (strong ? 10 : 0);
      if (sc > bestScore) { bestScore = sc; best = k; }
    }
  }
  keyWords.set(it.id, best);
  return best;
}
// A card's speaker: the whole thing, then (if it's a phrase with a key word) that word slowly.
function speakCard(it) {
  const k = settings.keyWord ? keyWord(it) : null;
  speak(itemSpeech(it), { then: k ? [k] : [] });
}

// ---------- Shared UI ----------
const canMic = (it) => settings.speaking && !!window.Speech?.available() && window.Speech.speakable(it);
function itemCard(it, { showCat = false, mask = false } = {}) {
  const fav = favs.has(it.id);
  return `<article class="card ${mask ? "masked" : ""}" data-id="${esc(it.id)}">
    <div class="body">
      ${showCat ? `<div class="cat">${esc(it.cat)}</div>` : ""}
      <div class="ja">${esc(it.ja)}</div>
      ${it.kana ? `<div class="kana">${esc(it.kana)}</div>` : ""}
      <div class="ro">${esc(it.ro)}</div>
      <div class="en">${esc(it.en)}</div>
      ${it.note ? `<div class="note">${esc(it.note)}</div>` : ""}
    </div>
    <div class="actions">
      <button class="iconbtn" data-act="say" aria-label="Play audio">${icon("speaker")}</button>
      ${canMic(it) ? `<button class="iconbtn" data-act="speak" aria-label="Practice saying it">${icon("mic")}</button>` : ""}
      <button class="iconbtn ${fav ? "on" : ""}" data-act="fav" aria-label="${fav ? "Remove from saved" : "Save"}">${icon("star")}</button>
      <button class="iconbtn" data-act="show" aria-label="Show full screen">${icon("expand")}</button>
    </div>
  </article>`;
}

function onCardClick(e) {
  const card = e.target.closest(".card[data-id]");
  if (!card) return false;
  const it = ITEMS.get(card.dataset.id);
  const btn = e.target.closest("[data-act]");
  const act = btn?.dataset.act;
  if (act === "say") speakCard(it);
  else if (act === "speak") window.Speech.trySheet(it);
  else if (act === "fav") {
    favs.has(it.id) ? favs.delete(it.id) : favs.add(it.id);
    pstore.set("favs", [...favs]);
    btn.classList.toggle("on", favs.has(it.id));
    toast(favs.has(it.id) ? "Saved" : "Removed from saved");
  } else if (act === "show") showBig(it);
  else if (card.classList.contains("masked")) card.classList.toggle("reveal");
  return true;
}

function showBig(it) {
  // Full-screen card with a reply pad for staff (show.js). Kana reading shown under kanji.
  if (window.openShow) { openShow({ ja: it.ja.split(" → ")[0], ro: [it.kana && it.kana !== it.ja ? it.kana : "", it.ro].filter(Boolean).join(" · "), en: it.en }); return; }
  const o = $("#overlay");
  o.innerHTML = `<div class="big">${esc(it.ja.split(" → ")[0])}</div>
    ${it.kana ? `<div class="bigkana">${esc(it.kana)}</div>` : ""}
    <div class="small">${esc(it.en)}</div>
    <div class="hint">Tap anywhere to close</div>`;
  o.hidden = false;
  o.onclick = () => { o.hidden = true; };
}

function matches(it, q) {
  q = q.toLowerCase().trim();
  if (!q) return false;
  const plain = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  return [it.ja, it.kana, it.ro, it.en, it.note].some((f) => f && (f.toLowerCase().includes(q) || plain(f).includes(plain(q))));
}

function guideHtml(cat) {
  const g = GUIDES[cat];
  const open = cat in guideOpen ? guideOpen[cat] : !!g.open;
  return `<details class="guide" data-guide="${esc(cat)}" ${open ? "open" : ""}><summary>${esc(g.title)}</summary><div class="guide-body">${g.html}</div></details>`;
}

const ring = (frac, inner, size = 56) =>
  `<div class="ring" style="--p:${Math.round(Math.min(1, frac) * 100)};--s:${size}px"><span>${inner}</span></div>`;

// ---------- Home ----------
function greeting() {
  const h = new Date().getHours();
  return h < 4 ? "こんばんは" : h < 11 ? "おはよう" : h < 17 ? "こんにちは" : "こんばんは";
}
// ---------- Dino mode ----------
// Swaps for the Home stat icons: a footprint (streak), an egg (known) and a bone (goal).
const DINO_ART = {
  fire: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M16 29c-5 0-8.5-3.4-8.5-7.6 0-3.7 3.2-6.4 8.5-6.4s8.5 2.7 8.5 6.4C24.5 25.6 21 29 16 29z" fill="#8d5a2b"/>
    <path d="M9.6 15.6C6.5 13 5 9 6.4 6c1.6.4 4.3 3.4 5.6 7.6zM16 13.6c-1.6-3.4-1.8-8 0-11.6 1.8 3.6 1.6 8.2 0 11.6zM22.4 15.6c3.1-2.6 4.6-6.6 3.2-9.6-1.6.4-4.3 3.4-5.6 7.6z" fill="#8d5a2b"/>
    <path d="M16 26.6c-3.4 0-5.8-2.2-5.8-4.9 0-2.4 2.3-4.2 5.8-4.2s5.8 1.8 5.8 4.2c0 2.7-2.4 4.9-5.8 4.9z" fill="#b07a45"/>
  </svg>`,
  check: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M16 30c-6 0-10-4.4-10-10.4C6 11.8 10.6 2 16 2s10 9.8 10 17.6C26 25.6 22 30 16 30z" fill="#fdf3d0" stroke="#e2cf98" stroke-width="1.2"/>
    <circle cx="12" cy="13" r="2.2" fill="#66bb6a"/><circle cx="19.5" cy="9.5" r="1.6" fill="#66bb6a"/><circle cx="20" cy="19" r="2.6" fill="#66bb6a"/><circle cx="11.5" cy="22.5" r="1.5" fill="#66bb6a"/>
    <path d="M10.5 6.8l2.6 2.4 2-2.6 2.2 2.8 2.3-2.4" stroke="#8d6e3f" stroke-width="1.3" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
  </svg>`,
  target: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M9.2 7.3a3.3 3.3 0 0 0-5.6 3.1 3.3 3.3 0 0 0 2.9 5.4l13.3 9.7a3.3 3.3 0 0 0 5.6-3.1 3.3 3.3 0 0 0-2.9-5.4z" fill="#f5ecd7" stroke="#c9b48a" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M10 10.5l11.5 8.4" stroke="#fff" stroke-opacity=".7" stroke-width="1.4" stroke-linecap="round"/>
  </svg>`,
};
const art = (k) => (settings.dino ? DINO_ART[k] : ART[k]);
const DINO_PRAISE = ["Dino-mite!", "Roar-some!", "T-riffic!", "Fossil-tastic!", "がおー！", "Jurassic genius!"];

// Turning dino mode on swaps in dino colors, the roar and the T-rex; turning it off puts back
// whatever was set before, unless it was changed while dino mode was on.
function setDino(on) {
  const DINO_SET = { accent: "dino", gradient: "jungle", cheerSound: "roar", cheerAnim: "trex" };
  if (on) {
    settings.preDino = Object.fromEntries(Object.keys(DINO_SET).map((k) => [k, settings[k]]));
    Object.assign(settings, DINO_SET, { dino: true });
  } else {
    const before = settings.preDino || {};
    for (const [k, v] of Object.entries(DINO_SET)) {
      const dinoOnly = k === "cheerSound" ? !!window.Cheer?.SOUNDS[settings[k]]?.[2] : settings[k] === v;
      if (dinoOnly) settings[k] = before[k] && before[k] !== v ? before[k] : DEFAULT_SETTINGS[k];
    }
    settings.dino = false;
  }
  saveSettings();
}

// ---------- Flight departure & countdown ----------
// Stored per profile (synced) as { date: "YYYY-MM-DD", time: "HH:MM", tz: IANA zone }.
// The plain tripDate key is kept in step for older app versions.
// ---------- Colorful illustrations (hero stats, celebrations) ----------
const ART = {
  fire: `<svg class="flame-ic" viewBox="0 0 32 32" aria-hidden="true">
    <defs><linearGradient id="fireOut" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#dc2626"/><stop offset=".6" stop-color="#f97316"/><stop offset="1" stop-color="#fb923c"/></linearGradient>
    <linearGradient id="fireIn" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#f59e0b"/><stop offset="1" stop-color="#fde047"/></linearGradient></defs>
    <path fill="url(#fireOut)" d="M16 30c-6.1 0-10-4.2-10-9.6 0-4.4 2.6-7.4 5-10.1.6 2 1.7 3.4 3 4.1-.4-4.6 1.4-9.3 5.3-12.4-.2 3.9 1.5 6.3 3.6 8.8 2 2.4 3.1 5 3.1 8.4C26 25.4 22.1 30 16 30z"/>
    <path fill="url(#fireIn)" d="M16 29c-3.4 0-5.6-2.3-5.6-5.3 0-2.6 1.6-4.4 3.2-6 .3 1.2.9 2 1.8 2.5-.1-2.7 1-5 3-6.8.1 2.3 1.1 3.6 2.1 5 1 1.3 1.6 2.8 1.6 4.6 0 3.6-2.6 6-6.1 6z"/>
    <path fill="#fff7d6" d="M16 28.6c-1.6 0-2.6-1.1-2.6-2.5 0-1.3.8-2.2 1.6-3 .2.6.5 1 .9 1.2 0-1.3.6-2.4 1.6-3.2.1 1.1.5 1.7 1 2.4.5.6.8 1.3.8 2.2 0 1.7-1.4 2.9-3.3 2.9z"/>
  </svg>`,
  check: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <defs><linearGradient id="chk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f43f5e"/><stop offset="1" stop-color="#b91c1c"/></linearGradient></defs>
    <path d="M5.5 17.2c1.6-1.3 3.2-1.4 4.6-.2l3.4 3.2C17.4 13.6 21.6 8.6 26.8 4.8c1-.7 2.4.4 1.8 1.5-3.9 6.4-8 12.9-12.4 20.2-.9 1.5-3 1.6-4 .2l-6.8-7.6c-.5-.6-.5-1.4.1-1.9z" fill="url(#chk)"/>
    <path d="M7.6 17.6c.9-.4 1.6-.2 2.3.4" stroke="#fff" stroke-opacity=".6" stroke-width="1.2" stroke-linecap="round" fill="none"/>
  </svg>`,
  target: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <circle cx="14" cy="18" r="12" fill="#dc2626"/><circle cx="14" cy="18" r="9" fill="#fff"/><circle cx="14" cy="18" r="6" fill="#dc2626"/>
    <circle cx="14" cy="18" r="3" fill="#fff"/><circle cx="14" cy="18" r="1.5" fill="#dc2626"/>
    <path d="M14 18 27 5" stroke="#3f3f46" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M27 5l-.6-3.2 2.4 2.4zm0 0 3.2.6-2.4-2.4z" fill="#f59e0b" stroke="#f59e0b" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M24.6 4.6l2.6 2.6M26 3.4l2.6 2.6" stroke="#f59e0b" stroke-width="1.6" stroke-linecap="round"/>
  </svg>`,
};

// ---------- Celebrations ----------
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const PARTY = ["#ef4444", "#f59e0b", "#fde047", "#22c55e", "#3b82f6", "#a855f7", "#ec4899"];
// A quick burst of sparks from a point on screen (used for each correct answer).
const DINO_PARTY = ["#2e7d32", "#66bb6a", "#8d5a2b", "#b45309", "#d97706", "#4caf50"];
function burst(x, y, n = 16) {
  if (reducedMotion()) return;
  if (settings.dino) n = Math.round(n * 0.6); // footprints are bigger than sparks
  const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#c8102e";
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * .4, d = 46 + Math.random() * 46;
    const el = document.createElement("i");
    el.className = settings.dino ? "spark foot" : "spark" + (i % 3 === 0 ? " star" : "");
    const color = settings.dino ? DINO_PARTY[i % DINO_PARTY.length] : i % 4 === 0 ? accent : PARTY[i % PARTY.length];
    const turn = settings.dino ? (a * 180) / Math.PI + 90 : Math.random() * 360; // footprints point the way they fly
    el.style.cssText = `left:${x}px;top:${y}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;--r:${turn}deg;--c:${color}`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 800);
  }
}
function burstFrom(el) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height / 2);
}
// Full-screen confetti (used when the daily goal is met).
function confetti(ms = 2600) {
  if (reducedMotion()) return;
  document.getElementById("confetti")?.remove();
  const c = document.createElement("canvas");
  c.id = "confetti";
  document.body.appendChild(c);
  const dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
  c.width = W * dpr; c.height = H * dpr;
  const ctx = c.getContext("2d"); ctx.scale(dpr, dpr);
  const parts = Array.from({ length: 140 }, (_, i) => ({
    x: W / 2 + (Math.random() - .5) * 80, y: H * .42,
    vx: (Math.random() - .5) * 15, vy: -Math.random() * 15 - 5,
    w: 6 + Math.random() * 6, h: 8 + Math.random() * 8, r: Math.random() * 6, vr: (Math.random() - .5) * .4,
    c: PARTY[i % PARTY.length],
  }));
  const start = performance.now();
  const frame = (t) => {
    const el = t - start;
    ctx.clearRect(0, 0, W, H);
    ctx.globalAlpha = el > ms - 600 ? Math.max(0, (ms - el) / 600) : 1;
    for (const p of parts) {
      p.vy += .32; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 1.7))); ctx.restore();
    }
    if (el < ms) requestAnimationFrame(frame); else c.remove();
  };
  requestAnimationFrame(frame);
}
function celebrateGoal() {
  // Dino mode: the T-rex runs below the banner (at 74% of the screen height) instead of confetti.
  if (settings.dino && window.Cheer && !reducedMotion()) { window.Cheer.animate({ getBoundingClientRect: () => ({ left: innerWidth / 2, top: innerHeight * 0.74, width: 0, height: 0 }) }, "trex"); window.Cheer.sound(settings.cheerSound === "off" ? "off" : "roar"); }
  else confetti();
  document.querySelector(".goalbanner")?.remove();
  const b = document.createElement("div");
  b.className = "goalbanner";
  b.setAttribute("role", "status");
  b.innerHTML = `<div class="gb-ic">${art("target")}</div><b>${settings.dino ? "Stomped your goal!" : "Daily goal met!"}</b><span class="jp">目標達成！</span><small>${settings.dailyGoal} answers today. Nice work.</small>`;
  document.body.appendChild(b);
  setTimeout(() => b.remove(), 2900);
  navigator.vibrate?.([30, 40, 30, 40, 60]);
}
window.Celebrate = { burst, burstFrom, confetti, celebrateGoal };

const DEVICE_TZ = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch { return "UTC"; } })();
const COMMON_TZ = [
  ["Pacific/Honolulu", "Hawaii"], ["America/Anchorage", "Alaska"], ["America/Los_Angeles", "Pacific (Los Angeles, Seattle)"],
  ["America/Phoenix", "Arizona"], ["America/Denver", "Mountain (Denver)"], ["America/Chicago", "Central (Chicago, Dallas)"],
  ["America/New_York", "Eastern (New York, Atlanta)"], ["America/Toronto", "Toronto"], ["America/Vancouver", "Vancouver"],
  ["Europe/London", "London"], ["Europe/Paris", "Paris, Berlin"], ["Asia/Seoul", "Seoul"], ["Asia/Shanghai", "Shanghai, Taipei"],
  ["Asia/Singapore", "Singapore"], ["Australia/Sydney", "Sydney"], ["Asia/Tokyo", "Japan (Tokyo)"],
];
function validTz(tz) { try { new Intl.DateTimeFormat("en", { timeZone: tz }); return true; } catch { return false; } }

function getFlight() {
  const f = pstore.get("flight", null);
  if (f && /^\d{4}-\d{2}-\d{2}$/.test(f.date || "")) {
    return { date: f.date, time: /^\d{2}:\d{2}$/.test(f.time || "") ? f.time : "", tz: validTz(f.tz) ? f.tz : DEVICE_TZ };
  }
  const d = pstore.get("tripDate", null); // trip date from before flight times existed
  return d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? { date: d, time: "", tz: DEVICE_TZ } : null;
}

// Offset (ms) of a time zone from UTC at a given instant.
function tzOffset(ts, tz) {
  const parts = {};
  for (const { type, value } of new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date(ts))) parts[type] = value;
  return Date.UTC(+parts.year, parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute, +parts.second) - Math.floor(ts / 1000) * 1000;
}
// A wall-clock date and time in a time zone, as a timestamp.
function zonedTime(date, time, tz) {
  const [y, mo, d] = date.split("-").map(Number), [h, mi] = (time || "00:00").split(":").map(Number);
  const wall = Date.UTC(y, mo - 1, d, h, mi);
  let ts = wall - tzOffset(wall, tz);
  ts = wall - tzOffset(ts, tz); // second pass handles daylight-saving edges
  return ts;
}
function departureTs(f = getFlight()) { return f ? zonedTime(f.date, f.time, f.tz) : null; }

function tzName(tz, ts = Date.now()) {
  try {
    return new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "short" }).formatToParts(new Date(ts)).find((p) => p.type === "timeZoneName")?.value || tz;
  } catch { return tz; }
}
function flightSummary(f = getFlight()) {
  if (!f) return "Not set";
  const ts = departureTs(f);
  const date = new Intl.DateTimeFormat("en-US", { timeZone: f.tz, month: "short", day: "numeric", year: "numeric" }).format(new Date(ts));
  if (!f.time) return date;
  const time = new Intl.DateTimeFormat("en-US", { timeZone: f.tz, hour: "numeric", minute: "2-digit" }).format(new Date(ts));
  return `${date} · ${time} ${tzName(f.tz, ts)}`;
}

function daysLabel(f) {
  // Calendar days between today and departure day, on the departure's own calendar.
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: f.tz }).format(new Date());
  const days = Math.round((Date.parse(f.date) - Date.parse(today)) / 86400000);
  if (departureTs(f) <= Date.now() && (f.time || days < 0)) return "楽しんで! Enjoy Japan";
  return days > 1 ? `${days.toLocaleString()} days to Japan` : days === 1 ? "Japan tomorrow!" : "Japan today!";
}
function tripLabel() {
  const f = getFlight();
  return f ? daysLabel(f) : "Set your flight";
}

const pad2 = (n) => String(n).padStart(2, "0");
// Live countdown markup for the Home hero. Returns null when the days-only label should be used.
function countdownHtml() {
  const f = getFlight();
  if (!f || !settings.countdownLive) return null;
  let ms = departureTs(f) - Date.now();
  if (ms <= 0) return null;
  const s = Math.floor(ms / 1000);
  const units = settings.countdownStyle === "hms"
    ? [[Math.floor(s / 3600).toLocaleString(), "hours"], [pad2(Math.floor(s / 60) % 60), "min"], [pad2(s % 60), "sec"]]
    : [[Math.floor(s / 86400).toLocaleString(), "days"], [pad2(Math.floor(s / 3600) % 24), "hrs"], [pad2(Math.floor(s / 60) % 60), "min"], [pad2(s % 60), "sec"]];
  return units.map(([v, l]) => `<span class="cd-u"><b>${v}</b><small>${l}</small></span>`).join("");
}
let countdownTimer = null;
function startCountdown() {
  clearInterval(countdownTimer);
  const tick = () => {
    const el = document.getElementById("countdown");
    if (!el) { clearInterval(countdownTimer); return; }
    const html = countdownHtml();
    if (html === null) { clearInterval(countdownTimer); route(); return; } // departed or turned off
    if (el.dataset.last !== html) { el.innerHTML = html; el.dataset.last = html; }
  };
  tick();
  // Tick just after each whole second so the display never skips a number.
  setTimeout(() => { tick(); countdownTimer = setInterval(tick, 1000); }, 1000 - (Date.now() % 1000) + 15);
}

function setTripDate() { openFlightEditor(); }
function openFlightEditor() {
  const f = getFlight() || { date: "", time: "", tz: DEVICE_TZ };
  const listed = new Set(COMMON_TZ.map(([z]) => z));
  let all = [];
  try { all = Intl.supportedValuesOf("timeZone"); } catch {}
  const opt = (z, label) => `<option value="${esc(z)}" ${z === f.tz ? "selected" : ""}>${esc(label)}</option>`;
  const sh = $("#sheet");
  sh.innerHTML = `<form class="sheet flight" role="dialog" aria-modal="true" aria-label="Flight departure">
    <div class="grab"></div>
    <h2>${icon("plane")} Your flight</h2>
    <p class="muted">When does your flight to Japan leave? Use the departure airport's local time.</p>
    <label class="field"><span>Departure date</span><input type="date" name="date" value="${esc(f.date)}" required></label>
    <label class="field"><span>Departure time <small>(optional)</small></span><input type="time" name="time" value="${esc(f.time)}"></label>
    <label class="field"><span>Time zone</span>
      <select name="tz">
        <optgroup label="This device">${opt(DEVICE_TZ, `${DEVICE_TZ.replace(/_/g, " ")} (${tzName(DEVICE_TZ)})`)}</optgroup>
        <optgroup label="Common">${COMMON_TZ.filter(([z]) => z !== DEVICE_TZ).map(([z, l]) => opt(z, `${l} (${tzName(z)})`)).join("")}</optgroup>
        ${all.length ? `<optgroup label="All time zones">${all.filter((z) => z !== DEVICE_TZ && !listed.has(z)).map((z) => opt(z, z.replace(/_/g, " "))).join("")}</optgroup>` : ""}
      </select>
    </label>
    <p class="muted fprev" id="flightPrev"></p>
    <div class="rbtns">
      <button class="primary" type="submit">Save</button>
      ${getFlight() ? `<button class="secondary" type="button" data-flight="clear">Clear flight</button>` : ""}
      <button class="secondary" type="button" data-flight="cancel">Cancel</button>
    </div>
  </form>`;
  sh.hidden = false;
  requestAnimationFrame(() => sh.classList.add("open"));
  const form = sh.querySelector("form");
  const preview = () => {
    const d = form.date.value, t = form.time.value, tz = form.tz.value;
    if (!d) { $("#flightPrev").textContent = ""; return; }
    const ts = zonedTime(d, t, tz);
    const local = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" }).format(new Date(ts));
    $("#flightPrev").textContent = tz === DEVICE_TZ ? (t ? `Departs ${local}` : "") : `That's ${local} on this device.`;
  };
  form.oninput = preview; preview();
  form.onsubmit = (e) => {
    e.preventDefault();
    const d = form.date.value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) { toast("Pick a departure date"); return; }
    pstore.set("flight", { date: d, time: form.time.value || "", tz: form.tz.value });
    pstore.set("tripDate", d);
    closeProfiles(); route(); toast("Flight saved");
  };
  sh.onclick = (e) => {
    const act = e.target.closest("[data-flight]")?.dataset.flight;
    if (act === "clear") { pstore.set("flight", null); pstore.set("tripDate", null); closeProfiles(); route(); toast("Flight cleared"); }
    else if (act === "cancel" || e.target === sh) closeProfiles();
  };
}

function phraseOfTheDay() {
  const pool = ALL_PHRASES.filter((p) => p.cat !== "Numbers" && !p.ja.includes("＿"));
  const d = new Date(); const n = d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate();
  return pool[(n * 7919) % pool.length];
}

const TILES = [
  ["#show", "showcard", "Show cards", "Hand your phone to staff"],
  ["#learn/phrases", "book", "Phrasebook", "Say it, or show it"],
  ["#show/diet", "diet", "Allergy & diet", "A card for restaurants"],
  ["#learn/kana", "あ", "Kana", "Hiragana & katakana"],
  ["#learn/signs", "出", "Signs & menus", "Read what you see"],
  ["#learn/words", "語", "Common words", `${ALL_WORDS.length} everyday words`],
  ["#learn/mtg", "🃏", "MagicCon", "Tokyo · May 14–16"],
  ["#talk", "chat", "Conversations", "Role-play trip moments"],
  ["#money", "¥", "Money", "Convert & read prices"],
  ["#ear", "円", "Prices by ear", "Hear a price, type it"],
  ["#learn/kanji", "入", "Kanji for signs", `${ALL_KANJI.length} key characters`],
  ["#trip", "plane", "Trip planner", "Checklist & itinerary"],
  ["#practice/d-numbers", "数", "Numbers", "Prices, people, times"],
  ["#learn/slang", "😎", "Slang", "Talk like a friend"],
  ["#show/hotel", "bed", "Hotel card", "Show the address to a taxi"],
  ["#help", "sos", "Help & emergency", "110, 119, phrases"],
  ["#settings/share", "share", "Share the app", "Link or QR code"],
];

function renderExplore() {
  view.innerHTML = `
    <h1 class="title">Explore</h1>
    <p class="sub">Everything in the app, in one place.</p>
    <div class="tiles">${(settings.dino ? [["#learn/dino", "dino", "Dinosaurs", `${ALL_DINO.length} dino words & phrases`], ...TILES] : TILES).map(([href, ic, t, d]) => `
      <a class="tile" href="${href}">
        <span class="tic">${ICON_PATHS[ic] ? icon(ic) : `<span class="jp">${ic}</span>`}</span>
        <b>${t}</b><small>${d}</small>
      </a>`).join("")}
    </div>`;
}

function renderHome() {
  const p = profile();
  const today = activity[dayKey()] || 0;
  const st = streak();
  const known = Object.keys(stats).filter((id) => mastery(id) >= 2).length;
  const ph = phraseOfTheDay();
  const next = window.Practice?.nextLevel();
  const open = window.Practice?.openSessions() || [];
  const nextOpen = next && window.Practice.openFor(next.id);
  const cd = countdownHtml();
  const cdLabel = settings.countdownStyle === "hms" ? "Until takeoff" : "Countdown to Japan";

  view.innerHTML = `
    <section class="hero">
      <div class="hero-top">
        <div>
          <div class="hello"><span class="jp">${settings.dino ? "がおー！" : ""}${greeting()}</span>, ${esc(p.name)}</div>
          ${cd !== null
            ? `<button class="trip" data-home="trip">${icon("plane")} ${esc(cdLabel)}</button>`
            : `<button class="trip" data-home="trip">${icon("plane")} ${esc(tripLabel())}</button>`}
        </div>
        ${ring(today / settings.dailyGoal, `${today}<small>/${settings.dailyGoal}</small>`, 64)}
      </div>
      ${cd !== null ? `<button class="countdown ${settings.countdownStyle}" id="countdown" data-home="trip" aria-label="Time until your flight. Tap to edit.">${cd}</button>` : ""}
      <div class="hero-stats">
        <div><span class="sic">${art("fire")}</span><b>${st}</b> day streak</div>
        <div><span class="sic">${art("check")}</span><b>${known}</b> known</div>
        <div class="${today >= settings.dailyGoal ? "met" : ""}"><span class="sic">${art("target")}</span><b>${today >= settings.dailyGoal ? "Goal met!" : settings.dailyGoal - today}</b>${today >= settings.dailyGoal ? "" : " to goal"}</div>
      </div>
    </section>

    <div class="searchrow">
      <label class="searchbox">${icon("search")}
        <input id="gsearch" type="search" placeholder="Search phrases…" aria-label="Search phrases, words and signs" autocomplete="off">
      </label>
      <a class="helpbtn" href="#help" aria-label="Help and emergency">${icon("sos")}<span>Help</span></a>
    </div>
    <div id="homeBody">
      ${installCard()}
      ${window.Talk?.homeCard() || ""}
      ${window.Practice?.dueCard() || ""}
      ${open.filter((s) => s.deck !== "d-review").length ? `<h3 class="sec">Continue</h3><div class="hscroll">${open.filter((s) => s.deck !== "d-review").map(window.Practice.continueCard).join("")}</div>` : ""}
      ${next ? `<h3 class="sec">Up next</h3>
        <a class="upnext" href="#practice/${next.id}">
          <span class="upicon jp">${esc(next.icon)}</span>
          <span class="uptext"><small>Level ${next.n} · ${esc(next.stage)}</small><b>${esc(next.title)}</b>
            <span>${nextOpen ? `Resume · ${nextOpen.i} of ${nextOpen.qs.length} done` : esc(next.sub)}</span></span>
          <span class="upgo">${icon("play")}</span>
        </a>` : ""}
      <div id="teamSlot">${window.Team?.homeCard() || ""}</div>
      ${window.Progress?.homeCard() || ""}
      <h3 class="sec">Phrase of the day</h3>
      <div class="list">${itemCard(ph, { showCat: true })}</div>
    </div>`;
  window.Team?.checkCelebrate();

  const body = $("#homeBody");
  const home = body.innerHTML;
  $("#gsearch").oninput = (e) => {
    const q = e.target.value;
    if (!q.trim()) { body.innerHTML = home; return; }
    const hits = (settings.dino ? [...ALL_DINO, ...REFERENCE] : REFERENCE).filter((it) => matches(it, q)).slice(0, 40);
    body.innerHTML = `<div class="list">${hits.length ? hits.map((it) => itemCard(it, { showCat: true })).join("")
      : `<div class="empty-msg">Nothing found for “${esc(q)}”.</div>`}</div>`;
  };  if (cd !== null) startCountdown();
}

// ---------- Learn ----------
const LEARN_TABS = [["kana", "Kana"], ["phrases", "Phrases"], ["words", "Words"], ["slang", "Slang"], ["signs", "Signs"], ["kanji", "Kanji"], ["mtg", "MagicCon"]];

const learnTabs = () => (settings.dino ? [["dino", `${icon("dino")} Dino`], ...LEARN_TABS] : LEARN_TABS);
function renderLearn(section) {
  if (!learnTabs().some(([k]) => k === section)) section = learnTabs().some(([k]) => k === ui.learn) ? ui.learn : "phrases";
  ui.learn = section; saveUi();
  view.innerHTML = `
    <h1 class="title">Learn</h1>
    <nav class="seg-scroll">${learnTabs().map(([k, label]) =>
      `<a href="#learn/${k}" class="segtab ${k === section ? "on" : ""}">${label}</a>`).join("")}</nav>
    <div id="learnBody"></div>`;
  const body = $("#learnBody");
  if (section === "kana") renderKana(body);
  else if (section === "phrases") renderList(body, { items: ALL_PHRASES, cats: Object.keys(PHRASES), catKey: "phraseCat",
    sub: "Tap the speaker to hear it, or expand to show it to staff." });
  else if (section === "words") renderList(body, { items: ALL_WORDS, cats: Object.keys(WORDS), catKey: "wordCat",
    sub: "The most useful everyday words. Practice them under Practice → Common words." });
  else if (section === "signs") renderList(body, { items: ALL_SIGNS, cats: Object.keys(SIGNS), catKey: "signCat", maskable: true,
    sub: "Kanji you'll see at stations, in shops and on menus." });
  else if (section === "kanji") renderList(body, { items: ALL_KANJI, cats: Object.keys(KANJI), catKey: "kanjiCat",
    sub: `${ALL_KANJI.length} kanji that unlock most signs. Practice them under Practice → Drills.` });
  else if (section === "slang") renderList(body, { items: ALL_SLANG, cats: Object.keys(SLANG), catKey: "slangCat",
    sub: "Casual Japanese for friends and fellow players. Friendly, nothing rude." });
  else if (section === "dino") renderList(body, { items: ALL_DINO, cats: Object.keys(DINO), catKey: "dinoCat",
    sub: "Dinosaur Japanese: names, fossils and how to talk about them. Practice them under Practice → Drills." });
  else if (section === "mtg") renderList(body, { items: ALL_MTG, cats: Object.keys(MTG), catKey: "mtgCat",
    sub: "Getting to MagicCon Tokyo, playing and trading with Japanese players, and card terms." });
}

function renderKana(body) {
  const kata = ui.script === "kata";
  const conv = (k) => (kata ? toKata(k) : k);
  const cell = (pair) => {
    if (!pair) return `<div class="kcell empty"></div>`;
    const [k, r] = pair;
    const m = mastery(`${ui.script}:${k}`);
    return `<button class="kcell" data-say="${esc(conv(k))}">${m ? `<i class="dot m${m}"></i>` : ""}
      <span class="k">${conv(k)}</span><span class="r">${r}</span></button>`;
  };
  const grid = (rows, cls = "") => `<div class="kgrid ${cls}">${rows.flat().map(cell).join("")}</div>`;
  const list = kata ? KANA_KATA : KANA_HIRA;
  body.innerHTML = `
    <div class="toolbar">
      <div class="seg">
        <button data-script="hira" class="${!kata ? "on" : ""}">ひらがな</button>
        <button data-script="kata" class="${kata ? "on" : ""}">カタカナ</button>
      </div>
      <label class="switch"><input type="checkbox" id="romajiToggle" ${settings.romaji ? "checked" : ""}><span></span> Romaji</label>
    </div>
    <p class="sub">${kata
      ? "Used for foreign words: menus, brands, and words like トイレ (toilet) and コーヒー (coffee)."
      : "The basic Japanese alphabet. Learn this first."} Tap a character to hear it. <b>${knownIn(list)}/${list.length}</b> known.</p>
    <div>
      ${grid(KANA_ROWS)}
      <h3 class="sec">Voiced sounds ゛゜</h3>${grid(DAKUTEN_ROWS)}
      <h3 class="sec">Combinations ゃ ゅ ょ</h3>${grid(YOON_ROWS, "three")}
    </div>
    <div class="tip">
      <b>${conv("っ")}</b> A small tsu doubles the next consonant: ${kata ? "チケット = chiketto" : "きって = kitte"}.<br>
      ${kata ? "<b>ー</b> A dash makes the vowel long: コーヒー = kōhī (coffee)." : "<b>は</b> is read “wa” as a particle, and <b>を</b> is read “o”."}<br>
      Dots show what you know: <i class="dot m1 inline"></i> learning <i class="dot m2 inline"></i> getting it <i class="dot m3 inline"></i> mastered.
    </div>
    <a class="cta" href="#practice/d-${ui.script}">${icon("practice")} Practice ${kata ? "katakana" : "hiragana"}</a>`;
  body.querySelectorAll("[data-script]").forEach((b) => b.onclick = () => { ui.script = b.dataset.script; saveUi(); renderKana(body); });
  $("#romajiToggle").onchange = (e) => { settings.romaji = e.target.checked; saveSettings(); };
}

function renderList(body, { items, cats, catKey, sub, maskable = false }) {
  const cat = ui[catKey];
  body.innerHTML = `
    <p class="sub">${sub}</p>
    <label class="searchbox">${icon("search")}<input class="lsearch" type="search" placeholder="Search…" autocomplete="off"></label>
    <div class="chips">${cats.map((c) => `<button class="chip ${c === cat ? "on" : ""}" data-cat="${esc(c)}">${esc(c)}</button>`).join("")}</div>
    ${maskable ? `<label class="switch small"><input type="checkbox" id="mask" ${ui.maskSigns ? "checked" : ""}><span></span> Hide meanings to test yourself</label>` : ""}
    <div class="lbody"></div>`;
  const lbody = body.querySelector(".lbody");
  const draw = (q = "") => {
    const c = ui[catKey];
    const shown = q ? items.filter((i) => matches(i, q)) : items.filter((i) => i.cat === c);
    const mask = maskable && ui.maskSigns;
    lbody.innerHTML = `${!q && GUIDES[c] ? guideHtml(c) : ""}
      <div class="list">${shown.length ? shown.map((it) => itemCard(it, { showCat: !!q, mask })).join("") : `<div class="empty-msg">Nothing found.</div>`}</div>`;
    const g = lbody.querySelector("details.guide");
    if (g) g.ontoggle = () => { guideOpen[c] = g.open; };
  };
  draw();
  body.querySelector(".lsearch").oninput = (e) => {
    body.querySelectorAll(".chip").forEach((b) => b.classList.toggle("on", !e.target.value && b.dataset.cat === ui[catKey]));
    draw(e.target.value);
  };
  body.querySelectorAll("[data-cat]").forEach((b) => b.onclick = () => {
    ui[catKey] = b.dataset.cat; saveUi();
    body.querySelector(".lsearch").value = "";
    body.querySelectorAll(".chip").forEach((x) => x.classList.toggle("on", x === b));
    b.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
    draw();
  });
  const m = body.querySelector("#mask");
  if (m) m.onchange = () => { ui.maskSigns = m.checked; saveUi(); draw(body.querySelector(".lsearch").value); };
}

// ---------- Saved ----------
function renderSaved() {
  const saved = [...favs].map((id) => ITEMS.get(id)).filter(Boolean);
  view.innerHTML = `
    <h1 class="title">Saved</h1>
    <p class="sub">Your go-to phrases for the trip. Tap expand to show one full screen to staff.</p>
    <div class="list">${saved.length ? saved.map((it) => itemCard(it, { showCat: true })).join("") : `
      <div class="empty-state">
        <div class="empty-ic">${icon("star")}</div>
        <b>Nothing saved yet</b>
        <p>Tap the star on any phrase, word or sign to keep it here.</p>
        <a class="cta" href="#learn/phrases">Browse phrases</a>
      </div>`}</div>`;
}

// ---------- Profile sheet ----------
function avatarColor(id) {
  let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 360;
  return `hsl(${h} 55% 45%)`;
}
const initial = (name) => (name.trim()[0] || "?").toUpperCase();
function knownCount(pid) {
  const st = pstore.get("stats", {}, pid);
  return Object.values(st).filter((s) => s.c - s.w * 1.5 >= 2).length;
}

// Profile photos: a small square JPEG data URL stored per profile (and synced).
const PHOTO_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
function photoOf(pid) {
  const ph = pstore.get("photo", null, pid);
  return typeof ph === "string" && PHOTO_RE.test(ph) ? ph : null;
}
function avatarHtml(p, cls = "") {
  const ph = photoOf(p.id);
  return ph
    ? `<span class="avatar photo ${cls}" style="background-image:url('${ph}')" role="img" aria-label="${esc(p.name)}"></span>`
    : `<span class="avatar ${cls}" style="background:${avatarColor(p.id)}">${esc(initial(p.name))}</span>`;
}

function renderProfileButton() {
  const p = profile();
  const b = $("#profileBtn");
  const ph = photoOf(p.id);
  b.textContent = ph ? "" : initial(p.name);
  b.style.background = ph ? `center / cover no-repeat url('${ph}')` : avatarColor(p.id);
  b.setAttribute("aria-label", `${p.name}: switch person and settings`);
  b.classList.toggle("synced", !!p.uid);
}

function ago(ts) {
  const s = Math.round((Date.now() - ts) / 1000);
  return s < 45 ? "just now" : s < 3600 ? `${Math.round(s / 60)} min ago` : s < 86400 ? `${Math.round(s / 3600)} h ago` : new Date(ts).toLocaleDateString();
}
function syncStatusHtml() {
  const s = window.TN?.sync;
  if (!s?.user) return "";
  const [cls, text] = {
    syncing: ["busy", "Syncing…"],
    pending: ["busy", "Saving your changes…"],
    synced: ["ok", `Synced ${ago(s.lastSync)}`],
    offline: ["warn", "Offline. Your changes are saved here and will upload when you're back online."],
    error: ["bad", "Couldn't sync. Retrying automatically."],
  }[s.state] || ["busy", "Connecting…"];
  return `<span class="dot ${cls}"></span>${esc(text)}`;
}
// Keep the status line in Settings → Profile current.
window.addEventListener("tn:syncstatus", () => { const el = document.getElementById("syncStatus"); if (el) el.innerHTML = syncStatusHtml(); });
setInterval(() => { const el = document.getElementById("syncStatus"); if (el && window.TN?.sync?.state === "synced") el.innerHTML = syncStatusHtml(); }, 30000);

function syncSection() {
  if (!window.FIREBASE_CONFIG) return "";
  const sync = window.TN.sync;
  const p = profile();
  if (!sync) return `<div class="syncbox muted">☁️ Sync is loading, or unavailable while offline.</div>`;
  if (sync.user) return `<div class="syncbox">☁️ <b>${esc(p.name)}</b> is synced as ${esc(sync.user.email || "Google account")}.
    <div class="syncstat" id="syncStatus">${syncStatusHtml()}</div>
    <div class="syncbtns"><button class="secondary small" data-act="syncnow">${icon("sync")} Sync now</button>
    <button class="linkbtn" data-act="signout">Sign out</button></div>
    <p class="muted">Changes upload a moment after you make them. Changes from your other devices show up live while the app is open.</p></div>`;
  return `<div class="syncbox">
    <button class="google" data-act="signin">Sign in with Google to sync</button>
    <p class="muted">Keeps ${esc(p.name)}'s progress, settings and open practice sessions the same on all your devices. Optional; everything works without it.</p></div>`;
}

// Actions shared by the people sheet and Settings → Profile.
async function profileAction(act) {
  const p = profile();
  if (act === "trip") setTripDate();
  else if (act === "add") {
    const name = prompt("Name of the person to add:");
    if (!name || !name.trim()) return;
    const id = newId();
    profiles.push({ id, name: name.trim().slice(0, 30) });
    saveProfiles();
    switchProfile(id);
  } else if (act === "rename") {
    const name = prompt("New name:", p.name);
    if (!name || !name.trim()) return;
    p.name = name.trim().slice(0, 30); saveProfiles(); renderProfileButton(); route();
  } else if (act === "reset") {
    if (!confirm(`Reset all of ${p.name}'s practice progress, levels and open sessions? Saved phrases and settings are kept.`)) return;
    pstore.set("resetAt", Date.now());
    for (const k of ["stats", "progress", "activity", "sessions", "sayLog", "sayStats", "talk"]) pstore.set(k, {});
    pstore.set("warmup", null);
    location.reload();
  } else if (act === "delete") {
    if (!confirm(`Remove ${p.name} and all their progress from this device?` + (p.uid ? " (Their synced copy in the cloud is kept.)" : ""))) return;
    if (p.uid && window.TN.sync) await window.TN.sync.signOut().catch(() => {});
    Object.keys(localStorage).filter((k) => k.startsWith(`tn:p:${p.id}:`)).forEach((k) => localStorage.removeItem(k));
    profiles.splice(profiles.indexOf(p), 1); saveProfiles();
    switchProfile(profiles[0].id);
  } else if (act === "signin") {
    try { await window.TN.sync.signIn(); }
    catch (err) { alert("Sign-in didn't work: " + (err.code || err.message) + (window.navigator.standalone ? "\n\nOn iPhone, try signing in from Safari instead of the home-screen app." : "")); }
  } else if (act === "signout") {
    if (confirm(`Stop syncing ${p.name}? Progress stays on this device.`)) await window.TN.sync.signOut();
  } else if (act === "syncnow") {
    if (!navigator.onLine) { toast("You're offline. Changes will upload when you reconnect."); return; }
    await window.TN.sync?.syncNow();
    toast(window.TN.sync?.state === "synced" ? "Synced" : "Couldn't sync. Retrying automatically.");
  } else if (act === "people") openProfiles();
  else if (act === "photo") choosePhoto();
  else if (act === "photo-remove") {
    if (!confirm("Remove your profile photo?")) return;
    pstore.set("photo", null); renderProfileButton(); route(); toast("Photo removed");
  }
}

// ---------- Profile photo picker & cropper ----------
function choosePhoto() {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*";
  input.onchange = () => { if (input.files[0]) openCropper(input.files[0]); };
  input.click();
}

async function openCropper(file) {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.src = url;
  try { await img.decode(); } catch { URL.revokeObjectURL(url); toast("Couldn't open that image"); return; }

  const sh = $("#sheet");
  sh.innerHTML = `<div class="sheet cropper" role="dialog" aria-modal="true" aria-label="Crop profile photo">
    <div class="grab"></div>
    <h2>Profile photo</h2>
    <div class="cropwrap"><canvas id="cropCanvas" width="600" height="600"></canvas></div>
    <label class="zoom">${icon("minus")}<input type="range" id="cropZoom" min="1" max="4" step="0.01" value="1" aria-label="Zoom">${icon("plus")}</label>
    <p class="muted center">Drag to move · slide to zoom</p>
    <div class="rbtns">
      <button class="primary" data-crop="save">Use photo</button>
      <button class="secondary" data-crop="cancel">Cancel</button>
    </div>
  </div>`;
  sh.hidden = false;
  requestAnimationFrame(() => sh.classList.add("open"));

  const canvas = $("#cropCanvas"), ctx = canvas.getContext("2d"), S = canvas.width;
  const base = Math.max(S / img.naturalWidth, S / img.naturalHeight); // "cover" scale
  let zoom = 1, ox = 0, oy = 0;
  const clamp = () => {
    const s = base * zoom;
    const mx = Math.max(0, (img.naturalWidth * s - S) / 2), my = Math.max(0, (img.naturalHeight * s - S) / 2);
    ox = Math.min(mx, Math.max(-mx, ox)); oy = Math.min(my, Math.max(-my, oy));
  };
  const drawTo = (c, size) => {
    const k = size / S, s = base * zoom * k;
    const w = img.naturalWidth * s, h = img.naturalHeight * s;
    c.fillStyle = "#fff"; c.fillRect(0, 0, size, size);
    c.drawImage(img, (size - w) / 2 + ox * k, (size - h) / 2 + oy * k, w, h);
  };
  const draw = () => { clamp(); drawTo(ctx, S); };
  draw();

  let drag = null;
  canvas.onpointerdown = (e) => { drag = { x: e.clientX, y: e.clientY, ox, oy }; canvas.setPointerCapture(e.pointerId); };
  canvas.onpointermove = (e) => {
    if (!drag) return;
    const k = S / canvas.clientWidth;
    ox = drag.ox + (e.clientX - drag.x) * k; oy = drag.oy + (e.clientY - drag.y) * k; draw();
  };
  canvas.onpointerup = canvas.onpointercancel = () => { drag = null; };
  $("#cropZoom").oninput = (e) => { zoom = +e.target.value; draw(); };
  canvas.onwheel = (e) => {
    e.preventDefault();
    zoom = Math.min(4, Math.max(1, zoom * (e.deltaY < 0 ? 1.08 : 0.93)));
    $("#cropZoom").value = zoom; draw();
  };

  sh.onclick = (e) => {
    const act = e.target.closest("[data-crop]")?.dataset.crop;
    if (!act && e.target !== sh) return;
    if (act === "save") {
      const out = document.createElement("canvas");
      out.width = out.height = 256;
      drawTo(out.getContext("2d"), 256);
      pstore.set("photo", out.toDataURL("image/jpeg", 0.85));
      renderProfileButton();
      toast("Profile photo updated");
    }
    URL.revokeObjectURL(url);
    closeProfiles();
    route();
  };
}

function openProfiles() {
  const sh = $("#sheet");
  sh.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="Who's studying">
    <div class="grab"></div>
    <h2>Who's studying?</h2>
    <div class="plist">${profiles.map((x) => `
      <button class="prow ${x.id === activeId ? "on" : ""}" data-pid="${x.id}">
        ${avatarHtml(x)}
        <span class="pname">${esc(x.name)}<small>${plural(knownCount(x.id), "item")} known${x.uid ? " · ☁️ synced" : ""}</small></span>
        ${x.id === activeId ? icon("check", "check") : ""}
      </button>`).join("")}
    </div>
    <button class="addp" data-act="add">＋ Add a person</button>
    <div class="settings">
      <button data-act="go-settings"><span>${icon("gear")} Settings & sync</span>${icon("chevron")}</button>
    </div>
    <button class="primary" data-act="close">Done</button>
  </div>`;
  sh.hidden = false;
  requestAnimationFrame(() => sh.classList.add("open"));
  sh.onclick = (e) => {
    if (e.target === sh) { closeProfiles(); return; }
    const row = e.target.closest("[data-pid]");
    if (row) { if (row.dataset.pid !== activeId) switchProfile(row.dataset.pid); else closeProfiles(); return; }
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (act === "close") closeProfiles();
    else if (act === "go-settings") { closeProfiles(); location.hash = "#settings/profile"; }
    else if (act) profileAction(act);
  };
}

// ---------- Settings page ----------
const SETTINGS_TABS = [["display", "Display"], ["profile", "Profile"], ["about", "About"], ["share", "Share"]];

function renderSettings(tab) {
  if (!SETTINGS_TABS.some(([k]) => k === tab)) tab = "display";
  view.innerHTML = `
    <h1 class="title">Settings</h1>
    <nav class="seg-scroll">${SETTINGS_TABS.map(([k, label]) =>
      `<a href="#settings/${k}" class="segtab ${k === tab ? "on" : ""}">${label}</a>`).join("")}</nav>
    <div id="setBody"></div>`;
  const body = $("#setBody");
  ({ display: settingsDisplay, profile: settingsProfile, about: settingsAbout, share: settingsShare })[tab](body);
}

const segOpt = (key, opts) => `<div class="seg wide" role="radiogroup">${opts.map(([v, label, style]) =>
  `<button role="radio" aria-checked="${String(settings[key]) === String(v)}" data-key="${key}" data-val="${v}" class="${String(settings[key]) === String(v) ? "on" : ""}" ${style ? `style="${style}"` : ""}>${label}</button>`).join("")}</div>`;
const swOpt = (key, label) => `<label class="switch"><input type="checkbox" data-key="${key}" ${settings[key] ? "checked" : ""} aria-label="${esc(label)}"><span></span></label>`;
const srow = (label, desc, control, stack = false) =>
  `<div class="srow ${stack ? "stack" : ""}"><div class="slabel"><b>${label}</b>${desc ? `<small>${desc}</small>` : ""}</div>${control}</div>`;

function colorPicker(key, label) {
  const c = settings[key] || DEFAULT_SETTINGS[key];
  return `<div class="picker" data-picker="${key}" style="--h:${c.h}">
    <div class="chosen" style="--c:${hsl(c)}"><i></i>${esc(label)}</div>
    <label>Color<input type="range" class="hue" min="0" max="360" step="1" value="${c.h}" data-hsl="${key}:h" aria-label="${esc(label)}: hue" style="--thumb:${hsl({ h: c.h, l: 45 })}"></label>
    <label>Shade<input type="range" class="shade" min="22" max="56" step="1" value="${c.l}" data-hsl="${key}:l" aria-label="${esc(label)}: shade" style="--thumb:${hsl(c)}"></label>
  </div>`;
}

// Collapsible settings group: the header shows what's set, so you rarely need to open it.
const openGroups = new Set();
const sgroup = (id, ic, title, summary, inner) => `<details class="sgroup" data-group="${id}" ${openGroups.has(id) ? "open" : ""}>
  <summary><span class="sg-ic">${icon(ic)}</span><span class="sg-text"><b>${title}</b><small>${esc(summary.filter(Boolean).join(" · "))}</small></span><span class="sg-chev">${icon("chevron")}</span></summary>
  <div class="spanel">${inner}</div>
</details>`;

function settingsDisplay(body) {
  body.innerHTML = `
    <p class="muted setintro">Tap a section to open it.</p>
    ${sgroup("dino", "dino", "Dino mode", [settings.dino ? "On · roars, a running T-rex and dino words" : "Off"], `
      ${srow("Dino mode", "Dinosaur colors and icons, a roar and a running T-rex when you get things right, and a Dino tab in Learn. Only for this person; it syncs to their other devices", swOpt("dino", "Dino mode"))}
      ${settings.dino ? `<p class="muted pad">Change the roar and the celebration under Speaking practice, and the colors under Appearance.</p>` : ""}`)}
    ${sgroup("look", "palette", "Appearance", [{ system: "Auto theme", light: "Light theme", dark: "Dark theme" }[settings.theme],
      settings.accent === "custom" ? "Your color" : settings.accent === "dino" ? "Dino green" : ACCENTS[settings.accent]?.[0], { sm: "Small text", md: "Medium text", lg: "Large text", xl: "Extra-large text" }[settings.textSize]], `
      ${srow("Theme", "", segOpt("theme", [["system", "Auto"], ["light", "Light"], ["dark", "Dark"]]), true)}
      ${srow("Accent color", settings.accent === "custom" ? "Your color" : settings.accent === "dino" ? "Dino green" : esc(ACCENTS[settings.accent]?.[0] || ""), `<div class="swatches">${Object.entries(ACCENTS).map(([k, [name, c]]) =>
        `<button class="swatch ${settings.accent === k ? "on" : ""}" data-key="accent" data-val="${k}" style="--c:${c}" aria-label="${name}" title="${name}"></button>`).join("")}
        ${settings.dino ? `<button class="swatch ${settings.accent === "dino" ? "on" : ""}" data-key="accent" data-val="dino" style="--c:#2e7d32" aria-label="Dino green" title="Dino green"></button>` : ""}
        <button class="swatch rainbow ${settings.accent === "custom" ? "on" : ""}" data-key="accent" data-val="custom" aria-label="Pick your own color" title="Pick your own color"></button></div>
        ${settings.accent === "custom" ? colorPicker("customAccent", "Your color") : ""}`, true)}
      ${srow("Gradient", settings.gradient === "custom" ? "Your accent color into a second color" : GRADIENTS[settings.gradient] ? GRADIENTS[settings.gradient][0] : "Off: solid accent color", `<div class="swatches">
        <button class="swatch off ${!GRADIENTS[settings.gradient] && settings.gradient !== "custom" ? "on" : ""}" data-key="gradient" data-val="off" aria-label="No gradient" title="No gradient" style="--c:var(--muted)"></button>
        ${Object.entries(GRADIENTS).filter(([k]) => k !== "jungle" || settings.dino || settings.gradient === "jungle").map(([k, [name, a, b]]) => `<button class="swatch grad ${settings.gradient === k ? "on" : ""}" data-key="gradient" data-val="${k}" style="--a:${a};--b:${b}" aria-label="${name} gradient" title="${name}"></button>`).join("")}
        <button class="swatch rainbow ${settings.gradient === "custom" ? "on" : ""}" data-key="gradient" data-val="custom" aria-label="Make your own gradient" title="Make your own gradient"></button></div>
        ${settings.gradient === "custom" ? colorPicker("gradTo", "Gradient end color") : ""}
        <div class="grad-preview"><b>旅 Tabi Nihongo</b><span>Preview</span></div>`, true)}
      ${srow("Text size", "", segOpt("textSize", [["sm", "A", "font-size:.8rem"], ["md", "A", "font-size:.95rem"], ["lg", "A", "font-size:1.1rem"], ["xl", "A", "font-size:1.3rem"]]), true)}
      <div class="preview card"><div class="body"><div class="ja">ありがとうございます</div><div class="ro">arigatō gozaimasu</div><div class="en">Thank you</div></div></div>`)}
    ${sgroup("learn", "book", "Learning", [`Goal ${settings.dailyGoal} a day`, settings.romaji ? "Romaji on" : "Romaji off", settings.kanaHints ? "Kana readings on" : "Kana readings off"], `
      ${srow("Show romaji", "Latin-letter readings like “arigatō” in lists and the kana chart", swOpt("romaji", "Show romaji"))}
      ${srow("Show kana readings", "Hiragana above kanji words, e.g. 駅 → えき", swOpt("kanaHints", "Show kana readings"))}
      ${srow("Daily goal", "Answers per day", segOpt("dailyGoal", [[10, "10"], [20, "20"], [30, "30"], [50, "50"]]), true)}`)}
    ${sgroup("count", "plane", "Trip countdown", [getFlight() ? flightSummary() : "No flight set", settings.countdownLive ? (settings.countdownStyle === "hms" ? "Total h:m:s" : "Days + h:m:s") : "Days only"], `
      ${srow("Live countdown timer", getFlight()?.time ? "Count down to your flight on the Home screen, every second" : "Shows on Home once your flight is set. Add a departure time for an exact countdown.", swOpt("countdownLive", "Live countdown timer"))}
      ${settings.countdownLive ? srow("Show as", "", segOpt("countdownStyle", [["dhms", "Days + h:m:s"], ["hms", "Total h:m:s"]]), true) : ""}
      <div class="srow"><div class="slabel"><b>Flight departure</b><small>${esc(flightSummary())}</small></div><button class="secondary small" data-edit-flight>${getFlight() ? "Edit" : "Set"}</button></div>
      <p class="muted pad">Turn the timer off to just show the days left.</p>`)}
    ${sgroup("audio", "speaker", "Audio", [{ slow: "Slow speech", normal: "Normal speech", fast: "Fast speech" }[settings.speechRate], settings.autoplay ? "Auto-play on" : "Auto-play off"], `
      ${srow("Speech speed", "", `<div class="rowctl">${segOpt("speechRate", [["slow", "Slow"], ["normal", "Normal"], ["fast", "Fast"]])}
        <button class="iconbtn" data-test-voice aria-label="Test voice">${icon("speaker")}</button></div>`, true)}
      ${srow("Auto-play audio", "Speak the answer after each practice question", swOpt("autoplay", "Auto-play audio"))}
      ${srow("Then the key word, slowly", "After a phrase card, say its main word slowly, e.g. 駅はどこですか？ … えき", swOpt("keyWord", "Then the key word, slowly"))}
      ${canSpeak() ? "" : `<p class="muted pad">No Japanese voice found on this device. To hear audio, add a Japanese voice in your device's text-to-speech settings${/iPhone|iPad|Macintosh/.test(navigator.userAgent) ? " (iPhone: Settings → Accessibility → Spoken Content → Voices → Japanese)" : ""}.</p>`}
      ${/iPhone|iPad/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)) ? `<p class="muted pad">iPhone: if you hear nothing, check the volume and turn off the silent switch (older iPhones need it off for web sounds).</p>` : ""}`)}
    ${sgroup("speak", "mic", "Speaking practice", !window.Speech?.available() ? ["Not available in this browser"] : !settings.speaking ? ["Off"]
      : ["On", { trex: "T-rex", fireworks: "Fireworks", flame: "Flame", sparks: settings.dino ? "Prints" : "Sparks" }[settings.cheerAnim], settings.cheerSound === "off" ? "No sound" : window.Cheer?.SOUNDS[settings.cheerSound]?.[0]], `
      ${srow("Speaking practice", window.Speech?.available()
        ? "A mic button on cards, and “Say it” questions in Practice once you know an item. Uses your browser's speech recognition, which needs internet"
        : "Not available in this browser. Chrome, Edge and Safari support it", swOpt("speaking", "Speaking practice"))}
      ${settings.speaking && window.Speech?.available() ? srow("Pause before it stops listening", "Longer gives you time to think mid-phrase", segOpt("listenPause", [["1", "1 s"], ["1.5", "1.5 s"], ["2", "2 s"], ["2.5", "2.5 s"]]), true) + srow("When you say it right", "Tap one to preview", segOpt("cheerAnim", [...(settings.dino ? [["trex", "T-rex"]] : []), ["fireworks", "Fireworks"], ["flame", "Flame"], ["sparks", settings.dino ? "Prints" : "Sparks"]]), true) +
      srow("Sound", "", `<div class="chips wrap" role="radiogroup" aria-label="Success sound">${[["off", "Off"], ...Object.entries(window.Cheer?.SOUNDS || {}).filter(([, v]) => !v[2] || settings.dino).sort(([, a], [, b]) => (b[2] ? 1 : 0) - (a[2] ? 1 : 0)).map(([k, [n]]) => [k, n])].map(([k, n]) =>
        `<button class="chip ${settings.cheerSound === k ? "on" : ""}" role="radio" aria-checked="${settings.cheerSound === k}" data-key="cheerSound" data-val="${k}">${esc(n)}</button>`).join("")}</div>`, true) : ""}`)}
    <button class="linkbtn center" data-reset-display>Reset display settings</button>`;

  body.onclick = (e) => {
    const b = e.target.closest("button[data-key]");
    if (b) {
      const key = b.dataset.key;
      settings[key] = key === "dailyGoal" ? Number(b.dataset.val) : b.dataset.val;
      const at = b.getBoundingClientRect();
      saveSettings(); settingsDisplay(body);
      if (key === "cheerSound") window.Cheer?.sound();
      if (key === "cheerAnim") { const el = body.querySelector(`[data-key="cheerAnim"][data-val="${b.dataset.val}"]`) || { getBoundingClientRect: () => at }; window.Cheer?.animate(el); window.Cheer?.sound(); }
      if (key === "speechRate") speak("ありがとうございます");
      return;
    }
    if (e.target.closest("[data-test-voice]")) speak("ありがとうございます");
    if (e.target.closest("[data-edit-flight]")) openFlightEditor();
    if (e.target.closest("[data-reset-display]") && confirm("Reset all display settings to their defaults?")) {
      Object.assign(settings, DEFAULT_SETTINGS); saveSettings(); settingsDisplay(body); toast("Display settings reset");
    }
  };
  if (!body.dataset.groups) { // "toggle" doesn't bubble, so listen in the capture phase (once per page)
    body.dataset.groups = "1";
    body.addEventListener("toggle", (e) => {
      const g = e.target.closest?.(".sgroup"); if (!g || e.target !== g) return;
      g.open ? openGroups.add(g.dataset.group) : openGroups.delete(g.dataset.group);
    }, true);
  }
  // Color sliders update live while dragging and save when released.
  body.oninput = (e) => {
    const spec = e.target.dataset?.hsl;
    if (!spec) return;
    const [key, part] = spec.split(":");
    settings[key] = { ...(settings[key] || DEFAULT_SETTINGS[key]), [part]: Number(e.target.value) };
    const c = settings[key], pk = e.target.closest(".picker");
    pk.style.setProperty("--h", c.h);
    pk.querySelector(".chosen").style.setProperty("--c", hsl(c));
    pk.querySelector(".hue").style.setProperty("--thumb", hsl({ h: c.h, l: 45 }));
    pk.querySelector(".shade").style.setProperty("--thumb", hsl(c));
    applySettings();
  };
  body.onchange = (e) => {
    if (e.target.dataset?.hsl) { saveSettings(); return; }
    const key = e.target.dataset?.key;
    if (key === "dino") {
      setDino(e.target.checked); settingsDisplay(body); renderProfileButton();
      if (settings.dino) { toast("がおー！ Dino mode is on"); setTimeout(() => { window.Cheer?.animate(e.target, "trex"); window.Cheer?.sound(); }, 150); }
      else toast("Dino mode is off");
      return;
    }
    if (key) { settings[key] = e.target.checked; saveSettings(); if (["countdownLive", "speaking", "romaji", "kanaHints", "autoplay"].includes(key)) settingsDisplay(body); }
  };
}

function settingsProfile(body) {
  const p = profile();
  body.innerHTML = `
    <div class="spanel">
      <div class="pcard">
        <button class="avatar-edit" data-act="photo" aria-label="Change profile photo">${avatarHtml(p, "big")}<span class="cam">${icon("camera")}</span></button>
        <div><b>${esc(p.name)}</b><small>${plural(knownCount(p.id), "item")} known${p.uid ? " · ☁️ synced" : ""}</small></div>
      </div>
    </div>
    <div class="settings">
      <button data-act="photo"><span>Profile photo</span><b>${photoOf(p.id) ? "Change" : "Add"} ${icon("chevron")}</b></button>
      ${photoOf(p.id) ? `<button data-act="photo-remove"><span>Remove photo</span>${icon("chevron")}</button>` : ""}
      <button data-act="trip"><span>Flight departure</span><b>${esc(flightSummary())} ${icon("chevron")}</b></button>
      <button data-act="rename"><span>Name</span><b>${esc(p.name)} ${icon("chevron")}</b></button>
      <button data-act="people"><span>Switch or add a person</span><b>${plural(profiles.length, "person").replace("persons", "people")} ${icon("chevron")}</b></button>
    </div>
    ${window.FIREBASE_CONFIG ? `<h3 class="sec">Sync</h3>${syncSection()}` : ""}
    ${window.Team?.settingsHtml() || ""}
    <h3 class="sec">Data</h3>
    <div class="settings">
      <button data-act="reset"><span>Reset practice progress</span>${icon("chevron")}</button>
      ${profiles.length > 1 ? `<button data-act="delete" class="danger"><span>Remove ${esc(p.name)} from this device</span>${icon("chevron")}</button>` : ""}
    </div>`;
  body.onclick = (e) => {
    if (e.target.closest("[data-team]")) { window.Team.onSettingsClick(e, body, () => settingsProfile(body)); return; }
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (act) profileAction(act);
  };
  body.onsubmit = (e) => window.Team?.onSettingsSubmit(e, () => settingsProfile(body));
}

function settingsAbout(body) {
  const list = (label, items, cls) => items.length
    ? `<div class="chg ${cls}"><span class="chg-tag">${label}</span><ul>${items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : "";
  const release = (r, i) => `<details class="release" ${i === 0 ? "open" : ""}>
      <summary><span class="vbadge">v${esc(r.version)}</span><b>${esc(r.title)}</b><small>${esc(r.date)}</small></summary>
      <div class="rel-body">${list("Added", r.added, "add")}${list("Changed", r.changed, "chg-c")}${list("Removed", r.removed, "rem")}</div>
    </details>`;
  body.innerHTML = `
    <div class="about-hero">
      <div class="splash-logo small">旅</div>
      <h2>Tabi Nihongo</h2>
      <p class="about-sub">Travel Japanese</p>
      <p class="about-meta">Version ${esc(self.APP_VERSION)} · Created by <b>whathappened?</b></p>
    </div>
    <p class="about-desc">A pocket guide for getting by in Japan: read kana and signs, use survival phrases, and practice a little every day, with extra help for MagicCon Tokyo. Works offline once it's installed.</p>
    <h3 class="sec">What's new</h3>
    <div class="releases">${(self.CHANGELOG || []).map(release).join("")}</div>
    <h3 class="sec">Privacy</h3>
    <p class="fine">Your progress is stored on this device. If you sign in with Google, a copy is kept in the app's Firebase database so it can sync across your devices. Only you can read it. Nothing is sold or shared.</p>
    <p class="fine">Magic: The Gathering and MagicCon are trademarks of Wizards of the Coast. Tabi Nihongo is a fan-made study aid and is not affiliated with or endorsed by Wizards of the Coast. Event details may change; check the official MagicCon site.</p>`;
}

// ---------- Install ("Add to Home Screen") ----------
let installPrompt = null; // Chrome/Edge/Android: the browser's own install dialog
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installPrompt = e;
  if (location.hash === "" || location.hash === "#home") route();
});
window.addEventListener("appinstalled", () => { installPrompt = null; store.set("installTip", "done"); toast("Installed. Open it from your home screen."); route(); });
const isInstalled = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isPhone = () => matchMedia("(pointer: coarse)").matches;

function installSteps() {
  if (installPrompt) return `<button class="primary" data-install="go">${icon("download")} Install Tabi Nihongo</button>`;
  if (isIOS()) return `<ol class="isteps"><li>Tap the <b>Share</b> button ${icon("share")} in the browser bar</li><li>Scroll down and tap <b>Add to Home Screen</b></li><li>Tap <b>Add</b></li></ol>`;
  return `<ol class="isteps"><li>Open the browser menu <b>⋮</b></li><li>Tap <b>Install app</b> or <b>Add to Home screen</b></li></ol>`;
}
function installCard() {
  if (isInstalled() || store.get("installTip", null) || !(isPhone() || installPrompt)) return "";
  return `<div class="installcard">
    <div class="ic-top"><span class="ic-logo jp">旅</span><div><b>Add Tabi Nihongo to your home screen</b>
      <small>It opens full screen like an app and works offline in Japan.</small></div></div>
    ${installSteps()}
    <button class="linkbtn" data-install="dismiss">Not now</button>
  </div>`;
}
async function onInstallClick(act) {
  if (act === "dismiss") { store.set("installTip", "dismissed"); route(); toast("You can install it anytime from Settings → Share"); }
  else if (act === "go" && installPrompt) {
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice.catch(() => ({}));
    installPrompt = null;
    if (outcome === "accepted") store.set("installTip", "done");
    route();
  }
}
document.addEventListener("click", (e) => { const b = e.target.closest("[data-install]"); if (b) onInstallClick(b.dataset.install); });

function settingsShare(body) {
  body.innerHTML = `
    <div class="sharecard">
      <button class="qrbox" data-share="full" aria-label="Show QR code full screen"><img src="qr.svg" alt="QR code linking to Tabi Nihongo" width="220" height="220"></button>
      <b>Scan to open Tabi Nihongo</b>
      <p class="sub">Point a phone camera at the code. Tap it to show it full screen.</p>
      <div class="urlbox">${esc(APP_URL.replace("https://", "").replace(/\/$/, ""))}</div>
    </div>
    <div class="sbtns">
      ${navigator.share ? `<button class="primary" data-share="native">${icon("share")} Share…</button>` : ""}
      <button class="${navigator.share ? "secondary" : "primary"}" data-share="copy">${icon("copy")} Copy link</button>
      <button class="secondary" data-share="full">${icon("qr")} Show QR code full screen</button>
      <a class="secondary" href="qr.svg" download="tabi-nihongo-qr.svg">${icon("download")} Download QR code</a>
    </div>
    <h3 class="sec">Install on this device</h3>
    <div class="spanel pad">${isInstalled() ? `<p class="okline">${icon("check")} Installed. You're using the app version.</p>`
      : `<p class="muted" style="margin:0 0 10px">Add it to your home screen so it opens full screen and works offline.</p>${installSteps()}`}</div>`;
  body.onclick = async (e) => {
    const act = e.target.closest("[data-share]")?.dataset.share;
    if (act === "native") {
      navigator.share({ title: "Tabi Nihongo", text: "Learn travel Japanese for your trip with Tabi Nihongo:", url: APP_URL }).catch(() => {});
    } else if (act === "copy") {
      try { await navigator.clipboard.writeText(APP_URL); toast("Link copied"); }
      catch { prompt("Copy this link:", APP_URL); }
    } else if (act === "full") {
      const o = $("#overlay");
      o.innerHTML = `<img class="bigqr" src="qr.svg" alt="QR code linking to Tabi Nihongo">
        <div class="small"><b>Tabi Nihongo</b> · Travel Japanese</div>
        <div class="small">${esc(APP_URL.replace("https://", ""))}</div>
        <div class="hint">Tap anywhere to close</div>`;
      o.hidden = false;
      o.onclick = () => { o.hidden = true; };
    }
  };
}

function closeProfiles() {
  const sh = $("#sheet");
  sh.classList.remove("open");
  setTimeout(() => { sh.hidden = true; }, 200);
}

// Used by sync.js
window.TN = {
  pstore, store, profiles, profile, saveProfiles, SYNCED,
  get activeId() { return activeId; },
  sync: null,
  // Re-read synced data from storage (after a cloud pull) and redraw.
  refresh() {
    for (const k in stats) delete stats[k];
    Object.assign(stats, pstore.get("stats", {}));
    for (const k in activity) delete activity[k];
    Object.assign(activity, pstore.get("activity", {}));
    favs.clear(); pstore.get("favs", []).forEach((f) => favs.add(f));
    Object.assign(settings, DEFAULT_SETTINGS, pstore.get("settings", {}));
    applySettings();
    const lessonChanged = window.Practice?.reload();
    renderProfileButton();
    const typing = document.activeElement?.matches?.("input");
    const listening = !!document.querySelector(".mic.listening");
    // In a lesson, only redraw if another device moved this same lesson along.
    if (!typing && !listening && (!location.hash.startsWith("#s/") || lessonChanged)) route();
  },
  syncChanged() {
    renderProfileButton();
    if (!$("#sheet").hidden && $("#sheet .plist")) openProfiles(); // only redraw the people menu, never the photo cropper
    if (location.hash === "#settings/profile" && $("#sheet").hidden) route();
  },
};

// ---------- Router ----------
const view = $("#view");
const LEGACY = { kana: "learn/kana", phrases: "learn/phrases", signs: "learn/signs", mtg: "learn/mtg", quiz: "practice" };
const TABS = ["home", "practice", "learn", "explore", "saved"];
const EXPLORE_PAGES = ["explore", "show", "money", "trip"]; // pages opened from Explore light up its tab

function route() {
  window.closeShow?.();
  const [a = "home", b] = (location.hash.slice(1) || "home").split("/").map(safeDecode);
  if (LEGACY[a] && !b) { location.replace("#" + LEGACY[a]); return; }
  const tab = TABS.includes(a) ? a : a === "s" || ["talk", "ear", "warmup"].includes(a) ? "practice" : "home";
  if (a !== "s" && !(a === "practice" && b)) window.lastPage = location.hash || "#home"; // where "exit" returns to
  document.body.classList.toggle("focus", a === "s");
  document.querySelectorAll(".tabbar a").forEach((x) => x.classList.toggle("active", EXPLORE_PAGES.includes(a) ? x.dataset.tab === "explore" : !["settings", "progress", "help"].includes(a) && x.dataset.tab === tab));
  $("#settingsBtn").classList.toggle("on", a === "settings");
  view.classList.remove("enter"); void view.offsetWidth; view.classList.add("enter");
  requestAnimationFrame(() => view.querySelector(".seg-scroll .segtab.on")?.scrollIntoView({ inline: "center", block: "nearest" }));
  if (a === "practice") b ? window.Practice.openDeck(b) : window.Practice.renderPractice();
  else if (a === "s") window.Practice.renderSession(b);
  else if (a === "learn") renderLearn(b);
  else if (a === "saved") renderSaved();
  else if (a === "settings") renderSettings(b);
  else if (a === "show") window.renderShow(b);
  else if (a === "money") window.renderMoney();
  else if (a === "trip") window.renderTrip(b);
  else if (a === "progress") window.renderProgress();
  else if (a === "explore") renderExplore();
  else if (a === "help") window.renderHelp();
  else if (a === "talk") b ? window.Talk.renderTalk(b) : window.Talk.renderTalkList();
  else if (a === "ear") window.Talk.renderEar(b);
  else if (a === "warmup") window.Talk.renderWarmup();
  else if (a === "join") window.Team.openJoinLink(b);
  else renderHome();
}

function showSplash() {
  const sp = $("#splash");
  if (!sp) return;
  if (document.documentElement.classList.contains("nosplash")) { sp.remove(); return; }
  sessionStorage.setItem("tn:splashed", "1"); // once per app launch, not on in-app reloads
  const dismiss = () => {
    if (sp.classList.contains("out")) return;
    sp.classList.add("out");
    setTimeout(() => sp.remove(), 500);
  };
  sp.onclick = dismiss;
  setTimeout(dismiss, 1750);
}

function boot() {
  applySettings();
  showSplash();
  matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", applySettings);
  renderProfileButton();
  $("#profileBtn").onclick = openProfiles;
  window.addEventListener("hashchange", () => { route(); window.scrollTo(0, 0); });
  document.querySelectorAll(".tabbar a").forEach((a) => a.addEventListener("click", () => {
    if (location.hash === a.getAttribute("href")) { route(); window.scrollTo({ top: 0, behavior: "smooth" }); }
  }));
  view.addEventListener("click", (e) => {
    if (onCardClick(e)) return;
    const k = e.target.closest("[data-say]");
    if (k) { speak(k.dataset.say); return; }
    if (e.target.closest("[data-home=trip]")) setTripDate();
  });
  route();

  if ("serviceWorker" in navigator) {
    const hadController = !!navigator.serviceWorker.controller;
    let reloaded = false;
    // A new version took over: reload to use it (after any practice question in progress).
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadController || reloaded) return;
      reloaded = true;
      const go = () => { sessionStorage.setItem("tn:updatedFrom", self.APP_VERSION); location.reload(); };
      if (location.hash.startsWith("#s/")) window.addEventListener("hashchange", go, { once: true });
      else go();
    });
    // updateViaCache "none": always check the server for a new sw.js and version.js, never a cached copy.
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then((reg) => {
      const check = () => reg.update().catch(() => {});
      document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") check(); });
      setInterval(check, 30 * 60 * 1000);
    }).catch(() => {}));
    const from = sessionStorage.getItem("tn:updatedFrom");
    if (from) {
      sessionStorage.removeItem("tn:updatedFrom");
      if (from !== self.APP_VERSION) setTimeout(() => toast(`Updated to version ${self.APP_VERSION}`), 700);
    }
  }
}
document.addEventListener("DOMContentLoaded", boot);
