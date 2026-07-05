# ExperimentOps AI 客服營運系統 Case Study

> 公開去識別化版本。公司名稱、客戶 / 店家名稱、ticket、定價假設與營運假設皆為合成或去識別化內容。

> 範例情境：以 A/B testing SaaS 公司為例。

這份 case study 說明：AI 可以如何協助 CS cover adjacent roles、這個角色如何貢獻 `$1M ARR / employee`、以及如何用 AI agent 解決台灣與美國客戶之間的時區問題。

## 0. 假設與邊界

因為部分營運數字沒有公開，我先把已知資訊、假設、和實測結果分開。

| 項目 | 目前採用的數字 / 假設 | 來源 |
|------|------|------|
| 團隊規模 | 5 人，目前沒有專職 full-time CS | case-study assumption |
| 2026 ARR 目標 | `$10M ARR` | case-study assumption |
| 定價 | Starter `$99`、Growth `$199`、Scale `$399`、Pro `$599` / 月，另有 usage-based overage | 公開定價 |
| 客戶地理分佈 | 主要是美國 merchant，與台灣約 13-16 小時時差 | case-study assumption |
| 方案分佈 | Starter 30% / Growth 40% / Scale 20% / Pro 10% | 假設，拿到真實資料後可替換 |
| Ticket 量 | 低 / 中 / 高三種情境：每週 30 / 80 / 150 張 | 假設 |
| AI deflection rate | `66.1%`，來自 62-case frozen synthetic corpus | Proof of concept 實測 |
| False-resolution rate | 同一語料中 `0/41` 次 auto-reply 發生 false resolution | Proof of concept 實測 |

最重要的 operating assumption 是：如果目前沒有專職 CS，那 support 工作很可能落在 founder、CTO、或 engineering team 身上。所以這個角色的第一個貢獻不只是「回 ticket」，而是把這些時間還給產品、工程、銷售和客戶開發。

## 1. AI 可以協助 cover 的 Adjacent Roles

| 角色 | 傳統職責 | AI-assisted 後的做法 |
|------|------|------|
| **CS / Support** | 回覆 inbound 問題、排查客戶遇到的狀況 | Agent 處理可規則化的 tier-1 diagnosis 和 draft replies；人處理模糊、高風險、需要判斷的 cases |
| **CSM / Customer Success** | 主動監控帳戶健康、降低 retention risk | Agent 偵測 stalled tests、重複 SRM 問題、inactive accounts、Pro 客戶卡住等訊號 |
| **CX Analytics** | 把客戶 feedback 整理成 product insight | Agent 每週整理 root-cause frequency，輸出給 product / engineering |
| **SDR / Sales Support** | 準備 demo context、回答售前問題 | Agent 先整理 account context，人帶著脈絡進 call |
| **AM / Account Management** | 找出 expansion / upsell 機會 | Agent 偵測 feature request 和 usage pattern，例如客戶自然問到高階方案功能 |

我的優先順序是：

> **CSM > CS > CX Analytics > SDR > AM**

先釐清 CS 和 CSM 的差別：**CS** 是客戶已經來問問題時，把問題接住、診斷、回覆、必要時升級；**CSM** 是客戶還沒抱怨前，主動看帳戶健康，提前發現他可能卡住或流失。

所以這個排序不是說 CS 不重要。Day-to-day foundation 仍然是 CS；但最高槓桿的 adjacent role 是 CSM，因為它能在客戶失去信任之前先出手。

實際執行順序會是：

1. 先接穩 inbound support。
2. 把每張 ticket 和每個 experiment state 轉成 customer-health signal。
3. 把重複出現的問題回饋給 product / engineering。
4. 在 support 裡自然捕捉 sales 或 expansion signals，而不是一開始就做 heavy outbound。

這點在 ExperimentOps 特別成立，因為很多 support 問題不是一般 FAQ，而是 A/B testing interpretation problem：traffic imbalance、inconclusive result、attribution mismatch、tracking setup、experiment configuration。這類問題適合 structured diagnosis，但前提是 AI 有明確 guardrails。

## 2. 如何貢獻 `$1M ARR / Employee`

我會把 `$1M ARR / employee` 解讀成公司層級的 productivity metric：

> `$1M ARR / employee = company ARR / company headcount`

