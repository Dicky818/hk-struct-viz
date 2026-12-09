# PF 缺漏承載力 hotfix：獨立瀏覽器 QA

固定候選 `896c0cd896febac66f8c064d084b0cdf0b862894`（package v0.16.1）完成 **31/31 通過**。實際 v0.16.0 `5efa71b9a3e90575374740369bba9a6964091b3f` 的相同目標為 **21/31 通過，10 項失敗**。

## 舊版真實重現，案例為合成資料

before 使用 exact commit 的 git archive 生產 build。實際刪除 `soilBearingKPa` key 後，舊版靜默補成 250 kPa。desktop／mobile 矩陣出現六項 PASS；匯出存成 250，重開仍為 PASS。原生 A4 同樣顯示 250 和六項 PASS。這佔八項失敗。

另外兩項是 app 分享 URL fresh page 還原失敗。分享 URL 有 PF inputs，但舊版新頁沒有恢復相同資料。明確輸入非預設 275 kPa，分享後新頁仍為 250。null 及數字 0 在舊版均能封鎖。

這是**真實歷史軟件版本配合合成 PF1**的重現。真實歷史工程個案測試數為 **0**，真人工程簽核數為 **0**。

## 固定候選結果

七個狀態按有效 250 → 刪除 key → null → 數字 0 → 有效還原 → 缺漏匯出重開 → 手動填入 250 的順序重播。

| 測項 | 通過／分母 |
|---|---:|
| desktop 1440×900、mobile 390×844 畫面 | 14/14 |
| desktop Chromium 原生 A4 | 7/7 |
| 缺漏／手動還原匯出，兩 viewport | 4/4 |
| 分享 URL fresh page：缺漏／275 | 2/2 |
| runtime 及頁面水平溢出，兩 viewport | 4/4 |
| 合計 | **31/31** |

缺漏、null、0 及缺漏重開的八行矩陣，均為六個 BLOCKED，然後兩個 NOT_ASSESSED。畫面及有界 A4 矩陣皆為零 PASS。有效／還原／手動填入則為六個 PASS，然後兩個 NOT_ASSESSED，行名稱及順序完全核對。

缺漏匯出有明確 `soilBearingKPa: null`；重開仍空欄及 BLOCKED。手動填入 250 後匯出為數字 250。250 是 D3 合成示範值，非場地 GI 驗證。

分享測項擷取 app 分享按鈕寫入 clipboard 的實際 URL，然後用新頁開啟。缺漏維持 null／BLOCKED；非預設 275 維持 275／六項 PASS。兩者所有 inputs 完全相同。

失效狀態清除了承載力 250 和有效 ULS KPI，改為 BLOCKED。相同荷載／幾何的需求 qmax=176.925 kPa 保留，畫面／A4 顯示 176.93；沒有把需求值當承載力通過。desktop／mobile console/page error 均為 **0**，頁面水平溢出均為 **0 px**。mobile 為 Chromium touch emulation，非實體 Safari。

## 固定 build 與證據

兩次正式 run 均由 git archive 在 `/tmp` 生產打包，使用 `127.0.0.1:4398` strict preview。HTTP index、fingerprint 和 production manifest 在瀏覽器前核對。owned server 均已停止。

candidate tree：`cb169b388594ced6665d26660fab79eb40f692d3`。

candidate artifact aggregate SHA256：`7af70692e99b34a2b0c005880a0d1eb142835564903904fb0194813b5856f5c9`。

before artifact aggregate SHA256：`fc7251c55511aa49ceaf60c4d46bcbe9f8efe5669acc29a0609a2977fd9fb81d`。

candidate runner SHA256：`46b992eb46ade44cd89d0a4c4b8b1c4c49244d1496bcd6647550a7e6aa5b94b6`。before runner 的 assertion 相同；後續只修正可選 snapshot 的 docs 複製和失敗 build log 保存。

[正式 before](before-final/execution.json) 與 [正式 candidate](candidate-896c0cd/execution.json) 各有 **57/57** evidence 檔案 SHA256 驗證相符。Chromium 版本為 156.0.8078.73。

## 列印綁定與限制

零 PASS 只指「獨立分項檢核總表」至「屋宇署 CoP 公式溯源」之間的八行矩陣。header 及 SLS bearing row 另行有界綁定。原生 ULS soil reaction 需求公式列仍有 PASS 字樣，未宣稱整份 PDF 無 PASS。

原生 A4 CSS 將部分標籤截成省略號。runner 核對完整 print DOM 標籤／順序，加 PDF 八個狀態及標籤前綴。首次 run 五項額外 PDF 失敗屬全名 assertion 儀器問題；正式 before 已排除。早期 run／未提交 snapshot 摘要保留於 [run-history.json](run-history.json)，重複大型證據已移除。

舊 helper 及 D3 九個 fixture 的 JSON／封印已核對 **9/9** 相符，其中三個 PF、三個 Beam、三個 Slab。runner 自帶 PF1，不依賴 migration 分支。全部構件 Pilot A/B/C、四項 mutation、真人簽核及歷史工程處置未在本輪執行。沒有產品程式改動或提交；發布批准與歷史事故結案仍須分開處理。
