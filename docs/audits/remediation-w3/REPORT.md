# W3：梁高／板厚無效時停止分析及清除結果

W3 已實作 fail-closed 閘門。梁高 `depthMm`、板厚 `thicknessMm` 只接受有限正數。省略、null、字串、數字字串、零、負數及直接呼叫的 NaN／Infinity 會封鎖。有效但容量不足仍保留真實 FAIL。狀態為開發已執行，未作發布或工程簽核。

只修改 `/home/ubuntu/hksv-repair-w3`。未開瀏覽器，未修改版本、changelog 或根目錄 README，未 commit／push。未修改其他 worktree。

## 入口及失效契約

`geometryValidation.ts` 是輸入合法性閘門，不是 CoP 容量公式。`analyzeBeam`、`analyzeSlab`、`calculateSlabLoadWorkings`、`evaluateTransferBeam` 及 `evaluateTransferSlab` 在運算前共用此閘門。直接無效呼叫會拋出 `InvalidSectionGeometryError`，其 `status` 為 `BLOCKED`，不回傳容量、作用或可信 verdict 物件。

Beam／Slab store 的缺尺寸遷移改為 null，不借用 preset。明確輸入保持原值，包括無效數字及字串。檔案 raw／wrapped 匯入沿用現有 `elementTransfer.ts` 路由，沒有改該共用檔。fresh-page raw／wrapped 分享及 raw 儲存重開也不補尺寸。切入無效輸入會清除 `hoverX`／`hoverPosX` 及 `selectedStepId`。

Beam／Slab 工作區分為外層閘門及有效結果子元件。無效時卸載有效子元件，故 KPI、3D、SVG、provenance 容量、作用及旧 A4 sheet 同時移除。中英 `role="alert"` 告示附修正欄、恢復掣及保留原輸入。列印直接使用同一告示與原輸入，不依賴 `beforeprint` 才顯示。未保留隱藏的 design calculation title。

Project 有獨立傳力引擎。其無效梁高會回傳 `valid=false`、`printBlocked=true`，並把 transfer records、beam summaries、column summaries、equilibrium rows 清空。Project 外層同樣卸載有效子樹，包括 wind／combined report 入口；可修正第一個無效梁，或重載有效 benchmark。

`data-input-revision` 為當前完整輸入的 canonical JSON 身份。有效時 `data-result-revision` 與其相同；無效時為 `none`。這是同步 input identity，不是新增單調 revision 計數器。結果依賴當前 store input identity，沒有持有上一個成功求解值。W4 可沿用此契約，不需改選站公式。

## Red → green 實際記錄

專項 core 凍結在實作前，原版 90/90 失敗。`red.log` 首次含 Project fixture 常數名稱錯誤；修正為 `DEFAULT_PROJECT_BENCHMARK` 後再跑 `red-corrected.log`，仍 90/90 失敗。有效的 assertion red 已在任何產品修改之前保存。

首輪 green 為 88/90。兩項 SSR 測試因 Zustand bound hook 讀初始狀態而非測試更新值失敗。只改測試載入：SSR mock selector 明確讀同一 store 的當前快照，未放寬 BLOCKED／alert／無舊結果／無 A4 title 斷言。保留各輪 log 及 hash。最終 core 為 90/90。

新增入口組為 80 項。首輪 79/80，失敗由前一測例的 deferred persistence timer 在下一個模組重開時寫入共用 mock storage；以 fake timers 隔離並在每例清除計時器。也修正 Project SSR 的 storage key。最終 80/80。此組是修復後增加的驗收，不冒稱事前 red。

- core：32 直接 solver／恢復、48 raw／wrapped import／恢復、2 SSR 梁板失效子樹、8 Project 高度封鎖，共 90 項。
- entries：72 fresh module 分享／保存重開、4 直接 store 改數／選站清除／恢復、2 真 FAIL 控制、1 Project 恢復、1 Project SSR，共 80 項。
- 專項合計 170/170；全套 Vitest 819/819，55 個 test files。
- `npx tsc --noEmit` exit 0；`npm run build` exit 0；`git diff --check` 通過。
- 四項 mutation 最终 4/4 因指定斷言檢出，復原後專項 170/170。M1 接受零值；M2 缺梁高借 preset；M3 洩漏旧 A4 title；M4 Project 繼續產生 transfer actions。首輪 harness 為 3/4，M4 實際命中「transferRecords 應清空」而非 harness 寫的 valid assertion；修正 matcher 後再次 4/4。首輪記錄保留，不計作四項全通過。

測試及 mutation 詳細 stdout／stderr、exit code 在 `logs/`。mutation runner 每次只暫改一檔，以 finally 還原原始 bytes 並核對 SHA；全部寫入限定於本 worktree。

## 可直接使用的 fixture