多雇這個人，會讓這個 ratio 變好還是變差？



### Path A: 把 Founder / CTO 時間還回去

如果 founder 和 CTO 現在每週合計花 10 小時處理 support，接手 inbound support 後，這些時間可以回到 product、engineering、sales 和 customer conversations。

### Path B: Retention Defense

依目前假設的方案分佈，一個平均客戶約 `$3K ARR`。更快的 first response、主動監控、以及及早介入，可以降低客戶因為「測試看起來壞掉」、「數據不可信」、「結果解讀困難」而 churn 的機率。

示意模型：

| 避免流失 | 保住的 ARR |
|------|------|
| 10 個 Growth 客戶 | `$23,880` |
| 5 個 Scale 客戶 | `$23,940` |
| 2 個 Pro 客戶 | `$14,376` |
| **合計** | **`$62,196 ARR`** |

### Path C: 從 Support 訊號抓 Expansion

一些 upgrade signal 會自然出現在 support 裡：

| 訊號 | 例子 |
|------|------|
| Feature request | Starter 客戶問 price testing，而這是 Growth+ 功能 |
| Usage pressure | Overage cost 已經高於下一個 plan |
| Support expectation | 客戶問 priority support 或 dedicated Slack support |

示意模型：每月 5 次升級，例如 3 次 Starter-to-Growth、2 次 Growth-to-Scale，約等於 `$100.8K ARR / year`。

重點不是這些假設數字一定會成立，而是 support 可以變成一個 measurable operating system：保護 founder time、保護 retention、偵測 expansion、同時維持高 headcount efficiency。

### Are we ready? Capacity Reality Check: 要做到 `$1M+ ARR / employee`，真人介入率必須被反推

我會用比較接近專業 SaaS support 的角度反推。這不是來自 A/B testing 公司經驗，而是根據我過去在 Trimble Ag 這類專業 SaaS / technical customer environment 做 issue solving 的經驗：會發問的客戶通常不是完全新手，很多是 experienced customers。他們的問題常常不是「按鈕在哪裡」，而是和 workflow、data interpretation、system behavior 有關，所以一張真正需要真人介入的 ticket，含診斷、回覆、記錄、回饋產品，估 40 分鐘是合理的。

先用前面的平均客價反推：

| 項目 | 數字 |
|------|------|
| Average ARR / customer | `$2,988` |
| 2026 goal | `$10M ARR` |
| 推估客戶數 | `$10,000,000 / $2,988 ≈ 3,347 customers` |
| 若每客戶每週 1 張 ticket | 約 `3,347 tickets / week` |
| 6 人團隊下 ARR / employee | `$10M / 6 = $1.67M ARR / employee` |

這裡先用「每客戶每週 1 張 ticket」當粗估基準。真實情況會更不平均：有些 ticket 初步 solve 後客戶還會 come back，形成 repeat contact；也有些客戶幾乎不問問題，但這不一定是好事，因為完全沉默的客戶也可能代表 adoption 低、退訂風險高。進公司後需要用真實 ticket volume、repeat contact rate、silent account behavior 重新校正。

這代表如果 ExperimentOps 在 6 人團隊下達到 `$10M ARR`，公司其實不是只要做到 `$1M ARR / employee`，而是要做到 **`$1.67M ARR / employee`**。所以 support role 不能用傳統「每張 ticket 都人工處理」的方式運作。

我的工作也不會只是 CS；時間分配會自然變成一半 CS、一半 CX Analytics / AI quality loop：

| 工作 | 目的 |
|------|------|
| Deep human intervention | 處理真的需要人判斷的 escalated tickets |
| AI quality review / CX Analytics | 檢查 flagged AI sessions、找出 AI 沒答好的原因、回饋 documentation / product / automation |

我會把 AI review 設計成 event-based，而不是每張都人工看。系統先自動 flag 可能不好的 session，例如：

- Session 過長，代表 AI 沒有高效回覆客戶問題。
- Session 結束後客戶給不滿意 / not helpful，可能代表沒有回答到問題。
- 同一客戶的問題重複性質太高，代表一直在同一個問題繞圈，而 AI 無法正確判定。
- AI confidence 低。
- 該 session 涉及 Pro 客戶、billing、tracking loss、或 high-risk experiment。

