# HKStructViz D1：7 → 5 技能遷移對照

盤點基線為 `v0.16.0`，commit `5efa71b9a3e90575374740369bba9a6964091b3f`。建議把 QA 基準併入 `structural-calculation-audit`，把 3D／SVG 規範併入 `hkstructviz-element-layout`。其餘五個技能名稱保留。以下新目的地都是**建議的實際 repo 相對路徑**，本輪沒有建立或修改它們。

本輪只讀取標籤內容、列出引用及比較檔案位元組。沒有執行求解器、測試、基準生成器、安裝、Git commit 或 push。本文中的工程數值是標籤已有參考，沒有新驗算結果。

## 五個檔案逐項對照

| v0.16.0 tracked 檔案 | 建議 canonical 目的地 | 舊文件／CLI 相容安排（建議，尚未實作） |
|---|---|---|
| `skills/structural-qa-benchmark/SKILL.md` | `skills/structural-calculation-audit/references/qa-benchmark-protocol.md` | 由 `skills/structural-calculation-audit/SKILL.md` 納入觸發條件及資源索引。舊 `SKILL.md` 文件 URL 如須保留，可作無 frontmatter 的轉址說明；不可再註冊為第六個 active skill。 |
| `skills/structural-qa-benchmark/references/benchmark-cases.json` | `skills/structural-calculation-audit/references/benchmark-cases.json` | 保留舊 JSON 路徑的唯讀相容副本，加入一致性檢查；JSON 不適合以 Markdown 轉址。保留原 ID、schema、inputs 及 expected，不借遷移重算。 |
| `skills/structural-qa-benchmark/scripts/verify_benchmarks.py` | `skills/structural-calculation-audit/scripts/verify_benchmarks.py` | 舊腳本路徑保留薄 wrapper，轉交 canonical 腳本；維持原有無參數呼叫方式、退出碼及標準輸出語義。明定舊 JSON 副本如何同步，避免兩份生成器各自改檔。 |
| `skills/threejs-engineering-viz/SKILL.md` | `skills/hkstructviz-element-layout/references/engineering-viz-protocol.md` | 由 `skills/hkstructviz-element-layout/SKILL.md` 納入 3D／內力圖觸發及資源索引。舊文件路徑採無 frontmatter 轉址說明，不保留 active skill。 |
| `skills/threejs-engineering-viz/references/viz-tokens-and-conventions.md` | `skills/hkstructviz-element-layout/references/viz-tokens-and-conventions.md` | 舊 Markdown 路徑可保留相對連結轉址，讓舊文件連結繼續開啟。 |

舊目錄為相容用途保留，active skill 數以含有效 `name` frontmatter 的入口計，不以目錄數計。若移除舊 `SKILL.md`，GitHub 舊連結便會失效；這項取捨須在實作時明示。

QA generator 在舊腳本 `:148–150` 使用 `Path(__file__).resolve().parent.parent / "references" / "benchmark-cases.json"` 並直接 `write_text`。它不是唯讀驗證命令。新腳本與 JSON 同置接收技能，才能保留這個相對目錄契約。舊 wrapper 不應把 `__file__` 留在舊目錄而意外寫回另一份資料。

## 真正消費者與文字命中

以下位置均為 `v0.16.0:<repo-relative-path>:line`。全 tracked tree 名稱／檔名掃描只有下列命中；沒有 app、npm script 或 CI 直接 import／read 這兩個技能資源。

