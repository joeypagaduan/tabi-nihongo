// Help & emergency (#help): one tap from Home. Emergency numbers you can call straight from the page,
// your hotel's address to show someone, and big-print phrases for getting help.
(function () {
  const tel = (n) => "tel:" + String(n).replace(/[^\d+]/g, "");

  function renderHelp() {
    const hotel = window.Hotels?.current();
    const diet = pstore.get("diet", null);
    const hasDiet = !!(diet && ((diet.a || []).length || (diet.d || []).length));
    let n = 0;
    const flat = [];
    view.innerHTML = `<div id="helpPage">
      <h1 class="title">Help</h1>
      <p class="sub">In an emergency in Japan, call <b>110</b> for police or <b>119</b> for an ambulance or fire. Tap a number to call it.</p>

      <div class="calls">${HELP_CALLS.map(([en, ja, num, note], i) => `
        <a class="call ${i < 2 ? "urgent" : ""}" href="${tel(num)}">
          ${i < 2 ? `<span class="call-num">${esc(num)}</span>` : ""}
          <span class="call-text"><b>${esc(en)}</b><span class="jp">${esc(ja)}</span>${i >= 2 ? `<span class="call-line">${esc(num)}</span><small>${esc(note)}</small>` : ""}</span>
          ${icon("phone")}
        </a>`).join("")}
      </div>

      <h3 class="sec">Show someone where to take you</h3>
      <div class="showlist">
        ${hotel ? `<button class="showrow" data-help="hotel"><span><b class="jp">${esc(hotel.name)}</b><small>Your hotel${window.Hotels.stay(hotel) ? " · " + esc(window.Hotels.stay(hotel)) : ""}</small></span>${icon("expand")}</button>`
          : `<a class="showrow" href="#show/hotel"><span><b>Add your hotel</b><small>So you can show its address in Japanese if you get lost</small></span>${icon("chevron")}</a>`}
        <button class="showrow" data-help="embassy"><span><b class="jp">${esc(US_EMBASSY.ja)}</b><small>${esc(US_EMBASSY.en)}</small></span>${icon("expand")}</button>
        ${hasDiet ? `<a class="showrow" href="#show/diet"><span><b>Your allergy & diet card</b><small>Show it to staff or a doctor</small></span>${icon("chevron")}</a>` : ""}
      </div>

      ${Object.entries(HELP_PHRASES).map(([cat, list]) => `
        <h3 class="sec">${esc(cat)}</h3>
        <div class="showlist">${list.map((c) => { flat.push(c); return `
          <button class="showrow" data-help-say="${n++}"><span><b class="jp">${esc(c[0])}</b><small>${esc(c[2])}</small></span>${icon("expand")}</button>`; }).join("")}
        </div>`).join("")}
      <p class="fine">Numbers checked December 2026. 110 and 119 work from any phone in Japan. To call the hotline or the embassy from a phone on a non-Japanese plan, use the + numbers shown.</p></div>`;

    $("#helpPage").onclick = (e) => {
      const say = e.target.closest("[data-help-say]");
      if (say) { const [ja, ro, en] = flat[+say.dataset.helpSay]; openShow({ ja, ro, en }); return; }
      const what = e.target.closest("[data-help]")?.dataset.help;
      if (what === "hotel" && hotel) window.Hotels.show(hotel);
      else if (what === "embassy") openShow({ head: "ここに行きたいです。", ja: `${US_EMBASSY.ja}\n${US_EMBASSY.address}`, en: `I want to go here.\n${US_EMBASSY.en}`, plain: true, tel: HELP_CALLS[3][2], telLabel: "大使館に電話 · Call the embassy", label: "U.S. Embassy" });
    };
  }

  window.renderHelp = renderHelp;
})();
