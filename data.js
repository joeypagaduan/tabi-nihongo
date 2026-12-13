// Content for the app. Romaji uses macrons (ō, ū) for long vowels.

const KANA_ROWS = [
  [["あ","a"],["い","i"],["う","u"],["え","e"],["お","o"]],
  [["か","ka"],["き","ki"],["く","ku"],["け","ke"],["こ","ko"]],
  [["さ","sa"],["し","shi"],["す","su"],["せ","se"],["そ","so"]],
  [["た","ta"],["ち","chi"],["つ","tsu"],["て","te"],["と","to"]],
  [["な","na"],["に","ni"],["ぬ","nu"],["ね","ne"],["の","no"]],
  [["は","ha"],["ひ","hi"],["ふ","fu"],["へ","he"],["ほ","ho"]],
  [["ま","ma"],["み","mi"],["む","mu"],["め","me"],["も","mo"]],
  [["や","ya"],null,["ゆ","yu"],null,["よ","yo"]],
  [["ら","ra"],["り","ri"],["る","ru"],["れ","re"],["ろ","ro"]],
  [["わ","wa"],null,null,null,["を","wo"]],
  [["ん","n"],null,null,null,null],
];

const DAKUTEN_ROWS = [
  [["が","ga"],["ぎ","gi"],["ぐ","gu"],["げ","ge"],["ご","go"]],
  [["ざ","za"],["じ","ji"],["ず","zu"],["ぜ","ze"],["ぞ","zo"]],
  [["だ","da"],["ぢ","ji"],["づ","zu"],["で","de"],["ど","do"]],
  [["ば","ba"],["び","bi"],["ぶ","bu"],["べ","be"],["ぼ","bo"]],
  [["ぱ","pa"],["ぴ","pi"],["ぷ","pu"],["ぺ","pe"],["ぽ","po"]],
];

const YOON_ROWS = [
  [["きゃ","kya"],["きゅ","kyu"],["きょ","kyo"]],
  [["しゃ","sha"],["しゅ","shu"],["しょ","sho"]],
  [["ちゃ","cha"],["ちゅ","chu"],["ちょ","cho"]],
  [["にゃ","nya"],["にゅ","nyu"],["にょ","nyo"]],
  [["ひゃ","hya"],["ひゅ","hyu"],["ひょ","hyo"]],
  [["みゃ","mya"],["みゅ","myu"],["みょ","myo"]],
  [["りゃ","rya"],["りゅ","ryu"],["りょ","ryo"]],
  [["ぎゃ","gya"],["ぎゅ","gyu"],["ぎょ","gyo"]],
  [["じゃ","ja"],["じゅ","ju"],["じょ","jo"]],
  [["びゃ","bya"],["びゅ","byu"],["びょ","byo"]],
  [["ぴゃ","pya"],["ぴゅ","pyu"],["ぴょ","pyo"]],
];

// Phrase: [japanese, romaji, english, note?]
const PHRASES = {
  "Basics": [
    ["こんにちは", "konnichiwa", "Hello"],
    ["おはようございます", "ohayō gozaimasu", "Good morning"],
    ["こんばんは", "konbanwa", "Good evening"],
    ["ありがとうございます", "arigatō gozaimasu", "Thank you", "Polite. Use this with staff and strangers."],
    ["すみません", "sumimasen", "Excuse me / Sorry", "Also how you call a waiter over. The most useful word in Japan."],
    ["はい / いいえ", "hai / iie", "Yes / No"],
    ["大丈夫です", "daijōbu desu", "I'm okay / No thanks", "Polite way to decline (bag, receipt, etc.)."],
    ["お願いします", "onegai shimasu", "Please", "Add after a noun to ask for it: 水、お願いします."],
    ["わかりません", "wakarimasen", "I don't understand"],
    ["英語を話せますか？", "eigo o hanasemasu ka?", "Do you speak English?"],
    ["もう一度お願いします", "mō ichido onegai shimasu", "Once more, please"],
    ["ゆっくりお願いします", "yukkuri onegai shimasu", "Slowly, please"],
    ["日本語が少しだけ話せます", "nihongo ga sukoshi dake hanasemasu", "I speak only a little Japanese"],
    ["さようなら", "sayōnara", "Goodbye", "Fairly formal. Staff will often say ありがとうございました instead."],
  ],
  "Restaurant": [
    ["二人です", "futari desu", "Two people", "Party size: 一人 hitori (1), 二人 futari (2), 三人 sannin (3), 四人 yonin (4)."],
    ["英語のメニューはありますか？", "eigo no menyū wa arimasu ka?", "Do you have an English menu?"],
    ["これをください", "kore o kudasai", "This one, please", "Point at the menu or the plastic food display."],
    ["おすすめは何ですか？", "osusume wa nan desu ka?", "What do you recommend?"],
    ["水をください", "mizu o kudasai", "Water, please"],
    ["生ビールをください", "nama bīru o kudasai", "Draft beer, please"],
    ["お会計お願いします", "okaikei onegai shimasu", "Check, please", "Usually you pay at the register by the door, not at the table."],
    ["カードで払えますか？", "kādo de haraemasu ka?", "Can I pay by card?"],
    ["美味しいです！", "oishii desu!", "It's delicious!"],
    ["いただきます", "itadakimasu", "(said before eating)"],
    ["ごちそうさまでした", "gochisōsama deshita", "Thanks for the meal", "Say it to the staff when you leave."],
    ["肉なしでお願いします", "niku nashi de onegai shimasu", "Without meat, please"],
    ["アレルギーがあります", "arerugī ga arimasu", "I have an allergy", "Put the food first: ピーナッツ (peanuts) アレルギーがあります."],
    ["店内で / 持ち帰りで", "tennai de / mochikaeri de", "Eat in / To go"],
    ["いらっしゃいませ！", "irasshaimase!", "Welcome! (you'll hear this)", "Shouted by staff when you walk in. You don't need to reply; a nod is fine."],
    ["何名様ですか？", "nanmei-sama desu ka?", "How many people? (you'll hear this)", "Hold up fingers and say 二人です, etc."],
    ["予約していません", "yoyaku shiteimasen", "I don't have a reservation"],
    ["どのくらい待ちますか？", "dono kurai machimasu ka?", "How long is the wait?"],
    ["注文お願いします", "chūmon onegai shimasu", "I'd like to order"],
    ["大盛りでお願いします", "ōmori de onegai shimasu", "Large portion, please", "Often free or cheap at ramen and rice-bowl shops."],
    ["おかわりください", "okawari kudasai", "A refill / another one, please"],
    ["辛くしないでください", "karaku shinaide kudasai", "Not spicy, please"],
    ["取り皿をください", "torizara o kudasai", "Small plates for sharing, please"],
    ["別々でお願いします", "betsubetsu de onegai shimasu", "Separate checks, please", "一緒で (issho de) = all together."],
    ["現金だけですか？", "genkin dake desu ka?", "Is it cash only?"],
  ],
  "Trains & subway": [
    ["＿線はどこですか？", "___ sen wa doko desu ka?", "Where is the ___ line?", "e.g. 銀座線 (Ginza-sen), 京葉線 (Keiyō-sen)."],
    ["この電車は＿に止まりますか？", "kono densha wa ___ ni tomarimasu ka?", "Does this train stop at ___?", "Important for express trains, which skip stations."],
    ["この電車は＿に行きますか？", "kono densha wa ___ ni ikimasu ka?", "Does this train go to ___?"],
    ["何番線ですか？", "nanbansen desu ka?", "Which platform?"],
    ["乗り換えはどこですか？", "norikae wa doko desu ka?", "Where do I transfer?"],
    ["何番出口ですか？", "nanban deguchi desu ka?", "Which exit number?"],
    ["切符はどこで買えますか？", "kippu wa doko de kaemasu ka?", "Where can I buy a ticket?"],
    ["チャージはどこでできますか？", "chāji wa doko de dekimasu ka?", "Where can I top up my card?"],
    ["カードが通りません", "kādo ga tōrimasen", "My card won't work (at the gate)", "Usually means low balance. Use the 精算機 (fare adjustment machine) by the gate."],
    ["降ります！", "orimasu!", "I'm getting off!", "Say it politely on a packed train while you squeeze toward the door."],
    ["終電は何時ですか？", "shūden wa nanji desu ka?", "When is the last train?"],
    ["次は＿です", "tsugi wa ___ desu", "Next stop is ___ (you'll hear this)", "Every announcement starts with 次は (tsugi wa)."],
    ["ドアが閉まります", "doa ga shimarimasu", "The doors are closing (you'll hear this)"],
  ],
  "Getting around": [
    ["＿はどこですか？", "___ wa doko desu ka?", "Where is ___?"],
    ["トイレはどこですか？", "toire wa doko desu ka?", "Where is the toilet?"],
    ["駅はどこですか？", "eki wa doko desu ka?", "Where is the station?"],
    ["＿までお願いします", "___ made onegai shimasu", "To ___, please", "For taxis. Showing the address on your phone works well too."],
    ["ここで止めてください", "koko de tomete kudasai", "Please stop here"],
    ["道に迷いました", "michi ni mayoimashita", "I'm lost"],
    ["右 / 左 / まっすぐ", "migi / hidari / massugu", "Right / Left / Straight ahead"],
    ["近いですか？", "chikai desu ka?", "Is it close?"],
    ["歩いて行けますか？", "aruite ikemasu ka?", "Can I walk there?"],
  ],
  "Shopping": [
    ["いくらですか？", "ikura desu ka?", "How much is it?"],
    ["これは何ですか？", "kore wa nan desu ka?", "What is this?"],
    ["見ているだけです", "miteiru dake desu", "I'm just looking"],
    ["袋はいりません", "fukuro wa irimasen", "I don't need a bag", "Bags usually cost a few yen now."],
    ["袋をください", "fukuro o kudasai", "A bag, please"],
    ["免税できますか？", "menzei dekimasu ka?", "Can I buy this tax-free?", "Bring your passport. Many shops sell tax-free to tourists."],
    ["試着してもいいですか？", "shichaku shite mo ii desu ka?", "Can I try it on?"],
    ["別のサイズはありますか？", "betsu no saizu wa arimasu ka?", "Do you have another size?"],
    ["温めますか？ → はい / いいえ", "atatamemasu ka?", "Shall I heat it up?", "Convenience store staff will ask this about bentō. Answer はい or 大丈夫です."],
  ],
  "Hotel": [
    ["チェックインお願いします", "chekkuin onegai shimasu", "Check-in, please"],
    ["予約しています", "yoyaku shiteimasu", "I have a reservation"],
    ["荷物を預けられますか？", "nimotsu o azukeraremasu ka?", "Can you hold my luggage?"],
    ["Wi-Fiのパスワードは何ですか？", "wai-fai no pasuwādo wa nan desu ka?", "What's the Wi-Fi password?"],
    ["チェックアウトは何時ですか？", "chekkuauto wa nanji desu ka?", "What time is check-out?"],
    ["タオルをもう一枚ください", "taoru o mō ichimai kudasai", "One more towel, please"],
  ],
  "Emergency": [
    ["助けて！", "tasukete!", "Help!"],
    ["救急車を呼んでください", "kyūkyūsha o yonde kudasai", "Please call an ambulance", "Dial 119 for ambulance or fire."],
    ["警察を呼んでください", "keisatsu o yonde kudasai", "Please call the police", "Dial 110 for police. Look for a 交番 (kōban), a small police box."],
    ["病院はどこですか？", "byōin wa doko desu ka?", "Where is a hospital?"],
    ["薬局はどこですか？", "yakkyoku wa doko desu ka?", "Where is a pharmacy?"],
    ["気分が悪いです", "kibun ga warui desu", "I feel sick"],
    ["ここが痛いです", "koko ga itai desu", "It hurts here", "Point to where it hurts."],
    ["財布をなくしました", "saifu o nakushimashita", "I lost my wallet"],
    ["パスポートをなくしました", "pasupōto o nakushimashita", "I lost my passport"],
  ],
  "Numbers": [
    ["一 いち", "ichi", "1"], ["二 に", "ni", "2"], ["三 さん", "san", "3"],
    ["四 よん", "yon", "4", "し (shi) also means 4, but sounds like 'death', so よん is preferred."],
    ["五 ご", "go", "5"], ["六 ろく", "roku", "6"],
    ["七 なな", "nana", "7", "Also read しち (shichi)."],
    ["八 はち", "hachi", "8"], ["九 きゅう", "kyū", "9"], ["十 じゅう", "jū", "10"],
    ["百 ひゃく", "hyaku", "100"], ["千 せん", "sen", "1,000"],
    ["万 まん", "man", "10,000", "Prices: 1万円 = ¥10,000."],
    ["円 えん", "en", "Yen"],
    ["ひとつ / ふたつ / みっつ", "hitotsu / futatsu / mittsu", "One / two / three (things)", "Use these when ordering: ビール、ふたつ (two beers)."],
  ],
};

