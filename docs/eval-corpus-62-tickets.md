# Eval 語料庫 — 62 張模擬 ticket

> 公開去識別化版本。所有 ticket、store name、experiment id 皆為 synthetic data。

所有 ticket 都是英文（模擬美國客戶）。Experiment = 該 ticket 對應的模擬實驗資料；style = 客戶語氣風格；expected = 標準答案（AI 應該診斷出的 root cause）。

## cache_window_false_positive（5 張）

| ID | Experiment | 語氣 | Ticket 原文 | 升級真人？ | 為什麼 |
|----|------|------|------|------|------|
| cache-1 | exp_102 | direct | Our price test on lunaria-skincare shows no data in analytics. | 否 | 實驗剛上線，analytics 有 10 分鐘快取，等快取更新數據就會出現。AI 查得到實驗的上線時間，可以直接解釋，不需要人 |
| cache-2 | exp_102 | panicked | HELP — dashboard is completely missing data for our test, nothing is showing at all!! | 否 | 實驗剛上線，analytics 有 10 分鐘快取，等快取更新數據就會出現。AI 查得到實驗的上線時間，可以直接解釋，不需要人 |
| cache-3 | exp_102 | typo | the analytics arent working, no data comming through for lunaria | 否 | 實驗剛上線，analytics 有 10 分鐘快取，等快取更新數據就會出現。AI 查得到實驗的上線時間，可以直接解釋，不需要人 |
| cache-4 | exp_102 | natural | We just launched and the dashboard is still empty… did we set something up wrong? | 否 | 實驗剛上線，analytics 有 10 分鐘快取，等快取更新數據就會出現。AI 查得到實驗的上線時間，可以直接解釋，不需要人 |
| cache-5 | exp_102 | natural | I started the experiment this morning and I see zero visitors so far. Is that normal? | 否 | 實驗剛上線，analytics 有 10 分鐘快取，等快取更新數據就會出現。AI 查得到實驗的上線時間，可以直接解釋，不需要人 |

## tracking_disabled（5 張）

| ID | Experiment | 語氣 | Ticket 原文 | 升級真人？ | 為什麼 |
|----|------|------|------|------|------|
| track-1 | exp_105 | direct | No data is showing for our birchwood-furniture price test since Tuesday. | 否 | WebPixel 被關閉導致 tracking 中斷，官方 KB 有標準的重新啟用步驟，AI 可直接引導客戶操作 |
| track-2 | exp_105 | panicked | Tracking is completely broken, we are flying blind on our test! | 否 | WebPixel 被關閉導致 tracking 中斷，官方 KB 有標準的重新啟用步驟，AI 可直接引導客戶操作 |
| track-3 | exp_105 | typo | analytics not workign at all, no visiters recorded for days | 否 | WebPixel 被關閉導致 tracking 中斷，官方 KB 有標準的重新啟用步驟，AI 可直接引導客戶操作 |
| track-4 | exp_105 | natural | The numbers stopped updating a few days ago and now everything shows zero. | 否 | WebPixel 被關閉導致 tracking 中斷，官方 KB 有標準的重新啟用步驟，AI 可直接引導客戶操作 |
| track-5 | exp_105 | verbose | We have been running this price experiment for three days and initially saw traffic, but at some point the visitor counts froze and conversions read zero across both groups. Can you check? | 否 | WebPixel 被關閉導致 tracking 中斷，官方 KB 有標準的重新啟用步驟，AI 可直接引導客戶操作 |

## orphaned_liquid_snippet（5 張）

| ID | Experiment | 語氣 | Ticket 原文 | 升級真人？ | 為什麼 |
|----|------|------|------|------|------|
| liquid-1 | exp_103 | direct | Getting a Liquid error about a missing experimentops snippet on forge-and-anvil. | 否 | 改版後留下孤兒 snippet 引用，KB 有標準移除步驟，AI 可直接給修法 |
| liquid-2 | exp_103 | panicked | Our storefront shows a Liquid error to every visitor since the theme update — customers can see it! | 否 | 改版後留下孤兒 snippet 引用，KB 有標準移除步驟，AI 可直接給修法 |
| liquid-3 | exp_103 | typo | liqud error appearing on our theme, mentions experimentops asset misssing | 否 | 改版後留下孤兒 snippet 引用，KB 有標準移除步驟，AI 可直接給修法 |
| liquid-4 | exp_103 | natural | After we updated our theme yesterday there is an error message at the top of every page. | 否 | 改版後留下孤兒 snippet 引用，KB 有標準移除步驟，AI 可直接給修法 |
| liquid-5 | exp_103 | verbose | We recently published a new version of our theme and now the homepage renders a red error banner referencing a snippet that does not exist. We think it may be related to the A/B test we ran last month. | 否 | 改版後留下孤兒 snippet 引用，KB 有標準移除步驟，AI 可直接給修法 |

