# ExperimentOps AI Support Copilot — 專案摘要

> 公開去識別化版本。本文件使用 synthetic demo data 與重新整理過的 generic knowledge base。

> 範例情境：以 A/B testing SaaS 公司為例。

## 一句話說明

嘗試做一個能查資料庫、跑統計檢定的客服 AI agent demo，參考常見 A/B testing support troubleshooting 邏輯（SRM 統計檢定、cache 機制、Liquid snippet 錯誤等），模擬幾種技術型 support ticket 的自動診斷與分流流程。

## 用到的工具 / Tech Stack

| 類別 | 工具 |
|---|---|
| 執行環境 | Node.js, Express |
| 資料庫 | Postgres（存 experiment 模擬數據與 ticket 紀錄）、Redis（回覆快取） |
| AI | Claude Code（headless `claude -p` 模式：分類客戶問題類別、生成回覆草稿） |
| 客戶/內部溝通管道 | Slack（Incoming Webhook 發回覆、Socket Mode 監聽客戶訊息） |
| 資料來源 | Synthetic KB（去識別化知識庫，用於診斷邏輯與 citation demo） |
| 測試 | Node.js 內建 test runner，23 個單元測試覆蓋統計計算與決策邏輯 |

## Workflow

```
客戶在 Slack 頻道打字
  → Slack 監聽程式接收，記住未完成的對話上下文
  → 系統用店名/測試類型從 Postgres 查出對應 experiment 的模擬數據
  → Claude 把客戶的話分類成固定類別（流量分配/沒資料/轉換率/Liquid錯誤/Shopify對不上/其他）
  → 決策樹依類別 + 資料庫數據跑對應邏輯：
      - chi-square 檢定（流量分配是否異常 SRM）
      - 兩比例 z 檢定（轉換率差異是否顯著）
      - 規則判斷（cache延遲、script/pixel關閉、liquid殘留、audience filter）
  → 能判斷出原因的：生成回覆草稿，發到客戶 Slack 頻道
  → 無法判斷根因的：告知客戶需要人工查看，同時把數據細節發到工程團隊 Slack 頻道
  → 全程記錄進 Postgres，可以查詢「哪種問題出現次數較多」
```

## 七個情境假設與 Postgres 模擬數據

先列出情境對應的預期結果，再附上資料庫裡完整的原始數據。

| ID | 情境 | 預期結果 |
|---|---|---|
| exp_101 | SRM 異常 | chi-square p<0.001 → 升級工程團隊，告知客戶已確認異常、尚無根因 |
| exp_102 | 剛上線25分鐘的cache誤判 | 判定為cache延遲，不升級，建議等待 |
| exp_103 | Liquid snippet殘留 | 判定為主題程式碼殘留，提供修復步驟，不升級 |
| exp_104 | 60/40但屬於正常隨機波動 | chi-square p=0.045（不顯著），不升級，解釋為隨機波動 |
| exp_105 | WebPixel被關閉 | 判定為追蹤功能未啟用，提供啟用步驟，不升級 |
| exp_106 | 有audience filter，轉換率沒受影響 | 流量不均屬filter造成、非bug；z檢定不顯著（p=0.25），可以直接回覆客戶沒有問題 |
| exp_107 | 同樣有audience filter，但轉換率有顯著差異 | z檢定顯著（p≈0），但因為資料庫只有聚合數字、無法驗證是否confounding造成 → 升級人工複核，不直接告知客戶「提升是真的」 |

完整的 Postgres `experiments` 表內容（所有情境的 `traffic_split` 設定都是 control 0.5 / variant 0.5，故省略該欄位；表格較寬，拆成兩張方便閱讀）：

| 欄位 | exp_101 | exp_102 | exp_103 | exp_104 |
|---|---|---|---|---|
| store_name | northwind-outdoors | lunaria-skincare | forge-and-anvil | sundial-coffee |
| test_type | price_test | price_test | theme_test | shipping_test |
| control_visitors | 5500 | 3 | 1200 | 60 |
| variant_visitors | 4500 | 2 | 1180 | 40 |
| control_conversions | 165 | 0 | 40 | 3 |
| variant_conversions | 158 | 0 | 44 | 2 |
| script_status | enabled | enabled | enabled | enabled |
| webpixel_status | enabled | enabled | enabled | enabled |
| audience_filter_enabled | false | false | false | false |
| theme_updated_during_test | false | false | **true** | false |
| theme_snippet_status | clean | clean | **orphaned_reference** | clean |
| launched_at（相對時間）| 5天前 | 25分鐘前 | 10天前 | 6小時前 |

| 欄位 | exp_105 | exp_106 | exp_107 |
|---|---|---|---|
| store_name | birchwood-furniture | palette-and-paper | glasswing-apparel |
| test_type | price_test | price_test | price_test |
| control_visitors | 900 | 8000 | 8000 |
| variant_visitors | 890 | 2000 | 2000 |
| control_conversions | 0 | 240 | 240 |
| variant_conversions | 0 | 70 | **100** |
| script_status | enabled | enabled | enabled |
| webpixel_status | **disabled** | enabled | enabled |
| audience_filter_enabled | false | **true** | **true** |
| theme_updated_during_test | false | false | false |
| theme_snippet_status | clean | clean | clean |
| launched_at（相對時間）| 3天前 | 7天前 | 4天前 |

exp_106 與 exp_107 故意只改 `variant_conversions` 一個數字（70 → 100），用來對照同樣的audience filter情境下，轉換率差異從「不顯著」變成「顯著」時，系統該如何反應的兩種不同結果。

## 為什麼是這幾個情境：依據官方文件設計，不是憑空假設

