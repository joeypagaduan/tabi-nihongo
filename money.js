// Money: yen converter (rate updates when online, works offline), tax calculator,
// price-tag vocabulary, and coins & notes.
(function () {
  const CURRENCIES = { USD: ["US dollar", "$"], CAD: ["Canadian dollar", "C$"], EUR: ["Euro", "€"], GBP: ["British pound", "£"], AUD: ["Australian dollar", "A$"] };
  // Rough fallback rates (yen per 1 unit) until the app can fetch a fresh rate.
  const FALLBACK = { USD: 150, CAD: 108, EUR: 165, GBP: 195, AUD: 98 };
  const RATE_URL = "https://open.er-api.com/v6/latest/USD";

  const fx = () => Object.assign({ cur: "USD", rates: null, at: 0 }, store.get("fx", null) || {});
  const rateOf = (f = fx()) => (f.rates && f.rates[f.cur]) || FALLBACK[f.cur];

  async function updateRates(quiet) {
    try {
      const res = await fetch(RATE_URL, { cache: "no-store" });
      const j = await res.json();
      if (j.result !== "success" || !j.rates?.JPY) throw new Error("bad response");
      const rates = {};
      for (const c of Object.keys(CURRENCIES)) if (j.rates[c]) rates[c] = j.rates.JPY / j.rates[c];
      store.set("fx", { ...fx(), rates, at: Date.now() });
      if (!quiet) toast("Exchange rate updated");
      return true;
    } catch {
      if (!quiet) toast(navigator.onLine ? "Couldn't update the rate right now" : "You're offline. Using the last saved rate.");
      return false;
    }
  }

  const fmtHome = (v, cur) => `${CURRENCIES[cur][1]}${v < 10 ? v.toFixed(2) : v < 1000 ? v.toFixed(2).replace(/\.00$/, "") : Math.round(v).toLocaleString("en-US")}`;
  const fmtYen = (v) => `¥${Math.round(v).toLocaleString("en-US")}`;
  const num = (s) => { const n = parseFloat(String(s).replace(/[^\d.]/g, "")); return isFinite(n) ? n : 0; };

  function renderMoney() {
    const f = fx(), rate = rateOf(f);
    const age = f.at ? new Date(f.at).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : null;
    const coins = [[1, "Aluminum, very light"], [5, "Gold color, hole in the middle"], [10, "Copper"], [50, "Silver, hole in the middle"], [100, "Silver"], [500, "Gold and silver, the biggest coin"]];
    const notes = [[1000, "Blue"], [5000, "Purple"], [10000, "Brown, the biggest note"]];
    view.innerHTML = `
      <h1 class="title">Money</h1>
      <p class="sub">Convert prices, work out tax, and read price tags.</p>

      <div class="spanel pad conv">
        <label class="cfield"><span>Japanese yen</span>
          <div class="cin"><b>¥</b><input id="cvYen" inputmode="decimal" autocomplete="off" value="1,000" aria-label="Amount in yen"></div></label>
        <div class="cswap" aria-hidden="true">${icon("swap")}</div>
        <label class="cfield"><span>
          <select id="cvCur" aria-label="Your currency">${Object.entries(CURRENCIES).map(([c, [n]]) => `<option value="${c}" ${c === f.cur ? "selected" : ""}>${c}: ${n}</option>`).join("")}</select></span>
          <div class="cin"><b>${CURRENCIES[f.cur][1]}</b><input id="cvHome" inputmode="decimal" autocomplete="off" aria-label="Amount in ${CURRENCIES[f.cur][0]}"></div></label>
        <div class="crate">
          <span>1 ${f.cur} = ¥${rate.toFixed(1)} · ${age ? `updated ${age}` : "estimate"}</span>
          <button class="linkbtn" id="cvUpdate">Update rate</button>
        </div>
      </div>

      <h3 class="sec">Quick guide</h3>
      <div class="qgrid">${[100, 500, 1000, 3000, 5000, 10000].map((y) => `<div><b>${fmtYen(y)}</b><span>≈ ${fmtHome(y / rate, f.cur)}</span></div>`).join("")}</div>

      <h3 class="sec">Tax calculator</h3>
      <div class="spanel pad">
        <label class="cfield"><span>Price before tax (税抜)</span>
          <div class="cin"><b>¥</b><input id="txIn" inputmode="decimal" autocomplete="off" value="1,000" aria-label="Price before tax in yen"></div></label>
        <div class="txout" id="txOut"></div>
        <p class="fine">Japan adds 10% sales tax, or 8% for takeout food and non-alcoholic drinks. Prices marked 税込 already include it.</p>
      </div>

      <h3 class="sec">Reading price tags</h3>
      <div class="list">${ALL_SIGNS.filter((s) => s.cat === "Prices & money").map((it) => itemCard(it)).join("")}</div>

      <h3 class="sec">Coins & notes</h3>
      <div class="coins">${coins.map(([v, d]) => `<div class="coin c${v}"><b>${v}</b><small>${esc(d)}</small></div>`).join("")}</div>
      <div class="notes">${notes.map(([v, d]) => `<div class="note n${v}"><b>¥${v.toLocaleString("en-US")}</b><small>${esc(d)}</small></div>`).join("")}</div>
      <div class="tip">
        <b>Money tips</b><br>
        • Carry some cash. Small restaurants, shrines and market stalls are often 現金のみ (cash only).<br>
        • A Suica or PASMO card (or Suica in your phone's wallet) pays for trains, buses, convenience stores and vending machines.<br>
        • ATMs at 7-Eleven and Japan Post accept most foreign cards.<br>
        • No tipping in Japan. Leaving extra can cause confusion.
      </div>
      <a class="primary" href="#practice/d-num-prices" style="margin-top:16px">${icon("practice")} Practice hearing prices</a>`;

    const yenIn = $("#cvYen"), homeIn = $("#cvHome"), cur = $("#cvCur");
    const fromYen = () => { homeIn.value = yenIn.value.trim() ? (num(yenIn.value) / rateOf()).toFixed(2) : ""; };
    const fromHome = () => { yenIn.value = homeIn.value.trim() ? Math.round(num(homeIn.value) * rateOf()).toLocaleString("en-US") : ""; };
    yenIn.oninput = fromYen;
    homeIn.oninput = fromHome;
    [yenIn, homeIn].forEach((el) => { el.onfocus = () => el.select(); });
    fromYen();
    cur.onchange = () => { store.set("fx", { ...fx(), cur: cur.value }); renderMoney(); };
    $("#cvUpdate").onclick = async () => { if (await updateRates()) renderMoney(); };

    const tx = $("#txIn");
    const tax = () => {
      const p = num(tx.value);
      $("#txOut").innerHTML = `
        <div><span>With 10% tax</span><b>${fmtYen(Math.floor(p * 1.1))}</b><small>≈ ${fmtHome(Math.floor(p * 1.1) / rateOf(), fx().cur)}</small></div>
        <div><span>With 8% tax (takeout food)</span><b>${fmtYen(Math.floor(p * 1.08))}</b><small>≈ ${fmtHome(Math.floor(p * 1.08) / rateOf(), fx().cur)}</small></div>`;
    };
    tx.oninput = tax;
    tx.onfocus = () => tx.select();
    tax();

    // Refresh a stale rate quietly in the background.
    if (navigator.onLine && Date.now() - f.at > 12 * 3600 * 1000) updateRates(true).then((ok) => { if (ok && location.hash === "#money") renderMoney(); });
  }

  window.renderMoney = renderMoney;
})();