// Sign: [text, reading, meaning, note?]
const SIGNS = {
  "Doors & facilities": [
    ["入口", "iriguchi", "Entrance"],
    ["出口", "deguchi", "Exit"],
    ["非常口", "hijōguchi", "Emergency exit"],
    ["押", "osu", "Push", "On doors. Often 押す."],
    ["引", "hiku", "Pull", "On doors. Often 引く."],
    ["お手洗い", "otearai", "Restroom", "Also トイレ (toire) or 化粧室 (keshōshitsu)."],
    ["男", "otoko", "Men", "Usually blue."],
    ["女", "onna", "Women", "Usually red."],
    ["男湯 / 女湯", "otokoyu / onnayu", "Men's bath / Women's bath", "At onsen and sentō. Check the curtain before you go in!"],
    ["流す", "nagasu", "Flush", "On toilet control panels."],
    ["止", "tomeru", "Stop", "The button on a toilet panel that stops the spray."],
    ["受付", "uketsuke", "Reception"],
    ["案内所", "annaijo", "Information desk"],
    ["エレベーター", "erebētā", "Elevator"],
  ],
  "Stations & trains": [
    ["駅", "eki", "Station"],
    ["改札", "kaisatsu", "Ticket gates"],
    ["切符", "kippu", "Ticket"],
    ["乗り場", "noriba", "Boarding area", "e.g. タクシー乗り場 (taxi stand), バス乗り場 (bus stop)."],
    ["乗換", "norikae", "Transfer"],
    ["番線", "bansen", "Track / platform", "e.g. 3番線 = platform 3."],
    ["地下鉄", "chikatetsu", "Subway"],
    ["各駅停車", "kakueki teisha", "Local (stops at every station)", "Often shortened to 各停 or 普通 (futsū)."],
    ["快速", "kaisoku", "Rapid", "Skips some stations."],
    ["急行", "kyūkō", "Express"],
    ["特急", "tokkyū", "Limited express", "Fastest. Often needs an extra ticket."],
    ["指定席", "shiteiseki", "Reserved seats"],
    ["自由席", "jiyūseki", "Non-reserved seats"],
    ["優先席", "yūsenseki", "Priority seats", "For elderly, pregnant or disabled passengers."],
    ["女性専用車", "josei sen'yōsha", "Women-only car", "Usually during rush hour."],
    ["精算機", "seisanki", "Fare adjustment machine", "Next to the gates. Use it if your card or ticket doesn't cover the fare."],
    ["チャージ", "chāji", "Top up (IC card)", "Station machines usually take cash only."],
    ["始発 / 終電", "shihatsu / shūden", "First train / Last train"],
    ["◯◯方面", "hōmen", "Bound for ◯◯", "Platform signs show the direction, e.g. 蘇我方面 = toward Soga."],
    ["東 / 西 / 南 / 北", "higashi / nishi / minami / kita", "East / West / South / North", "Station exits: 東口 (east exit), 北口 (north exit)."],
    ["口", "guchi / kuchi", "Exit / opening", "Means 'mouth'. Used for exits: 西口 = west exit."],
  ],
  "Shops & restaurants": [
    ["営業中", "eigyōchū", "Open"],
    ["準備中", "junbichū", "Closed (preparing)", "Hung on restaurant doors between lunch and dinner."],
    ["定休日", "teikyūbi", "Regular closing day"],
    ["営業時間", "eigyō jikan", "Business hours"],
    ["券売機", "kenbaiki", "Ticket machine", "At many ramen shops you buy a meal ticket here first, then give it to the staff."],
    ["食券", "shokken", "Meal ticket", "Bought from the 券売機. Hand it to staff or leave it on the counter."],
    ["呼出", "yobidashi", "Call button", "On restaurant tables. Press it to call the staff."],
    ["現金のみ", "genkin nomi", "Cash only"],
    ["税込", "zeikomi", "Tax included"],
    ["税抜", "zeinuki", "Tax not included", "Expect 10% more at the register (8% for takeout food)."],
    ["割引", "waribiki", "Discount", "e.g. 半額 (hangaku) = half price."],
    ["無料", "muryō", "Free (no charge)"],
    ["有料", "yūryō", "Paid / fee required"],
    ["大人 / 小人", "otona / shōni", "Adult / Child", "Seen on ticket machines and admission prices."],
    ["円", "en", "Yen"],
  ],
  "Warnings": [
    ["止まれ", "tomare", "Stop"],
    ["禁煙", "kin'en", "No smoking"],
    ["喫煙所", "kitsuensho", "Smoking area", "Smoking on the street is banned in many cities."],
    ["立入禁止", "tachiiri kinshi", "No entry"],
    ["撮影禁止", "satsuei kinshi", "No photography"],
    ["禁止", "kinshi", "Prohibited", "Anything + 禁止 = don't do it."],
    ["危険", "kiken", "Danger"],
    ["注意", "chūi", "Caution", "e.g. 足元注意 = watch your step."],
    ["故障中", "koshōchū", "Out of order"],
    ["使用中", "shiyōchū", "Occupied / in use"],
  ],
  "Food & menus": [
    ["肉", "niku", "Meat"],
    ["牛", "gyū", "Beef", "e.g. 牛丼 (gyūdon) = beef bowl."],
    ["豚", "buta / ton", "Pork", "e.g. 豚骨 (tonkotsu) = pork-bone broth."],
    ["鶏", "tori", "Chicken", "e.g. 焼き鳥 (yakitori)."],
    ["魚", "sakana", "Fish"],
    ["卵", "tamago", "Egg", "Also written 玉子."],
    ["ご飯", "gohan", "Rice / meal"],
    ["麺", "men", "Noodles"],
    ["水", "mizu", "Water", "Water is usually free and self-serve."],
    ["茶", "cha", "Tea", "お茶 (ocha) = green tea."],
    ["酒", "sake", "Alcohol / sake"],
    ["生", "nama", "Raw / draft", "生ビール = draft beer."],
    ["辛い", "karai", "Spicy"],
    ["大 / 中 / 小", "dai / chū / shō", "Large / Medium / Small", "Portion sizes, e.g. 大盛り (ōmori) = large serving."],
  ],
};