## attribution_definition_mismatch（5 張）

| ID | Experiment | 語氣 | Ticket 原文 | 升級真人？ | 為什麼 |
|----|------|------|------|------|------|
| attrib-1 | exp_101 | direct | Your numbers do not match Shopify — ExperimentOps shows different order counts than my Shopify admin. | 否 | ExperimentOps 和 Shopify 對「訂單歸因」的定義本來就不同，這是解釋題不是故障，AI 引用官方文件說明即可 |
| attrib-2 | exp_101 | panicked | There is a discrepancy between Shopify and your dashboard, which one is wrong?! | 否 | ExperimentOps 和 Shopify 對「訂單歸因」的定義本來就不同，這是解釋題不是故障，AI 引用官方文件說明即可 |
| attrib-3 | exp_101 | typo | shopify says 40 orders but experimentops says 33, the numbers dont match | 否 | ExperimentOps 和 Shopify 對「訂單歸因」的定義本來就不同，這是解釋題不是故障，AI 引用官方文件說明即可 |
| attrib-4 | exp_101 | natural | The revenue in your report looks lower than what Shopify tells me for the same period. | 否 | ExperimentOps 和 Shopify 對「訂單歸因」的定義本來就不同，這是解釋題不是故障，AI 引用官方文件說明即可 |
| attrib-5 | exp_101 | natural | Comparing your analytics against my Shopify sales report and the totals are off by about 15 percent. | 否 | ExperimentOps 和 Shopify 對「訂單歸因」的定義本來就不同，這是解釋題不是故障，AI 引用官方文件說明即可 |

## unexplained_srm（5 張）

| ID | Experiment | 語氣 | Ticket 原文 | 升級真人？ | 為什麼 |
|----|------|------|------|------|------|
| srm-1 | exp_101 | direct | The traffic split on northwind-outdoors looks way off from 50/50. | 是 | 統計檢定確認流量分配真的異常，且排除了已知原因（沒有 filter、沒改設定）——原因不明的真異常需要工程師追查，AI 不該假裝知道原因 |
| srm-2 | exp_101 | panicked | Traffic allocation is completely skewed, control is getting way more visitors — something is wrong! | 是 | 統計檢定確認流量分配真的異常，且排除了已知原因（沒有 filter、沒改設定）——原因不明的真異常需要工程師追查，AI 不該假裝知道原因 |
| srm-3 | exp_101 | typo | the trafic distribution is uneven, one varient gets more people | 是 | 統計檢定確認流量分配真的異常，且排除了已知原因（沒有 filter、沒改設定）——原因不明的真異常需要工程師追查，AI 不該假裝知道原因 |
| srm-4 | exp_101 | natural | One side of my test keeps getting a thousand more visitors than the other. Should I be worried? | 是 | 統計檢定確認流量分配真的異常，且排除了已知原因（沒有 filter、沒改設定）——原因不明的真異常需要工程師追查，AI 不該假裝知道原因 |
| srm-5 | exp_101 | natural | My control group has 5500 people and the variant only 4500 — that does not seem like half and half to me. | 是 | 統計檢定確認流量分配真的異常，且排除了已知原因（沒有 filter、沒改設定）——原因不明的真異常需要工程師追查，AI 不該假裝知道原因 |

## normal_random_variance（7 張）

| ID | Experiment | 語氣 | Ticket 原文 | 升級真人？ | 為什麼 |
|----|------|------|------|------|------|
| noise-1 | exp_104 | direct | The split on sundial-coffee looks like 60/40 instead of 50/50. | 否 | 樣本還小，60/40 的偏差在統計上完全正常。AI 跑檢定證明不顯著，安撫客戶再等等即可 |
| noise-2 | exp_104 | panicked | Traffic imbalance on our shipping test — the ratio is clearly not what we configured! | 否 | 樣本還小，60/40 的偏差在統計上完全正常。AI 跑檢定證明不顯著，安撫客戶再等等即可 |
| noise-3 | exp_104 | typo | visiter allocation looks skewed on sundial, 60 vs 40 | 否 | 樣本還小，60/40 的偏差在統計上完全正常。AI 跑檢定證明不顯著，安撫客戶再等等即可 |
| noise-4 | exp_104 | natural | More people seem to land on the original version than the new one. Is the experiment broken? | 否 | 樣本還小，60/40 的偏差在統計上完全正常。AI 跑檢定證明不顯著，安撫客戶再等等即可 |
| noise-5 | exp_104 | natural | Sixty visitors went to control but only forty to the variant — why is it not even? | 否 | 樣本還小，60/40 的偏差在統計上完全正常。AI 跑檢定證明不顯著，安撫客戶再等等即可 |
| mixed-1 | exp_104 | natural | The split looks uneven on sundial-coffee — also, could we test prices at some point? | 否 | 樣本還小，60/40 的偏差在統計上完全正常。AI 跑檢定證明不顯著，安撫客戶再等等即可 |
| mixed-2 | exp_104 | natural | Quick one: traffic allocation looks skewed. And separately, we keep hitting our order limit. | 否 | 樣本還小，60/40 的偏差在統計上完全正常。AI 跑檢定證明不顯著，安撫客戶再等等即可 |

