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
const SYNCED = ["favs", "stats", "tripDate", "sessions", "progress", "activity"];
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
  phraseCat: "Basics", wordCat: "Essentials", signCat: "Doors & facilities", mtgCat: "MagicCon Tokyo", maskSigns: false,
}, pstore.get("ui", {}));
const saveUi = () => pstore.set("ui", ui);
const favs = new Set(pstore.get("favs", []));
const stats = pstore.get("stats", {});       // itemId -> {c: correct, w: wrong}
const activity = pstore.get("activity", {}); // "YYYY-MM-DD" -> answers that day
const guideOpen = {};
const DAILY_GOAL = 20;

// ---------- Helpers ----------
const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const toKata = (s) => s.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

const ICON_PATHS = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/>',
  practice: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  bookmark: '<path d="M6 3h12v18l-6-4.5L6 21z"/>',
  speaker: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
  expand: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  check: '<path d="M5 12.5 10 17 19 7"/>',
  flame: '<path d="M12 22c4 0 7-3 7-7 0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-3 2-5 5-5 8 0 4 3 7 7 7z"/>',
  plane: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
  more: '<circle cx="5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="19" cy="12" r="1.3" fill="currentColor"/>',
  play: '<path d="M7 4v16l13-8z"/>',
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
const REFERENCE = [...ALL_WORDS, ...ALL_PHRASES, ...ALL_SIGNS, ...ALL_MTG];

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
let jaVoice = null;
function pickVoice() {
  const voices = speechSynthesis.getVoices().filter((v) => /^ja/i.test(v.lang));
  jaVoice = voices.find((v) => /google|kyoko|otoya|nanami|natural/i.test(v.name)) || voices[0] || null;
}
if ("speechSynthesis" in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
const canSpeak = () => "speechSynthesis" in window && !!jaVoice;

function speakable(text) {
  let t = String(text).split(" → ")[0].replace(/[＿_◯]+/g, "");
  const m = t.match(/^\S+ ([ぁ-ゟ]+)$/); // "一 いち" -> "いち"
  if (m) t = m[1];
  return t.replace(/ \/ /g, "、");
}
function speak(text) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(speakable(text));
  u.lang = "ja-JP"; u.rate = 0.85;
  if (jaVoice) u.voice = jaVoice;
  speechSynthesis.speak(u);
}
const speakItem = (it) => speak(it.kana ? it.kana.split(" / ")[0] : it.ja);

// ---------- Shared UI ----------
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
  if (act === "say") speakItem(it);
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
function tripLabel() {
  const date = pstore.get("tripDate", null);
  if (!date) return "Set your trip date";
  const days = Math.ceil((new Date(date + "T00:00:00") - new Date()) / 86400000);
  return days > 1 ? `${days} days to Japan` : days === 1 ? "Japan tomorrow!" : days === 0 ? "Japan today!" : "楽しんで! Enjoy Japan";
}
function setTripDate() {
  const date = pstore.get("tripDate", null);
  const v = prompt("Trip start date (YYYY-MM-DD):", date || "2027-05-13");
  if (v === null) return;
  if (/^\d{4}-\d{2}-\d{2}$/.test(v.trim())) pstore.set("tripDate", v.trim());
  else if (v.trim() === "") pstore.set("tripDate", null);
  else { toast("Use the format 2027-05-13"); return; }
  route();
}

function phraseOfTheDay() {
  const pool = ALL_PHRASES.filter((p) => p.cat !== "Numbers" && !p.ja.includes("＿"));
  const d = new Date(); const n = d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate();
  return pool[(n * 7919) % pool.length];
}

const TILES = [
  ["#practice", "practice", "Practice", "Levels, situations, drills"],
  ["#learn/phrases", "book", "Phrasebook", "Say it, or show it"],
  ["#learn/kana", "あ", "Kana", "Hiragana & katakana"],
  ["#learn/signs", "出", "Signs & menus", "Read what you see"],
  ["#learn/words", "語", "Common words", `${ALL_WORDS.length} everyday words`],
  ["#learn/mtg", "🃏", "MagicCon", "Tokyo · May 14–16"],
];