這裡的兩個名詞定義如下：

| 名詞 | 定義 |
|------|------|
| **真人 deep intervention** | AI session 中客戶點選「不滿意回答」或 not helpful；或系統判定這個問題無法直接由 AI 給出答案或協助，必須真人確認與回覆 |
| **Flagged AI sessions** | 原本沒有直接交給真人，但系統偵測到可能品質不佳的 AI session，例如 session 過長、客戶不滿意 / not helpful、同一問題反覆提問、AI confidence 低、或涉及高風險客戶 / 高風險實驗 |
| **FTE（Full-Time Equivalent）** | 全職人力換算；1 FTE 約等於 1 位全職員工每週 40 小時工作量 |

兩者的工作內容不同：

| 類型 | 發生時機 | 實際工作 | 是否直接回客戶 |
|------|------|------|------|
| **Deep human intervention** | AI 當下判斷不能處理，或客戶明確 not helpful / dissatisfied | 真人接手、查資料、回覆客戶、必要時升級工程、記錄原因 | 會 |
| **Flagged AI session review** | AI 已經回完，但系統標記「品質可能不好」 | 看 transcript、判斷 AI 哪裡沒答好、標記原因、整理成 prompt / KB / product feedback；必要時再升級成人工介入 | 通常不會，除非發現客戶仍未解決 |

AI 自動偵測這些 flag 的成本接近 0；人的工作是 review flagged sessions，找出系統為什麼沒解好。我會假設每個 flagged session 人工 review 15 分鐘，真正 escalated ticket 需要 40 分鐘。這裡先保守假設 deep intervention 一次可以解決，客戶不會再次回來追問；實際上 repeat contact rate 需要另外追蹤。

Flagged AI session review 用 15 分鐘是合理的，因為如果希望系統越做越順，前期內部就要有點像 Scale AI 的 data labeling / QA loop：把 AI 沒答好的 session 標示出來，分類原因，累積成 prompt、knowledge base、handoff rule、product documentation 的改善資料。

另外，我不會假設一個 full-time employee 每週 40 小時都能拿來處理 ticket 或 QA。實際工作會有 team meeting、product sync、handoff、training、documentation alignment 等固定成本。我先抓 **20% meeting / coordination overhead**，所以每 1 FTE 每週真正可投入 support ops 的時間是：

```text
40h × 80% = 32h / week
```

用三個 maturity stages 反推：

| 階段 | 真人 deep intervention | Flagged AI sessions | Retention target | Deep work hours / week | QA review hours / week | Total support ops hours / week | FTE needed if 40h all usable | Realistic FTE needed with 20% overhead |
|------|------:|------:|------:|------:|------:|------:|------:|------:|
| Early system | 10% tickets | 20% of AI-handled tickets | 70% | 223h | 151h | 374h | 9.3 FTE | 11.7 FTE |
| Scaling system | 5% tickets | 10% of AI-handled tickets | 80% | 112h | 79h | 191h | 4.8 FTE | 6.0 FTE |
| Target AI-native system | 1% tickets | 5% of AI-handled tickets | 90% | 22h | 41h | 64h | 1.6 FTE | 2.0 FTE |

如果目前系統只能做到 10% tickets 需要真人深度介入，那以 `$10M ARR` 的客戶量來看，考慮 meeting / coordination overhead 後現實上需要接近 12 個 support / support ops FTE，這和 `$1M+ ARR / employee` 的目標衝突。這顯然不符合真實情況因為2026年做成10M ARR應該是可達成目標。代表目前在公司真人intervention的時間和機率可能比想像中的理想。但也需要保留如果產品功能變多或開發多樣性帶給CS新的挑戰。無論如何，這項表格說明了多項參數對FTE需求的影響。

如果做到 5% deep intervention，也還需要約 6 個 realistic FTE。即使進入 target AI-native system，把 deep human intervention 壓到約 1%、flagged AI review 壓到約 5%，考慮 meeting / coordination overhead 後仍然大約需要 2.0 FTE。這代表目標不是「一個人永遠看完所有東西」，而是讓 AI 回覆、flagging、labeling、knowledge base、handoff rule 持續改善，讓人工時間逐步從救火轉成系統優化。

所以我會把這題的結論改成：

