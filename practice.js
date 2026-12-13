"use strict";
// Practice: a leveled path, situation packs, common words and drills.
// Each deck can have one open session; sessions save after every answer
// (and sync with the profile), so several can be in progress at once.
(() => {
  const SESSION_LEN = 10;
  const PASS = 0.7;        // score needed to pass a path level
  const MAX_RETRIES = 4;   // missed items that come back at the end of a session
  const KEEP_DONE_DAYS = 30;

  // ---------- Decks ----------
  const cat = (list, ...cats) => () => list.filter((i) => cats.includes(i.cat));
  const kanaG = (script, ...groups) => () => (script === "kata" ? KANA_KATA : KANA_HIRA).filter((k) => groups.includes(k.group));
  const join = (...fns) => () => fns.flatMap((f) => f());

  const STAGES = [
    { name: "Survival basics", floor: 0, levels: [
      { id: "L1", icon: "はい", title: "First words", sub: "Yes, no, this, where", items: cat(ALL_WORDS, "Essentials") },
      { id: "L2", icon: "礼", title: "Greetings & manners", sub: "Hello, thank you, excuse me", items: cat(ALL_PHRASES, "Basics") },
      { id: "L3", icon: "食", title: "Food & drink", sub: "Water, beer, rice, delicious", items: cat(ALL_WORDS, "Food & drink") },
      { id: "L4", icon: "駅", title: "Places", sub: "Station, toilet, hotel", items: cat(ALL_WORDS, "Places") },
      { id: "L5", icon: "円", title: "Numbers & prices", sub: "Count and pay", items: cat(ALL_PHRASES, "Numbers") },
    ] },
    { name: "Reading kana", floor: 0, levels: [
      { id: "L6", icon: "あ", title: "Hiragana 1", sub: "あ か さ た な rows", items: kanaG("hira", "base1") },
      { id: "L7", icon: "は", title: "Hiragana 2", sub: "は ま や ら わ rows", items: kanaG("hira", "base2") },
      { id: "L8", icon: "が", title: "Hiragana 3", sub: "Voiced sounds and combinations", items: kanaG("hira", "daku", "yoon") },
      { id: "L9", icon: "ア", title: "Katakana 1", sub: "ア カ サ タ ナ rows", items: kanaG("kata", "base1") },
      { id: "L10", icon: "ハ", title: "Katakana 2", sub: "The rest, plus voiced sounds", items: kanaG("kata", "base2", "daku") },
    ] },
    { name: "Getting by", floor: 1, levels: [
      { id: "L11", icon: "出", title: "Essential signs", sub: "Entrance, exit, restrooms", items: cat(ALL_SIGNS, "Doors & facilities") },
      { id: "L12", icon: "右", title: "Directions & time", sub: "Left, right, today", items: cat(ALL_WORDS, "Directions & time") },
      { id: "L13", icon: "大", title: "Describing things", sub: "Big, cheap, hot", items: cat(ALL_WORDS, "Describing things") },
      { id: "L14", icon: "注", title: "Ordering food", sub: "Restaurant phrases", items: cat(ALL_PHRASES, "Restaurant") },
      { id: "L15", icon: "線", title: "Riding trains", sub: "Platforms, transfers, exits", items: cat(ALL_PHRASES, "Trains & subway") },
    ] },
    { name: "Confident traveler", floor: 2, levels: [
      { id: "L16", icon: "改", title: "Station signs", sub: "Read the station like a local", items: cat(ALL_SIGNS, "Stations & trains") },
      { id: "L17", icon: "買", title: "Shopping", sub: "Prices, sizes, tax-free", items: join(cat(ALL_PHRASES, "Shopping"), cat(ALL_SIGNS, "Shops & restaurants")) },
      { id: "L18", icon: "麺", title: "Reading menus", sub: "Meat, fish, noodles", items: cat(ALL_SIGNS, "Food & menus") },
      { id: "L19", icon: "救", title: "Emergencies & warnings", sub: "Help, hospital, danger", items: join(cat(ALL_PHRASES, "Emergency"), cat(ALL_SIGNS, "Warnings")) },
      { id: "L20", icon: "極", title: "Final review", sub: "Everything, at the hardest level", items: () => [...ALL_WORDS, ...ALL_PHRASES, ...ALL_SIGNS], floor: 3 },
    ] },
  ];
  const PATH = STAGES.flatMap((st) => st.levels.map((l) => Object.assign(l, { stage: st.name, floor: l.floor ?? st.floor, path: true })));
  PATH.forEach((l, i) => { l.n = i + 1; });

  const SITUATIONS = [
    { id: "sit-restaurant", icon: "🍜", title: "At a restaurant", items: join(cat(ALL_PHRASES, "Restaurant"), cat(ALL_WORDS, "Food & drink"), cat(ALL_SIGNS, "Food & menus")) },
    { id: "sit-trains", icon: "🚇", title: "Trains & subway", items: join(cat(ALL_PHRASES, "Trains & subway"), cat(ALL_SIGNS, "Stations & trains")) },
    { id: "sit-shopping", icon: "🛍️", title: "Shopping", items: join(cat(ALL_PHRASES, "Shopping"), cat(ALL_SIGNS, "Shops & restaurants")) },
    { id: "sit-hotel", icon: "🏨", title: "At the hotel", items: join(cat(ALL_PHRASES, "Hotel"), cat(ALL_SIGNS, "Doors & facilities")) },
    { id: "sit-directions", icon: "🧭", title: "Finding your way", items: join(cat(ALL_PHRASES, "Getting around"), cat(ALL_WORDS, "Directions & time", "Places")) },
    { id: "sit-emergency", icon: "🆘", title: "Emergencies", items: join(cat(ALL_PHRASES, "Emergency"), cat(ALL_SIGNS, "Warnings")) },
    { id: "sit-friends", icon: "😎", title: "Chatting with friends", items: cat(ALL_SLANG, "Reactions", "Chatting with friends", "Feelings") },
    { id: "sit-gamer", icon: "🎮", title: "Gamer & con slang", items: cat(ALL_SLANG, "Gamer & con slang") },
    { id: "sit-makuhari", icon: "🚃", title: "Getting to MagicCon", items: cat(ALL_MTG, "Getting there") },
    { id: "sit-con", icon: "🎟️", title: "MagicCon: at the con", items: cat(ALL_MTG, "MagicCon Tokyo") },
    { id: "sit-table", icon: "🃏", title: "MagicCon: at the table", items: cat(ALL_MTG, "At the table") },
    { id: "sit-cards", icon: "✨", title: "Magic card terms", items: cat(ALL_MTG, "Card terms") },
    { id: "sit-trading", icon: "🤝", title: "Trading & card shops", items: cat(ALL_MTG, "Trading & shops") },
  ];

  const WORD_ICONS = { "Essentials": "何", "Food & drink": "食", "Places": "駅", "Directions & time": "右", "Describing things": "大" };
  const COMMON = [
    ...Object.keys(WORDS).map((c) => ({ id: "w-" + c.toLowerCase().replace(/[^a-z]+/g, "-"), icon: WORD_ICONS[c] || "語", title: c, items: cat(ALL_WORDS, c) })),
    { id: "w-all", icon: "語", title: "All common words", items: () => ALL_WORDS },
  ];

  // ---------- Spaced review ----------
  // Each item sits in a box. A miss sends it back to box 0 (see it again tomorrow);
  // answering it correctly when it's due moves it up: 1 → 3 → 7 → 14 → 30 → 60 days.
  const INTERVALS = [1, 3, 7, 14, 30, 60];
  const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return dayKey(d); };
  // Items missed before spaced review existed count as due.
  const isDue = (s, today) => (s.due ? s.due <= today : s.w > 0);
  // hard: right, but only after a struggle (a speaking answer that took more than one try, or a
  // "close" from a card's mic). It doesn't move up a box, and comes back a box sooner.
  function schedule(st, ok, hard = false) {
    const today = dayKey();
    if (ok && hard) { st.b = Math.max(0, (st.b || 1) - 1); st.due = addDays(INTERVALS[st.b]); st.t = Date.now(); return; }
    if (!ok) { st.b = 0; st.due = addDays(INTERVALS[0]); }
    else if (!st.due) { st.b = 1; st.due = addDays(INTERVALS[1]); }
    else if (st.due <= today) { st.b = Math.min((st.b || 0) + 1, INTERVALS.length - 1); st.due = addDays(INTERVALS[st.b]); }
    else return; // practiced early: keep the schedule
    st.t = Date.now();
  }
  function dueItems() {
    const today = dayKey();
    return Object.entries(stats).filter(([id, s]) => ITEMS.has(id) && isDue(s, today))
      .sort((a, b) => (a[1].due || "").localeCompare(b[1].due || "") || itemScore(a[0]) - itemScore(b[0]))
      .map(([id]) => ITEMS.get(id));
  }
  const dueCount = () => dueItems().length;
  // Speaking on a card, outside a practice session: "good" counts like a right answer,
  // "hard" brings the item back sooner (only if that's sooner than it was due).
  function sayResult(it, level) {
    if (!it) return;
    const st = stats[it.id] || (stats[it.id] = { c: 0, w: 0 });
    if (level === "good") { st.c++; schedule(st, true); }
    else if (level === "miss") { st.w++; schedule(st, false); }
    else {
      const before = st.due;
      const trial = { ...st }; schedule(trial, true, true);
      if (!before || trial.due < before) Object.assign(st, { b: trial.b, due: trial.due, t: trial.t });
    }
    pstore.set("stats", stats);
  }
  function nextReview() {
    const today = dayKey();
    const days = Object.values(stats).map((s) => s.due).filter((d) => d && d > today).sort();
    return days.length ? { day: days[0], count: days.filter((d) => d === days[0]).length } : null;
  }
  const reviewItems = dueItems;
  const DRILLS = [
    { id: "d-hira", icon: "あ", title: "Hiragana", sub: "All 104 characters", items: () => KANA_HIRA },
    { id: "d-kata", icon: "ア", title: "Katakana", sub: "All 104 characters", items: () => KANA_KATA },
    { id: "d-signs", icon: "出", title: "Signs & menus", sub: "Every sign in the app", items: () => ALL_SIGNS },
    { id: "d-listen", icon: "🔊", title: "Listening", sub: "Hear it, pick the meaning", items: () => [...ALL_WORDS, ...ALL_SLANG, ...ALL_PHRASES.filter((p) => p.cat !== "Numbers")], type: "listen" },
    { id: "d-review", icon: "↺", title: "Due for review", items: reviewItems },
    { id: "d-kanji", icon: "入", title: "Kanji for signs", sub: "What does it mean?", items: () => ALL_KANJI },
    { id: "d-kanji-dir", icon: "口", title: "Kanji: exits & directions", items: () => cat(ALL_KANJI, "Entrances & directions")() },
    { id: "d-kanji-rules", icon: "禁", title: "Kanji: rules & warnings", items: () => cat(ALL_KANJI, "Rules & warnings")() },
    { id: "d-kanji-station", icon: "駅", title: "Kanji: stations & shops", items: () => [...cat(ALL_KANJI, "Stations & transport")(), ...cat(ALL_KANJI, "Shops & places")()] },
    { id: "d-numbers", icon: "数", title: "Numbers mix", sub: "Prices, people, times, cards", items: () => NUMBERS.all },
    { id: "d-num-prices", icon: "円", title: "Prices", sub: "Hear and read yen", items: () => NUMBERS.prices },
    { id: "d-num-people", icon: "人", title: "People & things", sub: "ひとり, ふたり, ひとつ…", items: () => [...NUMBERS.people, ...NUMBERS.things] },
    { id: "d-num-times", icon: "時", title: "Times", sub: "Hours and minutes", items: () => NUMBERS.times },
    { id: "d-num-cards", icon: "枚", title: "Cards & platforms", sub: "〜枚 and 〜番線", items: () => NUMBERS.cards },
    { id: "d-dino", icon: "恐", title: "Dinosaurs", sub: "Dino words & phrases", items: () => ALL_DINO, dino: true },
  ];

  const DECKS = {};
  [...PATH, ...SITUATIONS, ...COMMON, ...DRILLS].forEach((d) => { d.floor = d.floor || 0; DECKS[d.id] = d; });

  // ---------- State ----------
  let S = pstore.get("sessions", {});
  let progress = pstore.get("progress", {});
  const saveSessions = () => pstore.set("sessions", S);
  // After a sync, update sessions in place: the lesson on screen keeps a reference to its session
  // object, so replacing S would leave it saving answers into an object nothing reads any more.
  // Returns true if the session in the current lesson (#s/<id>) changed.
  function reload() {
    const fresh = pstore.get("sessions", {});
    const curId = location.hash.startsWith("#s/") ? safeDecode(location.hash.slice(3)) : null;
    const before = curId && S[curId] ? JSON.stringify(S[curId]) : null;
    for (const id of Object.keys(S)) if (!fresh[id]) delete S[id];
    for (const [id, v] of Object.entries(fresh)) {
      if (!S[id]) { S[id] = v; continue; }
      for (const k of Object.keys(S[id])) if (!(k in v)) delete S[id][k];
      Object.assign(S[id], v);
    }
    progress = pstore.get("progress", {});
    return !!curId && before !== (S[curId] ? JSON.stringify(S[curId]) : null);
  }
  (function prune() {
    const cutoff = Date.now() - KEEP_DONE_DAYS * 86400000;
    let changed = false;
    for (const [id, s] of Object.entries(S)) if (s.status !== "open" && s.updatedAt < cutoff) { delete S[id]; changed = true; }
    if (changed) saveSessions();
  })();

  const openSessions = () => Object.values(S).filter((s) => s.status === "open" && DECKS[s.deck]).sort((a, b) => b.updatedAt - a.updatedAt);
  const openFor = (deckId) => openSessions().find((s) => s.deck === deckId);
  const passed = (id) => !!progress[id]?.passed;
  const unlocked = (lvl) => lvl.n === 1 || passed(PATH[lvl.n - 2].id);
  const nextLevel = () => PATH.find((l) => !passed(l.id)) || null;
  const stars = (score) => (score >= 0.95 ? 3 : score >= PASS ? 2 : score >= 0.4 ? 1 : 0);
  const starsHtml = (n, cls = "") => `<span class="stars ${cls}">${[1, 2, 3].map((i) => `<i class="${i <= n ? "on" : ""}">★</i>`).join("")}</span>`;

  // ---------- Questions ----------
  // Difficulty comes from how well you know the item, never below the deck's floor:
  // 0 choose meaning (with reading hints) → 1 choose meaning → 2 English to Japanese → 3 listening → 4 type romaji
  const TYPES = ["recog", "recog", "reverse", "listen", "type"];
  const typable = (it) => it.kind !== "kanji" && !/[/_＿]/.test(it.ro) && canon(it.ro).length <= 18;

  const SAY_SHARE = 0.3;
  const sayOk = (it) => settings.speaking && !!window.Speech?.available() && Speech.speakable(it);
  // Swap a "say it" question for a multiple-choice one (no mic here, or you can't talk right now).
  function unSay(s, idx) {
    const q = s.qs[idx], it = ITEMS.get(q.id), deck = DECKS[s.deck];
    s.qs[idx] = Object.assign(makeQ(it, deck, deck.items(), "reverse"), { retry: q.retry, diff: q.diff });
  }

  function optionField(it, type) {
    if (type === "recog") return it.kind === "kana" ? "ro" : "en";
    if (type === "reverse") return "ja";
    return it.kind === "kana" ? "ja" : "en"; // listen
  }

  function distractors(it, field, pool, diff) {
    const sameKind = [...ITEMS.values()].filter((x) => x.kind === it.kind && (it.kind !== "kana" || x.script === it.script));
    const sameCat = sameKind.filter((x) => x.cat === it.cat);
    // Harder questions use look-alike options from the same category.
    const sources = diff >= 2 ? [shuffle(sameCat), shuffle(pool), shuffle(sameKind)] : [shuffle(pool), shuffle(sameKind)];
    const out = [];
    for (const src of sources) for (const x of src) {
      const v = x[field];
      if (out.length >= 3) return out;
      if (x.id !== it.id && v && v !== it[field] && !out.includes(v)) out.push(v);
    }
    return out;
  }

  function makeQ(it, deck, pool, forced) {
    const diff = Math.min(4, Math.max(itemLevel(it.id), deck.floor));
    let type = forced || deck.type || TYPES[diff];
    if (type === "listen" && (!canSpeak() || it.kind === "kanji")) type = "reverse"; // a lone kanji has several readings
    if (type === "type" && !typable(it)) type = "reverse";
    // Once you know an item, sometimes ask you to say it out loud.
    if (!forced && !deck.type && diff >= 2 && sayOk(it) && Math.random() < SAY_SHARE) type = "say";
    const q = { id: it.id, type, diff, hint: !forced && diff === 0 };
    if (type === "type") q.answer = it.ro;
    else if (type === "say") q.answer = it.ja;
    else {
      const f = optionField(it, type);
      q.answer = it[f];
      q.options = shuffle([it[f], ...distractors(it, f, pool, diff)]);
    }
    return q;
  }

  // Pick items: new and weak ones first, with some randomness.
  function pickItems(pool, n) {
    const scored = pool.map((it) => {
      const s = stats[it.id];
      const w = !s ? 2 : (s.w * 2 + 1) / (s.c + 1);
      return { it, k: Math.random() * (w + 0.3) };
    });
    return scored.sort((a, b) => b.k - a.k).slice(0, n).map((x) => x.it);
  }

  function createSession(deck) {
    const pool = deck.items().filter(Boolean);
    if (pool.length < (deck.id === "d-review" ? 1 : 2)) return null;
    // Review takes the most overdue items first; other decks mix new and weak items.
    const picked = deck.id === "d-review" ? pool.slice(0, SESSION_LEN) : pickItems(pool, Math.min(SESSION_LEN, pool.length));
    const qs = picked.map((it) => makeQ(it, deck, pool));
    qs.sort((a, b) => a.diff - b.diff); // ramp up within the session
    const now = Date.now();
    const s = { id: newId(), deck: deck.id, qs, i: 0, res: [], retries: 0, status: "open", createdAt: now, updatedAt: now };
    S[s.id] = s;
    saveSessions();
    return s;
  }

  // Romaji comparison that forgives spelling systems and long vowels.
  function canon(s) {
    return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z]/g, "")
      .replace(/sy/g, "sh").replace(/ty/g, "ch").replace(/zy|jy/g, "j")
      .replace(/si/g, "shi").replace(/ti/g, "chi").replace(/tu/g, "tsu").replace(/hu/g, "fu").replace(/zi|di/g, "ji").replace(/du/g, "zu")
      .replace(/shhi/g, "shi").replace(/chhi/g, "chi").replace(/tssu/g, "tsu")
      .replace(/nn/g, "n").replace(/wo/g, "o").replace(/ou/g, "o").replace(/([aeiou])\1+/g, "$1");
  }
  const romajiMatch = (given, answer) => !!given && canon(given) === canon(answer);

  // ---------- Session player ----------
  const PRAISE = ["Nice!", "Correct!", "すごい!", "Perfect!", "Great!", "That's it!"];

  function promptHtml(q, it) {
    const say = `<button class="psay" data-p="say" aria-label="Play audio">${icon("speaker")}</button>`;
    if (q.type === "listen") return `<button class="plisten" data-p="say" aria-label="Play again">${icon("speaker")}</button>
      <p class="ask">What did you hear?</p><button class="linkbtn" data-p="reveal">Can't play audio? Show the text</button>
      <div class="reveal jp" hidden>${esc(it.ja)}</div>`;
    if (it.kind === "kana") {
      if (q.type === "reverse") return `<p class="ask">Which character is</p><div class="pen">${esc(it.ro)}</div>`;
      if (q.type === "type") return `<div class="pbig jp">${esc(it.ja)}</div><p class="ask">Type how it's read</p>`;
      return `<div class="pbig jp">${esc(it.ja)}</div><p class="ask">How is this read?</p>`;
    }
    if (q.type === "say") return `<p class="ask">Say this in Japanese</p><div class="pen">“${esc(it.en)}”</div>
      <button class="linkbtn" data-p="hint">Show the Japanese</button>
      <div class="reveal jp" hidden>${esc(it.ja)}${it.kana ? `<small>${esc(it.kana)}</small>` : ""}<small>${esc(it.ro)}</small></div>`;
    if (q.type === "reverse") return `<p class="ask">How do you say</p><div class="pen">“${esc(it.en)}”</div>`;
    if (q.type === "type") return `<p class="ask">Type this in Japanese (romaji)</p><div class="pen">“${esc(it.en)}”</div>
      ${it.kind === "sign" || it.kind === "word" ? `<div class="phint jp">${esc(it.ja)}</div>` : ""}`;
    const hint = q.hint ? `${it.kana ? `<div class="pkana jp">${esc(it.kana)}</div>` : ""}<div class="pro">${esc(it.ro)}</div>`
      : q.diff <= 1 && it.kana ? `<div class="pkana jp">${esc(it.kana)}</div>` : "";
    return `<div class="pja jp ${it.ja.length > 8 ? "long" : ""}">${esc(it.ja)}</div>${hint}${say}<p class="ask">What does this mean?</p>`;
  }

  function optsHtml(q, it, r) {
    if (q.type === "say") {
      if (r) return `<div class="heard ${r.ok ? "good" : "bad"}">${r.given ? `<span>Heard: <span class="jp">${esc(r.given)}</span></span>` : "<span>Skipped</span>"}</div>`;
      return `<div class="speakbox">
          <button class="psay" data-p="say" aria-label="Hear it">${icon("speaker")}</button>
          <button class="mic" data-p="mic" aria-label="Start speaking">${icon("mic")}</button>
          <button class="psay" data-p="shadow" aria-label="Hear it, then say it">${icon("repeat")}</button>
        </div>
        <div class="heard" id="heard" aria-live="polite">Tap the mic and say it</div>`;
    }
    if (q.type === "type") {
      return `<input id="tin" class="tin ${r ? (r.ok ? "right" : "wrong") : ""}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"
        placeholder="Type romaji…" value="${esc(r?.given || "")}" ${r ? "disabled" : ""} enterkeyhint="done">`;
    }
    const jp = optionField(it, q.type) === "ja";
    return q.options.map((o, i) => {
      let cls = "";
      if (r) cls = o === q.answer ? "right" : o === r.given ? "wrong" : "dim";
      return `<button class="opt ${jp ? "jp" : ""} ${cls}" data-opt="${i}" ${r ? "disabled" : ""}><kbd>${i + 1}</kbd><span>${esc(o)}</span></button>`;
    }).join("");
  }

  function feedbackHtml(it, r) {
    const praise = settings.dino ? DINO_PRAISE : PRAISE;
    const head = r.ok ? praise[Math.floor(Math.random() * praise.length)] : r.given ? "Not quite" : "Here's the answer";
    return `<div class="fb">
        <div class="fbhead">${icon(r.ok ? "check" : "close")}<b>${head}</b></div>
        <div class="fbitem"><span class="jp">${esc(it.ja)}</span>${it.kana ? ` <span class="jp muted">${esc(it.kana)}</span>` : ""}
          <button class="psay small" data-p="say" aria-label="Play audio">${icon("speaker")}</button>
          <div>${esc(it.ro)}${it.kind !== "kana" ? ` · ${esc(it.en)}` : ""}</div></div>
      </div>
      <button class="primary" data-p="next">Continue</button>`;
  }

  function renderSession(id) {
    const s = S[id];
    if (!s) { location.replace("#practice"); return; }
    if (s.status === "done") { renderResults(s); return; }
    if (s.status !== "open") { location.replace("#practice"); return; }
    if (s.i >= s.qs.length) { finish(s); return; }
    const deck = DECKS[s.deck];
    const q = s.qs[s.i];
    const it = ITEMS.get(q.id);
    if (!deck || !it) { s.i++; saveSessions(); renderSession(id); return; }
    if (q.type === "say" && !s.res[s.i] && (!sayOk(it) || s.noSay)) { unSay(s, s.i); saveSessions(); renderSession(id); return; }
    const r = s.res[s.i];
    const total = s.qs.length;

    view.innerHTML = `<div class="player">
      <header class="ptop">
        <button class="pclose" data-p="exit" aria-label="Save and exit">${icon("close")}</button>
        <div class="pbar"><i style="width:${((s.i + (r ? 1 : 0)) / total) * 100}%"></i></div>
        <span class="pcount">${s.i + 1}/${total}</span>
      </header>
      <div class="pdeck">${esc(deck.title)}${q.retry ? ` · <span class="retry">Try again</span>` : ""}</div>
      <section class="pq">${promptHtml(q, it)}</section>
      <section class="popts ${q.type === "type" ? "typed" : ""}">${optsHtml(q, it, r)}</section>
      <footer class="pfoot ${r ? (r.ok ? "good" : "bad") : ""}">${r ? feedbackHtml(it, r)
        : q.type === "say" ? `<button class="skip" data-p="notalk">Can't talk now</button><button class="skip" data-p="dunno">I don't know</button>`
        : q.type === "type" ? `<button class="primary" data-p="check">Check</button><button class="skip" data-p="dunno">I don't know</button>`
          : `<button class="skip" data-p="dunno">I don't know</button>`}</footer>
    </div>`;

    const player = $(".player");
    player.onclick = (e) => {
      const opt = e.target.closest("[data-opt]");
      if (opt && !r) { answer(s, q.options[+opt.dataset.opt]); return; }
      const p = e.target.closest("[data-p]")?.dataset.p;
      if (p === "say") { if (q.type === "say" && !r) q.heard = true; speakItem(it); }
      else if (p === "reveal" || p === "hint") { const el = $(".reveal"); el.hidden = false; e.target.remove(); if (p === "hint") q.hinted = true; }
      else if (p === "mic") listenFor(s, q, it);
      else if (p === "shadow") listenFor(s, q, it, true);
      else if (p === "notalk") { // no more speaking questions this session
        Speech.stop(); s.noSay = true;
        s.qs.forEach((x, i) => { if (i >= s.i && x.type === "say") unSay(s, i); });
        saveSessions(); renderSession(s.id); toast("No speaking questions for the rest of this session");
      }
      else if (p === "check") answer(s, $("#tin").value.trim() || null);
      else if (p === "dunno") { window.Speech?.stop(); answer(s, null); }
      else if (p === "next") { s.i++; s.updatedAt = Date.now(); saveSessions(); renderSession(s.id); }
      else if (p === "exit") { window.Speech?.stop(); exitSession(s); }
    };
    const tin = $("#tin");
    if (tin && !r) { tin.focus(); tin.onkeydown = (e) => { if (e.key === "Enter" && tin.value.trim()) answer(s, tin.value.trim()); }; }
    if (!r && q.type === "listen") setTimeout(() => speakItem(it), 250);
    if (r) $("[data-p=next]")?.focus({ preventScroll: true });
  }

  // Speaking: up to 3 tries. "Close" or a miss lets you try again; the third miss counts as wrong.
  async function listenFor(s, q, it, shadowing = false) {
    const mic = $(".player .mic"), heard = $("#heard");
    if (!shadowing && mic.classList.contains("listening")) { Speech.finish(); return; }
    if (!(await Speech.ensureConsent())) return;
    const ui = {
      onSpeaking: () => { mic.classList.remove("listening"); heard.className = "heard"; heard.textContent = "Listen…"; },
      onStart: () => { mic.classList.add("listening"); heard.className = "heard"; heard.textContent = "Listening…"; },
      onInterim: (t) => { heard.textContent = t; },
      onDone: (alts) => {
        mic.classList.remove("listening");
        const cur = s.qs[s.i]; // may be a fresh copy if a sync landed while listening
        if (!cur || cur.id !== q.id || cur.type !== "say" || s.res[s.i]) return;
        q = cur;
        const res = Speech.score(it, alts);
        q.tries = (q.tries || 0) + 1;
        // Right after more than one try, or after hearing it first, counts as right but shaky.
        if (res.score >= Speech.PASS) { answer(s, res.heard, true, q.tries > 1 || q.heard); window.Cheer?.play($(".popts .heard")); return; }
        if (q.tries >= 3) { answer(s, res.heard, false); return; }
        const [cls, html] = Speech.resultHtml(res, ` · ${3 - q.tries} ${q.tries === 2 ? "try" : "tries"} left`);
        heard.className = "heard " + cls;
        heard.innerHTML = html;
      },
      onError: (m) => { mic.classList.remove("listening"); heard.className = "heard bad"; heard.textContent = m; },
      accept: (alts) => Speech.score(it, alts).score >= Speech.PASS,
    };
    if (shadowing) { q.heard = true; Speech.shadow(it, ui); return; }
    window.speechSynthesis?.cancel();
    Speech.listen(ui);
  }

  function answer(s, given, okOverride, hard = false) {
    const deck = DECKS[s.deck];
    const q = s.qs[s.i];
    const it = ITEMS.get(q.id);
    const ok = okOverride ?? (q.type === "type" ? romajiMatch(given, q.answer) : given === q.answer);
    s.res[s.i] = { ok, given };
    const st = stats[it.id] || (stats[it.id] = { c: 0, w: 0 });
    ok ? st.c++ : st.w++;
    if (!q.retry) schedule(st, ok, hard); // second chances in the same session don't move the schedule
    pstore.set("stats", stats);
    const day = dayKey();
    const before = activity[day] || 0;
    activity[day] = before + 1;
    pstore.set("activity", activity);
    window.Progress?.logKnown();
    // Missed items come back at the end, as an easier question.
    if (!ok && s.retries < MAX_RETRIES) {
      s.retries++;
      s.qs.push(Object.assign(makeQ(it, deck, deck.items(), "recog"), { retry: true }));
    }
    s.updatedAt = Date.now();
    saveSessions();
    navigator.vibrate?.(ok ? 12 : [40, 60, 40]);
    if (settings.autoplay && (q.type !== "listen" || !ok)) speakItem(it);
    renderSession(s.id);
    if (ok && q.type !== "say") Celebrate.burstFrom(document.querySelector(".opt.right") || document.querySelector(".pfoot .fbhead .i"));
    if (before < settings.dailyGoal && before + 1 >= settings.dailyGoal) setTimeout(Celebrate.celebrateGoal, ok ? 250 : 0);
  }

  function exitSession(s) {
    s.updatedAt = Date.now(); saveSessions();
    location.hash = window.lastPage || "#practice";
    setTimeout(() => toast("Saved. Pick up where you left off anytime."), 50);
  }

  function finish(s) {
    const firsts = s.qs.map((q, i) => ({ q, r: s.res[i] })).filter((x) => !x.q.retry);
    const correct = firsts.filter((x) => x.r?.ok).length;
    const score = firsts.length ? correct / firsts.length : 0;
    const missed = [...new Set(firsts.filter((x) => !x.r?.ok).map((x) => x.q.id))];
    const deck = DECKS[s.deck];
    const p = progress[s.deck] || { best: 0, plays: 0, passed: false };
    const wasPassed = p.passed;
    p.best = Math.max(p.best, score); p.plays++; p.passed = p.passed || score >= PASS; p.lastAt = Date.now();
    progress[s.deck] = p;
    pstore.set("progress", progress);
    s.status = "done";
    s.result = { score, correct, total: firsts.length, missed, unlocked: deck?.path && !wasPassed && p.passed };
    s.qs = []; s.res = [];
    s.updatedAt = Date.now();
    saveSessions();
    renderResults(s);
  }

  function renderResults(s) {
    document.body.classList.add("focus");
    const deck = DECKS[s.deck];
    const { score, correct, total, missed, unlocked: justUnlocked } = s.result;
    const n = stars(score);
    const next = deck?.path ? PATH[deck.n] : null;
    const msg = score === 1 ? "Perfect score!" : score >= PASS ? (settings.dino ? "Roar-some work!" : "Great work!") : score >= 0.4 ? "Good effort, keep going" : "Practice makes perfect";
    view.innerHTML = `<div class="results">
      ${ring(score, `${Math.round(score * 100)}<small>%</small>`, 132)}
      ${starsHtml(n, "big")}
      <h2>${msg}</h2>
      <p class="sub">${correct} of ${total} right the first time · ${esc(deck?.title || "")}</p>
      ${justUnlocked && next ? `<div class="unlock">${icon("star")}<span>Level ${next.n} unlocked: <b>${esc(next.title)}</b></span></div>` : ""}
      ${deck?.path && score < PASS ? `<p class="sub">Score ${Math.round(PASS * 100)}% or more to unlock the next level.</p>` : ""}
      <div class="rbtns">
        ${next && passed(deck.id) ? `<a class="primary" href="#practice/${next.id}">Next level ${icon("chevron")}</a>` : ""}
        <a class="${next && passed(deck.id) ? "secondary" : "primary"}" href="#practice/${s.deck}">Practice again</a>
        <a class="secondary" href="#practice">Done</a>
      </div>
      ${missed.length ? `<h3 class="sec">Review these</h3><div class="list">${missed.map((id) => ITEMS.get(id)).filter(Boolean).map((it) => itemCard(it)).join("")}</div>` : ""}
    </div>`;
  }

  function openDeck(deckId) {
    const deck = DECKS[deckId];
    if (!deck) { location.replace("#practice"); return; }
    if (deck.path && !unlocked(deck) && !openFor(deckId)) {
      const prev = PATH[deck.n - 2];
      if (!confirm(`Level ${deck.n} unlocks when you pass “${prev.title}”. Skip ahead anyway?`)) { location.replace("#practice"); return; }
    }
    const s = openFor(deckId) || createSession(deck);
    if (!s) { toast(deckId === "d-review" ? "Nothing due today. Come back tomorrow!" : "Not enough items in this deck yet."); location.replace("#practice"); return; }
    location.replace("#s/" + s.id);
  }

  // ---------- Practice home ----------
  // "Due today" card for Home and Practice.
  function dueCard() {
    const n = dueCount();
    if (!n) {
      const nx = nextReview();
      if (!nx) return "";
      const when = nx.day === addDays(1) ? "tomorrow" : new Date(nx.day + "T12:00").toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
      return `<p class="caughtup">${icon("check")} Reviews done. Next: ${plural(nx.count, "item")} ${when}.</p>`;
    }
    const s = openFor("d-review");
    return `<h3 class="sec">Due today</h3>
      <a class="upnext due" href="#practice/d-review">
        <span class="upicon jp">↺</span>
        <span class="uptext"><small>Spaced review</small><b>${plural(n, "item")} to review</b>
          <span>${s ? `Resume · ${s.i} of ${s.qs.length} done` : "Bring them back before you forget"}</span></span>
        <span class="upgo">${icon("play")}</span>
      </a>`;
  }

  function continueCard(s) {
    const deck = DECKS[s.deck];
    const done = s.i, total = s.qs.length;
    return `<div class="ccard">
      <a href="#s/${s.id}" class="cmain">
        <span class="cic jp">${esc(deck.icon)}</span>
        <b>${esc(deck.title)}</b>
        <small>${done === 0 ? "Not started" : `${done} of ${total} done`}</small>
        <div class="bar"><i style="width:${(done / total) * 100}%"></i></div>
      </a>
      <button class="cdiscard" data-discard="${s.id}" aria-label="Discard ${esc(deck.title)} session">${icon("close")}</button>
    </div>`;
  }

  const PTABS = [["path", "Path"], ["situations", "Situations"], ["words", "Words"], ["drills", "Drills"]];

  function deckTile(d) {
    const items = d.id === "d-review" ? reviewItems() : d.items();
    const known = knownIn(items);
    const open = openFor(d.id);
    const best = progress[d.id]?.best;
    return `<a class="dtile" href="#practice/${d.id}">
      <span class="dic jp">${esc(d.icon)}</span>
      <b>${esc(d.title)}</b>
      <small>${d.id === "d-review" ? (items.length ? `${items.length} due today` : "All caught up") : d.sub ? esc(d.sub) : `${items.length} items`}</small>
      ${open ? `<span class="badge">${open.i}/${open.qs.length}</span>` : best != null ? starsHtml(stars(best)) : ""}
      ${d.id === "d-review" ? "" : `<div class="bar"><i style="width:${items.length ? (known / items.length) * 100 : 0}%"></i></div>`}
    </a>`;
  }

  function pathHtml() {
    const current = nextLevel();
    return STAGES.map((st) => {
      const done = st.levels.filter((l) => passed(l.id)).length;
      return `<section class="stage">
        <div class="stage-h"><b>${esc(st.name)}</b><small>${done}/${st.levels.length}</small></div>
        <div class="levels">${st.levels.map((l) => {
          const isDone = passed(l.id), open = openFor(l.id), isLocked = !unlocked(l);
          const state = isDone ? "done" : l === current ? "current" : isLocked ? "locked" : "";
          const meta = open ? `<span class="badge">${open.i}/${open.qs.length}</span>`
            : isDone ? starsHtml(stars(progress[l.id].best))
            : l === current ? `<span class="startbtn">Start</span>` : "";
          return `<a class="lvl ${state}" href="#practice/${l.id}">
            <span class="node jp">${isDone ? icon("check") : isLocked ? icon("lock") : esc(l.icon)}</span>
            <span class="ltext"><b>${l.n}. ${esc(l.title)}</b><small>${esc(l.sub)}</small></span>
            ${meta}
          </a>`;
        }).join("")}</div>
      </section>`;
    }).join("");
  }

  function renderPractice() {
    const tab = PTABS.some(([k]) => k === ui.practiceTab) ? ui.practiceTab : "path";
    const open = openSessions();
    const passedCount = PATH.filter((l) => passed(l.id)).length;
    view.innerHTML = `
      <h1 class="title">Practice</h1>
      <p class="sub">${passedCount}/${PATH.length} levels complete. Questions get harder as you learn each item.</p>
      ${dueCard()}
      ${window.Talk?.practiceRow() || ""}
      ${open.length ? `<h3 class="sec">Continue where you left off</h3><div class="hscroll">${open.map(continueCard).join("")}</div>` : ""}
      <nav class="seg-scroll">${PTABS.map(([k, l]) => `<button class="segtab ${k === tab ? "on" : ""}" data-ptab="${k}">${l}</button>`).join("")}</nav>
      <div id="ptab">${
        tab === "path" ? pathHtml()
        : tab === "situations" ? `<p class="sub">Practice for a specific moment of your trip.</p><div class="dgrid">${SITUATIONS.map(deckTile).join("")}</div>`
        : tab === "words" ? `<p class="sub">The everyday basics. Start here if you're brand new.</p><div class="dgrid">${COMMON.map(deckTile).join("")}</div>`
        : `<p class="sub">Quick focused drills.</p><div class="dgrid">${DRILLS.filter((d) => !d.dino || settings.dino).sort((a, b) => (b.dino ? 1 : 0) - (a.dino ? 1 : 0)).map(deckTile).join("")}</div>`}
      </div>`;
    view.querySelectorAll("[data-ptab]").forEach((b) => b.onclick = () => { ui.practiceTab = b.dataset.ptab; saveUi(); renderPractice(); });
  }

  // Discard buttons on Continue cards (Home and Practice)
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-discard]");
    if (!b) return;
    e.preventDefault();
    const s = S[b.dataset.discard];
    if (!s || !confirm(`Discard your ${DECKS[s.deck]?.title || ""} session?`)) return;
    s.status = "discarded"; s.qs = []; s.res = []; s.updatedAt = Date.now();
    saveSessions(); route();
  });

  // Keyboard: 1-4 to answer, Enter to continue
  document.addEventListener("keydown", (e) => {
    if (!location.hash.startsWith("#s/") || e.target.matches?.("input")) return;
    const n = +e.key;
    if (n >= 1 && n <= 4) $(`[data-opt="${n - 1}"]:not([disabled])`)?.click();
    else if (e.key === "Enter" && !e.target.closest?.("button, a")) $("[data-p=next]")?.click(); // focused buttons handle Enter themselves
  });

  window.Practice = { sayResult, dueItems, renderPractice, openDeck, renderSession, openSessions, openFor, continueCard, nextLevel, reload, canon, DECKS, dueCard, dueCount, levelsPassed: () => PATH.filter((l) => passed(l.id)).length };
})();
