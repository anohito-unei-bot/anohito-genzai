// One-time migration: old site data -> data/people.json (re-reviewed under the new criteria)
import fs from "fs";
const old = JSON.parse(fs.readFileSync("/tmp/old.json", "utf8"));

// Excluded under the new criteria (currently highly visible / top-level active)
const EXCLUDE = {
  "nagatomo-yuto": "現在も第一線", "hachimura-rui": "現在も第一線", "kawamura-yuki": "現在も第一線",
  "sashihara-rino": "現在も露出多数", "shiraishi-mai": "現在も露出多数", "nakayama-kinnikun": "現在も露出多数",
  "shinjo-tsuyoshi": "現役監督で露出多数", "fujikawa-kyuji": "現役監督で露出多数", "matsui-hideki": "巨人監督就任が広く報道",
  "tanaka-masahiro": "現在も第一線", "maeda-atsuko": "現在も俳優として露出多数", "becky": "現在もテレビ出演多数",
  "kashiwagi-yuki": "現在もドラマ主演等", "fujinami-shintaro": "現役で広く報道", "ichiro": "現在の役職が広く知られている",
  "kuriyama-takumi": "2026年引退直後で最近見ないに該当せず",
};

// readings / English / aliases / features / group / era / featured
const X = {
  "nakamura-shunsuke": ["なかむらしゅんすけ", "Shunsuke Nakamura", [], ["japan-national", "world-cup"], "", "2000s", 1],
  "endo-yasuhito": ["えんどうやすひと", "Yasuhito Endo", ["ヤット"], ["japan-national", "world-cup"], "", "2000s", 0],
  "hasebe-makoto": ["はせべまこと", "Makoto Hasebe", [], ["japan-national", "world-cup"], "", "2010s", 0],
  "nakamura-kengo": ["なかむらけんご", "Kengo Nakamura", [], ["japan-national", "world-cup"], "", "2010s", 0],
  "uchida-atsuto": ["うちだあつと", "Atsuto Uchida", ["ウッチー"], ["japan-national", "world-cup"], "", "2010s", 1],
  "nanami-hiroshi": ["ななみひろし", "Hiroshi Nanami", [], ["japan-national", "world-cup"], "", "1990s", 0],
  "tamada-keiji": ["たまだけいじ", "Keiji Tamada", [], ["japan-national", "world-cup"], "", "2000s", 0],
  "ichikawa-daisuke": ["いちかわだいすけ", "Daisuke Ichikawa", [], ["japan-national", "world-cup", "prodigy"], "", "2000s", 0],
  "makino-tomoaki": ["まきのともあき", "Tomoaki Makino", [], ["japan-national", "world-cup"], "", "2010s", 0],
  "okazaki-shinji": ["おかざきしんじ", "Shinji Okazaki", [], ["japan-national", "world-cup", "overseas"], "", "2010s", 1],
  "miyamoto-tsuneyasu": ["みやもとつねやす", "Tsuneyasu Miyamoto", ["ツネ様"], ["japan-national", "world-cup"], "", "2000s", 0],
  "matsui-daisuke": ["まついだいすけ", "Daisuke Matsui", [], ["japan-national", "world-cup"], "", "2010s", 0],
  "ono-shinji": ["おのしんじ", "Shinji Ono", ["天才"], ["japan-national", "world-cup", "prodigy"], "", "2000s", 1],
  "inamoto-junichi": ["いなもとじゅんいち", "Junichi Inamoto", [], ["japan-national", "world-cup"], "", "2000s", 0],
  "okubo-yoshito": ["おおくぼよしと", "Yoshito Okubo", [], ["japan-national", "world-cup", "career-change"], "", "2010s", 0],
  "nakata-hidetoshi": ["なかたひでとし", "Hidetoshi Nakata", ["ヒデ"], ["japan-national", "world-cup", "career-change"], "", "2000s", 1],
  "joao-felix": ["じょあんふぇりっくす", "João Félix", ["フェリックス"], ["prodigy"], "", "2020s", 1],
  "mason-greenwood": ["めいそんぐりーんうっど", "Mason Greenwood", [], ["prodigy"], "", "2020s", 0],
  "alexis-sanchez": ["あれくしすさんちぇす", "Alexis Sánchez", [], [], "", "2010s", 0],
  "ansu-fati": ["あんすふぁてぃ", "Ansu Fati", [], ["prodigy"], "", "2020s", 0],
  "jesse-lingard": ["じぇしーりんがーど", "Jesse Lingard", [], [], "", "2010s", 0],
  "dele-alli": ["でれありす", "Dele Alli", ["デレ・アリ", "アリ"], ["prodigy"], "", "2010s", 1],
  "kakitani-yoichiro": ["かきたによういちろう", "Yoichiro Kakitani", [], ["japan-national", "world-cup", "prodigy"], "", "2010s", 0],
  "kagawa-shinji": ["かがわしんじ", "Shinji Kagawa", [], ["japan-national", "world-cup"], "", "2010s", 0],
  "honda-keisuke": ["ほんだけいすけ", "Keisuke Honda", [], ["japan-national", "world-cup", "overseas"], "", "2010s", 1],
  "inaba-atsunori": ["いなばあつのり", "Atsunori Inaba", [], [], "", "2000s", 0],
  "saito-yuki": ["さいとうゆうき", "Yuki Saito", ["ハンカチ王子", "佑ちゃん"], ["koshien", "draft1", "career-change"], "", "2000s", 1],
  "matsuzaka-daisuke": ["まつざかだいすけ", "Daisuke Matsuzaka", ["平成の怪物"], ["koshien", "draft1"], "", "2000s", 0],
  "sugiya-kenshi": ["すぎやけんし", "Kenshi Sugiya", [], [], "", "2010s", 0],
  "watanabe-yuta": ["わたなべゆうた", "Yuta Watanabe", ["渡辺雄太"], [], "", "2020s", 0],
  "jeremy-lin": ["じぇれみーりん", "Jeremy Lin", ["リンサニティ"], ["nba-star"], "", "2010s", 1],
  "ben-simmons": ["べんしもんず", "Ben Simmons", [], ["nba-star"], "", "2010s", 0],
  "dwight-howard": ["どわいとはわーど", "Dwight Howard", [], ["nba-star"], "", "2000s", 0],
  "derrick-rose": ["でりっくろーず", "Derrick Rose", [], ["nba-star"], "", "2010s", 0],
  "russell-westbrook": ["らっせるうえすとぶるっく", "Russell Westbrook", ["ウェストブルック"], ["nba-star"], "", "2010s", 0],
  "kojima-yoshio": ["こじまよしお", "Yoshio Kojima", ["そんなの関係ねぇ"], ["ippatsu", "2000s"], "", "2000s", 0],
  "dandy-sakano": ["だんでぃさかの", "Dandy Sakano", ["ゲッツ"], ["ippatsu", "2000s"], "", "2000s", 0],
  "moody-katsuyama": ["むーでぃかつやま", "Moody Katsuyama", ["右から左へ"], ["ippatsu", "2000s"], "", "2000s", 1],
  "yasumura": ["とにかくあかるいやすむら", "Tonikaku Akarui Yasumura", ["安村"], ["ippatsu", "2010s"], "", "2010s", 0],
  "hiroshi": ["ひろし", "Hiroshi", ["ヒロシです"], ["ippatsu", "2000s"], "", "2000s", 0],
  "goto-maki": ["ごとうまき", "Maki Goto", ["ゴマキ"], ["morning-musume", "2000s"], "モーニング娘。", "2000s", 0],
  "takahashi-minami": ["たかはしみなみ", "Minami Takahashi", ["たかみな"], ["akb48", "2010s"], "AKB48", "2010s", 0],
  "michishige-sayumi": ["みちしげさゆみ", "Sayumi Michishige", ["さゆ"], ["morning-musume", "retired"], "モーニング娘。", "2010s", 0],
  "kojima-ruriko": ["こじまるりこ", "Ruriko Kojima", ["こじるり"], ["2010s"], "", "2010s", 0],
  "rola": ["ろーら", "Rola", [], ["career-change", "2010s"], "", "2010s", 1],
  "suzanne": ["すざんぬ", "Suzanne", [], ["career-change", "2000s"], "", "2000s", 0],
  "horikita-maki": ["ほりきたまき", "Maki Horikita", [], ["retired", "2000s"], "", "2000s", 0],
  "yamaguchi-momoe": ["やまぐちももえ", "Momoe Yamaguchi", [], ["retired"], "", "showa", 0],
};
// fix accidental reading typo guard
X["dele-alli"][0] = "でれあり";

