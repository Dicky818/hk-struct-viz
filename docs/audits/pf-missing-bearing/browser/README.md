# PF 缺漏承載力：獨立瀏覽器 QA

`run-pf-bearing.py` 自帶 PF1 合成輸入，不 import 其他分支的 helper。rerun 只需要 repository 中的目標 commit、相容的 node_modules、Python Playwright、Chromium 及 `pdftotext`。

```bash
python3 docs/audits/pf-missing-bearing/browser/run-pf-bearing.py \
  --root . --sha FULL_40_CHAR_SHA \
  --modules /absolute/path/to/node_modules \
  --out /absolute/path/to/NEW_EMPTY_EVIDENCE_DIR --port 4398
```

腳本在 `/tmp` 解開 `git archive`，以 `npm run build` 生產打包。工作樹產品檔案及共用 `dist` 不會被修改。Vite preview 只綁定 `127.0.0.1` 並使用 `--strictPort`。index 內容、fingerprint 及所有生產 artifact 的 SHA256 在開啟瀏覽器前核對；owned process group 會在結束時停止。`--snapshot` 只供初步測試，記錄為未提交 snapshot，不作 pinned commit 驗證。

測試序列固定為有效 250、實際刪除 `soilBearingKPa` key、null、數字 0、有效值還原、缺漏匯出重開、手動輸入 250。250 kPa 是 D3 PF1 的合成示範值，非真實場地 GI 驗證。null 及 0 的荷載和幾何保持不變，故可保留獨立需求值 qmax=176.925 kPa；不可保留有效承載力 250 或未封鎖的 ULS KPI。

分母為 31：桌面及 390×844 mobile 畫面各七項，共 14；桌面 Chromium 原生 A4 共七項；缺漏及手動還原匯出各兩 viewport，共四項；runtime 及頁面水平溢出各兩項，共四項。另有桌面分享 URL fresh page roundtrip 兩項，分別為缺漏及明確非預設 275 kPa。透過 app 分享按鈕擷取實際 clipboard URL，再用新頁開啟；核對所有 inputs 完全相同及八行矩陣判定。mobile 為 Chromium touch emulation，不是實體 Safari。沒有真人簽核。

每個畫面檢查八行完整標籤及狀態順序，缺漏／null／0／缺漏重開期望六個 BLOCKED 和兩個 NOT_ASSESSED，矩陣內零 PASS。有效／還原／手動輸入期望六個 PASS 和兩個 NOT_ASSESSED。原生 A4 的狀態只在「獨立分項檢核總表」至「屋宇署 CoP 公式溯源」區間判定；另行綁定 header 及 SLS bearing row。A4 原生 CSS 已將多個標籤截成省略號，PDF 標籤以前綴驗證，完整名稱和行順序仍在原生 print DOM 核對。

已讀過舊 `run-cross.py`，並將 D3 九個 fixture 的 JSON 和 SHA256 對照封印。九個檔案之中三個是 PF1，另三個是 Beam，三個是 Slab；本次只重建 PF1。沒有重新計入原 D3/D5 分母。

本次只驗證 soil bearing 輸入完整性、畫面／列印判定和匯出流程。既有 DISC-01 至 DISC-05、全部構件 Pilot A/B/C、四項 mutation、真人工程核對及歷史工程個案處置不屬本 focused runner。真實歷史工程個案測試數為 0；舊版本軟件配合合成 fixture 的缺陷重現會另列。

`before-v0.16.0` 是首次儀器 run，原生 A4 全名標籤 assertion 錯將五項有效/null/0 列為失敗。該 run 保留供追溯，不能作最終對照。`before-v0.16.0-fixed-runner` 因 loopback TIME_WAIT preflight 中止，執行數為 0。`before-final` 使用固定有界 PDF 判定及兩項分享測試，是正式 before 對照。

正式候選完成後，早期 `before-v0.16.0`／preflight／snapshot 四次 run 已彙整到 `run-history.json`，保留 execution 與逐項結果，移除重複大型 PDF／截圖。正式 `before-final` 與 `candidate-896c0cd` 證據保持完整；總結果見 `REPORT.md`。
