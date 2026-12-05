// あの人の現在 — static site generator
// Usage: node build.mjs   (reads config.json, data/*.json → writes dist/)
import fs from "fs";
import path from "path";

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const read = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8"));
const C = read("config.json");
const P = read("data/people.json");
const T = read("data/taxonomy.json");
const RANK = fs.existsSync(path.join(ROOT, "data/ranking.json")) ? read("data/ranking.json") : [];
const OUT = path.join(ROOT, "dist");
const TODAY = new Date().toISOString().slice(0, 10);
const GROUP_SLUG = { "モーニング娘。": "morning-musume", "AKB48": "akb48", "乃木坂46": "nogizaka46", "Berryz工房": "berryz-kobo", "℃-ute": "c-ute" };
const PRIVATE_STATUS = "芸能活動終了（一般の方）";

// ---------- helpers ----------
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
const pages = []; // for sitemap: {path, index, lastmod}
const byId = Object.fromEntries(P.map((p) => [p.id, p]));
const genreSlug = (g) => T.genres[g] || "other";
const groupSlug = (g) => GROUP_SLUG[g] || "g-" + [...g].map((c) => c.charCodeAt(0).toString(36)).join("");
const isIndexable = (p) => !p.private || C.indexPrivatePersons;
const statusLabel = (p) => (p.deceased ? "故人" : p.status);
const nowText = (p) => (p.deceased ? `${p.deceased}に死去。` : "") + p.now;

function write(rel, html, { index = true, lastmod = TODAY } = {}) {
  const f = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, html);
  if (rel.endsWith(".html")) pages.push({ path: rel, index, lastmod });
}
const up = (rel) => "../".repeat(rel.split("/").length - 1);

function adSlot(name, r) {
  // 広告ユニットID（config.adSlots[name]）があればその位置に表示。なければ自動広告に任せて枠は出さない
  const slot = C.adSlots && C.adSlots[name];
  if (C.adsenseClient && slot)
    return `<div class="ad"><ins class="adsbygoogle" style="display:block" data-ad-client="${esc(C.adsenseClient)}" data-ad-slot="${esc(slot)}" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({});</script></div>`;
  if (C.adsenseClient) return "";
  return C.showAdPlaceholders ? `<div class="ad ad-ph" aria-hidden="true">広告スペース</div>` : "";
}

// 運営者自身のアクセスを除外する（?notrack=1 でこのブラウザだけ計測オフ、?notrack=0 で再開）
function gaSnippet() {
  if (!C.ga4Id) return "";
  const id = esc(C.ga4Id);
  return `<script>(function(){var k='anohito_notrack',id='${id}',p=new URLSearchParams(location.search).get('notrack'),on=false,msg='';try{if(p==='1'){localStorage.setItem(k,'1');msg='このブラウザからのアクセスは計測しません';}else if(p==='0'){localStorage.removeItem(k);msg='計測を再開しました';}on=localStorage.getItem(k)==='1';}catch(e){}if(p==='1'||on)window['ga-disable-${id}']=true;if(msg)document.addEventListener('DOMContentLoaded',function(){var b=document.createElement('div');b.setAttribute('role','status');b.style.cssText='position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:10000;background:#1a1a1a;color:#fff;padding:10px 16px;border-radius:8px;font-size:13px;line-height:1.5;box-shadow:0 2px 10px rgba(0,0,0,.25);max-width:min(92vw,36em);text-align:center';b.textContent=msg;document.body.appendChild(b);});})();</script><script async src="https://www.googletagmanager.com/gtag/js?id=${id}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${id}');</script>`;
}

