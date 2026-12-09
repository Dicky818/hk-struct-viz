# D3-TB｜TB-ENV-AB／BA 與 LC-B 停用

**draft only；人工具名覆核 0/3。** 兩個排序均由 `LC-B` 控制上柱底承壓，局部及整體 `FAIL`。只停用 `LC-B` 後，控制工況回到 `LC-A`，軟件局部 `PASS`、整體 `NOT_ASSESSED`。本票按 [repo 單輪驗收表](../../../../skills/rc-element-refinement/templates/refinement-ticket.md) 草擬，未取得工程放行。

## 問題、位置及工程邊界

本輪核對轉換柱底接觸面承壓、同工況柱荷載／分佈荷載／支座反力，以及排序與停用邏輯。梁局部 X 由左支座形心向右，受載柱位於 `x=3.0 m`；下向柱荷載為正，向上支座反力為正。承壓截面為柱底 `900×900 mm²`，不取梁的全截面面積。

D1 browser 的同名 `TB-ENV-AB.hkstruct.json` 使用 300 mm 柱及 500 kN 基本點荷載，並非本次要求的 20,200 kN 案例。本票另存 synthetic JSON，回到原 `transferBeamAndSlab.test.ts:70–131` 的固定工程輸入及 preset；D1 檔案完全不改。支承為 pinned／roller，物理受載跨 6 m。原輸入 `spanCount=2` 與 `[6,6]` 保留；本輪明確按簡支受載跨 trace，不把它解讀成兩跨連續梁。

## 固定版本及可載入輸入

實際讀取 Git HEAD：`e657cf9bc1bba714058313c9f5b15bc4f438aa3e`。D2 起點：`976d9cc43f987ce139d0b2a602d8bd026c7c6341`。本輪 solver／types／store／utils 與 D2 及產品基線 `5efa71b9a3e90575374740369bba9a6964091b3f` 的 Git diff 均為 0 bytes。actual source-tree SHA-256 為 `12ce8bf1f4a75e2bafab7b3a52a51c5be58874831131d81883e7625f71be3a6c`，完整來源清單見 [expectation-seal.json](expectation-seal.json)。

| 實際 solver 檔案 | SHA-256 |
|---|---|
| `src/engine/beamSolver.ts` | `b3bdfa215d2889f2b907bf66cf99860d66234aa473ea7d93059817b77c154db2` |
| `src/engine/transferBeamDesign.ts` | `c036e5e5d74957c7c3e3bb6080951bbb11ff77684e471fd1b3943dc579384c24` |

| 算例 | 可載入 JSON | 完整檔案 SHA-256 |
|---|---|---|
| AB 基準 | [TB-ENV-AB](fixtures/TB-ENV-AB.hkstruct.json) | `9c78fda95fb4659481ddb55e6356ec7eadafeceed948826cb42ea74ead4defb0` |
| 只交換排序 | [TB-ENV-BA](fixtures/TB-ENV-BA.hkstruct.json) | `f990a2cf8486c7a2ad95a544234ff10677f1717cdf35f611405bece983df3ccb` |
| 只停用 LC-B | [TB-ENV-B-disabled](fixtures/TB-ENV-B-disabled.hkstruct.json) | `120bdc3ddd7b16becf3e36a991f1d94654489d61ef5a165653057437e907ead3` |

三檔均為 `app=HKStructViz`、`schemaVersion=2.0.0`、`element=beam`，有完整 `inputs`。Node 執行真實 `importElementJsonPayload`，經 `migrateAndValidateBeamInputs` 及 beam store；所有輸入欄位與原 fixture 吻合。此為匯入整合證據，不是 browser／存檔／A4 證據。

