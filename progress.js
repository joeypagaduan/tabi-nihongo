// Weekly progress recap: answers per day (last 7 days), weekly totals (last 8 weeks),
// streaks, goal days, items known and reviews due. A compact "Your week" card sits on Home.
(function () {
  const shortDay = (d) => d.toLocaleDateString(undefined, { weekday: "short" });
  const longDay = (d) => d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  const daysAgo = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return d; };

  // Last n days, oldest first: { d, key, n (answers) }
  const lastDays = (n, offset = 0) => Array.from({ length: n }, (_, i) => {
    const d = daysAgo(offset + n - 1 - i);
    return { d, key: dayKey(d), n: activity[dayKey(d)] || 0 };
  });
  const sum = (a) => a.reduce((t, x) => t + x.n, 0);

  function bestStreak() {
    const days = Object.keys(activity).filter((k) => activity[k] > 0).sort();
    let best = 0, run = 0, prev = null;
    for (const k of days) {
      const t = Date.parse(k + "T12:00");
      run = prev !== null && Math.round((t - prev) / 86400000) === 1 ? run + 1 : 1;
      best = Math.max(best, run); prev = t;
    }
    return best;
  }
  // ---------- Speaking log ----------
  // sayLog[day] = { n: attempts, ok: said right, sh: shadowing attempts };
  // sayStats[id] = { c: said right, w: missed } per item, for "hardest to say".
  function logSay(id, ok, shadow = false) {
    const day = dayKey(), log = pstore.get("sayLog", {}), d = log[day] || { n: 0, ok: 0, sh: 0 };
    d.n++; if (ok) d.ok++; if (shadow) d.sh++;
    log[day] = d; pstore.set("sayLog", log);
    if (!id) return;
    const ss = pstore.get("sayStats", {}), x = ss[id] || { c: 0, w: 0 };
    ok ? x.c++ : x.w++;
    ss[id] = x; pstore.set("sayStats", ss);
  }
  // One answer toward today's goal (for activities outside practice sessions).
  function countAnswer() {
    const day = dayKey(), before = activity[day] || 0;
    activity[day] = before + 1;
    pstore.set("activity", activity);
    if (before < settings.dailyGoal && before + 1 >= settings.dailyGoal) setTimeout(() => window.Celebrate?.celebrateGoal(), 250);
  }
  function sayWeek() {
    const log = pstore.get("sayLog", {});
    const days = lastDays(7).map((p) => ({ ...p, s: log[p.key] || { n: 0, ok: 0, sh: 0 } }));
    let streak = 0;
    const d = new Date();
    if (!log[dayKey(d)]?.n) d.setDate(d.getDate() - 1);
    while (log[dayKey(d)]?.n) { streak++; d.setDate(d.getDate() - 1); }
    return { days, n: days.reduce((t, p) => t + p.s.n, 0), ok: days.reduce((t, p) => t + p.s.ok, 0), sh: days.reduce((t, p) => t + p.s.sh, 0), streak };
  }
  // Items you miss most when saying them (and haven't since got right more often).
  function hardestToSay(n = 5) {
    const ss = pstore.get("sayStats", {});
    return Object.entries(ss).filter(([id, x]) => ITEMS.has(id) && x.w > 0 && x.w >= x.c * 0.5)
      .sort((a, b) => (b[1].w - b[1].c * 0.5) - (a[1].w - a[1].c * 0.5)).slice(0, n)
      .map(([id, x]) => ({ it: ITEMS.get(id), ...x }));
  }

  const knownNow = () => Object.keys(stats).filter((id) => ITEMS.has(id) && mastery(id) >= 2).length;

  // Remember how many items were known each day, so the recap can show what you learned this week.
  function logKnown() {
    const k = knownNow(), t = dayKey(), log = pstore.get("knownLog", {});
    if (log[t] === k) return;
    log[t] = k;
    pstore.set("knownLog", log);
  }
  function knownGain() {
    const log = pstore.get("knownLog", {}), cutoff = dayKey(daysAgo(7));
    const older = Object.keys(log).filter((k) => k <= cutoff).sort();
    return older.length ? knownNow() - log[older[older.length - 1]] : null;
  }

  // Bar chart: one series, one hue (accent), rounded data-ends on a baseline, a dashed goal line,
  // value labels only where they help, a tooltip per bar, and a table for screen readers.
  function barChart(points, { goal, labelOf, tipOf, label, tall, labelIdx = [] }) {
    const max = Math.max(1, ...points.map((p) => p.n), goal ? goal * 1.2 : 0);
    return `<figure class="wchart ${tall ? "tall" : ""}">
      ${tall ? `<div class="wkey" aria-hidden="true"><span>${esc(label)}</span>${goal ? `<span class="gk"><i></i>Goal ${goal}</span>` : ""}</div>` : ""}
      <div class="wplot" aria-hidden="true">
        ${goal ? `<div class="wgoal" style="bottom:${(goal / max) * 100}%"></div>` : ""}
        ${points.map((p, i) => `<div class="wcol" tabindex="0" data-tip="${esc(tipOf(p))}">
            ${labelIdx.includes(i) && p.n ? `<b class="wval" style="bottom:calc(${(p.n / max) * 100}% + 4px)">${p.n.toLocaleString()}</b>` : ""}
            <i class="wbar" style="height:${p.n ? Math.max(3, (p.n / max) * 100) : 0}%"></i>
          </div>`).join("")}
      </div>
      <div class="wx" aria-hidden="true">${points.map((p, i) => `<span class="${i === points.length - 1 ? "now" : ""}">${esc(labelOf(p))}</span>`).join("")}</div>
      <table class="sr-only"><caption>${esc(label)}</caption><tbody>${points.map((p) => `<tr><th>${esc(tipOf(p).split(":")[0])}</th><td>${p.n}</td></tr>`).join("")}</tbody></table>
    </figure>`;
  }

  function weekChart(tall) {
    const days = lastDays(7);
    const maxIdx = days.reduce((m, p, i) => (p.n > days[m].n ? i : m), 0);
    return barChart(days, {
      goal: settings.dailyGoal, tall, label: "Answers per day",
      labelOf: (p) => (p.key === dayKey() ? "Today" : shortDay(p.d)),
      tipOf: (p) => `${longDay(p.d)}: ${p.n} answer${p.n === 1 ? "" : "s"}${p.n >= settings.dailyGoal ? " · goal met" : ""}`,
      labelIdx: tall ? [...new Set([maxIdx, 6])] : [],
    });
  }

  function homeCard() {
    const week = lastDays(7), prev = lastDays(7, 7);
    const total = sum(week), last = sum(prev);
    if (!total && !last && !Object.keys(activity).length) return "";
    const met = week.filter((p) => p.n >= settings.dailyGoal).length;
    const diff = last ? Math.round(((total - last) / last) * 100) : null;
    const sw = sayWeek();
    return `<h3 class="sec">Your week</h3>
      <a class="weekcard" href="#progress">
        <div class="wk-text">
          <b>${total.toLocaleString()} answers</b>
          <small>${met} of 7 days goal met${diff !== null ? ` · ${diff >= 0 ? "▲" : "▼"} ${Math.abs(diff)}% vs last week` : ""}</small>
          ${sw.ok ? `<small>${icon("mic", "inl")} ${sw.ok} said right${sw.streak > 1 ? ` · ${sw.streak}-day speaking streak` : ""}</small>` : ""}
        </div>
        ${weekChart(false)}
      </a>`;
  }

  function speakingHtml(tile) {
    const sw = sayWeek();
    if (!sw.n && !Object.keys(pstore.get("sayLog", {})).length) return "";
    const hard = hardestToSay();
    return `<h3 class="sec">Speaking</h3>
      <div class="ptiles">
        ${tile(sw.ok, "said right this week", sw.n ? `${Math.round((sw.ok / sw.n) * 100)}% of ${sw.n} tries` : "")}
        ${tile(sw.streak, "day speaking streak", "Say anything, any day")}
        ${tile(sw.sh, "shadowing tries", "Hear it, then repeat")}
      </div>
      ${hard.length ? `<h3 class="sec">Hardest to say <small class="secnote">tap the mic to try again</small></h3>
        <div class="list">${hard.map(({ it }) => itemCard(it, { showCat: true })).join("")}</div>` : ""}`;
  }

  function renderProgress() {
    logKnown();
    const week = lastDays(7), prev = lastDays(7, 7);
    const total = sum(week), last = sum(prev);
    const met = week.filter((p) => p.n >= settings.dailyGoal).length;
    const diff = last ? Math.round(((total - last) / last) * 100) : null;
    const gain = knownGain();
    const due = window.Practice?.dueCount() || 0;
    const weeks = Array.from({ length: 8 }, (_, i) => {
      const w = lastDays(7, (7 - i) * 7);
      return { n: sum(w), d: w[0].d, end: w[6].d };
    });
    const tile = (big, label, sub = "", href = "") => `<${href ? `a href="${href}"` : "div"} class="ptile"><b>${big}</b><span>${label}</span>${sub ? `<small>${sub}</small>` : ""}</${href ? "a" : "div"}>`;
    view.innerHTML = `
      <h1 class="title">Your progress</h1>
      <p class="sub">The last 7 days, and how you're tracking toward the trip.</p>
      <h3 class="sec">This week</h3>
      <div class="spanel pad">${weekChart(true)}</div>
      <div class="ptiles">
        ${tile(total.toLocaleString(), "answers this week", diff === null ? "" : `${diff >= 0 ? "▲" : "▼"} ${Math.abs(diff)}% vs last week`)}
        ${tile(`${met}/7`, "days goal met", `Goal: ${settings.dailyGoal} a day`)}
        ${tile(streak(), "day streak", `Best: ${bestStreak()}`)}
        ${tile(knownNow(), "items known", gain === null ? "" : `${gain >= 0 ? "+" : ""}${gain} this week`)}
        ${tile(due, "reviews due", due ? "Tap to review" : "All caught up", due ? "#practice/d-review" : "")}
        ${tile(`${window.Practice?.levelsPassed?.() ?? 0}/20`, "levels complete")}
      </div>
      ${speakingHtml(tile)}
      <h3 class="sec">Last 8 weeks</h3>
      <div class="spanel pad">${barChart(weeks, {
        tall: true, label: "Answers per week",
        labelOf: (w) => w === weeks[7] ? "Now" : w.d.toLocaleDateString(undefined, { month: "numeric", day: "numeric" }),
        tipOf: (w) => `${longDay(w.d)} – ${longDay(w.end)}: ${w.n} answers`,
        labelIdx: [7],
      })}</div>
      <a class="primary" href="#practice" style="margin-top:16px">${icon("practice")} Keep practicing</a>`;
  }

  window.renderProgress = renderProgress;
  window.Progress = { homeCard, logKnown, logSay, countAnswer, sayWeek, hardestToSay };
})();
