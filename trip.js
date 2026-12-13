// Trip planner: a pre-trip checklist (built-in items + your own) and a day-by-day itinerary.
// Both are stored per profile and synced.
(function () {
  const TRIP_TABS = [["checklist", "Checklist"], ["plan", "Itinerary"]];
  const MY_GROUP = "My items";

  const getCl = () => Object.assign({ done: {}, custom: [] }, pstore.get("checklist", null) || {});
  const getPlan = () => (Array.isArray(pstore.get("plan", [])) ? pstore.get("plan", []) : []);
  const dayLabel = (d) => new Date(d + "T12:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  const timeLabel = (t) => {
    if (!t) return "";
    const [h, m] = t.split(":").map(Number);
    return new Date(2000, 0, 1, h, m).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  };

  function renderTrip(tab) {
    tab = TRIP_TABS.some(([k]) => k === tab) ? tab : "checklist";
    view.innerHTML = `
      <h1 class="title">Trip planner</h1>
      <p class="sub">${esc(tripLabel())}</p>
      <nav class="seg-scroll">${TRIP_TABS.map(([k, l]) => `<a class="segtab ${k === tab ? "on" : ""}" href="#trip/${k}">${l}</a>`).join("")}</nav>
      <div id="tripBody"></div>`;
    tab === "plan" ? planTab($("#tripBody")) : checklistTab($("#tripBody"));
  }

  // ---------- Checklist ----------
  function checklistTab(body) {
    const cl = getCl();
    const groups = Object.entries(CHECKLIST).map(([g, list]) => [g, list.map(([id, text, detail]) => ({ id, text, detail }))]);
    if (cl.custom.length) groups.push([MY_GROUP, cl.custom.map((c) => ({ ...c, mine: true }))]);
    const all = groups.flatMap(([, l]) => l);
    const done = all.filter((x) => cl.done[x.id]).length;
    const row = (x) => `
      <div class="chk ${cl.done[x.id] ? "done" : ""}">
        <button class="chkbox" role="checkbox" aria-checked="${!!cl.done[x.id]}" data-chk="${esc(x.id)}">
          <span class="box">${cl.done[x.id] ? icon("check") : ""}</span>
          <span class="chktext"><b>${esc(x.text)}</b>${x.detail ? `<small>${esc(x.detail)}</small>` : ""}</span>
        </button>
        ${x.mine ? `<button class="iconbtn" data-chk-del="${esc(x.id)}" aria-label="Delete ${esc(x.text)}">${icon("close")}</button>` : ""}
      </div>`;
    body.innerHTML = `
      <div class="chkprog">
        <div class="pbar"><i style="width:${all.length ? (done / all.length) * 100 : 0}%"></i></div>
        <span>${done} of ${all.length} done</span>
      </div>
      ${groups.map(([g, list]) => {
        const gd = list.filter((x) => cl.done[x.id]).length;
        return `<h3 class="sec">${esc(g)} <small class="secnote">${gd}/${list.length}</small></h3>
          <div class="spanel chklist">${list.map(row).join("")}</div>`;
      }).join("")}
      <h3 class="sec">Add your own</h3>
      <form class="addrow" id="chkAdd">
        <input name="text" placeholder="e.g. Print hotel addresses" maxlength="80" aria-label="New checklist item">
        <button class="primary" type="submit" aria-label="Add item">${icon("plus")}</button>
      </form>
      ${done ? `<button class="linkbtn center" data-chk-reset>Uncheck everything</button>` : ""}`;

    body.onclick = (e) => {
      const c = e.target.closest("[data-chk]");
      if (c) {
        const id = c.dataset.chk;
        cl.done[id] ? delete cl.done[id] : (cl.done[id] = true);
        pstore.set("checklist", cl);
        if (cl.done[id]) navigator.vibrate?.(8);
        checklistTab(body);
        if (all.length && Object.keys(cl.done).filter((k) => all.some((x) => x.id === k)).length === all.length) {
          window.Celebrate?.confetti(); toast("Everything's ready. 準備完了！");
        }
        return;
      }
      const d = e.target.closest("[data-chk-del]");
      if (d) {
        cl.custom = cl.custom.filter((x) => x.id !== d.dataset.chkDel);
        delete cl.done[d.dataset.chkDel];
        pstore.set("checklist", cl); checklistTab(body);
        return;
      }
      if (e.target.closest("[data-chk-reset]") && confirm("Uncheck every item?")) { cl.done = {}; pstore.set("checklist", cl); checklistTab(body); }
    };
    $("#chkAdd").onsubmit = (e) => {
      e.preventDefault();
      const text = e.target.text.value.trim();
      if (!text) return;
      cl.custom.push({ id: "c" + Date.now().toString(36), text });
      pstore.set("checklist", cl);
      checklistTab(body);
      $("#chkAdd input").focus();
    };
  }

  // ---------- Itinerary ----------
  function planTab(body) {
    const plan = getPlan().slice().sort((a, b) => (a.date + (a.time || "99")).localeCompare(b.date + (b.time || "99")));
    const days = {};
    plan.forEach((p) => (days[p.date] = days[p.date] || []).push(p));
    const hasCon = plan.some((p) => p.title === MAGICCON_PLAN[1][2]);
    const today = dayKey();
    body.innerHTML = `
      ${Object.keys(days).length ? Object.entries(days).map(([d, list]) => `
        <h3 class="sec">${esc(dayLabel(d))}${d === today ? ` <small class="secnote">Today</small>` : ""}</h3>
        <div class="plist2">${list.map((p) => `
          <button class="pentry" data-plan="${esc(p.id)}">
            <span class="ptime">${p.time ? esc(timeLabel(p.time)) : "Any time"}</span>
            <span class="pbody"><b>${esc(p.title)}</b>${p.notes ? `<small>${esc(p.notes)}</small>` : ""}</span>
            ${icon("chevron")}
          </button>`).join("")}</div>`).join("")
        : `<div class="empty-msg">Nothing planned yet. Add your flights, hotels, MagicCon days and places you want to see.</div>`}
      <button class="primary" data-plan-new style="margin-top:16px">${icon("plus")} Add to plan</button>
      ${hasCon ? "" : `<button class="secondary" data-plan-con style="margin-top:10px">🃏 Add the MagicCon schedule</button>`}`;
    body.onclick = (e) => {
      const p = e.target.closest("[data-plan]");
      if (p) editEntry(getPlan().find((x) => x.id === p.dataset.plan));
      else if (e.target.closest("[data-plan-new]")) editEntry(null);
      else if (e.target.closest("[data-plan-con]")) {
        const list = getPlan();
        MAGICCON_PLAN.forEach(([date, time, title, notes], i) => list.push({ id: "m" + Date.now().toString(36) + i, date, time, title, notes }));
        pstore.set("plan", list); planTab(body); toast("MagicCon schedule added");
      }
    };
  }

  function editEntry(entry) {
    const f = getFlight();
    const e0 = entry || { id: "p" + Date.now().toString(36), date: f?.date || dayKey(), time: "", title: "", notes: "" };
    const sh = $("#sheet");
    sh.innerHTML = `<form class="sheet flight" role="dialog" aria-modal="true" aria-label="${entry ? "Edit plan" : "Add to plan"}">
      <div class="grab"></div>
      <h2>${entry ? "Edit plan" : "Add to plan"}</h2>
      <label class="field"><span>What</span><input name="title" value="${esc(e0.title)}" required maxlength="80" placeholder="e.g. Akihabara card shops"></label>
      <div class="frow">
        <label class="field"><span>Date</span><input type="date" name="date" value="${esc(e0.date)}" required></label>
        <label class="field"><span>Time <small>(optional)</small></span><input type="time" name="time" value="${esc(e0.time)}"></label>
      </div>
      <label class="field"><span>Notes <small>(optional)</small></span><textarea name="notes" rows="3" maxlength="300" placeholder="Address, booking number, who you're meeting…">${esc(e0.notes)}</textarea></label>
      <div class="rbtns">
        <button class="primary" type="submit">Save</button>
        ${entry ? `<button class="secondary danger" type="button" data-pe="delete">Delete</button>` : ""}
        <button class="secondary" type="button" data-pe="cancel">Cancel</button>
      </div>
    </form>`;
    sh.hidden = false;
    requestAnimationFrame(() => sh.classList.add("open"));
    const form = sh.querySelector("form");
    form.onsubmit = (ev) => {
      ev.preventDefault();
      const list = getPlan().filter((x) => x.id !== e0.id);
      list.push({ id: e0.id, title: form.title.value.trim(), date: form.date.value, time: form.time.value || "", notes: form.notes.value.trim() });
      pstore.set("plan", list);
      closeProfiles(); route(); toast("Plan saved");
    };
    sh.onclick = (ev) => {
      const act = ev.target.closest("[data-pe]")?.dataset.pe;
      if (act === "delete" && confirm("Delete this from your plan?")) {
        pstore.set("plan", getPlan().filter((x) => x.id !== e0.id)); closeProfiles(); route(); toast("Deleted");
      } else if (act === "cancel" || ev.target === sh) closeProfiles();
    };
  }

  // Next thing on the plan, for the Home screen.
  function nextUp() {
    const now = new Date(), today = dayKey(now), hm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    return getPlan().filter((p) => p.date > today || (p.date === today && (!p.time || p.time >= hm)))
      .sort((a, b) => (a.date + (a.time || "99")).localeCompare(b.date + (b.time || "99")))[0] || null;
  }
  function checklistProgress() {
    const cl = getCl();
    const ids = [...Object.values(CHECKLIST).flat().map(([id]) => id), ...cl.custom.map((c) => c.id)];
    return { done: ids.filter((id) => cl.done[id]).length, total: ids.length };
  }

  window.renderTrip = renderTrip;
  window.Trip = { nextUp, checklistProgress, dayLabel, timeLabel };
})();