> 要達到 `$1M+ ARR / employee`，我的工作不是「多快回 ticket」，而是建立一套讓真人只介入 top exception cases 的 support system。前期最重要的是把 AI diagnosis、auto-reply quality、human handoff、flagged-session review 做準，讓 deep intervention rate 從 10% → 5% → 1% 下降。

這也是為什麼 Path A / B / C 仍然成立：Path A 還 founder / CTO 時間、Path B 防守 retention、Path C 抓 expansion。但要真正支撐 `$1.67M ARR / employee`，底層必須是這個 AI-native operating model，而不是傳統 support headcount model。

## 3. 用 Agent 解決時區問題

時區問題不只是 response speed，而是 risk management。美國 merchant 可能在台灣深夜送出 support message，而他的 active experiment 正在花錢跑。

我會設計四層 support system：

| 層 | 機制 | 目的 |
|------|------|------|
| 1. Auto-resolve | Agent 診斷並回覆安全的 tier-1 問題 | 減少可規則化問題的等待時間 |
| 2. Draft queue | Agent 先診斷 + 寫草稿，人早上 approve | 保留品質控管，處理需要判斷的 case |
| 3. P1 escalation | 嚴重 live issue 直接 alert 對的人 | 不讓 revenue-impacting issue 等 16 小時 |
| 4. Human handoff | 低信心、客戶連續不滿、高價值客戶 case 轉真人 | 避免客戶掉進 AI loop |

這裡也需要 SLA / on-call 邏輯。不是每個半夜訊息都應該叫醒工程師。

| Priority | 例子 | Overnight handling |
|------|------|------|
| **P1** | Storefront broken、script 影響 checkout、high-volume active test 完全失去 tracking | 立刻 alert on-call / engineering |
| **P2** | Significant SRM、Pro 客戶卡住、analytics discrepancy 影響客戶決策 | Agent 先診斷 + draft，早上第一優先處理 |
| **P3** | How-to、pricing、attribution explanation、一般 setup 問題 | Agent 直接回覆或進 draft queue |

但如果只靠台灣工程師處理 P1，其實還是不完整。就算半夜叫醒台灣工程師，他也不一定能在剛醒來、低狀態下做出高品質判斷。更穩的做法，是在台灣以外放一個能 cover 美國白天的工程或 technical escalation owner。

如果只能補一個時區，我會優先選 **US Central Time**（或接近 Central / Eastern 的 Americas coverage），而不是歐洲。

| 選項 | 優點 | 風險 |
|------|------|------|
| **US Central / Eastern** | 覆蓋美國主要工作時段，能接住大部分 US merchant 的 live issue；和台灣形成日夜交接 | 成本通常高於台灣 |
| US Pacific | 最貼近西岸客戶，但會漏掉較多美東上午時段 | 對全美 coverage 較窄 |
| Europe / UK | 可以橋接台灣下午與美國上午，適合 follow-the-sun handoff | 對美國下午與西岸核心時段 coverage 不夠完整 |

如果 ExperimentOps 的客戶主力確實在美國，我會選 US Central / Eastern。台灣工程師 cover Asia daytime / US evening，Americas engineer cover US business hours。

老闆一定會問：多一個工程師什麼時候划算？這裡可以用 churn reduction 反推。

先釐清：**churn rate 是退訂率 / 流失率**。下面所有情境都先固定一個假設：多一個 Americas engineer 讓 churn 有 **20% relative reduction**。意思不是「退訂率變成 20%」，也不是「直接少 20 percentage points」，而是「原本會退訂的那群客戶裡，有 20% 被救回來」。

例子：如果原本 annual churn 是 15%，20% relative reduction 後會變成 12%。

```text
15% × (1 - 20%) = 12%
```

以 `$10M ARR` 為例：

| 原本 annual churn | 改善後 annual churn | 原本一年流失 ARR | 多一個工程師救回 ARR / year |
|------:|------:|------:|------:|
| 10% | 8% | `$1.0M` | `$200K` |
| 15% | 12% | `$1.5M` | `$300K` |
| 20% | 16% | `$2.0M` | `$400K` |
| 25% | 20% | `$2.5M` | `$500K` |
| 30% | 24% | `$3.0M` | `$600K` |

Break-even 的意思是：**救回來的 ARR >= 這位工程師一年的 fully-loaded cost**。