梁 `b=1000 mm`、`h=2600 mm`、cover 50 mm、T40 主筋、T16 links，C50／500B。底筋 12T40；腰筋 T20@200。characteristic 線荷載為自重加 `gkExtra=25 kN/m`，`qk=15 kN/m`；點荷載 `Gk=3200 kN`、`Qk=1000 kN`。`LC-A`：γG=1.4、γQ=1.6、extra point=0。`LC-B`：γG=γQ=1、extra point=16000 kN，這是本 synthetic 工況指定的設計作用，不再次乘分項系數。

## 條文及方法來源

基準：《Code of Practice for Structural Use of Concrete 2013 (2020 Edition)》，連 2022-02、2023-06、2024-04 修訂。定位依 [D2 原文雙頁碼](../../../../skills/hk-bd-cop-structural/references/d2-transfer-locators.md)，並於本輪讀取相同官方 PDF 本地副本；[來源檔案哈希及短摘核對](README.md#原文定位與未核實資料)。

| 步驟 | 來源與條文 | 印刷／PDF 頁 | 適用條件 |
|---|---|---|---|
| 一般 ULS 分項組合 | 混凝土守則 Cl.2.3.2.1、Table 2.1 | 11／25 | LC-A；LC-B 為另設 synthetic coexistent 設計工況 |
| 不拼湊作用 | Cl.5.1.3.3 | 36／50 | 每個工況的 P、w、R 配對 |
| RC 自重密度 | 《Dead and Imposed Loads 2011 (2021 Edition)》Appendix A | 20／24 | RC 24.5 kN/m³；非土密度 |
| C-C-C 節點上限 | 2024-04 修訂 Cl.6.9.3.2、Eq.6.75 | -8-／8（修訂 PDF） | m=1；節點分類須合乎實際幾何 |
| 柱底接觸承壓 | 修訂 Cl.6.9.3.3、Eq.6.79 | -9-／9（修訂 PDF） | bedded、按兩承壓面較弱混凝土；本例兩側 C50、m=1 假設 |
| 壓拉桿及錨固範圍 | 修訂 Cl.6.9.2、Fig.6.21；Cl.6.9.3.4(b)–(c)、Fig.6.25 | -6-／6；-10-至-11-／10–11 | 試定模型不能證明節點尺寸或全錨固 |
| 整體轉換要求 | Cl.5.5，尤其(g) | 43／57 | 未做整棟側移及完整傳力／詳圖 |

P/A、簡支跨靜力反力及均佈荷載跨中彎矩為獨立力學推導，沒有替它們捏造 CoP 式號。`m=1` 不計額外 confinement credit。若真實接觸屬 dry bearing，上限應按 Eq.6.78，不能沿用本票 20 MPa。

## 先封存獨立預期及允差

[freeze-independent.py](freeze-independent.py) 不 import 產品函數。先在 **2026-12-09 15:53:10 HKT** 產生九個完整輸入與 [expected.json](expected.json)，才在 **15:54:16 HKT** 執行原 solver。

預期檔 SHA-256：`35dd38b638448dd9306a3e8e76fdfeb064049ce423f666329bffccc9524f4669`。規範化摘要 SHA-256：`80aeec18d079049923d054342f8c3b9b501a728e0c11fc0965e1782e1b68d0d2`。摘要方法：UTF-8 JSON，key 排序，`ensure_ascii=False`，separators `(',', ':')`，不附 trailing newline。三票共用封存包，不把 solver raw output 當預期。

力允差 ±0.0001 kN；線荷載 ±0.0001 kN/m；承壓 ±1e-8 MPa；DCR ±1e-9。工況 ID、啟用集合、局部／整體狀態完全吻合；允差不移動 `r≤1` 門檻。

## 公式與逐步代入

特徵自重 `wSW=24.5×(1000/1000)×(2600/1000)=63.7 kN/m`，只計一次。設計線荷載 `wd=γG(63.7+25)+γQ×15`。設計柱荷載 `Pd=γG×3200+γQ×1000+extraPoint`。

| 同工況量／作用位置 | LC-A 獨立值 | LC-B 獨立值 | 公式及單位 |
|---|---:|---:|---|
| Pd，x=3 m 向下 | 6080 | 20200 | kN |
| wd，整條 6 m 跨向下 | 148.18 | 103.7 | kN/m |
| 左／右支座向上 R | 3484.54／3484.54 | 10411.1／10411.1 | `P/2+w×6/2` kN |
| 跨中正彎 M | 9786.81 | 30766.65 | `P×6/4+w×6²/8` kN·m；此為獨立靜力錨點，主對照測 P、w、R |
| 柱底 σ | 7.506172839506172 | 24.938271604938272 | `Pd×1000/(900×900)` N/mm²=MPa |
| 接觸承壓 DCR | 0.3753086419753086 | 1.2469135802469136 | σ／20，— |

上限候選：`fce,CCC=0.45×1×50=22.5 MPa`；`fcb,bedded=0.40×1×50=20.0 MPa`。接觸承壓採較小值 20 MPa，不能只拿 CCC 22.5 MPa 當接觸上限。LC-B 的承壓原始值大於上限；兩個排序均須 FAIL。顯示可取 24.94 MPa，判斷保留未取整數。

只停用 LC-B 後只剩 LC-A。承壓通過；軟件試定 STM 的局部狀態按固定基準預期為 PASS。該局部 gate 還包含壓桿、拉桿面積、腰筋比例、角度及剪應力上限；本票的核心獨立封存鏈為承壓及同工況力平衡，沒有把該局部 gate 視作全套 BD 設計簽核。

## 原 solver 對照及驗收操作

[solver-comparison.json](solver-comparison.json) 記錄未取整 raw results、逐欄 expected／actual／delta 和對應 steps。AB 64/64，BA 65/65，disabled 59/59；包括匯入欄位，並非 188 條獨立守則。188/188 均吻合封存值。R 的浮點差約 1e-12 kN；其餘核心承壓值及控制身份完全吻合。

Given AB → When 只交換排序 → Then 承壓仍為 LC-B／24.938271604938272 MPa／局部 FAIL／整體 FAIL。Given AB → When 只停用 LC-B → Then `caseResults` 只含 LC-A，Pd=6080 kN，承壓控制 LC-A，局部 PASS、整體 NOT_ASSESSED。不得把 LC-A 的 wd 與 LC-B 的 Pd 或 R 拼接。

真實 browser 改數→重算→儲存→重開→原生 A4，以及同截面圖表／3D、手機，均未執行。本票沒有模擬 UI 截圖或代簽。D5 需核對 `beam.transfer.stm_strut_nodes` 內「同工況上層轉換柱承壓」那一行，不能只在 PDF 全文搜到 LC-B。

## 差異、限制及下一輪

核心數值／排序／停用差異 0。D1 同名輸入不同已明確分開，不改歷史資料。原 composite `stm_strut_nodes` step 以修訂 PDF p.7 起引，但承壓 Eq.6.79 實在 p.9；本票逐式補齊，產品 provenance 細分仍待另案處理，見 [D3-PROV-01](README.md#差異及跟進)。

工程限制維持：試定 z、壓桿寬度、節點面平衡、錨固及雙面雙向詳圖、較弱側混凝土、整棟轉換側移均未具名覆核。`calculationImpact=none`：本輪只新增驗收文件／獨立腳本及範本，不改 solver 或歷史設計值。既有 `D2-SLAB-01` 使用限制另案保留。

## 具名覆核及放行

| 角色 | 姓名 | 相同輸入獨立重算證據／日期 | 簽核 |
|---|---|---|---|
| 工程負責人 | 未指定 | 未提供 | 未簽 |
| 獨立工程覆核者 | 未指定 | 未提供 | 未簽 |
| QA／發布負責人 | 未指定 | 未提供 | 未簽 |

草擬及自動證據準備：Manus AI。人工簽核 **0/3**；本票供 D4／D5 準備，不達正式 D3 出場條件。