// MagicCon / Magic: The Gathering. Same format as phrases: [japanese, romaji, english, note?]
const MTG = {
  "MagicCon Tokyo": [
    ["幕張メッセ", "makuhari messe", "Makuhari Messe (the venue)"],
    ["海浜幕張駅", "kaihin-makuhari eki", "Kaihin-Makuhari Station", "Closest station, about a 5-minute walk to the venue."],
    ["京葉線", "keiyō-sen", "JR Keiyō Line", "The train line from Tokyo Station to Kaihin-Makuhari."],
    ["幕張メッセはどこですか？", "makuhari messe wa doko desu ka?", "Where is Makuhari Messe?"],
    ["海浜幕張に行きたいです", "kaihin-makuhari ni ikitai desu", "I want to go to Kaihin-Makuhari"],
    ["最後尾", "saikōbi", "End of the line", "Staff hold up signs saying this. Lines for promos and merch can be long."],
    ["列の最後尾はどこですか？", "retsu no saikōbi wa doko desu ka?", "Where's the end of the line?"],
    ["これは何の列ですか？", "kore wa nan no retsu desu ka?", "What is this line for?"],
    ["バッジの受け取りはどこですか？", "bajji no uketori wa doko desu ka?", "Where is badge pickup?"],
    ["サインをお願いできますか？", "sain o onegai dekimasu ka?", "Could I get your autograph?", "For artists and Pro Tour players."],
    ["写真を撮ってもいいですか？", "shashin o totte mo ii desu ka?", "May I take a photo?", "Always ask cosplayers first."],
    ["一緒に写真を撮ってもいいですか？", "issho ni shashin o totte mo ii desu ka?", "Can I take a photo with you?"],
    ["アメリカから来ました", "amerika kara kimashita", "I came from the US", "Swap in your country: イギリス (UK), カナダ (Canada), オーストラリア (Australia)."],
    ["荷物を預けられる場所はありますか？", "nimotsu o azukerareru basho wa arimasu ka?", "Is there somewhere to leave my bag?"],
  ],
  "At the table": [
    ["対戦しませんか？", "taisen shimasen ka?", "Want to play a match?"],
    ["統率者戦をしませんか？", "tōsotsusha-sen o shimasen ka?", "Want to play Commander?", "Many players also just say コマンダー."],
    ["フォーマットは何ですか？", "fōmatto wa nan desu ka?", "What format?"],
    ["よろしくお願いします", "yoroshiku onegai shimasu", "Have a good game (said before a match)", "Japanese players always say this and bow slightly. Say it back!"],
    ["ありがとうございました", "arigatō gozaimashita", "Thank you for the game (said after)", "Said instead of “GG”, win or lose."],
    ["じゃんけんで決めましょう", "janken de kimemashō", "Let's decide with rock-paper-scissors", "Often used instead of a die roll to decide who goes first. じゃんけん、ぽん！"],
    ["先攻 / 後攻", "senkō / kōkō", "Play first / Draw first"],
    ["先攻でお願いします", "senkō de onegai shimasu", "I'll play first"],
    ["キープします / マリガンします", "kīpu shimasu / marigan shimasu", "I'll keep / I'll mulligan"],
    ["カットお願いします", "katto onegai shimasu", "Please cut (my deck)", "You offer your shuffled deck to your opponent."],
    ["どうぞ", "dōzo", "Go ahead", "Passing priority, letting them continue."],
    ["対応ありますか？", "taiō arimasu ka?", "Any responses?"],
    ["通ります / 通します", "tōrimasu / tōshimasu", "It resolves / I'll let it resolve"],
    ["アタックします", "atakku shimasu", "I'm attacking"],
    ["ノーブロックです", "nō burokku desu", "No blocks"],
    ["ターンエンドです", "tān endo desu", "End of turn", "Pronounced like the English. Also just エンド."],
    ["ライフは何点ですか？", "raifu wa nanten desu ka?", "What's your life total?"],
    ["手札は何枚ですか？", "tefuda wa nanmai desu ka?", "How many cards in hand?"],
    ["このカードを見てもいいですか？", "kono kādo o mite mo ii desu ka?", "May I read this card?"],
    ["ジャッジお願いします！", "jajji onegai shimasu!", "Judge, please!", "Raise your hand and call out. Judges at a big event will usually speak English."],
    ["投了します", "tōryō shimasu", "I concede"],
  ],
  "Card terms": [
    ["クリーチャー", "kurīchā", "Creature"],
    ["インスタント / ソーサリー", "insutanto / sōsarī", "Instant / Sorcery"],
    ["エンチャント / アーティファクト", "enchanto / ātifakuto", "Enchantment / Artifact"],
    ["プレインズウォーカー", "pureinzuwōkā", "Planeswalker"],
    ["土地", "tochi", "Land", "基本土地 (kihon tochi) = basic land."],
    ["呪文", "jumon", "Spell"],
    ["能力", "nōryoku", "Ability"],
    ["対象", "taishō", "Target"],
    ["手札", "tefuda", "Hand"],
    ["墓地", "bochi", "Graveyard"],
    ["戦場", "senjō", "Battlefield"],
    ["追放", "tsuihō", "Exile"],
    ["ライブラリー", "raiburarī", "Library (deck)"],
    ["打ち消す", "uchikesu", "Counter (a spell)"],
    ["破壊する", "hakai suru", "Destroy"],
    ["生け贄に捧げる", "ikenie ni sasageru", "Sacrifice"],
    ["統率者", "tōsotsusha", "Commander"],
    ["飛行", "hikō", "Flying"],
    ["速攻", "sokkō", "Haste"],
    ["接死", "sesshi", "Deathtouch"],
    ["絆魂", "hankon", "Lifelink"],
    ["警戒", "keikai", "Vigilance"],
    ["先制攻撃", "sensei kōgeki", "First strike"],
    ["瞬速", "shunsoku", "Flash"],
    ["到達", "tōtatsu", "Reach"],
    ["呪禁", "jukin", "Hexproof"],
    ["破壊不能", "hakai funō", "Indestructible"],
    ["威迫", "ihaku", "Menace"],
    ["トランプル", "toranpuru", "Trample"],
    ["白 / 青 / 黒 / 赤 / 緑", "shiro / ao / kuro / aka / midori", "White / Blue / Black / Red / Green"],
    ["無色 / 多色", "mushoku / tashoku", "Colorless / Multicolor"],
    ["神話レア", "shinwa rea", "Mythic rare"],
  ],
  "Trading & shops": [
    ["トレードしませんか？", "torēdo shimasen ka?", "Want to trade?"],
    ["バインダーを見てもいいですか？", "baindā o mite mo ii desu ka?", "May I look through your binder?"],
    ["このカードを探しています", "kono kādo o sagashite imasu", "I'm looking for this card", "Show the card on your phone."],
    ["英語版 / 日本語版", "eigo-ban / nihongo-ban", "English version / Japanese version", "Japanese-language foils and Japan-only alternate art are great souvenirs."],
    ["英語版はありますか？", "eigo-ban wa arimasu ka?", "Do you have the English version?"],
    ["フォイル", "foiru", "Foil", "Shops often just write “Foil”."],
    ["状態はどうですか？", "jōtai wa dō desu ka?", "What condition is it in?"],
    ["シングル", "shinguru", "Singles", "Individual cards for sale."],
    ["買取", "kaitori", "We buy (buylist)", "The price the shop pays YOU. 販売 (hanbai) = selling price."],
    ["美品 / 傷あり", "bihin / kizu ari", "Near mint / Damaged"],
    ["在庫切れ", "zaiko-gire", "Out of stock"],
    ["枚", "mai", "Counter for cards", "一枚 (ichimai) = 1 card, 四枚 (yonmai) = a playset."],
    ["四枚ください", "yonmai kudasai", "Four of these, please"],
    ["ストレージ", "sutorēji", "Bulk bin", "Boxes of cheap cards to dig through."],
  ],
};

