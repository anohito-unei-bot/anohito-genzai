# あの人の現在 — サイト一式

## フォルダ構成
- `data/people.json` … 人物データ（ここだけ編集すれば人物の追加・更新ができます）
- `data/taxonomy.json` … ジャンル・特集・年代の名前
- `data/ranking.json` … 人気ランキング（任意。アクセス解析の上位の人物IDを並べると、ランキングページが自動でできます）
- `config.json` … サイトURL・運営者名・連絡先・AdSense・アナリティクスの設定
- `build.mjs` … サイト生成プログラム
- `dist/` … 完成したサイト（このフォルダの中身をサーバーに置きます）

## 更新のしかた
1. `data/people.json` に人物を追加・修正する（項目は下記）
2. `node build.mjs` を実行する（Node.js 18以上）
3. `dist/` の中身をアップロードする

## 人物データの項目
| 項目 | 内容 |
|---|---|
| id | URLになる英数字（例：mario-balotelli → /p/mario-balotelli.html） |
| name / kana / en / aliases | 名前・読み（ひらがな）・英語表記・旧芸名や愛称（検索対象） |
| genre | ジャンル（taxonomy.json の genres のどれか） |
| status | 現在の状況（例：指導者、転身（政治家）、芸能活動終了（一般の方）） |
| now | 現在の活動（具体的に） |
| confirmed | 最終確認できた時点（例：2026年1月）。確認できない場合は「最終確認できた公開活動は〇年〇月」 |
| sources | 情報源 [{url, label}]。label に媒体名と記事の日付を入れる |
| features / group / era | 特集タグ・所属グループ・活躍した年代 |
| private | 一般の方になった人は true（引退の事実だけ表示。config の indexPrivatePersons が false なら検索エンジンにも載せない） |
| deceased | 故人の場合は没年月（例：「2024年5月」）。現在の情報と区別して表示 |
| featured | トップの「注目の11人」に出す場合は true |
| updated / added | 更新日・追加日（YYYY-MM-DD） |

## 公開前にやること
1. `config.json` の `siteUrl` を本番のURLに、`operatorName` と `operatorContact` を実際の内容に変更して再ビルド
2. ホスティング（Cloudflare Pages / Netlify など）に `dist/` を公開
3. Google Search Console にサイトを登録し、`sitemap.xml` を送信
4. AdSense 審査に通ったら `adsenseClient`（ca-pub-…）を入れて再ビルド（ads.txt も自動で作られます）

## 「よく見られている11人」の毎日自動更新
GitHub Actions（`.github/workflows/daily.yml`）が毎朝4:40（日本時間）に次の処理を行います。
1. Googleアナリティクス（GA4）から、前日に人物ページ（/p/…）が見られた回数を取得する
2. 多い順に `data/ranking.json` を作る（一般の方になった人は除外）
3. サイトを作り直して Cloudflare Pages に公開する

トップの作戦ボードは、ランキングに11人以上がそろうと「今よく見られている11人」に自動で切り替わります。それまでは `featured: true` の人を表示します。人気ランキングのページも同時にできます。

必要な設定（GitHubリポジトリの Settings → Secrets）：
- `GA4_PROPERTY_ID` … GA4のプロパティID（数字）
- `GA_CREDENTIALS` … GA4の閲覧権限を付けたGoogle Cloudサービスアカウントの鍵（JSONの中身）
- `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` … Cloudflare Pagesへの公開用

集計期間を直近7日間にしたい場合は、workflow の env に `RANK_DAYS: 7` を追加します。