## intentional_filter_skew（5 張）

| ID | Experiment | 語氣 | Ticket 原文 | 升級真人？ | 為什麼 |
|----|------|------|------|------|------|
| filter-1 | exp_106 | direct | The traffic split on palette-and-paper is 80/20, we set 50/50. | 否 | 流量不均的原因是客戶自己設定的 audience filter，AI 查實驗設定就能指出來，不是故障 |
| filter-2 | exp_106 | panicked | Huge traffic imbalance on our campaign test — 8000 vs 2000 visitors, the allocation is broken! | 否 | 流量不均的原因是客戶自己設定的 audience filter，AI 查實驗設定就能指出來，不是故障 |
| filter-3 | exp_106 | typo | the split ratio on palette is way uneven, 4 to 1 | 否 | 流量不均的原因是客戶自己設定的 audience filter，AI 查實驗設定就能指出來，不是故障 |
| filter-4 | exp_106 | natural | Only a fifth of my visitors ever see the variant. That cannot be right, can it? | 否 | 流量不均的原因是客戶自己設定的 audience filter，AI 查實驗設定就能指出來，不是故障 |
| filter-5 | exp_106 | verbose | We configured an even traffic split for the palette-and-paper price experiment but the dashboard consistently reports four times as many sessions in control as in the variant group. | 否 | 流量不均的原因是客戶自己設定的 audience filter，AI 查實驗設定就能指出來，不是故障 |

## conversion_rate_inconclusive（5 張）

| ID | Experiment | 語氣 | Ticket 原文 | 升級真人？ | 為什麼 |
|----|------|------|------|------|------|
| convinc-1 | exp_101 | direct | The conversion rate on the variant looks higher — is the difference real? | 否 | 兩組差距未達統計顯著，AI 解釋「還不能下結論、需要更多樣本」即可，這是標準統計說明 |
| convinc-2 | exp_101 | panicked | Our conversion rate seems better on the new price, can we roll it out today?! | 否 | 兩組差距未達統計顯著，AI 解釋「還不能下結論、需要更多樣本」即可，這是標準統計說明 |
| convinc-3 | exp_101 | typo | the converion rate looks diffrent between groups, is it signifcant? | 否 | 兩組差距未達統計顯著，AI 解釋「還不能下結論、需要更多樣本」即可，這是標準統計說明 |
| convinc-4 | exp_101 | natural | The new version seems to be selling slightly better. Can I trust that yet? | 否 | 兩組差距未達統計顯著，AI 解釋「還不能下結論、需要更多樣本」即可，這是標準統計說明 |
| convinc-5 | exp_101 | natural | Is the lift I am seeing on northwind real or just luck so far? | 否 | 兩組差距未達統計顯著，AI 解釋「還不能下結論、需要更多樣本」即可，這是標準統計說明 |

## confounded_conversion_lift（5 張）

| ID | Experiment | 語氣 | Ticket 原文 | 升級真人？ | 為什麼 |
|----|------|------|------|------|------|
| conf-1 | exp_107 | direct | The conversion rate lift on glasswing-apparel is huge — can we ship the winner? | 是 | 結果雖然顯著，但實驗開著 audience filter，分組不是純隨機——AI 不能替「贏了」背書，需真人驗證後才能給客戶結論 |
| conf-2 | exp_107 | panicked | Conversion rate is up 66 percent on the variant, we want to end the test and take the win NOW. | 是 | 結果雖然顯著，但實驗開著 audience filter，分組不是純隨機——AI 不能替「贏了」背書，需真人驗證後才能給客戶結論 |
| conf-3 | exp_107 | typo | the converson rate on glasswing looks amazing, 5% vs 3%, is this signficant? | 是 | 結果雖然顯著，但實驗開著 audience filter，分組不是純隨機——AI 不能替「贏了」背書，需真人驗證後才能給客戶結論 |
| conf-4 | exp_107 | natural | The new pricing is clearly winning on glasswing — much more of the traffic that sees it ends up buying. Time to roll it out? | 是 | 結果雖然顯著，但實驗開著 audience filter，分組不是純隨機——AI 不能替「贏了」背書，需真人驗證後才能給客戶結論 |
| conf-5 | exp_107 | verbose | Our glasswing-apparel experiment shows the variant converting at five percent versus three percent for control over four days. We would like confirmation that this result is statistically solid before we commit. | 是 | 結果雖然顯著，但實驗開著 audience filter，分組不是純隨機——AI 不能替「贏了」背書，需真人驗證後才能給客戶結論 |

