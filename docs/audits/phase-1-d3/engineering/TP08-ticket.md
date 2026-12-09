# D3-TP｜TP08-opening／off 與 TP04-overlap

**draft only；人工具名覆核 0/3。** 獨立徑向幾何扣減為 `1651.3333333333333 mm`，與原 solver 吻合。它是無效長度，不是扣減後總周長。關閉孔洞後扣減為零，gross perimeter 不變。TP04 的相鄰受載區重疊必須為 `NOT_ASSESSED`，不以 Fig.6.15 當重疊算法。本票按 [repo 單輪驗收表](../../../../skills/rc-element-refinement/templates/refinement-ticket.md) 草擬。

## 問題、位置及工程邊界

核對下柱頂附近、板頂受拉的 1.5d 沖切周長及單孔投影。TP08 用下柱形心 `O=(0,0)`，X 向右、Y 向上；平面座標全部為 mm。下柱 `1200×1200`，孔洞形心 `(2200,0)`，寬 `800×800`。板 `8400×8400`、厚 2200 mm、cover 50 mm、上下兩層 T32@150、C50／500B。這個 d 為板頂兩方向鋼筋形心的平均有效高度，不是板總厚度。

TP04 改用整塊板平面座標，左下自由邊交點為 `(0,0)`。這個原點與 TP08 的下柱形心原點不同，不能把兩者座標直接混用。上柱面荷載及下柱反力、板頂／底受拉周長分開記錄。本票不驗證整棟傳力、轉換板配筋詳圖或所有沖切承載力。

## 固定版本及可載入輸入

actual Git HEAD `e657cf9bc1bba714058313c9f5b15bc4f438aa3e`；D2 `976d9cc43f987ce139d0b2a602d8bd026c7c6341`；產品基線 `5efa71b9a3e90575374740369bba9a6964091b3f`。所讀 solver／types／store／utils 與兩基線均無差異。source-tree SHA-256：`12ce8bf1f4a75e2bafab7b3a52a51c5be58874831131d81883e7625f71be3a6c`。

| solver 檔案 | SHA-256 |
|---|---|
| `src/engine/slabSolver.ts` | `db4c18b84d9e0c31e75fa503ce7a13f8df2020fb4416d8f4242834ae2e6c2c38` |
| `src/engine/transferSlabDesign.ts` | `6982082b8cf1505d8e8d8d58e8872c6e306f58b5a1744a38a6e7700fa352a275` |

| 算例 | 可載入 JSON | 完整檔案 SHA-256 |
|---|---|---|
| 單孔基準 | [TP08-opening](fixtures/TP08-opening.hkstruct.json) | `3dea0bf3a8eee3ff7a88316584d6a1f336613c61546382c5c5779f68f76831a9` |
| 只關閉孔洞 | [TP08-off](fixtures/TP08-off.hkstruct.json) | `8cc5e8fc162ec2e50fe49477e71f843fbeea1fc2760189f38146713b88260e2b` |
| 角柱受載區重疊對照 | [TP04-overlap](fixtures/TP04-overlap.hkstruct.json) | `fd5f9db9b0bf4752d68ff28e8465303cf5a833007fb3e6ed012f9de8ad75fadb` |

均為 schema 2.0.0、`element=slab`、`inputs.slabType=transfer-slab`。TP08 及 TP04 的工程欄位原樣來自 D1 browser fixtures；只移除舊 audit commit 描述，明標本輪 synthetic。TP08-off 只改 `hasOpening=false`，仍保留孔洞幾何。TP04 為原有獨立對照案例，不稱為只改孔洞開關的變體。真實 Node import router 及 slab store 成功，逐欄吻合；browser 未執行。

## 條文及方法來源

《Code of Practice for Structural Use of Concrete 2013 (2020 Edition)》，連 2022-02、2023-06、2024-04 修訂。[D2 原文定位](../../../../skills/hk-bd-cop-structural/references/d2-transfer-locators.md) 及本輪官方 PDF 指定頁核對如下。

