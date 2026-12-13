// Show cards: big Japanese to hand to staff, an allergy & diet card builder, and your own cards
// (taxi addresses, hotel names). The full-screen view has a reply pad and a writing pad for staff.
(function () {
  const SHOW_TABS = [["cards", "Phrases"], ["hotel", "Hotels"], ["diet", "Allergy & diet"], ["mine", "My cards"]];
  // Templates for your own cards: [label, japanese line above your text, english]
  const MY_KINDS = {
    taxi: ["Taxi to an address", "この住所までお願いします。", "To this address, please."],
    hotel: ["Hotel", "このホテルに行きたいです。", "I want to go to this hotel."],
    note: ["Anything else", "", ""],
  };

  const getDiet = () => Object.assign({ a: [], d: [], severe: false }, pstore.get("diet", null) || {});
  const getCards = () => (Array.isArray(pstore.get("cards", [])) ? pstore.get("cards", []) : []);

  // ---------- Allergy & diet card text ----------
  function buildDiet(diet = getDiet()) {
    const allergens = ALLERGENS.filter(([id]) => diet.a.includes(id));
    const diets = DIETS.filter(([id]) => diet.d.includes(id));
    if (!allergens.length && !diets.length) return null;
    const ja = [], en = [];
    if (allergens.length) {
      ja.push(diet.severe ? "重い食物アレルギーがあります。" : "食物アレルギーがあります。");
      en.push(diet.severe ? "I have a severe food allergy." : "I have a food allergy.");
      ja.push("次のものが食べられません：");
      en.push("I can't eat:");
      allergens.forEach(([, j, e]) => { ja.push("・" + j); en.push("• " + e); });
      if (diet.severe) {
        ja.push("少しでも入っていると危険です。同じ油や調理器具も避けてください。");
        en.push("Even a small amount is dangerous. Please also avoid shared oil and cooking utensils.");
      }
    }
    diets.forEach(([, j, , e]) => { ja.push(j); en.push(e); });
    ja.push("これらが入っていない料理はありますか？");
    en.push("Do you have any dishes without these?");
    ja.push("よろしくお願いします。");
    en.push("Thank you very much.");
    return { ja, en };
  }

  // ---------- Page ----------
  function renderShow(tab) {
    tab = SHOW_TABS.some(([k]) => k === tab) ? tab : "cards";
    view.innerHTML = `
      <h1 class="title">Show cards</h1>
      <p class="sub">Tap a card to show it full screen, then hand your phone to staff. They can answer on the reply pad.</p>
      <nav class="seg-scroll">${SHOW_TABS.map(([k, l]) => `<a class="segtab ${k === tab ? "on" : ""}" href="#show/${k}">${l}</a>`).join("")}</nav>
      <div id="showBody"></div>`;
    const body = $("#showBody");
    if (tab === "hotel") hotelTab(body);
    else if (tab === "diet") dietTab(body);
    else if (tab === "mine") mineTab(body);
    else cardsTab(body);
  }

  function cardsTab(body) {
    const flat = [];
    body.innerHTML = Object.entries(SHOW_CARDS).map(([cat, list]) => `
      <h3 class="sec">${esc(cat)}</h3>
      <div class="showlist">${list.map((c) => {
        flat.push(c);
        return `<button class="showrow" data-show="${flat.length - 1}">
          <span><b class="jp">${esc(c[0])}</b><small>${esc(c[2])}</small></span>${icon("expand")}</button>`;
      }).join("")}</div>`).join("");
    body.onclick = (e) => {
      const b = e.target.closest("[data-show]");
      if (!b) return;
      const [ja, ro, en] = flat[+b.dataset.show];
      openShow({ ja, ro, en });
    };
  }

  function dietTab(body) {
    const diet = getDiet();
    const card = buildDiet(diet);
    const chip = (group, id, label) => `<button class="dchip ${diet[group].includes(id) ? "on" : ""}" data-diet="${group}:${id}" aria-pressed="${diet[group].includes(id)}">${diet[group].includes(id) ? icon("check") : ""}${esc(label)}</button>`;
    body.innerHTML = `
      <p class="sub">Choose what you can't eat. The app writes a polite card in Japanese for restaurant staff.</p>
      <h3 class="sec">Allergies</h3>
      <div class="spanel pad">
        <div class="dchips">${ALLERGENS.map(([id, , en]) => chip("a", id, en)).join("")}</div>
        ${diet.a.length ? srow("Severe allergy", "Even a trace is dangerous. Asks staff to avoid shared oil and utensils", `<label class="switch"><input type="checkbox" data-severe ${diet.severe ? "checked" : ""} aria-label="Severe allergy"><span></span></label>`) : ""}
      </div>
      <h3 class="sec">Diet</h3>
      <div class="spanel pad"><div class="dchips">${DIETS.map(([id, , label]) => chip("d", id, label)).join("")}</div></div>
      <h3 class="sec">Your card</h3>
      ${card ? `<div class="dietcard">
          <div class="jp">${card.ja.map(esc).join("<br>")}</div>
          <details><summary>What it says in English</summary><p>${card.en.map(esc).join("<br>")}</p></details>
        </div>
        <button class="primary" data-diet-show>${icon("expand")} Show to staff</button>
        <p class="fine">Always double-check with staff. Soy sauce, dashi (fish stock) and mirin are in many Japanese dishes.</p>`
        : `<div class="empty-msg">Pick at least one allergy or diet above.</div>`}`;
    body.onclick = (e) => {
      const c = e.target.closest("[data-diet]");
      if (c) {
        const [group, id] = c.dataset.diet.split(":");
        const set = new Set(diet[group]);
        set.has(id) ? set.delete(id) : set.add(id);
        diet[group] = [...set];
        pstore.set("diet", diet);
        dietTab(body);
        return;
      }
      if (e.target.closest("[data-diet-show]") && card) openShow({ ja: card.ja.join("\n"), en: card.en.join("\n"), long: true, label: "Allergy & diet" });
    };
    body.onchange = (e) => {
      if (e.target.matches("[data-severe]")) { diet.severe = e.target.checked; pstore.set("diet", diet); dietTab(body); }
    };
  }

  function mineTab(body) {
    const cards = getCards();
    body.innerHTML = `
      <p class="sub">Save your hotel's name or an address to show a taxi driver. Tip: copy the address in Japanese from your booking or a map app.</p>
      ${cards.length ? `<div class="showlist">${cards.map((c) => `
        <div class="showrow mine">
          <button class="mbody" data-mine-show="${esc(c.id)}"><span><b>${esc(c.title || MY_KINDS[c.kind]?.[0] || "Card")}</b><small>${esc(c.text)}</small></span></button>
          <button class="iconbtn" data-mine-edit="${esc(c.id)}" aria-label="Edit">${icon("pencil")}</button>
          <button class="iconbtn" data-mine-show="${esc(c.id)}" aria-label="Show full screen">${icon("expand")}</button>
        </div>`).join("")}</div>` : `<div class="empty-msg">No cards yet.</div>`}
      <button class="primary" data-mine-new>${icon("plus")} New card</button>`;
    body.onclick = (e) => {
      const sh = e.target.closest("[data-mine-show]"), ed = e.target.closest("[data-mine-edit]");
      if (sh) {
        const c = cards.find((x) => x.id === sh.dataset.mineShow);
        const k = MY_KINDS[c.kind] || MY_KINDS.note;
        openShow({ head: k[1], ja: c.text, en: [k[2], c.title].filter(Boolean).join(" · "), label: c.title || k[0], plain: true });
      } else if (ed) editCard(cards.find((x) => x.id === ed.dataset.mineEdit));
      else if (e.target.closest("[data-mine-new]")) editCard(null);
    };
  }

  function editCard(card) {
    const c = card || { id: "c" + Date.now().toString(36), kind: "taxi", title: "", text: "" };
    const sh = $("#sheet");
    sh.innerHTML = `<form class="sheet flight" role="dialog" aria-modal="true" aria-label="${card ? "Edit card" : "New card"}">
      <div class="grab"></div>
      <h2>${card ? "Edit card" : "New card"}</h2>
      <div class="seg wide" role="radiogroup">${Object.entries(MY_KINDS).map(([k, [l]]) =>
        `<button type="button" role="radio" aria-checked="${c.kind === k}" class="${c.kind === k ? "on" : ""}" data-kind="${k}">${esc(l.split(" ")[0])}</button>`).join("")}</div>
      <p class="muted fprev" id="kindHint"></p>
      <label class="field"><span>Name (for you)</span><input name="title" value="${esc(c.title)}" placeholder="e.g. Hotel near Makuhari" maxlength="60"></label>
      <label class="field"><span id="textLabel">Address</span><textarea name="text" rows="4" required maxlength="400" placeholder="Paste or type it here">${esc(c.text)}</textarea></label>
      <div class="rbtns">
        <button class="primary" type="submit">Save</button>
        ${card ? `<button class="secondary danger" type="button" data-card="delete">Delete card</button>` : ""}
        <button class="secondary" type="button" data-card="cancel">Cancel</button>
      </div>
    </form>`;
    sh.hidden = false;
    requestAnimationFrame(() => sh.classList.add("open"));
    const form = sh.querySelector("form");
    const hint = () => {
      const k = MY_KINDS[c.kind];
      $("#kindHint").textContent = k[1] ? `Shows “${k[1]}” (${k[2]}) above your text.` : "Shows your text in large print.";
      $("#textLabel").textContent = c.kind === "taxi" ? "Address" : c.kind === "hotel" ? "Hotel name and address" : "Text to show";
      form.querySelectorAll("[data-kind]").forEach((b) => { b.classList.toggle("on", b.dataset.kind === c.kind); b.setAttribute("aria-checked", b.dataset.kind === c.kind); });
    };
    hint();
    form.onsubmit = (e) => {
      e.preventDefault();
      const text = form.text.value.trim();
      if (!text) { toast("Add the text to show"); return; }
      const cards = getCards().filter((x) => x.id !== c.id);
      cards.push({ ...c, title: form.title.value.trim(), text });
      pstore.set("cards", cards);
      closeProfiles(); route(); toast("Card saved");
    };
    sh.onclick = (e) => {
      const kind = e.target.closest("[data-kind]")?.dataset.kind;
      if (kind) { c.kind = kind; hint(); return; }
      const act = e.target.closest("[data-card]")?.dataset.card;
      if (act === "delete" && confirm("Delete this card?")) {
        pstore.set("cards", getCards().filter((x) => x.id !== c.id));
        closeProfiles(); route(); toast("Card deleted");
      } else if (act === "cancel" || e.target === sh) closeProfiles();
    };
  }

  // ---------- Hotels ----------
  // Stored per profile (synced) as [{ id, name, nameEn, address, phone, from, to }], dates "YYYY-MM-DD".
  const getHotels = () => (Array.isArray(pstore.get("hotels", [])) ? pstore.get("hotels", []) : [])
    .slice().sort((a, b) => (a.from || "9999").localeCompare(b.from || "9999"));
  // Tonight's hotel: the stay that includes today, else the next one, else the last one.
  function currentHotel() {
    const list = getHotels(), today = dayKey();
    return list.find((h) => h.from && h.to && h.from <= today && today < h.to)
      || list.find((h) => h.from && h.from >= today) || list[list.length - 1] || null;
  }
  const fmtDay = (d) => (d ? new Date(d + "T12:00").toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "");
  const stay = (h) => (h.from || h.to ? `${fmtDay(h.from) || "?"} – ${fmtDay(h.to) || "?"}` : "");
  const telHref = (n) => "tel:" + String(n).replace(/[^\d+]/g, "");
  function showHotel(h) {
    openShow({
      head: "このホテルまでお願いします。",
      ja: [h.name, h.address].filter(Boolean).join("\n"),
      en: ["Please take me to this hotel.", h.nameEn].filter(Boolean).join("\n"),
      label: h.nameEn || h.name, plain: true, tel: h.phone, telLabel: "ホテルに電話 · Call the hotel",
    });
  }

  function hotelTab(body) {
    const list = getHotels(), cur = currentHotel();
    body.innerHTML = `
      <p class="sub">Save each hotel's name and address in Japanese. Show it to a taxi driver, or to anyone if you get lost. Copy them from your booking confirmation or the hotel's Japanese website.</p>
      ${list.length ? `<div class="hlist">${list.map((h) => `
        <div class="hotel ${cur && cur.id === h.id ? "now" : ""}">
          <button class="hbody" data-hotel-show="${esc(h.id)}">
            ${cur && cur.id === h.id ? `<span class="hnow">${dayKey() >= (h.from || "") ? "Tonight" : "Next"}</span>` : ""}
            <b class="jp">${esc(h.name)}</b>
            ${h.nameEn ? `<small>${esc(h.nameEn)}</small>` : ""}
            <span class="jp haddr">${esc(h.address)}</span>
            ${stay(h) ? `<small>${esc(stay(h))}</small>` : ""}
          </button>
          <div class="hact">
            <button class="iconbtn" data-hotel-show="${esc(h.id)}" aria-label="Show full screen">${icon("expand")}</button>
            ${h.phone ? `<a class="iconbtn" href="${esc(telHref(h.phone))}" aria-label="Call ${esc(h.nameEn || h.name)}">${icon("phone")}</a>` : ""}
            <button class="iconbtn" data-hotel-edit="${esc(h.id)}" aria-label="Edit">${icon("pencil")}</button>
          </div>
        </div>`).join("")}</div>` : `<div class="empty-msg">No hotels yet. Add the one you're staying at near Makuhari.</div>`}
      <button class="primary" data-hotel-new>${icon("plus")} Add a hotel</button>`;
    body.onclick = (e) => {
      const sh = e.target.closest("[data-hotel-show]"), ed = e.target.closest("[data-hotel-edit]");
      if (sh) showHotel(list.find((h) => h.id === sh.dataset.hotelShow));
      else if (ed) editHotel(list.find((h) => h.id === ed.dataset.hotelEdit));
      else if (e.target.closest("[data-hotel-new]")) editHotel(null);
    };
  }

  function editHotel(hotel) {
    const h = hotel || { id: "h" + Date.now().toString(36), name: "", nameEn: "", address: "", phone: "", from: "", to: "" };
    const sh = $("#sheet");
    sh.innerHTML = `<form class="sheet flight" role="dialog" aria-modal="true" aria-label="${hotel ? "Edit hotel" : "Add a hotel"}">
      <div class="grab"></div>
      <h2>${icon("bed")} ${hotel ? "Edit hotel" : "Add a hotel"}</h2>
      <label class="field"><span>Hotel name in Japanese</span><input name="name" value="${esc(h.name)}" required maxlength="80" placeholder="e.g. ホテル〇〇幕張" class="jp"></label>
      <label class="field"><span>Name in English (optional)</span><input name="nameEn" value="${esc(h.nameEn)}" maxlength="80" placeholder="e.g. Hotel ___ Makuhari"></label>
      <label class="field"><span>Address in Japanese</span><textarea name="address" rows="3" required maxlength="200" placeholder="e.g. 千葉県千葉市美浜区…" class="jp">${esc(h.address)}</textarea></label>
      <label class="field"><span>Phone (optional)</span><input name="phone" type="tel" value="${esc(h.phone)}" maxlength="30" placeholder="e.g. 043-123-4567"></label>
      <div class="frow">
        <label class="field"><span>Check-in</span><input name="from" type="date" value="${esc(h.from)}"></label>
        <label class="field"><span>Check-out</span><input name="to" type="date" value="${esc(h.to)}"></label>
      </div>
      <div class="rbtns">
        <button class="primary" type="submit">Save</button>
        ${hotel ? `<button class="secondary danger" type="button" data-h="delete">Delete hotel</button>` : ""}
        <button class="secondary" type="button" data-h="cancel">Cancel</button>
      </div>
    </form>`;
    sh.hidden = false;
    requestAnimationFrame(() => sh.classList.add("open"));
    const form = sh.querySelector("form");
    const all = () => (Array.isArray(pstore.get("hotels", [])) ? pstore.get("hotels", []) : []);
    form.onsubmit = (e) => {
      e.preventDefault();
      const v = Object.fromEntries(["name", "nameEn", "address", "phone", "from", "to"].map((k) => [k, form[k].value.trim()]));
      if (v.from && v.to && v.to <= v.from) { toast("Check-out should be after check-in"); return; }
      pstore.set("hotels", [...all().filter((x) => x.id !== h.id), { ...h, ...v }]);
      closeProfiles(); route(); toast("Hotel saved");
    };
    sh.onclick = (e) => {
      const act = e.target.closest("[data-h]")?.dataset.h;
      if (act === "delete" && confirm("Delete this hotel?")) {
        pstore.set("hotels", all().filter((x) => x.id !== h.id));
        closeProfiles(); route(); toast("Hotel deleted");
      } else if (act === "cancel" || e.target === sh) closeProfiles();
    };
  }

  // ---------- Full-screen card with reply pad ----------
  let wakeLock = null;
  function closeShow() {
    document.getElementById("showcard")?.remove();
    document.body.classList.remove("showing");
    wakeLock?.release?.().catch(() => {});
    wakeLock = null;
    document.removeEventListener("keydown", onKey);
  }
  const onKey = (e) => { if (e.key === "Escape") closeShow(); };

  function openShow(card) {
    closeShow();
    const el = document.createElement("div");
    el.id = "showcard";
    el.className = "showcard";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-label", card.label || card.en || "Show card");
    document.body.appendChild(el);
    document.body.classList.add("showing");
    document.addEventListener("keydown", onKey);
    navigator.wakeLock?.request("screen").then((l) => { wakeLock = l; }).catch(() => {});

    const len = card.ja.replace(/\s/g, "").length;
    const size = card.long ? "long" : len <= 8 ? "xl" : len <= 20 ? "lg" : len <= 45 ? "md" : "sm";

    const mainView = () => {
      el.innerHTML = `
        <div class="sc-top">
          <button class="sc-btn" data-sc="close" aria-label="Close">${icon("close")}</button>
          <span class="sc-tag">お読みください <small>Please read</small></span>
          <button class="sc-btn" data-sc="speak" aria-label="Read aloud">${icon("speaker")}</button>
        </div>
        <div class="sc-main">
          ${card.head ? `<div class="sc-head jp">${esc(card.head)}</div>` : ""}
          <div class="sc-ja jp ${size} ${card.plain ? "plain" : ""}">${esc(card.ja).replace(/\n/g, "<br>")}</div>
          ${card.ro ? `<div class="sc-ro">${esc(card.ro)}</div>` : ""}
          ${card.en ? `<div class="sc-en">${esc(card.en).replace(/\n/g, "<br>")}</div>` : ""}
        </div>
        <div class="sc-bottom">
          ${card.tel ? `<a class="sc-reply sc-call" href="${esc(telHref(card.tel))}">${icon("phone")}<span><b class="jp">${esc((card.telLabel || "電話 · Call").split(" · ")[0])}</b><small>${esc((card.telLabel || "電話 · Call").split(" · ")[1] || "")} · ${esc(card.tel)}</small></span></a>` : ""}
          <button class="sc-reply" data-sc="reply">${icon("chat")}<span><b class="jp">お返事はこちら</b><small>Reply pad for staff</small></span></button>
        </div>`;
    };

    const replyView = (said) => {
      el.innerHTML = `
        <div class="sc-top">
          <button class="sc-btn" data-sc="back" aria-label="Back to card">${icon("back")}</button>
          <span class="sc-tag">お返事 <small>Reply pad</small></span>
          <button class="sc-btn" data-sc="close" aria-label="Close">${icon("close")}</button>
        </div>
        <p class="sc-ask"><b class="jp">下から選んで指さしてください。</b><small>Staff: please tap or point to your answer.</small></p>
        <div class="sc-said" aria-live="polite">${said ? `<span class="jp">${esc(said[0])}</span><b>${esc(said[1])}</b>` : `<small>Their answer shows here in English.</small>`}</div>
        <div class="replies">${SHOW_REPLIES.map(([ja, en], i) => `<button class="reply ${said && said[0] === ja ? "on" : ""}" data-reply="${i}"><b class="jp">${esc(ja)}</b><small>${esc(en)}</small></button>`).join("")}</div>
        <button class="sc-reply" data-sc="draw">${icon("pencil")}<span><b class="jp">ここに書いてください</b><small>Write or draw (numbers, a map…)</small></span></button>`;
    };

    const drawView = () => {
      el.innerHTML = `
        <div class="sc-top">
          <button class="sc-btn" data-sc="reply" aria-label="Back to reply pad">${icon("back")}</button>
          <span class="sc-tag">ここに書いてください <small>Write here</small></span>
          <button class="sc-btn" data-sc="close" aria-label="Close">${icon("close")}</button>
        </div>
        <canvas class="drawpad" aria-label="Writing pad"></canvas>
        <div class="sc-bottom"><button class="secondary" data-sc="clear">消す · Clear</button></div>`;
      const cv = el.querySelector(".drawpad");
      const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
      cv.width = r.width * dpr; cv.height = r.height * dpr;
      const ctx = cv.getContext("2d");
      ctx.scale(dpr, dpr); ctx.lineWidth = 4; ctx.lineCap = ctx.lineJoin = "round"; ctx.strokeStyle = "#111";
      let last = null;
      const pt = (e) => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
      cv.onpointerdown = (e) => { last = pt(e); cv.setPointerCapture(e.pointerId); ctx.beginPath(); ctx.arc(last[0], last[1], 2, 0, 7); ctx.fillStyle = "#111"; ctx.fill(); };
      cv.onpointermove = (e) => { if (!last) return; const p = pt(e); ctx.beginPath(); ctx.moveTo(...last); ctx.lineTo(...p); ctx.stroke(); last = p; };
      cv.onpointerup = cv.onpointercancel = () => { last = null; };
      el.querySelector("[data-sc=clear]").onclick = () => ctx.clearRect(0, 0, cv.width, cv.height);
    };

    el.onclick = (e) => {
      const rp = e.target.closest("[data-reply]");
      if (rp) { const said = SHOW_REPLIES[+rp.dataset.reply]; replyView(said); navigator.vibrate?.(10); return; }
      const act = e.target.closest("[data-sc]")?.dataset.sc;
      if (act === "close") closeShow();
      else if (act === "speak") speak(((card.head || "") + card.ja).replace(/[・\n]/g, "、"));
      else if (act === "reply") replyView();
      else if (act === "back") mainView();
      else if (act === "draw") drawView();
    };
    mainView();
  }

  window.Hotels = { list: getHotels, current: currentHotel, show: showHotel, edit: editHotel, stay };
  window.renderShow = renderShow;
  window.openShow = openShow;
  window.closeShow = closeShow;
})();
