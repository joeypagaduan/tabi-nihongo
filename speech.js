// Speaking practice: the browser's speech recognition (Chrome, Edge, Android; Safari where it allows it)
// turns what you say into text, and we check it against the item's Japanese and its kana reading.
// This checks that a Japanese speech engine understood you. It doesn't grade accent or pitch.
(function () {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const PASS = 0.75, CLOSE = 0.5;
  const available = () => !!SR;
  // Things you'd actually say (not single kana, lone kanji, or templates with blanks).
  const speakable = (it) => !!it && ["phrase", "word", "sign", "slang", "mtg", "number", "dino"].includes(it.kind)
    && !/[＿_]/.test(it.ja) && !it.ja.includes("→");

  // Compare on kana: full-width → normal, katakana → hiragana, no punctuation, spaces or long-vowel marks.
  const norm = (s) => String(s || "").normalize("NFKC").toLowerCase()
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/[\s、。，．,.!?！？・「」『』（）()〜~ー\-…:：]/g, "");
  function lev(a, b) {
    const m = a.length, n = b.length;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[n];
  }
  const sim = (a, b) => (!a || !b ? 0 : 1 - lev(a, b) / Math.max(a.length, b.length));

  // Every acceptable way the recognizer might write it.
  function targets(it) {
    const t = new Set();
    const add = (s) => String(s || "").split("/").forEach((x) => { const n = norm(x.replace(/[（(][^）)]*[）)]/g, "")); if (n) t.add(n); });
    add(it.ja); add(it.kana); add(READINGS[it.ja]);
    if (it.kind === "number" && it.note) add(it.note.split(":")[0]); // 3,800円, 3人, 2時, 1番線…
    return [...t];
  }
  function score(it, alts) {
    let best = { score: 0, heard: alts[0] || "", said: norm(alts[0]), target: targets(it)[0] || "" };
    for (const a of alts) for (const t of targets(it)) {
      const sc = sim(norm(a), t);
      if (sc > best.score) best = { score: sc, heard: a, said: norm(a), target: t };
    }
    // Spoken kana vs written kanji can't be lined up; prefer comparing against a kana target.
    const kanaT = targets(it).filter((t) => /^[ぁ-ゟ]+$/.test(t));
    if (!/^[ぁ-ゟ]+$/.test(best.target) && /^[ぁ-ゟ]+$/.test(best.said) && kanaT.length) {
      best.target = kanaT.reduce((x, t) => (sim(best.said, t) > sim(best.said, x) ? t : x));
    }
    return best;
  }

  // Line up what you said with the target and mark each target sound: ok, wrong (you said
  // something else there) or missed (you left it out). Extra sounds you added are shown too.
  function diff(said, target) {
    const m = said.length, n = target.length, d = [];
    for (let i = 0; i <= m; i++) { d[i] = [i]; for (let j = 1; j <= n; j++) d[i][j] = i ? 0 : j; }
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (said[i - 1] === target[j - 1] ? 0 : 1));
    const out = [];
    let i = m, j = n;
    while (i > 0 || j > 0) {
      if (i && j && d[i][j] === d[i - 1][j - 1] + (said[i - 1] === target[j - 1] ? 0 : 1)) {
        out.unshift(said[i - 1] === target[j - 1] ? ["ok", target[j - 1]] : ["wrong", target[j - 1], said[i - 1]]); i--; j--;
      } else if (j && d[i][j] === d[i][j - 1] + 1) { out.unshift(["missed", target[j - 1]]); j--; }
      else { out.unshift(["extra", said[i - 1]]); i--; }
    }
    return out;
  }
  // The verdict, what was heard and, when it wasn't right, which sounds to fix.
  function resultHtml(r, extra = "") {
    const [cls, msg] = verdict(r.score);
    let fix = "";
    if (cls !== "good" && r.said && r.target && /^[ぁ-ゟ]+$/.test(r.said + r.target)) {
      const parts = diff(r.said, r.target);
      if (parts.some(([k]) => k !== "ok")) fix = `<span class="sdiff jp" aria-label="Sounds to fix">${parts.map(([k, c, was]) =>
        k === "ok" ? esc(c) : k === "wrong" ? `<mark class="w" title="You said ${esc(was)}">${esc(c)}</mark>`
          : k === "missed" ? `<mark class="m" title="Missed">${esc(c)}</mark>` : `<del title="Extra">${esc(c)}</del>`).join("")}</span>
        <small class="sdiffkey">${[["wrong", '<mark class="w">said differently</mark>'], ["missed", '<mark class="m">missed</mark>'], ["extra", "<del>extra</del>"]]
          .filter(([k]) => parts.some(([p]) => p === k)).map(([, h]) => h).join(" ")}</small>`;
    }
    return [cls, `<b>${msg}</b><span>Heard: <span class="jp">${esc(r.heard)}</span>${extra}</span>${fix}`];
  }

  const MSG = {
    "not-allowed": "Microphone access is blocked. Allow it for this site in your browser settings.",
    "service-not-allowed": "Speech recognition isn't allowed here. On iPhone, try it in Safari instead of the home-screen app.",
    "no-speech": "Didn't hear anything. Tap the mic and try again.",
    "network": "Speech recognition needs an internet connection.",
    "audio-capture": "No microphone found.",
    "language-not-supported": "This browser can't recognize Japanese.",
  };
  let current = null;
  let shadowTurn = 0; // a newer turn, or stop(), cancels a shadow still waiting for the voice
  function stop() { shadowTurn++; try { current?.abort(); } catch {} current = null; }
  // Stop listening but still score what was heard so far.
  function finish() { current?.finish(); }

  // One listening turn. Calls onDone(alternatives) or onError(message).
  // iPhone Safari rarely marks a result final and often keeps listening after you stop talking,
  // so we keep the latest guess (final or not), end the turn after a short silence, and end it
  // at once when accept(alternatives) says a guess is already right.
  const silenceMs = () => Math.round((Number(settings.listenPause) || 1.5) * 1000);
  function listen({ onStart, onInterim, onDone, onError, accept }) {
    stop();
    if (!navigator.onLine) { onError(MSG.network); return; }
    const rec = new SR();
    rec.lang = "ja-JP"; rec.interimResults = true; rec.maxAlternatives = 5; rec.continuous = false;
    let alts = null, finished = false, quiet = null;
    const end = (err) => {
      if (finished) return;
      finished = true; clearTimeout(quiet);
      if (current === handle) current = null;
      try { rec.abort(); } catch {}
      if (alts?.some((a) => a.trim())) onDone(alts);
      else if (err !== "aborted") onError(MSG[err] || (err ? "Couldn't hear that. Try again." : MSG["no-speech"]));
    };
    const handle = { finish: () => end(), abort: () => { alts = null; end("aborted"); } };
    rec.onstart = () => onStart?.();
    rec.onresult = (e) => {
      const rs = Array.from(e.results);
      alts = rs.length === 1 ? Array.from(rs[0], (a) => a.transcript) : [rs.map((r) => r[0].transcript).join("")];
      const last = rs[rs.length - 1];
      if (last.isFinal || accept?.(alts)) { end(); return; }
      onInterim?.(alts[0]);
      clearTimeout(quiet); quiet = setTimeout(() => end(), silenceMs());
    };
    rec.onerror = (e) => end(e.error);
    rec.onend = () => end();
    current = handle;
    try { rec.start(); } catch { finished = true; current = null; onError("Couldn't start the microphone. Try again."); }
  }

  async function ensureConsent() {
    if (store.get("micOk", false)) return true;
    const ok = confirm("Speaking practice uses your browser's speech recognition. What you say is sent to Google (Chrome, Edge, Android) or Apple (Safari) to turn it into text. Tabi Nihongo doesn't record or keep it.\n\nContinue?");
    if (ok) store.set("micOk", true);
    return ok;
  }

  const verdict = (sc) => (sc >= PASS ? ["good", "Great! 通じた！"] : sc >= CLOSE ? ["close", "Close. Try once more"] : ["bad", "Not quite. Listen and try again"]);

  // Shadowing: say it, then start listening as soon as the voice is done, so you repeat it
  // straight away. ui = { onStart, onInterim, onDone, onError, accept, onSpeaking }.
  function shadow(it, ui) {
    stop();
    const turn = shadowTurn;
    ui.onSpeaking?.();
    speak(itemSpeech(it), { onend: () => { if (turn === shadowTurn) listen(ui); } });
  }

  // "Say it" sheet from any phrase/word card. The first try each time it's opened counts
  // toward spaced review: a miss or a "close" brings the item back sooner.
  function trySheet(it) {
    const sh = $("#sheet");
    sh.innerHTML = `<div class="sheet sayit" role="dialog" aria-modal="true" aria-label="Say it">
      <div class="grab"></div>
      <h2>Say it</h2>
      <div class="say-target">
        <div class="jp say-ja">${esc(it.ja.split(" / ")[0])}</div>
        ${it.kana ? `<div class="jp say-kana">${esc(it.kana)}</div>` : ""}
        <div class="say-ro">${esc(it.ro)}</div>
        <div class="say-en">${esc(it.en)}</div>
      </div>
      <div class="speakbox">
        <button class="psay" data-say-act="hear" aria-label="Hear it first">${icon("speaker")}</button>
        <button class="mic" data-say-act="mic" aria-label="Start speaking">${icon("mic")}</button>
        <button class="psay" data-say-act="shadow" aria-label="Hear it, then say it">${icon("repeat")}</button>
      </div>
      <div class="heard" id="sayHeard" aria-live="polite">Tap the mic and say it in Japanese, or ${icon("repeat", "inl")} to hear it and repeat</div>
      <div class="rbtns"><button class="secondary" data-say-act="close">Done</button></div>
    </div>`;
    sh.hidden = false;
    requestAnimationFrame(() => sh.classList.add("open"));
    const heard = $("#sayHeard"), mic = sh.querySelector(".mic");
    let counted = false;
    const ui = {
      onSpeaking: () => { mic.classList.remove("listening"); heard.className = "heard"; heard.textContent = "Listen…"; },
      onStart: () => { mic.classList.add("listening"); heard.className = "heard"; heard.textContent = "Listening…"; },
      onInterim: (t) => { heard.textContent = t; },
      onDone: (alts) => {
        mic.classList.remove("listening");
        const r = score(it, alts), [cls, html] = resultHtml(r);
        heard.className = "heard " + cls;
        heard.innerHTML = html;
        if (!counted) { counted = true; window.Practice?.sayResult(it, cls === "good" ? "good" : "hard"); }
        if (cls === "good") window.Cheer?.play(mic);
      },
      onError: (m) => { mic.classList.remove("listening"); heard.className = "heard bad"; heard.textContent = m; },
      accept: (alts) => score(it, alts).score >= PASS,
    };
    sh.onclick = async (e) => {
      const act = e.target.closest("[data-say-act]")?.dataset.sayAct;
      if (act === "hear") { stop(); mic.classList.remove("listening"); speakCard(it); }
      else if (act === "close" || (!act && e.target === sh)) { stop(); window.speechSynthesis?.cancel(); closeProfiles(); }
      else if (act === "shadow") {
        if (!(await ensureConsent())) return;
        shadow(it, ui);
      } else if (act === "mic") {
        if (mic.classList.contains("listening")) { finish(); return; }
        if (!(await ensureConsent())) return;
        window.speechSynthesis?.cancel();
        listen(ui);
      }
    };
  }

  window.Speech = { available, speakable, listen, stop, finish, shadow, resultHtml, score, ensureConsent, trySheet, verdict, PASS, CLOSE };
})();
