"use strict";

// ---------- Storage ----------
const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem("tn:" + key); return v == null ? fallback : JSON.parse(v); }
    catch { return fallback; }
  },
  set(key, val) { try { localStorage.setItem("tn:" + key, JSON.stringify(val)); } catch {} },
};

const ui = store.get("ui", { script: "hira", romaji: true, phraseCat: "Basics", signCat: "Doors & facilities", maskSigns: false });
ui.mtgCat = ui.mtgCat || "MagicCon Tokyo";
const guideOpen = {};
const favs = new Set(store.get("favs", []));
const stats = store.get("stats", {}); // id -> {c: correct, w: wrong}
const saveUi = () => store.set("ui", ui);

// ---------- Helpers ----------
const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const toKata = (s) => s.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));

// Text to hand the speech engine: drop blanks, arrows, and the kanji half of "一 いち".
function speakable(text) {
  let t = text.split(" → ")[0].replace(/[＿_]+/g, "");
  const m = t.match(/^\S+ ([ぁ-ゟ]+)$/);
  if (m) t = m[1];
  return t.replace(/ \/ /g, "、");
}

let jaVoice = null;
function pickVoice() {
  if (!("speechSynthesis" in window)) return;
  const voices = speechSynthesis.getVoices().filter((v) => /^ja/i.test(v.lang));
  jaVoice = voices.find((v) => /google|kyoko|otoya|nanami|natural/i.test(v.name)) || voices[0] || null;
}
if ("speechSynthesis" in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }

function speak(text) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(speakable(text));
  u.lang = "ja-JP";
  u.rate = 0.85;
  if (jaVoice) u.voice = jaVoice;
  speechSynthesis.speak(u);
}

function mastery(id) {
  const s = stats[id];
  if (!s) return 0;
  const score = s.c - s.w * 1.5;
  return score >= 5 ? 3 : score >= 2 ? 2 : s.c > 0 ? 1 : 0;
}

// ---------- Item pools ----------
const flatKana = (rows) => rows.flat().filter(Boolean);
const HIRA = [...flatKana(KANA_ROWS), ...flatKana(DAKUTEN_ROWS), ...flatKana(YOON_ROWS)];
const kanaItems = (script) => HIRA.map(([k, r]) => {
  const ch = script === "kata" ? toKata(k) : k;
  return { id: `${script}:${k}`, ja: ch, ro: r };
});
const phraseItems = () => Object.entries(PHRASES).flatMap(([cat, list]) =>
  list.map(([ja, ro, en, note]) => ({ id: "p:" + ja, cat, ja, ro, en, note })));
const signItems = () => Object.entries(SIGNS).flatMap(([cat, list]) =>
  list.map(([ja, ro, en, note]) => ({ id: "s:" + ja, cat, ja, ro, en, note })));
const ALL_PHRASES = phraseItems();
const ALL_SIGNS = signItems();
const ALL_MTG = Object.entries(MTG).flatMap(([cat, list]) =>
  list.map(([ja, ro, en, note]) => ({ id: "m:" + ja, cat, ja, ro, en, note })));

// ---------- Views ----------
const view = $("#view");