function renderHome() {
  const p = profile();
  const today = activity[dayKey()] || 0;
  const st = streak();
  const known = Object.keys(stats).filter((id) => mastery(id) >= 2).length;
  const ph = phraseOfTheDay();
  const next = window.Practice?.nextLevel();
  const open = window.Practice?.openSessions() || [];
  const nextOpen = next && window.Practice.openFor(next.id);

  view.innerHTML = `
    <section class="hero">
      <div class="hero-top">
        <div>
          <div class="hello"><span class="jp">${greeting()}</span>, ${esc(p.name)}</div>
          <button class="trip" data-home="trip">${icon("plane")} ${esc(tripLabel())}</button>
        </div>
        ${ring(today / DAILY_GOAL, `${today}<small>/${DAILY_GOAL}</small>`, 64)}
      </div>
      <div class="hero-stats">
        <div>${icon("flame")}<b>${st}</b> day streak</div>
        <div>${icon("check")}<b>${known}</b> known</div>
        <div>${icon("practice")}<b>${today >= DAILY_GOAL ? "Goal met!" : DAILY_GOAL - today}</b>${today >= DAILY_GOAL ? "" : " to goal"}</div>
      </div>
    </section>

    <label class="searchbox">${icon("search")}
      <input id="gsearch" type="search" placeholder="Search phrases, words, signs…" autocomplete="off">
    </label>
    <div id="homeBody">
      ${open.length ? `<h3 class="sec">Continue</h3><div class="hscroll">${open.map(window.Practice.continueCard).join("")}</div>` : ""}
      ${next ? `<h3 class="sec">Up next</h3>
        <a class="upnext" href="#practice/${next.id}">
          <span class="upicon jp">${esc(next.icon)}</span>
          <span class="uptext"><small>Level ${next.n} · ${esc(next.stage)}</small><b>${esc(next.title)}</b>
            <span>${nextOpen ? `Resume · ${nextOpen.i} of ${nextOpen.qs.length} done` : esc(next.sub)}</span></span>
          <span class="upgo">${icon("play")}</span>
        </a>` : ""}
      <h3 class="sec">Explore</h3>
      <div class="tiles">${TILES.map(([href, ic, t, d]) => `
        <a class="tile" href="${href}">
          <span class="tic">${ICON_PATHS[ic] ? icon(ic) : `<span class="jp">${ic}</span>`}</span>
          <b>${t}</b><small>${d}</small>
        </a>`).join("")}
      </div>
      <h3 class="sec">Phrase of the day</h3>
      <div class="list">${itemCard(ph, { showCat: true })}</div>
    </div>`;

  const body = $("#homeBody");
  const home = body.innerHTML;
  $("#gsearch").oninput = (e) => {
    const q = e.target.value;
    if (!q.trim()) { body.innerHTML = home; return; }
    const hits = REFERENCE.filter((it) => matches(it, q)).slice(0, 40);
    body.innerHTML = `<div class="list">${hits.length ? hits.map((it) => itemCard(it, { showCat: true })).join("")
      : `<div class="empty-msg">Nothing found for “${esc(q)}”.</div>`}</div>`;
  };
}

// ---------- Learn ----------
const LEARN_TABS = [["kana", "Kana"], ["phrases", "Phrases"], ["words", "Words"], ["signs", "Signs"], ["mtg", "MagicCon"]];

function renderLearn(section) {
  if (!LEARN_TABS.some(([k]) => k === section)) section = ui.learn;
  ui.learn = section; saveUi();
  view.innerHTML = `
    <h1 class="title">Learn</h1>
    <nav class="seg-scroll">${LEARN_TABS.map(([k, label]) =>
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
      <label class="switch"><input type="checkbox" id="romajiToggle" ${ui.romaji ? "checked" : ""}><span></span> Romaji</label>
    </div>
    <p class="sub">${kata
      ? "Used for foreign words: menus, brands, and words like トイレ (toilet) and コーヒー (coffee)."
      : "The basic Japanese alphabet. Learn this first."} Tap a character to hear it. <b>${knownIn(list)}/${list.length}</b> known.</p>
    <div class="${ui.romaji ? "" : "hide-romaji"}">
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
  $("#romajiToggle").onchange = (e) => { ui.romaji = e.target.checked; saveUi(); renderKana(body); };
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

function renderProfileButton() {
  const p = profile();
  const b = $("#profileBtn");
  b.textContent = initial(p.name);
  b.style.background = avatarColor(p.id);
  b.setAttribute("aria-label", `${p.name}: switch person and settings`);
  b.classList.toggle("synced", !!p.uid);
}

function syncSection() {
  if (!window.FIREBASE_CONFIG) return "";
  const sync = window.TN.sync;
  const p = profile();
  if (!sync) return `<div class="syncbox muted">☁️ Sync is loading, or unavailable while offline.</div>`;
  if (sync.user) return `<div class="syncbox">☁️ <b>${esc(p.name)}</b> is synced as ${esc(sync.user.email || "Google account")}.
    <button class="linkbtn" data-act="signout">Sign out</button></div>`;
  return `<div class="syncbox">
    <button class="google" data-act="signin">Sign in with Google to sync</button>
    <p class="muted">Keeps ${esc(p.name)}'s progress and open practice sessions the same on all your devices. Optional; everything works without it.</p></div>`;
}