function layout({ rel, title, desc, body, crumbs = [], jsonld = [], index = true, type = "website", headerSearch = true }) {
  const r = up(rel);
  const url = C.siteUrl.replace(/\/$/, "") + "/" + rel.replace(/index\.html$/, "");
  const bc = crumbs.length
    ? `<nav class="crumbs" aria-label="パンくず"><a href="${r}index.html">トップ</a>${crumbs.map((c) => (c.href ? ` › <a href="${r}${c.href}">${esc(c.name)}</a>` : ` › <span>${esc(c.name)}</span>`)).join("")}</nav>`
    : "";
  if (crumbs.length)
    jsonld.push({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ name: "トップ", href: "index.html" }, ...crumbs].map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, ...(c.href ? { item: C.siteUrl.replace(/\/$/, "") + "/" + c.href } : {}) })) });
  return `<!doctype html>
<html lang="ja"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${index ? "" : '<meta name="robots" content="noindex,follow">\n'}<link rel="canonical" href="${esc(url)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="${type}"><meta property="og:url" content="${esc(url)}"><meta property="og:site_name" content="${esc(C.siteName)}"><meta name="twitter:card" content="summary">
<link rel="icon" href="${r}favicon.ico" sizes="any"><link rel="icon" type="image/png" sizes="32x32" href="${r}assets/icons/favicon-32.png"><link rel="apple-touch-icon" href="${r}assets/icons/apple-touch-icon.png"><link rel="manifest" href="${r}manifest.webmanifest"><meta name="theme-color" content="#0051ed">
<meta property="og:image" content="${esc(C.siteUrl.replace(/\/$/, ""))}/assets/icons/icon-512.png">
<link rel="stylesheet" href="${r}assets/style.css">
${C.adsenseClient ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(C.adsenseClient)}" crossorigin="anonymous"></script>` : ""}
${gaSnippet()}
${jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, "\\u003c")}</script>`).join("\n")}
</head><body>
<header class="top"><div class="wrap">
<a class="logo" href="${r}index.html"><img src="${r}assets/icons/logo-64.png" alt="" width="28" height="28">${esc(C.siteName)}</a>
${headerSearch ? `<form class="sbox" action="${r}search.html" role="search"><input name="q" type="search" placeholder="名前で検索" aria-label="人物検索"><button aria-label="検索">検索</button></form>` : ""}
</div></header>
<main class="wrap">${bc}${body}</main>
<footer class="foot"><div class="wrap">
<nav><a href="${r}all.html">人物一覧</a><a href="${r}recent.html">最近の更新</a>${RANK.length ? `<a href="${r}ranking.html">人気ランキング</a>` : ""}<a href="${r}about.html">運営者情報</a><a href="${r}privacy.html">プライバシーポリシー</a><a href="${r}contact.html">お問い合わせ</a><a href="${r}removal.html">情報の訂正・削除依頼</a></nav>
<p>掲載情報は本人・所属先・報道などの公開情報に基づき、各ページに確認時点と情報源を記載しています。私生活に関する情報は掲載しません。</p>
<p>© ${esc(C.siteName)}</p>
</div></footer>
</body></html>`;
}

function card(p, r) {
  return `<a class="card" href="${r}p/${p.id}.html"><span class="g">${esc(p.genre)}</span><b>${esc(p.name)}</b><span class="st">${esc(statusLabel(p))}</span><span class="nw">${esc(cut(p.private ? "芸能活動を終えています" : nowText(p), 52))}</span></a>`;
}
const grid = (list, r) => `<div class="grid">${list.map((p) => card(p, r)).join("")}</div>`;