function renderKana() {
  const kata = ui.script === "kata";
  const conv = (k) => (kata ? toKata(k) : k);
  const cell = (pair) => {
    if (!pair) return `<div class="kcell empty"></div>`;
    const [k, r] = pair;
    const m = mastery(`${ui.script}:${k}`);
    return `<button class="kcell" data-say="${esc(conv(k))}">
      ${m ? `<i class="dot m${m}"></i>` : ""}
      <div class="k">${conv(k)}</div><div class="r">${r}</div></button>`;
  };
  const grid = (rows, cls = "") => `<div class="kgrid ${cls}">${rows.flat().map(cell).join("")}</div>`;

  view.innerHTML = `
    <h2>${kata ? "Katakana カタカナ" : "Hiragana ひらがな"}</h2>
    <p class="sub">${kata
      ? "Used for foreign words: menus, brand names, and words like トイレ (toilet) and コーヒー (coffee)."
      : "The basic Japanese alphabet. Learn this first. Tap any character to hear it."}</p>
    <div class="toolbar">
      <div class="seg">
        <button data-script="hira" class="${!kata ? "on" : ""}">ひらがな</button>
        <button data-script="kata" class="${kata ? "on" : ""}">カタカナ</button>
      </div>
      <label class="toggle"><input type="checkbox" id="romajiToggle" ${ui.romaji ? "checked" : ""}> Romaji</label>
    </div>
    <div class="${ui.romaji ? "" : "hide-romaji"}">
      ${grid(KANA_ROWS)}
      <h3>Voiced sounds (dakuten ゛ and handakuten ゜)</h3>
      ${grid(DAKUTEN_ROWS)}
      <h3>Combinations (small ゃ ゅ ょ)</h3>
      ${grid(YOON_ROWS, "three")}
    </div>
    <div class="tip">
      <b>${conv("っ")}</b> A small tsu doubles the next consonant: ${kata ? "チケット" : "きって"} = ${kata ? "chiketto" : "kitte"}.<br>
      ${kata ? "<b>ー</b> A dash makes the vowel long: コーヒー = kōhī (coffee).<br>" : "<b>は</b> is read “wa” when used as a particle, and <b>を</b> is read “o”.<br>"}
      The colored dots show what you know from quizzes: <span style="color:#e0a100">●</span> learning, <span style="color:#8bbf3f">●</span> getting it, <span style="color:var(--good)">●</span> mastered.
    </div>`;

  view.querySelectorAll("[data-script]").forEach((b) => b.onclick = () => { ui.script = b.dataset.script; saveUi(); renderKana(); });
  $("#romajiToggle").onchange = (e) => { ui.romaji = e.target.checked; saveUi(); renderKana(); };
}

function phraseCard(p, { showCat = false, sign = false } = {}) {
  return `<div class="card ${sign ? "sign" : ""} ${sign && ui.maskSigns ? "masked" : ""}" data-id="${esc(p.id)}">
    <div class="body">
      ${showCat ? `<div class="cat">${esc(p.cat)}</div>` : ""}
      <div class="ja">${esc(p.ja)}</div>
      <div class="ro">${esc(p.ro)}</div>
      <div class="en">${esc(p.en)}</div>
      ${p.note ? `<div class="note">${esc(p.note)}</div>` : ""}
    </div>
    <div class="actions">
      <button class="iconbtn" data-act="say" aria-label="Play audio">🔊</button>
      ${sign ? "" : `<button class="iconbtn ${favs.has(p.id) ? "fav-on" : ""}" data-act="fav" aria-label="Favorite">${favs.has(p.id) ? "★" : "☆"}</button>
      <button class="iconbtn" data-act="show" aria-label="Show full screen">⤢</button>`}
    </div>
  </div>`;
}

function matches(item, q) {
  q = q.toLowerCase();
  return [item.ja, item.ro, item.en, item.note || ""].some((f) => f.toLowerCase().includes(q))
    || item.ro.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().includes(q);
}

function bindCards(items) {
  const byId = new Map(items.map((i) => [i.id, i]));
  view.querySelectorAll(".card").forEach((card) => {
    const item = byId.get(card.dataset.id);
    card.addEventListener("click", (e) => {
      const act = e.target.closest("[data-act]")?.dataset.act;
      if (act === "say") speak(item.ja);
      else if (act === "fav") {
        favs.has(item.id) ? favs.delete(item.id) : favs.add(item.id);
        store.set("favs", [...favs]);
        const b = e.target.closest("button");
        b.classList.toggle("fav-on", favs.has(item.id));
        b.textContent = favs.has(item.id) ? "★" : "☆";
      } else if (act === "show") showBig(item);
      else if (card.classList.contains("masked")) card.classList.toggle("reveal");
    });
  });
}

