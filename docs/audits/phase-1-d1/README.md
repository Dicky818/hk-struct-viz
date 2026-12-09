# D1｜核心 Skill 遷移前基線（2026-12-09 香港時間）

應「Start」指示提早啟動 D1。驗證對象是未搬移的 `v0.16.0`（`5efa71b9a3e90575374740369bba9a6964091b3f`）。四組既有自動檢查已重現；**高強混凝土抗剪參考值有兩個已重現差異，暫不放行為新工程基準。** 本次只提交證據到 `migration/phase-1-core-skills`，不改產品、Skill、分項系數、舊入口或 Pages。未取得獨立工程師或發布負責人簽核。

## 本次重跑記錄

| 舊入口／檢查 | D1 實測 | 證據能證明甚麼 |
|---|---:|---|
| TypeScript；Vitest | 0 型別錯誤；606/606 測項，52 個檔案 | 無失敗、無跳過；[逐項結果](vitest.json)。 |
| 計算審計 | 20/20 | 指定斷言全部通過，並非所有設計規則均已覆核。[舊入口輸出](engineering/audit-baseline.log) |
| M1–M4 突變 | 4/4 檢出 | 逐項核對指向預期失誤的輸出。舊工具只匹配訊息片段，不會自動驗證完整錯因。[突變記錄](engineering/mutation-baseline.log) |
| 舊 Python 基準生成器 | 7/7 個案例、46 個預期欄位，輸出與舊 JSON 位元組相同 | 四個梁彎曲、三個梁抗剪例；只證明舊生成器可重現，**不是**七個模型結果均正確。[比對記錄](engineering/benchmark-comparison.log) |
| 舊瀏覽器／A4 矩陣 | 44/44 項斷言；0 執行例外 | 12 項桌面（含 4 份原生 A4）及 32 項手機斷言。Chromium 與 Linux WebKit、兩種窄屏尺寸；不是 44 個獨立工程設計，也不是實機 iPhone Safari。[矩陣](browser/MATRIX.md) · [測試邊界及重跑方式](browser/EXECUTION-RECORD.md) |
| Production build 與首載預算 | raw 661,689 bytes；gzip 209,842 bytes | 舊打包腳本獨立通過，與瀏覽器 44 項分開計數。[輸出](startup-budget.json) |

## 未結事項 D1-SHEAR-01：兩條可重現的參考鏈並不相同

把舊 JSON 中三個抗剪案例的 `inputs` 不經修改傳入同一 tag 的 `designBeamShearHK2013`。以下不是用引擎結果更新手算答案，而是檢出哪些舊答案不能直接搬作認可標準。[完整輸入及實測輸出](shear-crosscheck.json)

| 案例 | 舊 JSON `v_c` (MPa) | 梁引擎 `v_c` (MPa) | 對這組輸入的結果 |
|---|---:|---:|---|
| SH-01，C35 | 0.6943 | 0.694303 | 在既有 0.5% 比對容差內；兩者均為 `DESIGN_LINKS`。 |
| SH-02，C60 | 0.7259 | 0.830954 | 超出容差；兩者均為 `MIN_LINKS`。 |
| SH-03，C80 | 0.8511 | 1.072336 | 超出容差；兩者均為 `FAIL_WEB_CRUSHING`。 |

舊 `verify_benchmarks.py` 對 `v_c` 使用 `min(fcu, 40)`；梁引擎經 `beamShearTrace.ts` 計算，強度修正上限為 80。兩個例子的**判定未變**，不表示其他輸入也不受影響。普通梁 Vitest 對 C60 直接驗證另一個預期值，並不讀舊基準 JSON，所以全綠與此差異可以同時成立。

**處置：** 保留兩組原值、來源 SHA 及所有輸入，不改舊 JSON 或 Vitest。D2 由獨立工程覆核者查香港混凝土 CoP 2020 年版 Table 6.3 Notes 2–3（印刷 p.49／PDF p.63），手算並確認有效鋼筋、混凝土強度及深度修正適用條件，然後記錄可作正式比較的值與原因。在簽核前，兩個舊值只作位元組遷移對照，**不可作新驗收標準**。另追查 `hkcpMaterials.ts:calcTable63Vc` 在 `slabSolver.ts` 的呼叫分支，其強度上限及深度因子下限與梁路徑不同。在釐清適用條件前，不以該分支的結果簽發受影響的抗剪校核；本次未對樓板分支作個案重算，也未判定歷史個案影響。

## D2 交接及重現方法

[遷移對照清單](migration-map.md) 列出兩個舊 Skill 的 5 個受版本控制檔案，以及真正的文件／CLI 使用點。七個專案 Skill 的 27/27 個檔案與已安裝副本一致。[凍結清單](frozen-inputs.json) 將工程案例、求解器測試及依賴鎖檔指向同一 tag。D5 應新增真實 `44 × 44 px` 觸控區及畫面／PDF 控制工況行的斷言；不要把舊的文字搜尋當成已驗證這兩項。

重跑時另用乾淨的 `v0.16.0` 工作樹，執行 `npm ci`、`npx tsc --noEmit`、`npm run test`、`npm run build` 及 `node scripts/check_startup_budget.mjs`。設定 `AUDIT_REPO_ROOT` 為該工作樹，並用 `AUDIT_STRICT_EXIT=1 npx -y tsx@4.23.15 skills/structural-calculation-audit/scripts/run_calculation_audit.ts`。突變入口是 `python3 skills/structural-calculation-audit/scripts/run_mutation_check.py --repo "$PWD"`。舊基準生成器會寫回同一 Skill 下的 JSON，須先複製到臨時目錄才可執行。瀏覽器重播時亦先複製本證據包的 `browser/` 到可寫的臨時目錄，建立其中的 `tmp/`，以免覆寫凍結的 `outputs/`。

D1 基線已記錄；**工程簽核仍待辦，D2 未開始**。下一步是處理 `D1-SHEAR-01` 並在遷移分支驗證新舊路徑。計算影響修正須另立變更，不能混入搬檔。按照附件，12 月 18 日是最早切換日，並非強制發布期限。沒有設定日後自動執行。
