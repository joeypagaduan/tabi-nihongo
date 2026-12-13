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

  // Settings → Profile section
  function settingsHtml() {
    if (!window.FIREBASE_CONFIG) return "";
    const t = window.TN.sync?.team;
    let inner;
    if (!signedIn()) inner = `<p class="muted pad">Sign in with Google above, then link up with a buddy to see each other's progress on Home.</p>`;
    else if (!t?.code) inner = `
      <p class="muted pad">See each other's day on Home: answers vs goal and streaks, and celebrate when you both hit your goals. Only that summary is shared, not your progress.</p>
      <div class="pad teamform">
        <button class="primary" data-team="create">${icon("users")} Create a buddy code</button>
        <div class="or"><span>or</span></div>
        <form class="addrow" id="teamJoin"><input name="code" placeholder="Enter a code" maxlength="8" autocapitalize="characters" autocomplete="off" spellcheck="false" aria-label="Buddy code"><button class="primary" type="submit">Join</button></form>
      </div>`;
    else {
      const ps = people();
      inner = `
        <div class="pad">
          <div class="teamcode"><small>Your buddy code</small><b>${esc(t.code)}</b></div>
          <div class="rbtns"><button class="secondary" data-team="share">${icon("share")} Share the code</button></div>
          <p class="muted">${ps.length > 1 ? "Linked with " + ps.filter((p) => !p.me).map((p) => esc(p.name)).join(", ") + "." : "Your buddy enters this code in their Settings → Profile."}</p>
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
      else if (act === "share") {
        const text = `Join me on Tabi Nihongo! In Settings → Profile, enter buddy code ${t.code}\n${APP_URL}`;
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
    try { await window.TN.sync.team.join(e.target.code.value); toast("Linked! がんばろう！"); }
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

  window.Team = { homeCard, checkCelebrate, settingsHtml, onSettingsClick, onSettingsSubmit, people };
})();