function renderList({ title, sub, items, cats, catKey, sign, extraTools = "" }) {
  const q = view.dataset.q || "";
  const cat = ui[catKey];
  let shown;
  if (q) shown = items.filter((i) => matches(i, q));
  else if (cat === "★ Saved") shown = items.filter((i) => favs.has(i.id));
  else shown = items.filter((i) => i.cat === cat);

  view.innerHTML = `
    <h2>${title}</h2>
    <p class="sub">${sub}</p>
    <input class="search" type="search" placeholder="Search English, romaji or Japanese…" value="${esc(q)}" id="search">
    <div class="chips">${cats.map((c) => `<button class="chip ${!q && c === cat ? "on" : ""}" data-cat="${esc(c)}">${esc(c)}</button>`).join("")}</div>
    ${extraTools}
    ${!q && GUIDES[cat] ? guideHtml(cat) : ""}
    <div class="list">${shown.length ? shown.map((p) => phraseCard(p, { showCat: !!q || cat === "★ Saved", sign })).join("")
      : `<div class="empty-msg">${cat === "★ Saved" && !q ? "Tap ☆ on a phrase to save it here." : "Nothing found."}</div>`}</div>`;

  bindCards(items);
  const g = view.querySelector("details.guide");
  if (g) g.ontoggle = () => { guideOpen[cat] = g.open; };
  view.querySelectorAll("[data-cat]").forEach((b) => b.onclick = () => {
    ui[catKey] = b.dataset.cat; saveUi(); view.dataset.q = ""; route();
  });
  const s = $("#search");
  s.oninput = () => {
    view.dataset.q = s.value; const pos = s.selectionStart; route();
    const s2 = $("#search"); s2.focus(); s2.setSelectionRange(pos, pos);
  };
}

function guideHtml(cat) {
  const g = GUIDES[cat];
  const open = cat in guideOpen ? guideOpen[cat] : !!g.open;
  return `<details class="guide" ${open ? "open" : ""}><summary>📖 ${esc(g.title)}</summary><div class="guide-body">${g.html}</div></details>`;
}

function renderPhrases() {
  renderList({
    title: "Phrases",
    sub: "Tap 🔊 to hear it, or ⤢ to show it full screen to staff.",
    items: [...ALL_PHRASES, ...ALL_MTG], cats: ["★ Saved", ...Object.keys(PHRASES)], catKey: "phraseCat",
  });
}

function renderMtg() {
  renderList({
    title: "MagicCon & Magic",
    sub: "Getting to the con, playing and trading with Japanese players, and card terms.",
    items: ALL_MTG, cats: Object.keys(MTG), catKey: "mtgCat",
  });
}

function renderSigns() {
  renderList({
    title: "Signs & menus",
    sub: "Kanji you'll see at stations, in shops and on menus.",
    items: ALL_SIGNS, cats: Object.keys(SIGNS), catKey: "signCat", sign: true,
    extraTools: `<div class="toolbar"><label class="toggle"><input type="checkbox" id="mask" ${ui.maskSigns ? "checked" : ""}> Hide meanings to test yourself (tap a card to reveal)</label></div>`,
  });
  $("#mask").onchange = (e) => { ui.maskSigns = e.target.checked; saveUi(); renderSigns(); };
}

function showBig(item) {
  const o = $("#overlay");
  o.innerHTML = `<div class="big">${esc(item.ja.split(" → ")[0])}</div>
    <div class="small">${esc(item.en)}</div>
    <div class="hint">Tap anywhere to close</div>`;
  o.hidden = false;
  o.onclick = () => { o.hidden = true; };
}