決策樹（`lib/diagnose.js`）裡的每一條判斷邏輯，都對應到 synthetic KB 裡的一篇去識別化文件，先把可公開的 troubleshooting principle 整理成 `src/kb/`，再依文件內容寫判斷邏輯，不是憑空編出來的規則：

| 情境 | 對應官方文件 | 文件裡的關鍵說明 |
|---|---|---|
| exp_103 Liquid snippet殘留 | [Troubleshooting liquid asset error](https://example-help-center.local/en/articles/11991499-troubleshooting-liquid-asset-error-appearing-in-your-store) | 主題更新時若snippet檔案被移除但程式碼引用還留著，會出現 `Could not find asset` 錯誤，文件本身就提供了修復步驟 |
| exp_102 / exp_105 沒資料/WebPixel | [Troubleshooting missing analytics data](https://example-help-center.local/en/articles/13568587-troubleshooting-missing-analytics-data-in-your-a-b-test) | 分析資料會被cache最多10分鐘，文件建議上線1-2小時內看不到資料是正常現象；同時說明Script/WebPixel狀態是資料能否被收集的前提 |
| exp_101 / exp_104 SRM | [Troubleshooting traffic imbalance](https://example-help-center.local/en/articles/10743594-troubleshooting-traffic-imbalance-in-your-a-b-test) | 文件本身就用chi-square檢定當作判斷標準，並用「丟100次銅板可能不是剛好50/50」的例子說明小樣本下的正常波動 |
| exp_106 / exp_107 audience filter | [How does ExperimentOps split traffics](https://example-help-center.local/en/articles/9024429-how-does-experimentops-split-traffics) | 文件說明若有設定targeting條件，流量分配就不會是單純隨機50/50，這是預期內的行為 |
| Shopify數字對不上 | [How does ExperimentOps tracks data](https://example-help-center.local/en/articles/9214425-how-does-experimentops-tracks-data) | 文件列出ExperimentOps跟Shopify在visitor、session、訂單歸因邏輯上的定義差異 |

兩比例z檢定（轉換率顯著性）跟confounding variable的判斷，是延伸這個方法論再往下補的部分，官方文件沒有直接對應的文章，但用的是同一套精神：先理解產品實際的技術機制，再用對應的統計方法去驗證，而不是用感覺判斷。

## 過程中我提出的幾個問題，分別修正了什麼



1. **對「60/40為什麼算正常、55/45反而異常」提出疑問**——這牽涉到樣本量跟統計檢定力（statistical power）的關係：同樣的百分比落差，在100人跟10000人的樣本下，結論可能完全相反。這也是後來在 SUMMARY 裡特別把 exp_101 跟 exp_104 並排對照、用實際數字驗證這個概念的原因。
2. **實際測試時發現「需要升級工程團隊」的情境，回覆卻寫成「已確認異常」**——但對應的根因其實是 unclassified（系統完全沒能力判斷），點出回覆內容跟實際診斷結果不一致，是會誤導客戶的問題，不是小事。解法是把「升級」拆成兩種完全不同的回覆模板：一種是真的跑過chi-square、確認異常存在的情況（可以誠實說「已確認是真的異常，原因待查」）；另一種是系統根本沒能力判斷、什麼分析都沒跑的情況（只能說「需要人工查看」，不能宣稱任何已確認的結論）。讓回覆內容跟著實際發生過的計算過程走，而不是套同一句升級話術。
3. **指出系統會把自然語言（例如「dispersion」、「conversion rate is correct」）漏接、誤判成無法分類**——並進一步判斷出這是「用固定關鍵字比對」這個方法本身的限制，不是補幾個字就能解決的，建議改成讓 Claude 做語意分類，同時要求決策邏輯（統計計算、規則判斷）本身維持不變。
4. **提出 audience filter 可能不只影響流量分配，還可能因為族群組成不同而影響轉換率本身**——準確指出了confounding variable（混淆變數）的具體機制：filter依據的屬性（例如流量來源）可能本身就跟購買力相關，所以即使visitor人數比例不均可以用filter解釋（非bug），轉換率的差異卻不能用同一個理由直接撇清，這是兩個分開的問題。基於這個觀察，進一步設計了 exp_107 這個對照情境：跟 exp_106 共用同樣的audience filter設定與visitor人數，只改動一個數字（variant_conversions：70→100），讓z檢定的結果從「不顯著」變成「顯著」，用來驗證系統在這兩種情況下能不能做出不同、且正確的判斷——exp_106該能直接告訴客戶沒問題，exp_107卻該因為confounding風險而升級人工複核，而不是直接告知客戶「提升是真的」。並進一步確認這個風險目前無法被系統自動驗證，原因是資料庫只存了聚合數字、沒有族群層級的細節，是資料設計範圍內的限制，不是統計方法本身做不到。
5. **追問「告知店名是否等於洩題」**，並進一步反問「是不是該用發問內容跟資料庫數據判斷，而不是用店名判斷」——這個問題確認了系統設計上正確的依賴關係（店名只用於查表、判斷邏輯只讀資料庫欄位），並促成了一次實測驗證：修改資料庫裡的一個欄位，確認輸出結論真的會隨資料改變，而非依賴店名套用固定答案。

## 這個demo想呈現的方向

用統計方法（chi-square、z檢定）取代單純憑感覺的判斷；在不確定時讓系統說明「需要人工確認」而不是給出沒有依據的結論；遇到判斷依據可能有問題時，會實際修改資料驗證系統行為，而不只是相信表面的輸出結果。整個過程也嘗試串接實際工具（Postgres、Redis、Slack、Claude Code）做出一個能跑起來的流程，作為求職過程中展示思路的一個練習。
