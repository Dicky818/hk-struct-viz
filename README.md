# HKStructViz — 香港屋宇署 CoP 互動式 3D 結構分析與設計平台

<!-- AUTO-VERSION-START -->
![Version](https://img.shields.io/badge/version-v0.5.2-2563EB?style=flat-square) ![Updated](https://img.shields.io/badge/updated-2026--12--08-0F766E?style=flat-square)
<!-- AUTO-VERSION-END -->

> **Live Demo (GitHub Pages)**：https://dicky818.github.io/hk-struct-viz/  
> **架構特色**：100% 純前端靜態 SPA（零 Supabase／零獨立後端），所有結構計算、3D 模型渲染、內力圖及屋宇署 CoP 公式溯源均於瀏覽器即時執行。

---

## 核心功能

- **滑桿＋直接數字輸入（保留小數後兩位）與原生繁中英對照介面**：所有幾何、荷載與配筋參數皆支援即時滑動與精確數值輸入，全站直接採繁體中文＋英文專業術語對照顯示（無需切換）。
- **梁（Beam）翼緣截面、獨立支座、不等跨連續梁與多工況包絡（`v0.5.0`）**：支援**矩形／T 形梁／L 形梁**（Cl. 5.2.1.2 Eq. 5.1–5.3 有效翼緣寬度與 Cl. 6.1.2.4(d) Eq. 6.17–6.18）、**左右兩端獨立支座（Fixed / Pinned / Roller / Free）**、**2 至 5 跨等跨／不等跨連續梁（直接剛度法 DSM）**、**多荷載工況包絡（Multi-Load-Case Envelope，含棋盤活載分佈）**、UDL／TDL／可移動集中荷載及香港屋宇署標準混凝土容重 **24.5 kN/m³**（CoP DIL 2011 Appendix A）。
- **HKCP-2020 完整鋼筋規格與 $A_{s,\text{prov}}$ 實配校核**：提供 CS2:2012 全系列 **10 種標準鋼筋直徑（6–50 mm）**、主筋與**剪力箍筋獨立鋼材級別（Grade 250 / 500B / 500C）**，以及自動／手動實配面積 $A_{s,\text{prov}}$ 聯動校核（影響 $M_u$、抗剪 $v_c$ 與撓度 $f_s$）。
- **柱（Column）HKCP-2020 軸壓與雙向彎矩互動圖（`v0.3.0`）**：同時支援**矩形／正方形柱**（$n_x \times n_y$ 配筋＋四角加大筋）與**圓形柱**（Eq. 6.58a–c 圓柱抗剪＋螺旋／圓形箍筋），提供 **2D $N\text{–}M$ 互動曲線**、**定軸力 $N$ 之 $M_x\text{–}M_y$ 雙向切面（數值應變相容分析；對稱矩形柱另比較 Table 6.14 簡化法）**、**3D $N\text{–}M_x\text{–}M_y$ 破壞曲面**、**多荷載工況包絡（Multi-Load-Case Envelope）**、長細柱 $P\text{–}\Delta$（$M_{\text{add}}$ 與 $K$ 迭代）及 Cl. 9.9.2 / 2024 年 4 月修訂延性臨界區檢核。
- **樓板（Slab）四大結構系統與沖切／裂縫全檢核（`v0.4.0`）**：同步支援**單向板（Table 6.4／Cl. 9.4 懸臂）**、**雙向板（Table 6.5–6.7 九大約束工況與角部抗扭）**、**無梁樓蓋（Flat Slab Cl. 6.1.5、Drop Panel、Column Head、Table 6.10 柱／跨中帶、Eq. 6.39 邊柱傳彎與 Eq. 6.40–6.45 多圈沖切抗剪＋Fig. 6.14 MEP 開孔徑向扣減）**及**井字／密肋板（Waffle / Ribbed Cl. 6.1.4、3D 空腔肋格、Solid Head 沖切與 Eq. 6.36 肋剪力）**，並內建統一 SLS 跨高比（Table 7.3–7.5）與 Eq. 7.1–7.2 直接裂縫寬度曲線。
- **即時 3D 結構視口（Three.js / React Three Fiber）**：支援 `3D 鋼筋籠`（GPU `InstancedMesh` 箍筋間距聯動）、`放大變形`、`應力雲圖`、`中性軸平面` 及 UDL／TDL／可移動集中荷載 3D 箭頭群。
- **同步內力圖表（BMD / SFD / AFD）**：滑鼠懸停於彎矩圖、剪力圖或軸力圖任一點時，3D 視口同步移動青色剖面游標並顯示局部 $M(x), V(x), N(x), \delta(x)$。
- **香港屋宇署 CoP 公式溯源抽屜**：逐行以 KaTeX 呈現標準公式與當前滑桿代入數值，精確標註所屬《作業守則》版本、條文編號、公式編號、附表及官方 PDF 頁碼：
  - *Code of Practice for Structural Use of Concrete 2013 (2020 Edition)*（含 2022 年 2 月、2023 年 6 月及 2024 年 4 月修訂）
  - *Code of Practice for Dead and Imposed Loads 2011 (2021 Edition)*
  - *Code of Practice on Wind Effects in Hong Kong 2019*（含 2023 年 12 月修訂，後續構件整合）
- **內建版本號與歷代更新總結**：網頁頂部固定顯示當前版本徽章，點擊可查閱每次發布的新增、優化、修正與移除項目。
- **無資料庫本地存取與計算書匯出**：支援 LocalStorage 自動暫存、`.hkstruct.json` 匯出／匯入、URL Hash 參數分享連結及 A4 屋宇署計算紙列印排版。

### 梁自重面積 / Beam self-weight area

[開啟 0.705 m² 手算例及 ULS 卡 · Open the worked example](https://dicky818.github.io/hk-struct-viz/?example=beam-area)。自重翼緣總寬（包括梁肋）是分配給本梁的混凝土板帶，不是兩側伸出量，也不等同於抗彎有效寬度。矩形梁取 `bw × h`；T/L 梁把截面分成翼緣以下的梁肋及全寬翼緣，交疊部分不重複計。

例：`0.300 × (0.750 − 0.160) + 3.300 × 0.160 = 0.177 + 0.528 = 0.705 m²`，未分項自重 `0.705 × 24.5 = 17.2725 kN/m`。若改為 `2.700 m` 寬，則為 `0.609 m²` 及 `14.9205 kN/m`。只有當翼緣板帶的自重未計入其他荷載時，才可把整條板帶計入此梁。[DIL Cl. 2.2.1.1，書 p.2](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/DIL2011e.pdf#page=6) 規定按設計／已知尺寸及材料密度計算；[Appendix A，p.20](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/DIL2011e.pdf#page=24) 列 RC 容重。設計用有效寬度另見 [Concrete Cl. 5.2.1.2(a)，p.37](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=51)。

### 柱驗算：如何核對原文 / Reading a column check

- **自由端 Free end**：按 [Table 6.12（印刷 p.77／PDF 91）](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=91)，頂端可平移亦可轉動。無支撐柱頂 4、底 1 才有表列 β = 2.2；不得把破折號當數值。[Eq. 6.47（p.78）](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=92) 另限制自由端柱的淨高。
- **三維應變相容 Strain compatibility**：[Cl. 6.2.1.4(a)、(d)（p.83）](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=97) 指向 [Cl. 6.1.2.4(a) 的截面假設（p.46）](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=60)。三維曲面與使用率是程式數值結果，不是 p.83 的編號公式。Eq. 6.57–6.58 與 Table 6.14 屬對稱配筋矩形柱的另一種簡化法。
- **矩形柱抗剪 Rectangular shear**：[Cl. 6.1.2.5(k) Eq. 6.22（p.51）](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=65) 的軸力修正以壓為正、拉為負，Vh/M 不得大於 1。受壓矩形柱的免檢條件另見 [Cl. 6.2.1.4(e)(ii)（p.84）](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=98)。
  在活動工況啟用「附加同截面抗剪」並確認同一位置及 ULS 組合的五個作用力，即可查看兩方向的實際代入。未提供配對內力的包絡不取有利軸壓增強；額外截面不能取代包絡。
- **狀態圖例 Status key**：PASS = 該項符合判據；INFO = 資料，非合格判定；WARN = 需工程師覆核；FAIL = 未通過該項檢核。單項狀態不是整體設計認可。

**本版抗剪驗算範圍**：Table 6.3 的強度上限與深度因子修正只套用於矩形柱。圓柱及樓板的舊共用抗剪函式與 p.49 註 2–3 尚有差異；在另外覆核前，不宜以這些構件的 `PASS` 作抗剪設計依據。

三維截面模型的材料假設、迭代、測試及限制見 [Column interaction model notes](COLUMN_INTERACTION_MODEL_AUDIT.md)。以上數值模型及測試均不代替註冊結構工程師審核。

## 構件模組開發進度

| 構件模組 | 狀態 | 對應屋宇署 CoP 核心條文 |
| :--- | :--- | :--- |
| **Beam（梁）** | 已上線 (`v0.5.0`) | Cl. 5.2.1.2 (Eq. 5.1–5.3), Cl. 6.1.2 (Eq. 6.1–6.19, Table 6.1–6.3), Cl. 7.3.4 (Table 7.3–7.5), Table 9.1, CoP DIL App. A (24.5 kN/m³) |
| **Column（柱）** | 已更新 (`v0.5.1`) | Cl. 6.2.1 (Eq. 6.46–6.58c, Table 6.11–6.14), Cl. 9.5 & 9.9.2 (incl. Apr 2024 Amend.) |
| **Slab（樓板）** | 已上線 (`v0.4.0`) | Cl. 6.1.3–6.1.5 (Table 6.4–6.10, Eq. 6.24–6.45, Fig. 6.14), Cl. 7.2–7.3, Cl. 9.3–9.4 |
| **Wall（結構牆／剪力牆）** | 規劃中 (`v0.6.0`) | Cl. 6.2.2 (Eq. 6.59, Table 6.15), Cl. 5.4, Cl. 9.6 |
| **Staircase（樓梯）** | 規劃中 (`v0.7.0`) | Cl. 6.6 (Eq. 6.70, Cl. 6.6.2.1), CoP DIL 2011 Table 3.2 |

## 最新版本更新總結（Recent Changelog）

<!-- AUTO-CHANGELOG-START -->
### v0.5.2 (2026-12-08) `CoP 計算變動`
> 梁自重：逐步顯示混凝土面積，區分自重分攤寬度與設計有效寬度。 Beam self-weight now has its own flange width and a worked area trace.

- **新增 (Added)**：ULS 荷載卡及列印頁顯示梁肋與翼緣面積、單位轉換、未分項自重和是否計入。 ULS and print show the non-overlapping areas and their load contribution.；手算示例 ?example=beam-area：0.300(0.750−0.160)+3.300×0.160=0.705 m²。 Worked example with independent load and design widths.
- **優化與更新 (Changed)**：矩形梁維持 b×h；T/L 梁可輸入含肋的總自重寬。舊資料未指定時標示暫用有效寬度，需核實翼緣荷載分攤。 Existing projects retain an explicit provisional width assumption.
- **錯誤修正 (Fixed)**：自重不再必須跟隨抗彎有效寬度，亦不會因輸入較闊荷載板帶而提升設計截面抗力。 Loading width does not enlarge the design section.

### v0.5.1 (2026-12-08) `CoP 計算變動`
> 柱端條件與計算溯源修訂 · Column free end, axial shear and numerical-method provenance.

- **新增 (Added)**：柱頂 Condition 4 自由端：Table 6.12 只列無支撐（unbraced）柱頂 4／底 1，β = 2.2；另核對 Eq. 6.47 淨高限制。 Top free-end check with tabulated applicability limits.；溯源抽屜與列印頁加入 PASS、INFO、WARN、FAIL 繁中英圖例；已核對的柱條文提供屋宇署 PDF 原文連結。 Bilingual status key and direct links to verified code pages.；各矩形柱工況可另輸入並確認同截面的 N、Mx、My、Vx、Vy，直接檢核 Eq. 6.22；附加檢核不替代原包絡。 Optional station-specific shear check, in addition to the existing envelope.
- **優化與更新 (Changed)**：雙向應變相容分析標為數值截面模型，另列對稱矩形柱的規範簡化法。 Distinguish the numerical interaction model from the rectangular simplified check.；數值模型改回傳已達軸力平衡的迭代點；圓柱依實際離散鋼筋方向計算，不再複製另一方向的曲線。 Return the evaluated convergence point; calculate circular bending directions separately.；矩形柱分別檢核兩個方向，按 Table 6.3（p.49）修正混凝土等級與有效深度因子，並獨立檢核剪壓上限。未能確認同截面內力的包絡，不採用有利軸壓修正。 Check both shear planes; never claim favourable axial credit from unpaired envelope actions.；圓柱及樓板保留原有抗剪算值；畫面與列印提示其舊版 Table 6.3 因子須另行覆核。 Legacy circular-column and slab shear results are flagged for review.
- **錯誤修正 (Fixed)**：矩形柱抗剪顯示 Cl. 6.1.2.5(k) Eq. 6.22（書頁 51）的軸力修正、Vh/M 上限及 Cl. 6.2.1.4(e)(ii)（書頁 84）的受壓豁免條件。 Show signed axial correction, cap and separate exemption.
- **移除／剷除 (Removed)**：移除「Exact」及書頁 83 直接載有三維使用率公式的誤導標示。 Removed misleading exactness / direct-equation attribution.

### v0.5.0 (2026-12-08) `CoP 計算變動`
> 梁（Beam）模組重大結構升級與全站繁中英對照改版：全面支援翼緣梁（T-Beam / L-Beam，Cl. 5.2.1.2 Eq. 5.1–5.3 與 Cl. 6.1.2.4(d) Eq. 6.17–6.18）、多荷載工況包絡（Multi-Load-Case Envelope）、連續梁等跨／不等跨（2–5 Spans）、左右兩端獨立支座（Fixed / Pinned / Roller / Free）、更新鋼筋混凝土容重至香港屋宇署標準 24.5 kN/m³，並修正 K > K' 仍顯示 Singly 與條文徽章出界兩項缺陷。

- **新增 (Added)**：新增翼緣梁截面（T-Beam / L-Beam）與矩形梁（Rectangular）即時切換：支援 Cl. 5.2.1.2(a) Eq. 5.1–5.3 自動或自訂有效翼緣寬度 beff、Cl. 6.1.2.4(d) Eq. 6.17–6.18 肋腹內中性軸單／雙筋配筋設計、負彎區頂翼緣受拉與 Table 9.1(i)/(ii) 最小配筋、Table 7.3 翼緣跨高比線性內插，以及 3D T/L 翼緣實體與橫向翼緣筋渲染。；新增梁多荷載工況包絡系統（Multi-Load-Case Envelope）：內建 HKCP 連續梁棋盤活載分佈（LC1 全跨、LC2 奇跨、LC3 偶跨、LC4 鄰跨 1–2 最大負彎）及可自訂增減工況（γG / γQ / +UDL / Pattern），於 BMD / SFD / AFD 同步繪製包絡帶（Envelope Band）與單一工況曲線疊加，自動標註正彎／負彎／剪力主控工況。；新增連續梁等跨（Equal）與不等跨（Unequal）模式：2–5 跨各跨跨長 L1–Ln 可獨立滑動或輸入（1.50–15.00 m），直接剛度法（DSM）與 3D 支座／TDL 荷載箭頭精確對應各跨實際跨長。；新增左右兩端獨立支座設定（Fixed 固定 / Pinned 鉸支 / Roller 滾軸，單跨右端另支援 Free 自由懸臂），同步呈現 3D 固定端牆柱塊、鉸支三角座與雙滾輪滾軸支座，以及 SVG 內力圖專屬支座符號。；於 beamSolver.test.ts 新增 6 組 v0.5.0 工程基準驗算（24.5 kN/m³ 自重、T/L 翼緣 Eq. 5.1–5.3 與 Eq. 6.17–6.18、Fixed–Fixed / Fixed–Pinned 解析閉合解、不等跨三彎矩定理、多工況包絡單調性、K > K' 雙筋公式動態檢驗），全站回歸測試擴充至 50 組（50/50 通過）。
- **優化與更新 (Changed)**：將梁模組鋼筋混凝土容重由 24.0 kN/m³ 更新為香港屋宇署《恆載及外加荷載作業守則 2011（2021 年版）》Appendix A（官方書頁 p. 20）規定之 24.5 kN/m³，與樓板模組完全統一。；全站介面由單語切換改為直接顯示「繁體中文＋英文對照（Bilingual Side-by-Side）」，涵蓋頂部導覽、參數側欄、KPI、內力圖表與屋宇署 CoP 公式溯源抽屜。；於中性軸換算步驟（beam.flexure.lever_arm）明確標註 0.45 / 0.40 / 0.36 之官方出處：CoP Concrete 2013 Cl. 6.1.2.4(c) Eq. 6.11 & Eq. 6.14（p. 47），源自 Fig. 6.1（p. 46）簡化應力塊深度 s = 0.9x / 0.8x / 0.72x 之形心 s/2。；同步更新 4 組梁工程預設，涵蓋矩形單跨、不等跨 3 跨連續 T 形梁連 4 工況包絡、懸臂 L 形邊梁及 C80 固端重載雙筋梁。
- **錯誤修正 (Fixed)**：修正 beamSolver.ts 中受彎係數步驟（beam.flexure.k_factor）公式字串寫死 K <= K' => Singly 的錯誤；現當 K > K'（如 C35 時 K > 0.156 或 C80 時 K > 0.094）動態顯示 Doubly Reinforced (Eq. 6.13–6.16) 公式與雙筋代入式。；修正 CopDrawer.tsx 內琥珀色條文徽章（Clause box）因 shrink-0 與單行 flex 擠壓導致向右溢出卡片邊界（出界）的排版缺陷；現改為獨立自動換行徽章列並鎖定卡片邊界不溢出。
- **移除／剷除 (Removed)**：移除頂部列之「繁體中文 / EN」語言切換按鈕（Language Switch），全站改採直接繁中英對照顯示。

### v0.4.1 (2026-12-08)
> 優化樓板 3D 視口尺寸標註顯示：將原本容易在近距視角放大的 3D Html 漂浮尺寸標籤移至左上角 HUD 狀態列，保持無梁樓蓋鋼筋網與井字密肋空腔 100% 清晰無遮擋。

- **優化與更新 (Changed)**：將樓板跨度與板厚（含托板加厚）尺寸標註整合至 SlabViewport3D 左上角 HUD 徽章列，風格與 ColumnViewport3D 保持一致。
- **錯誤修正 (Fixed)**：修正 SlabViewport3D 內 <Html distanceFactor={14}> 在大跨樓板（8.0m–9.6m）視角下文字過大並遮擋左下角 3D 結構模型的問題。
- **移除／剷除 (Removed)**：移除 SlabViewport3D 3D 場景內冗餘的 <Html> 漂浮尺寸標籤元件。

### v0.4.0 (2026-12-08) `CoP 計算變動`
> 正式推出第三構件「Slab 樓板」完整互動設計模組：涵蓋單向板（One-Way）、雙向板（Two-Way Table 6.5–6.7）、無梁樓蓋（Flat Slab Cl. 6.1.5、Drop Panel、Column Head、Fig. 6.14 開孔扣減與 Eq. 6.40–6.45 多圈沖切抗剪）、井字／密肋板（Waffle / Ribbed Cl. 6.1.4），以及統一 SLS 撓度（Table 7.3–7.5）與直接表面裂縫寬度（Eq. 7.1–7.2）檢核。

- **新增 (Added)**：新增 Slab（樓板）互動設計模組並正式啟用頂部「Beam 梁 / Column 柱 / Slab 樓板」三構件切換，內建 4 組香港工程預設（標準住宅雙向連續板、商廈無梁樓蓋連開孔沖切、停車場大跨井字密肋板、連續單向板／陽台懸臂板）。；新增單向板（One-Way）求解器：支援簡支、2–5 跨連續板（Table 6.4 精確係數 0.086/−0.086/0.063/−0.063 及 0.40/0.60/0.50）、懸臂板（Cl. 9.4.1 >1200 mm 與最小板厚 110/125/150 mm 強制警戒）及 Eq. 6.35 線抗剪。；新增雙向板（Two-Way）完整官方附表引擎：內建 Table 6.5 簡支板（Eq. 6.26–6.27）、Table 6.6 全部 9 種約束邊界條件彎矩係數、Table 6.7 傳遞至支承梁剪力係數、Fig. 6.6 中間／邊緣板帶分配與不連續角部抗扭配筋（0.75 Asx / 0.375 Asx）。；新增無梁樓蓋（Flat Slab）Cl. 6.1.5 完整引擎：支援中柱／邊柱／角柱、托板 Drop Panel（含 Cl. 6.1.5.1(d) ≥ l/3 判別與托板外緣 1.5d_slab 沖切校核）、擴口柱帽（Eq. 6.37）、Table 6.10 柱／跨中板帶彎矩分配（75%/25% 負、55%/45% 正）及邊／角柱 Eq. 6.39 彎矩傳遞上限 Mt,max = 0.15 be d² fcu。；新增多圈沖切抗剪（Cl. 6.1.5.6–6.1.5.7）與互動 MEP 板面開孔系統：支援 Eq. 6.40/6.41 不平衡彎矩放大（精確 Mt 或簡化 1.15/1.40/1.25）、Eq. 6.42 柱面壓碎上限、Eq. 6.43–6.45 多圈周長（1.5d, 2.25d, 3.0d...）自動遞推至安全圈、香港規範 Table 6.2 vr 最低配筋下限、h ≤ 200 mm 嚴禁沖切箍筋硬性攔截、v > 2vc 超限判失敗，以及 Fig. 6.14 6d 內開孔徑向投影周長折減與 Fig. 6.15 自由邊截斷。；新增井字／密肋板（Waffle / Ribbed）Cl. 6.1.4 完整引擎：自動按空腔扣除精算等效自重、校核 sr ≤ 1500 mm／肋淨深 ≤ 4bw／Table 6.9 面層厚 hf ≥ max(50, 淨距/10)、T 形截面跨中抗彎（中性軸進肋腹自動拆分翼緣＋肋腹）、實心頭（Solid Head）多圈沖切、Eq. 6.36 肋梁抗剪與 Cl. 6.1.4.5 面層雙向 0.12% 焊網需求。；新增統一 SLS 撓度與裂縫檢核模組：Table 7.3–7.5 跨高比（含 >10m 之 10/L 折減、Waffle 翼緣查表與香港無托板無梁樓蓋預設 0.9 折減開關）、HKCP-2020 Cl. 9.3.1.1(a) 高強混凝土 αmin 最低鋼筋放大與 Cl. 9.3.1.1(b) 香港最大間距上限 min(3h, 400 mm)，以及 Cl. 7.2.3 Eq. 7.1–7.2 直接表面裂縫寬度 wk（井字板精確取肋寬 bt = bw）。；新增 60 FPS 樓板 3D 視覺化視口（SlabViewport3D）：支援實心板雙層鋼筋網、無梁樓蓋柱帽／托板／3D 沖切錐體／InstancedMesh 沖切箍筋圈／3D 開孔貫穿實體、井字板真實 3D 肋格空腔與實心頭、三種檢視模式（鋼筋籠／放大變形／應力雲圖）及懸停同步青色切面。；新增四分頁樓板分析中心（SlabAnalysisPanel）：X/Y 向同步 BMD/SFD 與板帶配筋表、平面板帶與 45° 傳荷示意圖、等比例多圈沖切與 Fig. 6.14 開孔徑向投影平面圖，以及 SLS 跨高比儀表與 wk 裂縫寬度－間距曲線。；於 slabSolver.test.ts 新增 15 組 HKCP-2020 樓板基準驗算測試（覆蓋四大樓板類型、Table 6.4–6.10、Eq. 6.39–6.45、Fig. 6.14 開孔、h≤200 禁箍、Waffle 幾何與 Eq. 7.1 裂縫單調性），全站回歸測試擴充至 43 組（43/43 通過）。
- **優化與更新 (Changed)**：擴充 JSON 專案檔匯出／匯入、URL Hash 分享連結與 A4 屋宇署列印計算書，全面支援 Slab（樓板）控制板帶配筋總表與逐條 CoP 公式溯源列印。
<!-- AUTO-CHANGELOG-END -->

## 本地開發與驗證指令

```bash
npm install
npm run dev           # 啟動本地開發伺服器
npm run test          # 執行 HK CoP 2013 基準驗算測試（誤差容差 < 0.5%）
npm run sync:release  # 校核版本一致性並自動同步 README.md
npm run build         # TypeScript 檢查與生產靜態打包
```

## 專業免責聲明

本平台僅供結構工程設計輔助、初步構件估算與規範教學用途。根據香港《建築物條例》（第 123 章），所有法定結構圖則與計算書之專業責任概由註冊結構工程師（RSE）承擔。
