# 五分鐘 Demo 腳本 — AI Support Copilot

> 公開去識別化版本。這份腳本用於 local portfolio demo，不是私人逐字稿。

> 目標：讓 reviewer 在五分鐘內看到四層時區架構全部真實運作，
> 外加一個他沒預期的東西——support ticket 變成 revenue 訊號。

## 事前準備（demo 前 30 分鐘）

```bash
npm install
./start-demo.sh           # optional full demo: reset DB + start server + Slack listener
open http://localhost:4310/dashboard
```

> 如果沒有 Slack tokens，可以先跑 `npm test` 和 `npm run eval`，或只啟動 `npm run dev` 測 dashboard API。

檢查清單：
- [ ] Dashboard 打開，deflection rate ≈ 90%（歷史數據），feed 有料
- [ ] 雙時鐘走動（台北 / 美西）
- [ ] Optional Slack 三個頻道就位：customer demo channel、customer inbox webhook、engineering webhook
- [ ] 對 #customer-dm-demo 發一句測試訊息確認 listener 活著，然後 `./demo-reset.sh` 再跑一次歸零

## 開場（30 秒）

> 「我假設你是我們在美西的客戶，現在是你的上午十點——台北的凌晨兩點，我在睡覺。
> 左邊是你的 Slack，右邊是這套系統的儀表板。接下來所有事情都是 live 的，不是錄影。」

## Act 1 — 自動解決（90 秒）：第 1 層

reviewer 在 Slack 輸入（或你替他輸入）：

```
Our price test on lunaria-skincare isn't showing any data, is it broken?
```

**看點**：
- 約 20 秒內 Slack 收到回覆（診斷 <1 秒，其餘是 LLM 撰寫回覆）：實驗才上線 25 分鐘，analytics 有 10 分鐘 cache，這不是 bug
- Dashboard feed 即時跳出：`AUTO · cache window false positive · ~20s`
- 指著回應時間說：「**20 秒，vs 等我醒來的 16 小時——快 2,880 倍**。這就是 Q3 的答案」

## Act 2 — 統計判斷 + P1 升級（90 秒）：第 3 層

```
The traffic split on northwind-outdoors looks way off, something is wrong
```

**看點**：
- AI 沒有套模板——它真的跑了 chi-square 檢定，p < 0.001，確認這是真異常
- 客戶收到誠實回覆：「已確認是真實統計異常，已升級工程團隊」
- **Engineering channel 同時收到完整診斷**：統計數字、已排除原因、該查哪裡
- Dashboard 顯示紅色 `ESCALATED`
- 台詞：「AI 知道自己的邊界。它能證明異常存在，但不假裝知道原因——這時候人才進場」

## Act 3 — Upsell 訊號（60 秒）：support 變 revenue

```
By the way, can we test different prices on sundial-coffee too?
```

**看點**：
- 這不是 bug，AI 認出這是 **Starter 客戶在問 Growth 功能**
- 客戶收到的回覆：友善告知 price testing 在 Growth 方案，要不要幫你設定
- 內部 channel 收到 `:moneybag:` 警報：**+$1,200/yr ARR 機會**
- Dashboard 金色 `UPSELL +$1,200` badge，Expansion ARR 計數器跳動
- 台詞：「這就是 Q2 說的——support ticket 不只是成本，是 expansion revenue 的訊號源。
>   每一張這種 ticket，AI 都不會漏接」

## Act 4 — Human handoff（60 秒）：第 4 層

```
The conversion lift on glasswing-apparel looks huge, can we ship the winner?
```

**看點**：
- z-test 顯著，**但** AI 偵測到 audience filter → 可能有 confounding
- AI 拒絕直接說「是真的」，回覆兩面並陳，升級真人驗證
- glasswing 是 **Pro 客戶**（$599/月）——指著 dashboard 的紫色 PRO chip：
> 「Pro 客戶的 P2+ ticket 一律有真人跟進，AI 只做第一時間響應。這是 handoff 協議，寫在系統裡，不是口頭承諾」

## 加碼 — Eval 架構（60 秒，如果 reviewer 還想看）

切到 terminal，跑一行指令（讀已存報告，2 秒出結果，零風險）：

```bash
node eval/run.js --compare
```

輸出：

```
rootCauseAccuracy: keyword=75.8% vs claude=82.3% · z=-0.88, p=0.3776 → not significant at n=62
```

**台詞**（這段是整場 demo 的思想高潮）：

> 「我用兩個分類器 A/B test 這個 bot——用的是你們自己賣的 two-proportion z-test。
> Claude 分類器看起來贏了 6.5 個百分點，但 n=62 不顯著，p=0.38。
> 所以我不宣稱它比較好。**這是你們的客戶每天在犯的錯——樣本不夠就宣布贏家——
> 我不會對自己的系統犯這個錯。**
> 另外，62 個案例裡 false-resolution 是零：AI 答不準時會升級真人，從不亂猜。」

## 收尾（30 秒）

指著 dashboard 四個數字：

> 「Deflection rate、回應速度、偵測到的 expansion ARR、ticket 總量——
> 這四個數字就是我上任後每週跟你回報的 scorecard。
> 今天的數據是我自己設計的情境，上任第一個月我會用真實 ticket 把它們換成真的。」

## 故障預案

| 風險 | 預案 |
|------|------|
| 現場網路掛 | 全部跑 localhost，Slack 需要網路——備 Loom 錄影 |
| Claude CLI 逾時 | reply.js 有 template fallback，demo 不會死 |
| Slack webhook 失效 | dashboard 照樣即時更新，改以 dashboard 為主軸 |
| exp_102 超過 2 小時 | 重跑 `./demo-reset.sh`（launched_at 會重設為 25 分鐘前） |