function openProfiles() {
  const sh = $("#sheet");
  const p = profile();
  sh.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="People and settings">
    <div class="grab"></div>
    <h2>Who's studying?</h2>
    <div class="plist">${profiles.map((x) => `
      <button class="prow ${x.id === activeId ? "on" : ""}" data-pid="${x.id}">
        <span class="avatar" style="background:${avatarColor(x.id)}">${esc(initial(x.name))}</span>
        <span class="pname">${esc(x.name)}<small>${plural(knownCount(x.id), "item")} known${x.uid ? " · ☁️ synced" : ""}</small></span>
        ${x.id === activeId ? icon("check", "check") : ""}
      </button>`).join("")}
    </div>
    <button class="addp" data-act="add">＋ Add a person</button>
    ${syncSection()}
    <h3 class="sec">Settings for ${esc(p.name)}</h3>
    <div class="settings">
      <button data-act="trip"><span>Trip date</span><b>${esc(pstore.get("tripDate", null) || "Not set")}</b></button>
      <button data-act="rename"><span>Rename</span><b>${esc(p.name)}</b></button>
      <button data-act="reset"><span>Reset practice progress</span><b></b></button>
      ${profiles.length > 1 ? `<button data-act="delete" class="danger"><span>Remove ${esc(p.name)} from this device</span><b></b></button>` : ""}
    </div>
    <button class="primary" data-act="close">Done</button>
  </div>`;
  sh.hidden = false;
  requestAnimationFrame(() => sh.classList.add("open"));
  sh.onclick = async (e) => {
    if (e.target === sh) { closeProfiles(); return; }
    const row = e.target.closest("[data-pid]");
    if (row) { if (row.dataset.pid !== activeId) switchProfile(row.dataset.pid); else closeProfiles(); return; }
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (act === "close") closeProfiles();
    else if (act === "trip") { setTripDate(); openProfiles(); }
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
      p.name = name.trim().slice(0, 30); saveProfiles(); renderProfileButton(); openProfiles(); route();
    } else if (act === "reset") {
      if (!confirm(`Reset all of ${p.name}'s practice progress, levels and open sessions? Saved phrases are kept.`)) return;
      pstore.set("resetAt", Date.now());
      for (const k of ["stats", "progress", "activity", "sessions"]) pstore.set(k, {});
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
    window.Practice?.reload();
    renderProfileButton();
    const typing = document.activeElement?.matches?.("input");
    if (!typing && !location.hash.startsWith("#s/")) route();
  },
  syncChanged() {
    renderProfileButton();
    if (!$("#sheet").hidden) openProfiles();
  },
};

// ---------- Router ----------
const view = $("#view");
const LEGACY = { kana: "learn/kana", phrases: "learn/phrases", signs: "learn/signs", mtg: "learn/mtg", quiz: "practice" };
const TABS = ["home", "practice", "learn", "saved"];

function route() {
  const [a = "home", b] = (location.hash.slice(1) || "home").split("/").map(decodeURIComponent);
  if (LEGACY[a] && !b) { location.replace("#" + LEGACY[a]); return; }
  const tab = TABS.includes(a) ? a : a === "s" ? "practice" : "home";
  if (a !== "s" && !(a === "practice" && b)) window.lastPage = location.hash || "#home"; // where "exit" returns to
  document.body.classList.toggle("focus", a === "s");
  document.querySelectorAll(".tabbar a").forEach((x) => x.classList.toggle("active", x.dataset.tab === tab));
  view.classList.remove("enter"); void view.offsetWidth; view.classList.add("enter");
  if (a === "practice") b ? window.Practice.openDeck(b) : window.Practice.renderPractice();
  else if (a === "s") window.Practice.renderSession(b);
  else if (a === "learn") renderLearn(b);
  else if (a === "saved") renderSaved();
  else renderHome();
}

function boot() {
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
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (hadController && !reloaded) { reloaded = true; location.reload(); } // pick up a new version
    });
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
}
document.addEventListener("DOMContentLoaded", boot);