// Short guides shown above a category's list. Plain HTML.
const GUIDES = {
  "MagicCon Tokyo": {
    title: "MagicCon: Tokyo, May 14–16, 2027",
    open: true,
    html: `
<p><b>Where:</b> 幕張メッセ Makuhari Messe, Chiba (just east of Tokyo). Station: <b>海浜幕張 Kaihin-Makuhari</b> on the <b>JR 京葉線 Keiyō Line</b>, about a 5-minute walk.</p>
<p><b>Getting there from Tokyo Station:</b> about 30–40 min. The Keiyō Line platforms are a long underground walk (10–15 min) from the rest of Tokyo Station. Follow the red 京葉線 signs and leave extra time. Check that 海浜幕張 is on the train's list of stops.</p>
<p><b>Hours</b> (announced Dec 2026, may change):</p>
<ul>
  <li>Fri 5/14: 10:00–22:00 (exhibit hall until 19:00)</li>
  <li>Sat 5/15: 9:00–22:00 (exhibit hall until 19:00)</li>
  <li>Sun 5/16: 9:00–18:00</li>
</ul>
<p><b>Badge pickup</b> is at the venue only, starting Thu 5/13 12:00–18:00 (based on fan reports of the FAQ). Bring <b>photo ID</b> and your <b>confirmation email</b>. Picking up on Thursday skips the Friday-morning line.</p>
<p><b>What's there:</b> a Pro Tour on site, free play areas and the Command Zone (included with any badge), artists, Mana Stage panels and the official show store. The show store has a Japanese-language <i>Bloom Tender</i> promo, and badges include a <i>Farseek</i> promo.</p>
<p><b>Tips:</b> Hotels near Kaihin-Makuhari fill up fast. Grab onigiri from a コンビニ (convenience store) before lines get long. If you play late, check the time of the last train back to Tokyo.</p>
<p class="src">Always check the <a href="https://magic.wizards.com/en/news/announcements/magiccon-tokyo-where-titans-gather" target="_blank" rel="noopener">official announcement</a> for updates.</p>`,
  },
  "At the table": {
    title: "Playing with Japanese players",
    html: `
<p>Most players know game terms in English katakana (アタック, ブロック, ターンエンド), so you can get far with gestures and these phrases.</p>
<ul>
  <li>Start with a slight bow and <b>よろしくお願いします</b>. End with <b>ありがとうございました</b>, win or lose.</li>
  <li>Keep your play area tidy and announce actions clearly. Tap cards deliberately.</li>
  <li>Card text is in Japanese! Ask <b>このカードを見てもいいですか？</b>, then use your phone camera's translate or search the card name.</li>
</ul>`,
  },
  "Trading & shops": {
    title: "Buying cards in Japan",
    html: `
<ul>
  <li>Akihabara and other areas of Tokyo have many card shops, with singles in glass cases and binders.</li>
  <li><b>買取</b> is what the shop pays you; <b>販売</b> is what you pay. Don't mix them up when reading price lists!</li>
  <li>Japanese-language cards (especially foils and Japan-only alternate art) are popular collectibles.</li>
  <li>Prices usually include tax. Bring your passport: purchases over about ¥5,000 in one shop may qualify for tax-free.</li>
  <li>Smaller shops may be cash only (現金のみ).</li>
</ul>`,
  },
  "Trains & subway": {
    title: "How the trains work",
    html: `
<ul>
  <li><b>Get an IC card</b> (Suica or PASMO). On iPhone, add Suica in Apple Wallet. Otherwise buy one from a station ticket machine. It works on all trains, subways, buses, and most convenience stores.</li>
  <li>Tap in and out at the gates. Top up (<b>チャージ</b>) at station machines, usually with cash.</li>
  <li>Tokyo has two subway companies, <b>Tokyo Metro</b> and <b>Toei</b>. The same card works on both.</li>
  <li>Each station has a code: line letter plus number (e.g. Ginza Line <b>G09</b>). Easier than reading kanji!</li>
  <li><b>Check your exit</b> (A1, B3…) before leaving the platform. Big stations have dozens.</li>
  <li>Google Maps gives you the platform, the train and often the best car to board.</li>
  <li>Etiquette: line up at the floor markings, let people off first, no phone calls, and wear your backpack on your front on crowded trains.</li>
  <li>Rush hour is roughly 7:30–9:30 and 17:30–19:30. Last trains run around midnight.</li>
</ul>`,
  },
  "Restaurant": {
    title: "Restaurant basics",
    html: `
<ul>
  <li><b>No tipping</b>, ever. It can confuse staff.</li>
  <li>To call staff, raise your hand and say <b>すみません！</b> or press the table's call button (<b>呼出</b>).</li>
  <li>Many places let you order on a tablet or by QR code, often with an English option.</li>
  <li>At ramen and set-meal shops, buy a <b>食券</b> (meal ticket) from the machine by the door first.</li>
  <li>At izakaya (pubs), a small appetizer called <b>お通し</b> (otōshi) arrives unordered. It's a normal cover charge (about ¥300–600).</li>
  <li>Water or tea is free. Use the wet towel (おしぼり) on your hands.</li>
  <li>Pay at the register by the exit and put cash on the little tray.</li>
  <li>Don't stand chopsticks upright in rice or pass food chopstick to chopstick.</li>
</ul>`,
  },
};