// ---------- Quiz ----------
const MODES = {
  hira: { name: "Hiragana", icon: "あ", desc: "Kana → sound", pool: () => kanaItems("hira"), kind: "kana" },
  kata: { name: "Katakana", icon: "ア", desc: "Kana → sound", pool: () => kanaItems("kata"), kind: "kana" },
  signs: { name: "Signs", icon: "出口", desc: "Kanji → meaning", pool: () => ALL_SIGNS, kind: "sign" },
  mtg: { name: "Magic terms", icon: "飛行", desc: "Japanese → meaning", pool: () => ALL_MTG.filter((p) => p.cat === "Card terms"), kind: "sign" },
  phrases: { name: "Phrases", icon: "💬", desc: "English → Japanese", pool: () => ALL_PHRASES.filter((p) => p.cat !== "Numbers"), kind: "phrase" },
  listen: { name: "Listening", icon: "🔊", desc: "Hear it → meaning", pool: () => ALL_PHRASES, kind: "listen" },
};

let quiz = null;

function pickWeighted(pool, avoidId) {
  const weights = pool.map((it) => {
    if (it.id === avoidId) return 0;
    const s = stats[it.id] || { c: 0, w: 0 };
    return (s.w * 2 + 1) / (s.c + 1) + (s.c + s.w === 0 ? 0.6 : 0.05);
  });
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) { r -= weights[i]; if (r <= 0) return pool[i]; }
  return pool[pool.length - 1];
}

function modeProgress(key) {
  const pool = MODES[key].pool();
  const known = pool.filter((it) => mastery(it.id) >= 2).length;
  return { known, total: pool.length };
}

function renderQuizHome() {
  quiz = null;
  view.innerHTML = `
    <h2>Quiz</h2>
    <p class="sub">Things you miss come back more often. Your progress is saved on this device.</p>
    <div class="modes">${Object.entries(MODES).map(([key, m]) => {
      const { known, total } = modeProgress(key);
      return `<button class="mode" data-mode="${key}">
        <span class="big">${m.icon}</span><span class="t">${m.name}</span>
        <span class="d">${m.desc} · ${known}/${total} known</span>
        <div class="bar"><i style="width:${(known / total) * 100}%"></i></div></button>`;
    }).join("")}</div>
    <button class="reset" id="reset">Reset all progress</button>`;
  view.querySelectorAll("[data-mode]").forEach((b) => b.onclick = () => startQuiz(b.dataset.mode));
  $("#reset").onclick = () => {
    if (confirm("Reset all quiz progress?")) { for (const k in stats) delete stats[k]; store.set("stats", stats); renderQuizHome(); }
  };
}

function startQuiz(mode) {
  quiz = { mode, right: 0, total: 0, last: null };
  nextQuestion();
}

