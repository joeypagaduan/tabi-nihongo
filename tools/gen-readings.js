// Generates kana readings for every speakable phrase-like item (phrases, signs, slang, MagicCon, show cards).
const kuromoji = require("kuromoji");
const fs = require("fs");
const src = fs.readFileSync(process.argv[2], "utf8").replace(/^const /gm, "globalThis.");
eval(src);
const toHira = (s) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
const texts = new Set();
for (const t of [PHRASES, SIGNS, SLANG, MTG]) for (const list of Object.values(t)) for (const [ja] of list) texts.add(ja);
for (const list of Object.values(SHOW_CARDS)) for (const [ja] of list) texts.add(ja);
kuromoji.builder({ dicPath: require("path").dirname(require.resolve("kuromoji/package.json")) + "/dict" }).build((err, tk) => {
  if (err) throw err;
  const out = {};
  let unknown = [];
  for (const ja of texts) {
    if (/[＿_]/.test(ja) || ja.includes("→")) continue;
    if (/^[ぁ-ゖー\s、。！？!?・〜「」（）()]+$/.test(ja)) continue; // already all hiragana
    const r = tk.tokenize(ja).map((t) => {
      if (t.reading && t.reading !== "*") return toHira(t.reading);
      if (/^[ぁ-ゖァ-ヶー]+$/.test(t.surface_form)) return toHira(t.surface_form);
      if (/[一-龯]/.test(t.surface_form)) unknown.push(t.surface_form + " in " + ja);
      return t.surface_form;
    }).join("");
    if (r !== ja) out[ja] = r;
  }
  fs.writeFileSync(process.argv[3], JSON.stringify(out, null, 0));
  console.log(Object.keys(out).length, "readings; unknown kanji:", unknown.length, unknown.slice(0, 20));
});