// Common words. Word: [written, kana reading ("" if already kana), romaji, english, note?]
const WORDS = {
  "Essentials": [
    ["はい", "", "hai", "Yes"],
    ["いいえ", "", "iie", "No"],
    ["これ", "", "kore", "This (near me)"],
    ["それ", "", "sore", "That (near you)"],
    ["あれ", "", "are", "That (over there)"],
    ["ここ", "", "koko", "Here"],
    ["どこ", "", "doko", "Where"],
    ["何", "なに / なん", "nani / nan", "What"],
    ["いくら", "", "ikura", "How much (price)"],
    ["いつ", "", "itsu", "When"],
    ["私", "わたし", "watashi", "I / me"],
    ["お金", "おかね", "okane", "Money"],
    ["現金", "げんきん", "genkin", "Cash"],
    ["英語", "えいご", "eigo", "English (language)"],
    ["日本語", "にほんご", "nihongo", "Japanese (language)"],
    ["友達", "ともだち", "tomodachi", "Friend"],
    ["大丈夫", "だいじょうぶ", "daijōbu", "OK / all right"],
    ["名前", "なまえ", "namae", "Name"],
  ],
  "Food & drink": [
    ["水", "みず", "mizu", "Water"],
    ["お茶", "おちゃ", "ocha", "Green tea"],
    ["コーヒー", "", "kōhī", "Coffee"],
    ["ビール", "", "bīru", "Beer"],
    ["ご飯", "ごはん", "gohan", "Rice / a meal"],
    ["パン", "", "pan", "Bread"],
    ["肉", "にく", "niku", "Meat"],
    ["魚", "さかな", "sakana", "Fish"],
    ["野菜", "やさい", "yasai", "Vegetables"],
    ["卵", "たまご", "tamago", "Egg"],
    ["朝ご飯", "あさごはん", "asagohan", "Breakfast"],
    ["昼ご飯", "ひるごはん", "hirugohan", "Lunch"],
    ["晩ご飯", "ばんごはん", "bangohan", "Dinner"],
    ["美味しい", "おいしい", "oishii", "Delicious"],
    ["甘い", "あまい", "amai", "Sweet"],
    ["辛い", "からい", "karai", "Spicy"],
    ["冷たい", "つめたい", "tsumetai", "Cold (drink, food)"],
    ["お箸", "おはし", "ohashi", "Chopsticks"],
  ],
  "Places": [
    ["駅", "えき", "eki", "Station"],
    ["電車", "でんしゃ", "densha", "Train"],
    ["地下鉄", "ちかてつ", "chikatetsu", "Subway"],
    ["バス", "", "basu", "Bus"],
    ["タクシー", "", "takushī", "Taxi"],
    ["空港", "くうこう", "kūkō", "Airport"],
    ["ホテル", "", "hoteru", "Hotel"],
    ["トイレ", "", "toire", "Toilet"],
    ["コンビニ", "", "konbini", "Convenience store"],
    ["店", "みせ", "mise", "Shop / store"],
    ["病院", "びょういん", "byōin", "Hospital"],
    ["薬局", "やっきょく", "yakkyoku", "Pharmacy"],
    ["交番", "こうばん", "kōban", "Police box"],
    ["銀行", "ぎんこう", "ginkō", "Bank"],
    ["お寺", "おてら", "otera", "Buddhist temple"],
    ["神社", "じんじゃ", "jinja", "Shinto shrine"],
  ],
  "Directions & time": [
    ["右", "みぎ", "migi", "Right"],
    ["左", "ひだり", "hidari", "Left"],
    ["まっすぐ", "", "massugu", "Straight ahead"],
    ["前", "まえ", "mae", "In front / before"],
    ["後ろ", "うしろ", "ushiro", "Behind"],
    ["上", "うえ", "ue", "Above / up"],
    ["下", "した", "shita", "Below / down"],
    ["近い", "ちかい", "chikai", "Near"],
    ["遠い", "とおい", "tōi", "Far"],
    ["今", "いま", "ima", "Now"],
    ["今日", "きょう", "kyō", "Today"],
    ["明日", "あした", "ashita", "Tomorrow"],
    ["昨日", "きのう", "kinō", "Yesterday"],
    ["朝", "あさ", "asa", "Morning"],
    ["夜", "よる", "yoru", "Night"],
    ["何時", "なんじ", "nanji", "What time"],
    ["時間", "じかん", "jikan", "Time / hour(s)"],
  ],
  "Describing things": [
    ["大きい", "おおきい", "ōkii", "Big"],
    ["小さい", "ちいさい", "chiisai", "Small"],
    ["高い", "たかい", "takai", "Expensive / tall"],
    ["安い", "やすい", "yasui", "Cheap"],
    ["新しい", "あたらしい", "atarashii", "New"],
    ["古い", "ふるい", "furui", "Old (things)"],
    ["いい", "", "ii", "Good"],
    ["悪い", "わるい", "warui", "Bad"],
    ["暑い", "あつい", "atsui", "Hot (weather)"],
    ["寒い", "さむい", "samui", "Cold (weather)"],
    ["多い", "おおい", "ōi", "Many / a lot"],
    ["少ない", "すくない", "sukunai", "Few / little"],
    ["速い", "はやい", "hayai", "Fast"],
    ["遅い", "おそい", "osoi", "Slow / late"],
    ["楽しい", "たのしい", "tanoshii", "Fun"],
    ["可愛い", "かわいい", "kawaii", "Cute"],
    ["すごい", "", "sugoi", "Amazing"],
    ["忙しい", "いそがしい", "isogashii", "Busy"],
  ],
};

// Casual Japanese & slang (friendly, nothing offensive). Same format as phrases: [japanese, romaji, english, note?]
const SLANG = {
  "Reactions": [
    ["やばい！", "yabai!", "Whoa! / Amazing! / Uh-oh!", "Can be good or bad; tone tells you which. Hugely common."],
    ["マジで？", "maji de?", "Seriously? / For real?"],
    ["うそ！", "uso!", "No way!", "Literally “lie”, but it just means surprise. Not rude."],
    ["ほんとに？", "honto ni?", "Really?"],
    ["すげー！", "sugē!", "Awesome!", "Extra-casual すごい (sugoi). Say すごい if unsure."],
    ["うまい！", "umai!", "So good! / Tasty!", "For food, or for someone's skill: うまい！ = nice play!"],
    ["へえ〜", "hē", "Huh, interesting", "The classic “oh really?” listening noise."],
    ["なるほど", "naruhodo", "I see / That makes sense"],
    ["確かに", "tashika ni", "True / Good point"],
    ["いいね！", "ii ne!", "Nice! / Sounds good!"],
    ["ウケる", "ukeru", "That's hilarious", "Young people's slang."],
  ],
  "Chatting with friends": [
    ["めっちゃ", "meccha", "Super / really", "From Kansai dialect, now everywhere: めっちゃおいしい = super tasty."],
    ["超", "chō", "Super / very", "超かわいい = super cute."],
    ["まあまあ", "māmā", "So-so"],
    ["そうそう", "sō sō", "Yeah, exactly"],
    ["了解！", "ryōkai!", "Got it! / Roger!", "In texts often shortened to りょ."],
    ["よろしく！", "yoroshiku!", "Nice to meet you! / Counting on you!", "Casual form of よろしくお願いします."],
    ["どうも", "dōmo", "Thanks / Hey", "A quick, all-purpose thanks or hello."],
    ["乾杯！", "kanpai!", "Cheers!", "Wait until everyone has a drink before the first sip."],
    ["お疲れ！", "otsukare!", "Good work! / Cheers!", "Said at the end of a long day or event. Polite form: お疲れ様です."],
    ["じゃあね / またね", "jā ne / mata ne", "See ya / See you again"],
    ["草", "kusa", "lol", "Online only. Literally “grass”: ｗｗｗ looks like grass."],
  ],
  "Feelings": [
    ["お腹すいた", "onaka suita", "I'm hungry"],
    ["眠い", "nemui", "I'm sleepy"],
    ["疲れた", "tsukareta", "I'm beat / tired"],
    ["楽しかった！", "tanoshikatta!", "That was fun!"],
    ["最高！", "saikō!", "The best! / Awesome!"],
    ["ドキドキ", "dokidoki", "Heart pounding / so nervous", "Excited or nervous, like before a big match."],
    ["ぴえん", "pien", "Sad / teary (cute)", "Playful young slang, like the 🥺 emoji."],
    ["エモい", "emoi", "Gives me feels / nostalgic", "Young slang from “emotional”."],
  ],
  "Gamer & con slang": [
    ["推し", "oshi", "Your favorite (character, artist, idol)", "推しは誰？ = Who's your fave?"],
    ["オタク", "otaku", "Big fan / geek", "Mostly neutral today, often used about yourself."],
    ["沼", "numa", "A rabbit hole (hobby)", "Literally “swamp”. MTG沼にハマった = I fell deep into Magic."],
    ["ガチ", "gachi", "Hardcore / for real", "ガチデッキ = a serious competitive deck."],
    ["ネタ", "neta", "A joke / meme", "ネタデッキ = a fun or joke deck."],
    ["神", "kami", "God-tier / amazing", "Literally “god”: 神引き = a miracle draw, 神ゲー = an amazing game."],
    ["事故", "jiko", "A bad, unplayable hand", "Literally “accident”: 事故った = my draw went wrong."],
    ["引きが強い", "hiki ga tsuyoi", "Lucky draws", "Said when someone keeps drawing exactly what they need."],
    ["環境", "kankyō", "The meta", "Literally “environment”: 環境デッキ = a top meta deck."],
    ["デッキを回す", "dekki o mawasu", "To playtest a deck"],
    ["ドンマイ", "donmai", "Don't worry about it!", "From English “don't mind”. Kind thing to say when someone gets unlucky."],
    ["コスプレ", "kosupure", "Cosplay"],
  ],
};

GUIDES["Reactions"] = {
  title: "When to use slang",
  html: `
<ul>
  <li>This is <b>casual</b> Japanese: great with friends, other players at MagicCon, and people your age.</li>
  <li>With shop and hotel staff, strangers and older people, stick to the polite phrases (with です and ます).</li>
  <li>Not sure? A friendly <b>すごい！</b> or <b>いいね！</b> is always safe.</li>
  <li>Words like <b>やばい</b> depend on tone and context. Watch how others use them.</li>
</ul>`,
};