function nextQuestion() {
  const m = MODES[quiz.mode];
  const pool = m.pool();
  const item = pickWeighted(pool, quiz.last);
  quiz.last = item.id;

  const answerOf = (it) => (m.kind === "kana" ? it.ro : m.kind === "phrase" ? it.ja : it.en);
  const correct = answerOf(item);
  const distract = shuffle(pool.filter((it) => answerOf(it) !== correct))
    .map(answerOf).filter((v, i, a) => a.indexOf(v) === i).slice(0, 3);
  const options = shuffle([correct, ...distract]);

  let promptHtml;
  if (m.kind === "kana") promptHtml = `<div class="q">${item.ja}</div><div class="ask">How is this read?</div>`;
  else if (m.kind === "sign") promptHtml = `<div class="q ${item.ja.length > 3 ? "mid" : ""}">${esc(item.ja)}</div><div class="ask">What does this sign mean?</div>`;
  else if (m.kind === "phrase") promptHtml = `<div class="q mid" style="font-family:inherit">${esc(item.en)}</div><div class="ask">How do you say this?</div>`;
  else promptHtml = `<button class="iconbtn" id="replay" style="width:72px;height:72px;font-size:2rem">🔊</button><div class="ask">Tap to listen again. What does it mean?</div>`;

  view.innerHTML = `
    <div class="qhead"><button id="back">‹ All quizzes</button><span class="score">${m.name} · ${quiz.right}/${quiz.total}</span></div>
    <div class="prompt">${promptHtml}</div>
    <div class="opts">${options.map((o) => `<button class="opt ${m.kind === "phrase" ? "jpopt" : ""}">${esc(o)}</button>`).join("")}</div>
    <div class="feedback" id="fb"></div>`;

  $("#back").onclick = renderQuizHome;
  if (m.kind === "listen") { speak(item.ja); $("#replay").onclick = () => speak(item.ja); }

  view.querySelectorAll(".opt").forEach((btn, i) => btn.onclick = () => {
    if (view.querySelector(".opt.right")) return; // already answered
    const ok = options[i] === correct;
    const s = stats[item.id] || (stats[item.id] = { c: 0, w: 0 });
    ok ? s.c++ : s.w++;
    store.set("stats", stats);
    quiz.total++; if (ok) quiz.right++;
    view.querySelectorAll(".opt").forEach((b, j) => {
      if (options[j] === correct) b.classList.add("right");
      else if (j === i) b.classList.add("wrong");
    });
    if (m.kind !== "listen") speak(item.ja);
    $(".score").textContent = `${m.name} · ${quiz.right}/${quiz.total}`;
    const detail = m.kind === "kana" ? "" : `<div class="card" style="margin-bottom:10px"><div class="body">
      <div class="ja">${esc(item.ja)}</div><div class="ro">${esc(item.ro)}</div><div class="en">${esc(item.en)}</div></div></div>`;
    $("#fb").innerHTML = `${detail}<button class="next" id="next">${ok ? "Correct! Next ›" : "Next ›"}</button>`;
    $("#next").onclick = nextQuestion;
    $("#next").focus({ preventScroll: true });
  });
}

// ---------- Trip countdown ----------
function renderCountdown() {
  const el = $("#countdown");
  const date = store.get("tripDate", null);
  if (!date) { el.innerHTML = `<button class="countdown">✈︎ Set trip date</button>`; }
  else {
    const days = Math.ceil((new Date(date + "T00:00:00") - new Date()) / 86400000);
    const label = days > 1 ? `${days} days to Japan` : days === 1 ? "Tomorrow! 🎌" : days === 0 ? "Today! 🎌" : "楽しんで! Enjoy!";
    el.innerHTML = `<button class="countdown">✈︎ ${label}</button>`;
  }
  el.firstChild.onclick = () => {
    const v = prompt("Trip start date (YYYY-MM-DD):", date || "2027-05-13");
    if (v === null) return;
    if (/^\d{4}-\d{2}-\d{2}$/.test(v.trim())) store.set("tripDate", v.trim());
    else if (v.trim() === "") store.set("tripDate", null);
    renderCountdown();
  };
}

// ---------- Router ----------
const ROUTES = { kana: renderKana, phrases: renderPhrases, signs: renderSigns, mtg: renderMtg, quiz: () => (quiz ? null : renderQuizHome()) };

function route() {
  const tab = (location.hash.slice(1) || "kana");
  const fn = ROUTES[tab] || renderKana;
  document.querySelectorAll(".tabbar a").forEach((a) => a.classList.toggle("active", a.dataset.tab === tab));
  fn();
}

window.addEventListener("hashchange", () => { view.dataset.q = ""; quiz = null; route(); window.scrollTo(0, 0); });
document.querySelectorAll(".tabbar a").forEach((a) => a.addEventListener("click", () => {
  if (location.hash === a.getAttribute("href")) { view.dataset.q = ""; quiz = null; route(); window.scrollTo(0, 0); }
}));
view.addEventListener("click", (e) => {
  const k = e.target.closest("[data-say]");
  if (k) speak(k.dataset.say);
});

renderCountdown();
route();

if ("serviceWorker" in navigator) {
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (hadController && !reloaded) { reloaded = true; location.reload(); } // pick up a new version
  });
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}
