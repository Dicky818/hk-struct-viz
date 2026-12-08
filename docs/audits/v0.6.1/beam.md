# Beam v0.6.1：C60 固定算例審核

## 結論及範圍

只修正 **Beam**。已證實 v0.6.0 把 Table 6.3 的混凝土抗剪強度乘數錯誤限制在 C40；官方 2020 Edition 印刷 p.49／PDF p.63 Note 3 上限為 **80 N/mm²**。固定算例 `vc` 由 **0.711988 → 0.815023 N/mm²**，箍筋由 **T8-200 → T8-225（雙腳）**。荷載、內力、有效深度及抗彎需筋不變。

另以反例修正：75 mm 軟件間距下限不能掩蓋實配不足；腹板壓碎上限須檢核**峰值剪力**，不能只檢核距支座 d 的減低剪力；`v=0.5vc` 不再歸入嚴格 `<0.5vc` 的 nominal 分支。無可行箍筋方案顯示 FAIL、整體結果 FAIL，3D 配筋籠隱藏並提供雙語警示。這不是整套梁設計、全程式或 BD 認證 PASS。

## 一個完整可重開的實際輸入

[匯出快照](../../../src/data/audit061/beam.json)（儲存位置 `src/data/audit061/beam.json`，格式 `{element:"beam", inputs:{…}}`）；所有使用中的參數／工況均已存入，無需由結果反推輸入。由於 SpanCount 型別僅容許2–5，快照保留 `spanCount:2`，但 `supportType:simply-supported` 的實際引擎只計 **1跨4 m**。

- **輸入／案例設定**：矩形 `b=300, h=659, cover=35 mm`；C60，主筋及箍筋500B（`fy=fyv=500 N/mm²`）；受拉φ32、架立φ16、雙腳箍φ8；auto配筋。左鉸右滾，有效跨度 `L=4 m`；支座座標0及4 m，未輸入實際支座寬。軸力0，無重分佈。
- **輸入荷載，非規範樓面預設**：額外 `Gk=80 kN/m`、`Qk=40 kN/m` 向下；計自重；TDL、集中荷載及工況額外荷載均明確為0。只有 LC1 `1.4G+1.6Q` 啟用；顯示 envelope，在本例與LC1相同。
- 矩形翼緣欄位不參與設計／自重；本例未驗證 T/L 梁翼緣、雙筋壓筋未屈服分支或多工況包絡。

## 官方來源及核對界線

實際閱讀 `/tmp/CoP_SUC2013e.pdf`、`/tmp/DIL2011e.pdf` 的抽取頁面，並檢視 `/tmp/cop-amend-202202.txt`、`202306.txt`、`202404.txt` 對應官方修訂 PDF；不把 Skill 當條文。PDF索引從封面開始，Concrete本體偏移+14、DIL本體偏移+4。

