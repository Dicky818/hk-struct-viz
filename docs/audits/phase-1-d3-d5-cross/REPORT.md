# C1：D3 ↔ D5 原始 fixture 補充驗證

固定 C1 `fb20e044d92899b7af4e8c4acc94c5d4745a411d` 的補充驗證為 **27/27 PASS**。九個 D3 原始 fixtures 各完成 native file import、指定 screen row／status、原生 A4 有界 header／scope／rows 三項。人手簽署 0。D5 凍結 117 項沒有改動，27 項獨立計數。

最終執行為 [c1-run-06/results.json](c1-run-06/results.json)，UTC 08:23:05–08:24:24。以 `git archive` 建立獨立臨時 production build；專用 strict port 4297；Playwright 本地 headless Chromium 156.0.8078.73，1440×900。served index、SHA fingerprint 與 build artifacts 一致。console/page errors 0，import dialogs 0；preview 已停止，4297 無監聽程序。

| 原始 D3 fixture | import | screen | A4 | 指定工程證據 |
|---|---|---|---|---|
| TB-ENV-AB | PASS | PASS | PASS | LC-B；Pd 20200.00 kN；σtop 24.94／20.00 MPa；global/local FAIL |
| TB-ENV-BA | PASS | PASS | PASS | 重排仍 LC-B；同上 |
| TB-ENV-B-disabled | PASS | PASS | PASS | LC-A；Pd 6080.00 kN；σtop 7.51／20.00 MPa；global NOT_ASSESSED、local PASS |
| TP08-opening | PASS | PASS | PASS | dtop 2077.0 mm；gross 29724.0 mm；扣減 1651.33 mm；有效 28072.67 mm；global NOT_ASSESSED、local PASS |
| TP08-off | PASS | PASS | PASS | 扣減 0.00 mm；有效 29724.00 mm；global NOT_ASSESSED、local PASS |
| TP04-overlap | PASS | PASS | PASS | u0 2400.0 mm；gross/effective 8631.0／8631.00 mm；上下沖切 NOT_ASSESSED；指定沖切 row 不發出 PASS |
| PF1-valid | PASS | PASS | PASS | qa 250 kPa；六個已評估分項 PASS；兩個未評估分項 NOT_ASSESSED；qmax 顯示 176.93 kPa |
| PF1-null | PASS | PASS | PASS | 在 valid 後直接載入 null；qa 欄空白；指定 MISSING_SOIL_PROVENANCE alert；六 BLOCKED、零 PASS；原生 A4 header qa=MISSING 與 blocked alert 同時存在 |
| PF1-restored | PASS | PASS | PASS | 同一 PF session 在 null 後載入 restored；qa 250；六 PASS；兩 NOT_ASSESSED；blocked alert 消失 |

## 證據及有界核對

fixtures 只取 `docs/audits/phase-1-d3/engineering/fixtures/`；九個 SHA 同時符合 D3 seal 與 SHA256SUMS。`expected.json` SHA256 為 `35dd38b638448dd9306a3e8e76fdfeb064049ce423f666329bffccc9524f4669`。沒有使用 D1 同名檔案，沒有修改任何 fixture 或求解器。

[預先聲明矩陣](PLAN.md)、[runner](run-cross.py)、[最終 frozen matrix](c1-run-06/matrix-frozen.json)、[執行紀錄](c1-run-06/execution.json) 已保存。最終九份 PDF 及 layout text、bbox 在 [c1-run-06/pdf](c1-run-06/pdf/)；native exports 在 [c1-run-06/saved](c1-run-06/saved/)。每個 fixture 同時保存 screen JSON／text／PNG 及 print-binding JSON。最終原有 [78 份證據 SHA register](c1-run-06/evidence-sha256.json) 已逐份重算，mismatch 0。

Transfer PDF 核對止於下一個 engineering step 標題。DOM 邊界取同一 `data-print-step` 主 tr 及其後 `data-print-working` tr，止於下一個 `data-print-step`；不引用其他步驟的數值。PF1-null 的 blocked 證據限於 native header 後的 alert 及指定八列分項 matrix，要求六 BLOCKED、兩 NOT_ASSESSED、零 PASS。不是全文搜到 BLOCKED 即通過。

PF 原始 qmax 為 176.92499999999998 kPa；screen/PDF 的兩位小數 176.93 按 ±0.005000001 kPa 顯示容差核對。工程 PASS／FAIL 閾值及 BLOCKED 沒有容差。

## 取證修訂與限制

第一、二、四輪的 FAIL 是 runner 誤取 KaTeX 字形／相鄰 working tr、狀態格式、decimal display 或 normalized matrix word boundary。第三、五輪因端口預檢暫時 bind 衝突，沒有執行 browser。全部先前 run 原始證據保留，詳見 [取證修訂紀錄](HARNESS-NOTES.md)。第六輪使用修正後 runner，未改產品，完成 27/27。最終 denominator 不混入先前取證故障輪。

PF1 native A4 分項 matrix 有省略號截短標籤；已按固定八項列序與其狀態核對，但列印標籤完整可讀性仍是 UI 備註。此補充是 Chromium 技術證據，不包含實體 iPhone Safari，也不提供 D3 獨立工程師人手簽署或發版批准。

## 重跑

```bash
python3 docs/audits/phase-1-d3-d5-cross/run-cross.py \
  --root /home/ubuntu/hksv-phase1 \
  --sha fb20e044d92899b7af4e8c4acc94c5d4745a411d \
  --out /home/ubuntu/hksv-phase1/docs/audits/phase-1-d3-d5-cross/new-empty-run
```

只新增 `docs/audits/phase-1-d3-d5-cross/`。未寫入產品、D3 原有資料、D5 原有資料或共享 dist；未 commit／push。