| 項目 | 條文／圖／式 | 印刷／PDF 頁 | 適用條件 |
|---|---|---|---|
| 第一沖切周長 | Cl.6.1.5.7(f) | 74／88 | 由受載區面外量 1.5d |
| 孔洞影響 | Cl.6.1.5.7(g) | 75／89 | 孔洞距受載區邊緣嚴格 `<6d` |
| 徑向投影圖 | Fig.6.14 | 76／90 | 起點為受載區形心；排除徑向投影內的周長 |
| 單孔小孔例外 | Cl.6.1.5.7(g) | 75／89 | 單孔、鄰柱、最大寬度嚴格 `<min(column side/4, slab depth/2)`；此處 depth 為總厚度 |
| 自由邊候選 | Cl.6.1.5.7(h)、Fig.6.15 | 75／89；76／90 | 取圖示兩候選有效周長的較短者；自由邊本身不受剪 |
| 彎矩傳遞需求 | Cl.6.1.5.6(b) Eq.6.40；(c) Eq.6.41 | 72／86；73／87 | 需求修正，非孔洞投影或重疊算法 |
| 沖切應力 | Cl.6.1.5.7(b)–(c)、Eq.6.42／6.43 | 73／87 | 分開 column face 與 outer perimeter |
| 整體轉換要求 | Cl.5.5 | 43／57 | 未做完整 global 傳力／側移及詳圖 |

徑向線與矩形邊交點是本票幾何推導，CoP 沒有提供任意 polygon clipping 程式。上／下柱受載區重疊沒有獲核實的 BD 通用合併公式／頁碼，明標「未核實／額外模型」。Fig.6.15 不能填補該項。官方 Fig.6.12 的式號箭嘴與旁邊正文不一致，沿用 D2 登記，按正文 Eq.6.40／6.41，不改寫原文。

## 先封存獨立預期及允差

[freeze-independent.py](freeze-independent.py) 用單孔的閉式徑向幾何，沒有呼叫產品 segment-clipping function。15:53:10 HKT 封存 [expected.json](expected.json)，15:54:16 HKT 才跑 solver。

expected SHA-256 `35dd38b638448dd9306a3e8e76fdfeb064049ce423f666329bffccc9524f4669`；規範化摘要 SHA-256 `80aeec18d079049923d054342f8c3b9b501a728e0c11fc0965e1782e1b68d0d2`。摘要為 UTF-8 sorted-key JSON、separators `(',', ':')`、不附 newline，詳見 [seal](expectation-seal.json)。幾何允差 ±1e-6 mm；離散判定完全相同。數值允差不改 `<6d` 或局部 PASS/FAIL 門檻。

## 重畫孔洞投影及逐步代入

[獨立座標圖](TP08-TP04-geometry.svg) 由 [draw-geometry.py](draw-geometry.py) 依 frozen input／expected 重畫，沒有使用產品 3D 或 SVG。左圖保留孔洞、形心射線及 1.5d 周長的相同比例；右圖另用板全局座標顯示 TP04 重疊。

X 向頂筋兩層形心距頂面 `50+16=66 mm` 及 `66+(32+50)=148 mm`。平均 107 mm，故 `dx=2200−107=2093 mm`。Y 向對應層形心距頂面為 98、180 mm，平均139 mm，故 `dy=2061 mm`。`d=(2093+2061)/2=2077 mm`。

孔洞近邊 `x=2200−800/2=1800 mm`；下柱近面 `x=1200/2=600 mm`。最近邊對邊距離為 `1800−600=1200 mm`，小於 `6d=12462 mm`。孔洞最寬800 mm，大於小孔例外的300 mm，必須處理。本例不靠小孔例外，故未受該例外實作的邊界差異影響。

未扣減周長每邊長 `1200+3×2077=7431 mm`；右邊位置 `x=600+1.5×2077=3715.5 mm`。形心射線由 O 穿過孔洞近角 `(1800,±400)`，兩極限斜率為 `±400/1800=±2/9`。與右邊相交於 `(3715.5,±825.6666666666666)`。上下及左邊沒有落在這個正 X 射線扇形內的段。

