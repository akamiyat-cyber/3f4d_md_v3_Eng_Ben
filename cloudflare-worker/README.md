# 3F4D+MD Pro — Cloudflare Worker (Gemini API) セットアップ手順

ブラウザだけで 3 分ほどでデプロイできます（CLI 不要）。

## 手順 1: Gemini API キーを取得
1. [Google AI Studio](https://aistudio.google.com/apikey) を開く
2. **「Create API key」** をクリックして API キーをコピー

## 手順 2: Cloudflare Worker を作成・デプロイ
1. [Cloudflare Dashboard](https://dash.cloudflare.com/) にログイン
2. 左メニュー **「Compute (Workers)」→「Workers & Pages」→「Create」→「Create Worker」**
3. 名前を `f3d-md-chat` にして **「Deploy」**
4. **「Edit code」** を開き、このフォルダの `worker.js` の中身をすべて貼り付けて **「Deploy」**

## 手順 3: API キーを Secret として登録
1. Worker 画面の **「Settings」→「Variables and Secrets」→「Add」**
2. Type: **Secret**、Variable name: `GEMINI_API_KEY`、Value: 手順1の API キーを入力して **「Deploy」**
3. Worker の URL（例：`https://f3d-md-chat.xxxxx.workers.dev`）をブラウザで開き、`{"ok":true,...}` と表示されれば完了です！