// ---------- Show cards: hand your phone to staff ----------
// [japanese, romaji, english]
const SHOW_CARDS = {
  "Help me": [
    ["日本語があまり話せません。", "Nihongo ga amari hanasemasen.", "I don't speak much Japanese."],
    ["ゆっくり話してください。", "Yukkuri hanashite kudasai.", "Please speak slowly."],
    ["ここに書いてください。", "Koko ni kaite kudasai.", "Please write it here."],
    ["英語を話せる人はいますか？", "Eigo o hanaseru hito wa imasu ka?", "Is there anyone who speaks English?"],
    ["道に迷いました。助けてください。", "Michi ni mayoimashita. Tasukete kudasai.", "I'm lost. Please help me."],
    ["トイレはどこですか？", "Toire wa doko desu ka?", "Where is the restroom?"],
  ],
  "Restaurant": [
    ["英語のメニューはありますか？", "Eigo no menyū wa arimasu ka?", "Do you have an English menu?"],
    ["おすすめは何ですか？", "Osusume wa nan desu ka?", "What do you recommend?"],
    ["これをください。", "Kore o kudasai.", "This one, please."],
    ["お水をください。", "Omizu o kudasai.", "Water, please."],
    ["お会計をお願いします。", "Okaikei o onegai shimasu.", "The check, please."],
    ["カードで払えますか？", "Kādo de haraemasu ka?", "Can I pay by card?"],
  ],
  "Getting around": [
    ["ここに行きたいです。", "Koko ni ikitai desu.", "I want to go here."],
    ["地図で教えてください。", "Chizu de oshiete kudasai.", "Please show me on the map."],
    ["この電車は海浜幕張駅に行きますか？", "Kono densha wa Kaihin-Makuhari-eki ni ikimasu ka?", "Does this train go to Kaihin-Makuhari Station? (MagicCon)"],
    ["幕張メッセまでお願いします。", "Makuhari Messe made onegai shimasu.", "To Makuhari Messe, please. (taxi)"],
    ["一番近い駅はどこですか？", "Ichiban chikai eki wa doko desu ka?", "Where is the nearest station?"],
    ["切符の買い方を教えてください。", "Kippu no kaikata o oshiete kudasai.", "Please show me how to buy a ticket."],
  ],
  "Hotel": [
    ["チェックインをお願いします。予約しています。", "Chekkuin o onegai shimasu. Yoyaku shite imasu.", "Check-in, please. I have a reservation."],
    ["荷物を預かってもらえますか？", "Nimotsu o azukatte moraemasu ka?", "Could you hold my luggage?"],
    ["Wi-Fiのパスワードを教えてください。", "Wai-fai no pasuwādo o oshiete kudasai.", "What's the Wi-Fi password?"],
    ["タクシーを呼んでもらえますか？", "Takushī o yonde moraemasu ka?", "Could you call a taxi for me?"],
  ],
  "Shops & MagicCon": [
    ["このカードを探しています。", "Kono kādo o sagashite imasu.", "I'm looking for this card."],
    ["このカードはいくらですか？", "Kono kādo wa ikura desu ka?", "How much is this card?"],
    ["トレードしませんか？", "Torēdo shimasen ka?", "Would you like to trade?"],
    ["見てもいいですか？", "Mite mo ii desu ka?", "May I look?"],
    ["写真を撮ってもいいですか？", "Shashin o totte mo ii desu ka?", "May I take a photo?"],
    ["免税できますか？", "Menzei dekimasu ka?", "Can I buy this tax-free?"],
  ],
  "Emergency": [
    ["救急車を呼んでください。", "Kyūkyūsha o yonde kudasai.", "Please call an ambulance."],
    ["病院に連れて行ってください。", "Byōin ni tsurete itte kudasai.", "Please take me to a hospital."],
    ["警察を呼んでください。", "Keisatsu o yonde kudasai.", "Please call the police."],
    ["財布をなくしました。", "Saifu o nakushimashita.", "I lost my wallet."],
    ["スマホをなくしました。", "Sumaho o nakushimashita.", "I lost my phone."],
  ],
};

// Answers staff can point to: [japanese, english]
const SHOW_REPLIES = [
  ["はい", "Yes"], ["いいえ", "No"],
  ["あります", "We have it"], ["ありません", "We don't have it"],
  ["大丈夫です", "That's fine / OK"], ["できません", "Not possible"],
  ["少々お待ちください", "One moment, please"], ["わかりません", "I don't know"],
  ["あちらです", "It's over there"], ["まっすぐ行ってください", "Go straight"],
  ["右です", "To the right"], ["左です", "To the left"],
];

// ---------- Allergy & diet card ----------
// Allergens: [id, japanese for the card, english]
const ALLERGENS = [
  ["shrimp", "えび（海老）", "Shrimp"], ["crab", "かに（蟹）", "Crab"],
  ["shellfish", "貝類（あさり・かき・ほたて など）", "Shellfish (clams, oysters, scallops)"],
  ["fish", "魚（だしを含む）", "Fish (including fish stock / dashi)"],
  ["squid", "いか・たこ", "Squid & octopus"],
  ["peanut", "落花生（ピーナッツ）", "Peanuts"], ["treenut", "ナッツ類（くるみ・アーモンド など）", "Tree nuts (walnuts, almonds…)"],
  ["sesame", "ごま（胡麻）", "Sesame"], ["wheat", "小麦（しょうゆを含む）", "Wheat / gluten (including soy sauce)"],
  ["soba", "そば（蕎麦）", "Buckwheat (soba)"], ["egg", "卵", "Egg"],
  ["dairy", "乳製品（牛乳・チーズ・バター）", "Dairy (milk, cheese, butter)"], ["soy", "大豆", "Soy"],
];
// Diets: [id, sentence for the card, english label, english meaning]
const DIETS = [
  ["vegetarian", "ベジタリアンです。肉と魚は食べません。魚のだしも食べられません。", "Vegetarian", "I'm vegetarian. I don't eat meat or fish, including fish stock (dashi)."],
  ["vegan", "ヴィーガンです。肉、魚、卵、乳製品、はちみつは食べません。", "Vegan", "I'm vegan. I don't eat meat, fish, eggs, dairy or honey."],
  ["pork", "豚肉は食べられません。ラードや豚骨スープも食べられません。", "No pork", "I can't eat pork, including lard and pork-bone broth."],
  ["beef", "牛肉は食べられません。", "No beef", "I can't eat beef."],
  ["alcohol", "アルコールは飲めません。料理酒やみりんも避けたいです。", "No alcohol", "I don't drink alcohol, and I'd like to avoid cooking sake and mirin too."],
  ["raw", "生ものは食べられません。", "No raw food", "I can't eat raw food (like sashimi or raw egg)."],
];

// ---------- Getting to MagicCon (Tokyo Station → Kaihin-Makuhari → Makuhari Messe) ----------
// Inserted right after "MagicCon Tokyo" so it shows second in Learn → MagicCon.
(() => {
  const rest = Object.entries(MTG).filter(([k]) => k !== "MagicCon Tokyo");
  rest.forEach(([k]) => delete MTG[k]);
  MTG["Getting there"] = [
    ["東京駅", "tōkyō eki", "Tokyo Station"],
    ["京葉線のりば", "keiyō-sen noriba", "Keiyō Line platforms", "At Tokyo Station, follow the red 京葉線 signs. It's a long underground walk."],
    ["蘇我行き", "soga yuki", "Bound for Soga", "Trains bound for 蘇我 (Soga) or 海浜幕張 (Kaihin-Makuhari) are the ones you want."],
    ["府中本町行き", "fuchū-honmachi yuki", "Bound for Fuchū-honmachi", "Don't take these from Tokyo. They turn off at Nishi-Funabashi and miss Makuhari."],
    ["快速", "kaisoku", "Rapid (skips some stations)", "Rapid trains on the Keiyō Line stop at Kaihin-Makuhari."],
    ["各駅停車", "kakueki teisha", "Local (stops at every station)", "Often shortened to 各停 (kakutei)."],
    ["次は", "tsugi wa", "Next stop is…", "Shown on the screen above the doors."],
    ["舞浜", "maihama", "Maihama (Tokyo Disney)", "You pass it on the way. If you see Disney, you're on the right line."],
    ["海浜幕張駅", "kaihin-makuhari eki", "Kaihin-Makuhari Station", "Get off here. About 30–40 minutes from Tokyo Station."],
    ["改札", "kaisatsu", "Ticket gates", "Tap your Suica or PASMO card on the way in and out."],
    ["南口", "minami-guchi", "South Exit", "Follow the 幕張メッセ signs from the gates. The venue is about a 5-minute walk."],
    ["乗り換え", "norikae", "Transfer (change trains)"],
    ["この電車は海浜幕張に止まりますか？", "kono densha wa kaihin-makuhari ni tomarimasu ka?", "Does this train stop at Kaihin-Makuhari?"],
    ["京葉線はどこですか？", "keiyō-sen wa doko desu ka?", "Where is the Keiyō Line?"],
    ["すみません、降ります", "sumimasen, orimasu", "Excuse me, I'm getting off", "Say it on a crowded train to get to the door."],
    ["終電は何時ですか？", "shūden wa nanji desu ka?", "What time is the last train?", "Check this if you play late in the evening."],
  ];
  rest.forEach(([k, v]) => { MTG[k] = v; });
})();