`Δu=2×3715.5×400/1800=1651.3333333333333 mm`。`uGross=4×7431=29724 mm`。`uEff=uGross−Δu=28072.666666666668 mm`。關閉孔洞只令 `Δu=0`、`uEff=29724 mm`；材料、d 及 `uGross` 均不變。D1 的1651.333 mm僅在獨立結果封存後才作歷史對照。

## TP04 重疊對照及作用範圍

角部下柱受載面為 `[0,1200]×[0,1200]`。中心上柱為 `[3750,4650]×[3750,4650]`。下柱 1.5d 區為 `[0,4315.5]²`，與上柱受載面交集為 `[3750,4315.5]²`；兩方向均有正長交集。上柱 1.5d 區為 `[634.5,7765.5]²`，亦切入下柱受載面。此為獨立 rectangle-intersection 判斷，不是「自由邊縮短周長」推導。

原角部開放剪力周長試算：`u0=1200+1200=2400 mm`，`u1Gross=2400+3×2077=8631 mm`。此數字是軟件角部候選幾何的核對錨點；相鄰受載區使單柱自由體失效，所以即使印出8631 mm，upper／lower punching 仍須各為 NOT_ASSESSED。對實際自由邊設计，仍須按 Fig.6.15 核對兩候選，不能把此數字當一般角柱合規答案。

## 原 solver 對照及驗收操作

| 項目 | 獨立預期 | 原 solver 實際 | 單位／狀態 |
|---|---:|---:|---|
| TP08 dTop | 2077 | 2077 | mm |
| TP08 opening deduct | 1651.3333333333333 | 1651.3333333333337 | mm；差值+4.547473508864641e-13 |
| TP08 uGross | 29724 | 29724 | mm |
| TP08 uEff | 28072.666666666668 | 28072.666666666668 | mm；差值0 |
| TP08-off deduct／uEff | 0／29724 | 0／29724 | mm |
| TP04 overlap | true | true | 完全相同 |
| TP04 upper／lower／overall | NOT_ASSESSED | NOT_ASSESSED | 完全相同 |

逐欄原始值及差值見 [solver-comparison.json](solver-comparison.json)：TP08 66/66、off 67/67、TP04 65/65，包括 import 欄位，合共198/198。TP08／off 局部 PASS，整體 NOT_ASSESSED；TP04 局部及整體 NOT_ASSESSED。這些 gate 不是全套承載力與配筋的獨立工程認證。

Given TP08 → When 只關閉 `hasOpening` → Then 扣減歸零、gross不變。Given TP04 → When 下柱1.5d區與上柱面相交 → Then 不得回報單柱沖切 PASS。browser 及原生 A4 未做；D5 要核對 `slab.transfer.dual_punching` 中**下柱那一行**的 opening deduction、uGross及uEff，並核對 TP04 的該行 NOT_ASSESSED，不靠全文關鍵字。

## 差異、限制及下一輪

本輪固定開孔數值差異0。另有 `D3-TP-EXCEPTION-01`：產品 `transferSlabDesign.ts:212–216` 使用 `maxOpenDim<=min(cx/4,cy/4,dAvg/2)`。原文是 strict `<`、slab depth／2，且限單孔鄰柱。這是來源／適用守衛差異，未以800 mm大孔的吻合結果關閉；須另外設定相等、小厚板、非鄰柱反例並具名覆核。

`D3-PROV-01`：產品 composite punching step 起引 PDF p.87，沒有逐步提供 Fig.6.14 p.90／Cl.(g)p.89。本票補齊定位，產品未改。相鄰受載區合併、自由邊候選、實配頂筋有效性及錨固、整體模型均待覆核。`calculationImpact=none`；既有 `D2-SLAB-01` 不因本輪 TP 抗剪實作不同而獲放行。

## 具名覆核及放行

| 角色 | 姓名 | 相同輸入獨立重算證據／日期 | 簽核 |
|---|---|---|---|
| 工程負責人 | 未指定 | 未提供 | 未簽 |
| 獨立工程覆核者 | 未指定 | 未提供 | 未簽 |
| QA／發布負責人 | 未指定 | 未提供 | 未簽 |

草擬及自動證據準備：Manus AI。人工簽核 **0/3**；供 D4／D5 準備，未達正式 D3 出場。