| 位置 | 類別 | 遷移處理 |
|---|---|---|
| `README.md:124–125` | 現行文件索引，真實導航連結 | 指向兩個接收技能，技能數由七改五；舊 URL 相容按上表。 |
| `skills/rc-element-refinement/SKILL.md:46,48` | 真實工作流程依賴：按 QA 容差及 3D 標準驗收 | 改為接收技能及具體 reference 路徑，不能只替換文字而漏掉載入資源。 |
| QA `SKILL.md:12,25,31–32` | 真實人工文件／CLI 入口 | 更新相對資源索引；`:25` 已安裝腳本命令須保留相容入口。 |
| QA `scripts/verify_benchmarks.py:148–150` | 真實執行路徑：寫入 JSON | canonical 與相容副本要有單一寫入政策。 |
| Viz `SKILL.md:8,25` | 真實人工資源載入要求 | 更新接收入口索引；內文的新 reference 位置不能誤以移入 `references/` 後仍按舊 skill-root 解讀。 |
| 兩個舊 `SKILL.md:2` | 技能登記名稱 | 合併後不保留舊 active name；描述／触發覆蓋由五個入口承接。 |
| `src/engine/__tests__/beamSolver.test.ts:14` | 註解；`TOL_REL = 0.005` 是實際測試常數 | 名稱是說明，不是檔案依賴。遷移不得改容差值。 |
| 同檔 `:25` | `describe` 測試標題 | 不是 loader／CLI consumer；可保留历史標題。其七個案例有直接寫入的 inputs／expected。 |
| QA 腳本 `:3,6` | docstring 檔名及用途說明 | 不是呼叫者；遷移時保持描述準確。 |
| `README.md:164`、`src/data/changelog.json:95` | 發布歷史內的 viz 名稱 | 保留當時名稱，不作全域替換。 |
| `src/data/changelog.json:207` | 舊版技能同步歷史，當時稱六個 | 保留歷史敘述；不要改成今天的五個。 |

`.github/workflows/deploy.yml:37–38` 的「Run CoP benchmark & unit tests」只是步驟標題，實際執行 `npm run test`。`package.json` 沒有兩個技能的 CLI script。`benchmark-cases.json`／`verify_benchmarks.py`／`viz-tokens-and-conventions.md` 在兩個原技能以外沒有精確檔名命中。

既有接收技能的 `skills/structural-calculation-audit/scripts/run_calculation_audit.ts` 確實讀取 `src/data/workedExamples.snapshot.json`，並按 `AUDIT_REPO_ROOT` 或 cwd import 引擎。`run_mutation_check.py` 用同目錄的 audit 腳本及 `--repo`。兩個既有腳本不用搬，也不是 QA JSON 的消費者。保留這兩個 CLI 契約。

## Tracked 與已安裝副本

以 `${REPO}` 表示專案根；`${INSTALLED_SKILLS}` 表示非 Git 的技能安裝根；`${USER_SKILLS}` 表示使用者技能儲存／發布根（本輪沒有讀取或部署）。本文不列出實際個人安裝路徑。

對每個 tracked `skills/<name>/<suffix>`，比較 `${INSTALLED_SKILLS}/<name>/<suffix>`。兩個待合併技能的 **5/5 檔案逐位元組相同**，無缺檔或额外檔案。擴展至七個專案技能，共 **27/27 tracked 檔案相同**，七個對應安裝目錄均無缺檔或额外檔案。

| 舊技能 | tracked／installed 檔案數 | 結果 |
|---|---:|---|
| `github-release-changelog-sync` | 3／3 | 全部相同 |
| `hk-bd-cop-structural` | 5／5 | 全部相同 |
| `hkstructviz-element-layout` | 3／3 | 全部相同 |
| `rc-element-refinement` | 6／6 | 全部相同 |
| `structural-calculation-audit` | 5／5 | 全部相同 |
| `structural-qa-benchmark` | 3／3 | 全部相同 |
| `threejs-engineering-viz` | 2／2 | 全部相同 |

五個待合併檔案的 tag blob SHA-256，依上表檔案次序：

```text
25853d563e83ecdf76395af575eebb83cdff5340e6083eb28a73a413f4ac5ab5
6c1f99365a1ac69af252795987833c26b743825cd3cf6fbbaf0840cc43101521
917863fef6c13e12c8a9d857c4f6da44eed61fcd3da05320d40b3477004cb460
94942b64e0307ff4406cf5ea9b5671f5827ce06406aaa22ac40040f01387763f
b6d51c23057c4d5cfc12efe1e6f64530807115a1f7b9214c03f2e4cb37c68005
```