公式：

```text
Break-even ARR = additional engineer annual cost / (baseline annual churn rate × 20%)
```

換成白話：如果 baseline churn 越高，或工程師能救回的 churn 越多，就越早打平；如果 baseline churn 很低，就需要更高 ARR 才打平。

| Additional engineer fully-loaded cost | 如果 baseline churn 是 10% | 如果 baseline churn 是 15% | 如果 baseline churn 是 20% | 如果 baseline churn 是 25% | 如果 baseline churn 是 30% |
|------:|------:|------:|------:|------:|------:|
| `$100K / year` | ARR 到 `$5.0M` 打平 | ARR 到 `$3.3M` 打平 | ARR 到 `$2.5M` 打平 | ARR 到 `$2.0M` 打平 | ARR 到 `$1.7M` 打平 |
| `$150K / year` | ARR 到 `$7.5M` 打平 | ARR 到 `$5.0M` 打平 | ARR 到 `$3.8M` 打平 | ARR 到 `$3.0M` 打平 | ARR 到 `$2.5M` 打平 |
| `$200K / year` | ARR 到 `$10.0M` 打平 | ARR 到 `$6.7M` 打平 | ARR 到 `$5.0M` 打平 | ARR 到 `$4.0M` 打平 | ARR 到 `$3.3M` 打平 |

所以如果 Americas engineer 的 fully-loaded cost 是 `$150K / year`，baseline annual churn 是 15%，只要公司 ARR 到 `$5M`，用 churn reduction 保住的 ARR 就能 cover 這個 headcount。如果 ExperimentOps 已經接近 `$10M ARR`，即使 baseline churn 只有 10%，也幾乎能打平。這還沒把 founder / CTO 半夜被打斷、P1 incident 更快解決、以及更高 Pro retention 算進去。

Human handoff triggers：

- Agent 無法分類 root cause。
- 客戶回覆出現 “still not working” 或 “this didn’t help”。
- Pro 客戶有任何 P2+ issue。
- 問題涉及 billing、refund、修改 Shopify settings、暫停 tests、修改 scripts、或代表公司做承諾。

Agent 預設應該是 **read-only**。它可以診斷、寫草稿、引用文件、記錄 root cause、建立內部 escalation message；但不能自己改 Shopify 設定、暫停 tests、改 scripts、動 billing，或承諾 refund。這些都要 human approval。

## 4. Proof Of Concept

我做了一個小型 AI Support Copilot 來驗證這個 workflow。這個copilot是我上次遞交職缺申請時所附上的exp 101~ 107的延伸，我們將七種實驗情境延伸出62種問法。

7 組 exp_101–exp_107 提供「實驗欄位和數據」
例如 visitors、conversions、WebPixel 狀態、audience filter、Liquid snippet 狀態等。
62 張 ticket 是不同客戶問法 / 語氣 / 問題類型。
每張 ticket 都指定一個 exp，系統會用該 ticket 的文字 + 對應 experiment 的資料去診斷。

它包含：

- Slack Socket Mode listener，接收 live support message。
- A/B testing 常見 support case 的 diagnosis engine。
- 統計檢查，例如 chi-square SRM detection 和 two-proportion z-test。
- Human handoff paths。
- Upsell signal detection。
- Postgres logging，用來做 root-cause analysis。
- Redis caching，降低重複 LLM calls。
- Live dashboard，追蹤 support operations。

### Evaluation


這裡比較兩種分類方式：**Keyword baseline** 是用固定關鍵字 / 規則判斷 ticket 類型的 deterministic baseline；**Claude classifier** 是用 Claude 讀完整 customer message 後判斷 root cause、是否需要 escalation、以及是否有 upsell signal。

| Metric | Keyword baseline | Claude classifier |
|------|------|------|
| Root-cause accuracy | 75.8% | 82.3% |
| Deflection rate | 59.7% | 66.1% |
| False-resolution rate | 0/37 | 0/41 |
| Escalation recall | 100% | 100% |
| Escalation precision | 60.0% | 71.4% |
| Upsell recall / false positives | 100% / 0 | 100% / 0 |

最重要的指標是 false resolution：AI 自動回覆，但診斷錯。這在 support 裡比「不會答」更危險，因為客戶會照錯的方向排查，最後更不信任產品。

