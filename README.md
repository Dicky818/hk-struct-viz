# HKStructViz — 香港屋宇署 CoP 互動式 3D 結構分析與設計平台

<!-- AUTO-VERSION-START -->
![Version](https://img.shields.io/badge/version-v0.5.4-2563EB?style=flat-square) ![Updated](https://img.shields.io/badge/updated-2026--12--08-0F766E?style=flat-square)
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

### 梁手算：由鋼筋形心到 ULS 內力 / Beam worked calculation

同一條 **9.00 m 單跨簡支 T 梁**可直接開啟[有效深度 d](https://dicky818.github.io/hk-struct-viz/?example=beam-workings&step=depth)、[ULS 荷載、彎矩及剪力](https://dicky818.github.io/hk-struct-viz/?example=beam-workings&step=uls) 或[翼緣寬度](https://dicky818.github.io/hk-struct-viz/?example=beam-workings&step=flange)。這些是會隨輸入更新的算例，而非固定的答案。

- **有效深度**：單層受拉筋例子 `d = 750 − 35 − 10 − 25/2 = 692.5 mm`；35 mm 為混凝土表面至箍筋外緣的保護層。見 [Cl. 1.5 符號，書 p.4](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=18) 及 [Cl. 4.2.4.1 名義保護層，書 p.28](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=42)。截面尺寸相減是單層配筋的幾何推導，不是規範編號公式。
- **均布荷載（每米）**：本例無三角形荷載或集中力；`Gk,self = 0.705 × 24.5 = 17.2725 kN/m`、額外 `Gk = 5 kN/m`、`Qk = 3 kN/m`。LC1 的 `wd = 1.4(17.2725 + 5) + 1.6(3) = 35.9815 kN/m`。只對此兩端簡支、全跨均布載重例，跨中 `M+ = wd L²/8 = +364.31 kN·m`，支座內側 `V(0+) = +161.92 kN`、`V(9−) = −161.92 kN`，`M− = 0`。數值作顯示時才四捨五入；連續梁、固定端及非均布載重不套這兩條簡支式。
- **設計翼緣寬度**：對稱內梁的肋外側各有 `bᵢ = 1500 mm` 可用，簡支例的零彎矩點間距 `lπ = 9000 mm`。單側 `b_eff,i = min(0.2×1500 + 0.1×9000, 0.2×9000, 1500) = min(1200,1800,1500) = 1200 mm`，設計總寬 `b_eff = 300 + 1200 + 1200 = 2700 mm`，自重仍按分配總寬 3300 mm。若只把 `bᵢ` 改為 2000 mm，單側即為 1300 mm，而非 1200 mm。見 [Concrete Cl. 5.2.1.2(a)，Figs. 5.1、5.2a，Eqs. 5.1–5.3，書 p.37](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=51)。非本例的多跨、固定端及懸臂模型仍沿用最長跨乘軟件係數來估算 `lπ`，並非自動從彎矩圖找零點。須按工程實際零彎矩區段覆核。本例 `1200 > 0.1lπ = 900 mm`；依 Note 1(a) 須另核翼緣與肋交界剪力和橫向配筋，寬度結果不是該項驗算的合格證明。

[ULS 卡的四個數值 · Values by case and span](https://dicky818.github.io/hk-struct-viz/?example=beam-workings&step=uls)：以 9 m 算例 LC1／第 1 跨為例，`w_d = 35.9815 kN/m`、`γ_Q = 1.6`、`γ_G = 1.4`、`Q_k = 3 kN/m`。`Q_k` 是未分項均布活載；未佈活載的跨保留該輸入，採用 `γ_Q = 0`。`w_d = γ_G(G_k,self + G_k,extra) + γ_Q Q_k + w_extra,d`，最後一項已分項，只加入一次。包絡檢視分開列出所有啟用工況，選取單一工況則只列該工況；此表亦載於列印計算書。

工況卡分開列出各跨的 UDL（kN/m）和跨內合力（kN）。設計正彎矩、負彎矩及剪力包絡分別尋找所有啟用工況的控制位置，三者不一定來自同一工況。支座和集中力處保留左右剪力，跨內亦檢查極值；因此舊版固定取樣可能遺漏的峰值會更新。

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
| **Beam（梁）** | 已更新 (`v0.5.4`) | Cl. 5.2.1.2 (Eq. 5.1–5.3), Cl. 6.1.2 (Eq. 6.1–6.19, Table 6.1–6.3), Cl. 7.3.4 (Table 7.3–7.5), Table 9.1, CoP DIL App. A (24.5 kN/m³) |
| **Column（柱）** | 已更新 (`v0.5.1`) | Cl. 6.2.1 (Eq. 6.46–6.58c, Table 6.11–6.14), Cl. 9.5 & 9.9.2 (incl. Apr 2024 Amend.) |
| **Slab（樓板）** | 已上線 (`v0.4.0`) | Cl. 6.1.3–6.1.5 (Table 6.4–6.10, Eq. 6.24–6.45, Fig. 6.14), Cl. 7.2–7.3, Cl. 9.3–9.4 |
| **Wall（結構牆／剪力牆）** | 規劃中 (`v0.6.0`) | Cl. 6.2.2 (Eq. 6.59, Table 6.15), Cl. 5.4, Cl. 9.6 |
| **Staircase（樓梯）** | 規劃中 (`v0.7.0`) | Cl. 6.6 (Eq. 6.70, Cl. 6.6.2.1), CoP DIL 2011 Table 3.2 |

## 最新版本更新總結（Recent Changelog）

<!-- AUTO-CHANGELOG-START -->
### v0.5.4 (2026-12-08)
> 梁 ULS 卡直接顯示 w_d、γ_Q、γ_G、Q_k 的工況／跨數值。 Four applied-load values are visible without opening the detailed workings.

- **新增 (Added)**：畫面及列印共用逐工況、逐跨數值表。Displayed quantities: factored UDL w_d (kN/m), applied γ_Q and γ_G (dimensionless), and characteristic imposed UDL Q_k (kN/m).
- **優化與更新 (Changed)**：選取單一工況只顯示該工況；包絡列出全部啟用工況，不虛構單一包絡均布荷載。Pattern-unloaded spans keep the input Q_k and show the actually applied γ_Q = 0.
- **錯誤修正 (Fixed)**：總 UDL 示意公式包括已分項附加均布荷載，不會對其再套分項系數；分析結果不變。The trace names the already-factored extra UDL explicitly; solver actions are unchanged.

### v0.5.3 (2026-12-08) `CoP 計算變動`
> 梁的逐步驗算：有效深度、逐跨 ULS 均布荷載、控制彎矩及剪力、單側與總有效翼緣寬。 Worked beam depth, ULS actions and effective flange widths.

- **新增 (Added)**：有效深度卡顯示保護層、箍筋與主筋形心的逐項尺寸。 Effective depth is traced from the compression face to the assumed tension steel centroid.；ULS 卡及列印頁按啟用工況顯示均布荷載和控制內力；集中及三角形荷載不當作均布荷載。 Factored uniform, triangular and point actions are distinguished.；新增 9 m 簡支 T 梁可重現算例，能直接開啟三項算式。 A linked nine-metre worked example with independent self-weight dimensions.
- **優化與更新 (Changed)**：翼緣卡區分可用幾何寬 bᵢ、單側有效寬 b_eff,i 與總寬 b_eff，列出三項數值限制及所用零彎矩點間距。 Show all three side-width limits and distinguish automatic from manual design width.；無效或觸發內部下限的有效深度明示為 FAIL；多跨及額外臨界站的 3D 插值依實際 x 位置。 Guarded depth is not accepted as physical geometry; 3D interpolation follows actual station coordinates.
- **錯誤修正 (Fixed)**：澄清舊版 bᵢ 欄位不是計算所得有效寬。 Existing side-width input is not itself a calculated effective width.；彎矩及剪力包絡檢查跨內臨界點，以及支座與集中力兩側，不再只靠固定取樣點。Reported extrema include interior critical points and the two sides of action discontinuities; some previous peaks may change.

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