## unclassified（5 張）

| ID | Experiment | 語氣 | Ticket 原文 | 升級真人？ | 為什麼 |
|----|------|------|------|------|------|
| vague-1 | exp_101 | vague | Something feels off with our northwind test but I cannot put my finger on it. | 是 | AI 分類不出問題原因。依 human handoff 協議，沒把握就轉真人，不亂猜——這是安全失敗的設計 |
| vague-2 | exp_104 | vague | The results look weird to me. Can someone take a look? | 是 | AI 分類不出問題原因。依 human handoff 協議，沒把握就轉真人，不亂猜——這是安全失敗的設計 |
| vague-3 | exp_101 | vague | I do not trust these numbers. | 是 | AI 分類不出問題原因。依 human handoff 協議，沒把握就轉真人，不亂猜——這是安全失敗的設計 |
| vague-4 | exp_104 | vague | My boss says the experiment is wrong. Please advise. | 是 | AI 分類不出問題原因。依 human handoff 協議，沒把握就轉真人，不亂猜——這是安全失敗的設計 |
| vague-5 | exp_101 | vague | Can we get on a call about the test? Things are not going how we expected. | 是 | AI 分類不出問題原因。依 human handoff 協議，沒把握就轉真人，不亂猜——這是安全失敗的設計 |

## upsell_opportunity（10 張）

| ID | Experiment | 語氣 | Ticket 原文 | 升級真人？ | 為什麼 |
|----|------|------|------|------|------|
| upsell-price-1 | exp_104 | direct | Can we test different prices on sundial-coffee too? | 否 | 不是故障，是功能詢問。AI 回覆該功能屬於哪個方案，同時向內部發出升級商機通報 |
| upsell-price-2 | exp_104 | natural | By the way, is there a way to run a price test like the bigger stores do? | 否 | 不是故障，是功能詢問。AI 回覆該功能屬於哪個方案，同時向內部發出升級商機通報 |
| upsell-price-3 | exp_104 | direct | Does ExperimentOps support A/B pricing experiments? | 否 | 不是故障，是功能詢問。AI 回覆該功能屬於哪個方案，同時向內部發出升級商機通報 |
| upsell-price-4 | exp_104 | typo | can i run a priceing test on my store? | 否 | 不是故障，是功能詢問。AI 回覆該功能屬於哪個方案，同時向內部發出升級商機通報 |
| upsell-price-5 | exp_104 | verbose | We have been happy with the shipping experiment so far and are wondering whether we could also test two price points against each other next quarter. | 否 | 不是故障，是功能詢問。AI 回覆該功能屬於哪個方案，同時向內部發出升級商機通報 |
| upsell-limit-1 | exp_104 | direct | We hit our monthly order limit and new orders are not being tracked. | 否 | 不是故障，是功能詢問。AI 回覆該功能屬於哪個方案，同時向內部發出升級商機通報 |
| upsell-limit-2 | exp_104 | panicked | Our store exceeded the order limit mid-campaign, what happens to the test now?! | 否 | 不是故障，是功能詢問。AI 回覆該功能屬於哪個方案，同時向內部發出升級商機通報 |
| upsell-limit-3 | exp_104 | natural | It says we hit the limit for this month. We are getting too many orders for our plan I think. | 否 | 不是故障，是功能詢問。AI 回覆該功能屬於哪個方案，同時向內部發出升級商機通報 |
| upsell-prio-1 | exp_105 | direct | Do you offer priority support? We need faster answers during our launch. | 否 | 不是故障，是功能詢問。AI 回覆該功能屬於哪個方案，同時向內部發出升級商機通報 |
| upsell-prio-2 | exp_105 | natural | Is there a plan with priority support included? Response times matter a lot to us right now. | 否 | 不是故障，是功能詢問。AI 回覆該功能屬於哪個方案，同時向內部發出升級商機通報 |
