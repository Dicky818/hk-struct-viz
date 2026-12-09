# HKStructViz — 香港屋宇署 CoP 互動式 3D 結構分析與設計平台

<!-- AUTO-VERSION-START -->
![Version](https://img.shields.io/badge/version-v0.16.0-2563EB?style=flat-square) ![Updated](https://img.shields.io/badge/updated-2026--12--09-0F766E?style=flat-square)
<!-- AUTO-VERSION-END -->

> **Live Demo (GitHub Pages)**：https://dicky818.github.io/hk-struct-viz/  
> **架構特色**：100% 純前端靜態 SPA（零 Supabase／零獨立後端），所有結構計算、3D 模型渲染、內力圖及屋宇署 CoP 公式溯源均於瀏覽器即時執行。

---

## 梁板效能覆核 / Beam and Slab performance checks

[**v0.15.1 正式站實測及原始樣本 / Production measurements**](https://github.com/Dicky818/hk-struct-viz/releases/tag/v0.15.1)。使用 Chromium、Python Playwright 及 `pdftotext` 可在倉庫根目錄重跑。量測時請勿同時執行其他瀏覽器測試。

```sh
npm ci && npm test && npm run build
node scripts/check_startup_budget.mjs
python3 scripts/qa_transfer_performance.py            # 驗證本地 dist / local browser acceptance
python3 scripts/benchmark_transfer_ui.py --out /tmp/hksv-lab --runs 3
python3 scripts/summarize_transfer_benchmark.py /tmp/hksv-lab
```

## 核心功能

- **滑桿＋直接數字輸入（保留小數後兩位）與原生繁中英對照介面**：所有幾何、荷載與配筋參數皆支援即時滑動與精確數值輸入，全站直接採繁體中文＋英文專業術語對照顯示（無需切換）。
- **梁（Beam）翼緣截面、獨立支座、不等跨連續梁與多工況包絡（`v0.5.0`）**：支援**矩形／T 形梁／L 形梁**（Cl. 5.2.1.2 Eq. 5.1–5.3 有效翼緣寬度與 Cl. 6.1.2.4(d) Eq. 6.17–6.18）、**左右兩端獨立支座（Fixed / Pinned / Roller / Free）**、**2 至 5 跨等跨／不等跨連續梁（直接剛度法 DSM）**、**多荷載工況包絡（Multi-Load-Case Envelope，含棋盤活載分佈）**、UDL／TDL／可移動集中荷載及香港屋宇署標準混凝土容重 **24.5 kN/m³**（CoP DIL 2011 Appendix A）。
- **HKCP-2020 完整鋼筋規格與 $A_{s,\text{prov}}$ 實配校核**：提供 CS2:2012 全系列 **10 種標準鋼筋直徑（6–50 mm）**、主筋與**剪力箍筋獨立鋼材級別（Grade 250 / 500B / 500C）**，以及自動／手動實配面積 $A_{s,\text{prov}}$ 聯動校核（影響 $M_u$、抗剪 $v_c$ 與撓度 $f_s$）。
- **柱（Column）HKCP-2020 軸壓與雙向彎矩互動圖（`v0.3.0`）**：同時支援**矩形／正方形柱**（$n_x \times n_y$ 配筋＋四角加大筋）與**圓形柱**（Eq. 6.58a–c 圓柱抗剪＋螺旋／圓形箍筋），提供 **2D $N\text{–}M$ 互動曲線**、**定軸力 $N$ 之 $M_x\text{–}M_y$ 雙向切面（數值應變相容分析；對稱矩形柱另比較 Table 6.14 簡化法）**、**3D $N\text{–}M_x\text{–}M_y$ 破壞曲面**、**多荷載工況包絡（Multi-Load-Case Envelope）**、長細柱 $P\text{–}\Delta$（$M_{\text{add}}$ 與 $K$ 迭代）及 Cl. 9.9.2 / 2024 年 4 月修訂延性臨界區檢核。
- **樓板（Slab）五大結構系統與沖切／裂縫全檢核（`v0.4.0` → `v0.15.0`）**：同步支援**單向板（Table 6.4／Cl. 9.4 懸臂）**、**雙向板（Table 6.5–6.7 九大約束工況與角部抗扭）**、**無梁樓蓋（Flat Slab Cl. 6.1.5、Drop Panel、Column Head、Table 6.10 柱／跨中帶、Eq. 6.39 邊柱傳彎與 Eq. 6.40–6.45 多圈沖切抗剪＋Fig. 6.14 MEP 開孔徑向扣減）**、**井字／密肋板（Waffle / Ribbed Cl. 6.1.4、3D 空腔肋格、Solid Head 沖切與 Eq. 6.36 肋剪力）**及**轉換板（Transfer Plate，600–4000 mm 多層鋼筋形心、上下柱雙重沖切與 Cl. 6.9 三維壓拉桿模型）**，並內建統一 SLS 跨高比（Table 7.3–7.5）與 Eq. 7.1–7.2 直接裂縫寬度曲線。
- **轉換梁與轉換板專項設計（`v0.15.0`）**：在 Beam 內建可選**轉換梁（Transfer Beam）**模式、在 Slab 內建**轉換板（Transfer Plate）**，全面依屋宇署《混凝土作業守則 2013》2024 年 4 月修訂版 **Cl. 6.9（Eq. 6.74–6.81 壓桿／節點／承壓／拉桿與 Cl. 6.9.3.5 0.25% 腹板鋼筋網）**、**Cl. 5.5(g) 下層側移限值 $H_s/700$**、**Cl. 6.1.2.5(g) 短剪跨強化抗剪**、**Cl. 6.1.5.7 雙重沖切**與 **Cl. 7.2.4 大體積混凝土早期熱裂檢核**實作，並於 3D 視口即時繪製上層轉換柱、下層承重柱與空間壓拉桿。
- **即時 3D 結構視口（Three.js / React Three Fiber）**：視構件而定，梁等模組支援 `3D 鋼筋籠`（GPU `InstancedMesh` 箍筋間距聯動）、`放大變形`、`應力雲圖`、`中性軸平面` 及 UDL／TDL／可移動集中荷載 3D 箭頭群。
- **同步內力圖表（BMD / SFD / AFD）**：滑鼠懸停於彎矩圖、剪力圖或軸力圖任一點時，3D 視口同步移動青色剖面游標並顯示局部內力；樓梯顯示 $M(x), V(x), N(x)$，不計算撓度或應力雲圖。
- **香港屋宇署 CoP 公式溯源抽屜**：逐行以 KaTeX 呈現標準公式與當前滑桿代入數值，精確標註所屬《作業守則》版本、條文編號、公式編號、附表及官方 PDF 頁碼：
  - *Code of Practice for Structural Use of Concrete 2013 (2020 Edition)*（含 2022 年 2 月、2023 年 6 月及 2024 年 4 月修訂）
  - *Code of Practice for Foundations 2017 (2024 Edition + Sep 2025 Amendments, PNAP APP-18)*
  - *Code of Practice for Dead and Imposed Loads 2011 (2021 Edition)*
  - *Code of Practice on Wind Effects in Hong Kong 2019*（含 2023 年 12 月修訂，後續構件整合）
- **內建版本號與歷代更新總結**：網頁頂部固定顯示當前版本徽章，點擊可查閱每次發布的新增、優化、修正與移除項目。
- **無資料庫本地存取與計算書匯出**：支援 LocalStorage 自動暫存、`.hkstruct.json` 匯出／匯入、URL Hash 參數分享連結及 A4 屋宇署計算紙列印排版。
- **統一六大構件三欄深色介面與可重用排版 Skill（`v0.8.0–v0.11.0`）**：Beam、Column、Slab、Wall、Staircase 及 Pad Footing 全面對齊統一三欄佈局（左參數側欄、中 4 格 KPI＋3D／2D 模型＋同步內力圖、右屋宇署 CoP 公式溯源抽屜），並固化為 [hkstructviz-element-layout Skill](skills/hkstructviz-element-layout/SKILL.md)。
- **階段 A：單一數據源算例庫（`v0.9.0` → `v0.11.0` 共 30 算例）**：內建全部 6 大構件共 **30 個完整獨立算例（`BM1–BM5`、`CL1–CL5`、`SL1–SL5`、`WL1–WL5`、`ST1–ST5`、`PF1–PF5`）**，支援網址深度連結（如 `?example=ST1`、`?example=PF1`）、未儲存修改三選一保護、即時欄位差異比對與一鍵還原，並經獨立 Python 第一性原理腳本（`scripts/verify_worked_examples.py`）完成 **107 項**核對（誤差 `< 0.5%`）。
- **階段 B：「工程模型 Project」可追溯重力荷載傳遞（`v0.10.0`）**：實作單層純重力傳力鏈 `1-Way Slab S1 (4m×6m) → Simply-Supported Beams B1/B2 (6m) → Columns C1–C4`，支援 **283.2000 kN** 全域垂直平衡檢核（殘差 `≤ 0.0001 kN`）、符號轉換預覽確認、待重算（Stale）傳播與列印封鎖、7 項防錯守衛及一鍵傳送至獨立基礎。
- **階段 C：獨立基礎（Pad Footing）模組（`v0.11.0`）**：新增第 6 個核心構件（單柱剛性矩形基礎，遵循屋宇署《基礎作業守則 2017（2024 版 + 2025 年 9 月修訂）》Cl. 4.2–4.4.1 與《混凝土 2013》Cl. 6.7.1–6.7.2），強制輸入岩土容許承載力與依據（無隱藏預設）、嚴格分離 SLS 地基承壓與 ULS 淨反力 RC 設計、基底脫空 Fail-Closed 封鎖（2D 反力雲圖紅斜線標示，絕不歸零），並採獨立誠實檢核表（沉降與滑移／傾覆標示 `NOT ASSESSED`）。
- **《HKStructViz v0.11.0 結構工程師使用說明書（繁中加英文）》PDF（`v0.11.0`）**：由單一數據源快照自動以 Typst 編譯生成（[`public/HKStructViz-User-Manual-v0.11.0.pdf`](public/HKStructViz-User-Manual-v0.11.0.pdf)，15 頁雙語版），點擊網頁右上角「說明書 Manual PDF」按鈕即可下載，完整涵蓋全部 30 個算例、階段 B 傳力基準、6 大工程合理性手算核對法則與屋宇署規範對照表。

### 梁自重面積 / Beam self-weight area

[開啟 0.705 m² 手算例及 ULS 卡 · Open the worked example](https://dicky818.github.io/hk-struct-viz/?example=beam-area)。自重翼緣總寬（包括梁肋）是分配給本梁的混凝土板帶，不是兩側伸出量，也不等同於抗彎有效寬度。矩形梁取 `bw × h`；T/L 梁把截面分成翼緣以下的梁肋及全寬翼緣，交疊部分不重複計。

例：`0.300 × (0.750 − 0.160) + 3.300 × 0.160 = 0.177 + 0.528 = 0.705 m²`，未分項自重 `0.705 × 24.5 = 17.2725 kN/m`。若改為 `2.700 m` 寬，則為 `0.609 m²` 及 `14.9205 kN/m`。只有當翼緣板帶的自重未計入其他荷載時，才可把整條板帶計入此梁。[DIL Cl. 2.2.1.1，書 p.2](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/DIL2011e.pdf#page=6) 規定按設計／已知尺寸及材料密度計算；[Appendix A，p.20](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/DIL2011e.pdf#page=24) 列 RC 容重。設計用有效寬度另見 [Concrete Cl. 5.2.1.2(a)，p.37](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=51)。

### 梁手算：由鋼筋形心到 ULS 內力 / Beam worked calculation

同一條 **9.00 m 單跨簡支 T 梁**可直接開啟[有效深度 d](https://dicky818.github.io/hk-struct-viz/?example=beam-workings&step=depth)、[ULS 荷載、彎矩及剪力](https://dicky818.github.io/hk-struct-viz/?example=beam-workings&step=uls) 或[翼緣寬度](https://dicky818.github.io/hk-struct-viz/?example=beam-workings&step=flange)。這些是會隨輸入更新的算例，而非固定的答案。

- **有效深度**：單層受拉筋例子 `d = 750 − 35 − 10 − 25/2 = 692.5 mm`；35 mm 為混凝土表面至箍筋外緣的保護層。見 [Cl. 1.5 符號，書 p.4](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=18) 及 [Cl. 4.2.4.1 名義保護層，書 p.28](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=42)。截面尺寸相減是單層配筋的幾何推導，不是規範編號公式。
- **均布荷載（每米）**：本例無三角形荷載或集中力；`Gk,self = 0.705 × 24.5 = 17.2725 kN/m`、額外 `Gk = 5 kN/m`、`Qk = 3 kN/m`。LC1 的 `wd = 1.4(17.2725 + 5) + 1.6(3) = 35.9815 kN/m`。只對此兩端簡支、全跨均布載重例，跨中 `M+ = wd L²/8 = +364.31 kN·m`，支座內側 `V(0+) = +161.92 kN`、`V(9−) = −161.92 kN`，`M− = 0`。數值作顯示時才四捨五入；連續梁、固定端及非均布載重不套這兩條簡支式。
- **設計翼緣寬度**：對稱內梁的肋外側各有 `bᵢ = 1500 mm` 可用，簡支例的零彎矩點間距 `lπ = 9000 mm`。單側 `b_eff,i = min(0.2×1500 + 0.1×9000, 0.2×9000, 1500) = min(1200,1800,1500) = 1200 mm`，設計總寬 `b_eff = 300 + 1200 + 1200 = 2700 mm`，自重仍按分配總寬 3300 mm。若只把 `bᵢ` 改為 2000 mm，單側即為 1300 mm，而非 1200 mm。見 [Concrete Cl. 5.2.1.2(a)，Figs. 5.1、5.2a，Eqs. 5.1–5.3，書 p.37](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=51)。非本例的多跨、固定端及懸臂模型仍沿用最長跨乘軟件係數來估算 `lπ`，並非自動從彎矩圖找零點。須按工程實際零彎矩區段覆核。本例 `1200 > 0.1lπ = 900 mm`；依 Note 1(a) 須另核翼緣與肋交界剪力和橫向配筋，寬度結果不是該項驗算的合格證明。

[開啟 ULS 公式、數值及來源 · Formula → values → derivation](https://dicky818.github.io/hk-struct-viz/?example=beam-workings&step=uls)。主公式區只列 `w_d = γ_g(g_k) + γ_q(q_k)`。工況摘要只列數值與單位；9 m 算例的 LC1／第 1 跨：`g_k = 22.2725 kN/m`、`q_k = 3 kN/m`、`γ_g = 1.4`、`γ_q = 1.6`、`w_d = 35.9815 kN/m`。下方才代入 `g_k = 17.2725 + 5`（計入自重＋額外特徵恆載）、`q_k = 3`（使用者輸入）、`w_d = 1.4×22.2725 + 1.6×3`。未佈活載跨保留原始 `q_k`，採用 `γ_q = 0`。如另有已分項均布荷載，分開列出 `w_extra,d` 及 `w_applied = w_d + w_extra,d`；例如附加 −10 kN/m 時，本例實際施加 25.9815 kN/m，並不再次分項。包絡逐行列出所有啟用工況及跨；選取單一工況只列其跨值，並不縮小設計包絡。列印採同一次序。

工況卡分開列出各跨的 UDL（kN/m）和跨內合力（kN）。設計正彎矩、負彎矩及剪力包絡分別尋找所有啟用工況的控制位置，三者不一定來自同一工況。支座和集中力處保留左右剪力，跨內亦檢查極值；因此舊版固定取樣可能遺漏的峰值會更新。

### 柱驗算：如何核對原文 / Reading a column check

- **端部支承條件 1–4 與 Fixed / Pinned / Roller 對照（`v0.8.0`）**：柱側欄依 [CoP Cl. 6.2.1.1(e)(ii) 與 Tables 6.11–6.12](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=91) 標明：Condition 1 = 剛接／固端（Fixed）、Condition 2 = 半剛接（Semi-rigid）、Condition 3 = 鉸支（Pinned）、Condition 4 = 自由端（Free End，僅適用於 Unbraced + 柱底 Condition 1，β = 2.2）。水平側移由 Braced（鎖定側移）vs Unbraced（容許側移，頂部 Condition 1/2/3 對應側移導向滾支 Guided/Sway Roller + 轉動約束）區分。
- **自由端 Free end**：按 [Table 6.12（印刷 p.77／PDF 91）](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=91)，頂端可平移亦可轉動。無支撐柱頂 4、底 1 才有表列 β = 2.2；不得把破折號當數值。[Eq. 6.47（p.78）](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=92) 另限制自由端柱的淨高。
- **三維應變相容 Strain compatibility**：[Cl. 6.2.1.4(a)、(d)（p.83）](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=97) 指向 [Cl. 6.1.2.4(a) 的截面假設（p.46）](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=60)。三維曲面與使用率是程式數值結果，不是 p.83 的編號公式。Eq. 6.57–6.58 與 Table 6.14 屬對稱配筋矩形柱的另一種簡化法。
- **矩形柱抗剪 Rectangular shear**：[Cl. 6.1.2.5(k) Eq. 6.22（p.51）](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=65) 的軸力修正以壓為正、拉為負，Vh/M 不得大於 1。受壓矩形柱的免檢條件另見 [Cl. 6.2.1.4(e)(ii)（p.84）](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=98)。
  在活動工況啟用「附加同截面抗剪」並確認同一位置及 ULS 組合的五個作用力，即可查看兩方向的實際代入。未提供配對內力的包絡不取有利軸壓增強；額外截面不能取代包絡。
- **狀態圖例 Status key**：PASS = 該項符合判據；INFO = 資料，非合格判定；WARN = 需工程師覆核；FAIL = 未通過該項檢核。單項狀態不是整體設計認可。

**v0.6.1 抗剪驗算範圍**：本輪另以固定算例覆核梁、單向實心板線抗剪及圓柱；矩形柱保留原有覆核。不可外推至雙向板、平板沖切或密肋板等舊分支，亦不構成完整梁、板、柱或牆的設計簽證。

### 梁・板・柱・牆：四組固定輸入的實測差異（v0.6.1）

[四案比較表、逐步手算、JSON 及舊新引擎重算命令](docs/audits/v0.6.1/README.md)。直接開啟：[梁](https://dicky818.github.io/hk-struct-viz/?example=audit-beam) · [板](https://dicky818.github.io/hk-struct-viz/?example=audit-slab) · [柱](https://dicky818.github.io/hk-struct-viz/?example=audit-column) · [牆](https://dicky818.github.io/hk-struct-viz/?example=audit-wall)。特別注意：Ø600 C60 圓柱的剪力包絡由 `PASS` 改為 `FAIL`，不能以另行核實截面的局部 `PASS` 代替；6 m 牆的中段負彎矩原已算對，修正的是控制位置的辨認。

三維截面模型的材料假設、迭代、測試及限制見 [Column interaction model notes](COLUMN_INTERACTION_MODEL_AUDIT.md)。以上數值模型及測試均不代替註冊結構工程師審核。

## 同一算例覆核：Slab／Column

- **[Slab：4 m 簡支板自重開／關](https://dicky818.github.io/hk-struct-viz/?example=slab-uls)**：厚 160 mm，附加恆載 2 kN/m²，活載 3 kN/m²。開啟自重的貢獻為 `0.160 × 24.5 = 3.920 kN/m²`，關閉後為零。`g_k` 由 5.920 變 2.000 kN/m²；`n_d` 由 13.088 變 7.600 kN/m²。乘 1.000 m 分析板帶寬，`w_strip` 由 13.088 變 7.600 **kN/m**；本例跨中每米板寬彎矩由 26.176 變 15.200 kNm/m。關閉自重不會改變板厚、跨度、附加恆載或活載輸入。1 m 比較板帶不是整幅板、平板柱帶或單條肋。
- **[Column：同工況、同截面的作用組](https://dicky818.github.io/hk-struct-viz/?example=column-actions)**：LC-A／S1 的已分項需求為 `N=+1000 kN, Mx=−56 kNm, My=+62 kNm`（正 N 為壓）。按專案局部軸，600 和 400 kN 分別作用於 `(x,y)=(+0.05,−0.12)`、`(+0.08,+0.04) m`：`Mx=600(−0.12)+400(+0.04)`、`My=600(+0.05)+400(+0.08)`。此為合力手算，**不代表該點已通過抗彎**；同一 LC-A 中，模型逐軸選取設計彎矩，實際採用 `N=+1000 kN, Mdx=−90 kNm, Mdy=+95 kNm` 計算 DCR，不是 S1 的同截面作用。

## Wall：全牆作用與每米豎筋 / First-order wall analysis

[開啟 6 m 結構牆算例及圖表](https://dicky818.github.io/hk-struct-viz/?example=wall-cantilever)。實心、等截面、底固頂自由，單一面內工況 LC-1。可直接修改尺寸、已分項頂部水平力、沿牆高的已分項均布水平荷載和頂部軸力，或切換牆身自重。3D 模型、BMD/SFD/AFD、計算卡及列印使用同一截面座標 `z`，由固定底向上。無 WebGL 時提供立面及平面圖。

- **全截面**：H = 6 m，L = 3 m，t = 250 mm；P = +120 kN，q = +10 kN/m，Nₜ = +600 kN（壓為正）。`a = H − z`；`V = P + qa`，`M = Pa + qa²/2`。A = 0.75 m²，牆身自重 = 24.5 × 0.75 = 18.375 kN/m。γG = 1.4 僅乘自重；牆底 **N = +754.35 kN、V = +180 kN、M = +900 kN·m**。關閉自重，N 變 +600 kN，V 及 M 不變。此 6 m 算例是專案獨立示例，不是摘錄手冊的例題。
- **每米牆帶**：在非搭接區、兩面均勻且等量，每面 T12 @ 200 mm 時，`As,prov = 2 × (π × 12²/4) × 1000/200 = 1130.973 mm²/m`。0.4% 最小值為 1000 mm²/m。僅比對垂直筋面積與間距，並非軸彎或抗剪承載力；不代表整牆通過。
- **適用範圍**：[Concrete CoP 2013 (2020 Edition), Cl. 6.2.2.2(d)，印刷 p.86／PDF 100](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=100) 容許從單牆靜力求面內彎矩，以上是平衡推導，不是編號規範式。[Cl. 5.4，p.43／PDF 57](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=57) 要求從整體分析分配結構牆側力；本版只接收已分配荷載，沒有自動風壓或側力分配。構件定義 L/t > 4，等於 4 本模組停止；[Cl. 9.6.1–2，pp.143–144／PDF 157–158](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=157) 的詳圖範圍另寫為 ≥ 4。開孔、耦合牆、面外／二階、邊界構件、完整強度／延性及 SLS **未檢核**。
- **手冊與守則分列**：香港房屋委員會網站的 [*Manual for Design and Detailing of Reinforced Concrete to the Code of Practice for Structural Use of Concrete 2013*，September 2013，§7 Walls，p.106／PDF 110](https://www.housingauthority.gov.hk/common/pdf/business-partnerships/resources/concrete.pdf#page=110) 為解說及算例來源；[Worked Example 7.1，p.108／PDF 112](https://www.housingauthority.gov.hk/common/pdf/business-partnerships/resources/concrete.pdf#page=112) 是軸力＋面內彎矩**截面設計**，不是本版內力或承載力驗證。以現行屋宇署 CoP 及適用修訂為準。[本專案規範技能及手冊索引](skills/hk-bd-cop-structural/SKILL.md)。

## Staircase：簡支直跑腰板樓梯 / Longitudinal waist-slab flight

[開啟互動樓梯及四分一跨截面](https://dicky818.github.io/hk-struct-viz/?example=stair-flight) · [手算與獨立重算程序](docs/audits/v0.7.0/staircase.md) · [完整可匯入 JSON](src/data/stair070.json)。下端鉸支、上端水平自由滾支，無平台及梯側梁。切換自重或修改每級高度、踏面、梯寬、腰厚及荷載，3D、水平座標及圖表顯示同一個計算狀態。

固定例：12 個 150 × 300 mm 重複踏級單元，腰板垂直於梯底厚 200 mm，梯寬 1.20 m，兩端支承各 150 mm。**有效水平跨度 3.600 m**，不是斜長 4.025 m。按水平投影，腰板及踏步自重分別為 5.4784 及 1.8375 kPa；加上面層 1.0 kPa 和示例活荷載 4.0 kPa，1 m 板帶的 `wULS = 18.0422 kN/m`，跨中 `M = +29.2284 kN·m`。每端反力為 32.4760 kN／1 m 板帶；全梯寬每端 38.9712 kN。在 `x=0.90 m`，同一截面 `M=+21.9213 kN·m`、`V局部=+14.5237 kN`、`N局部=+7.2619 kN`（正為壓力）。數值僅對此例。

[Concrete CoP Cl.6.6，印刷 p.96／PDF p.110](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=110) 區分簡支有效跨度與整體澆築式 Eq.6.70。[DIL Class 8 Table 3.9，印刷 p.13／PDF p.17](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/DIL2011e.pdf#page=17) 之樓梯、平台及走廊活荷載取決於所服務樓面。本版為均布荷載模型，**不含另行比較的 4.5 kN 集中荷載、平台、整體接駁、剪力抗力、完整 SLS、錨固、逃生或無障礙合規**。跨中局部鋼筋面積符合不代表整條樓梯設計通過。

自行重算：在倉庫根目錄執行 `python3 docs/audits/v0.7.0/stair_reference.py`，不需 Node.js 或第三方 Python 套件。如需核對實際介面、截面同步與 A4 PDF，可在安裝 Python Playwright、Chromium 和 Poppler 後執行 `npm ci && npm run build && python3 scripts/qa_stair070_browser.py`。在指令末加上公開 Pages 網址即可驗收線上版本。

## 構件模組開發進度

| 構件模組 | 狀態 | 對應屋宇署 CoP 核心條文 |
| :--- | :--- | :--- |
| **Beam（梁）** | 已更新 (`v0.6.1`) | Cl. 5.2.1.2 (Eq. 5.1–5.3), Cl. 6.1.2 (Eq. 6.1–6.19, Table 6.1–6.3), Cl. 7.3.4 (Table 7.3–7.5), Table 9.1, CoP DIL App. A (24.5 kN/m³) |
| **Column（柱）** | 已更新 (`v0.8.0`) | Cl. 6.2.1 (Eq. 6.46–6.58c, Table 6.11–6.14，含端部條件 1–4 詳解), Cl. 9.5 & 9.9.2 (incl. Apr 2024 Amend.) |
| **Slab（樓板）** | 已更新 (`v0.6.1`) | Cl. 6.1.3–6.1.5 (Table 6.4–6.10, Eq. 6.24–6.45, Fig. 6.14), Cl. 7.2–7.3, Cl. 9.3–9.4 |
| **Wall（結構牆／剪力牆）** | 已更新：統一三欄介面、單牆內力及局部豎筋 (`v0.8.0`) | Cl. 1.4.4、5.2.1.1(e)、5.4、6.2.2.2(d)、9.6.1–2；無整牆承載力判定 |
| **Staircase（樓梯）** | 已更新：統一三欄介面、簡支直跑腰板及局部內力 (`v0.8.0`) | Cl. 6.6.1.1、6.6.1.3–4、6.6.2；DIL 2011 Class 8 Table 3.9 |
| **Pad Footing（獨立基礎）** | 已上線：單柱剛性矩形基礎、SLS/ULS 分離、脫空 Fail-Closed 與 PF1–PF5 (`v0.11.0`) | Foundations 2017 (2024 Ed. + Sep 2025 Amend., PNAP APP-18) Cl. 4.2–4.4.1；Concrete 2013 Cl. 6.7.1–6.7.2 |
| **Project（工程模型傳力）** | 已上線：`S1 → B1/B2 → C1–C4` 可追溯重力傳力與 7 項防錯守衛 (`v0.10.0`) | Concrete 2013 Table 2.1；283.2 kN 全域垂直平衡（殘差 ≤ 0.0001 kN） |

## 專案自訂 Skills 索引（`skills/`）

| Skill 名稱 | 路徑 | 用途說明 |
| :--- | :--- | :--- |
| **hk-bd-cop-structural** | [`skills/hk-bd-cop-structural/SKILL.md`](skills/hk-bd-cop-structural/SKILL.md) | 香港屋宇署 CoP Concrete 2013（含 2022–2024 修訂）、DIL 2011、Wind 2019 及 HKHA RC Manual 規範條文與公式溯源基準。 |
| **github-release-changelog-sync** | [`skills/github-release-changelog-sync/SKILL.md`](skills/github-release-changelog-sync/SKILL.md) | 純靜態 GitHub Pages 發布 SOP（SemVer、Changelog、README 同步、測試與建置門禁）。 |
| **structural-qa-benchmark** | [`skills/structural-qa-benchmark/SKILL.md`](skills/structural-qa-benchmark/SKILL.md) | HKIE 手冊與房委會 RC 手冊標準算例基準驗算協議（誤差控制 < 0.5%）。 |
| **threejs-engineering-viz** | [`skills/threejs-engineering-viz/SKILL.md`](skills/threejs-engineering-viz/SKILL.md) | 五大構件 3D 模型座標、鋼筋色標、BMD 受拉側向下慣例與同步內力圖視覺標準。 |
| **rc-element-refinement** | [`skills/rc-element-refinement/SKILL.md`](skills/rc-element-refinement/SKILL.md) | RC 構件逐輪精修方法論（公式 → 數值代入 → 逐步推導與來源、工況包絡與列印一致）。 |
| **hkstructviz-element-layout** | [`skills/hkstructviz-element-layout/SKILL.md`](skills/hkstructviz-element-layout/SKILL.md) | 五大構件統一深色三欄佈局規範、設計 Token、Fail-Closed 與 A4 列印模板。 |
| **structural-calculation-audit** | [`skills/structural-calculation-audit/SKILL.md`](skills/structural-calculation-audit/SKILL.md) | 更新後獨立計算與決策邏輯稽核協議（Pilot A/B/C、嚴格 PASS/FAIL 門檻紀律、舊檔缺欄、4/4 突變驗證及歷史影響分軌結案）。 |

## 最新版本更新總結（Recent Changelog）

<!-- AUTO-CHANGELOG-START -->
### v0.16.0 (2026-12-09) `CoP 計算變動`
> P0–P2 轉換梁／轉換板計算準確度、誠實範圍判定與手機首屏驗收升級：全面停止轉換梁及轉換板在畫面、舊檔匯入及 A4 列印中發出無條件全局 PASS（改為誠實 FAIL／BLOCKED／NOT ASSESSED）；修正多工況同源包絡與排序不變性、左右雙斜壓桿檢核、移除 1e-6 閾值平移、獨立上下層有效高度、Eq. 6.40/6.41 柱端彎矩傳遞、Fig. 6.15 邊／角柱截斷周界與重疊受力區檢出、Fig. 6.14 開孔精確放射扣減、上柱同向面載與官方 PDF 頁碼；同時瘦身手機頁頂至 105 px、首屏零捲動顯示工程結果與 44 px 快速跳轉且不觸發 3D。

- **新增 (Added)**：新增 src/utils/scrollBelowHeader.ts 與手機首屏結果摘要卡（BeamWorkspace／SlabWorkspace）：在 390×844 與 360×800 手機初始視窗即顯示誠實總判定、關鍵應力／荷載與單位及「參數 Inputs／結果 Results／詳算 Workings」44 px 一鍵跳轉，點擊詳算準確停在固定頁頂下方且保留 #state= 分享雜湊、不主動啟動 3D。；於轉換板側欄（SlabParamSidebar.tsx）公開下層支承柱位置（中柱／邊柱／角柱 Fig. 6.15）、精確不平衡彎矩 Mt（Eq. 6.40/6.41）與 6d 範圍內開孔扣減（Fig. 6.14）控制項，令舊版匯入檔案的所有參數可見可調。；於轉換梁與轉換板新增誠實範圍閘門步驟（beam.transfer.scope_gate／slab.transfer.scope_gate）及 A4 列印聲明區塊，清楚列出局部檢核狀態、主控工況編號與未由本工具評估而須由 RSE 獨立覆核之項目。；擴充單元與基準回歸測試（transferBeamAndSlab.test.ts）覆蓋全部 P0／P1 反例：TB-ENV-AB／BA 多工況排序不變與關閉主控工況、BEAM-offset 雙側壓桿與對稱性、TB-STRICT-below／above 零平移邊界、TP-M800 與 TP07 彎矩傳遞、TP04／TP05 邊角柱截斷與重疊檢出、TP06 獨立上下層深度、TP08 開孔放射扣減及 TP09／TP10 上柱同向面載嚴格界線。
- **優化與更新 (Changed)**：P0 誠實判定政策：轉換梁與轉換板一旦有局部超限即判 FAIL（支座拔力判 BLOCKED），其餘情況統一輸出 NOT ASSESSED（保留局部檢核結果供參考），絕不對未涵蓋整棟分析、節點幾何與錨固的轉換構件發出全局 PASS；既有非轉換梁與普通樓板行為維持不變。；P2 手機頁頂瘦身（App.tsx）：於 <1024 px 改為單行橫向捲動工具列與構件分頁，固定頁頂高度由 260.5–292.5 px 降至 105.0 px（縮減逾 60%），全站手機按鈕高度 ≥ 44 px 且維持 0 px 水平溢出。；核對並統一屋宇署 PDF 頁碼（copPageLabel.ts、transferBeamDesign.ts、transferSlabDesign.ts、slabSolver.ts）：明確區分 BD CoP 2013（2020 年版：印刷頁 + 14 = PDF 頁）與 2024 年 4 月修訂 PDF（印刷頁 = PDF 頁）。
- **錯誤修正 (Fixed)**：修正轉換梁（transferBeamDesign.ts、beamSolver.ts）：全面逐一檢核所有啟用荷載工況的同源點載（含 extraPoint_kN）、線荷載、帶符號支座反力與彎剪，按確定性規則取主控包絡並保證排序不變（修復 TB-ENV-AB 誤判）；同時檢核左右雙側斜壓桿（修復偏心荷載漏檢較高應力側）；移除全部 1e-6 閾值平移（修復 TB-STRICT 邊界放水）。；修正轉換板（transferSlabDesign.ts、slabSolver.ts）：分開計算板底 d_bot,avg（上柱向下沖切／正彎矩）與板頂 d_top,avg（下柱向上沖切／負彎矩，修復 TP06）；實作 Eq. 6.40/6.41 柱面與 1.5d 不平衡彎矩 Mt 放大（修復 TP-M800 與 TP07 誤判 PASS）；實作 Fig. 6.15 邊／角柱截斷周界與上下柱 1.5d 受力區重疊檢出（修復 TP04／TP05）；實作 Fig. 6.14 開孔精確放射投影扣減（修復 TP08）；修正上柱向下沖切計入周界內同向面荷載並移除 1e-6 平移（修復 TP09／TP10）。；修正 A4 列印右上角狀態欄不當折行（Status: NOT ASSESSED 單行清晰顯示），並確保畫面與原生 A4 PDF 輸出完全一致。
- **移除／剷除 (Removed)**：移除轉換梁與轉換板輸出無條件全局 PASS 的舊邏輯，以及全部 1e-6 通過邊界平移容差。

### v0.15.1 (2026-12-09)
> 梁、板先顯示工程結果，3D 模型進入可視範圍才載入。轉換梁與轉換板停止操作後不再持續繪圖。Beam and Slab results no longer wait for offscreen 3D. Engineering formulas and verdict thresholds are unchanged.

- **新增 (Added)**：加入可重跑的手機／桌面載入及互動測試。Reproducible cold/warm, first 3D activation, idle rendering and slider benchmarks.
- **優化與更新 (Changed)**：梁板的 A4 計算書在叫用列印時才同步排版，直接使用最後一次輸入的工程結果。The print sheet is generated synchronously from the current result when printing, rather than on every slider edit.；梁板視口按需繪製；減少重複鋼筋繪圖、游標引起的工作區更新及連續寫入本機儲存。Beam/Slab render on demand; repeated geometry, cursor updates and input persistence do less work.；普通首頁不再預載例題初始化及完整更新日誌；保留即時工程數值及 CoP 來源。Example initialization and changelog history stay off the ordinary startup path.
- **錯誤修正 (Fixed)**：修正共用預載程式把 3D 套件帶入首頁的問題。Shared build helpers no longer pull Three.js into the initial entry.

### v0.15.0 (2026-12-09) `CoP 計算變動`
> 轉換結構專項升級：於梁（Beam）構件新增香港平台「轉換梁（Transfer Beam）」模式，並於樓板（Slab）構件新增「轉換板（Transfer Slab / Transfer Plate）」第 5 種結構系統，全面接入屋宇署《混凝土作業守則 2013》2024 年 4 月修訂版 Cl. 6.9 壓拉桿模型（Eq. 6.74–6.81）、Cl. 5.5(g) 相對側移限值 Hs/700、Cl. 6.1.2.5(g) 支座近距強化抗剪、上下雙重沖切抗剪（Cl. 6.1.5.7）與 3D 壓拉桿立體視口視覺化。

- **新增 (Added)**：新增轉換梁核心引擎 src/engine/transferBeamDesign.ts：自動識別深梁／壓拉桿工況（Cl. 5.2.1.1(a) l0/h ≤ 2.0 簡支／≤ 2.5 連續），執行 2024 年 4 月修訂 Cl. 6.9 壓拉桿校核（Cl. 6.9.2 斜壓桿角度 25°–60°、Eq. 6.74 壓桿 0.32 fcu、Eq. 6.75–6.77 節點 C-C-C/C-C-T/C-T-T、Eq. 6.79 整體支承承壓 0.40 fcu、Eq. 6.81 底部拉桿配筋 As,tie 與 Fig. 6.25 錨固要求、Cl. 6.9.3.5 雙面正交 0.25% 腹板抗裂鋼筋網）、Cl. 6.1.2.5(g) 支座強化抗剪 2d·vc/av、Cl. 9.9.1.3(b) 延性箍筋最大間距及 Cl. 5.5(g) 下層側移限值 Hs/700。；新增轉換板核心引擎 src/engine/transferSlabDesign.ts 與預設案例 HK_SLAB_PRESETS.transfer_plate：支援 600–4000 mm 厚轉換板、1–4 層多層鋼筋形心有效深度 dx/dy、上層轉換柱及下層四角承重柱雙重沖切抗剪（Cl. 6.1.5.7 柱邊 v0 ≤ min(0.8√fcu, 7.0) MPa 及 1.5d 臨界周長 v1）、Cl. 6.9 三維壓拉桿模型（斜壓桿角度、Eq. 6.74/6.79 承壓與 Eq. 6.81 底部雙向拉桿）、Table 9.1 / Cl. 6.9.3.5 最小配筋率與 Cl. 7.2.4 大體積混凝土早期水化熱警示。；新增獨立 Python 手算基準測試套件 src/engine/__tests__/transferBeamAndSlab.test.ts（TB-01–TB-05 與 TS-01–TS-04），涵蓋所有轉換梁／轉換板公式精度（< 0.5%）、Fail-Closed 邊界觸發與既有非轉換預設零迴歸驗證。
- **優化與更新 (Changed)**：升級 Beam 模組（ParamSidebar.tsx、BeamWorkspace.tsx、BeamViewport3D.tsx、beamSolver.ts）：新增「香港平台轉換梁」預設與側欄開關／上下柱尺寸／腹板腰筋參數、STM 狀態橫幅與 3D 上層轉換柱＋插筋＋下層承重柱＋Cl. 6.9 斜壓桿與拉桿視覺化，同時保持所有既有非轉換梁計算路徑零變動。；升級 Slab 模組（SlabParamSidebar.tsx、SlabWorkspace.tsx、SlabViewport3D.tsx、SlabAnalysisPanel.tsx、slabSolver.ts）：新增第 5 類「轉換板 Transfer Plate」選項、雙重沖切與 3D STM 狀態橫幅、2D 平面壓拉桿傳力路徑圖及 3D 上層轉換柱＋下層四角柱＋四向空間壓桿與雙沖切錐視覺化。

### v0.14.0 (2026-12-09) `CoP 計算變動`
> Phase 3 工程級傳力閉環與進階荷載：新增 1–10 層多層框架重力累積與 DIL 2011 Table 3.12 活載折減、接入香港《風力效應作業守則 2019》（Table 3.1 參考風壓插值、Eq. 2-1 樓層風力與 Cl. 2.2.2 ±0.05B 偶然扭轉）、為獨立基礎補齊開裂基底無拉力重分布與 BD CoP Foundations Cl. 2.5.4 抗傾覆／抗滑移安全係數檢核，並打通全閉環一鍵傳力（S1→板、B1/B2→梁、C1–C4→柱／基礎）與跨構件整套 A4 屋宇署計算書聯打預覽。

- **新增 (Added)**：新增多層框架與風荷載引擎 src/engine/projectWindMultiStorey.ts：支援 1–10 層樓層重力累積、DIL 2011 Table 3.12 多層活載折減（0%–40%）、CoP Wind 2019 Table 3.1 Q_z 分段線性插值、Eq. 2-1 層風力與 Cl. 2.2.2 ±0.05B 偏心扭轉放大，以及 HKCP Table 2.1 同時重力＋風載極限組合。；新增跨構件整套 A4 屋宇署計算書聯打視窗 src/components/CombinedProjectReportModal.tsx（動態懶載入），一鍵彙整全域重力平衡、多層風荷載總表與六大構件即時驗算結果並列印為 A4 PDF。；新增 Phase 3 獨立基準測試套件 src/engine/__tests__/phase3ProjectPadStability.test.ts（涵蓋單向／雙向開裂基底重分布、抗傾覆／抗滑移 FOS、Wind 2019 Table 3.1 及 5 層風載基準）。
- **優化與更新 (Changed)**：升級 src/engine/padFootingSolver.ts 與 PadFootingWorkspace.tsx：新增可選開裂基底無拉力壓力重分布（單向解析三角塊＋雙向 24×24 阻尼牛頓求解，預設維持 Fail-Closed 不破壞既有 PF4 守衛）及 BD CoP Foundations Cl. 2.5.4 / 4.3 整體抗傾覆（FOS ≥ 2.0）與抗滑移（FOS ≥ 1.5）檢核。；升級 ProjectWorkspace.tsx 與 App.tsx：補齊多層與 Wind 2019 參數面板及樓層風力表，並打通全閉環一鍵傳力按鈕（S1→Slab、B1/B2→Beam、C1–C4→Column 與 C1–C4→Pad Footing 連同風彎矩與水平剪力）。

### v0.13.0 (2026-12-09) `CoP 計算變動`
> Phase 2 構件工程深度拉齊與 3D 視覺升級：為結構牆補齊 HKCP-2020 Cl. 6.2.2 短牆／長細軸壓、24 層面內壓彎應變協調、面內抗剪、Cl. 9.6.3 水平筋、Cl. 9.9.3.1 軸壓比及多工況包絡；為樓梯補齊可選上下平台分段靜力、Eq. 6.70 整體有效跨、Table 6.3 抗剪、Table 7.3–7.4 + Cl. 6.6.2.1 撓度與陰角開裂配筋檢核；並全面升級牆／樓梯／基腳 Three.js InstancedMesh 3D 鋼筋籠。

- **新增 (Added)**：新增牆承載力引擎 src/engine/wallCapacity.ts：支援多工況包絡（LC-1/2/3，全停用時 Fail-Closed）、Table 6.15 長細限值、Eq. 6.59 與 Cl. 6.2.1.3 平面外長細附加彎矩、24 層纖維面內 N–M 應變協調、Table 6.3 + 水平筋面內抗剪及 Eq. 9.8 延性軸壓比檢核。；新增樓梯進階設計引擎 src/engine/stairDesign.ts：支援可選上下平台、Eq. 6.70 整體現澆有效跨度、分段均布荷載平衡、Table 6.3 無箍筋腰板抗剪（下限 0.67、fcu 上限 80 MPa）、Table 7.3–7.4 + Cl. 6.6.2.1 撓度及 Cl. 8.4.4 陰角交叉錨固長計算。；新增基準測試 src/engine/__tests__/phase2WallStair.test.ts 並通過獨立 Python 手算驗證。
- **優化與更新 (Changed)**：WallVisuals.tsx、StairVisuals.tsx 與 PadFootingVisuals.tsx 全面採用 THREE.InstancedMesh 繪製雙面／雙向 3D 鋼筋籠（符合 60 FPS 與 threejs-engineering-viz 色票標準），樓梯 3D 並即時同步上下平台幾何。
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