| 原始依據 | 印刷頁／PDF頁 | 本輪適用內容 |
|---|---|---|
| [BD Concrete 2013 (2020 Edition), Table 2.1](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=25) | 11／25 | adverse 1.4G+1.6Q |
| [Cl.1.5；Cl.4.2.4.1(a)](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=18) | 4／18；28／42 | d、d′定義；名義保護層包含箍筋；cover-to-centroid減法為幾何推導 |
| [Cl.6.1.2.4(b)–(c), Eq.6.7–6.12](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=61) | 46–47／60–61 | C60 K′=.120，αz=.40，z≤.95d，單筋需筋 |
| [Cl.6.1.2.5(a)–(d), Eq.6.19、Tables6.2–6.3](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=62) | 48–49／62–63 | any-section v上限、vc原式／守衛、vr及最小箍筋、縱向間距≤.75d |
| [Table9.1 Note2](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=150) | 136／150 | 矩形最小受拉筋 .13αmin% bh，αmin=max(40fcu^(2/3)/fy,1) |
| [DIL 2011 (2021 Edition), Appendix A](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/DIL2011e.pdf#page=24) | 20／24 | RC容重24.5 kN/m³ |

[BD官方修訂索引](https://www.bd.gov.hk/en/resources/codes-and-references/codes-and-design-manuals/index.html)：2022修訂有隧道襯砌條文對6.1.2.5(k)的引用，2023有9.9.1.3(b)/Fig.9.6a，2024有6.1.2.1及新增6.9深梁拉壓桿模型。本輪未找到修訂 Table6.3 Notes2–3 的項目；**沒有**因引用2023修訂而聲稱已驗證延性箍筋細節。

## 獨立數值鏈（Python手算，未呼叫被測引擎）

1. **幾何／荷載力學**：`A=300×659/10⁶=.1977 m²`；規範容重乘幾何面積 `sw=24.5×.1977=4.84365 kN/m`；`Gtotal=84.84365`；`w=1.4×84.84365+1.6×40=182.78111 kN/m`。
2. **簡支UDL靜力推導，非CoP编号公式**：`R=wL/2=365.56222 kN`（兩端），`M+=wL²/8=365.56222 kNm`（x=2 m）；總反力731.12444 kN等於wL，負彎矩0。
3. **单層幾何假設**：`d=659−35−8−32/2=600 mm`，`d′=35+8+16/2=51 mm`。此處d=.6 m恰在圖表網格，`Vcrit=R−w×.6=255.893554 kN`。僅為零支座寬／座標模型，非已核實的實體支座面。
4. **規範受彎**：`K=M×10⁶/(300×600²×60)=.05641392284 < K′=.120`，單筋；`z=min[600(.5+√(.25−K/.9)),570]=559.6814026 mm`；`x=(600−z)/.40=100.7964935 mm`。`As,req=M×10⁶/(.87×500×z)=1501.520178 mm²`；`As,min=315.118700 mm²`，控制需筋為1501.520178。auto選2T32=`1608.495439 mm²`，As′req=0。
5. **規範抗剪守衛先行**：ρraw=`100×1608.495439/(300×600)=.893608577`，上限3不控制、表≤.15列慣例亦不控制；尺寸候選 `(400/600)^(1/4)=.903602004`，本模型提供最小箍筋，故Note2下限1控制（**無箍筋下限.67不適用**）；Note3 `fcu,vc=min(60,80)=60`，乘數`(60/25)^(1/3)=1.338865900`。`vc=(.79/1.25)×ρ^(1/3)×1×(60/25)^(1/3)=.81502313195 N/mm²`。有效As須延伸≥d且錨固；本程式不驗證此配筋細節。
6. **規範上限及箍筋**：`vpeak=365.56222×1000/(300×600)=2.030901222 < vmax=min(.8√60,7)=6.196773354 N/mm²`；`vcrit=1.421630856`。`vr=.4(60/40)^(2/3)=.524148279`；`vc+vr=1.339171411 < vcrit`，故 DESIGN_LINKS。`Asv/s≥300(vcrit−vc)/(.87×500)=.4183501542 mm²/mm`，高於最小`.3614815716`。
7. **軟件選筋算法／實配校核**：雙腳φ8 `Asv=2π8²/4=100.5309649 mm²`；原始間距240.3034011 mm；CoP上限`.75d=450 mm`。另有軟件300mm上限、25mm向下取整及75mm下限，並非CoP公式。本例選225mm，實配`.4468042885 mm²/mm`≥所需且≥最小；通過這個局部實配檢查。極高需求下若75mm下限破壞此不等式，新守衛會拒用方案。

## 同一固定輸入：預期／實際 BEFORE／AFTER

BEFORE為改碼前執行v0.6.0所得；不是由新版倒推。下列預期全部取自獨立Python算術。

| 量（單位） | 獨立預期 | 實際v0.6.0 | 實際修正後 | 修正後相對誤差／狀態 |
|---|---:|---:|---:|---|
| sw (kN/m) | 4.843650 | 4.843650 | 4.843650 | <1e−10；不變 |
| w (kN/m) | 182.781110 | 182.781110 | 182.781110 | <1e−10；不變 |
| R各端(kN)／M+(kNm) | 365.562220 | 365.562220 | 365.562220 | <1e−10；不變 |
| d／d′ (mm) | 600／51 | 600／51 | 600／51 | 完全一致 |
| K／K′ | .056413923／.120 | 同左 | 同左 | <1e−10；單筋分支完全一致 |
| z／x (mm) | 559.681403／100.796493 | 同左 | 同左 | <1e−10；不變 |
| As,req／As,prov (mm²) | 1501.520178／1608.495439 | 同左 | 同左 | <1e−10；2T32不變 |
| Vcrit (kN) | 255.893554 | 255.893554 | 255.893554 | <1e−10；不變 |
| vc (N/mm²) | .815023132 | .711988286 | .815023132 | 0；修正，+14.4714%（+.103034846） |
| vr／vmax (N/mm²) | .524148279／6.196773354 | 同左 | 同左 | <1e−10；不變 |
| Asv/s (mm²/mm) | .418350154 | .489408668 | .418350154 | <1e−10；−14.5193%（−.071058514） |
| 箍筋 | T8-225 (2L) | T8-200 (2L) | T8-225 (2L) | 完全一致；+25mm（+12.5%） |
| 分支／引擎整體旗標 | DESIGN_LINKS／未作整體認證 | DESIGN_LINKS／PASS | DESIGN_LINKS／PASS | **引擎旗標，不等於本輪完整PASS** |

數值測試容差 `max(1e−9 絕對誤差, |預期|×1e−10)`，比工程門檻0.5%嚴格；近零以1e−9有單位絕對誤差處理；來源頁、工況、支數及分支完全一致。

## 先後次序與反例

**計算依賴**：幾何d/Ig先建立以供EI及SLS（不能盲目移到內力之後）→自重及特徵荷載→工況作用／包絡→抗彎需筋及實配As→剪力→Table6.3 As/尺寸/強度守衛→vc→峰值壓碎／Table6.2分支→選間距→實配能力守衛→警示及整體旗標。原40上限沒有順序問題，而是表值錯誤；原壓碎判別使用減低v以及未在間距取整後驗實配才是有證據的判別次序缺口。

**追蹤顯示**：舊 `depth→load→axial→K→z/x→As→v→links`；新 `load/actions→depth→axial→K→z/x→As→peak v/critical v→vc guards→links→SLS`。單擊 **`beam.shear.concrete`** 開啟本輪 worked example 核心步驟；箍筋反例用`beam.shear.links`。Formula→actual value→guard candidates→substitution均來自實際引擎共用計算，非畫面另算。`CopSourceRef.pdfPage`已改用官方PDF索引，`sourcePages`仍為印刷頁。

- **只用補充反例揭錯，主快照不變**：主輸入改 `linkDia=6, Qk=200 kN/m`，既有引擎網格剪力585.04148kN。BEFORE `Asv/s_req=1.568404737`、T6-75、overall PASS；AFTER需求1.472070415、實配`.753982237`、`linkProvisionOk=false`、FAIL標籤、overall FAIL。獨立Python亦重算此需求；這個反例**不是**離網格臨界剪力準確性驗證。
- **峰值反例**：b300、d600、C80、As1608.495439、Vcrit200kN、Vmax1400kN。BEFORE只看vcrit1.111111得MIN_LINKS/T10-300；AFTER vpeak7.777778>7得FAIL_WEB_CRUSHING、Asv/s=null、拒用配筋籠。
- **分支守衛**：C40的vc不變；同一截面C80與C100的vc完全相等，證實80上限；v=.5vc→MIN_LINKS；Web crushing失敗仍保持FAIL。

## 執行證據及未驗證範圍

- 可重做：`python3 docs/audits/v0.6.1/hand/beam.py` 是獨立手算；舊新版實際輸出見[重算程序與兩版 JSON](README.md#如何重算--reproduce)。
- Beam targeted Vitest：9檔、115測試通過（包含8個本輪測試）；`npx tsc --noEmit`通過。
- 未驗證：實際支座面／有限支座寬、離網格d剪力、減低剪力適用條件、臨界剪力單獨工況識別、全套SLS、實配Mu模型、鋼筋排布／錨固／截斷、橫向箍腳間距、延性細節、多層有效深度、T/L翼緣、深梁。Table≤.15列的軟件下限慣例保留，未聲稱它是Note2原文的下限公式。
- 3D只加入拒用方案的隱藏守衛，未改座標／顏色／變形模型；未做瀏覽器、手機、列印及WebGL視覺驗收，交父任務作整合核對。
