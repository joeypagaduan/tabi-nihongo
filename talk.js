// Speak & listen: role-play conversations, prices by ear, and the daily warm-up.
// Conversations: the other person's lines are spoken (and shown), and on your turn you answer
// out loud; any of a few natural answers is accepted. Prices by ear: hear a price, type it.
// Warm-up: a short daily set of due reviews plus phrases for the day's plans, with shadowing.
(function () {
  // ---------- Conversations ----------
  // { them: [japanese, kana to speak, romaji, english], show?: "¥980" } is said to you;
  // { you: "what to say", say: [[japanese, kana, romaji], …], note?: "scene change" } is your turn.
  const TALKS = [
    { id: "trade", icon: "🃏", title: "Card trading at MagicCon", where: "At a dealer's table in the hall", lines: [
      { you: "Ask if they'd like to trade", say: [["トレードしませんか？", "トレードしませんか", "torēdo shimasen ka?"], ["トレードできますか？", "トレードできますか", "torēdo dekimasu ka?"]] },
      { them: ["いいですよ。何を探していますか？", "いいですよ。なにをさがしていますか？", "ii desu yo. nani o sagashite imasu ka?", "Sure. What are you looking for?"] },
      { you: "Say you're looking for this card (you show it on your phone)", say: [["このカードを探しています", "このカードをさがしています", "kono kādo o sagashite imasu"], ["これを探しています", "これをさがしています", "kore o sagashite imasu"]] },
      { them: ["ありますよ。英語版と日本語版、どちらがいいですか？", "ありますよ。えいごばんとにほんごばん、どちらがいいですか？", "arimasu yo. eigo-ban to nihongo-ban, dochira ga ii desu ka?", "I have it. English or Japanese version?"] },
      { you: "Ask for the Japanese version", say: [["日本語版をお願いします", "にほんごばんをおねがいします", "nihongo-ban o onegai shimasu"], ["日本語版がいいです", "にほんごばんがいいです", "nihongo-ban ga ii desu"]] },
      { them: ["はい、どうぞ。状態もきれいですよ。", "はい、どうぞ。じょうたいもきれいですよ。", "hai, dōzo. jōtai mo kirei desu yo.", "Here you go. It's in nice condition too."] },
      { you: "Ask how much it is", say: [["いくらですか？", "いくらですか", "ikura desu ka?"], ["これはいくらですか？", "これはいくらですか", "kore wa ikura desu ka?"]] },
      { them: ["三千円です。", "さんぜんえんです。", "sanzen en desu.", "It's 3,000 yen."], show: "¥3,000" },
      { you: "Ask if it could be a little cheaper", say: [["少し安くなりますか？", "すこしやすくなりますか", "sukoshi yasuku narimasu ka?"], ["ちょっと安くなりますか？", "ちょっとやすくなりますか", "chotto yasuku narimasu ka?"]] },
      { them: ["じゃあ、二千五百円でどうですか？", "じゃあ、にせんごひゃくえんでどうですか？", "jā, nisen gohyaku en de dō desu ka?", "How about 2,500 yen, then?"], show: "¥2,500" },
      { you: "Say that works, please", say: [["それでお願いします", "それでおねがいします", "sore de onegai shimasu"], ["はい、お願いします", "はい、おねがいします", "hai, onegai shimasu"]] },
      { them: ["ありがとうございます！楽しんでください！", "ありがとうございます！たのしんでください！", "arigatō gozaimasu! tanoshinde kudasai!", "Thank you! Have fun!"] },
    ] },
    { id: "konbini", icon: "🏪", title: "Konbini checkout", where: "At the till in a 7-Eleven", lines: [
      { them: ["いらっしゃいませ。袋はご利用ですか？", "いらっしゃいませ。ふくろはごりようですか？", "irasshaimase. fukuro wa go-riyō desu ka?", "Welcome. Do you need a bag?"] },
      { you: "Politely say you don't need one", say: [["大丈夫です", "だいじょうぶです", "daijōbu desu"], ["袋はいりません", "ふくろはいりません", "fukuro wa irimasen"], ["いりません", "いりません", "irimasen"]] },
      { them: ["お弁当は温めますか？", "おべんとうはあたためますか？", "o-bentō wa atatamemasu ka?", "Shall I heat up your bento?"] },
      { you: "Say yes, please", say: [["お願いします", "おねがいします", "onegai shimasu"], ["はい、お願いします", "はい、おねがいします", "hai, onegai shimasu"]] },
      { them: ["ポイントカードはお持ちですか？", "ポイントカードはおもちですか？", "pointo kādo wa o-mochi desu ka?", "Do you have a point card?"] },
      { you: "Say no, you don't", say: [["ないです", "ないです", "nai desu"], ["いいえ、ないです", "いいえ、ないです", "iie, nai desu"], ["持っていません", "もっていません", "motte imasen"]] },
      { them: ["九百八十円です。", "きゅうひゃくはちじゅうえんです。", "kyūhyaku hachijū en desu.", "That's 980 yen."], show: "¥980" },
      { you: "Ask if you can pay by card", say: [["カードで払えますか？", "カードではらえますか", "kādo de haraemasu ka?"], ["カードは使えますか？", "カードはつかえますか", "kādo wa tsukaemasu ka?"], ["カードでお願いします", "カードでおねがいします", "kādo de onegai shimasu"]] },
      { them: ["はい、こちらにタッチしてください。", "はい、こちらにタッチしてください。", "hai, kochira ni tatchi shite kudasai.", "Yes, please tap here."] },
      { you: "Say thank you", say: [["ありがとうございます", "ありがとうございます", "arigatō gozaimasu"], ["どうも", "どうも", "dōmo"]] },
    ] },
    { id: "ramen", icon: "🍜", title: "Ordering at a ramen shop", where: "Walking into a small restaurant", lines: [
      { them: ["いらっしゃいませ！何名様ですか？", "いらっしゃいませ！なんめいさまですか？", "irasshaimase! nan-mei-sama desu ka?", "Welcome! How many people?"] },
      { you: "Say two people", say: [["二人です", "ふたりです", "futari desu"], ["二人", "ふたり", "futari"]] },
      { them: ["こちらへどうぞ。ご注文はお決まりですか？", "こちらへどうぞ。ごちゅうもんはおきまりですか？", "kochira e dōzo. go-chūmon wa o-kimari desu ka?", "This way, please. Are you ready to order?"] },
      { you: "Ask what they recommend", say: [["おすすめは何ですか？", "おすすめはなんですか", "osusume wa nan desu ka?"], ["おすすめは？", "おすすめは", "osusume wa?"]] },
      { them: ["醤油ラーメンがおすすめです。", "しょうゆラーメンがおすすめです。", "shōyu rāmen ga osusume desu.", "We recommend the soy-sauce ramen."] },
      { you: "Order two of those", say: [["それを二つください", "それをふたつください", "sore o futatsu kudasai"], ["醤油ラーメンを二つください", "しょうゆラーメンをふたつください", "shōyu rāmen o futatsu kudasai"], ["二つください", "ふたつください", "futatsu kudasai"], ["それを二つお願いします", "それをふたつおねがいします", "sore o futatsu onegai shimasu"]] },
      { them: ["かしこまりました。お飲み物はいかがですか？", "かしこまりました。おのみものはいかがですか？", "kashikomarimashita. o-nomimono wa ikaga desu ka?", "Certainly. Anything to drink?"] },
      { you: "Ask for water, please", say: [["お水をください", "おみずをください", "o-mizu o kudasai"], ["水をお願いします", "みずをおねがいします", "mizu o onegai shimasu"], ["お水お願いします", "おみずおねがいします", "o-mizu onegai shimasu"]] },
      { them: ["はい、少々お待ちください。", "はい、しょうしょうおまちください。", "hai, shōshō o-machi kudasai.", "Yes, one moment please."] },
      { you: "Ask for the bill", note: "After the meal…", say: [["お会計お願いします", "おかいけいおねがいします", "o-kaikei onegai shimasu"], ["お会計をお願いします", "おかいけいをおねがいします", "o-kaikei o onegai shimasu"]] },
      { them: ["二千四百円です。", "にせんよんひゃくえんです。", "nisen yonhyaku en desu.", "That's 2,400 yen."], show: "¥2,400" },
      { you: "Thank them for the meal as you leave", say: [["ごちそうさまでした", "ごちそうさまでした", "gochisōsama deshita"]] },
      { them: ["ありがとうございました！", "ありがとうございました！", "arigatō gozaimashita!", "Thank you very much!"] },
    ] },
    { id: "hotel", icon: "🏨", title: "Hotel check-in", where: "At the front desk", lines: [
      { them: ["いらっしゃいませ。チェックインですか？", "いらっしゃいませ。チェックインですか？", "irasshaimase. chekku-in desu ka?", "Welcome. Checking in?"] },
      { you: "Say yes, you'd like to check in", say: [["はい、チェックインをお願いします", "はい、チェックインをおねがいします", "hai, chekku-in o onegai shimasu"], ["チェックインお願いします", "チェックインおねがいします", "chekku-in onegai shimasu"]] },
      { them: ["ご予約はされていますか？", "ごよやくはされていますか？", "go-yoyaku wa sarete imasu ka?", "Do you have a reservation?"] },
      { you: "Say yes, you have a reservation", say: [["はい、予約しています", "はい、よやくしています", "hai, yoyaku shite imasu"], ["予約しています", "よやくしています", "yoyaku shite imasu"]] },
      { them: ["パスポートを見せていただけますか？", "パスポートをみせていただけますか？", "pasupōto o misete itadakemasu ka?", "May I see your passport?"] },
      { you: "Hand it over: “here you are”", say: [["はい、どうぞ", "はい、どうぞ", "hai, dōzo"]] },
      { them: ["ありがとうございます。朝食は七時からです。", "ありがとうございます。ちょうしょくはしちじからです。", "arigatō gozaimasu. chōshoku wa shichi-ji kara desu.", "Thank you. Breakfast starts at 7."] },
      { you: "Ask what time check-out is", say: [["チェックアウトは何時ですか？", "チェックアウトはなんじですか", "chekku-auto wa nan-ji desu ka?"]] },
      { them: ["十一時です。", "じゅういちじです。", "jūichi-ji desu.", "11 o'clock."] },
      { you: "Ask if you can leave your luggage with them", say: [["荷物を預けられますか？", "にもつをあずけられますか", "nimotsu o azukeraremasu ka?"], ["荷物を預かってもらえますか？", "にもつをあずかってもらえますか", "nimotsu o azukatte moraemasu ka?"], ["荷物を預けてもいいですか？", "にもつをあずけてもいいですか", "nimotsu o azukete mo ii desu ka?"]] },
      { them: ["はい、フロントでお預かりします。", "はい、フロントでおあずかりします。", "hai, furonto de o-azukari shimasu.", "Yes, we'll keep it at the front desk."] },
      { you: "Say thank you", say: [["ありがとうございます", "ありがとうございます", "arigatō gozaimasu"]] },
    ] },
    { id: "train", icon: "🚃", title: "Train to MagicCon", where: "At Tokyo Station, asking a station worker", lines: [
      { you: "Say excuse me, and ask where the Keiyō Line is", say: [["すみません、京葉線はどこですか？", "すみません、けいようせんはどこですか", "sumimasen, keiyō-sen wa doko desu ka?"], ["京葉線はどこですか？", "けいようせんはどこですか", "keiyō-sen wa doko desu ka?"]] },
      { them: ["京葉線は地下です。あのエスカレーターを降りてください。", "けいようせんはちかです。あのエスカレーターをおりてください。", "keiyō-sen wa chika desu. ano esukarētā o orite kudasai.", "The Keiyō Line is underground. Take that escalator down."] },
      { you: "Ask if this train stops at Kaihin-Makuhari", say: [["この電車は海浜幕張に止まりますか？", "このでんしゃはかいひんまくはりにとまりますか", "kono densha wa kaihin-makuhari ni tomarimasu ka?"], ["海浜幕張に止まりますか？", "かいひんまくはりにとまりますか", "kaihin-makuhari ni tomarimasu ka?"]] },
      { them: ["はい、止まります。三十分ぐらいですよ。", "はい、とまります。さんじゅっぷんぐらいですよ。", "hai, tomarimasu. sanjuppun gurai desu yo.", "Yes, it stops there. About 30 minutes."] },
      { you: "Ask how much the ticket is", say: [["切符はいくらですか？", "きっぷはいくらですか", "kippu wa ikura desu ka?"], ["いくらですか？", "いくらですか", "ikura desu ka?"]] },
      { them: ["五百八十円です。スイカでも乗れますよ。", "ごひゃくはちじゅうえんです。スイカでものれますよ。", "gohyaku hachijū en desu. suika demo noremasu yo.", "580 yen. You can use Suica too."], show: "¥580" },
      { you: "Thank them", say: [["ありがとうございました", "ありがとうございました", "arigatō gozaimashita"], ["ありがとうございます", "ありがとうございます", "arigatō gozaimasu"], ["どうもありがとうございます", "どうもありがとうございます", "dōmo arigatō gozaimasu"]] },
    ] },
  ];

  const talkStore = () => pstore.get("talk", {});
  function saveBest(key, score) {
    const t = talkStore(), x = t[key] || { best: 0, plays: 0 };
    t[key] = { best: Math.max(x.best || 0, score), plays: (x.plays || 0) + 1 };
    pstore.set("talk", t);
  }
  const canTalk = () => settings.speaking && !!window.Speech?.available();
  const turnsOf = (t) => t.lines.filter((l) => l.you).length;

  // Best match of what was heard against every accepted answer.
  function scoreTurn(line, alts) {
    let best = null;
    for (const [ja, kana] of line.say) {
      const r = Speech.score({ ja, kana }, alts);
      if (!best || r.score > best.score) best = r;
    }
    return best;
  }

  function renderTalkList() {
    const ts = talkStore();
    view.innerHTML = `
      <h1 class="title">Conversations</h1>
      <p class="sub">Role-play real moments of the trip. They speak, you answer out loud.${canTalk() ? "" : " Speaking practice is off or not available here, so you'll read your lines instead."}</p>
      <div class="dgrid">${TALKS.map((t) => {
        const n = turnsOf(t), best = ts[t.id]?.best;
        return `<a class="dtile" href="#talk/${t.id}">
          <span class="dic">${t.icon}</span>
          <b>${esc(t.title)}</b>
          <small>${esc(t.where)}</small>
          ${best != null ? `<span class="badge">Best ${Math.round(best * n)}/${n}</span>` : ""}
          <div class="bar"><i style="width:${(best || 0) * 100}%"></i></div>
        </a>`;
      }).join("")}</div>`;
  }

  function renderTalk(id) {
    const t = TALKS.find((x) => x.id === id);
    if (!t) { renderTalkList(); return; }
    const st = { i: 0, tries: 0, right: 0, turns: turnsOf(t), done: false };
    view.innerHTML = `
      <div class="talkhead">
        <a class="iconbtn" href="#talk" aria-label="All conversations">${icon("back")}</a>
        <div><b>${t.icon} ${esc(t.title)}</b><small>${esc(t.where)}</small></div>
      </div>
      <div class="chat" id="chat" aria-live="polite"></div>
      <div class="turn" id="turn"></div>`;
    const chat = $("#chat"), turn = $("#turn");
    const scroll = () => requestAnimationFrame(() => turn.scrollIntoView({ block: "end", behavior: reducedMotion() ? "auto" : "smooth" }));

    function bubbleThem(l) {
      const [ja, kana, ro, en] = l.them;
      const b = document.createElement("div");
      b.className = "bub them";
      b.innerHTML = `<div class="jp bja">${esc(ja)}</div>
        ${l.show ? `<div class="bshow">${esc(l.show)}</div>` : ""}
        <div class="bmore" hidden><span>${esc(ro)}</span><span>${esc(en)}</span></div>
        <div class="bbtns"><button class="psay small" data-b="say" aria-label="Hear it again">${icon("speaker")}</button>
          <button class="linkbtn" data-b="more">English</button></div>`;
      b.onclick = (e) => {
        const a = e.target.closest("[data-b]")?.dataset.b;
        if (a === "say") speak(kana);
        else if (a === "more") { const m = b.querySelector(".bmore"); m.hidden = !m.hidden; e.target.textContent = m.hidden ? "English" : "Hide"; }
      };
      chat.appendChild(b);
    }
    function bubbleYou(text, cls) {
      const b = document.createElement("div");
      b.className = "bub you " + cls;
      b.innerHTML = `<div class="jp bja">${esc(text)}</div>${cls === "good" ? `<span class="btick">${icon("check")}</span>` : ""}`;
      chat.appendChild(b);
    }

    function step() {
      while (st.i < t.lines.length && t.lines[st.i].them) {
        const l = t.lines[st.i];
        bubbleThem(l);
        st.i++;
        // Say it, and anything right after it, in one go.
        if (st.i >= t.lines.length || t.lines[st.i].you) speak(t.lines.slice(lastSpoken, st.i).filter((x) => x.them).map((x) => x.them[1]).join("、"));
      }
      lastSpoken = st.i;
      if (st.i >= t.lines.length) { finish(); return; }
      yourTurn(t.lines[st.i]);
      scroll();
    }
    let lastSpoken = 0;

    function yourTurn(l) {
      st.tries = 0;
      const [ja, , ro] = l.say[0];
      const answer = `<div class="reveal jp" hidden>${esc(ja)}<small>${esc(ro)}</small>${l.say.length > 1 ? `<small class="alts">or ${l.say.slice(1).map((x) => esc(x[0])).join(" · ")}</small>` : ""}</div>`;
      turn.innerHTML = `
        ${l.note ? `<div class="tnote">${esc(l.note)}</div>` : ""}
        <div class="tprompt"><small>Your turn</small><b>${esc(l.you)}</b></div>
        ${answer}
        ${canTalk() ? `
          <div class="speakbox">
            <button class="psay" data-t="model" aria-label="Hear a model answer">${icon("speaker")}</button>
            <button class="mic" data-t="mic" aria-label="Start speaking">${icon("mic")}</button>
            <button class="psay" data-t="shadow" aria-label="Hear it, then say it">${icon("repeat")}</button>
          </div>
          <div class="heard" id="theard">Tap the mic and say it</div>
          <div class="tbtns"><button class="linkbtn" data-t="hint">Show the Japanese</button><button class="linkbtn" data-t="skip">Skip</button></div>`
        : `<div class="tbtns"><button class="secondary" data-t="hint">Show the Japanese</button><button class="primary" data-t="next">Said it</button></div>`}`;
      const mic = turn.querySelector(".mic"), heard = $("#theard");
      const reveal = () => { turn.querySelector(".reveal").hidden = false; };
      const ui = (shadowing) => ({
        onSpeaking: () => { mic.classList.remove("listening"); heard.className = "heard"; heard.textContent = "Listen…"; },
        onStart: () => { mic.classList.add("listening"); heard.className = "heard"; heard.textContent = "Listening…"; },
        onInterim: (x) => { heard.textContent = x; },
        onDone: (alts) => {
          mic.classList.remove("listening");
          const r = scoreTurn(l, alts), ok = r.score >= Speech.PASS;
          window.Progress?.logSay(null, ok, shadowing);
          if (ok) {
            if (st.tries === 0 && !st.peeked) st.right++;
            window.Cheer?.sound();
            done(r.heard, "good");
            return;
          }
          st.tries++;
          if (st.tries >= 3) { reveal(); heard.className = "heard bad"; heard.innerHTML = `<b>Here's one way to say it</b>`; turn.querySelector(".tbtns").innerHTML = `<button class="primary" data-t="next">Continue</button>`; return; }
          const [cls, html] = Speech.resultHtml(r, ` · ${3 - st.tries} ${st.tries === 2 ? "try" : "tries"} left`);
          heard.className = "heard " + cls; heard.innerHTML = html;
        },
        onError: (m) => { mic.classList.remove("listening"); heard.className = "heard bad"; heard.textContent = m; },
        accept: (alts) => scoreTurn(l, alts).score >= Speech.PASS,
      });
      st.peeked = false;
      turn.onclick = async (e) => {
        const a = e.target.closest("[data-t]")?.dataset.t;
        if (!a) return;
        if (a === "hint") { reveal(); st.peeked = true; e.target.remove(); }
        else if (a === "model") { Speech.stop(); mic.classList.remove("listening"); st.peeked = true; speak(l.say[0][1]); }
        else if (a === "skip") { Speech.stop(); done(ja, "skipped"); }
        else if (a === "next") { Speech.stop(); if (!canTalk()) st.right++; done(ja, canTalk() ? "missed" : "good"); }
        else if (a === "mic") {
          if (mic.classList.contains("listening")) { Speech.finish(); return; }
          if (!(await Speech.ensureConsent())) return;
          window.speechSynthesis?.cancel();
          Speech.listen(ui(false));
        } else if (a === "shadow") {
          if (!(await Speech.ensureConsent())) return;
          st.peeked = true;
          Speech.shadow({ ja, kana: l.say[0][1] }, ui(true));
        }
      };
    }

    function done(text, cls) {
      bubbleYou(text, cls);
      window.Progress?.countAnswer();
      st.i++;
      turn.innerHTML = "";
      setTimeout(step, 350);
    }

    function finish() {
      if (st.done) return;
      st.done = true;
      saveBest(t.id, st.right / st.turns);
      const all = st.right === st.turns;
      if (all) window.Celebrate?.confetti(1800);
      const next = TALKS[(TALKS.indexOf(t) + 1) % TALKS.length];
      turn.innerHTML = `<div class="tdone">
          <b>${all ? "Perfect! 完璧！" : st.right >= st.turns / 2 ? "Nice work! よくできました" : "Good practice!"}</b>
          <span>${st.right} of ${st.turns} said right${canTalk() ? " on the first try, without help" : ""}</span>
        </div>
        <div class="rbtns">
          <button class="primary" data-t="again">Try it again</button>
          <a class="secondary" href="#talk/${next.id}">Next: ${esc(next.title)}</a>
        </div>`;
      turn.onclick = (e) => { if (e.target.closest("[data-t=again]")) renderTalk(t.id); };
      scroll();
    }

    step();
  }

  // ---------- Prices by ear ----------
  const EAR_LEVELS = [["easy", "Easy", "Round prices up to ¥1,000"], ["medium", "Medium", "Up to ¥10,000"], ["hard", "Hard", "Any price up to ¥50,000"]];
  const ROUND = 10;
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  function earPrice(level) {
    if (level === "easy") return Math.random() < 0.7 ? rnd(1, 10) * 100 : rnd(1, 19) * 50;
    if (level === "medium") return Math.random() < 0.5 ? rnd(10, 99) * 100 : rnd(11, 999) * 10;
    const r = Math.random();
    if (r < 0.3) return Math.floor(rnd(100, 5000) * 1.1); // tax-included prices like ¥1,078
    if (r < 0.6) return rnd(10, 500) * 100;
    return rnd(100, 49999);
  }

  function renderEar(level) {
    level = EAR_LEVELS.some(([k]) => k === level) ? level : ui.earLevel || "easy";
    ui.earLevel = level; saveUi();
    const best = talkStore()["ear-" + level]?.best;
    const st = { q: 0, right: 0, n: earPrice(level), checked: false };
    view.innerHTML = `
      <h1 class="title">Prices by ear</h1>
      <p class="sub">Hear a price, type the number, like at the till.${best != null ? ` Best: ${Math.round(best * ROUND)}/${ROUND}.` : ""}</p>
      <nav class="seg-scroll">${EAR_LEVELS.map(([k, l]) => `<a class="segtab ${k === level ? "on" : ""}" href="#ear/${k}">${l}</a>`).join("")}</nav>
      <p class="sub">${esc(EAR_LEVELS.find(([k]) => k === level)[2])}</p>
      ${canSpeak() ? "" : `<p class="muted pad">No Japanese voice found on this device, so prices can't be read out. Add a Japanese voice in your device's text-to-speech settings.</p>`}
      <div class="spanel pad ear" id="ear"></div>`;
    const box = $("#ear");
    const say = (slow) => speak(NUMBERS.yen(st.n).kana, { slow });

    function q() {
      st.checked = false;
      box.innerHTML = `
        <div class="earq">Price ${st.q + 1} of ${ROUND}</div>
        <div class="earplay">
          <button class="plisten" data-e="play" aria-label="Play the price">${icon("speaker")}</button>
          <button class="secondary small" data-e="slow">Slower</button>
        </div>
        <form id="earForm" class="earrow">
          <div class="cin"><b>¥</b><input id="earIn" inputmode="numeric" autocomplete="off" aria-label="The price you heard" placeholder="?"></div>
          <button class="primary" type="submit">Check</button>
        </form>
        <div id="earFb"></div>`;
      $("#earForm").onsubmit = (e) => { e.preventDefault(); check(); };
      setTimeout(() => say(false), 250);
      $("#earIn").focus({ preventScroll: true });
    }
    function check() {
      const inp = $("#earIn"), got = parseInt(inp.value.replace(/[^\d]/g, ""), 10);
      if (st.checked) { next(); return; }
      if (!isFinite(got)) { inp.focus(); return; }
      st.checked = true;
      const ok = got === st.n, r = NUMBERS.yen(st.n);
      if (ok) { st.right++; window.Cheer?.sound(); }
      window.Progress?.countAnswer();
      inp.disabled = true; inp.closest(".cin").classList.add(ok ? "right" : "wrong");
      $("#earFb").innerHTML = `<div class="earfb ${ok ? "good" : "bad"}">
          <b>${ok ? "Right!" : `It was ¥${st.n.toLocaleString("en-US")}`}</b>
          <span class="jp">${esc(r.kana)}</span><small>${esc(r.ro)}</small>
        </div>
        <button class="primary" data-e="next">${st.q + 1 < ROUND ? "Next price" : "See your score"}</button>`;
      $("#earFb [data-e=next]").focus({ preventScroll: true });
    }
    function next() {
      st.q++;
      if (st.q >= ROUND) { end(); return; }
      st.n = earPrice(level);
      q();
    }
    function end() {
      saveBest("ear-" + level, st.right / ROUND);
      if (st.right === ROUND) window.Celebrate?.confetti(1800);
      box.innerHTML = `<div class="tdone"><b>${st.right} of ${ROUND} right</b>
          <span>${st.right === ROUND ? "Perfect! You're ready for the till." : st.right >= 7 ? "Nice ears!" : "Numbers by ear are hard. Try Slower, and keep at it."}</span></div>
        <div class="rbtns"><button class="primary" data-e="again">Again</button>
        ${level !== "hard" ? `<a class="secondary" href="#ear/${level === "easy" ? "medium" : "hard"}">Try ${level === "easy" ? "Medium" : "Hard"}</a>` : ""}</div>`;
    }
    box.onclick = (e) => {
      const a = e.target.closest("[data-e]")?.dataset.e;
      if (a === "play") say(false);
      else if (a === "slow") say(true);
      else if (a === "next") next();
      else if (a === "again") renderEar(level);
    };
    q();
  }

  // ---------- Daily warm-up ----------
  // Up to 5 due reviews, then 3 phrases for today's plans (or the day's theme), picked once a day.
  const THEMES = [
    [/magic|mtg|\bcon\b|card|trade|draft|makuhari|badge/i, "MagicCon", () => ALL_MTG],
    [/hotel|check.?in|check.?out|ryokan|hostel/i, "the hotel", () => ALL_PHRASES.filter((p) => p.cat === "Hotel")],
    [/train|station|shinkansen|subway|metro|airport|flight|narita|haneda|\bline\b|bus/i, "getting around", () => ALL_PHRASES.filter((p) => ["Trains & subway", "Getting around"].includes(p.cat))],
    [/dinner|lunch|breakfast|restaurant|ramen|sushi|izakaya|food|eat|cafe|coffee|\bbar\b/i, "eating out", () => ALL_PHRASES.filter((p) => p.cat === "Restaurant")],
    [/shop|store|akihabara|market|buy|mall|don.?quijote|souvenir/i, "shopping", () => ALL_PHRASES.filter((p) => p.cat === "Shopping")],
  ];
  const ROTATION = [3, 2, 4, 0, 1, 2, 3]; // by weekday, when there's nothing planned
  const seeded = (seed) => () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };

  function warmupToday() {
    const today = dayKey();
    const w = pstore.get("warmup", null);
    if (w && w.day === today && Array.isArray(w.ids)) return w;
    const due = (window.Practice?.dueItems() || []).slice(0, 5);
    const plans = (pstore.get("plan", []) || []).filter((p) => p.date === today).map((p) => `${p.title} ${p.notes || ""}`).join(" ");
    let theme = THEMES.find(([re]) => plans && re.test(plans));
    const planned = !!theme;
    if (!theme) theme = THEMES[ROTATION[new Date().getDay()]];
    const rand = seeded(Number(today.replace(/-/g, "")) % 233280);
    const pool = theme[2]().filter((it) => Speech?.speakable(it) && !due.includes(it))
      .map((it) => ({ it, k: mastery(it.id) + rand() * 1.5 })).sort((a, b) => a.k - b.k).slice(0, 3).map((x) => x.it);
    const fresh = { day: today, ids: [...due, ...pool].map((it) => it.id), nDue: due.length, label: theme[1], planned, i: 0, right: 0, done: false };
    pstore.set("warmup", fresh);
    return fresh;
  }

  function homeCard() {
    const w = warmupToday();
    if (!w.ids.length) return "";
    if (w.done) return `<p class="caughtup">${icon("check")} Warm-up done for today. ${w.right}/${w.ids.length} said right.</p>`;
    const nTheme = w.ids.length - w.nDue;
    return `<h3 class="sec">Today's warm-up</h3>
      <a class="upnext warmcard" href="#warmup">
        <span class="upicon jp">朝</span>
        <span class="uptext"><small>About 2 min · hear it, say it</small>
          <b>${[w.nDue ? plural(w.nDue, "review") : "", nTheme ? `${nTheme} for ${esc(w.label)}${w.planned ? " today" : ""}` : ""].filter(Boolean).join(" + ")}</b>
          <span>${w.i ? `Resume · ${w.i} of ${w.ids.length} done` : "A quick start to the day"}</span></span>
        <span class="upgo">${icon("play")}</span>
      </a>`;
  }

  function renderWarmup() {
    const w = warmupToday();
    const save = () => pstore.set("warmup", w);
    view.innerHTML = `
      <div class="talkhead">
        <a class="iconbtn" href="#home" aria-label="Home">${icon("back")}</a>
        <div><b>Today's warm-up</b><small>${w.nDue ? `${plural(w.nDue, "review")}, then ` : ""}phrases for ${esc(w.label)}</small></div>
      </div>
      <div class="pbar warmbar"><i id="wbar"></i></div>
      <div class="spanel pad warm" id="warm"></div>`;
    const box = $("#warm");
    if (!w.ids.length) { box.innerHTML = `<div class="tdone"><b>Nothing to warm up today</b><span>No reviews are due. Try a conversation instead.</span></div><a class="primary" href="#talk">Conversations</a>`; return; }

    function show() {
      $("#wbar").style.width = `${(w.i / w.ids.length) * 100}%`;
      if (w.i >= w.ids.length) { end(); return; }
      const it = ITEMS.get(w.ids[w.i]);
      if (!it) { w.i++; save(); show(); return; }
      const isDue = w.i < w.nDue, talk = canTalk() && Speech.speakable(it);
      let counted = false;
      box.innerHTML = `
        <div class="wtag">${isDue ? "Review" : `For ${esc(w.label)}`} · ${w.i + 1} of ${w.ids.length}</div>
        <div class="jp wja">${esc(it.ja)}</div>
        <div class="wmore" ${talk ? "" : "hidden"}>
          ${it.kana ? `<div class="jp wkana">${esc(it.kana)}</div>` : ""}
          <div class="wro">${esc(it.ro)}</div><div class="wen">${esc(it.en)}</div>
        </div>
        ${talk ? `
          <div class="speakbox">
            <button class="psay" data-w="hear" aria-label="Hear it">${icon("speaker")}</button>
            <button class="mic" data-w="mic" aria-label="Start speaking">${icon("mic")}</button>
            <button class="psay" data-w="shadow" aria-label="Hear it, then say it">${icon("repeat")}</button>
          </div>
          <div class="heard" id="wheard">Tap ${icon("repeat", "inl")} to hear it and repeat</div>
          <div class="rbtns"><button class="primary" data-w="next">Next</button></div>`
        : `<div class="rbtns" id="wbtns"><button class="primary" data-w="reveal">Show answer</button></div>`}`;
      const mic = box.querySelector(".mic"), heard = $("#wheard");
      const ui = (shadowing) => ({
        onSpeaking: () => { mic.classList.remove("listening"); heard.className = "heard"; heard.textContent = "Listen…"; },
        onStart: () => { mic.classList.add("listening"); heard.className = "heard"; heard.textContent = "Now say it…"; },
        onInterim: (x) => { heard.textContent = x; },
        onDone: (alts) => {
          mic.classList.remove("listening");
          const r = Speech.score(it, alts), ok = r.score >= Speech.PASS;
          const [cls, html] = Speech.resultHtml(r);
          heard.className = "heard " + cls; heard.innerHTML = html;
          window.Progress?.logSay(it.id, ok, shadowing);
          if (!counted) {
            counted = true;
            if (ok) w.right++;
            window.Practice?.sayResult(it, ok ? "good" : "hard");
            window.Progress?.countAnswer();
            save();
          }
          if (ok) window.Cheer?.sound();
        },
        onError: (m) => { mic.classList.remove("listening"); heard.className = "heard bad"; heard.textContent = m; },
        accept: (alts) => Speech.score(it, alts).score >= Speech.PASS,
      });
      box.onclick = async (e) => {
        const a = e.target.closest("[data-w]")?.dataset.w;
        if (!a) return;
        if (a === "hear") { Speech.stop(); speakCard(it); }
        else if (a === "shadow") { if (await Speech.ensureConsent()) Speech.shadow(it, ui(true)); }
        else if (a === "mic") {
          if (mic.classList.contains("listening")) { Speech.finish(); return; }
          if (!(await Speech.ensureConsent())) return;
          window.speechSynthesis?.cancel();
          Speech.listen(ui(false));
        } else if (a === "reveal") {
          box.querySelector(".wmore").hidden = false;
          if (canSpeak() && it.kind !== "kanji") speakItem(it);
          $("#wbtns").innerHTML = `<button class="secondary" data-w="again">Again soon</button><button class="primary" data-w="got">Got it</button>`;
        } else if (a === "got" || a === "again") {
          if (a === "got") w.right++;
          window.Practice?.sayResult(it, a === "got" ? "good" : "miss");
          window.Progress?.countAnswer();
          w.i++; save(); show();
        } else if (a === "next") {
          Speech.stop(); window.speechSynthesis?.cancel();
          w.i++; save(); show();
        }
      };
      // Start shadowing straight away when you got here by a tap.
      if (talk && w.started) setTimeout(() => box.querySelector("[data-w=shadow]")?.click(), 300);
    }
    function end() {
      if (!w.done) { w.done = true; save(); window.Celebrate?.confetti(1600); }
      box.innerHTML = `<div class="tdone"><b>Warm-up done! おつかれさま</b><span>${w.right} of ${w.ids.length} right. See you tomorrow.</span></div>
        <div class="rbtns"><a class="primary" href="#home">Home</a><a class="secondary" href="#talk">Try a conversation</a></div>`;
    }
    w.started = false;
    show();
    // From the first tap on, each new card starts by saying the phrase and listening.
    box.addEventListener("click", (e) => { if (e.target.closest("[data-w=next], [data-w=shadow]")) w.started = true; }, { capture: true });
  }

  // ---------- Entry points ----------
  function practiceRow() {
    const w = warmupToday();
    return `<h3 class="sec">Speak & listen</h3>
      <div class="dgrid">
        <a class="dtile" href="#warmup"><span class="dic jp">朝</span><b>Today's warm-up</b>
          <small>${w.done ? "Done for today" : w.ids.length ? `${w.ids.length} items · about 2 min` : "Nothing due today"}</small></a>
        <a class="dtile" href="#talk"><span class="dic">${icon("chat")}</span><b>Conversations</b><small>${TALKS.length} trip moments, out loud</small></a>
        <a class="dtile" href="#ear"><span class="dic jp">円</span><b>Prices by ear</b><small>Hear it, type the number</small></a>
      </div>`;
  }

  window.Talk = { renderTalkList, renderTalk, renderEar, renderWarmup, homeCard, practiceRow, TALKS };
})();
