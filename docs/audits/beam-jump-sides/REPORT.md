# Beam 跳點兩側：產品票 #8 證據

固定候選 `9c3397f` 的聚焦瀏覽器測試通過 36/36。原有同座標截面導航、切換工況後保留物理側別，以及 A4 同一截面數值已在此跑次逐項核對。[產品草稿 PR #8](https://github.com/Dicky818/hk-struct-viz/pull/8) 包含修正；[QA 草稿 PR #7](https://github.com/Dicky818/hk-struct-viz/pull/7) 另有完整 D5 矩陣：原 44/44、新增自動項 116/116，五個指定故障全部偵測，五次還原均通過。線上仍為 v0.16.5；實體 iPhone Safari 未驗，D3 工程簽核 0/3，D6 暫緩。[1]

逐行重算的跳點專項進度是 **20/36 → 27/36 → 36/36**。第一版候選除八個跳點項目失敗，還有一個普通截面 PDF／單位項目失敗。下列結果各自來自整次執行，沒有把不同跑次的列拼在一起。[2] [3]


## 固定版本與逐列結果

生產紅燈跑次位於 [red-production/evidence.json](red-production/evidence.json)。瀏覽器記錄的網址為 `https://dicky818.github.io/hk-struct-viz/`，畫面版本為 v0.16.5。此跑次為 20 PASS、16 FAIL，exit code 1。replacement-four 為 4/4，ordinary-regressions 為 3/3，new-jump 為 12/28，runtime 為 1/1。[2]

`v0.16.5` 是 annotated tag：tag 物件為 `1309c3144900a57f72651e293fe5eadc06c9249e`，所指的產品提交為 `feaca59b2ebf4692f223f446b721a80baf58b581`。這也是 GitHub Pages [成功部署](https://api.github.com/repos/Dicky818/hk-struct-viz/deployments/8406061583/statuses)及設計前後比較的正式基準。歷史瀏覽器紀錄本身只寫有當時顯示的版本與網址。[4]

首候選為 `a1ca331f8bfcbe8b814f3920c10aac6bf47fb36f`。SHA 來源已補入 [first-candidate/tested-product-sha.txt](first-candidate/tested-product-sha.txt)。其瀏覽器網址為 `http://127.0.0.1:5640/hk-struct-viz/`，畫面版本為 v0.16.6。raw 為 27 PASS、9 FAIL，exit code 1。replacement-four 為 3/4，ordinary-regressions 為 3/3，new-jump 為 20/28，runtime 為 1/1。[3]

首候選失敗列為 `D5-STATION-UNITS`，以及 point、continuous 各自的 `RIGHT-PDF`、`LEFT-PDF`、`CASE-LEFT-IDENTITY`、`CASE-LEFT-3D`。若只算 new-jump 的八項失敗，便會漏算普通 W4 的 PDF／單位失敗。九個失敗項目均保留在原始紀錄內。[3]

最終候選為 `9c3397f57746a60a3f9fbbdbc4af29b6cb029e3b`。它同時記於 [final-browser/sha](final-browser/sha) 及 [final-product/tested-product-sha.txt](final-product/tested-product-sha.txt)。聚焦跑次網址為 `http://127.0.0.1:5658/hk-struct-viz/`，畫面版本為 v0.16.6。raw 為 36 PASS、0 FAIL，exit code 0。replacement-four 為 4/4，ordinary-regressions 為 3/3，new-jump 為 28/28，runtime 為 1/1。[1]

三個跑次的 Chromium 版本均為 `156.0.8078.73`，pageerrors 均為空陣列。首候選與最終候選使用相同 runner digest；生產紅燈使用另一個歷史 runner。兩份 runner 都已保留，fixture digest 則在三個跑次完全相同。[1] [2] [3]

- 生產紅燈 runner：`38c455fb7c0bfa7f7ad8ea708930bd18889a493a17f3a18aee330b48e50496e9`，見 [browser/run_jump_e2e.red-production.py](browser/run_jump_e2e.red-production.py)。
- 首候選及最終 runner：`5386cfea8031ff4fb9daea01af718aa22174edb1055b80062f2336e7423773e6`，見 [browser/run_jump_e2e.py](browser/run_jump_e2e.py)。

## 獨立推導一：簡支梁跨中集中荷載

此例使用 [point fixture](browser/fixtures/point.hkstruct.json)。跨長 `L=6 m`，左右外支承為 pinned／roller。均布荷載 `w=10 kN/m`，跨中向下集中荷載 `P=60 kN`。自重不加入，`γG=1`、`γQ=0`，沒有彎矩重分配。軸力另由輸入給定，壓力正、拉力負。[5] [6]

以下是靜力學推導，並非 HK BD CoP 的原式。預期值由平衡式計算，沒有呼叫 `beamSolver` 產生答案。

```text
R_A = R_B = (wL + P)/2
            = (10×6 + 60)/2 = 60 kN

M(3⁻) = M(3⁺) = R_A x − wx²/2
                 = 60×3 − 10×3²/2 = 135 kN·m

V(3⁻) = R_A − wx = 60 − 10×3 = +30 kN
V(3⁺) = V(3⁻) − P = 30 − 60 = −30 kN
ΔV    = V(3⁺) − V(3⁻) = −60 kN
N     = +100 kN
ΣR    = 120 kN = wL + P
```

[point-solver-observation.json](final-browser/point-solver-observation.json) 的實際反力為 `[60,60] kN`。在 `x=3 m` 的三列依原始順序為 #31、#32、#33。#31 的 `M/V/N` 為 `135/+30/+100`；#32 與 #33 為 `135/−30/+100`。瀏覽器實際選取 #31 / left 及 #33 / right。[1] [6]

[左側 PDF](final-browser/point-left.pdf) 的綁定文字為 `QA-JUMP · #31 / left · x=3.00 m`。[右側 PDF](final-browser/point-right.pdf) 為 `QA-JUMP · #33 / right · x=3.00 m`。兩份 PDF 的彎矩均為 135.00 kN·m，剪力分別為 +30.00 與 −30.00 kN。[7] [8]

## 獨立推導二：兩等跨連續梁內支承

此例使用 [continuous fixture](browser/fixtures/continuous.hkstruct.json)。兩跨各為 `L=6 m`，總長 12 m，支承位於 `[0,6,12] m`。兩外端可自由轉動，三個支承的豎向位移受約束。兩跨 EI 相同，均布荷載均為 `10 kN/m`。沒有集中荷載、自重或彎矩重分配。[5] [9]

三彎矩定理在兩外端彎矩為零、兩等跨同荷載時給出：

```text
4L M_B = −wL³/2
M_B    = −wL²/8 = −10×6²/8 = −45 kN·m

R_A = R_C = wL/2 + M_B/L
            = 10×6/2 − 45/6 = 22.5 kN
R_B       = 2(wL − R_A) = 2(60 − 22.5) = 75 kN

V(6⁻) = R_A − wL = 22.5 − 60 = −37.5 kN
V(6⁺) = V(6⁻) + R_B = −37.5 + 75 = +37.5 kN
ΔV    = +75 kN
M(6⁻) = M(6⁺) = −45 kN·m
N     = +100 kN
ΣR    = 22.5 + 75 + 22.5 = 120 kN = 2wL
```

[continuous-solver-observation.json](final-browser/continuous-solver-observation.json) 的實際反力為 `[22.5,75,22.5] kN`。在 `x=6 m` 的三列依原始順序為 #64、#65、#66。#64 的 `M/V/N` 為 `−45/−37.5/+100`；#65 與 #66 為 `−45/+37.5/+100`。瀏覽器選取 #64 / left 及 #66 / right。[1] [9]

[左側 PDF](final-browser/continuous-left.pdf) 綁定 `QA-SUPPORT · #64 / left · x=6.00 m`。[右側 PDF](final-browser/continuous-right.pdf) 綁定 `QA-SUPPORT · #66 / right · x=6.00 m`。它們保持相同負彎矩，剪力則位於內支承反力跳變的兩側。[10] [11]

## 結果順序、身份與缺側條件

跳點包含左極限、同座標的普通求解列，以及明確右極限。普通列與右極限在這些案例有相同的右側數值。產品修正保留所有求解列及原始 index，只在導航時把同 `x`、同 `side` 的重複代表合併。座標輸入仍採最近截面，平手取最右列，沒有插值。[12]

因此點荷載例的一次 Previous 是 `#33 / right → #31 / left`，Next 回到原 `#33 / right`。連續梁例則是 `#66 / right → #64 / left → #66 / right`。raw 的 `PREVIOUS-LEFT`、`NEXT-RIGHT` 與 `JUMP-CONTINUITY` 同時核對座標、index、側別、stationId 及原始內力。只比較座標或光標位置會漏掉這個缺陷。[1]

身份由 `revision:caseId:index:side` 組成。同一 `x` 的左右側有不同 stationId。顯示工況切換時，重新從新工況的真實列綁定原物理側別；不沿用舊 index 或舊內力。舊 revision、錯誤 case、負 index 或不符側別的明確身份回傳 null。[12] [13]

缺少 `side` metadata 時，選取結果標為 `unavailable`，顯示「側別未提供」。若來源沒有該座標的 left 列，Previous 移到更小的真實座標，不創造左極限；可用性文字顯示「Left side: 未提供 · Not provided」。兩端只標示實際存在的內側：左端 right、右端 left。空白、空格或尚未完成的 `-` 座標不會轉成左端零。[12] [13]

這些缺側、過期身份及輸入邊界由固定提交的 engine 測試覆蓋。36 列瀏覽器聚焦跑次測的是來源已提供左右極限的實例；它沒有執行破壞 metadata 的瀏覽器故障注入。[1] [13]

## 半荷載與普通截面回歸

`QA-HALF` 設定 `γG=γGMin=0.5`，`γQ=0`。它把均布 G 荷載及集中 G 荷載一起減半。軸力是 `axialScale=-1`，因此從 +100 kN 改為 −100 kN，而非 −50 kN。[5]

集中荷載例的 HALF 為 `w=5 kN/m`、`P=30 kN`。在左側 `x=3 m`，預期 `M=67.5 kN·m`、`V=+15 kN`、`N=−100 kN`。連續梁 HALF 的左側 `x=6 m`，預期為 `M=−22.5 kN·m`、`V=−18.75 kN`、`N=−100 kN`。兩例的 `CASE-LEFT-IDENTITY` 與 `CASE-LEFT-3D` 在最終 raw 均通過；首候選則均失敗。[1] [3]

普通 W4 在 `x=1.5 m` 的完整工況為 `M=33.75 kN·m`、`V=+15 kN`、`N=+100 kN`。HALF 為 `16.875/+7.5/−100`。`x=4.5 m` 的完整工況為 `33.75/−15/+100`。#16 與 #48 的普通截面身份及下一／上一截面回程均被核對。[1] [13]

已補齊的 [W4 普通截面 PDF](final-browser/w4-ordinary.pdf) 對應 `QA-UDL · #16 / sample · x=1.50 m`。它的 `M/V/N` 與 [bound 文字](final-browser/w4-ordinary.bound.txt) 一致。runner 只匹配這個截面標頭及緊接的內力行，沒有拿整張報告的全域極值代替所選截面。[1] [14]

求解觀察中的 `globalDesignWd=14`，點荷載例另有 `globalDesignPd=84`。這些全域設計欄位不是上述選定 `γG=1` 工況的已施加荷載。獨立算例核對的是 active case `ulsTrace`：每跨 `totalUdl=10`、`selfWeight=0`，point 為 60 或 0。此區分避免用全域設計值錯算手算答案。[6] [9]

## 同步位置、單位與容差

SVG 的 BMD、SFD、AFD 均須只有一條所選截面光標。runner 核對其位置為 `50+454x/L_total`。3D 則核對實際 `actualCutWorld=[x−L_total/2,0,0]`，並要求 scene stationId 與畫面一致。反向選取檢查真實 canvas 點擊及 `beam-analytical-picking-envelope` hit，不以直接改 store 模擬操作。[1] [15]

原始 M/V/N 容差為 `1e−4`，單位分別是 kN·m、kN、kN。兩位小數畫面與 PDF 的容差為 `0.0051`。3D 世界座標容差為 `1e−5 m`，SVG 光標容差為 `0.051` SVG 座標單位。符號、case、index、side 及 stationId 要完全符合；數值容差沒有改動工程 PASS／FAIL 門檻。[15]

## 全套 Vitest 與其他固定產品證據

最終候選的 [Vitest 原始 JSON](final-product/vitest.raw.json) 為 967/967，63 個實際測試檔案，failed、pending、todo 均為零。[原始執行 log](final-product/vitest.raw.log) 保留 `vitest run --reporter=json --outputFile=…` 命令。[既有摘要](final-product/vitest.json) 與 raw 一致。JSON 的 `numTotalTestSuites` 包含巢狀 suite，報告的「檔案數」取 `testResults.length`。[16]

首候選的 [Vitest 原始 JSON](first-candidate/vitest.raw.json) 則為 953/953、62 個檔案。它來自 `/tmp/d5-now/final-product/`；最終 967 項跑次來自 `/tmp/d5-now/final-product-b/`。兩個來源的 product-sha 分別為 a1ca331 與 9c3397f。資料夾名稱中的 final-product 不足以識別版本，因此分別保存 SHA。[17] [18]

[ungreen-focused-before.log](final-product/ungreen-focused-before.log) 是修正前的 4 項聚焦測試，3 FAIL、1 PASS。兩個導航例錯誤地仍回到 right；過期身份例當時缺少 `resolveBeamSection`。它保留為缺陷可被測試揭發的紅燈證據，並非最終結果。[19]

[build.log](final-product/build.log) 記錄 `tsc -b && vite build` 成功，2263 modules transformed，完成時間 11.33 秒。[types.log](final-product/types.log) 是零位元組原始 log，本身沒有 exit code。[startup-budget.json](final-product/startup-budget.json) 記錄普通 Beam 靜態啟動閉包為 raw 674558 bytes、gzip 214828 bytes，低於工具的 800000／260000 bytes 上限。[20] [21]

[design-parity.json](final-product/design-parity.json) 比較 feaca59 與 9c3397f。七個案例的 19619 個既有 scalar 欄位全部相同，原有 station 列數亦相同。新增路徑只有 `result.stations[*].side` 與 `result.loadCaseResults[*].stations[*].side`。案例包含普通均布、集中荷載、HALF、包絡、等跨／不等跨連續梁，以及 transfer envelope。這是既有欄位前後一致性檢查；獨立力學正確性由前述兩組推導覆核。[4]

[W4 原始證據](final-product/w4.raw.json) 為 18/18，涵蓋 SVG、3D、反向點選、orbit 不選取、保存重開、匯入清除、幾何 revision、A4 與 console。既有 [w4.json](final-product/w4.json) 是抽取摘要，raw 保留每列 detail。[22]

[D3 原始證據](final-product/d3.raw.json) 為 9 個 fixture、615/615 assertions matched，discrepancies 為零。缺少土壤承載力的 diagnostic 保留 null，結果為 BLOCKED。namedSignoffs 明確為 **0/3**。[D4 原始證據](final-product/d4.raw.json) 保留 control 的舊 20 項及新增 13 項 findings。M1–M6 均按目標原因被偵測，且 restored；humanApproval 為 **false**。這些固定產品跑次不代替 #7 的人工簽核。[23] [24]

## PDF 來源、雜湊與保留決定

新增 `final-browser/w4-ordinary.pdf` 是從指定來源 `/tmp/d5-now/pinned-green-jump/results/w4-ordinary.pdf` 原樣複製。SHA256 為 `e6ede26e6e1f6d49239ffffd86bf4e1710fe5c6d5c6503cfb7cb305ce8b6bb67`，與同跑次原始 [source-sha256.json](final-browser/source-sha256.json) 一致。[18] [25]

已存在的 `final-product/w4-ordinary-a4.pdf` 來自最終 W4 18 項跑次的 `same-station.pdf`。它的 SHA256 為 `b812e9d9860ce53ba8f8d1204e3d07286f8b07252d90f575658dd46489dde0ae`，已核對原始 [W4 digest](final-product/w4-source-sha256.json)。兩個 PDF 有相同案例用途，但不同跑次及不同位元內容，因此都保留。[18] [26]

最終 browser 的五份 PDF、五份 bound、兩份 solver observation 及 evidence.json，共 13 個現有檔案，全部與原始 source-sha256.json 對應 digest 一致。原始 manifest 還列出未隨本包納入的五份全文 `.txt`；它保留歷史原貌，不冒稱那些檔案已交付。[25]

`red-production/point-left.bound.txt` 與 right 的內容相同，continuous 的左右 bound 也相同。它們記錄了當時按 Previous 後仍落在 right 的真實缺陷，沒有把名為 left 的檔案當成左極限通過證據。`red-production/summary.json` 的 PDF 清單及 `/tmp` 路徑是來源索引；本包該資料夾並沒有那些 PDF。既有摘要與 raw 均保留，方便追查歷史缺陷。[2] [27]

本輪沒有刪除或改寫任何既有證據。[evidence-provenance.json](evidence-provenance.json) 記錄新增副本的原始絕對路徑與真正 SHA256。公開檔案經文字及 PDF 抽文掃描，沒有發現 GitHub token、AWS access key、私鑰或帶值的 Authorization Bearer 憑證。來源路徑與 localhost 網址是證據識別，不是登入憑證。

[SHA256SUMS](SHA256SUMS) 使用本資料夾為基準的排序相對路徑，涵蓋所有現有檔案，但排除清單自身，避免自指雜湊。移動整個資料夾後仍可覆核；SHA256 驗證位元完整性，不是工程或人工簽核。

## 重跑方法

以下兩條指令只讀已保存的原始檔，不重新跑產品：

```bash
cd docs/audits/beam-jump-sides
sha256sum -c SHA256SUMS
python3 verify_evidence.py
```

[verify_evidence.py](verify_evidence.py) 不匯入求解器。它獨立重算兩組平衡式，再核對反力、兩側 M/V、HALF 左側數值、fixture／runner digest、原始 PDF digest 及所選截面 bound。它也逐列重新計數三個聚焦跑次，核對 full Vitest raw 及 D3／D4／W4 分母。本輪執行全部完成，結果是「證據一致性 PASS」，不含發布或事故批准。

若要重跑應用測試，請在獨立測試 checkout 使用已固定的候選與 lockfile。不要在此證據整理工作中更動應用或覆寫歷史輸出。以下 `CANDIDATE` 是獨立工作目錄，`OUT` 是新的空輸出資料夾：

```bash
CANDIDATE=/path/to/pinned-9c3397f-checkout
OUT=/path/to/new-empty-product-evidence
cd "$CANDIDATE"
test "$(git rev-parse HEAD)" = 9c3397f57746a60a3f9fbbdbc4af29b6cb029e3b
npm ci
npm run test -- --reporter=json --outputFile="$OUT/vitest.raw.json"
npm run build
node scripts/check_startup_budget.mjs dist
```

聚焦瀏覽器 runner 要求 Python Playwright、`/usr/bin/chromium` 及 `pdftotext`。先以固定候選的 production build 提供 `/hk-struct-viz/` 頁面，再執行：

```bash
python3 docs/audits/beam-jump-sides/browser/run_jump_e2e.py \
  --base http://127.0.0.1:PORT/hk-struct-viz/ \
  --out /path/to/new-empty-jump-results
```

PORT 要替換為已啟動的固定 production preview。runner 拒絕非空輸出目錄；exit 0 為所有列 PASS，1 為 assertion failure，2 為 unavailable／基建問題。它會依 fixture 設定重寫 point、continuous 及 independent-expected fixture，因此應在獨立副本執行，並保存 runner digest、fixture digest、Git SHA 及新結果。[15]

生產紅燈歷史 runner 的用法相同，但用 `browser/run_jump_e2e.red-production.py`。目前公開網址的重新執行結果必須記為新跑次，不能覆寫 2026-12-09 的紅燈 raw。

設計一致性工具的實際介面為 `node scripts/qa_beam_station_design_parity.cjs ORIGINAL_WORKTREE CANDIDATE_WORKTREE OUTPUT.json`。應固定 original 為 feaca59，candidate 為 9c3397f。[28]

W4 重跑工具是 `docs/audits/remediation-w4/run_focused.py --out NEW_DIR --port PORT`，需先完成 production build。D3／D4 的固定階段工具分別是 `docs/audits/remediation-integrated/tools/replay_d3.py` 及 `replay_d4.py`；兩者需要 `--repo PATH --sha FULL_SHA --phase PATH --tsx PATH --out NEW_DIR`，phase 固定為 `2ce6a522241947d141c7664c40ef3e959125112f`。各次執行的結果見上方原始紀錄。[29] [30] [31]

## 放行及重播範圍

36 列是產品聚焦測試，與正式 D5 的 44＋117 行分開計算。手機模擬不代替實體 iPhone Safari 簽核。工程恢復採用及已發計算書的覆核另行批准。此產品提交尚未部署；若合併產生新的 SHA，發布負責人須按新提交再驗證。[1]

## References

[1]: final-browser/evidence.json "最終固定 SHA 的 36 列聚焦瀏覽器 raw"
[2]: red-production/evidence.json "生產 v0.16.5 紅燈 raw"
[3]: first-candidate/evidence.json "首候選逐列 raw，實際 27 PASS 9 FAIL"
[4]: final-product/design-parity.json "既有求解及設計欄位前後一致性"
[5]: browser/fixtures/independent-expected.json "固定獨立靜力學期望及容差"
[6]: final-browser/point-solver-observation.json "集中荷載 active case 及真實求解列"
[7]: final-browser/point-left.bound.txt "集中荷載左側 PDF 綁定文字"
[8]: final-browser/point-right.bound.txt "集中荷載右側 PDF 綁定文字"
[9]: final-browser/continuous-solver-observation.json "等跨連續梁 active case 及真實求解列"
[10]: final-browser/continuous-left.bound.txt "連續梁左側 PDF 綁定文字"
[11]: final-browser/continuous-right.bound.txt "連續梁右側 PDF 綁定文字"
[12]: ../../../src/engine/beamSectionSelection.ts "固定 9c3397f 的截面選取及身份邏輯"
[13]: ../../../src/engine/__tests__/beamJumpSelection.test.ts "固定 9c3397f 的真實求解及缺側測試"
[14]: final-browser/w4-ordinary.bound.txt "普通 W4 所選截面 PDF 綁定文字"
[15]: browser/run_jump_e2e.py "聚焦 runner 方法與操作斷言"
[16]: final-product/vitest.raw.json "最終候選全套 Vitest 原始結果"
[17]: first-candidate/vitest.raw.json "首候選全套 Vitest 原始結果"
[18]: evidence-provenance.json "本輪原樣複製檔案的來源與 SHA256"
[19]: final-product/ungreen-focused-before.log "修正前導航及身份測試紅燈"
[20]: final-product/build.log "最終候選 TypeScript 與 Vite production build"
[21]: final-product/startup-budget.json "最終候選普通 Beam 啟動閉包大小"
[22]: final-product/w4.raw.json "W4 18 項原始 detail"
[23]: final-product/d3.raw.json "D3 固定期望完整比較及簽核欄位"
[24]: final-product/d4.raw.json "D4 control findings 與六故障 mutation raw"
[25]: final-browser/source-sha256.json "固定綠燈聚焦跑次的原始 digest"
[26]: final-product/w4-source-sha256.json "W4 18 項跑次的原始 digest"
[27]: red-production/summary.json "紅燈來源摘要及歷史產物索引"
[28]: ../../../scripts/qa_beam_station_design_parity.cjs "設計一致性工具真實介面"
[29]: ../remediation-w4/run_focused.py "普通 W4 production browser 重跑工具"
[30]: ../remediation-integrated/tools/replay_d3.py "固定 D3 階段期望重跑工具"
[31]: ../remediation-integrated/tools/replay_d4.py "固定 D4 階段 mutation 重跑工具"
