const fs = require("fs");
eval(fs.readFileSync(process.argv[2], "utf8").replace(/^const /gm, "globalThis."));
const R = JSON.parse(fs.readFileSync(process.argv[3], "utf8"));
const ro = {};
for (const t of [PHRASES, SIGNS, SLANG, MTG]) for (const list of Object.values(t)) for (const [ja, r] of list) ro[ja] = r;
for (const list of Object.values(SHOW_CARDS)) for (const [ja, r] of list) ro[ja] = r;
const Y = { "きゃ": "kya", "きゅ": "kyu", "きょ": "kyo", "しゃ": "sha", "しゅ": "shu", "しょ": "sho", "ちゃ": "cha", "ちゅ": "chu", "ちょ": "cho", "にゃ": "nya", "にゅ": "nyu", "にょ": "nyo", "ひゃ": "hya", "ひゅ": "hyu", "ひょ": "hyo", "みゃ": "mya", "みゅ": "myu", "みょ": "myo", "りゃ": "rya", "りゅ": "ryu", "りょ": "ryo", "ぎゃ": "gya", "ぎゅ": "gyu", "ぎょ": "gyo", "じゃ": "ja", "じゅ": "ju", "じょ": "jo", "びゃ": "bya", "びゅ": "byu", "びょ": "byo", "ぴゃ": "pya", "ぴゅ": "pyu", "ぴょ": "pyo", "てぃ": "ti", "でぃ": "di", "ふぁ": "fa", "ふぃ": "fi", "ふぇ": "fe", "ふぉ": "fo", "うぃ": "wi", "うぇ": "we", "しぇ": "she", "じぇ": "je", "ちぇ": "che", "ゔぃ": "vi", "ゔ": "vu" };
const M = "あa いi うu えe おo かka きki くku けke こko さsa しshi すsu せse そso たta ちchi つtsu てte とto なna にni ぬnu ねne のno はha ひhi ふfu へhe ほho まma みmi むmu めme もmo やya ゆyu よyo らra りri るru れre ろro わwa をo んn がga ぎgi ぐgu げge ごgo ざza じji ずzu ぜze ぞzo だda ぢji づzu でde どdo ばba びbi ぶbu べbe ぼbo ぱpa ぴpi ぷpu ぺpe ぽpo ぁa ぃi ぅu ぇe ぉo".split(" ").reduce((o, x) => (o[x[0]] = x.slice(1), o), {});
function toRo(k) {
  let out = "";
  for (let i = 0; i < k.length; i++) {
    const two = k.slice(i, i + 2);
    if (Y[two]) { out += Y[two]; i++; continue; }
    const c = k[i];
    if (c === "っ") { const nx = toRo(k.slice(i + 1, i + 3)); out += nx[0] || ""; continue; }
    if (c === "ー") { out += out.slice(-1); continue; }
    out += M[c] ?? (/[ァ-ヶ]/.test(c) ? "" : c);
  }
  return out;
}
const canon = (s) => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z]/g, "")
  .replace(/wa/g, "ha").replace(/ha/g, "ha").replace(/([aeiou])\1+/g, "$1").replace(/ou/g, "o").replace(/ei/g, "e").replace(/nn/g, "n").replace(/wo/g, "o").replace(/e(?=[^aeiou]|$)/g, "e");
// particles: は→wa, へ→e, を→o: compare loosely by mapping both sides
const loose = (s) => canon(s).replace(/he/g, "e").replace(/ha/g, "a").replace(/wa/g, "a").replace(/mm/g, "nm");
let bad = 0;
for (const [ja, kana] of Object.entries(R)) {
  if (!ro[ja]) continue;
  const a = loose(toRo(kana)), b = loose(ro[ja].replace(/\(.*?\)/g, ""));
  if (a !== b) { bad++; console.log(ja, "|", kana, "|", ro[ja]); }
}
console.log("mismatches:", bad, "of", Object.keys(R).length);