GUIDES["Getting there"] = {
  title: "Getting to MagicCon, step by step",
  open: true,
  html: `
<ol class="steps">
  <li><b>Get a Suica or PASMO card</b> (or add Suica to your phone's wallet). Tap it at the 改札 (ticket gates).</li>
  <li><b>At 東京駅 Tokyo Station</b>, follow the red <b>京葉線 Keiyō Line</b> signs. The platforms are deep underground near the Yūrakuchō side. Allow <b>10–15 minutes</b> to walk there.</li>
  <li><b>Board a train bound for 蘇我 Soga or 海浜幕張 Kaihin-Makuhari.</b> Local (各駅停車) and Rapid (快速) trains both stop there. Check that the screen lists 海浜幕張. <b>Skip trains bound for 府中本町 or 西船橋</b>: they leave the line before Makuhari.</li>
  <li><b>Ride about 30–40 minutes.</b> You'll pass 舞浜 Maihama (Tokyo Disney) on the way.</li>
  <li><b>Get off at 海浜幕張 Kaihin-Makuhari</b> and follow the <b>幕張メッセ</b> signs (usually out the 南口 South Exit). The venue is about a <b>5-minute walk</b>.</li>
</ol>
<p><b>Going back late?</b> Ask 終電は何時ですか？ (What time is the last train?), or check a transit app. Trains get very crowded right after the con closes, so waiting 20 minutes can make the ride much easier.</p>
<p class="src">Times are approximate. Check a transit app (Google Maps, Japan Transit Planner) on the day.</p>`,
};

// ---------- Money & prices (shown on the Money page and in Learn → Signs) ----------
SIGNS["Prices & money"] = [
  ["円", "en", "Yen", "Written after the number: 500円 = ¥500."],
  ["税込", "zeikomi", "Tax included", "The price you pay."],
  ["税抜", "zeinuki", "Before tax", "Add 10% (8% for takeout food and drinks). Also written 税別 (zeibetsu)."],
  ["万", "man", "10,000", "1万円 = ¥10,000, 3万円 = ¥30,000. Japanese counts big numbers in 10,000s."],
  ["千", "sen", "1,000", "5千円 = ¥5,000."],
  ["半額", "hangaku", "Half price", "Common on supermarket food late in the evening."],
  ["割引", "waribiki", "Discount", "2割引 = 20% off (each 割 is 10%). 30%OFF is also common."],
  ["現金のみ", "genkin nomi", "Cash only"],
  ["カード可", "kādo ka", "Cards accepted"],
  ["免税", "menzei", "Tax-free", "For tourists at participating shops. Bring your passport."],
  ["お釣り", "otsuri", "Change (money back)"],
  ["レシート", "reshīto", "Receipt"],
];

// ---------- Kanji for signs ----------
// [kanji, readings (kana), readings (romaji), meaning, example on signs]
const KANJI = {
  "Entrances & directions": [
    ["入", "いり・にゅう", "iri / nyū", "Enter", "入口 (iriguchi): entrance"],
    ["出", "で・しゅつ", "de / shutsu", "Exit, leave", "出口 (deguchi): exit"],
    ["口", "くち・ぐち", "kuchi / guchi", "Mouth, opening", "改札口 (kaisatsuguchi): ticket gate"],
    ["東", "ひがし・とう", "higashi / tō", "East", "東口 (higashiguchi): East Exit"],
    ["西", "にし・せい", "nishi / sei", "West", "西口 (nishiguchi): West Exit"],
    ["南", "みなみ・なん", "minami / nan", "South", "南口 (minamiguchi): South Exit"],
    ["北", "きた・ほく", "kita / hoku", "North", "北口 (kitaguchi): North Exit"],
    ["中", "なか・ちゅう", "naka / chū", "Middle, inside", "中央口 (chūōguchi): Central Exit"],
    ["上", "うえ・のぼ", "ue / nobo", "Up, above", "上り (nobori): trains toward central Tokyo"],
    ["下", "した・くだ", "shita / kuda", "Down, below", "下り (kudari): trains away from central Tokyo"],
    ["右", "みぎ", "migi", "Right"],
    ["左", "ひだり", "hidari", "Left"],
  ],
  "Rules & warnings": [
    ["禁", "きん", "kin", "Forbidden", "禁煙 (kin'en): no smoking"],
    ["止", "し・と", "shi / to", "Stop", "立入禁止 (tachiiri kinshi): keep out"],
    ["注", "ちゅう", "chū", "Pour, attention", "注意 (chūi): caution"],
    ["危", "き・あぶ", "ki / abu", "Danger", "危険 (kiken): danger"],
    ["押", "お", "o", "Push", "押す (osu): push (on doors)"],
    ["引", "ひ", "hi", "Pull", "引く (hiku): pull (on doors)"],
    ["開", "かい・あ", "kai / a", "Open", "開 on an elevator button: open doors"],
    ["閉", "へい・し", "hei / shi", "Close, closed", "閉 on an elevator button: close doors"],
    ["無", "む", "mu", "None, without", "無料 (muryō): free of charge"],
    ["料", "りょう", "ryō", "Fee, materials", "料金 (ryōkin): fare, price"],
  ],
  "Stations & transport": [
    ["駅", "えき", "eki", "Station", "駅員 (ekiin): station staff"],
    ["線", "せん", "sen", "Line, track", "京葉線 (Keiyō-sen), 1番線 (ichi-bansen): platform 1"],
    ["番", "ばん", "ban", "Number (in order)", "番線 (bansen): platform number"],
    ["電", "でん", "den", "Electric", "電車 (densha): train"],
    ["車", "しゃ・くるま", "sha / kuruma", "Vehicle, car", "駐車場 (chūshajō): parking lot"],
    ["乗", "の・じょう", "no / jō", "Ride, board", "乗り場 (noriba): boarding area"],
    ["券", "けん", "ken", "Ticket", "券売機 (kenbaiki): ticket machine"],
    ["行", "い・こう", "i / kō", "Go", "蘇我行き (Soga-yuki): bound for Soga"],
  ],
  "Shops & places": [
    ["男", "おとこ・だん", "otoko / dan", "Man", "On restroom doors: men's"],
    ["女", "おんな・じょ", "onna / jo", "Woman", "On restroom doors: women's"],
    ["営", "えい", "ei", "Run a business", "営業中 (eigyōchū): open for business"],
    ["業", "ぎょう", "gyō", "Business, work", "営業時間 (eigyō jikan): opening hours"],
    ["休", "きゅう・やす", "kyū / yasu", "Rest", "定休日 (teikyūbi): regular day closed"],
    ["売", "ばい・う", "bai / u", "Sell", "売り場 (uriba): sales floor, 売切 (urikire): sold out"],
    ["階", "かい", "kai", "Floor", "2階 (nikai): 2nd floor"],
    ["案", "あん", "an", "Plan, idea", "案内 (annai): information"],
    ["円", "えん", "en", "Yen, circle", "500円: ¥500"],
    ["月", "げつ・つき", "getsu / tsuki", "Moon, month", "月曜日 (getsuyōbi): Monday"],
  ],
};

GUIDES["Entrances & directions"] = {
  title: "How to read signs with a few kanji",
  html: `
<ul>
  <li>Most signs are two-kanji words built from the pieces below. Learn the pieces and you can decode words you've never seen: <b>入</b> + <b>口</b> = 入口 (entrance), <b>出</b> + <b>口</b> = 出口 (exit).</li>
  <li>Each kanji has more than one reading. The card shows the ones you'll meet on signs, and the example shows which one is used.</li>
  <li>In practice you only need to <b>recognize</b> them, not write them. The Kanji drills ask what a kanji means.</li>
</ul>`,
};

