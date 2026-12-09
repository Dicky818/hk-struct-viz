# D5 梁截面選站｜四項舊檢查修復與故障驗證

同一套修正後的 D5 測試，已在正式版 v0.16.5 和候選 v0.16.6 分別跑完。兩次都是原有 **44/44** 通過；新增矩陣的自動項 **116/116** 通過，沒有執行例外。第 117 項仍是實體 iPhone Safari 待驗。兩個版本在普通均布荷載例都通過，但只有候選版通過獨立的剪力跳點測試。[兩次矩陣逐項對照](verified-matrix-index.json) · [產品修復與左右側 A4 證據](https://github.com/Dicky818/hk-struct-viz/blob/c2bc5089edd01442130318a3b90dd5ceab2f4c34/docs/audits/beam-jump-sides/REPORT.md)

## 固定提交重播結果

測試提交 [`bb3a83f`](https://github.com/Dicky818/hk-struct-viz/commit/bb3a83f87818ca054ea125ddb1aef0680edc011e) 對應兩個完整矩陣；後補證據不改測試原碼。兩次均使用 Chromium 156.0.8078.73 和 Linux WebKit 27.2。舊版的四項失敗保留在原始紀錄內。

| 產品／測試 | 原有 44 項 | 新增自動 116 項 | 實機 Safari | 例外 |
|---|---:|---:|---|---:|
| [v0.16.5 `feaca59`／舊判定](legacy-release/execution.json) | 44 通過 | 112 通過、4 失敗 | 待驗 | 0 |
| [v0.16.5 `feaca59`／最終新判定](verified-release/execution.json) | 44 通過 | 116 通過 | 待驗 | 0 |
| [v0.16.6 `9c3397f`／最終新判定](verified-product/execution.json) | 44 通過 | 116 通過 | 待驗 | 0 |

`D5-STATION-3D` 原先找舊 JSX，現量度 Three.js 切面的實際世界座標，並核對三張圖的游標。`VALUES` 原先找包絡字串，現按工況、站號與側別核對 M、V、N 的原始值及可見值。`UNITS` 原先找舊括號與小數位，現核對每項完整量綱及對應的 A4 截面。`REVERSE` 原先固定回傳失敗，現對真實 canvas 發出點擊，分辨命中梁體與實際完成選站。四個 ID、117 行、原有單工況輸入和手算預期均未更換。[舊版逐行結果](legacy-release/additional-results.json) · [候選逐行結果](verified-product/additional-results.json) · [方法及重播指令](METHOD.md)

## 為甚麼要再修一次 PDF 測試

在最終產品上，第一版新測試錄得 115 個自動項通過、1 個失敗。原生 PDF 的截面及數字正確，但測試硬編碼了 `Same section /` 開首，未能識別新版 `Same section ·`。當時的五故障流程按規則停在未修改的基準：**0 個故障獲執行**。[當時的矩陣](intermediate/qa-v2-before-header-binding.json) · [當時停跑的原因與三個 A4 標頭](intermediate/pdf-heading-blocker.json)

最終測試接受兩種標題，但只採用唯一一個同時符合工況、站號、物理側別及座標的段落；只解析緊接標題的第一個非空內力行。錯工況、重複標題，或只有其他段落的數字正確，均不能通過。例如 [QA-HALF 的 A4](verified-product/pdf/station-QA-HALF-1.5.pdf) 在第 16 站、1.50 m 顯示 M=16.88 kN·m、V=+7.50 kN、N=−100.00 kN。兩版各三份原生 PDF 都逐份核對。測試規則本身另通過 [10 個單元測試](checks/station-parser.txt)。

## 五種故障是否由正確原因揭發？

固定相同產品 `9c3397f` 和測試 `bb3a83f`。每次由乾淨產品副本重新打包；未改基準、五個故障、五次還原共 **11 次**，每次建置成功、預覽回應 HTTP 200。檢查失敗本身不算偵測成功，尚須在原始瀏覽器觀察中找到下列差異。

| 真正改動的產品行為 | 指定 D5 檢查 | 故障實測 | 還原 |
|---|---|---|---|
| 切面偏移 +0.01 m，標籤不變 | `3D` | [實際 X = −1.49 m；應為 −1.50 m](verified-mutations/cut-offset/additional-results.json) | 通過 |
| 把顯示的剪力反號 | `VALUES` | [全載左站讀 −15 而非 +15 kN，右站及半荷載站亦反號](verified-mutations/signed-shear/additional-results.json) | 通過 |
| 把剪力單位改為 kN/m | `UNITS` | [值仍為 15.00，完整的力單位比對拒絕 kN/m](verified-mutations/wrong-unit/additional-results.json) | 通過 |
| 令射線不能命中梁體 | `REVERSE` | [點 4.50 m，命中事件為零，選站仍是 1.50 m](verified-mutations/ray-disabled/additional-results.json) | 通過 |
| 保留命中事件，但不更新選站 | `REVERSE` | [錄得一次真實命中，選站仍是 1.50 m](verified-mutations/event-no-select/additional-results.json) | 通過 |

指定原因檢出 **5/5**，還原 **5/5**。輸入產品與測試快照在整次實驗前後雜湊一致。這五項是工程介面 E2E 故障注入，與 D4 自己的六項測試分開計數。[完整 11 次紀錄](verified-mutations/summary.json) · [每次建置與還原索引](verified-mutations/index.json) · [工具的 9 個單元測試](checks/mutation-harness.txt)

## 產品和工程放行分開

[產品 PR #8](https://github.com/Dicky818/hk-struct-viz/pull/8) 修正實際操作：同一座標上，Previous/Next 可以選左右剪力，切換工況後仍選同一物理側。修正前的線上重播為 20/36，首候選原始逐行結果為 27/36，最終候選為 36/36。這 36 項不計入上面的 D5 矩陣。

此 [QA PR #7](https://github.com/Dicky818/hk-struct-viz/pull/7) 進入遷移分支覆核，不觸發產品發布。兩張 PR 均為草稿，線上仍是 v0.16.5。在實體 iPhone Safari 完成選站及列印並留下記錄前，D5 的人工項維持待驗。D3 的三份具名工程覆核仍是 0/3；D6 暫緩，受影響樓板路徑及歷史計算書的限制不變。若日後合併產生新的產品 SHA，應在該 SHA 重跑，再作發布決定。

`SHA256SUMS` 核對本提交隨附的檔案；各歷史跑次的 `evidence-sha256.json` 是原始輸出的索引，亦列出未重複上傳的大型截圖及 PDF。正式全矩陣的六份選站 PDF 隨本報告保存，五故障流程另保留 33 份所產生 PDF 的[原始雜湊](verified-mutations/pdf-digests.json)。