安裝副本是另一個發布面。repo 內的轉址或 wrapper 不會自動改動 `${INSTALLED_SKILLS}`。現行已安裝 CLI 可用符號寫作 `python3 ${INSTALLED_SKILLS}/structural-qa-benchmark/scripts/verify_benchmarks.py`；五入口安裝時要另行安排舊 CLI 相容，不能宣稱 Git 遷移已完成安裝遷移。

## 工程基準 canonical inputs：只引用標籤

### 舊 QA JSON：實際七個案例

canonical inputs 在 `skills/structural-qa-benchmark/references/benchmark-cases.json` 的 `cases[id].inputs`；生成器的 `generate_benchmarks()` 同時內嵌一份固定輸入。實際只有四個梁彎曲與三個梁抗剪案例，沒有 Slab／Column／Wall／Stair 案例。腳本 docstring 列出的其他構件是描述範圍，不能算進案例數。

| 完整案例 ID | 輸入定位摘要 |
|---|---|
| `BM-01-C35-SINGLY` | `M_kNm=240, b=300, d=535, d_prime=50, fcu=35, fy=500` |
| `BM-02-C35-DOUBLY` | `M_kNm=480, b=300, d=485, d_prime=55, fcu=35, fy=500` |
| `BM-03-C60-HSC` | `M_kNm=520, b=350, d=585, d_prime=55, fcu=60, fy=500` |
| `BM-04-C80-UHSC` | `M_kNm=600, b=350, d=585, d_prime=55, fcu=80, fy=500` |
| `SH-01-C35-DESIGN-LINKS` | `V_kN=260, bv=300, d=535, As_prov=1520, fcu=35, fyv=500` |
| `SH-02-C60-VR-SCALING` | `V_kN=170, bv=300, d=535, As_prov=1520, fcu=60, fyv=500` |
| `SH-03-C80-VMAX-7MPA` | `V_kN=1200, bv=300, d=535, As_prov=2450, fcu=80, fyv=500` |

**已有參考差異須保留記錄。** `SH-02-C60-VR-SCALING.expected.vc_MPa` 的 tag JSON 是 `0.7259`。同 tag `src/engine/__tests__/beamSolver.test.ts` 對 C60 直接斷言 `0.8309540507111064`，註解說使用 C60、正式上限 80，而非 legacy cap 40。舊 generator 使用 `min(fcu,40)`。本輪不修公式、不生成 JSON，也不把兩者描述為已一致驗證；遷移盤點與工程修正要分開。

### 應用算例及獨立參考集合

| 集合／現有 ID | canonical input 路徑與消費者 |
|---|---|
| 梁 `BM1–BM5`、柱 `CL1–CL5`、板 `SL1–SL5`、牆 `WL1–WL5`、梯 `ST1–ST5`、基礎 `PF1–PF5`，共 30 例 | `src/data/workedExamples.ts` 的各 `*_WORKED_EXAMPLES[].payload`，部分 inputs 由 preset／default 展開。已展開 inputs 在 `src/data/workedExamples.snapshot.json` 的 `examples[id].payload`；由 `scripts/export_worked_examples.ts` 生成，`scripts/verify_worked_examples.py` 及 audit CLI 讀取快照。 |
| 30 例的版本 metadata | tag 快照仍為 `schemaVersion=1.0.0`、`revision=rev-2026.12`、`solverVersion=0.11.0`、`count=30`；不能因 repo tag 為 v0.16.0 就改寫成 v0.16.0 求解結果。 |
| Project 階段 B 傳力 | `src/engine/projectTransferSolver.ts:202` 的 `DEFAULT_PROJECT_BENCHMARK`；快照 `projectBenchmark`，由 exporter 讀取。例子身份為 `S1 → B1/B2 → C1–C4`。 |
| 四個 audit061 路由 `audit-beam / audit-slab / audit-column / audit-wall` | `src/data/audit061/beam.json`、`slab.json`、`column.json`、`wall.json`；前三個用 `.inputs`，牆連 `.bars` 及 `.stationM`。`bootRefinementExample.ts` 為瀏覽器載入，`openRefinementExample.ts` 保留同步相容 API；引擎／presentation tests 也直接讀取。 |
| 其他教學路由 `wall-cantilever / stair-flight` | `src/store/useWallStore.ts` 的 `makeWallExample()`（引用 `DEFAULT_WALL`／`DEFAULT_WALL_BARS`），`src/store/useStairStore.ts` 的 `makeStairExample()`（引用 `DEFAULT_STAIR`，stationRatio `.25`）。與下節兩個教學路由同由 refinement loader 載入。 |
| 樓梯 v0.7.0 獨立案例 | `docs/audits/v0.7.0/stair_reference.py` 固定輸入；`stair_reference_expected.json` 的 `fixed / widthOnly / selfWeightOff / clearPlusDepth / asymmetricBearings / invalidSpan`；`src/engine/__tests__/stairIndependent070.test.ts` 為對照入口。 |
| v0.6.1 歷史工程证據 | `docs/audits/v0.6.1/hand/beam.py`、`column.py`、`slab.py`；四份構件 `.md`，以及既有 `outputs/v0.6.0.json`／`v0.6.1.json`。這些是 tag 帶入的歷史檔案，不是本輪產物。牆另有 `src/engine/__tests__/wallAudit061.reference.py`。 |
| Pilot A／B／C，邊界及 missing-field 檢查 | `skills/structural-calculation-audit/scripts/run_calculation_audit.ts` 從快照抽取案例再覆寫固定 pilot inputs；歷史結果在 `references/v0.11.0-audit-baseline.md`。本輪沒有重跑 pilot 或四個 mutation。 |