// ---------- Pre-trip checklist ----------
// [id, text, detail?]
const CHECKLIST = {
  "Before you go": [
    ["passport", "Passport valid for your whole stay"],
    ["vjw", "Fill in Visit Japan Web", "Online form for immigration and customs. You get QR codes to show on arrival."],
    ["insurance", "Travel insurance"],
    ["bank", "Tell your bank and card company you're traveling"],
    ["esim", "eSIM or pocket Wi-Fi for Japan"],
    ["meds", "Check your medicines are allowed in Japan", "Some US cold medicines (like pseudoephedrine) aren't. Bring prescriptions in original packaging."],
    ["hotel", "Hotels booked (near Kaihin-Makuhari fills fast)"],
    ["badge", "MagicCon badge confirmation email saved"],
    ["offline", "Open this app once on Wi-Fi so it works offline"],
  ],
  "Pack": [
    ["cash", "Some yen in cash", "Small shops and shrines are often cash only."],
    ["coinpurse", "Coin purse (you'll collect lots of coins)"],
    ["plug", "Plug adapter if you have 3-prong plugs", "Japan uses 2-pin Type A plugs like the US, at 100 V."],
    ["battery", "Portable battery and charging cables"],
    ["towel", "Small hand towel", "Many restrooms don't have paper towels or dryers."],
    ["shoes", "Comfortable walking shoes (easy to slip off)"],
    ["deck", "Decks, sleeves, dice and playmat"],
    ["binder", "Trade binder"],
    ["bag", "Small bag for trash", "Public trash cans are rare."],
  ],
  "When you land": [
    ["suica", "Get a Suica or PASMO card (or add Suica to your phone)"],
    ["atm", "Withdraw yen at a 7-Eleven or Japan Post ATM"],
    ["route", "Check the route to Makuhari Messe (Learn → MagicCon → Getting there)"],
    ["pickup", "Pick up your MagicCon badge (Thu 5/13, 12:00–18:00)"],
  ],
};
// Suggested plan entries for MagicCon: [date, time, title, notes]
const MAGICCON_PLAN = [
  ["2027-05-13", "12:00", "Badge pickup", "Makuhari Messe, 12:00–18:00. Bring photo ID and the confirmation email."],
  ["2027-05-14", "10:00", "MagicCon Tokyo, day 1", "10:00–22:00 (exhibit hall until 19:00)"],
  ["2027-05-15", "09:00", "MagicCon Tokyo, day 2", "9:00–22:00 (exhibit hall until 19:00)"],
  ["2027-05-16", "09:00", "MagicCon Tokyo, day 3", "9:00–18:00"],
];

// ---------- Dino mode: dinosaur Japanese (only shown when dino mode is on) ----------
// [japanese, kana reading (null if the Japanese is already all kana), romaji, english, note?]
const DINO = {
  "Dinosaurs": [
    ["恐竜", "きょうりゅう", "kyōryū", "Dinosaur", "恐 fear + 竜 dragon: a “terrible dragon”"],
    ["ティラノサウルス", null, "tiranosaurusu", "Tyrannosaurus (T. rex)", "Often shortened to ティラノ"],
    ["トリケラトプス", null, "torikeratopusu", "Triceratops"],
    ["ステゴサウルス", null, "sutegosaurusu", "Stegosaurus"],
    ["ブラキオサウルス", null, "burakiosaurusu", "Brachiosaurus"],
    ["ヴェロキラプトル", null, "verokiraputoru", "Velociraptor", "Often just ラプトル"],
    ["スピノサウルス", null, "supinosaurusu", "Spinosaurus"],
    ["アンキロサウルス", null, "ankirosaurusu", "Ankylosaurus"],
    ["プテラノドン", null, "puteranodon", "Pteranodon", "A flying reptile, not technically a dinosaur"],
    ["フクイラプトル", null, "fukuiraputoru", "Fukuiraptor", "A meat-eating dinosaur found in Fukui, Japan"],
    ["フタバスズキリュウ", null, "futabasuzukiryū", "Futabasaurus", "A sea reptile discovered in Fukushima, Japan, in 1968"],
  ],
  "Fossils & body": [
    ["化石", "かせき", "kaseki", "Fossil"],
    ["骨", "ほね", "hone", "Bone"],
    ["骨格", "こっかく", "kokkaku", "Skeleton"],
    ["卵", "たまご", "tamago", "Egg"],
    ["足跡", "あしあと", "ashiato", "Footprint"],
    ["歯", "は", "ha", "Tooth"],
    ["爪", "つめ", "tsume", "Claw"],
    ["しっぽ", null, "shippo", "Tail", "Also written 尻尾"],
    ["角", "つの", "tsuno", "Horn"],
    ["羽毛", "うもう", "umō", "Feathers", "Many dinosaurs had them"],
  ],
  "Describing dinos": [
    ["大きい", "おおきい", "ōkii", "Big"],
    ["小さい", "ちいさい", "chiisai", "Small"],
    ["強い", "つよい", "tsuyoi", "Strong"],
    ["速い", "はやい", "hayai", "Fast"],
    ["怖い", "こわい", "kowai", "Scary"],
    ["かっこいい", null, "kakkoii", "Cool"],
    ["かわいい", null, "kawaii", "Cute"],
    ["肉食", "にくしょく", "nikushoku", "Meat-eating", "肉食恐竜: a meat-eating dinosaur"],
    ["草食", "そうしょく", "sōshoku", "Plant-eating", "草食恐竜: a plant-eating dinosaur"],
    ["絶滅", "ぜつめつ", "zetsumetsu", "Extinction", "絶滅した: went extinct"],
    ["ジュラ紀", "じゅらき", "jura-ki", "Jurassic period"],
    ["白亜紀", "はくあき", "hakua-ki", "Cretaceous period"],
  ],
  "Dino talk": [
    ["がおー！", null, "gaō!", "Rawr!", "How a roar is written in Japanese"],
    ["恐竜が大好きです", "きょうりゅうがだいすきです", "kyōryū ga daisuki desu", "I love dinosaurs"],
    ["好きな恐竜は何ですか？", "すきなきょうりゅうはなんですか？", "suki na kyōryū wa nan desu ka?", "What's your favorite dinosaur?"],
    ["一番好きな恐竜はティラノサウルスです", "いちばんすきなきょうりゅうはティラノサウルスです", "ichiban suki na kyōryū wa tiranosaurusu desu", "My favorite dinosaur is T. rex"],
    ["これは本物の化石ですか？", "これはほんもののかせきですか？", "kore wa honmono no kaseki desu ka?", "Is this a real fossil?"],
    ["恐竜のグッズはありますか？", "きょうりゅうのグッズはありますか？", "kyōryū no guzzu wa arimasu ka?", "Do you have any dinosaur goods?", "グッズ = merch. Handy in gift shops"],
    ["すごく大きい！", "すごくおおきい！", "sugoku ōkii!", "It's so big!"],
  ],
};

// ---------- Help & emergency ----------
// Numbers checked 2026-12-13 against JNTO (japan.travel/en/plan/hotline) and the U.S. State Department listing.
// [label, japanese label, number to dial, note]
const HELP_CALLS = [
  ["Police", "警察", "110", "Crime, accidents, lost and found"],
  ["Ambulance / Fire", "救急車・消防", "119", "Medical emergencies and fire"],
  ["Japan Visitor Hotline", "訪日外国人向けコールセンター", "050-3816-2787", "24 hours, in English: help with accidents, illness and disasters (+81-50-3816-2787 from a non-Japanese phone)"],
  ["U.S. Embassy Tokyo", "アメリカ大使館", "03-3224-5000", "24 hours, including after-hours emergencies for U.S. citizens (+81-3-3224-5000)"],
];
const US_EMBASSY = { ja: "アメリカ合衆国大使館", address: "東京都港区赤坂1-10-5", en: "U.S. Embassy Tokyo, 1-10-5 Akasaka, Minato-ku, Tokyo" };
// [japanese, romaji, english]
const HELP_PHRASES = {
  "Get help": [
    ["助けてください！", "tasukete kudasai!", "Please help me!"],
    ["救急車を呼んでください", "kyūkyūsha o yonde kudasai", "Please call an ambulance"],
    ["警察を呼んでください", "keisatsu o yonde kudasai", "Please call the police"],
    ["英語を話せる人はいますか？", "eigo o hanaseru hito wa imasu ka?", "Is there anyone who speaks English?"],
  ],
  "Lost": [
    ["道に迷いました", "michi ni mayoimashita", "I'm lost"],
    ["交番はどこですか？", "kōban wa doko desu ka?", "Where is the police box?"],
    ["財布をなくしました", "saifu o nakushimashita", "I lost my wallet"],
    ["パスポートをなくしました", "pasupōto o nakushimashita", "I lost my passport"],
    ["携帯をなくしました", "keitai o nakushimashita", "I lost my phone"],
  ],
  "Sick or hurt": [
    ["気分が悪いです", "kibun ga warui desu", "I feel sick"],
    ["ここが痛いです", "koko ga itai desu", "It hurts here"],
    ["病院に連れて行ってください", "byōin ni tsurete itte kudasai", "Please take me to a hospital"],
    ["薬局はどこですか？", "yakkyoku wa doko desu ka?", "Where is a pharmacy?"],
  ],
};