`fixtures/invalid-beam.hkstruct.json`、`fixtures/invalid-slab.hkstruct.json` 是原 D5 零值 fixture 原樣副本。`TB-ENV-AB.hkstruct.json`、`TP-M800.hkstruct.json` 是其有效前值。原四 ID 及舊 alerts／DOM／print 記錄摘錄在 `original-d5-invalid-evidence.json`。

新增 64 個交付 JSON 按以下命名，可逐個直接使用 App 的 file input：

`fixtures/W3-{beam|slab}-{ordinary|transfer}-{valid|missing|null|text|numeric-text|zero|negative|restored}-{raw|wrapped}.hkstruct.json`

`fixture-index.json` 有每項實際路徑、SHA256、預期 SOLVED／BLOCKED、欄位及 `#state=`。將 stateHash 接到自己的候選 base URL，供 fresh-page share 檢查。`valid`／`restored` 表示可求解，不強制 PASS。交付檔案 64/64 已生成；未逐檔進行瀏覽器匯入。

建議原四 ID 先使用 TB-ENV-AB → invalid-beam → TB-ENV-AB，以及 TP-M800 → invalid-slab → TP-M800。新增普通構件用 `W3-beam-ordinary-*-wrapped` 及 `W3-slab-ordinary-*-wrapped`。raw／wrapped 與其他缺欄分支同理。

## QA 實際 selectors

將下列 `{el}` 替換為 beam、slab；Project 封鎖告示用 project。

| 用途 | Selector／值 |
|---|---|
| workspace | `[data-testid="{el}-workspace"]` |
| 封鎖與無結果身份 | workspace 的 `data-analysis-state="BLOCKED"`、`data-result-revision="none"` |
| 同 input/result 身份 | 有效 beam／slab workspace 的兩個 revision attributes 完全相同 |
| 中英封鎖 alert | `[data-testid="{el}-geometry-blocked"][role="alert"]` |
| 保留輸入 | `[data-testid="{el}-blocked-inputs"]` |
| 屏幕／原生 A4 告示 title | `[data-testid="{el}-blocked-print-title"]` |
| 修正尺寸 input | `[data-testid="{el}-geometry-repair"]` |
| 修正並恢復 | `[data-testid="{el}-geometry-resume"]` |
| 有效示例恢復 | `[data-testid="{el}-geometry-reset"]` |
| 舊 D5 stale count | `canvas, svg.cursor-crosshair, [data-testid="transfer-{el}-verdict-badge"]` 須為 0 |
| 失效 A4 防殘留 | 不得有 `Design Calculation Sheet`；不得有 `Status: PASS/FAIL/WARN/NOT ASSESSED` |
| 恢復後原 A4 | `[data-testid="beam-print-status"]`／`[data-testid="slab-print-status"]` |
| 恢復後原子樹 | 原 viewport、force diagrams、KPI、drawer 重新掛載；blocked alert 消失 |

封鎖狀態仍可用 App 工具列 Export／Share 保留原輸入。這些是輸入保存操作，並不包含設計結果。工具列 print、Ctrl+P、原生 print 應只出告示與完整原輸入。

## 局部修改檔案

新增 `src/engine/geometryValidation.ts`、`src/components/BlockedSectionGeometry.tsx` 及兩個 `remediationW3*.test.tsx`。修改四個公開 solver 檔、`projectTransferSolver.ts`、Beam／Slab store、Beam／Slab／Project workspace。全部具體內容及 hash 見 manifest；tracked patch 保存於 `product-diff.patch`。未修改 `elementTransfer.ts`、其他元素 solver 或 W2 shear／W4 station algorithms。

## 未覆蓋／未批准分支

原 D5 四行正式 screen／print 驗收為 0/4 已執行；SSR 子樹 assertions 已通過，但不算瀏覽器或 PDF。未開啟瀏覽器，未做 native PDF、Ctrl+P、手機 viewport、iPhone Safari、真實 UI 輸入事件、console 或 WebGL 卸載實測。交由主責 QA 執行。

ProjectSlabNode 現有 schema 沒有 thicknessMm；其 slab transfer 使用已輸入的面荷載，故本輪沒有憑空新增必填厚度。Project 直接無效梁高及渲染已驗；任意腐敗 Project arrays/schema 不是本輪範圍。

本輪不改正小正值尺寸的既有模型下限。例如有效但不足 600 mm 的正板厚仍可能走現有 transfer normalization。低層 `designBeamFlexureHK2013` 等接受有效深度的 primitive helpers、幾何 trace helper、其他缺欄／unsupported geometry，以及材料／鋼筋合法性沒有新閘門。公開完整梁板 solver 及直接 transfer evaluations 已封鎖本輪所列無效總高／總厚。

NaN／Infinity 只在直接呼叫驗；JSON 無法保留這些數字，serialize 為 null 後則按 null 封鎖。有效工程結果只驗原 regression 及還原全精度 equality，沒有新增独立容量手算或代簽。D2 slab 既有限制與 D6 STOP 保持，歷史實案處置及獨立工程覆核未執行。