const people = [];
for (const p of old) {
  if (EXCLUDE[p.id]) continue;
  const x = X[p.id];
  if (!x) throw new Error("no reading for " + p.id);
  const isPrivate = p.status === "芸能活動終了（一般の方）";
  people.push({
    id: p.id, name: p.name, kana: x[0], en: x[1], aliases: x[2],
    genre: p.genre, status: p.status, retired: p.retired,
    now: p.now, affiliations: p.affiliations, achievements: p.achievements === "—" ? "" : p.achievements,
    confirmed: p.confirmed, sources: [{ url: p.src, label: "情報源" }],
    features: x[3], group: x[4], era: x[5], featured: !!x[6],
    private: isPrivate, deceased: null, updated: "2026-12-03", added: "2026-12-02",
  });
}

// ---- Batch 1 additions (each checked against the cited source on 2026-12-03) ----
const NEW = [
  { id: "nagai-hidekazu", name: "長井秀和", kana: "ながいひでかず", en: "Hidekazu Nagai", aliases: ["間違いない"],
    genre: "お笑い芸人", status: "転身（政治家）", retired: "現役",
    now: "東京都西東京市の市議会議員。2022年12月の市議選に無所属で立候補し、最多得票で初当選（任期は2027年1月まで）",
    affiliations: "西東京市議会（無所属）", achievements: "「間違いない!」のフレーズで2000年代にブレイク",
    confirmed: "2022年12月（市議選の結果）", sources: [{ url: "https://go2senkyo.com/news/detail/r-22366-43134-a", label: "選挙ドットコム（2022年12月26日）" }],
    features: ["ippatsu", "career-change", "2000s"], era: "2000s" },
  { id: "edo-harumi", name: "エド・はるみ", kana: "えどはるみ", en: "Harumi Edo", aliases: ["グ〜", "グー"],
    genre: "お笑い芸人", status: "学び直し・講演", retired: "現役",
    now: "筑波大学大学院の博士課程に在学して研究を続けながら、講演や商品開発などで活動",
    affiliations: "—", achievements: "2008年「グ〜!」が流行語大賞",
    confirmed: "2024年11月", sources: [{ url: "https://www.pref.kanagawa.jp/osirase/4310/shougaku/special/interview05.html", label: "神奈川県『学びのススメ』インタビュー（2024年11月12日）" }],
    features: ["ippatsu", "career-change", "2000s"], era: "2000s" },
  { id: "tenshin-kimura", name: "天津木村", kana: "てんしんきむら", en: "Tenshin Kimura", aliases: ["木村卓寛", "天津・木村", "エロ詩吟"],
    genre: "お笑い芸人", status: "地方移住", retired: "現役",
    now: "2021年4月に岩手県へ移住して芸人活動を継続。それ以前からロケバス運転手の仕事も兼業していた",
    affiliations: "天津（コンビ）", achievements: "2008年「エロ詩吟」でブレイク",
    confirmed: "最終確認できた公開活動は2021年3月（移住の報道）", sources: [
      { url: "https://www.tokyo-sports.co.jp/list/persons/%E5%A4%A9%E6%B4%A5%E6%9C%A8%E6%9D%91", label: "東スポWEB（2021年3月13日）" },
      { url: "https://www.daily.co.jp/gossip/2020/07/24/0013539726.shtml", label: "デイリースポーツ（2020年7月24日）" }],
    features: ["ippatsu", "2000s"], era: "2000s" },
  { id: "mario-balotelli", name: "マリオ・バロテッリ", kana: "まりおばろてっり", en: "Mario Balotelli", aliases: ["バロテッリ", "スーパーマリオ"],
    genre: "サッカー", status: "現役続行", retired: "現役",
    now: "UAE2部リーグのアル・イッティファークに加入（2026年1月）。キャリアで初めてAFC管轄のリーグでプレー",
    affiliations: "インテル、マンチェスター・C、ミラン、リヴァプール、ニース、マルセイユ、アダナ・デミルスポル ほか", achievements: "イタリア代表、EURO2012準決勝でドイツから2得点",
    confirmed: "2026年1月", sources: [{ url: "https://www.footballchannel.jp/2026/01/18/post837945/", label: "フットボールチャンネル（2026年1月18日）" }],
    features: ["prodigy", "2010s"], era: "2010s", featured: true },
  { id: "bojan-krkic", name: "ボージャン・クルキッチ", kana: "ぼーじゃんくるきっち", en: "Bojan Krkić", aliases: ["ボージャン", "ボヤン"],
    genre: "サッカー", status: "クラブ関係", retired: 2023,
    now: "古巣バルセロナのスポーツ部門にフットボールエリア・コーディネーターとして入閣（2023年9月）。ラ・マシア出身選手のフォロー役",
    affiliations: "バルセロナ、ローマ、ミラン、アヤックス、ストーク、モントリオール、ヴィッセル神戸", achievements: "17歳でバルセロナのトップチームデビュー",
    confirmed: "2023年9月", sources: [{ url: "https://web.gekisaka.jp/news/world/detail/?391982-391982-fl", label: "ゲキサカ（2023年9月）" }],
    features: ["prodigy", "2000s"], era: "2000s" },
  { id: "alexandre-pato", name: "アレシャンドレ・パト", kana: "あれしゃんどれぱと", en: "Alexandre Pato", aliases: ["パト"],
    genre: "サッカー", status: "引退", retired: 2025,
    now: "35歳で現役引退を表明（伊ガゼッタ・デッロ・スポルト紙のインタビュー）。今後はクラブの役員やオーナーに関心があると語った",
    affiliations: "インテルナシオナル、ミラン、コリンチャンス、サンパウロ、チェルシー、ビジャレアル、天津天海、オーランドシティ", achievements: "ブラジル代表、北京五輪銅メダル",
    confirmed: "2025年", sources: [{ url: "https://pt.soccerway.com/noticias/futebol-serie-a-alexandre-pato-anuncia-fim-da-carreira-quero-ver-o-meu-filho-crescer/WhbCkMM6", label: "Soccerway（ポルトガル語）" }],
    features: ["prodigy", "2010s"], era: "2010s" },
  { id: "hirayama-sota", name: "平山相太", kana: "ひらやまそうた", en: "Sota Hirayama", aliases: ["怪物"],
    genre: "サッカー", status: "指導者", retired: 2017,
    now: "仙台大学サッカー部の監督（2024年〜）。専任講師として授業も担当",
    affiliations: "国見高、筑波大、ヘラクレス、FC東京、仙台", achievements: "高校選手権で通算最多得点（当時）、アテネ五輪出場",
    confirmed: "2024年11月", sources: [
      { url: "https://www.soccer-king.jp/news/japan/japan_other/20241114/1954793.html", label: "サッカーキング（2024年11月14日）" },
      { url: "https://sports.yahoo.co.jp/official/detail/2026072300023-spnaviow", label: "仙台大学（2026年7月23日）" }],
    features: ["prodigy", "career-change", "2000s"], era: "2000s", featured: true },
  { id: "tsugunaga-momoko", name: "嗣永桃子", kana: "つぐながももこ", en: "Momoko Tsugunaga", aliases: ["ももち"],
    genre: "アイドル", status: "芸能活動終了（一般の方）", retired: 2017,
    now: "2017年6月30日のライブをもってカントリー・ガールズとハロー!プロジェクトを卒業し、芸能界を引退（本人発表）",
    affiliations: "Berryz工房、カントリー・ガールズ（ハロー!プロジェクト）", achievements: "",
    confirmed: "2017年6月（引退）", sources: [{ url: "https://mdpr.jp/news/1631882", label: "モデルプレス（2016年11月5日）" }],
    features: ["retired", "2010s"], group: "Berryz工房", era: "2010s", private: true },
  { id: "ohashi-nozomi", name: "大橋のぞみ", kana: "おおはしのぞみ", en: "Nozomi Ohashi", aliases: ["ポニョ"],
    genre: "元子役", status: "芸能活動終了（一般の方）", retired: 2012,
    now: "2012年3月末で芸能界を引退",
    affiliations: "藤岡藤巻と大橋のぞみ", achievements: "『崖の上のポニョ』主題歌で紅白歌合戦出場（2008年）",
    confirmed: "2012年3月（引退）", sources: [{ url: "https://ciatr.jp/topics/333057", label: "ciatr（2025年8月22日更新）" }],
    features: ["retired", "child-actor", "2000s"], era: "2000s", private: true },
  { id: "asao-miwa", name: "浅尾美和", kana: "あさおみわ", en: "Miwa Asao", aliases: ["ビーチの妖精"],
    genre: "バレーボール", status: "解説・メディア", retired: 2012,
    now: "2012年に現役引退。タレントとして活動し、ビーチバレーの解説やコメンテーターも務める",
    affiliations: "—", achievements: "2000年代に“ビーチの妖精”としてビーチバレー人気をけん引",
    confirmed: "2026年4月", sources: [
      { url: "https://www.daily.co.jp/general/2026/04/21/0020268816.shtml", label: "デイリースポーツ（2026年4月21日）" },
      { url: "https://bunshun.jp/articles/-/42197", label: "文春オンライン" }],
    features: ["2000s"], era: "2000s" },
];
for (const n of NEW) people.push({ aliases: [], group: "", featured: false, private: false, deceased: null, ...n, updated: "2026-12-03", added: "2026-12-03" });

const ids = new Set(); for (const p of people) { if (ids.has(p.id)) throw new Error("dup " + p.id); ids.add(p.id); }
fs.writeFileSync(new URL("../data/people.json", import.meta.url), JSON.stringify(people, null, 1));
fs.writeFileSync(new URL("../data/excluded.json", import.meta.url), JSON.stringify(EXCLUDE, null, 1));
console.log("people:", people.length, "excluded:", Object.keys(EXCLUDE).length);