### 三個關鍵 refinement 例子

| 例子 | canonical input／參考定位 | tag 已有識別內容 |
|---|---|---|
| 梁 9 m T 梁 `?example=beam-workings&step=uls`；另保留 `?example=beam-area` | `src/store/useBeamStore.ts` 的 `beamExample()`／`loadInitialInputs()`；`skills/rc-element-refinement/references/beam.md`；獨立固定輸入 `skills/rc-element-refinement/scripts/check_examples.py:beam()` | workings 使用 300×750 mm、翼緣厚 160 mm、自重總寬 3300 mm、9 m、extra G=5、Q=3。area 別名用 G=Q=0，flangeWidthMode 也不同，不能混作同一 payload。 |
| 板 `?example=slab-uls`；內部 ID `slab-uls-self-weight-160mm` | `src/data/slabUlsExample.ts:makeSlabUlsExample()`；`skills/rc-element-refinement/references/slab.md`；`check_examples.py:slab()`；`src/engine/__tests__/slabUlsWorkings.test.tsx` | 單向簡支、160 mm、4×6 m、自重 ON、附加 G=2 kPa、Q=3 kPa；手算取 1 m 板帶。 |
| 柱 `?example=column-actions`，`LC-A / S1` | `src/data/columnActionsExample.ts:makeColumnActionsExample()`；`skills/rc-element-refinement/references/column.md`；`check_examples.py:column()`；`src/engine/__tests__/columnActions.test.ts` | 400×600 mm；同截面已分項需求 `N=1000, Mx=-56, My=62`。獨立參考的兩力為 600／400 kN，位置 `(0.05,-0.12)`／`(0.08,0.04)` m；鏡射 x 只反轉 My。不是容量或整柱合規宣告。 |

這三個例子與 30 例庫、七個舊 QA cases 是不同集合，ID 及輸入路徑要分開保留。`check_examples.py` 已有 CLI 文件說明「從 Skill 目錄執行」，本輪只閱讀，沒有產生它的 PASS 輸出。

## 唯讀記錄

來源命令為 `git ls-tree -r v0.16.0`、`git show v0.16.0:<path>`、`git grep ... v0.16.0`，以及 Python 讀檔／SHA-256 比較。所有技術判讀固定在標籤，不使用後續 worktree 檔案作工程基準。

起始工作樹沒有 status 變更。共享工作樹於後段 status 出現 `?? docs/audits/phase-1-d1/`；本輪沒有寫入該目錄或任何 repo／skill 檔案。唯一交付檔為本 `migration-map.md`，位於 repo 以外的指定證據目錄。
