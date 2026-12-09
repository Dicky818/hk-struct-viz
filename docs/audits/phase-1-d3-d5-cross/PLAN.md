# D3 ↔ D5 原始 fixture 補充矩陣

預先聲明時間：2026-12-09 08:14 UTC。只用 D3 `docs/audits/phase-1-d3/engineering/fixtures/` 九個檔案及同目錄 `expected.json`、`expectation-seal.json`、`SHA256SUMS`。不使用 D1 同名 fixtures，不編輯輸入，不更改 D5 凍結 117 分母。此補充另計 27 項（9 個 fixture × import、screen、native A4 三項）。人手簽署 0。

最終 build 只取父代理提供的 C1 exact SHA，`git archive <SHA>` 到獨立臨時目錄，重用唯讀 dependencies，專用 strict port 4297。桌面 Chromium／Playwright headless 1440×900 是補充環境，並非實體 iPhone Safari。

| # | 原始 fixture | import → screen 指定證據 | native A4 指定有界證據 |
|---|---|---|---|
| 1 | TB-ENV-AB | 原生載入及 export 輸入核對；scope global FAIL、local FAIL；stm_strut_nodes 內 LC-B、Pd=20200.00 kN、σtop=24.94 MPa、limit=20.00 MPa | 原生 header FAIL、scope FAIL/FAIL；同一 trace row 標題至下一 row 標題內上述工況及數值 |
| 2 | TB-ENV-BA | 同上，重排仍 LC-B；不得改成 LC-A | 同上 |
| 3 | TB-ENV-B-disabled | scope NOT_ASSESSED/PASS；指定 row LC-A、Pd=6080.00 kN、σtop=7.51 MPa、limit=20.00 MPa | header NOT ASSESSED、scope NOT ASSESSED/PASS；同一有界 row 核對 |
| 4 | TP08-opening | scope NOT_ASSESSED/PASS；dual_punching 內 dtop=2077.0 mm、gross=29724.0 mm、deduct=1651.33 mm、effective=28072.67 mm | 同一 header/scope 及 dual_punching row 標題至下一 row 標題 |
| 5 | TP08-off | scope NOT_ASSESSED/PASS；dual_punching 內 dtop=2077.0 mm、gross=29724.0 mm、deduct=0.00 mm、effective=29724.00 mm | 同一 header/scope 及有界 row |
| 6 | TP04-overlap | global NOT_ASSESSED；上下沖切不准 PASS；dual_punching NOT ASSESSED、dtop=2077.0 mm、u0=2400.0 mm、gross=8631.0 mm、effective=8631.00 mm | header NOT ASSESSED；同一有界 dual_punching row 不准 PASS |
| 7 | PF1-valid | native load 後 qa=250；分項總表六個已評估項 PASS，沉降及滑移/傾覆 NOT_ASSESSED；SLS bearing row qmax=176.92 kPa、qa=250.0 kPa | 原生 Pad header qa=250 kPa；有界分項 matrix 六個 PASS、兩個 NOT_ASSESSED；SLS bearing row 標題至 ULS reaction row 標題內 qmax/qa |
| 8 | PF1-null | 緊接 valid 載入明確 null；必須即時 fail-closed：qa 輸入空白、指定 blocked alert，六個已評估分項全 BLOCKED、零 PASS；若拒絕 import 並保留 valid 結果則 FAIL | 原生 header qa=MISSING kPa、緊隨 header 的 blocked alert，以及有界分項 matrix 六 BLOCKED、零 PASS；不能靠全文出現 BLOCKED 算 PASS |
| 9 | PF1-restored | 同一 PF session 在 null 後原生載入 restored；qa=250、六 PASS、兩 NOT_ASSESSED、無 blocked alert；SLS row 同 valid | 原生 header、matrix、SLS row 同 valid |

每個 fixture 保存原生 export、screen DOM/text、print DOM、實際 synthetic A4 PDF、pdftotext layout／bbox、SHA256 或具體故障。screen/PDF 判斷基於 D3 凍結 expected 值的顯示精度，不放寬工程判定閾值。缺失 enforcement 必須 FAIL，不以相同錯誤的 parity 作 PASS。矩陣在 browser run 前寫入並 hash；不把 import 成功單獨當作工程驗證成功。
