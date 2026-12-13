// Numbers & counters: practice items for prices, people, things, times, cards and train platforms.
// Readings are generated with Japanese sound changes (さんびゃく, ろっぴゃく, はっせん…).
(function () {
  const DIGITS = [["", ""], ["いち", "ichi"], ["に", "ni"], ["さん", "san"], ["よん", "yon"], ["ご", "go"], ["ろく", "roku"], ["なな", "nana"], ["はち", "hachi"], ["きゅう", "kyū"]];

  // 1–9999 as [kana, romaji] segments.
  function under10k(n) {
    const out = [];
    const th = Math.floor(n / 1000), h = Math.floor(n / 100) % 10, t = Math.floor(n / 10) % 10, o = n % 10;
    if (th) out.push(th === 1 ? ["せん", "sen"] : th === 3 ? ["さんぜん", "sanzen"] : th === 8 ? ["はっせん", "hassen"] : [DIGITS[th][0] + "せん", DIGITS[th][1] + "sen"]);
    if (h) out.push(h === 1 ? ["ひゃく", "hyaku"] : h === 3 ? ["さんびゃく", "sanbyaku"] : h === 6 ? ["ろっぴゃく", "roppyaku"] : h === 8 ? ["はっぴゃく", "happyaku"] : [DIGITS[h][0] + "ひゃく", DIGITS[h][1] + "hyaku"]);
    if (t || o) {
      let k = "", r = "";
      if (t) { k += (t === 1 ? "" : DIGITS[t][0]) + "じゅう"; r += (t === 1 ? "" : DIGITS[t][1]) + "jū"; }
      if (o) { k += DIGITS[o][0]; r += DIGITS[o][1]; }
      out.push([k, r]);
    }
    return out;
  }
  // Any number up to 99,999,999 (Japanese groups big numbers by 万 = 10,000).
  function reading(n) {
    const segs = [];
    const man = Math.floor(n / 10000), rest = n % 10000;
    if (man) { const m = under10k(man); segs.push([m.map((x) => x[0]).join("") + "まん", m.map((x) => x[1]).join("") + "man"]); }
    segs.push(...under10k(rest));
    return segs;
  }
  function yen(n) {
    const segs = reading(n);
    // 4 right before 円 is read よ: 4円 = よえん, 14円 = じゅうよえん
    if (n % 10 === 4) { const l = segs[segs.length - 1]; segs[segs.length - 1] = [l[0].replace(/よん$/, "よ"), l[1].replace(/yon$/, "yo")]; }
    return { kana: segs.map((s) => s[0]).join("") + "えん", ro: segs.map((s) => s[1]).join(" ") + " en" };
  }

  const items = { prices: [], people: [], things: [], times: [], cards: [] };
  const mk = (group, cat, key, ja, ro, en, note) => items[group].push(add({ id: `n:${cat}:${key}`, kind: "number", cat, ja, ro, en, note }));

  // Prices you'll actually see
  [4, 100, 150, 280, 300, 380, 500, 600, 750, 800, 980, 1000, 1200, 1500, 2000, 3000, 3800, 5000, 6800, 8000, 10000, 12000, 15800, 30000]
    .forEach((n) => { const r = yen(n); mk("prices", "Prices", n, r.kana, r.ro, `¥${n.toLocaleString("en-US")}`, `${n.toLocaleString("en-US")}円`); });

  // People: 〜人
  [["ひとり", "hitori"], ["ふたり", "futari"], ["さんにん", "san-nin"], ["よにん", "yo-nin"], ["ごにん", "go-nin"], ["ろくにん", "roku-nin"],
   ["ななにん", "nana-nin"], ["はちにん", "hachi-nin"], ["きゅうにん", "kyū-nin"], ["じゅうにん", "jū-nin"]]
    .forEach(([k, r], i) => mk("people", "People", i + 1, k, r, `${i + 1} ${i ? "people" : "person"}`, `${i + 1}人${i === 0 ? ": “Table for one” is ひとりです" : i === 6 ? ": also しちにん" : ""}`));

  // Things: 〜つ (the all-purpose counter, great for ordering)
  [["ひとつ", "hitotsu"], ["ふたつ", "futatsu"], ["みっつ", "mittsu"], ["よっつ", "yottsu"], ["いつつ", "itsutsu"], ["むっつ", "muttsu"],
   ["ななつ", "nanatsu"], ["やっつ", "yattsu"], ["ここのつ", "kokonotsu"], ["とお", "tō"]]
    .forEach(([k, r], i) => mk("things", "Things", i + 1, k, r, `${i + 1} (things)`, `${i + 1}つ: これをふたつください = Two of these, please`));

  // Times: 〜時 (o'clock) and 〜分 (minutes)
  [["いちじ", "ichi-ji"], ["にじ", "ni-ji"], ["さんじ", "san-ji"], ["よじ", "yo-ji"], ["ごじ", "go-ji"], ["ろくじ", "roku-ji"],
   ["しちじ", "shichi-ji"], ["はちじ", "hachi-ji"], ["くじ", "ku-ji"], ["じゅうじ", "jū-ji"], ["じゅういちじ", "jūichi-ji"], ["じゅうにじ", "jūni-ji"]]
    .forEach(([k, r], i) => mk("times", "Hours", i + 1, k, r, `${i + 1} o'clock`, `${i + 1}時${[4, 7, 9].includes(i + 1) ? ": an irregular one" : ""}`));
  [[1, "いっぷん", "ippun"], [2, "にふん", "ni-fun"], [3, "さんぷん", "san-pun"], [4, "よんぷん", "yon-pun"], [5, "ごふん", "go-fun"],
   [6, "ろっぷん", "roppun"], [8, "はっぷん", "happun"], [10, "じゅっぷん", "juppun"], [15, "じゅうごふん", "jūgo-fun"],
   [20, "にじゅっぷん", "nijuppun"], [30, "さんじゅっぷん", "sanjuppun"], [45, "よんじゅうごふん", "yonjūgo-fun"]]
    .forEach(([n, k, r]) => mk("times", "Minutes", n, k, r, `${n} minute${n > 1 ? "s" : ""}`, `${n}分${n === 30 ? ": or はん (half past)" : ""}`));

  // Cards & tickets: 〜枚 (flat things) and train platforms: 〜番線
  [["いちまい", "ichi-mai"], ["にまい", "ni-mai"], ["さんまい", "san-mai"], ["よんまい", "yon-mai"], ["ごまい", "go-mai"],
   ["ろくまい", "roku-mai"], ["ななまい", "nana-mai"], ["はちまい", "hachi-mai"], ["きゅうまい", "kyū-mai"], ["じゅうまい", "jū-mai"]]
    .forEach(([k, r], i) => mk("cards", "Cards & tickets", i + 1, k, r, `${i + 1} card${i ? "s" : ""} / ticket${i ? "s" : ""}`, `${i + 1}枚: for flat things like cards, tickets and paper`));
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].forEach((n) => {
    const r = reading(n)[0];
    mk("cards", "Platforms", n, r[0] + "ばんせん", r[1] + "-bansen", `Platform ${n}`, `${n}番線`);
  });

  window.NUMBERS = { ...items, all: Object.values(items).flat(), reading, yen };
})();
