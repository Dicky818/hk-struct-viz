# HKStructViz — 香港屋宇署 CoP 互動式 3D 結構分析與設計平台

<!-- AUTO-VERSION-START -->
![Version](https://img.shields.io/badge/version-v0.22.0-2563EB?style=flat-square) ![Updated](https://img.shields.io/badge/updated-2027--01--02-0F766E?style=flat-square)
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
- **統一七大構件三欄深色介面與可重用排版 Skill（`v0.8.0–v0.19.0`）**：Beam、Column、Slab、Wall、Staircase、Pad Footing 及 Pile Cap 全面對齊統一三欄佈局（左參數側欄、中 4 格 KPI＋3D／2D 模型＋同步內力圖、右屋宇署 CoP 公式溯源抽屜），並固化為 [hkstructviz-element-layout Skill](skills/hkstructviz-element-layout/SKILL.md)。
- **階段 A：單一數據源算例庫（`v0.9.0` → `v0.19.0` 共 35 算例）**：內建全部 7 大構件共 **35 個完整獨立算例（`BM1–BM5`、`CL1–CL5`、`SL1–SL5`、`WL1–WL5`、`ST1–ST5`、`PF1–PF5`、`PC1–PC5`）**，支援網址深度連結（如 `?example=ST1`、`?example=PF1`、`?example=PC1`）、未儲存修改三選一保護、即時欄位差異比對與一鍵還原，並經獨立 Python 第一性原理腳本（`scripts/verify_worked_examples.py`）完成 **145 項**核對（誤差 `< 0.5%`）。
- **階段 B：「工程模型 Project」可追溯重力荷載傳遞（`v0.10.0`）**：實作單層純重力傳力鏈 `1-Way Slab S1 (4m×6m) → Simply-Supported Beams B1/B2 (6m) → Columns C1–C4`，支援 **283.2000 kN** 全域垂直平衡檢核（殘差 `≤ 0.0001 kN`）、符號轉換預覽確認、待重算（Stale）傳播與列印封鎖、7 項防錯守衛及一鍵傳送至獨立基礎。
- **階段 C：獨立基礎（Pad Footing）模組（`v0.11.0`）**：新增第 6 個核心構件（單柱剛性矩形基礎，遵循屋宇署《基礎作業守則 2017（2024 版 + 2025 年 9 月修訂）》Cl. 4.2–4.4.1 與《混凝土 2013》Cl. 6.7.1–6.7.2），強制輸入岩土容許承載力與依據（無隱藏預設）、嚴格分離 SLS 地基承壓與 ULS 淨反力 RC 設計、基底脫空 Fail-Closed 封鎖（2D 反力雲圖紅斜線標示，絕不歸零），並採獨立誠實檢核表（沉降與滑移／傾覆標示 `NOT ASSESSED`）。
- **階段 D：樁承台（Pile Cap）模組（`v0.19.0`）**：新增第 7 個核心構件（2 樁深梁式、3 樁等邊切角三角形及 4 樁矩形剛性樁承台，遵循《混凝土 2013》Cl. 6.7.3／Fig. 6.19／Table 6.3／Cl. 8.4.4 與《基礎作業守則 2017》第 5 章，精確對標 IVE CON4339 CH7 §7.2.4 與 Q.3），支援剛性承台雙向偏心 SLS/ULS 反力、桁架類比拉力、0.2φ 增強抗剪（`2d/av` 與 `1.5d/av`）、`L/φ > 3` 之 `1.5φ` 拉力帶／`3φ` 剪力帶折減與 `1.5d` 柱周沖切，並嚴格落實缺 `P_allow`／拉力樁受拔／兩樁 `My ≠ 0` Fail-Closed 封鎖與 `NOT ASSESSED` 岩土邊界聲明。
<!-- AUTO-MANUAL-START -->
- **《HKStructViz v0.22.0 結構工程師使用說明書（繁中加英文）》PDF（每版自動同步）**：由單一數據源快照與最新變更摘要自動以 Typst 編譯生成（[`public/HKStructViz-User-Manual-v0.22.0.pdf`](public/HKStructViz-User-Manual-v0.22.0.pdf)），點擊網頁右上角「說明書 Manual PDF」按鈕即可下載，完整涵蓋七大鋼筋混凝土構件（含樁承台 Pile Cap）全部 35 個算例、轉換梁／轉換板、D2-SLAB-01 三階段樓板抗剪與沖切指南、工程模型傳力基準、6 大工程合理性手算核對法則與屋宇署 CoP／CEDD Geoguides 1–7 對照表。
<!-- AUTO-MANUAL-END -->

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

三維截面模型的材料假設、迭代、測試及限制見 [Column interaction model notes](docs/COLUMN_INTERACTION_MODEL_AUDIT.md)。以上數值模型及測試均不代替註冊結構工程師審核。

## 同一算例覆核：Slab／Column

- **[Slab：4 m 簡支板自重開／關](https://dicky818.github.io/hk-struct-viz/?example=slab-uls)**：厚 160 mm，附加恆載 2 kN/m²，活載 3 kN/m²。開啟自重的貢獻為 `0.160 × 24.5 = 3.920 kN/m²`，關閉後為零。`g_k` 由 5.920 變 2.000 kN/m²；`n_d` 由 13.088 變 7.600 kN/m²。乘 1.000 m 分析板帶寬，`w_strip` 由 13.088 變 7.600 **kN/m**；本例跨中每米板寬彎矩由 26.176 變 15.200 kNm/m。關閉自重不會改變板厚、跨度、附加恆載或活載輸入。1 m 比較板帶不是整幅板、平板柱帶或單條肋。
- **[Column：同工況、同截面的作用組](https://dicky818.github.io/hk-struct-viz/?example=column-actions)**：LC-A／S1 的已分項需求為 `N=+1000 kN, Mx=−56 kNm, My=+62 kNm`（正 N 為壓）。按專案局部軸，600 和 400 kN 分別作用於 `(x,y)=(+0.05,−0.12)`、`(+0.08,+0.04) m`：`Mx=600(−0.12)+400(+0.04)`、`My=600(+0.05)+400(+0.08)`。此為合力手算，**不代表該點已通過抗彎**；同一 LC-A 中，模型逐軸選取設計彎矩，實際採用 `N=+1000 kN, Mdx=−90 kNm, Mdy=+95 kNm` 計算 DCR，不是 S1 的同截面作用。

## Wall：全牆作用與每米豎筋 / First-order wall analysis

[開啟 6 m 結構牆算例及圖表](https://dicky818.github.io/hk-struct-viz/?example=wall-cantilever)。實心、等截面、底固頂自由，單一面內工況 LC-1。可直接修改尺寸、已分項頂部水平力、沿牆高的已分項均布水平荷載和頂部軸力，或切換牆身自重。3D 模型、BMD/SFD/AFD、計算卡及列印使用同一截面座標 `z`，由固定底向上。無 WebGL 時提供立面及平面圖。

- **全截面**：H = 6 m，L = 3 m，t = 250 mm；P = +120 kN，q = +10 kN/m，Nₜ = +600 kN（壓為正）。`a = H − z`；`V = P + qa`，`M = Pa + qa²/2`。A = 0.75 m²，牆身自重 = 24.5 × 0.75 = 18.375 kN/m。γG = 1.4 僅乘自重；牆底 **N = +754.35 kN、V = +180 kN、M = +900 kN·m**。關閉自重，N 變 +600 kN，V 及 M 不變。此 6 m 算例是專案獨立示例，不是摘錄手冊的例題。
- **每米牆帶**：在非搭接區、兩面均勻且等量，每面 T12 @ 200 mm 時，`As,prov = 2 × (π × 12²/4) × 1000/200 = 1130.973 mm²/m`。0.4% 最小值為 1000 mm²/m。僅比對垂直筋面積與間距，並非軸彎或抗剪承載力；不代表整牆通過。
- **適用範圍**：[Concrete CoP 2013 (2020 Edition), Cl. 6.2.2.2(d)，印刷 p.86／PDF 100](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=100) 容許從單牆靜力求面內彎矩，以上是平衡推導，不是編號規範式。[Cl. 5.4，p.43／PDF 57](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=57) 要求從整體分析分配結構牆側力；本版只接收已分配荷載，沒有自動風壓或側力分配。構件定義 L/t > 4，等於 4 本模組停止；[Cl. 9.6.1–2，pp.143–144／PDF 157–158](https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf#page=157) 的詳圖範圍另寫為 ≥ 4。開孔、耦合牆、面外／二階、邊界構件、完整強度／延性及 SLS **未檢核**。
- **手冊與守則分列**：香港房屋委員會網站的 [*Manual for Design and Detailing of Reinforced Concrete to the Code of Practice for Structural Use of Concrete 2013*，September 2013，§7 Walls，p.106／PDF 110](https://www.housingauthority.gov.hk/common/pdf/business-partnerships/resources/concrete.pdf#page=110) 為解說及算例來源；[Worked Example 7.1，p.108／PDF 112](https://www.housingauthority.gov.hk/common/pdf/business-partnerships/resources/concrete.pdf#page=112) 是軸力＋面內彎矩**截面設計**，不是本版內力或承載力驗證。以現行屋宇署 CoP 及適用修訂為準。[本專案規範技能及手冊索引](.agents/skills/hk-bd-cop-structural/SKILL.md)。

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

## 專案自訂 Skills 索引（`.agents/skills/`）

| Skill 名稱 | 路徑 | 用途說明 |
| :--- | :--- | :--- |
| **hk-bd-cop-structural** | [`.agents/skills/hk-bd-cop-structural/SKILL.md`](.agents/skills/hk-bd-cop-structural/SKILL.md) | 香港屋宇署 CoP Concrete 2013（含 2022–2024 修訂）、DIL 2011、Wind 2019 及 HKHA RC Manual 規範條文與公式溯源基準。 |
| **github-release-changelog-sync** | [`.agents/skills/github-release-changelog-sync/SKILL.md`](.agents/skills/github-release-changelog-sync/SKILL.md) | 純靜態 GitHub Pages 發布 SOP（SemVer、Changelog、README 同步、測試與建置門禁）。 |
| **structural-qa-benchmark** | [`.agents/skills/structural-qa-benchmark/SKILL.md`](.agents/skills/structural-qa-benchmark/SKILL.md) | HKIE 手冊與房委會 RC 手冊標準算例基準驗算協議（誤差控制 < 0.5%）。 |
| **threejs-engineering-viz** | [`.agents/skills/threejs-engineering-viz/SKILL.md`](.agents/skills/threejs-engineering-viz/SKILL.md) | 五大構件 3D 模型座標、鋼筋色標、BMD 受拉側向下慣例與同步內力圖視覺標準。 |
| **rc-element-refinement** | [`.agents/skills/rc-element-refinement/SKILL.md`](.agents/skills/rc-element-refinement/SKILL.md) | RC 構件逐輪精修方法論（公式 → 數值代入 → 逐步推導與來源、工況包絡與列印一致）。 |
| **hkstructviz-element-layout** | [`.agents/skills/hkstructviz-element-layout/SKILL.md`](.agents/skills/hkstructviz-element-layout/SKILL.md) | 五大構件統一深色三欄佈局規範、設計 Token、Fail-Closed 與 A4 列印模板。 |
| **structural-calculation-audit** | [`.agents/skills/structural-calculation-audit/SKILL.md`](.agents/skills/structural-calculation-audit/SKILL.md) | 更新後獨立計算與決策邏輯稽核協議（Pilot A/B/C、嚴格 PASS/FAIL 門檻紀律、舊檔缺欄、4/4 突變驗證及歷史影響分軌結案）。 |

## 最新版本更新總結（Recent Changelog）

<!-- AUTO-CHANGELOG-START -->
### v0.22.0 (2027-01-02)
> Wave C 單一數據源雙軌專業工程教科書大升級：建立統一教科書數據源 textbookData.json，同時驅動全新「線上互動專業教科書閱讀器 OnlineTextbookReader」（預設護眼紙本淺色模式並可切換深色模式、支援條文／關鍵字即時搜尋、KaTeX 公式編號、6 幅原生向量工程示意圖、PolyU CSE30310 連續三跨 T 形梁 ABCD 專題及全 35 個單一數據源算例一鍵載入工作區，採懶載入對梁首屏體積零負擔）與全新大學教科書風格 Typst 排版 PDF（真正 Typst 數學排版、動態章節頁首、章首學習目標與屋宇署條文框、向量 SVG 插圖、第 11 章預應力混凝土導論、附錄 A 全 39 份香港屋宇署官方規範與已修正之 CEDD Geoguides 1–7 總目、附錄 B PolyU 標準鋼筋截面積與雙肢箍筋 Asv/sv 查表及附錄 C 6 大手算核對法則）。Wave C delivers the single-source dual-output university textbook upgrade: textbookData.json powers both a lazy-loaded Online Interactive Textbook Reader (default Paper Light mode + Dark Slate toggle, live clause/keyword search, numbered KaTeX equations, 6 native vector SVG diagrams, PolyU Lecture 5 continuous T-beam ABCD + all 35 worked examples with one-click 'Load in Workspace', zero impact on Beam startup budget) and an upgraded academic Typst Textbook PDF (true Typst display math, running chapter headers, chapter openers, vector SVG figures, Ch. 11 Pre-stressed Concrete overview, Appendix A all 39 HK BD publications + corrected CEDD Geoguides 1–7, Appendix B PolyU standard rebar area/spacing/Asv/sv tables, and Appendix C sanity-check rules).

- **新增 (Added)**：新增單一數據源專業結構工程教科書資料庫（src/data/textbookData.json、src/data/textbookTypes.ts、scripts/build_textbook_data.py），涵蓋 11 大章節（含第 11 章 PolyU CSE30310 Lectures 11–12 預應力混凝土導論）、PolyU Lecture 5 三跨連續 T 形梁 ABCD 專題算例（含可載入 BeamInputs）、香港屋宇署官方 39 份作業守則／手冊／指引完整總目、CEDD Geoguides 1–7，以及 PolyU Lecture 8 標準鋼筋截面積（1–12 支、mm²/m、雙肢箍筋 Asv/sv）精確數據表。Added single-source textbookData.json covering 11 chapters, PolyU Lec 5 Continuous T-Beam ABCD case study, Ch. 11 Pre-stressed Concrete overview, all 39 HK BD publications + CEDD Geoguides 1–7, and PolyU Lec 8 standard rebar tables.；新增懶載入「線上專業教科書閱讀器」OnlineTextbookReader.tsx 與向量示意圖元件 TextbookDiagrams.tsx（App.tsx 頂部新增「線上教科書 Textbook」入口並支援 ?manual=1 / #textbook 深連）：預設紙本淺色模式（附深色切換與 A-/A/A+ 字級）、側欄章節目錄、條文／算例／規範即時搜尋、編號 KaTeX 公式、教學提點盒（原則原理／屋宇署條文精要／工程警戒）、一鍵載入 35 算例及 PolyU 連續 T 梁至互動工作區，並保留右上角「下載 PDF」按鈕。Added lazy-loaded OnlineTextbookReader.tsx (default Paper Light mode, Dark toggle, live search, KaTeX math, SVG diagrams, interactive Appendices A–C, and one-click workspace loaders) with zero Beam startup bundle impact.；新增印刷級向量 SVG 工程圖表生成器 scripts/generate_manual_diagrams.py（輸出 6 幅向量圖至 scripts/manual/diagrams/*.svg），並升級 scripts/manual/report-theme.typ 與 scripts/build_bilingual_manual_typ.py，以真正 Typst 數學排版（$ ... $）、動態章節頁首、章首學習目標與屋宇署條文卡、教學提點框與向量插圖編譯 HKStructViz-User-Manual-v0.22.0.pdf。Added print-ready vector SVG generator and upgraded Typst theme/compiler to genuine university textbook typography with true math, running headers, chapter openers, callout boxes, and vector figures.；新增 Wave C 自動化測試套件 src/components/__tests__/waveCTextbook.test.tsx，驗證單一數據源完整性（11 章、39 份 BD 規範、KaTeX 公式零錯誤、鋼筋面積 πφ²/4 精確一致）、線上閱讀器紙本預設模式與 App 頂部雙入口。Added Wave C regression tests verifying textbook data integrity, KaTeX validity, rebar area precision, Paper Light default mode, and dual Online/PDF header entries.
- **優化與更新 (Changed)**：升級 PDF 說明書整體結構為三篇 11 章加三附錄（Part I 極限狀態與耐久性／錨固／裂縫理論、Part II 七大 RC 構件設計＋35 單一數據源算例＋PolyU ABCD 專題、Part III 工程傳力與預應力導論、附錄 A–C），同步保持 35/35 算例與 145/145 獨立 Python 驗算完全一致。Restructured the compiled PDF manual into a 3-part, 11-chapter, 3-appendix university textbook while preserving 100% single-source parity across all 35 worked examples.
- **錯誤修正 (Fixed)**：修正舊版 PDF 說明書附錄中對 CEDD Geoguide 6 與 Geoguide 7 名稱誤植（更正為 Geoguide 6：加筋土結構與斜坡設計；Geoguide 7：泥釘設計與施工），使線上閱讀器與 PDF 100% 對齊土力工程處官方出版品。Fixed inaccurate Geoguide 6 & 7 titles in the legacy manual PDF by sourcing directly from the verified CEDD GEO catalogue.
- **移除／剷除 (Removed)**：移除舊版 public/HKStructViz-User-Manual-v0.21.0.pdf，由全新教科書排版之 public/HKStructViz-User-Manual-v0.22.0.pdf 取代。Replaced legacy v0.21.0 manual PDF with the new textbook-grade v0.22.0 PDF.

### v0.21.0 (2027-01-02) `CoP 計算變動`
> Wave B 全面重構全 7 大構件屋宇署 CoP 公式溯源抽屜、精簡梁翼緣寬度視覺化呈現，並實作 PolyU CSE30310 實戰細部與正常使用檢核：將梁、柱、板、牆、樓梯、獨立基礎與樁承台 7 個工作區的右側規範抽屜統一收斂至全新 UnifiedCopDrawer，改採「主結果 → 公式 → 實算代入 → 一鍵直開屋宇署官方 PDF 頁碼」直觀三層排版，附設「全部展開／收合」與分類篩選標籤；新增 BeamFlangePanel 即時 T/L 形截面 SVG 示意圖與三候選值比較卡片並精簡 b_eff 算式；新增 hkcpDetailing.ts 引擎並即時接入梁工作區，提供 HKCP Table 4.2 耐久性保護層與最低混凝土等級檢核、Table 8.3–8.4 受拉／受壓錨固與 1.0×/1.4×/2.0× 搭接長度計算，以及 Cl. 7.2 Eq. 7.1–7.2(a) 直接表面裂縫寬度 wk（0.3 mm / 儲水 0.2 mm 限值）檢核；同步修復剪力牆工作區誤重複渲染兩次 3D/SVG 視覺元件之缺陷。Wave B unifies the HK BD CoP formula provenance drawer across all 7 RC elements via UnifiedCopDrawer (direct Formula -> Substitution -> clickable official BD PDF chip, Expand/Collapse All, category filter pills, and progressive disclosure), introduces the visual BeamFlangePanel (live T/L SVG schematic + 3-candidate min comparison grid), adds PolyU CSE30310 live HKCP detailing & SLS checks (Table 4.2 durability cover, Table 8.3–8.4 anchorage/lap lengths, and Cl. 7.2 Eq. 7.1–7.2a direct surface crack width wk) wired directly into Beam workspace & A4 print sheet, and fixes a duplicate WallVisuals render defect.

- **新增 (Added)**：新增全站統一屋宇署 CoP 溯源抽屜元件 UnifiedCopDrawer.tsx，直接呈現「標題＋主數值＋狀態」→「公式 Formula → 代入 Substitution → 可點擊屋宇署官方 PDF 頁碼晶片」→「可摺疊詳細推導、適用條件與審計備註（列印自動全展開）」，並提供「全部展開／全部收合」與分類篩選按鈕。Added UnifiedCopDrawer.tsx shared across all 7 RC elements with direct Formula -> Substitution -> clickable BD CoP PDF link hierarchy, Expand/Collapse All, category filter pills, and print-safe progressive disclosure.；新增梁有效翼緣視覺化卡片 BeamFlangePanel.tsx（Cl. 5.2.1.2 Eq. 5.1–5.3）：即時繪製 T/L 形截面 SVG 示意圖（標示 bw、hf、可用板淨距 bi 與有效寬度 beff）、三候選值（0.2bi+0.1lpi、0.2lpi、bi）主控最小值卡片與 Note 1(a) 剪力標記，取代原本近 90 行純文字段落。Added BeamFlangePanel.tsx with live T/L-beam SVG schematic, 3-candidate comparison grid highlighting the governing minimum, and collapsible code assumption disclosures.；新增香港混凝土細部與正常使用極限狀態引擎 src/engine/hkcpDetailing.ts（對標 HKCP-2013 2020 版與 PolyU CSE30310 Lectures 5 & 7）：實作 Table 4.1–4.2 耐久性保護層與最低混凝土等級（Cond. 1–5 與儲水結構）、Cl. 8.4.4 / 8.7.3 Table 8.3–8.4 握裹應力（fcu 上限 60 MPa）、受拉／受壓錨固與 1.0×/1.4×/2.0×/1.25× 搭接長度（含 max(15φ, 300 mm) 下限），以及 Cl. 7.2 Eq. 7.1–7.2(a) 直接表面裂縫寬度 wk 與 Table 7.1 限值（0.3 mm / 儲水 0.2 mm），並即時接入梁側欄、右側 CoP 抽屜與 A4 列印計算書。Added hkcpDetailing.ts implementing Table 4.2 durability cover, Table 8.3–8.4 anchorage/lap lengths, and Cl. 7.2 Eq. 7.1–7.2(a) direct surface crack width wk, live-wired into Beam sidebar, CoP drawer, and A4 print sheet.；新增 Wave B 引擎與元件回歸測試（src/engine/__tests__/hkcpDetailing.test.ts、src/components/__tests__/waveBDrawerAndFlange.test.tsx），驗證 Table 4.2／8.3–8.4／Eq. 7.1 基準手算值、UnifiedCopDrawer 跨 7 構件整合、BeamFlangePanel SVG 與剪力牆單一視口守衛。Added Wave B engine and component regression tests covering hkcpDetailing, UnifiedCopDrawer across all workspaces, BeamFlangePanel, and Wall single-viewport guard.
- **優化與更新 (Changed)**：將全部 7 大構件工作區（CopDrawer.tsx 涵蓋梁／柱／板，以及 PadFootingWorkspace.tsx、PileCapWorkspace.tsx、WallWorkspace.tsx、StairWorkspace.tsx）全面遷移至 UnifiedCopDrawer，消除 5 套重複抽屜排版並統一屋宇署 PDF 頁碼直連體驗。Migrated all 7 RC workspaces onto UnifiedCopDrawer, eliminating 5 separate hand-rolled drawer shells.；精簡 beamFlangeTrace.ts 翼緣對照算式（由 12 行精簡為 4 行重點代入，保留完整中英備註與手動自重寬度防重計提示）及 ParamSidebar.tsx 自重寬度編輯器。Streamlined beamFlangeTrace.ts comparison substitution to 4 concise lines and tightened SelfWeightWidthEditor in ParamSidebar.tsx.；將樓梯進階檢核步驟（Eq. 6.70 平台、Table 6.3 無箍筋抗剪、Table 7.3–7.4 撓度、橫向分布筋與 Cl. 8.4.4 陰角錨固）由中央主欄移入右側 UnifiedCopDrawer，令中央介面專注 KPI、3D／切面圖與同截面內力。Moved Stair extended check steps cleanly from the center pane into the right-side UnifiedCopDrawer.
- **錯誤修正 (Fixed)**：修復 WallWorkspace.tsx 因先前重複貼上而於中央欄連續渲染兩組 3D WebGL 視口與 SVG 內力圖（<WallVisuals>）的效能與畫面重疊缺陷。Fixed duplicate <WallVisuals> rendering bug in WallWorkspace.tsx that mounted two WebGL canvases and SVG diagram sets back-to-back.
- **移除／剷除 (Removed)**：移除 PadFootingWorkspace、PileCapWorkspace、WallWorkspace 與 StairWorkspace 內 4 套重複手寫右側 CoP 抽屜樣板碼及舊版 public/HKStructViz-User-Manual-v0.20.0.pdf。Removed 4 duplicate hand-rolled right-pane CoP drawer implementations and superseded v0.20.0 manual PDF.

### v0.20.0 (2027-01-02)
> Wave A 全站止血修復、核心模組深化與 GitHub 倉庫大瘦身：修復「工程模型 Project」分享網址誤輸出梁連結、獨立基礎 CoP 卡片點擊展開失效、樁承台展開邏輯顛倒、剪力牆頂部過時矛盾橫幅及多處輸入框清空跳回最小值等 5 項缺陷；移除過時且含死連結之頂部 v0.6.1 驗算條；將 8 處重複 Table 6.3 混凝土抗剪強度 vc 收斂至唯一標準模組 evaluateTable63Vc、將 5 套重複滑桿統一至 NumericParamField、新增「工程模型 → 樁承台」一鍵荷載傳送；升級 GitHub Actions 加入 PR 自動測試並更新至 Node 24 相容版本，同時封存並清理 113 MB 歷史原始稽核錄影與日誌（倉庫 docs/ 由 114 MB 瘦身至 1.6 MB）。Wave A foundation release: fixes 5 Must-Fix UI/URL bugs, removes the stale v0.6.1 top audit bar, consolidates 8 duplicate Table 6.3 vc implementations into canonical evaluateTable63Vc and 5 duplicate sliders into NumericParamField, wires Project-to-Pile-Cap handoff, adds pull_request CI checks with upgraded Actions, and slims docs/audits from 114 MB to 1.6 MB (raw artifacts archived at tag archive/audit-artifacts-v0.19).

- **新增 (Added)**：新增唯一正規 Table 6.3 混凝土抗剪核心函式 evaluateTable63Vc（src/engine/hkcpMaterials.ts），統一輸出 ρ 限幅 [0.15, 3.0]、尺寸係數下限（有合格最小箍筋 1.0／無箍筋 0.67）與 Note 3 高強上限 80 MPa，並由全站 8 個求解器共用。Added canonical evaluateTable63Vc in hkcpMaterials.ts as the single source of truth shared across all 8 shear solvers.；「工程模型 Project」新增「傳送至樁承台 · Send to Pile Cap」一鍵按鈕（App.tsx、ProjectWorkspace.tsx），直接傳遞多層特徵恆載 Gk、Table 3.12 折減活載 Qk 與風載彎矩至第 7 構件（嚴格保留 P_allow Fail-Closed 守衛）。Added Project-to-Pile-Cap load handoff passing characteristic Gk, Table 3.12 reduced Qk, and wind moments while preserving Fail-Closed P_allow guards.；新增工程模型分享網址編碼與啟動還原函式（projectShareUrl、loadProjectFromHash，useProjectStore.ts）及 Wave A 引擎與介面回歸測試（waveAConsolidation.test.ts / .tsx）。Added Project #state= share URL encode/hydration and Wave A regression tests.；GitHub Actions（.github/workflows/deploy.yml 與技能樣板）新增 pull_request 自動測試與首屏預算檢查觸發，並全面升級至 actions/checkout@v7、setup-node@v7、configure-pages@v6、upload-pages-artifact@v5 與 deploy-pages@v5。Added pull_request CI trigger and upgraded all GitHub Actions to Node 24-compatible major releases.
- **優化與更新 (Changed)**：合併全站 5 套重複滑桿／數值輸入元件（ParamSidebar、PadFootingWorkspace、PileCapWorkspace、ProjectWorkspace）至單一共用 NumericParamField.tsx，徹底修正清空輸入欄位時即時跳回最小值的輸入卡頓問題。Consolidated 5 duplicate slider/numeric inputs onto shared NumericParamField.tsx with smooth draft editing.；全站定調維持香港工程師習慣之繁英雙語並列介面，移除未接線之死語系切換方法 setLang（useAppUiStore.ts）；將根目錄 COLUMN_INTERACTION_MODEL_AUDIT.md 整理移入 docs/。Retained side-by-side Zh-HK/En bilingual UI, pruned dead setLang setter, and relocated COLUMN_INTERACTION_MODEL_AUDIT.md into docs/.
- **錯誤修正 (Fixed)**：修復 elementTransfer.ts buildActiveShareUrl 於「工程模型 Project」頁面漏判分支而誤複製梁（Beam）分享網址之錯誤。Fixed buildActiveShareUrl falling through to Beam when sharing from the Project workspace.；修復 PadFootingWorkspace.tsx 右側 CoP 卡片點擊無反應及 PileCapWorkspace.tsx 展開條件相反之介面缺陷，並保留列印（print:block）全展開保證。Fixed dead click toggle in PadFootingWorkspace and inverted expansion logic in PileCapWorkspace while keeping full A4 print output.；修正 WallWorkspace.tsx 頂部範圍橫幅與下方 v0.13.0 Cl. 6.2.2 軸壓／24 層面內 N–M／抗剪檢核互相矛盾的過時文案，明確區分已檢核項目與 NOT ASSESSED 項目。Updated WallWorkspace scope banner to accurately reflect implemented Cl. 6.2.2 capacity & shear checks.；移除 App.tsx 頂部過時且在獨立基礎／工程模型會導向無效連結（?example=audit-pad-footing / audit-project）之永久 v0.6.1 驗算橫幅。Removed stale top v0.6.1 audit strip containing broken links on Pad Footing and Project tabs.
- **移除／剷除 (Removed)**：將 docs/audits/ 內 113 MB 歷史原始錄影（.webm）、截圖（.png）、日誌（.log/.exit）與中間檔封存於 Git Tag archive/audit-artifacts-v0.19 後移出主線（保留全數 REPORT.md 與 Vitest 回歸測試 JSON 基準檔），令 docs/ 由 114 MB 瘦身至 1.6 MB。Archived 113 MB of raw audit binaries/logs to tag archive/audit-artifacts-v0.19 and slimmed docs/ to 1.6 MB while retaining all markdown reports and test fixtures.；刪除 4 個零引用歷史腳本（scripts/compute_manual_examples.ts、qa_beam_station_design_parity.cjs、qa_audit061_browser.py、replay_audit061.mjs）及舊版 public/HKStructViz-User-Manual-v0.19.0.pdf。Removed 4 obsolete zero-ref scripts and superseded v0.19.0 manual PDF.

### v0.19.0 (2026-12-27) `CoP 計算變動`
> Phase 3 新增第 7 個核心鋼筋混凝土構件「樁承台 Pile Cap（Cl. 6.7.3 桁架類比與 CoP Foundations 2017 第 5 章）」：完整支援 2 樁深梁式、3 樁等邊切角三角形及 4 樁矩形剛性樁承台，精確對標 IVE CON4339 CH7 §7.2.4 與自測題 Q.3，涵蓋剛性承台雙向偏心 SLS/ULS 單樁反力、桁架拉力類比（T=FL/4d、FL/9d、FL/8d）、L/φ > 3 之 1.5φ 拉力帶與 3φ 剪力增強帶折減、柱周 u0 壓剪、樁內緣入內 0.2φ 增強抗剪（2d/av 與 1.5d/av）、條件式 1.5d 柱周沖切及 Cl. 8.4.4 端面上彎錨固；同步內建 3D 壓拉桿模型、2D 平面／桁架立面 SVG、原生 A4 白紙黑字列印、PC1–PC5 單一數據源算例庫（擴充至 35/35 例、145 項獨立 Python 第一性原理核對）及 v0.19.0 雙語說明書專章。Phase 3 adds the 7th core RC element — Pile Cap (HKCP-2013 Cl. 6.7.3 & CoP Foundations 2017 Ch. 5) — supporting 2-, 3-, and 4-pile rigid caps with Fail-Closed tension-pile and P_allow/GI guards, 3D strut-and-tie & 2D plan/truss visuals, native A4 print, PC1–PC5 worked examples (35/35 total, 145/145 Python checks), and updated v0.19.0 bilingual Typst manual.

- **新增 (Added)**：新增樁承台完整求解引擎（src/engine/pileCapSolver.ts）與狀態管理（src/store/usePileCapStore.ts）：支援 2 樁、3 樁（精確六頂點等邊切角三角形面積與切面寬度）與 4 樁剛性承台；涵蓋 SLS/ULS 剛性承台單樁反力分配、可選承台自重（24.5 kN/m³）、桁架類比拉力與 Table 9.1 配筋界限、L/φ > 3 精確截斷 3φ/1.5φ 拉力與剪力帶加權、柱周 u0 壓剪、Fig. 6.19 0.2φ 增強抗剪（Table 6.3 無箍筋 0.67 下限與 80 MPa 上限；2 樁 2d/av、3/4 樁 1.5d/av）、Cl. 6.7.3.3 線性 ±0.3φ 插值 1.5d 沖切檢核及 Cl. 8.4.4 樁心外受拉錨固 L_anc。Added full Pile Cap solver (pileCapSolver.ts) and fail-closed Zustand store (usePileCapStore.ts) covering 2-, 3-, and 4-pile caps under HKCP-2013 Cl. 6.7.3 & CoP Foundations 2017 Ch. 5.；嚴格落實樁承台 Fail-Closed 與誠實範圍守衛：未輸入單樁容許承載力 P_allow 或岩土／試樁依據（含舊檔 JSON／分享網址匯入）、出現負反力受拉拔樁（P_min < 0）、兩樁面外彎矩 My ≠ 0 或基樁重疊（L ≤ φ）一律封鎖輸出 BLOCKED；單樁岩土承載力及群樁沉降／水平抗力明示 NOT ASSESSED。Enforced Fail-Closed BLOCKED guards for missing P_allow/GI provenance, tension/uplift piles (P_min < 0), 2-pile out-of-plane My != 0, and overlapping piles, while marking pile geotechnical capacity and group settlement/lateral response NOT ASSESSED.；新增樁承台互動工作區（PileCapWorkspace.tsx）與 3D/2D 視覺元件（PileCapVisuals.tsx）：整合 Three.js 擠出承台與 3D 壓桿／拉桿／條件 1.5d 沖切框線視口、並排 2D 平面基樁反力圖與桁架立面詳圖 SVG、4 格 KPI 卡片、右側 6 步 KaTeX CoP 條文溯源抽屜及原生 A4 白紙黑字列印表（含 BLOCKED 頁首聯動）。Added PileCapWorkspace.tsx and PileCapVisuals.tsx with Three.js 3D strut-and-tie viewport, 2D plan/truss SVG, 4-card KPIs, 6-step KaTeX provenance drawer, and native A4 print sheet.；單一數據源算例庫擴充至 7 大構件共 35 個算例（新增 PC1–PC5：PC1 IVE CH7 §7.2.4 基準暨 Q.3 練習、PC2 兩樁偏心含自重與 2d/av、PC3 等邊三樁 T=FuL/9d、PC4 大樁距 L/φ=4.50 觸發 1.5d 沖切與 3φ 帶折減、PC5 傾覆拉力樁 Fail-Closed 封鎖）；新增單元測試、SSR 元件測試及 33 項獨立 Python 核對（總計 145/145 通過），並於雙語說明書增設樁承台專章與參考規範文件（cop-foundations-2017.md §3）。Expanded Worked Examples Library to 35 examples (adding PC1–PC5) with unit/component tests, 33 new independent Python checks (145/145 total), a dedicated Pile Cap manual chapter, and CoP Foundations 2017 Ch. 5 skill reference.
- **優化與更新 (Changed)**：頂部導覽列（App.tsx）、算例庫視窗（WorkedExamplesModal.tsx）、JSON／網址匯入匯出（elementTransfer.ts）與主動算例橫幅（ActiveExampleBannerHost.tsx）全面接入第 7 構件「樁承台 Pile Cap」，並保持程式碼分割使梁首屏啟動體積不受影響。Wired Pile Cap across App navigation, Worked Examples Modal, JSON/URL transfer, and Active Example Banner while preserving lazy code-splitting for Beam initial startup budget.；更新發版守衛腳本（sync_release.mjs）與雙語 Typst 說明書生成器（build_bilingual_manual_typ.py）之封面、總覽、規範表及算例數目由 6 構件／30 算例升級至 7 構件／35 算例。Updated sync_release.mjs and build_bilingual_manual_typ.py metadata from 6 elements / 30 examples to 7 elements / 35 examples.
- **移除／剷除 (Removed)**：移除舊版 public/HKStructViz-User-Manual-v0.18.0.pdf，由 v0.19.0 說明書取代。Replaced obsolete public/HKStructViz-User-Manual-v0.18.0.pdf with v0.19.0 manual.

### v0.18.0 (2026-12-27)
> Phase 2 全構件內力圖讀數統一、樓梯進階檢核深度整合與實機瀏覽器全面驗證：統一梁 SFD/AFD、樓板、柱、結構牆及樓梯內力圖標題之作用極值、承載／限值與單位格式；將樓梯 stairDesign.ts（Eq. 6.70 整體現澆上下平台、Table 6.3 無箍筋抗剪、Table 7.3–7.4＋Cl. 6.6.2.1 撓度跨厚比及 Cl. 8.4.4 陰角錨固）深度接通至 KPI 儀表板、右側 CoP 溯源邊界橫幅、A4 原生白紙黑字列印與 ST1–ST5 雙語說明書（112 項獨立 Python 核對全數通過）；並完成桌面 1440×900、行動端 390×844 / 360×800 及原生 A4 PDF 實機瀏覽器自動化驗證。Phase 2 consolidation: unified force-diagram demand/capacity/unit headers across Beam/Slab/Column/Wall/Staircase, deep stairDesign.ts integration into Staircase KPIs, provenance drawer, A4 print & ST1–ST5 manual (112/112 Python checks), plus real-browser desktop, mobile, and native A4 PDF QA.

- **新增 (Added)**：新增樓梯進階檢核單元測試（src/engine/__tests__/stairDesign.test.ts）與 Phase 2 跨構件內力圖標題及樓梯介面整合測試（src/components/__tests__/phase2DiagramsAndStair.test.tsx），涵蓋 Eq. 6.70 1.8 m 平台折減上限、Table 6.3 無箍筋剪力、Cl. 6.6.2.1 +15% 跨厚比增益條件、分布筋與陰角錨固 L_anc 及頂部徽章失敗升級。Added unit tests for stairDesign.ts and component tests for Phase 2 force-diagram headers and StairWorkspace integration.；單一數據源算例快照（scripts/export_worked_examples.ts）與獨立 Python 核對腳本（scripts/verify_worked_examples.py）新增 ST1–ST5 進階抗剪、撓度跨厚比、分布筋與陰角錨固數據及 6 項第一性原理核對（總計 112/112 項通過），同步輸出至 v0.18.0 雙語說明書。Exported additive stairDesign.ts shear/deflection/detailing metrics for ST1–ST5 into workedExamples.snapshot.json, the bilingual manual, and 6 new first-principles checks in verify_worked_examples.py (112/112 total).
- **優化與更新 (Changed)**：統一全平台 5 大構件內力圖標題讀數與單位（ForceDiagrams.tsx、SlabAnalysisPanel.tsx、InteractionDiagramPanel.tsx、WallVisuals.tsx、StairVisuals.tsx）：梁 SFD 同步顯示 Vmax / Vd / Vc (kN)，AFD 顯示 Nd 與 0.1fcuAc (kN)；樓板 BMD/SFD 顯示真實 Mmax / Vmax（修正 1.0 繪圖比例下限誤報）及實配筋／v/vc；柱沿高曲線標題補齊峰值與 kN·m / kN 單位；牆與樓梯內力圖並排顯示切面值與全高／全跨 |max|。Unified force-diagram headers across Beam SFD/AFD, Slab BMD/SFD, Column height strips, Wall, and Staircase with clear peak demands, capacities/limits, and explicit units.；深度整合 stairDesign.ts 至樓梯工作區（StairWorkspace.tsx）：啟用上下平台時，頂部 KPI 卡片即時反映 Eq. 6.70 有效跨度與最大彎矩，局部檢核卡與右上角溯源徽章同步納管抗剪／撓度／分布筋狀態（任一項 FAIL 即升級為 LOCAL FAIL）；更新右側 CoP 溯源副標題與模型界線橫幅以如實反映已涵蓋檢核與未評項目（4.5 kN 集中活載與直接裂縫寬度仍明示 NOT ASSESSED、無全局 PASS）。Synchronized Staircase KPIs, top-right provenance badge, PrintInputs snapshot, and honest model-boundary banner with active stairDesign.ts checks while preserving NOT ASSESSED / No global PASS guards.
- **錯誤修正 (Fixed)**：修復實機瀏覽器 QA 檢出之桌面外層殘留空白捲動根因：右側抽屜內之 position:absolute 無障礙元素（ProvenanceKey.tsx 的 .sr-only 與 KaTeX 的 .katex-mathml）因欠缺 positioned containing block 而穿透 App 根容器之 lg:overflow-hidden，將 html scrollHeight 撐高至 ~2426 px；現於 App.tsx 根容器、StatusMark 及 .katex 補齊 position:relative，實測所有 7 大工作區及深度連結桌面視窗均嚴格鎖定 scrollHeight === innerHeight（900/900 px）。Fixed root cause of residual desktop outer blank scroll caught by real-browser QA: position:absolute .sr-only and .katex-mathml spans inside scrollable drawers escaped lg:overflow-hidden and inflated html scrollHeight to ~2426px; anchored containing blocks on App root, StatusMark, and .katex so all 7 workspaces lock cleanly to viewport height.；修復實機 A4 PDF 視覺抽檢發現之兩項列印缺陷：(1) App.tsx 根容器與 ActiveExampleBanner.tsx 欠缺 print:bg-white 導致原生列印頂部算例標題列印成黑底黑字；(2) 樓梯進階檢核面板（stair-extended-design）於列印時因深色 Tailwind 背景未覆寫（並確保 KaTeX 分數式保持透明底色與 break-inside: avoid）而影響閱讀，現全平台 A4 列印均為清晰白紙黑字。Fixed two native A4 PDF print defects caught via visual inspection: missing print:bg-white on App root & ActiveExampleBanner (which printed a black-on-dark header bar) and dark-background bleed / KaTeX span occlusion on stair-extended-design.；修正樓板 StripForceChart 於極小荷載下因繪圖比例下限 Math.max(1, ...) 誤將 Mmax/Vmax 標題顯示為 1.00 的問題（SlabAnalysisPanel.tsx）。Fixed Slab StripForceChart header readout clamping small demands below 1.00 to 1.00.
- **移除／剷除 (Removed)**：移除舊版 public/HKStructViz-User-Manual-v0.17.0.pdf，由 v0.18.0 說明書取代。Replaced obsolete public/HKStructViz-User-Manual-v0.17.0.pdf with v0.18.0 manual.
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
