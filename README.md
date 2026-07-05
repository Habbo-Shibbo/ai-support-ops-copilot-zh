# AI Support Ops Copilot

> 以 A/B testing SaaS 公司為例的 AI 客服營運系統設計與 demo。

這是一份去識別化的作品集專案，用來展示如何把技術型客服從「回覆 ticket」升級成一套可衡量的 support operating system。

這個系統把每張 ticket 視為多種訊號：

- 可以安全自動回覆的問題
- 必須真人介入的風險 case
- AI 回覆品質需要 review 的 flagged session
- customer health / retention risk
- product feedback
- expansion / upsell signal

所有公司名稱、客戶名稱、ticket、定價假設、實驗資料都是合成或去識別化內容。本 repo 不包含私人客戶資料、原始準備材料、API key、Slack token、或任何專有 help center 內容。

## 這份專案展示什麼

- 以 A/B testing support 情境為例的客服診斷決策樹。
- SRM / traffic imbalance 與 conversion-rate interpretation 的統計判斷。
- 62 張 frozen synthetic ticket corpus。
- false resolution guardrail：AI 沒把握時要安全升級，而不是亂猜。
- support ticket 裡的 expansion signal 偵測。
- 時區問題下的 SLA / on-call / Americas coverage 設計。
- 用 root-cause frequency 和 dashboard 把客服變成營運資料。
- 用 ARR / headcount / FTE 反推 support capacity。

## 專案結構

```text
docs/
  support-ops-case-study.md      # 策略、capacity model、SLA / on-call 設計
  project-summary.md             # demo 架構與評估摘要
  eval-corpus-62-tickets.md      # 62 張 synthetic ticket corpus
  demo-script.md                 # local demo walkthrough
  anonymization-note.md          # 去識別化邊界

src/
  lib/                           # 診斷、分類、統計、upsell signal 邏輯
  eval/                          # corpus 與 evaluation harness
  kb/                            # synthetic knowledge base
  test/                          # Node.js test runner tests
  db/                            # demo schema 與 seed data
  public/dashboard.html          # local dashboard
```

## 快速執行

```bash
npm install
npm test
npm run eval
```

預設 eval 使用 deterministic keyword classifier，所以不用 LLM account 也能跑：

```bash
npm run eval
```

如果本機有 `claude` CLI，也可以跑 LLM classifier：

```bash
node src/eval/run.js --classifier=claude
```

## 評估摘要

62 張 synthetic corpus 的結果：

| Metric | Keyword baseline | Claude classifier |
|---|---:|---:|
| Root-cause accuracy | 75.8% | 82.3% |
| Deflection rate | 59.7% | 66.1% |
| False-resolution rate | 0/37 | 0/41 |
| Escalation recall | 100% | 100% |
| Escalation precision | 60.0% | 71.4% |
| Upsell recall / false positives | 100% / 0 | 100% / 0 |

這些數字不是 production guarantee。這份 corpus 是 frozen synthetic corpus；真正上線前應該用 shadow mode 對真實 ticket 重新校正，並把 false resolution 當成主要 guardrail。

## 核心思路

目標不是用 chatbot 取代客服，而是建立一套 AI-native support system：

- routine cases 快速回覆
- uncertain cases 轉真人
- flagged sessions 變成 QA / labeling / knowledge base 改善資料
- support tickets 回饋 product、CSM、retention、expansion
- support capacity 可以和 ARR / headcount 目標一起建模