在這組 synthetic corpus 裡，Claude classifier 有 41 次 auto-reply，沒有 false resolution。

但我不會把它當成 production guarantee。`0/41` 的 95% confidence interval 上限仍然約 8.6%。所以我會把它當成 pre-launch guardrail，進公司後要用真實 ticket 在 shadow mode 重新校正。比較 keyword baseline 和 Claude classifier，Claude 看起來比較好，但在這個樣本數下差異不顯著（`p=0.38`）。所以我不會說 “Claude wins”；我會說：方向 promising，但樣本太小，不能宣稱 winner。

這 7 組 experiment fixtures 是刻意設計過的乾淨情境，彼此差異明顯，所以系統比較容易判斷 root cause。真實客戶情境通常會更複雜：同一個 experiment 可能同時有多個變因，例如流量來源改變、audience filter、theme update、促銷活動、廣告投放調整、樣本量不足、或 tracking 設定變動。這時候系統不一定能第一時間判定主要原因，而應該先提出 follow-up questions，收集缺少的 context，再用排除法逐步縮小可能原因。

另外，有些實驗即使做了改動，也可能沒有達到人類有感或商業上有意義的差異。這時候 support 不只是回答「顯著 / 不顯著」，也要協助客戶理解 statistical significance、practical significance、sample size、以及目前結果能不能支持商業決策。

所以未來可以在 CS agent 之外，加一層 **Experiment Analyst Agent / Statistics Review Agent**。它不負責一般客服回覆，而是專門處理較複雜的實驗解讀：多變因排查、樣本量判斷、顯著性與實際商業影響的差異、以及需要補問客戶哪些資訊。



## Closing

建立的不是單純的 AI chatbot，而是一套 **AI-native support system**：

- 客戶能快速得到安全、可引用文件或數據支持的回覆。
- AI 處理可規則化問題；真人只介入高風險、模糊、或高價值情境。
- 每張 ticket 都能回饋成 customer health、product insight、或 expansion signal。
- 系統持續用 flagged sessions 和真實 ticket 校正自己，而不是假設 AI 一開始就完美。

這樣 support 才能同時解決時區問題、保護 retention、回饋產品，並支撐 ExperimentOps 想維持的高 ARR / employee 目標。

初期反而會比較花時間，因為要先把系統的基礎資料建立起來：

1. 分析、flag、tag 真實 tickets，建立可以被 AI 和團隊共同使用的分類方式。
2. 回頭看退訂客戶在 CS 流程的哪個環節不滿，例如回覆太慢、診斷不準、資料解釋不清楚、或問題被來回轉交。
3. 建立更專門的 Experiment Analyst / Statistics Review Agent，處理多變因、樣本量、顯著性和 practical significance 的判斷。
4. 檢查是否有營收明顯增加、但訂閱級數沒有同步升級的商家。
這可能代表實驗量和商家營收不是完全線性相關，也可能代表客戶把 ExperimentOps 的數據視為參考而非主要決策依據，或是產品帶來的邊際效益開始遞減。
5. 建立追蹤 customer stickiness 的方法，作為未來產品定價和方案設計的依據。

所以初期該補 FTE 的時候還是需要補，因為公司是在跟時間賽跑。AI 可以降低重複工作、提高判斷一致性，但前期仍需要人把 ticket taxonomy、handoff rule、QA loop、customer health signal 建起來。

我也有思考過一個定價方向，但目前不會把它當成正式提案：改成統一 `$ / test` 或 `$ / test order` 的定價方式，功能和 perk 更一致，客戶透過續訂或介紹新客戶累積 credit，再用 credit 升級折扣級數；折扣是非線性的，級數越高折扣越好。這樣 incentive 不是一開始由 pricing plan 給出，而是由客戶使用和推薦行為累積出來。**出發點是希望每個客戶都能成為 ExperimentOps 的 ambassador，讓真實使用心得和短影片自然擴散**。不過在缺乏實際營運數據的情況下，我試算出來的結果不夠好，最大的原因是假設現有包test訂閱級數下，我們必須考慮顧客可能只用到test上限的60%，所以暫時只把它當作後續有更多 usage、retention、referral、stickiness data 後再驗證的方向。