// ---------- clean ----------
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, "assets"), { recursive: true });
fs.copyFileSync(path.join(ROOT, "assets/style.css"), path.join(OUT, "assets/style.css"));
fs.copyFileSync(path.join(ROOT, "assets/search.js"), path.join(OUT, "assets/search.js"));
if (fs.existsSync(path.join(ROOT, "assets/icons"))) {
  fs.cpSync(path.join(ROOT, "assets/icons"), path.join(OUT, "assets/icons"), { recursive: true });
  fs.copyFileSync(path.join(ROOT, "assets/icons/favicon.ico"), path.join(OUT, "favicon.ico"));
}
fs.writeFileSync(path.join(OUT, "manifest.webmanifest"), JSON.stringify({ name: C.siteName, short_name: C.siteName, start_url: "./index.html", display: "standalone", background_color: "#ffffff", theme_color: "#0051ed", icons: [{ src: "assets/icons/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "assets/icons/icon-512.png", sizes: "512x512", type: "image/png" }] }));

// ---------- grouping ----------
const by = (key) => { const m = {}; for (const p of P) for (const v of [].concat(p[key] || [])) if (v) (m[v] ||= []).push(p); return m; };
const genres = by("genre"), features = by("features"), groups = by("group"), eras = by("era");
const sortKana = (a, b) => a.kana.localeCompare(b.kana, "ja");

// ---------- person pages ----------
function related(p) {
  const score = (q) => (q.features || []).filter((f) => (p.features || []).includes(f)).length * 2 + (q.genre === p.genre ? 1 : 0) + (q.group && q.group === p.group ? 3 : 0);
  return P.filter((q) => q.id !== p.id).map((q) => [score(q), q]).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]).slice(0, 8).map(([, q]) => q);
}
for (const p of P) {
  const rel = `p/${p.id}.html`, r = up(rel);
  const gs = genreSlug(p.genre);
  const priv = p.private;
  const title = priv ? `${p.name}の現在｜${C.siteName}` : `${p.name}は今何してる？現在の活動｜${C.siteName}`;
  const desc = priv ? `${p.name}（${p.genre}）は${p.retired}年に芸能活動を終えています。公式発表に基づく引退の事実のみを掲載しています。` : cut(`${p.name}（${p.genre}）の現在：${nowText(p)}（${p.confirmed}時点）`, 120);
  const rows = [
    ["読み", p.kana], ["ジャンル", `<a href="${r}genre/${gs}.html">${esc(p.genre)}</a>`, true],
    ["現在の状況", statusLabel(p)],
    ["引退", typeof p.retired === "number" ? `${p.retired}年` : p.retired],
    [priv ? "活動時の所属" : "所属歴", p.affiliations],
    ["主な実績", p.achievements],
    ["グループ", p.group ? `<a href="${r}group/${groupSlug(p.group)}.html">${esc(p.group)}</a>` : "", true],
    ["別名・表記", [p.en, ...(p.aliases || [])].filter(Boolean).join(" / ")],
    ["最終確認", p.confirmed],
  ].filter(([, v]) => v && v !== "—");
  const feats = (p.features || []).filter((f) => T.features[f]);
  const rel8 = related(p);
  const note = priv
    ? "現在は一般の方として生活されているため、引退後の情報は掲載しません。引退の事実は本人・所属事務所の公式発表や当時の報道に基づいています。削除のご依頼には速やかに対応します。"
    : `この情報は「最終確認」の時点のものです。情報源の記事公開日と、実際の就任・移籍日が異なる場合があります。誤りや更新情報は<a href="${r}removal.html">訂正依頼フォーム</a>からお知らせください。`;
  const body = `<article class="person">
<p class="kicker">${esc(p.genre)}${p.deceased ? "・故人" : ""}</p>
<h1>${esc(p.name)}${priv ? "" : "の現在"}</h1>
<p class="lead">${esc(priv ? `${p.name}さんは芸能活動を終えています。` : nowText(p))}</p>
${priv ? `<p class="lead2">${esc(p.now)}</p>` : ""}
${adSlot("person-top", r)}
<h2>プロフィール</h2>
<table class="prof">${rows.map(([k, v, raw]) => `<tr><th>${k}</th><td>${raw ? v : esc(v)}</td></tr>`).join("")}</table>
${adSlot("person-middle", r)}
<h2>情報源</h2>
<ul class="src">${p.sources.map((s) => `<li><a href="${esc(s.url)}" rel="nofollow noopener" target="_blank">${esc(s.label)}</a></li>`).join("")}</ul>
<p class="note">${note}</p>
<p class="upd">最終更新：${esc(p.updated)}</p>
${feats.length ? `<h2>この人が載っている特集</h2><ul class="tags">${feats.map((f) => `<li><a href="${r}feature/${f}.html">${esc(T.features[f])}</a></li>`).join("")}</ul>` : ""}
${rel8.length ? `<h2>関連する人物</h2>${grid(rel8, r)}` : ""}
${adSlot("person-bottom", r)}
</article>`;
  const jsonld = [{ "@context": "https://schema.org", "@type": "ProfilePage", dateModified: p.updated, mainEntity: { "@type": "Person", name: p.name, alternateName: [p.en, ...(p.aliases || [])].filter(Boolean), description: priv ? desc : nowText(p) } }];
  write(rel, layout({ rel, title, desc, body, jsonld, index: isIndexable(p), type: "profile", crumbs: [{ name: p.genre, href: `genre/${gs}.html` }, { name: p.name }] }), { index: isIndexable(p), lastmod: p.updated });
}

// ---------- list pages ----------
function listPage(rel, h1, intro, list, crumbs) {
  const r = up(rel);
  const body = `<h1>${esc(h1)}</h1><p class="intro">${esc(intro)}</p><p class="count">${list.length}人を掲載</p>${adSlot("list-top", r)}${grid(list, r)}`;
  write(rel, layout({ rel, title: `${h1}｜${C.siteName}`, desc: cut(`${intro} ${list.slice(0, 6).map((p) => p.name).join("、")}など${list.length}人。`, 120), body, crumbs }));
}
for (const [g, list] of Object.entries(genres)) {
  const s = genreSlug(g);
  listPage(`genre/${s}.html`, `${g}の「あの人」の現在`, `かつて活躍した${g}の人物が、今どこで何をしているかを情報源つきでまとめています。`, list.sort(sortKana), [{ name: g }]);
}
for (const [f, list] of Object.entries(features)) {
  if (!T.features[f]) continue;
  listPage(`feature/${f}.html`, T.features[f], `特集「${T.features[f]}」。それぞれの現在の活動を、確認時点と情報源つきで紹介します。`, list.sort(sortKana), [{ name: "特集", href: "features.html" }, { name: T.features[f] }]);
}
for (const [g, list] of Object.entries(groups)) {
  listPage(`group/${groupSlug(g)}.html`, `${g}の元メンバーの現在`, `${g}に在籍していたメンバーの現在の活動をまとめています。`, list.sort(sortKana), [{ name: g }]);
}
for (const [e, list] of Object.entries(eras)) {
  if (!T.eras[e]) continue;
  listPage(`era/${e}.html`, `${T.eras[e]}した人の現在`, `${T.eras[e]}した人物の、いまの活動をまとめています。`, list.sort(sortKana), [{ name: "年代別", href: "features.html#era" }, { name: T.eras[e] }]);
}

// features index
{
  const rel = "features.html", r = up(rel);
  const fl = Object.entries(features).filter(([f]) => T.features[f]);
  const body = `<h1>特集・年代別から探す</h1>
<ul class="flist">${fl.map(([f, l]) => `<li><a href="${r}feature/${f}.html">${esc(T.features[f])}<small>${l.length}人</small></a></li>`).join("")}</ul>
<h2 id="era">年代別</h2><ul class="flist">${Object.entries(eras).filter(([e]) => T.eras[e]).map(([e, l]) => `<li><a href="${r}era/${e}.html">${esc(T.eras[e])}<small>${l.length}人</small></a></li>`).join("")}</ul>
<h2>グループ別</h2><ul class="flist">${Object.entries(groups).map(([g, l]) => `<li><a href="${r}group/${groupSlug(g)}.html">${esc(g)}<small>${l.length}人</small></a></li>`).join("")}</ul>`;
  write(rel, layout({ rel, title: `特集・年代別一覧｜${C.siteName}`, desc: "一発屋芸人、元子役、歴代サッカー日本代表など、特集や年代から「あの人」の現在を探せます。", body, crumbs: [{ name: "特集" }] }));
}

// all (五十音)
{
  const rel = "all.html", r = up(rel);
  const rows = ["あ", "か", "さ", "た", "な", "は", "ま", "や", "ら", "わ"];
  const head = (k) => { const c = k[0]; for (let i = rows.length - 1; i >= 0; i--) if (c >= rows[i]) return rows[i] + "行"; return "その他"; };
  const sec = {}; for (const p of [...P].sort(sortKana)) (sec[head(p.kana)] ||= []).push(p);
  const body = `<h1>掲載人物一覧（五十音順）</h1><p class="count">全${P.length}人</p><nav class="kana">${Object.keys(sec).map((k) => `<a href="#${k}">${k}</a>`).join("")}</nav>${Object.entries(sec).map(([k, l]) => `<h2 id="${k}">${k}</h2><ul class="names">${l.map((p) => `<li><a href="${r}p/${p.id}.html">${esc(p.name)}</a><small>${esc(p.genre)}</small></li>`).join("")}</ul>`).join("")}`;
  write(rel, layout({ rel, title: `掲載人物一覧（五十音順）｜${C.siteName}`, desc: `「あの人の現在」に掲載している全${P.length}人の一覧です。`, body, crumbs: [{ name: "人物一覧" }] }));
}

// recent
const recent = [...P].sort((a, b) => (b.updated + b.added).localeCompare(a.updated + a.added) || P.indexOf(b) - P.indexOf(a));
{
  const rel = "recent.html", r = up(rel);
  const body = `<h1>最近更新された人物</h1><ul class="names">${recent.slice(0, 50).map((p) => `<li><a href="${r}p/${p.id}.html">${esc(p.name)}</a><small>${esc(p.updated)}・${esc(p.genre)}</small></li>`).join("")}</ul>`;
  write(rel, layout({ rel, title: `最近更新された人物｜${C.siteName}`, desc: "新しく追加・更新した人物の一覧です。", body, crumbs: [{ name: "最近の更新" }] }));
}

// ranking (only when real access data is supplied)
if (RANK.length) {
  const rel = "ranking.html", r = up(rel);
  const list = RANK.map((id) => byId[id]).filter(Boolean);
  const body = `<h1>人気の人物ランキング</h1><p class="intro">実際のアクセス数にもとづくランキングです。</p><ol class="rank">${list.map((p) => `<li><a href="${r}p/${p.id}.html">${esc(p.name)}</a><small>${esc(p.genre)}</small></li>`).join("")}</ol>`;
  write(rel, layout({ rel, title: `人気の人物ランキング｜${C.siteName}`, desc: "よく見られている「あの人」のランキングです。", body, crumbs: [{ name: "人気ランキング" }] }));
}

// search
{
  const idx = P.map((p) => ({ i: p.id, n: p.name, k: p.kana, e: p.en, a: p.aliases || [], g: p.genre, s: p.private ? "芸能活動を終えています" : cut(nowText(p), 60) }));
  fs.writeFileSync(path.join(OUT, "assets/search-index.js"), "window.SEARCH_INDEX=" + JSON.stringify(idx) + ";");
  const rel = "search.html";
  const body = `<h1>人物検索</h1><form class="sbox big" action="search.html"><input id="q" name="q" type="search" placeholder="例：ばろてっり、Balotelli、ハンカチ王子" aria-label="人物検索"><button>検索</button></form><p id="hint" class="intro">ひらがな・カタカナ・漢字・英語表記・旧芸名や愛称でも検索できます。</p><div id="res" class="grid"></div>
<script src="assets/search-index.js"></script><script src="assets/search.js"></script>`;
  write(rel, layout({ rel, title: `人物検索｜${C.siteName}`, desc: "全ジャンルの掲載人物を名前・読み・英語表記・愛称で検索できます。", body, index: false, headerSearch: false }), { index: false });
}

// static pages
const staticPage = (rel, h1, html) => write(rel, layout({ rel, title: `${h1}｜${C.siteName}`, desc: `${C.siteName}の${h1}です。`, body: `<article class="doc"><h1>${h1}</h1>${html}</article>`, crumbs: [{ name: h1 }] }));
const contactLine = C.contactFormUrl ? `<p><a class="btn" href="${esc(C.contactFormUrl)}" target="_blank" rel="noopener">お問い合わせフォームを開く</a></p>` : `<p>連絡先：${esc(C.operatorContact)}</p>`;
staticPage("about.html", "運営者情報", `<table class="prof"><tr><th>サイト名</th><td>${esc(C.siteName)}</td></tr><tr><th>運営者</th><td>${esc(C.operatorName)}</td></tr><tr><th>連絡先</th><td>${esc(C.operatorContact)}</td></tr></table>
<h2>このサイトについて</h2><p>${esc(C.tagline)}です。かつて一世を風靡したものの、最近あまり見かけなくなった人物の「現在」を、本人・所属先・競技団体などの公式情報と報道をもとにまとめています。</p>
<h2>掲載方針</h2><ul><li>各ページに情報の確認時点と情報源を記載します。</li><li>最新情報が確認できない場合は「最終確認できた公開活動」の時期を記載し、引退が確認できない人物を引退扱いにはしません。</li><li>住所、勤務先、家族構成など、本人が公表していない私生活は掲載しません。</li><li>芸能界を引退して一般の方になった人物は、公式発表された引退の事実のみを掲載します。</li><li>故人は現在の活動とは区別して表示します。</li></ul>`);
staticPage("privacy.html", "プライバシーポリシー", `<h2>広告について</h2><p>当サイトは第三者配信の広告サービス（Google AdSense）を利用する場合があります。広告配信事業者は、ユーザーの興味に応じた広告を表示するためにCookieを使用することがあります。Cookieを無効にする方法やGoogle AdSenseに関する詳細は、Googleの「広告 – ポリシーと規約」をご確認ください。</p>
<h2>アクセス解析について</h2><p>当サイトはGoogleアナリティクスを利用する場合があります。データ収集のためにCookieを使用しますが、個人を特定する情報は含みません。</p>
<h2>お問い合わせで取得する情報</h2><p>お問い合わせや訂正・削除依頼でいただいた氏名・連絡先などは、ご連絡への対応にのみ使用し、法令に基づく場合を除き第三者に提供しません。</p>
<h2>免責事項</h2><p>掲載情報は確認時点のものであり、その正確性・最新性を保証するものではありません。リンク先の外部サイトの内容について当サイトは責任を負いません。</p>
<p class="upd">制定日：${TODAY}</p>`);
staticPage("contact.html", "お問い合わせ", `<p>当サイトへのご意見・ご質問は、以下からご連絡ください。掲載内容の誤りや削除のご依頼は<a href="removal.html">情報の訂正・削除依頼</a>をご覧ください。</p>${contactLine}`);
staticPage("removal.html", "情報の訂正・削除依頼", `<p>掲載情報の誤り、更新、削除のご依頼を受け付けています。ご本人・所属事務所・関係者の方からの削除依頼には、内容を確認のうえ速やかに対応します。</p>
<h2>ご連絡いただきたい内容</h2><ol><li>対象ページのURLまたは人物名</li><li>訂正・削除を希望する箇所</li><li>正しい情報と、その根拠となる情報源（公式発表など）</li><li>ご本人・関係者の場合はその旨と連絡先</li></ol>${contactLine}`);

// home
{
  const rel = "index.html", r = "";
  const ranked = RANK.map((id) => byId[id]).filter((p) => p && !p.private);
  const useRank = ranked.length >= 10;
  let top = useRank ? ranked.slice(0, 10) : [];
  if (!useRank) { const pool = [...P.filter((p) => p.featured && !p.private), ...recent.filter((p) => !p.private)]; for (const p of pool) { if (top.length >= 10) break; if (!top.includes(p)) top.push(p); } }
  const rankHtml = `<section class="ranking"><h2>クリックランキング</h2><p class="upd">${useRank ? "前日のアクセス数をもとに毎日更新" : "※アクセス集計の開始前のため、現在は編集部のおすすめを表示しています"}</p><ol class="rk">${top.map((p, i) => `<li class="rk-item rk-${i < 3 ? ["gold", "silver", "bronze"][i] : "std"}"><a href="p/${p.id}.html"><span class="rk-no">${i + 1}</span><span class="rk-body"><b>${esc(p.name)}</b><small>${esc(p.genre)}・${esc(cut(nowText(p), 34))}</small></span><span class="rk-go">›</span></a></li>`).join("")}</ol></section>`;
  const gl = Object.entries(genres).sort((a, b) => b[1].length - a[1].length);
  const fl = Object.entries(features).filter(([f]) => T.features[f]).sort((a, b) => b[1].length - a[1].length);
  const body = `<section class="hero"><h1>${esc(C.siteName)}</h1><p>${esc(C.tagline)}。情報源と確認時点つきで、${P.length}人の「いま」を掲載中。</p>
<form class="sbox big" action="search.html"><input name="q" type="search" placeholder="気になる「あの人」の名前を入力" aria-label="人物検索"><button>検索</button></form></section>
${adSlot("home-top", r)}
<h2>ジャンルから探す</h2><ul class="chips">${gl.map(([g, l]) => `<li><a href="genre/${genreSlug(g)}.html">${esc(g)}<small>${l.length}</small></a></li>`).join("")}</ul>
<h2>特集から探す</h2><ul class="chips">${fl.slice(0, 12).map(([f, l]) => `<li><a href="feature/${f}.html">${esc(T.features[f])}<small>${l.length}</small></a></li>`).join("")}<li><a href="features.html">すべての特集・年代別 ›</a></li></ul>
${rankHtml}${adSlot("home-ranking", r)}
<h2>最近更新された人物</h2>${grid(recent.slice(0, 8), r)}<p class="more"><a href="recent.html">更新一覧をもっと見る ›</a></p>
${adSlot("home-bottom", r)}`;
  write(rel, layout({ rel, title: `${C.siteName}｜あの人は今何してる？現在の活動まとめ`, desc: `${C.tagline}。一発屋芸人、元アイドル、元サッカー日本代表など${P.length}人の現在を情報源つきで掲載。`, body, jsonld: [{ "@context": "https://schema.org", "@type": "WebSite", name: C.siteName, url: C.siteUrl, potentialAction: { "@type": "SearchAction", target: C.siteUrl.replace(/\/$/, "") + "/search.html?q={q}", "query-input": "required name=q" } }], headerSearch: false }));
}

// sitemap & robots
const base = C.siteUrl.replace(/\/$/, "");
fs.writeFileSync(path.join(OUT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.filter((p) => p.index).map((p) => `<url><loc>${base}/${p.path.replace(/index\.html$/, "")}</loc><lastmod>${p.lastmod}</lastmod></url>`).join("\n")}\n</urlset>\n`);
fs.writeFileSync(path.join(OUT, "robots.txt"), `User-agent: *\nAllow: /\nDisallow: /search.html\nDisallow: /src/\n\nSitemap: ${base}/sitemap.xml\n`);
if (C.adsenseClient) fs.writeFileSync(path.join(OUT, "ads.txt"), `google.com, ${C.adsenseClient.replace("ca-", "")}, DIRECT, f08c47fec0942fa0\n`);

console.log(`built ${pages.length} pages (${pages.filter((p) => p.index).length} in sitemap) for ${P.length} people`);
