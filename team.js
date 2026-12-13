// Practice buddies: link with someone using a 6-character code, then see each other's day on Home
// (answers today vs goal, streak) and celebrate together when you've both met your goals.
// The data lives in sync.js (TN.sync.team / TN.team); this file is the UI.
(function () {
  const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dayKey(d); };
  const signedIn = () => !!window.TN?.sync?.user;
  const data = () => (signedIn() ? window.TN.team?.data : null);
  const myUid = () => window.TN?.sync?.user?.uid;

  // What a buddy sees about you. Matches the fields allowed by firestore.rules.
  window.TN.mySummary = () => ({
    name: String(profile().name || "Me").slice(0, 40),
    streak: streak(),
    today: activity[dayKey()] || 0,
    goal: settings.dailyGoal,
    day: dayKey(),
    known: Object.keys(stats).filter((id) => mastery(id) >= 2).length,
    dino: !!settings.dino,
    at: Date.now(),
  });

  // Buddy summaries come from other people's devices: keep numbers whole and in a sane range.
  const num = (v, max = 100000) => Math.max(0, Math.min(max, Math.floor(Number(v)) || 0));

  // A person's numbers as of today (a summary from yesterday means 0 answers so far today).
  function people() {
    const d = data(); if (!d) return [];
    const today = dayKey(), y = yesterday(), me = myUid();
    return (d.members || []).map((uid) => {
      const p = d.people?.[uid] || { name: "…", goal: 20 };
      const fresh = p.day === today;
      return {
        uid, me: uid === me, name: uid === me ? profile().name : String(p.name || "Buddy").slice(0, 40),
        today: uid === me ? activity[today] || 0 : fresh ? num(p.today) : 0,
        goal: uid === me ? settings.dailyGoal : num(p.goal, 1000) || 20,
        streak: uid === me ? streak() : String(p.day) >= y ? num(p.streak) : 0,
        known: num(p.known), dino: p.dino === true,
      };
    }).sort((a, b) => (b.me ? 1 : 0) - (a.me ? 1 : 0));
  }
  const allMet = (ps) => ps.length > 1 && ps.every((p) => p.today >= p.goal);

  function homeCard() {
    const ps = people();
    if (!ps.length) return "";
    const met = ps.filter((p) => p.today >= p.goal).length;
    const others = ps.filter((p) => !p.me);
    const foot = ps.length < 2 ? `Waiting for your buddy. Share code <b>${esc(window.TN.sync.team.code)}</b>`
      : allMet(ps) ? (ps.length === 2 ? "You both met today's goal! 🎉" : "Everyone met today's goal! 🎉")
      : `${met} of ${ps.length} met today's goal`;
    const av = (p, i) => p.me ? avatarHtml(profile(), "sm") : `<span class="bud-av" style="--h:${(i * 97 + 140) % 360}">${esc((p.name || "?")[0].toUpperCase())}</span>`;
    return `<h3 class="sec">${others.length === 1 ? `You & ${esc(others[0].name)}` : "Your team"}</h3>
      <a class="teamcard ${allMet(ps) ? "allmet" : ""}" href="#settings/profile">
        ${ps.map((p, i) => {
          const frac = Math.min(1, p.today / (p.goal || 1));
          return `<div class="bud">
            ${av(p, i)}
            <div class="bud-main">
              <div class="bud-top"><b>${esc(p.name)}${p.me ? " <small>(you)</small>" : ""}</b><span class="bud-num">${p.today >= p.goal ? `${icon("check")} Goal met` : `${p.today}/${p.goal}`}</span></div>
              <div class="bud-bar"><i style="width:${Math.round(frac * 100)}%"></i></div>
              <small class="bud-sub"><span class="bud-ic">${art("fire")}</span>${plural(p.streak, "day")} streak · ${p.known} known</small>
            </div>
          </div>`;
        }).join("")}
        <div class="bud-foot">${foot}</div>
      </a>`;
  }

  // Once a day per device, when everyone has met their goal.
  function checkCelebrate() {
    const ps = people();
    const onHome = !location.hash || location.hash === "#home";
    if (!allMet(ps) || !onHome) return;
    const day = dayKey(), key = "teamCheer";
    if (pstore.get(key, "") === day) return;
    pstore.set(key, day);
    setTimeout(() => {
      if (settings.dino && window.Cheer) { window.Cheer.animate(document.querySelector(".teamcard"), "trex"); window.Cheer.sound(settings.cheerSound === "off" ? "off" : "roar"); }
      else Celebrate.confetti();
      document.querySelector(".goalbanner")?.remove();
      const b = document.createElement("div");
      b.className = "goalbanner"; b.setAttribute("role", "status");
      b.innerHTML = `<div class="gb-ic">${art("target")}</div><b>Team goal met!</b><span class="jp">チーム目標達成！</span><small>${ps.length === 2 ? "You both" : "Everyone"} hit today's goal.</small>`;
      document.body.appendChild(b);
      setTimeout(() => b.remove(), 3200);
      navigator.vibrate?.([30, 40, 30, 40, 60]);
    }, 400);
  }

  // Codes travel as links (…/#join/ABC234) so a QR works in the app's scanner and in the phone's camera.
  const CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/;
  const joinUrl = (code) => APP_URL + "#join/" + code;
  function codeFrom(text) {
    const s = String(text || "").trim();
    const m = s.match(/#join\/([A-Za-z0-9]{6})\b/) || s.match(/^([A-Za-z0-9]{6})$/);
    const c = m && m[1].toUpperCase();
    return c && CODE_RE.test(c) ? c : null;
  }
  // A code that arrived by link or scan, waiting to be joined (shown pre-filled).
  const pending = () => sessionStorage.getItem("tn:joinCode") || "";
  const setPending = (c) => (c ? sessionStorage.setItem("tn:joinCode", c) : sessionStorage.removeItem("tn:joinCode"));

  // #join/CODE: opened from a scanned QR or a shared link. Never joins by itself; it pre-fills the form.
  function openJoinLink(raw) {
    const code = codeFrom(raw);
    location.replace("#settings/profile");
    if (!code) { toast("That buddy link isn't valid"); return; }
    if (window.TN.sync?.team?.code === code) { toast("You're already in this team"); return; }
    if (window.TN.sync?.team?.code) { toast("Leave your current team first to join another"); return; }
    setPending(code);
    route();
    setTimeout(() => document.querySelector(".teampanel")?.scrollIntoView({ block: "center", behavior: "smooth" }), 150);
  }

  function showQr(code) {
    const o = $("#overlay");
    o.innerHTML = `<div class="bigqr teamqr">${QR.svg(joinUrl(code), { label: "QR code for buddy code " + code })}</div>
      <div class="qrcode-text">${esc(code)}</div>
      <div class="small">Your buddy scans this in <b>Settings → Profile → Scan a QR code</b>, or with their phone's camera.</div>
      <div class="hint">Tap anywhere to close</div>`;
    o.hidden = false;
    o.onclick = () => { o.hidden = true; };
  }

  // Camera scanner: the browser's own QR reader where there is one (Android Chrome), else jsQR (iPhone).
  let jsqrLoad = null;
  const loadJsQR = () => jsqrLoad || (jsqrLoad = new Promise((ok, fail) => {
    const s = document.createElement("script");
    s.src = "lib/jsQR.js"; s.onload = () => ok(window.jsQR); s.onerror = () => { jsqrLoad = null; fail(new Error("Couldn't load the QR reader. Check your connection.")); };
    document.head.appendChild(s);
  }));
  async function scan() {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("This browser can't use the camera. Type the code instead.");
    const el = document.createElement("div");
    el.className = "scanner"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Scan a buddy QR code");
    el.innerHTML = `<video playsinline muted></video><div class="scan-frame"></div>
      <p class="scan-msg">Point the camera at your buddy's QR code</p>
      <button class="secondary scan-cancel">Cancel</button>`;
    document.body.appendChild(el);
    const video = el.querySelector("video");
    let stream = null, done = false;
    const stop = () => { done = true; stream?.getTracks().forEach((t) => t.stop()); el.remove(); };
    return new Promise(async (resolve, reject) => {
      el.querySelector(".scan-cancel").onclick = () => { stop(); resolve(null); };
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
        if (done) { stream.getTracks().forEach((t) => t.stop()); return; }
        video.srcObject = stream; await video.play();
        let detect;
        if ("BarcodeDetector" in window && (await BarcodeDetector.getSupportedFormats?.())?.includes("qr_code")) {
          const bd = new BarcodeDetector({ formats: ["qr_code"] });
          detect = async () => (await bd.detect(video))[0]?.rawValue;
        } else {
          const jsQR = await loadJsQR();
          const cv = document.createElement("canvas"), cx = cv.getContext("2d", { willReadFrequently: true });
          detect = async () => {
            const w = video.videoWidth, h = video.videoHeight; if (!w) return null;
            const k = Math.min(1, 640 / Math.max(w, h)); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
            cx.drawImage(video, 0, 0, cv.width, cv.height);
            return jsQR(cx.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: "dontInvert" })?.data;
          };
        }
        let warned = false;
        while (!done) {
          const text = await detect().catch(() => null);
          if (text) {
            const code = codeFrom(text);
            if (code) { navigator.vibrate?.(40); stop(); resolve(code); return; }
            if (!warned) { el.querySelector(".scan-msg").textContent = "That's not a Tabi Nihongo buddy code"; warned = true; }
          }
          await new Promise((r) => setTimeout(r, 150));
        }
      } catch (err) {
        stop();
        reject(err?.name === "NotAllowedError" ? new Error("Camera access was blocked. Allow the camera for this site, or type the code instead.")
          : err?.name === "NotFoundError" ? new Error("No camera found. Type the code instead.") : err);
      }
    });
  }

  // Settings → Profile section
  function settingsHtml() {
    if (!window.FIREBASE_CONFIG) return "";
    const t = window.TN.sync?.team;
    let inner;
    if (!signedIn()) inner = pending()
      ? `<p class="muted pad"><b>Sign in with Google above</b> to join buddy code <b>${esc(pending())}</b>.</p>`
      : `<p class="muted pad">Sign in with Google above, then link up with a buddy to see each other's progress on Home.</p>`;
    else if (!t?.code) inner = `
      <p class="muted pad">See each other's day on Home: answers vs goal and streaks, and celebrate when you both hit your goals. Only that summary is shared, not your progress.</p>
      <div class="pad teamform">
        <button class="primary" data-team="create">${icon("users")} Create a buddy code</button>
        <div class="or"><span>or</span></div>
        <form class="joinform" id="teamJoin">
          ${pending() ? `<p class="joinnote">Tap <b>Join</b> to link up with code ${esc(pending())}.</p>` : ""}
          <input name="code" placeholder="Enter a code" maxlength="8" value="${esc(pending())}" autocapitalize="characters" autocomplete="off" spellcheck="false" aria-label="Buddy code">
          <button class="primary" type="submit">Join</button>
          <button class="secondary" type="button" data-team="scan">${icon("qr")} Scan a QR code</button>
        </form>
      </div>`;
    else {
      const ps = people();
      inner = `
        <div class="pad">
          <div class="teamcode"><small>Your buddy code</small><b>${esc(t.code)}</b></div>
          <div class="rbtns teambtns">
            <button class="secondary" data-team="qr">${icon("qr")} Show QR code</button>
            <button class="secondary" data-team="share">${icon("share")} Share the code</button>
          </div>
          <p class="muted">${ps.length > 1 ? "Linked with " + ps.filter((p) => !p.me).map((p) => esc(p.name)).join(", ") + "." : "Your buddy types this code, or scans your QR code, in their Settings → Profile."}</p>
        </div>
        <div class="settings flat"><button data-team="leave" class="danger"><span>Leave this team</span>${icon("chevron")}</button></div>`;
    }
    return `<h3 class="sec">Practice buddy</h3><div class="spanel teampanel">${inner}</div>`;
  }

  async function onSettingsClick(e, body, rerender) {
    const act = e.target.closest("[data-team]")?.dataset.team;
    if (!act) return false;
    const t = window.TN.sync.team;
    try {
      if (act === "create") { const code = await t.create(); toast(`Your buddy code is ${code}`); }
      else if (act === "qr") { showQr(t.code); return true; }
      else if (act === "scan") {
        const code = await scan();
        if (!code) return true;
        setPending(code);
        await t.join(code); setPending(null); toast("Linked! がんばろう！");
      }
      else if (act === "share") {
        const text = `Join me on Tabi Nihongo! Open this link, or in Settings → Profile enter buddy code ${t.code}\n${joinUrl(t.code)}`;
        if (navigator.share) await navigator.share({ text }).catch(() => {});
        else { await navigator.clipboard?.writeText(text); toast("Copied"); }
      } else if (act === "leave") {
        if (!confirm("Leave this team? You'll stop seeing each other on Home.")) return true;
        await t.leave(); toast("You left the team");
      }
    } catch (err) { alert(err.message || String(err)); }
    rerender();
    return true;
  }
  async function onSettingsSubmit(e, rerender) {
    if (e.target.id !== "teamJoin") return;
    e.preventDefault();
    const btn = e.target.querySelector("button"); btn.disabled = true;
    try { await window.TN.sync.team.join(e.target.code.value); setPending(null); toast("Linked! がんばろう！"); }
    catch (err) { alert(err.message || String(err)); }
    btn.disabled = false;
    rerender();
  }

  // Redraw when buddy data arrives.
  window.addEventListener("tn:team", () => {
    const typing = document.activeElement?.matches?.("input");
    if (typing) return;
    if (location.hash === "#settings/profile") route();
    else if (!location.hash || location.hash === "#home") {
      const old = document.getElementById("teamSlot");
      if (old) { old.innerHTML = homeCard(); checkCelebrate(); }
    }
  });

  window.Team = { homeCard, checkCelebrate, settingsHtml, onSettingsClick, onSettingsSubmit, people, openJoinLink, codeFrom };
})();
