# 正式站畫面及原生 A4 對照 · Case-by-case

共 19 份 JSON。逐例匯入正式站、再匯出核對所有輸入欄位，取得原生 Chromium A4，由 `pdftotext -raw` 獨立讀出表中數字及整體狀態。每個案例均以 PDF 頁首 `v0.15.1 (7377333)` 確認版本。共 65 個轉換專項卡逐式對應同一個列印步驟及其 working groups。原生 PDF 的專項數字再比對求解器，而不是僅檢查有否一張 A4。

「手算」按各章列出的特定荷載面積、邊界及有效高度；只與同定義值比較。表中標明欄位是其中一個核對點，不能取代完整手算。最後的 PASS/FAIL 是**未修正軟件**的整體判定。原始 A4 只作錯誤證據，不可用作工程設計。

| 案例（點擊看原始 PDF） | 核對值 | 獨立手算 | App 畫面¹ | A4 原生文字 | A4 總判定 | 頁數 |
|---|---|---|---:|---:|---|---:|
| [BEAM-above](runs/BEAM-above/app-a4.pdf) | 上柱承壓 σ_top (MPa) | 8.3295 | 11.66 | 11.66 | FAIL | 9 |
| [BEAM-below](runs/BEAM-below/app-a4.pdf) | 上柱承壓 σ_top (MPa) | 8.3278 | 11.66 | 11.66 | FAIL | 9 |
| [BEAM-centre](runs/BEAM-centre/app-a4.pdf) | 上柱承壓 σ_top (MPa) | 1.2346 | 1.73 | 1.73 | PASS | 9 |
| [BEAM-offset](runs/BEAM-offset/app-a4.pdf) | 上柱承壓 σ_top (MPa) | 1.2346 | 1.73 | 1.73 | PASS | 9 |
| [TB-ENV-AB](runs/TB-ENV-AB/app-a4.pdf) | LC-B 上柱承壓 σ_top (MPa) | 26.6667 | 7.78 | 7.78 | PASS | 11 |
| [TB-ENV-BA](runs/TB-ENV-BA/app-a4.pdf) | LC-B 上柱承壓 σ_top (MPa) | 26.6667 | 7.78 | 7.78 | PASS | 11 |
| [TB-STRICT-above](runs/TB-STRICT-above/app-a4.pdf) | 拉桿局部判定 → 整體 | DCR=1.0000005：FAIL | FAIL → PASS | FAIL → PASS | PASS | 9 |
| [TB-STRICT-below](runs/TB-STRICT-below/app-a4.pdf) | 拉桿局部判定 → 整體 | DCR=0.9999995：PASS | PASS → PASS | PASS → PASS | PASS | 9 |
| [TP-M800](runs/TP-M800/app-a4.pdf) | 下柱面，800 kN·m (MPa) | 7.1222 | 4.45 | 4.45 | PASS | 3 |
| [TP01-reference](runs/TP01-reference/app-a4.pdf) | 上／下首圈 v₁ (MPa) | 0.2799 / 0.2490 | 0.23 / 0.34 | 0.23 / 0.34 | PASS | 3 |
| [TP02-min-face-above](runs/TP02-min-face-above/app-a4.pdf) | 上／下首圈 v₁ (MPa) | 0.2799 / 0.2490 | 0.23 / 0.34 | 0.23 / 0.34 | PASS | 3 |
| [TP03-min-face-below](runs/TP03-min-face-below/app-a4.pdf) | 上／下首圈 v₁ (MPa) | 0.2799 / 0.2490 | 0.23 / 0.34 | 0.23 / 0.34 | PASS | 3 |
| [TP04-corner](runs/TP04-corner/app-a4.pdf) | 上／下首圈 v₁ (MPa) | 上、下受力區相交／支承須確認，不出獨立整體判定 | 0.23 / 0.37 | 0.23 / 0.37 | PASS | 3 |
| [TP05-edge](runs/TP05-edge/app-a4.pdf) | 上／下首圈 v₁ (MPa) | 上、下受力區相交／支承須確認，不出獨立整體判定 | 0.23 / 0.42 | 0.23 / 0.42 | PASS | 3 |
| [TP06-top-depth40](runs/TP06-top-depth40/app-a4.pdf) | 上／下首圈 v₁ (MPa) | 0.2799 / 0.2526 | 0.23 / 0.34 | 0.23 / 0.34 | PASS | 3 |
| [TP07-exact-moment](runs/TP07-exact-moment/app-a4.pdf) | 下柱面，計入輸入彎矩 (MPa) | 8.1109 | 2.12 | 2.12 | PASS | 3 |
| [TP08-opening](runs/TP08-opening/app-a4.pdf) | 上／下首圈 v₁ (MPa) | 0.2799 / 見板算例孔洞投影 | 0.23 / 0.34 | 0.23 / 0.34 | PASS | 3 |
| [TP09-upper-no-links-below](runs/TP09-upper-no-links-below/app-a4.pdf) | 上／下首圈 v₁ (MPa) | 0.4279 / 0.5806 | 0.39 / 0.67 | 0.39 / 0.67 | FAIL | 3 |
| [TP10-upper-no-links-above](runs/TP10-upper-no-links-above/app-a4.pdf) | 上／下首圈 v₁ (MPa) | 0.4280 / 0.5807 | 0.39 / 0.67 | 0.39 / 0.67 | FAIL | 3 |

¹ 梁柱底及板首圈可見於專項橫幅；TP07 及 TP-M800 下柱面於雙沖切詳算卡。逐卡未取整求解器存檔、畫面及列印 TeX 的紀錄在各 `runs/<案例>/screen-print.json`。數字相同只表示同一結果傳到兩個介面。
