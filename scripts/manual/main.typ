// HKStructViz v0.22.0 Hong Kong RC Structural Engineering Textbook & Bilingual User Manual
// AUTO-GENERATED from src/data/textbookData.json, workedExamples.snapshot.json & changelog.json
#import "report-theme.typ": report-accent, textbook-gold, report-theme, chapter-opener, eq-box, callout-box, figure-box

#show: report-theme.with(
  title: "HKStructViz v0.22.0 結構工程教科書",
  author: "HKStructViz · HK BD CoP & PolyU / IVE",
  rhythm: "longform",
  body-size: 9.6pt,
  running-header: true,
)

// ---------- University Textbook Cover Page ----------
#page(margin: (top: 1.8cm, bottom: 1.8cm, x: 2.0cm), numbering: none, header: none, footer: none)[
  #set par(first-line-indent: 0em)
  #grid(
    columns: (8pt, 1fr),
    gutter: 14pt,
    [#rect(width: 8pt, height: 100%, fill: report-accent, radius: 3pt)],
    [
      #v(1.2em)
      #box(fill: rgb("#fffbeb"), stroke: 0.6pt + textbook-gold, radius: 3pt, inset: (x: 8pt, y: 3.5pt))[
        #text(size: 8.5pt, weight: "bold", fill: textbook-gold)[
          HONG KONG STRUCTURAL ENGINEERING TEXTBOOK SERIES · VERSION 0.22.0
        ]
      ]
      #v(1.0em)
      #text(size: 22pt, weight: "bold", fill: report-accent)[香港鋼筋混凝土結構設計教科書暨 HKStructViz 工程手冊]
      #v(0.35em)
      #text(size: 13.5pt, weight: "semibold", fill: luma(55))[Hong Kong Reinforced Concrete Structural Design Textbook & HKStructViz Engineering Manual]
      #v(0.8em)
      #line(length: 100%, stroke: 1.2pt + textbook-gold)
      #v(0.8em)
      #text(size: 9.8pt, fill: rgb("#334155"))[依香港屋宇署《混凝土結構作業守則 2013（2020 版含 2022–2024 修訂）》、《基礎作業守則 2017（2024 版含 2025 修訂）》及全 39 份官方規範編撰]
      #v(0.25em)
      #text(size: 8.6pt, style: "italic", fill: luma(85))[Aligned with HK Buildings Department CoP Concrete 2013 (2020 Ed.), CoP Foundations 2017 (2024 Ed.), CoP DIL 2011, CoP Wind 2019 & All 39 Official BD Publications]
      #v(1.1em)
      #table(
        columns: (28%, 72%),
        inset: 5.5pt,
        stroke: 0.45pt + rgb("#cbd5e1"),
        fill: (_, y) => if calc.odd(y) { rgb("#f8fafc") } else { white },
        [*出版版本 · Edition*], [v0.22.0（發布日期：2027-01-02 · Schema v1.0.0）],
        [*雙軌架構 · Dual Output*], [單一數據源雙軌出版：線上互動紙本閱讀器（預設淺色護眼紙本模式，一鍵載入工作區）與離線 Typst 向量排版 PDF 完全同步。],
        [*構件與算例 · Scope*], [11 章專業結構設計教程（含 PolyU CSE30310 連續 T 形梁 ABCD 專題與第 11 章預應力混凝土導論）＋ 全 7 構件 35 個單一數據源算例（145 項獨立 Python 核對通過）],
        [*工程附錄 · Appendices*], [附錄 A（香港屋宇署全 39 份官方規範＋CEDD Geoguides 1–7）· 附錄 B（PolyU 標準鋼筋面積與箍筋 Asv/sv 表）· 附錄 C（6 大手算核對法則與版本演進）],
      )
      #v(1.0em)
      #text(size: 8.8pt, weight: "bold", fill: report-accent)[參考規範與香港大專教學體系 · Authoritative Standards & Academic Basis]
      #v(0.2em)
      #set text(size: 8.1pt, fill: rgb("#334155"))
    - Hong Kong Buildings Department — Code of Practice for Structural Use of Concrete 2013 (2020 Edition + Feb 2022 / Jun 2023 / Apr 2024 Amendments)
    - Hong Kong Buildings Department — Code of Practice for Foundations 2017 (2024 Edition + Sep 2025 Amendments), CoP DIL 2011 (2021 Ed.), CoP Wind Effects 2019 (+ Dec 2023)
    - The Hong Kong Polytechnic University (PolyU) — CSE30310 Design of Concrete Structures (Lectures 1–12 & Standard Reinforcement Tables)
    - Hong Kong Institute of Vocational Education (IVE) — CON4339 Structural Design Notes (CH1–CH7) & HKHA Manual for Design and Detailing of RC (2013)
    - Civil Engineering and Development Department (CEDD GEO) — Geoguides 1–7
      #v(1.0em)
      #block(
        width: 100%,
        inset: 8pt,
        radius: 4pt,
        fill: rgb("#fffbeb"),
        stroke: 0.6pt + textbook-gold,
      )[
        #text(size: 8.2pt, fill: rgb("#78350f"))[
          *法定工程責任聲明 · Statutory Disclaimer:* 本教科書及互動計算平台僅作結構工程教學與設計輔助用途，所有法定結構安全責任均須依香港《建築物條例》（第 123 章）由註冊結構工程師（RSE）獨立核實並簽署負責；凡標示 `WARN`、`BLOCKED` 或 `NOT ASSESSED` 之項目，絕不可視作通過設計。
        ]
      ]
    ],
  )
]

// ---------- Table of Contents ----------
#page(numbering: "i", header: none)[
  #outline(title: [目錄 · Table of Contents], indent: 1.4em, depth: 2)
]

#counter(page).update(1)

#pagebreak(weak: true)
= 第 1 章：極限狀態設計哲學、荷載分項係數與材料本構 · Limit State Philosophy, Partial Safety Factors & Material Models

#chapter-opener(
  [第一篇：香港極限狀態理論與材料基準 · Part I: HK Limit State Philosophy & Material Mechanics],
  [1],
  [極限狀態設計哲學、荷載分項係數與材料本構],
  [Limit State Philosophy, Partial Safety Factors & Material Models],
  [對標 HKCP-2013 第 2–3 章、CoP DIL 2011 與 PolyU CSE30310 Lectures 1–2],
  [
- 掌握承載力極限狀態（ULS）與正常使用極限狀態（SLS）的分項安全係數體系（γf 與 γm）。
- 理解香港屋宇署高強混凝土三級分段規則（≤C45、C45–C70、C70–C100）及簡化矩形應力塊（0.45 fcu, 0.9x）推導。
- 釐清 HKStructViz 誠實狀態判定（PASS / WARN / FAIL / NOT\_ASSESSED / BLOCKED）與註冊結構工程師（RSE）法定責任界線。
  ],
  [
- *Table 2.1 & Table 2.2*（CoP Concrete 2013）：荷載與材料分項安全係數（γG=1.4, γQ=1.6, γmc=1.50, γms=1.15）
- *Cl. 3.1.5 & Fig. 3.8–3.9*（CoP Concrete 2013）：混凝土與鋼筋設計應力—應變曲線及高強極限壓應變 εcu
- *Appendix A & Table 3.12*（CoP DIL 2011）：鋼筋混凝土容重 24.5 kN/m³ 與多層活載折減
  ],
)

#figure-box("diagrams/stress-block.svg", [圖 1.1：香港混凝土作業守則（Fig. 3.8 / Fig. 6.1）截面應變平面假設、拋物線—矩形本構與簡化等效矩形應力塊（0.45 fcu、高度 0.9x）。], [Fig. 1.1: Plane-sections strain compatibility, parabolic-rectangular curve, and simplified rectangular stress block (0.45 fcu, depth 0.9x) per HKCP-2013 Fig. 3.8 & Fig. 6.1.])

== 1.1 極限狀態法與荷載組合（Table 2.1） · 1.1 Limit State Design & Load Combinations (Table 2.1)

香港《混凝土結構作業守則 2013（2020 版）》採用以機率可靠度為基礎的極限狀態設計法。任何鋼筋混凝土構件必須同時滿足承載力極限狀態（ULS：抗彎、抗剪、壓彎、沖切與整體穩定）以及正常使用極限狀態（SLS：撓度跨厚比、裂縫寬度與耐久性保護層）。

#text(size: 8.6pt, fill: luma(75))[HKCP-2013 adopts a semi-probabilistic Limit State Design framework requiring concurrent verification of Ultimate Limit States (flexure, shear, axial-moment interaction, punching, stability) and Serviceability Limit States (deflection, crack width, durability).]

設計荷載以特徵荷載乘以荷載分項係數 γf 得出；材料設計強度則以特徵強度除以材料分項係數 γm（混凝土受彎壓 γm = 1.50、鋼筋 γm = 1.15、混凝土抗剪 γm = 1.25）。依 CoP DIL 2011 附錄 A，香港鋼筋混凝土容重規定為 24.5 kN/m³（不同於英標舊習 24.0 kN/m³）。

#text(size: 8.6pt, fill: luma(75))[Design actions scale characteristic loads by γf (1.4Gk + 1.6Qk for gravity ULS), while design resistances divide characteristic strengths by γm (1.50 concrete flexure, 1.15 steel, 1.25 concrete shear). Per CoP DIL 2011 Appendix A, HK reinforced concrete unit weight is 24.5 kN/m³.]

#eq-box([Eq. 1.1], [重力基本組合（ULS） · Gravity ULS Combination], [$ W_d = 1.4 G_k + 1.6 Q_k quad ("重力＋風載: " 1.2 G_k + 1.2 Q_k + 1.2 W_k) $])
#eq-box([Eq. 1.2], [設計材料強度 · Design Material Strengths], [$ f_(c d) = (0.67 f_(c u))/gamma_(m c) approx 0.45 f_(c u), quad f_(y d) = f_y / 1.15 approx 0.87 f_y $])
#block(breakable: false, width: 100%, above: 0.45em, below: 0.55em)[
  #text(size: 8.3pt, weight: "bold", fill: report-accent)[表 1.1：香港 HKCP-2013 高強混凝土三級分段設計參數（Cl. 3.1.5 & Cl. 6.1.2.4）]
  #v(0.2em)
  #table(
    columns: (1fr, 1fr, 1fr, 1fr, 1fr, 1fr),
    inset: 4.5pt,
    stroke: 0.45pt + rgb("#cbd5e1"),
    fill: (_, y) => if y == 0 { rgb("#e2ecf7") } else if calc.odd(y) { rgb("#f8fafc") } else { white },
    table.header([*強度等級 fcu (MPa)*], [*應力塊係數 λ*], [*極限壓應變 εcu*], [*最大中性軸 x/d*], [*單筋界限 K' (≤10% 調幅)*], [*允許彎矩調幅*]),
    ..(    [C30 – C45], [0.90], [0.0035], [0.50], [0.156], [≤ 30%],
    [C50 – C60], [0.80], [0.0035], [0.40], [0.120], [≤ 20%],
    [C60 – C70], [0.80], [0.0035 − 0.00006√(fcu−60)], [0.40], [0.120], [≤ 20%],
    [C70 – C100], [0.72], [0.0035 − 0.00006√(fcu−60)], [0.33], [0.094], [0%（嚴禁調幅）],)
  )
]
#callout-box("cop", [屋宇署條文精要 · HK BD CoP SPOTLIGHT], [香港獨有規定：切勿套用英標 BS 8110 舊常數 · Hong Kong Code Distinction vs. BS 8110], [香港 HKCP-2013 將混凝土剪應力上限提升至 min(0.8√fcu, 7.0 MPa)（BS 8110 為 5.0 MPa），且當 fcu \> 40 MPa 時最小箍筋抗剪項須按 vr = 0.4(min(fcu,80)/40)^(2/3) 放大；超過 C70 嚴禁任何彎矩調幅並強制收緊 x/d ≤ 0.33。], [HKCP-2013 raises the maximum shear stress cap to min(0.8√fcu, 7.0 MPa) (vs. BS 8110 5.0 MPa), scales minimum link resistance vr = 0.4(min(fcu,80)/40)^(2/3) above C40, and forbids moment redistribution above C70 with x/d \<= 0.33.])

#pagebreak(weak: true)
= 第 2 章：耐久性保護層、握裹錨固搭接與裂縫寬度控制 · Durability Cover, Bond/Anchorage/Laps & Direct Crack Width Control

#chapter-opener(
  [第一篇：香港極限狀態理論與材料基準 · Part I: HK Limit State Philosophy & Material Mechanics],
  [2],
  [耐久性保護層、握裹錨固搭接與裂縫寬度控制],
  [Durability Cover, Bond/Anchorage/Laps & Direct Crack Width Control],
  [對標 HKCP-2013 Section 4, 7 & 8 與 PolyU CSE30310 Lectures 5 & 7（Wave B 實作模組）],
  [
- 按 Table 4.1–4.2 依暴露環境（第 1–5 級及儲水結構）決定最小保護層厚度、最低混凝土強度等級與最大水膠比。
- 依 Cl. 8.4.4 與 Table 8.3–8.4 計算極限握裹應力 fbu（注意 fcu ≤ 60 MPa 上限）、受拉／受壓錨固長度及 1.0×／1.4×／2.0× 搭接係數。
- 運用 Cl. 7.2 Eq. 7.1–7.2(a) 直接計算正常使用階段表面裂縫寬度 wk 並對照 Table 7.1 限值（0.3 mm / 0.2 mm）。
  ],
  [
- *Cl. 4.2.3 & Table 4.1–4.2*（CoP Concrete 2013）：暴露環境分級、最小保護層與最低混凝土等級（pp. 27–29）
- *Cl. 7.2 Eq. 7.1–7.2(a) & Table 7.1*（CoP Concrete 2013）：表面裂縫寬度直接計算公式與 0.3 / 0.2 mm 限值（pp. 103–105）
- *Cl. 8.4.4, 8.7.3 & Table 8.3–8.4*（CoP Concrete 2013）：握裹應力係數 β、受拉／受壓錨固與搭接長度（pp. 119–123）
  ],
)

== 2.1 耐久性保護層與最低混凝土等級（Table 4.2） · 2.1 Durability Nominal Cover & Minimum Grade (Table 4.2)

保護層厚度（c\_nom，量至最外層鋼筋含箍筋）同時受三大準則控制：(1) 環境耐久性（Table 4.2）、(2) 鋼筋握裹傳力（主筋淨保護層 ≥ 主筋直徑 φ，即對箍筋外緣 ≥ φ − φv）及 (3) 耐火時效（Cl. 4.3）。香港近海高濕環境下，第 3 級（嚴重鹽霧）強制最低 C40（保護層 50 mm），第 4 級（海水潮差）強制最低 C50（保護層 55 mm）。

#text(size: 8.6pt, fill: luma(75))[Nominal cover to all reinforcement (including links) must satisfy the governing maximum of: (1) Table 4.2 durability cover, (2) Cl. 4.2.4.1 bond cover (clear cover to bar \>= bar diameter), and (3) Cl. 4.3 fire resistance cover. Hong Kong coastal severe exposure (Cond. 3) requires at least C40 (50 mm), and tidal seawater exposure (Cond. 4) requires at least C50 (55 mm).]

#block(breakable: false, width: 100%, above: 0.45em, below: 0.55em)[
  #text(size: 8.3pt, weight: "bold", fill: report-accent)[表 2.1：HKCP-2013 Table 4.2 正常骨料（20 mm）最小保護層（mm，量至箍筋外緣）]
  #v(0.2em)
  #table(
    columns: (1fr, 1fr, 1fr, 1fr, 1fr, 1fr, 1fr),
    inset: 4.5pt,
    stroke: 0.45pt + rgb("#cbd5e1"),
    fill: (_, y) => if y == 0 { rgb("#e2ecf7") } else if calc.odd(y) { rgb("#f8fafc") } else { white },
    table.header([*暴露環境 Exposure*], [*C30 (w/c≤0.65)*], [*C35 (w/c≤0.60)*], [*C40 (w/c≤0.55)*], [*C45 (w/c≤0.45)*], [*C50 (w/c≤0.40)*], [*≥C55 (w/c≤0.35)*]),
    ..(    [Cond. 1 輕微 Mild（樓板）], [30], [25], [25], [25], [25], [25],
    [Cond. 1 輕微 Mild（梁／柱／牆）], [30], [30], [30], [25], [25], [25],
    [Cond. 2 中等 Moderate], [40], [35], [35], [30], [30], [30],
    [Cond. 3 嚴重 Severe（≥C40）], [—], [—], [50], [45], [45], [45],
    [Cond. 4 極嚴重 Very Severe（≥C50）], [—], [—], [—], [—], [55], [50],)
  )
]
== 2.2 握裹應力、基本錨固與搭接長度（Cl. 8.4.4 & Cl. 8.7.3） · 2.2 Ultimate Bond Stress, Anchorage & Lap Lengths (Cl. 8.4.4 & 8.7.3)

鋼筋與混凝土之間的極限握裹應力 fbu 隨混凝土強度平方根增長，但 HKCP Cl. 8.4.4 明確規定計算握裹應力時 fcu 上限為 60 N/mm²（即使採用 C70–C100 高強混凝土亦不得超計）。帶肋鋼筋（Type 2, T500）之 β 值為受拉 0.50、受壓 0.63；光圓鋼筋（R250）為受拉 0.28、受壓 0.35。

#text(size: 8.6pt, fill: luma(75))[Ultimate anchorage bond stress scales with sqrt(fcu), strictly capped at fcu = 60 MPa per Cl. 8.4.4 even for C70–C100 concrete. For Type 2 deformed bars (T500), β = 0.50 in tension and 0.63 in compression (Plain R250: 0.28 / 0.35).]

依 Cl. 8.7.3，受拉搭接長度在一般底筋區域取 1.0 L\_anc；若位於頂部澆築區（頂部混凝土易泌水致握裹折減，且頂面保護層 \< 2φ）或角隅／密排區（側向保護層 \< 2φ 或淨距 \< max(75 mm, 6φ)），須乘以 1.4 倍；同時滿足兩者則須乘以 2.0 倍。所有搭接長度均不得少於 max(15φ, 300 mm)，受壓搭接則固定取 1.25 倍受壓錨固長度。

#text(size: 8.6pt, fill: luma(75))[Per Cl. 8.7.3, tension laps use 1.0× L\_anc in standard zones, 1.4× in top-cast or tight corner zones, and 2.0× when both apply, subject to an absolute floor of max(15φ, 300 mm). Compression laps require 1.25× compression anchorage length.]

#eq-box([Eq. 2.1], [極限握裹應力與基本錨固長度 · Bond Stress & Basic Anchorage Length], [$ f_(b u) = beta sqrt(min(f_(c u), 60)), quad L_("anc") = (0.87 f_y)/(4 f_(b u)) phi = K_A phi $])
#eq-box([Eq. 2.2], [受拉與受壓搭接長度 · Tension & Compression Lap Length], [$ L_("lap,t") = max(k_("lap") L_("anc,t"), 15 phi, 300 " mm"), quad k_("lap") in {1.0, 1.4, 2.0} $])
== 2.3 表面裂縫寬度直接驗算（Cl. 7.2 Eq. 7.1–7.2a） · 2.3 Direct Surface Crack Width Calculation (Cl. 7.2 Eq. 7.1–7.2a)

除滿足 Cl. 9.2.1.4 鋼筋間距視作滿足規則外，PolyU CSE30310 Lecture 7 強調工程師應掌握 HKCP Eq. 7.1 直接裂縫計算方法，尤其用於大跨梁、深保護層或儲水結構（Table 7.1 限值 0.2 mm；一般環境 0.3 mm）。計算採用正常使用彎矩（1.0Gk + 1.0Qk）、長期有效彈性模量 Ec,eff = Ec,28 / 2 求解開裂中性軸 x，並以受拉剛化效應修正平均表面應變 εm。

#text(size: 8.6pt, fill: luma(75))[Beyond deemed-to-satisfy bar spacing rules, engineers directly compute flexural surface crack width wk under unfactored service moments using long-term concrete modulus Ec,eff = Ec,28 / 2. HKCP Table 7.1 limits wk to 0.3 mm for Exposure Conditions 1–4 and 0.2 mm for water-retaining structures.]

#eq-box([Eq. 7.1], [HKCP 直接表面裂縫寬度 · HKCP Surface Crack Width], [$ w_k = (3 a_(c r) epsilon_m)/(1 + 2 ((a_(c r) - c_min)/(h - x))) <= cases(0.3 " mm (一般 RC)", 0.2 " mm (儲水結構)") $])
#eq-box([Eq. 7.2(a)], [考慮受拉剛化之平均應變 · Average Strain with Tension Stiffening], [$ epsilon_m = epsilon_1 - (b_t (h - x)(a' - x))/(3 E_s A_s (d - x)), quad epsilon_1 = f_s / E_s (a' - x)/(d - x) $])

#pagebreak(weak: true)
= 第 3 章：鋼筋混凝土梁、翼緣 T/L 梁與轉換梁設計 · Reinforced Concrete Beams, Flanged T/L-Beams & Transfer Beams

#chapter-opener(
  [第二篇：鋼筋混凝土構件設計與 35 算例精解 · Part II: Reinforced Concrete Element Design & 35 Verified Worked Examples],
  [3],
  [鋼筋混凝土梁、翼緣 T/L 梁與轉換梁設計],
  [Reinforced Concrete Beams, Flanged T/L-Beams & Transfer Beams],
  [涵蓋 Cl. 5.2.1.2 有效翼緣、Cl. 6.1.2.4 抗彎、Table 6.3 抗剪、Cl. 6.9 壓拉桿及 BM1–BM5 + PolyU ABCD 算例],
  [
- 區分單筋與雙筋矩形梁設計（K ≤ K' 與 K \> K'），並精確檢核高強混凝土下受壓鋼筋是否屈服（Fig. 3.9 應變相容）。
- 掌握 T 形與 L 形梁有效翼緣寬度 beff（Eq. 5.1–5.3）與兩類中性軸狀態（0.9x ≤ hf 與 0.9x \> hf），並避免自重雙重計算。
- 運用 Table 6.3 混凝土抗剪強度 vc、最小箍筋 vr 與 Cl. 6.9 深轉換梁壓拉桿（STM）進行全流程設計。
  ],
  [
- *Cl. 5.2.1.2 Eq. 5.1–5.3*（CoP Concrete 2013）：T/L 形梁有效翼緣寬度 beff 與 l\_pi 反彎點距
- *Cl. 6.1.2.4*（CoP Concrete 2013）：梁抗彎簡化公式（K、z ≤ 0.95d、雙筋與實配 Mu 嚴格平衡）
- *Cl. 6.1.2.5 & Table 6.2–6.3*（CoP Concrete 2013）：腹板壓潰上限 7.0 MPa、vc 計算與箍筋設計
- *Cl. 5.5 & Cl. 6.9 (Apr 2024)*（CoP Concrete 2013）：轉換梁壓拉桿（STM）斜壓桿、節點區承壓與腹板 0.25% 腰筋
  ],
)

#figure-box("diagrams/flanged-beam.svg", [圖 3.1：T 形梁／L 形梁有效翼緣幾何參數（bw, hf, bi, beff）及壓區位於翼緣內（0.9x ≤ hf）與進入腹板（0.9x \> hf）之雙重應力分布。], [Fig. 3.1: T/L-beam effective flange width parameters (Cl. 5.2.1.2) and neutral axis stress-block regimes (0.9x \<= hf vs. 0.9x \> hf).])

== 3.1 矩形梁與翼緣梁抗彎平衡（Cl. 6.1.2.4） · 3.1 Rectangular & Flanged Flexural Equilibrium (Cl. 6.1.2.4)

當彎矩係數 K = M / (b d² fcu) ≤ K' 時為單筋截面；內力臂 z 受上限 0.95d 約束。求解實際配置鋼筋 As,prov 所能提供之極限抗彎承載力 Mu 時，HKStructViz 嚴格按截面軸力平衡（Cc + Cs = T）重新反求真實中性軸深度 x\_prov 與受壓筋應變 εsc，而非沿用設計彎矩內力臂線性放大，確保高配筋或 C80 高強梁之承載力保守無誤（例如 BM1 嚴格為 307.30 kN·m，BM4 檢出受壓筋未屈服 fsc = 428.7 MPa）。

#text(size: 8.6pt, fill: luma(75))[When K = M / (b d² fcu) \<= K', the section is singly reinforced with lever arm z capped at 0.95d. To evaluate provided moment capacity Mu\_cap, HKStructViz re-solves exact section force equilibrium (Cc + Cs = T) for the actual provided steel, explicitly checking compression steel yielding via εsc.]

#eq-box([Eq. 3.1], [單筋抗彎係數與內力臂 · Singly Reinforced K and Lever Arm z], [$ K = M/(b d^2 f_(c u)) <= K', quad z = d(0.5 + sqrt(0.25 - K/0.9)) <= 0.95 d, quad A_s = M/(0.87 f_y z) $])
#eq-box([Eq. 3.2], [T/L 形梁有效翼緣寬度（Cl. 5.2.1.2） · Effective Flange Width (Eq. 5.1–5.3)], [$ b_("eff") = b_w + sum b_("eff",i) <= b, quad b_("eff",i) = min(0.2 b_i + 0.1 l_(p i), 0.2 l_(p i), b_i) $])
== 3.2 混凝土抗剪強度 Table 6.3 與箍筋桁架設計 · 3.2 Concrete Shear Resistance Table 6.3 & Link Truss Design

依據 45° 桁架類比，剪力由混凝土骨料咬合與銷栓作用（vc）及受拉箍筋（Asv/sv）共同承擔。HKStructViz 全站 8 個構件求解器均統一調用正規函式 evaluateTable63Vc：受拉配筋率 ρ = 100As/(bvd) 限幅 \[0.15%, 3.0%\]；尺寸係數 (400/d)^0.25 具合格最小箍筋時下限為 1.0、無箍筋構件（板／基礎／樓梯／樁承台）下限為 0.67；高強混凝土修正係數 (min(fcu, 80)/25)^(1/3) 依 Note 3 上限 80 MPa。

#text(size: 8.6pt, fill: luma(75))[Shear resistance combines concrete contribution vc and link truss tension Asv/sv. All 8 solvers share canonical evaluateTable63Vc: reinforcement ratio bounded to \[0.15%, 3.0%\], size factor floor 1.0 with qualifying links (0.67 without links), and high-strength factor capped at fcu = 80 MPa per Table 6.3 Note 3.]

#eq-box([Eq. 3.3], [Table 6.3 混凝土設計抗剪強度 vc · Table 6.3 Concrete Design Shear Stress vc], [$ v_c = 0.79 / gamma_m ((100 A_s)/(b_v d))^(1/3) (400/d)^(1/4) (min(f_(c u), 80)/25)^(1/3), quad A_(s v)/s_v >= (b_v (v - v_c))/(0.87 f_(y v)) $])
#callout-box("caution", [工程警戒 · ENGINEERING CAUTION], [自重翼緣寬度勿與設計有效寬度 beff 混用 · Do Not Confuse Self-Weight Width with Design beff], [Cl. 5.2.1.2 計算之 beff 僅用於抗彎剛度與受壓翼緣設計，並不代表梁實際承擔自重的樓板寬度。若樓板自重已計入外加恆載 Gk，切勿重複疊加翼緣自重！], [Effective flange width beff governs flexural compression only—not physical tributary self-weight. Never double-count slab self-weight already included in Gk.])

== 專題實戰算例：三跨連續 T 形梁 ABCD 完整設計（PolyU CSE30310 Lecture 5）

#text(size: 8.4pt, fill: luma(80))[來源：香港理工大學 PolyU CSE30310 Lecture 5（依 HK BD CoP Concrete 2013 Table 6.6、Cl. 5.2.1.2、Cl. 6.1.2.4、Table 6.3 與 Table 4.2 驗證）。]

三等跨連續 T 形梁 ABCD（每跨 L = 5.0 m），梁腹 bw = 300 mm、梁高 h = 650 mm，現澆板厚 hf = 180 mm，梁中心距 4.0 m c/c（淨板距單側 bi = 1850 mm），柱截面 300×300 mm。已知恆載（含自重）Gk = 80 kN/m、活載 Qk = 48.5 kN/m，混凝土 C30（fcu = 30 MPa）、主筋 Grade 500B（fy = 500 MPa）、箍筋 Grade 250（fyv = 250 MPa），暴露環境第 1 級輕微（Mild）及 1 小時耐火要求。

#figure-box("diagrams/continuous-tbeam-abcd.svg", [圖 3.2：PolyU CSE30310 三跨連續 T 形梁 ABCD（3×5.0 m）Table 6.6 彎矩包絡與配筋分區。], [Fig. 3.2: Continuous 3-span T-beam ABCD moment envelope — midspans act as T-beams; interior supports act as doubly reinforced rectangular sections.])

#block(breakable: false, width: 100%, radius: 4pt, fill: rgb("#f8fafc"), stroke: 0.5pt + rgb("#cbd5e1"), inset: 7pt, above: 0.35em, below: 0.4em)[
  #grid(columns: (1fr, auto), gutter: 6pt, [#text(size: 8.6pt, weight: "bold", fill: report-accent)[Step 1 · 極限荷載與 Table 6.6 連續梁簡化彎矩／剪力係數檢核]], [#box(fill: rgb("#ecfdf5"), stroke: 0.4pt + rgb("#059669"), radius: 3pt, inset: (x: 5pt, y: 2pt))[#text(size: 7.4pt, weight: "bold", fill: rgb("#065f46"))[M+ = +428 / +333 kNm · M- = −523 kNm · Vmax = 570 kN]]])
  #v(0.2em)
  #text(size: 8.2pt)[三跨跨差 0% ≤ 15%、均布荷載且 Qk = 48.5 ≤ Gk = 80 kN/m，完全滿足 HKCP Table 6.6 簡化係數適用條件。]
  #v(0.25em)
  #align(center)[#text(size: 9.2pt, fill: rgb("#0f172a"))[$ w_u = 1.4(80) + 1.6(48.5) = 189.6 approx 190 " kN/m", quad F = w_u L = 950 " kN" $]]
]
#block(breakable: false, width: 100%, radius: 4pt, fill: rgb("#f8fafc"), stroke: 0.5pt + rgb("#cbd5e1"), inset: 7pt, above: 0.35em, below: 0.4em)[
  #grid(columns: (1fr, auto), gutter: 6pt, [#text(size: 8.6pt, weight: "bold", fill: report-accent)[Step 2 · 端跨 AB／CD 跨中正彎矩設計（T 形翼緣受壓）]], [#box(fill: rgb("#ecfdf5"), stroke: 0.4pt + rgb("#059669"), radius: 3pt, inset: (x: 5pt, y: 2pt))[#text(size: 7.4pt, weight: "bold", fill: rgb("#065f46"))[底筋 Provide 4T25 (1963 mm²) · 中跨 BC 3T25 (1473 mm²)]]])
  #v(0.2em)
  #text(size: 8.2pt)[端跨反彎點距 l\_pi = 0.85L = 4250 mm，Cl. 5.2.1.2 得 beff = 300 + 2×min(0.2×1850+0.1×4250, 0.2×4250, 1850) = 1890 mm。壓區高度 s = 60 mm \< hf = 180 mm，中性軸位於翼緣內，直接按寬度 bf 單筋計算。]
  #v(0.25em)
  #align(center)[#text(size: 9.2pt, fill: rgb("#0f172a"))[$ K = (428 times 10^6)/(1890 times 600^2 times 30) = 0.021 => z = 0.95 d = 570 " mm", quad A_s = (428 times 10^6)/(0.87 times 500 times 570) = 1726 " mm"^2 $]]
]
#block(breakable: false, width: 100%, radius: 4pt, fill: rgb("#f8fafc"), stroke: 0.5pt + rgb("#cbd5e1"), inset: 7pt, above: 0.35em, below: 0.4em)[
  #grid(columns: (1fr, auto), gutter: 6pt, [#text(size: 8.6pt, weight: "bold", fill: report-accent)[Step 3 · 內支座 B／C 負彎矩設計（頂部翼緣受拉 → 按矩形梁 bw = 300 mm 雙筋設計）]], [#box(fill: rgb("#ecfdf5"), stroke: 0.4pt + rgb("#059669"), radius: 3pt, inset: (x: 5pt, y: 2pt))[#text(size: 7.4pt, weight: "bold", fill: rgb("#065f46"))[頂筋 Provide 6T25 (2945 mm²) + 底部貫通 2T25 (982 mm²)]]])
  #v(0.2em)
  #text(size: 8.2pt)[支座處負彎矩使頂部板翼緣受拉開裂，僅底部 300 mm 梁腹受壓！K = 0.1614 \> K' = 0.156，須配置受壓鋼筋 As'（可直接延伸跨中底筋穿過支座滿足），頂部配置 6T25 抗負彎矩。]
  #v(0.25em)
  #align(center)[#text(size: 9.2pt, fill: rgb("#0f172a"))[$ K = (523 times 10^6)/(300 times 600^2 times 30) = 0.1614 > 0.156 => A'_s = ((0.1614 - 0.156) times 30 times 300 times 600^2)/(0.87 times 500 times 550) = 74 " mm"^2, quad A_s = 2573 " mm"^2 $]]
]
#block(breakable: false, width: 100%, radius: 4pt, fill: rgb("#f8fafc"), stroke: 0.5pt + rgb("#cbd5e1"), inset: 7pt, above: 0.35em, below: 0.4em)[
  #grid(columns: (1fr, auto), gutter: 6pt, [#text(size: 8.6pt, weight: "bold", fill: report-accent)[Step 4 · 內支座抗剪壓潰檢核、名義箍筋與 Table 6.3 抗剪配筋（R250）]], [#box(fill: rgb("#ecfdf5"), stroke: 0.4pt + rgb("#059669"), radius: 3pt, inset: (x: 5pt, y: 2pt))[#text(size: 7.4pt, weight: "bold", fill: rgb("#065f46"))[腹板 OK · 跨中 R10\@250 · 內支座 R12\@125 (或 T10\@150)]]])
  #v(0.2em)
  #text(size: 8.2pt)[支座 B 外側剪力 V = 0.60F = 570 kN，名義剪應力 v = 3.17 MPa \< min(0.8√30, 7.0) = 4.38 MPa（無腹板壓潰）。跨中按 vr = 0.4 MPa 配 R10\@270；支座 B 處配合 6T25（100As/bd = 1.64%，vc = 0.80 MPa）加密至 R12\@125（或改用 T10\@150）。]
  #v(0.25em)
  #align(center)[#text(size: 9.2pt, fill: rgb("#0f172a"))[$ v = (570 times 10^3)/(300 times 600) = 3.17 " MPa" < 4.38 " MPa", quad A_(s v)/s_v = (300 (v_d - 0.80))/(0.87 times 250) $]]
]

== 本章五個單一數據源實算例題 · Five Single-Source Worked Examples

#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[BM1 — 住宅標準矩形簡支梁（純均布荷載）] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| Residential Simply-Supported Rectangular Beam (Pure UDL) (`?example=BM1`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#ecfdf5"), stroke: 0.4pt + rgb("#065f46"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#065f46"))[PASS]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* 6.0 m 跨、300×600 mm、C35，核對自重、w\_d、支座反力與跨中彎矩 w\_d L²/8。 #text(fill: luma(95))[— 6.0 m span, 300×600 mm, C35; checks self-weight, w\_d, reactions, and midspan M = w\_d L²/8.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Support / Section]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[simply-supported · rectangular]], [#text(size: 7.6pt, fill: luma(85))[Spans: \[6, 6\] m]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Beam b\_w × h]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[300 mm × 600 mm]], [#text(size: 7.6pt, fill: luma(85))[Cover c = 30 mm]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Materials f\_cu / f\_y]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[C35 (35 MPa) / Grade 500B]], [#text(size: 7.6pt, fill: luma(85))[Link Grade 500B (f\_yv=500)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Bars φ / Link φ\_v]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[T25 / φ\_v = 10 mm]], [#text(size: 7.6pt, fill: luma(85))[Self-weight: ON]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Unfactored Loads]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[g\_k,extra = 16 kN/m, q\_k = 12 kN/m]], [#text(size: 7.6pt, fill: luma(85))[DIL 2011 App. A: 24.5 kN/m³]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Effective Depth & Section]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Effective depth, d]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[600 − 30 − 10 − 25/2]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[547.5 mm]]], [#text(size: 7.6pt, fill: luma(85))[Cl. 1.5 / 4.2.4.1]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Loading & Design Forces]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Self-weight, w\_sw]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[24.5 × A\_sw = 4.410 kN/m]], [#text(size: 7.6pt, fill: luma(85))[DIL 2011 App. A]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[ULS UDL (LC1), w\_d]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[1.4(20.410) + 1.6(12.00) = 47.774 kN/m]], [#text(size: 7.6pt, fill: luma(85))[Table 2.1]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Max Sagging, M+]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[214.98 kN·m]], [#text(size: 7.6pt, fill: luma(85))[Gov: LC1]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Max Hogging, M−]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.00 kN·m]], [#text(size: 7.6pt, fill: luma(85))[Gov: LC1]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Design Moment, M\_gov]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[214.98 kN·m]]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Max Shear, V\_max]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[143.32 kN]]], [#text(size: 7.6pt, fill: luma(85))[Gov: LC1]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Design for Bending Moment (CH4)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[K = M / (b d² f\_cu)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[214.98×10⁶ / (300 × 547.5² × 35)]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.0683]], [#text(size: 7.6pt, fill: luma(85))[K' = 0.156 (Singly reinforced)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Lever arm, z]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[min(d\[0.5+√(0.25−K/0.9)\], 0.95d) = 502.2 mm]], [#text(size: 7.6pt, fill: luma(85))[x = 100.7 mm (α\_z=0.45)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Tension steel, A\_s,req]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[214.98×10⁶ / (0.87 × 500 × 502.2) = 984.1 mm²]], [#text(size: 7.6pt, fill: luma(85))[A\_s,min = 234.0 mm²]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Provided A\_s,prov]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[3T25 = 1472.6 mm²]]], [#text(size: 7.6pt, fill: luma(85))[100A\_s/bh = 0.82%]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Exact capacity, M\_u]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[307.30 kN·m]]], [#text(size: 7.6pt, fill: luma(85))[0.45 f\_cu block (no carriers)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Design for Shear at Support (Table 6.3)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Critical shear, V\_crit]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[114.66 kN]], [#text(size: 7.6pt, fill: luma(85))[at d from support face]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Shear stress, v]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[114.66×10³ / (300 × 547.5) = 0.698 MPa]], [#text(size: 7.6pt, fill: luma(85))[v\_max = min(0.8√f\_cu, 7.0) = 4.73 MPa]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[100A\_s/(b\_v d) & (400/d)^¼]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.90% (≤ 3.0) ; (400/547.5)^¼ → 1.000]], [#text(size: 7.6pt, fill: luma(85))[(f\_cu/25)^⅓ = (35/25)^⅓]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Concrete shear, v\_c]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.79×(0.90)^⅓×1.00/1.25×(35/25)^⅓ = 0.682 MPa]], [#text(size: 7.6pt, fill: luma(85))[v\_c + 0.4 = 1.082 MPa (Table 6.3)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Req. A\_sv / s\_v]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.276 mm²/mm]], [#text(size: 7.6pt, fill: luma(85))[max s\_v ≤ 0.75d = 411 mm]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Links provided]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[T10-300 (2L) (500B)]]], [#text(size: 7.6pt, fill: luma(85))[Status: MIN\_LINKS]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Check Deflection by Span-to-depth Ratio]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Basic L/d (Table 7.3)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[20.0]], [#text(size: 7.6pt, fill: luma(85))[m\_l = 1.000 (Cl. 7.3.4.3)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Service stress, f\_s]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[⅔ f\_y (A\_s,req / A\_s,prov) = 222.8 MPa]], [#text(size: 7.6pt, fill: luma(85))[m\_t = 1.194 (Table 7.4), m\_c = 1.075]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Allowable L/d]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[20.0 × 1.000 × 1.194 × 1.075 = 25.68]], [#text(size: 7.6pt, fill: luma(85))[Table 7.3–7.5]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Actual L/d vs Allow.]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[10.96 vs 25.68]]], [#text(size: 7.6pt, fill: luma(85))[(Deflection ok)]],
)
  ]
  #v(0.18em)
  #block(breakable: false, width: 100%, inset: 4.5pt, radius: 2.5pt, fill: rgb("#fffbeb"), stroke: 0.4pt + rgb("#f59e0b"))[#text(size: 7.5pt, fill: rgb("#92400e"))[*參考手算註解 · Engineering Note:* v0.17.0 求解器已改用嚴格 0.45 f\_cu 矩形應力塊平衡計算 M\_u = 307.30 kN·m，並依 IVE CH4 §4.2.3(a) 排除單筋梁頂部架立筋（2T16），與手算平衡法完全一致。]]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* w\_d, R\_A, M\_mid (LC1 1.4G+1.6Q) (`w_sw = 24.5 b h; w_d = 1.4(w_sw+g_k)+1.6 q_k; M_mid = w_d L²/8` · Simply supported (pinned–roller), rectangular section, CoP Concrete 2013 Cl. 6.1.2.4)]
]
#v(0.35em)
#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[BM2 — 商廈不等跨 3 跨連續 T 形梁（活載棋盤工況包絡）] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| 3-Span Unequal Continuous T-Beam (Pattern Load Envelope) (`?example=BM2`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#fffbeb"), stroke: 0.4pt + rgb("#92400e"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#92400e"))[WARN]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* 5.5 / 7.5 / 6.0 m 不等跨 T 形梁，核對 Cl. 5.2.1.2 有效翼緣寬度與多工況正負彎矩及剪力各自控制工況。 #text(fill: luma(95))[— 5.5 / 7.5 / 6.0 m unequal T-beam; verifies Cl. 5.2.1.2 b\_eff and distinct governing cases for M+, M-, and V.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Support / Section]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[continuous · t-beam]], [#text(size: 7.6pt, fill: luma(85))[Spans: \[6.5, 8.5, 6.5\] m]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Beam b\_w × h]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[350 mm × 700 mm]], [#text(size: 7.6pt, fill: luma(85))[Cover c = 35 mm]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Materials f\_cu / f\_y]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[C45 (45 MPa) / Grade 500B]], [#text(size: 7.6pt, fill: luma(85))[Link Grade 500B (f\_yv=500)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Bars φ / Link φ\_v]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[T25 / φ\_v = 10 mm]], [#text(size: 7.6pt, fill: luma(85))[Self-weight: ON]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Unfactored Loads]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[g\_k,extra = 22 kN/m, q\_k = 20 kN/m]], [#text(size: 7.6pt, fill: luma(85))[DIL 2011 App. A: 24.5 kN/m³]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Effective Depth & Section]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Effective depth, d]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[700 − 35 − 10 − 25/2]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[642.5 mm]]], [#text(size: 7.6pt, fill: luma(85))[Cl. 1.5 / 4.2.4.1]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Eff. flange width, b\_eff]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[2500 mm]]], [#text(size: 7.6pt, fill: luma(85))[Cl. 5.2.1.2 Eq. 5.1–5.3]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Loading & Design Forces]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Self-weight, w\_sw]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[24.5 × A\_sw = 13.904 kN/m]], [#text(size: 7.6pt, fill: luma(85))[DIL 2011 App. A]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[ULS UDL (LC1), w\_d]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[1.4(35.904) + 1.6(20.00) = 82.265 kN/m]], [#text(size: 7.6pt, fill: luma(85))[Table 2.1]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Max Sagging, M+]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[555.65 kN·m]], [#text(size: 7.6pt, fill: luma(85))[Gov: LC3]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Max Hogging, M−]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[-527.01 kN·m]], [#text(size: 7.6pt, fill: luma(85))[Gov: LC4]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Design Moment, M\_gov]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[555.65 kN·m]]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Max Shear, V\_max]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[420.80 kN]]], [#text(size: 7.6pt, fill: luma(85))[Gov: LC4]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Design for Bending Moment (CH4)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[K = M / (b d² f\_cu)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[527.01×10⁶ / (350 × 642.5² × 45)]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.0811]], [#text(size: 7.6pt, fill: luma(85))[K' = 0.156 (Singly reinforced)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Lever arm, z]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[min(d\[0.5+√(0.25−K/0.9)\], 0.95d) = 578.2 mm]], [#text(size: 7.6pt, fill: luma(85))[x = 142.9 mm (α\_z=0.45)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Tension steel, A\_s,req]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[527.01×10⁶ / (0.87 × 500 × 578.2) = 2095.3 mm²]], [#text(size: 7.6pt, fill: luma(85))[A\_s,min = 644.7 mm²]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Provided A\_s,prov]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[5T25 = 2454.4 mm²]]], [#text(size: 7.6pt, fill: luma(85))[100A\_s/bh = 1.00%]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Exact capacity, M\_u]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[605.55 kN·m]]], [#text(size: 7.6pt, fill: luma(85))[0.45 f\_cu block (no carriers)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Design for Shear at Support (Table 6.3)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Critical shear, V\_crit]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[362.53 kN]], [#text(size: 7.6pt, fill: luma(85))[at d from support face]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Shear stress, v]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[362.53×10³ / (350 × 642.5) = 1.612 MPa]], [#text(size: 7.6pt, fill: luma(85))[v\_max = min(0.8√f\_cu, 7.0) = 5.37 MPa]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[100A\_s/(b\_v d) & (400/d)^¼]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[1.09% (≤ 3.0) ; (400/642.5)^¼ → 1.000]], [#text(size: 7.6pt, fill: luma(85))[(f\_cu/25)^⅓ = (45/25)^⅓]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Concrete shear, v\_c]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.79×(1.09)^⅓×1.00/1.25×(45/25)^⅓ = 0.791 MPa]], [#text(size: 7.6pt, fill: luma(85))[v\_c + 0.4 = 1.192 MPa (Table 6.3)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Req. A\_sv / s\_v]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.660 mm²/mm]], [#text(size: 7.6pt, fill: luma(85))[max s\_v ≤ 0.75d = 482 mm]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Links provided]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[T10-225 (2L) (500B)]]], [#text(size: 7.6pt, fill: luma(85))[Status: DESIGN\_LINKS]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Check Deflection by Span-to-depth Ratio]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Basic L/d (Table 7.3)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[21.0]], [#text(size: 7.6pt, fill: luma(85))[m\_l = 1.000 (Cl. 7.3.4.3)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Service stress, f\_s]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[⅔ f\_y (A\_s,req / A\_s,prov) = 315.8 MPa]], [#text(size: 7.6pt, fill: luma(85))[m\_t = 1.484 (Table 7.4), m\_c = 1.013]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Allowable L/d]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[21.0 × 1.000 × 1.484 × 1.013 = 31.56]], [#text(size: 7.6pt, fill: luma(85))[Table 7.3–7.5]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Actual L/d vs Allow.]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[13.23 vs 31.56]]], [#text(size: 7.6pt, fill: luma(85))[(Deflection ok)]],
)
  ]
  #v(0.18em)
  #block(breakable: false, width: 100%, inset: 4.5pt, radius: 2.5pt, fill: rgb("#fffbeb"), stroke: 0.4pt + rgb("#f59e0b"))[#text(size: 7.5pt, fill: rgb("#92400e"))[*參考手算註解 · Engineering Note:* v0.17.0 求解器已改用嚴格 0.45 f\_cu 矩形應力塊平衡計算 M\_u = 605.55 kN·m，並依 IVE CH4 §4.2.3(a) 排除單筋梁頂部架立筋（2T20），與手算平衡法完全一致。]]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* b\_eff (Cl. 5.2.1.2) & governing M+/M-/V case IDs (`b_eff = b_w + 2·min(0.2 b_i + 0.1 l_0, 0.2 l_0, b_i)` · 3-span continuous T-beam, CoP Concrete 2013 Cl. 5.2.1.2 Eq. 5.1–5.3)]
]
#v(0.35em)
#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[BM3 — 外挑露台懸臂 L 形邊梁（固端－自由端）] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| Cantilever Balcony L-Beam (Fixed–Free) (`?example=BM3`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#fef2f2"), stroke: 0.4pt + rgb("#991b1b"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#991b1b"))[FAIL]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* 2.5 m 懸臂 L 梁連端部點載，核對固端負彎矩與剪力靜力平衡。 #text(fill: luma(95))[— 2.5 m cantilever L-beam with tip point load; checks fixed-end hogging moment and shear statics.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Support / Section]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[cantilever · l-beam]], [#text(size: 7.6pt, fill: luma(85))[Spans: \[2.8, 2.8\] m]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Beam b\_w × h]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[250 mm × 500 mm]], [#text(size: 7.6pt, fill: luma(85))[Cover c = 35 mm]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Materials f\_cu / f\_y]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[C40 (40 MPa) / Grade 500B]], [#text(size: 7.6pt, fill: luma(85))[Link Grade 500B (f\_yv=500)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Bars φ / Link φ\_v]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[T20 / φ\_v = 10 mm]], [#text(size: 7.6pt, fill: luma(85))[Self-weight: ON]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Unfactored Loads]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[g\_k,extra = 12 kN/m, q\_k = 9 kN/m]], [#text(size: 7.6pt, fill: luma(85))[DIL 2011 App. A: 24.5 kN/m³]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Effective Depth & Section]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Effective depth, d]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[500 − 35 − 10 − 20/2]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[445.0 mm]]], [#text(size: 7.6pt, fill: luma(85))[Cl. 1.5 / 4.2.4.1]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Eff. flange width, b\_eff]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[350 mm]]], [#text(size: 7.6pt, fill: luma(85))[Cl. 5.2.1.2 Eq. 5.1–5.3]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Loading & Design Forces]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Self-weight, w\_sw]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[24.5 × A\_sw = 3.430 kN/m]], [#text(size: 7.6pt, fill: luma(85))[DIL 2011 App. A]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[ULS UDL (LC1), w\_d]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[1.4(15.430) + 1.6(9.00) = 36.002 kN/m]], [#text(size: 7.6pt, fill: luma(85))[Table 2.1]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Max Sagging, M+]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.00 kN·m]], [#text(size: 7.6pt, fill: luma(85))[Gov: LC1]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Max Hogging, M−]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[-244.73 kN·m]], [#text(size: 7.6pt, fill: luma(85))[Gov: LC1]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Design Moment, M\_gov]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[244.73 kN·m]]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Max Shear, V\_max]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[137.81 kN]]], [#text(size: 7.6pt, fill: luma(85))[Gov: LC1]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Design for Bending Moment (CH4)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[K = M / (b d² f\_cu)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[244.73×10⁶ / (250 × 445.0² × 40)]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.1236]], [#text(size: 7.6pt, fill: luma(85))[K' = 0.156 (Singly reinforced)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Lever arm, z]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[min(d\[0.5+√(0.25−K/0.9)\], 0.95d) = 371.9 mm]], [#text(size: 7.6pt, fill: luma(85))[x = 162.5 mm (α\_z=0.45)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Tension steel, A\_s,req]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[244.73×10⁶ / (0.87 × 500 × 371.9) = 1512.8 mm²]], [#text(size: 7.6pt, fill: luma(85))[A\_s,min = 250.0 mm²]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Provided A\_s,prov]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[5T20 = 1570.8 mm²]]], [#text(size: 7.6pt, fill: luma(85))[100A\_s/bh = 1.26%]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Exact capacity, M\_u]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[252.19 kN·m]]], [#text(size: 7.6pt, fill: luma(85))[0.45 f\_cu block (no carriers)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Design for Shear at Support (Table 6.3)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Critical shear, V\_crit]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[121.00 kN]], [#text(size: 7.6pt, fill: luma(85))[at d from support face]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Shear stress, v]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[121.00×10³ / (250 × 445.0) = 1.088 MPa]], [#text(size: 7.6pt, fill: luma(85))[v\_max = min(0.8√f\_cu, 7.0) = 5.06 MPa]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[100A\_s/(b\_v d) & (400/d)^¼]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[1.41% (≤ 3.0) ; (400/445.0)^¼ → 1.000]], [#text(size: 7.6pt, fill: luma(85))[(f\_cu/25)^⅓ = (40/25)^⅓]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Concrete shear, v\_c]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.79×(1.41)^⅓×1.00/1.25×(40/25)^⅓ = 0.829 MPa]], [#text(size: 7.6pt, fill: luma(85))[v\_c + 0.4 = 1.229 MPa (Table 6.3)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Req. A\_sv / s\_v]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.230 mm²/mm]], [#text(size: 7.6pt, fill: luma(85))[max s\_v ≤ 0.75d = 334 mm]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Links provided]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[T10-300 (2L) (500B)]]], [#text(size: 7.6pt, fill: luma(85))[Status: MIN\_LINKS]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Check Deflection by Span-to-depth Ratio]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Basic L/d (Table 7.3)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[6.4]], [#text(size: 7.6pt, fill: luma(85))[m\_l = 1.000 (Cl. 7.3.4.3)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Service stress, f\_s]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[⅔ f\_y (A\_s,req / A\_s,prov) = 321.0 MPa]], [#text(size: 7.6pt, fill: luma(85))[m\_t = 0.772 (Table 7.4), m\_c = 1.107]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Allowable L/d]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[6.4 × 1.000 × 0.772 × 1.107 = 5.46]], [#text(size: 7.6pt, fill: luma(85))[Table 7.3–7.5]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Actual L/d vs Allow.]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[6.29 vs 5.46]]], [#text(size: 7.6pt, fill: luma(85))[(FAIL — increase depth / steel)]],
)
  ]
  #v(0.18em)
  #block(breakable: false, width: 100%, inset: 4.5pt, radius: 2.5pt, fill: rgb("#fffbeb"), stroke: 0.4pt + rgb("#f59e0b"))[#text(size: 7.5pt, fill: rgb("#92400e"))[*參考手算註解 · Engineering Note:* v0.17.0 求解器已改用嚴格 0.45 f\_cu 矩形應力塊平衡計算 M\_u = 252.19 kN·m，並依 IVE CH4 §4.2.3(a) 排除單筋梁頂部架立筋（2T16），與手算平衡法完全一致。]]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* Fixed-end V\_0 & M\_0 (LC1) (`V_0 = w_d L + P_d; M_0 = -(w_d L²/2 + P_d x_p)` · Cantilever Fixed–Free, CoP Concrete 2013 Cl. 6.1.2)]
]
#v(0.35em)
#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[BM4 — 高強 C80 固端重載雙筋梁（高強分段 K′=0.094）] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| High-Strength C80 Fixed–Fixed Doubly-Reinforced Beam (`?example=BM4`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#fffbeb"), stroke: 0.4pt + rgb("#92400e"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#92400e"))[WARN]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* C80 混凝土（K′=0.094，禁止彎矩調幅，α\_z=0.36）高彎矩觸發雙筋配置與 7.0 N/mm² 剪應力上限。 #text(fill: luma(95))[— C80 tier (K′=0.094, no redistribution, α\_z=0.36) triggering doubly-reinforced section and 7.0 MPa shear cap.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Support / Section]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[simply-supported · rectangular]], [#text(size: 7.6pt, fill: luma(85))[Spans: \[7, 7\] m]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Beam b\_w × h]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[350 mm × 650 mm]], [#text(size: 7.6pt, fill: luma(85))[Cover c = 40 mm]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Materials f\_cu / f\_y]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[C80 (80 MPa) / Grade 500C]], [#text(size: 7.6pt, fill: luma(85))[Link Grade 500B (f\_yv=500)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Bars φ / Link φ\_v]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[T32 / φ\_v = 12 mm]], [#text(size: 7.6pt, fill: luma(85))[Self-weight: ON]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Unfactored Loads]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[g\_k,extra = 55 kN/m, q\_k = 45 kN/m]], [#text(size: 7.6pt, fill: luma(85))[DIL 2011 App. A: 24.5 kN/m³]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Effective Depth & Section]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Effective depth, d]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[650 − 40 − 12 − 32/2]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[582.0 mm]]], [#text(size: 7.6pt, fill: luma(85))[Cl. 1.5 / 4.2.4.1]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Loading & Design Forces]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Self-weight, w\_sw]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[24.5 × A\_sw = 5.574 kN/m]], [#text(size: 7.6pt, fill: luma(85))[DIL 2011 App. A]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[ULS UDL (LC1), w\_d]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[1.4(60.574) + 1.6(45.00) = 156.803 kN/m]], [#text(size: 7.6pt, fill: luma(85))[Table 2.1]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Max Sagging, M+]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[798.98 kN·m]], [#text(size: 7.6pt, fill: luma(85))[Gov: LC1]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Max Hogging, M−]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[-1179.35 kN·m]], [#text(size: 7.6pt, fill: luma(85))[Gov: LC1]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Design Moment, M\_gov]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[1179.35 kN·m]]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Max Shear, V\_max]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[874.06 kN]]], [#text(size: 7.6pt, fill: luma(85))[Gov: LC1]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Design for Bending Moment (CH4)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[K = M / (b d² f\_cu)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[1179.35×10⁶ / (350 × 582.0² × 80)]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.1243]], [#text(size: 7.6pt, fill: luma(85))[K' = 0.094 (Doubly reinforced — A'\_s req'd)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Lever arm, z]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[min(d\[0.5+√(0.25−K/0.9)\], 0.95d) = 513.0 mm]], [#text(size: 7.6pt, fill: luma(85))[x = 191.5 mm (α\_z=0.36)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Tension steel, A\_s,req]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[1179.35×10⁶ / (0.87 × 500 × 513.0) = 5273.4 mm²]], [#text(size: 7.6pt, fill: luma(85))[A\_s,min = 439.3 mm²]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Provided A\_s,prov]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[7T32 = 5629.7 mm²]]], [#text(size: 7.6pt, fill: luma(85))[100A\_s/bh = 2.47%]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Comp. steel, A'\_s,req]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[1278.6 mm² (Prov: 3T25 = 1472.6 mm²)]], [#text(size: 7.6pt, fill: luma(85))[Eq. 6.13–6.16]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Exact capacity, M\_u]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[1218.22 kN·m]]], [#text(size: 7.6pt, fill: luma(85))[0.45 f\_cu + strain-compat. f\_sc]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Design for Shear at Support (Table 6.3)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Critical shear, V\_crit]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[779.72 kN]], [#text(size: 7.6pt, fill: luma(85))[at d from support face]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Shear stress, v]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[779.72×10³ / (350 × 582.0) = 3.828 MPa]], [#text(size: 7.6pt, fill: luma(85))[v\_max = min(0.8√f\_cu, 7.0) = 7.00 MPa]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[100A\_s/(b\_v d) & (400/d)^¼]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[2.76% (≤ 3.0) ; (400/582.0)^¼ → 1.000]], [#text(size: 7.6pt, fill: luma(85))[(f\_cu/25)^⅓ = (80/25)^⅓]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Concrete shear, v\_c]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.79×(2.76)^⅓×1.00/1.25×(80/25)^⅓ = 1.307 MPa]], [#text(size: 7.6pt, fill: luma(85))[v\_c + 0.4 = 1.707 MPa (Table 6.3)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Req. A\_sv / s\_v]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[2.028 mm²/mm]], [#text(size: 7.6pt, fill: luma(85))[max s\_v ≤ 0.75d = 436 mm]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Links provided]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[T12-100 (2L) (500B)]]], [#text(size: 7.6pt, fill: luma(85))[Status: DESIGN\_LINKS]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Check Deflection by Span-to-depth Ratio]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Basic L/d (Table 7.3)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[26.0]], [#text(size: 7.6pt, fill: luma(85))[m\_l = 1.000 (Cl. 7.3.4.3)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Service stress, f\_s]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[⅔ f\_y (A\_s,req / A\_s,prov) = 292.1 MPa]], [#text(size: 7.6pt, fill: luma(85))[m\_t = 0.752 (Table 7.4), m\_c = 1.138]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Allowable L/d]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[26.0 × 1.000 × 0.752 × 1.138 = 22.25]], [#text(size: 7.6pt, fill: luma(85))[Table 7.3–7.5]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Actual L/d vs Allow.]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[12.03 vs 22.25]]], [#text(size: 7.6pt, fill: luma(85))[(Deflection ok)]],
)
  ]
  #v(0.18em)
  #block(breakable: false, width: 100%, inset: 4.5pt, radius: 2.5pt, fill: rgb("#fffbeb"), stroke: 0.4pt + rgb("#f59e0b"))[#text(size: 7.5pt, fill: rgb("#92400e"))[*參考手算註解 · Engineering Note:* v0.17.0 雙筋梁承載力 M\_u = 1218.22 kN·m 已依 CH4 p.35 及 Cl. 6.1.2.4(c) 採應變相容受壓筋應力 f\_sc = min(0.87 f\_y, E\_s ε\_cu(1 − d'/x))，高強混凝土或調幅未屈服時自動折減。]]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* K′=0.094, α\_z=0.36, v\_max=7.0 MPa, doubly-reinforced branch (`f_cu > 70 ⇒ x/d ≤ 0.33, K′=0.094, v_max = min(0.8√f_cu, 7.0)` · HK CoP Concrete 2013 Cl. 6.1.2.4(b)–(c) & Cl. 6.1.2.5(a) Eq. 6.19)]
]
#v(0.35em)
#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[BM5 — 偏置重集中荷載抗剪控制簡支梁（x\_P = 1.50 m）] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| Eccentric Heavy Point-Load Shear-Critical Beam (x\_P = 1.50 m) (`?example=BM5`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#ecfdf5"), stroke: 0.4pt + rgb("#065f46"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#065f46"))[PASS]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* 5.0 m 簡支梁於 x = 1.50 m 施加 180/120 kN 集中力，核對左右反力、剪力跳幅 ΔV = P\_d 與臨界截面彎矩。 #text(fill: luma(95))[— 5.0 m simply-supported beam with 180/120 kN point load at x = 1.50 m; checks R\_L, R\_R, shear jump ΔV = P\_d, and M(x\_P).]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Support / Section]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[simply-supported · rectangular]], [#text(size: 7.6pt, fill: luma(85))[Spans: \[5, 5\] m]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Beam b\_w × h]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[300 mm × 750 mm]], [#text(size: 7.6pt, fill: luma(85))[Cover c = 35 mm]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Materials f\_cu / f\_y]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[C40 (40 MPa) / Grade 500B]], [#text(size: 7.6pt, fill: luma(85))[Link Grade 500B (f\_yv=500)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Bars φ / Link φ\_v]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[T32 / φ\_v = 10 mm]], [#text(size: 7.6pt, fill: luma(85))[Self-weight: ON]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Unfactored Loads]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[g\_k,extra = 18 kN/m, q\_k = 12 kN/m]], [#text(size: 7.6pt, fill: luma(85))[DIL 2011 App. A: 24.5 kN/m³]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Effective Depth & Section]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Effective depth, d]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[750 − 35 − 10 − 32/2]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[689.0 mm]]], [#text(size: 7.6pt, fill: luma(85))[Cl. 1.5 / 4.2.4.1]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Loading & Design Forces]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Self-weight, w\_sw]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[24.5 × A\_sw = 5.513 kN/m]], [#text(size: 7.6pt, fill: luma(85))[DIL 2011 App. A]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[ULS UDL (LC1), w\_d]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[1.4(23.512) + 1.6(12.00) = 52.117 kN/m]], [#text(size: 7.6pt, fill: luma(85))[Table 2.1]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Max Sagging, M+]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[603.01 kN·m]], [#text(size: 7.6pt, fill: luma(85))[Gov: LC1]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Max Hogging, M−]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.00 kN·m]], [#text(size: 7.6pt, fill: luma(85))[Gov: LC1]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Design Moment, M\_gov]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[603.01 kN·m]]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Max Shear, V\_max]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[441.09 kN]]], [#text(size: 7.6pt, fill: luma(85))[Gov: LC1]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Design for Bending Moment (CH4)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[K = M / (b d² f\_cu)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[603.01×10⁶ / (300 × 689.0² × 40)]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.1059]], [#text(size: 7.6pt, fill: luma(85))[K' = 0.156 (Singly reinforced)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Lever arm, z]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[min(d\[0.5+√(0.25−K/0.9)\], 0.95d) = 595.2 mm]], [#text(size: 7.6pt, fill: luma(85))[x = 208.5 mm (α\_z=0.45)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Tension steel, A\_s,req]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[603.01×10⁶ / (0.87 × 500 × 595.2) = 2329.0 mm²]], [#text(size: 7.6pt, fill: luma(85))[A\_s,min = 292.5 mm²]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Provided A\_s,prov]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[3T32 = 2412.7 mm²]]], [#text(size: 7.6pt, fill: luma(85))[100A\_s/bh = 1.07%]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Exact capacity, M\_u]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[621.14 kN·m]]], [#text(size: 7.6pt, fill: luma(85))[0.45 f\_cu block (no carriers)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Design for Shear at Support (Table 6.3)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Critical shear, V\_crit]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[402.01 kN]], [#text(size: 7.6pt, fill: luma(85))[at d from support face]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Shear stress, v]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[402.01×10³ / (300 × 689.0) = 1.945 MPa]], [#text(size: 7.6pt, fill: luma(85))[v\_max = min(0.8√f\_cu, 7.0) = 5.06 MPa]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[100A\_s/(b\_v d) & (400/d)^¼]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[1.17% (≤ 3.0) ; (400/689.0)^¼ → 1.000]], [#text(size: 7.6pt, fill: luma(85))[(f\_cu/25)^⅓ = (40/25)^⅓]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Concrete shear, v\_c]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.79×(1.17)^⅓×1.00/1.25×(40/25)^⅓ = 0.778 MPa]], [#text(size: 7.6pt, fill: luma(85))[v\_c + 0.4 = 1.178 MPa (Table 6.3)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Req. A\_sv / s\_v]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.804 mm²/mm]], [#text(size: 7.6pt, fill: luma(85))[max s\_v ≤ 0.75d = 517 mm]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Links provided]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[T10-175 (2L) (500B)]]], [#text(size: 7.6pt, fill: luma(85))[Status: DESIGN\_LINKS]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Check Deflection by Span-to-depth Ratio]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Basic L/d (Table 7.3)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[20.0]], [#text(size: 7.6pt, fill: luma(85))[m\_l = 1.000 (Cl. 7.3.4.3)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Service stress, f\_s]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[⅔ f\_y (A\_s,req / A\_s,prov) = 321.8 MPa]], [#text(size: 7.6pt, fill: luma(85))[m\_t = 0.802 (Table 7.4), m\_c = 1.061]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Allowable L/d]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[20.0 × 1.000 × 0.802 × 1.061 = 17.02]], [#text(size: 7.6pt, fill: luma(85))[Table 7.3–7.5]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Actual L/d vs Allow.]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[7.26 vs 17.02]]], [#text(size: 7.6pt, fill: luma(85))[(Deflection ok)]],
)
  ]
  #v(0.18em)
  #block(breakable: false, width: 100%, inset: 4.5pt, radius: 2.5pt, fill: rgb("#fffbeb"), stroke: 0.4pt + rgb("#f59e0b"))[#text(size: 7.5pt, fill: rgb("#92400e"))[*參考手算註解 · Engineering Note:* v0.17.0 求解器已改用嚴格 0.45 f\_cu 矩形應力塊平衡計算 M\_u = 621.14 kN·m，並依 IVE CH4 §4.2.3(a) 排除單筋梁頂部架立筋（2T16），與手算平衡法完全一致。]]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* R\_L, R\_R, ΔV at x=1.50 m, M(1.50 m) (`P_d = 1.4(180)+1.6(120) = 444 kN; R_L = w_d L/2 + P_d(L-a)/L` · Simply supported beam with UDL + eccentric point load at a = 1.50 m)]
]
#v(0.35em)

#pagebreak(weak: true)
= 第 4 章：鋼筋混凝土柱、雙向壓彎 N–M 互制與二階效應 · RC Columns: Biaxial N–M Interaction, Slenderness & Second-Order Effects

#chapter-opener(
  [第二篇：鋼筋混凝土構件設計與 35 算例精解 · Part II: Reinforced Concrete Element Design & 35 Verified Worked Examples],
  [4],
  [鋼筋混凝土柱、雙向壓彎 N–M 互制與二階效應],
  [RC Columns: Biaxial N–M Interaction, Slenderness & Second-Order Effects],
  [對標 HKCP-2013 Cl. 6.2.1、Table 6.10–6.11、Eq. 6.53–6.58 與 PolyU CSE30310 Lectures 8–9（算例 CL1–CL5）],
  [
- 按 Table 6.10–6.11 判定端支承約束（Condition 1–4）、計算有效高度係數 β 及長細比 le/h（短柱 vs 長細柱）。
- 運用應變相容纖維積分求解柱 N–M 承載力包絡曲線、Eq. 6.53 雙向彎矩放大係數 β 及長細柱附加彎矩 Madd。
- 依 Cl. 9.5 & Cl. 9.9.2 核對柱縱筋率（0.8%–4%）、軸壓比限值 Ncr ≤ 0.75（Eq. 9.6）及邊界箍筋約束間距。
  ],
  [
- *Cl. 6.2.1.1 & Table 6.10–6.11*（CoP Concrete 2013）：有支撐／無支撐柱端支承條件 1–4 與有效高度係數 β
- *Cl. 6.2.1.3 Eq. 6.53*（CoP Concrete 2013）：雙向偏心壓彎等價單向設計彎矩（Mx' / My'）
- *Cl. 6.2.1.4 & Eq. 6.54–6.57*（CoP Concrete 2013）：長細柱撓度 au、修正係數 K 與附加二階彎矩 Madd = N·au
- *Cl. 9.5 & Cl. 9.9.2 (Apr 2024)*（CoP Concrete 2013）：柱縱筋限值、軸壓比約束區與 Fig. 9.5 橫向箍筋詳圖
  ],
)

#figure-box("diagrams/column-interaction.svg", [圖 4.1：鋼筋混凝土柱軸力—彎矩（N–M）承載力包絡曲線，標示軸壓控制區、平衡破壞點（Nb, Mb）、受拉控制區及長細柱二階附加彎矩路徑。], [Fig. 4.1: RC column N–M interaction envelope highlighting compression-controlled, balanced (Nb, Mb), tension-controlled zones, and second-order Madd trajectory.])

== 4.1 短柱／長細柱分界、最小偏心與 N–M 嚴格應變相容 · 4.1 Slenderness Classification, Minimum Eccentricity & N–M Strain Compatibility

有支撐柱當 lex/h 與 ley/b 均 \< 15 時屬短柱（無支撐柱門檻為 \< 10）；否則必須計入長細附加彎矩 Madd = N·au（au = βa K h）。HKCP 規定任何柱在設計時均須包含至少 e\_min = min(0.05h, 20 mm) 的施工最小偏心。

#text(size: 8.6pt, fill: luma(75))[Braced columns are stocky when both lex/h and ley/b \< 15 (unbraced \< 10); slender columns add second-order Madd = N·au. Every column check enforces minimum eccentricity e\_min = min(0.05h, 20 mm).]

在圓形及矩形柱斷面上，HKStructViz 以精確離散混凝土條帶與每根鋼筋座標進行完整應變相容積分，直接求出包絡面上之精確需求能力比 DCR，且嚴格執行 Fail-Closed 邊界紀律（原始 DCR \> 1.0000 即使為 1.00005 亦一律判 FAIL，絕不靠四捨五入蒙混過關）。

#text(size: 8.6pt, fill: luma(75))[HKStructViz integrates exact concrete strips and discrete bar coordinates across rectangular and circular sections, strictly classifying any exact DCR \> 1.0 as FAIL without display-rounding masking.]

#eq-box([Eq. 4.1], [長細柱二階附加彎矩（Cl. 6.2.1.4） · Slender Column Second-Order Moment], [$ M_("add") = N a_u = N beta_a K h, quad beta_a = 1/2000 (l_e / b')^2, quad K = (N_(u z) - N)/(N_(u z) - N_("bal")) <= 1.0 $])
#eq-box([Eq. 4.2], [軸壓增強柱抗剪（Eq. 6.58a–c） · Axial-Enhanced Column Shear], [$ v'_c = v_c + 0.6 (N V h)/(A_c M) $])
== 柱端部支承條件 1–4 與側移（Braced / Unbraced）對照表 · End Conditions 1–4 Reference

#block(breakable: false)[
#table(
  columns: (14%, 22%, 32%, 32%),
  inset: 5pt,
  stroke: 0.45pt + rgb("#cbd5e1"),
  fill: (_, y) => if y == 0 { rgb("#e2ecf7") } else if calc.odd(y) { rgb("#f8fafc") } else { white },
  table.header([*條件*], [*支承類型*], [*繁體中文工程含義（Cl. 6.2.1.1(e)）*], [*English Meaning (Tables 6.11–6.12)*]),
  [*Cond. 1*], [剛接 Fixed], [柱端與剛度至少相等的梁或基礎整體澆築，轉動完全受約束。], [Monolithic connection to beams/base of at least equal stiffness.],
  [*Cond. 2*], [半剛接 Semi-rigid], [柱端與較淺梁整體連接，提供部分轉動約束。], [Monolithic connection to shallower beams providing partial restraint.],
  [*Cond. 3*], [鉸支 Pinned], [名義鉸接支座，可自由轉動但水平位移受約束。], [Nominal pin allowing rotation with negligible moment restraint.],
  [*Cond. 4*], [自由端 Free End], [僅適用於*無支撐柱頂*自由懸臂端（如 CL5，`β = 2.20`）；有支撐或底端選用一律 BLOCKED。], [Free cantilever top in *Unbraced* columns only; fail-closed BLOCKED otherwise.],
)
]
#v(0.4em)

== 本章五個單一數據源實算例題 · Five Single-Source Worked Examples

#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[CL1 — 住宅標準短支撐矩形柱（Cond. 1/1，4 工況包絡）] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| Residential Short Braced Rectangular Column (Cond. 1/1) (`?example=CL1`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#ecfdf5"), stroke: 0.4pt + rgb("#065f46"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#065f46"))[PASS]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* 500×500 mm、L\_0=3.15 m、C45、有側向支撐，核對 Table 6.11 β=0.75、短柱分類與多工況作用組。 #text(fill: luma(95))[— 500×500 mm, L\_0=3.15 m, C45, braced; checks Table 6.11 β=0.75, short classification, and multi-case actions.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Section / Shape]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[rectangular 500×500 mm]], [#text(size: 7.6pt, fill: luma(85))[A\_c = 250000 mm²]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Clear height, L\_0]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[3.15 m (braced)]], [#text(size: 7.6pt, fill: luma(85))[End X: 1/1, Y: 1/1]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Concrete / Rebar]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[C45 · 8T25]], [#text(size: 7.6pt, fill: luma(85))[A\_sc = 3927 mm² (ρ = 1.57%)]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Effective Height & Slenderness (CH6)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Eff. height factor, β]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[β\_x = 0.75, β\_y = 0.75]], [#text(size: 7.6pt, fill: luma(85))[Table 6.11–6.12]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Eff. height, l\_e = β l\_0]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[l\_e,x = 0.75×3.15 = 2.362 m ; l\_e,y = 2.362 m]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Slenderness l\_e / h]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[x: 4.72, y: 4.72]]], [#text(size: 7.6pt, fill: luma(85))[Limit 15 (SHORT)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Add. moment M\_add]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[M\_add,x = 0.0, M\_add,y = 0.0 kN·m]], [#text(size: 7.6pt, fill: luma(85))[K\_x = 1.000]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Governing Biaxial Capacity & Shear]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Governing (LC3)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[N = 1350.0 kN, M\_dx = 265.0, M\_dy = 55.0 kN·m]], [#text(size: 7.6pt, fill: luma(85))[N+ = compression]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[DCR (Numerical Model)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[55.3%]]], [#text(size: 7.6pt, fill: luma(85))[Cl. 6.2.1.4(a) strain compat.]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[DCR (Simplified Method)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[61.1%]], [#text(size: 7.6pt, fill: luma(85))[Table 6.14 / Eq. 6.57–6.58]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Axial ratio / Shear]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[N/(f\_cu A\_c) = 0.320 · Shear: PASS]]], [#text(size: 7.6pt, fill: luma(85))[l\_cr = 1000 mm]],
)
  ]
  #v(0.18em)
  #block(breakable: false, width: 100%, inset: 4.5pt, radius: 2.5pt, fill: rgb("#fffbeb"), stroke: 0.4pt + rgb("#f59e0b"))[#text(size: 7.5pt, fill: rgb("#92400e"))[*參考手算註解 · Engineering Note:* 三維 N–M\_x–M\_y 為數值應變相容矩形應力塊模型（Fig. 6.1），與 CH6 簡化對稱配筋法（Eq. 6.57–6.58 / Table 6.14）數值可能略有差異。]]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* β=0.75, l\_e=2.3625 m, l\_e/h=4.725 ≤ 15 (Short), M\_add=0 (`Table 6.11 (Braced Cond. 1/1): β=0.75; l_e = β L_0; Short if l_e/h < 15` · HK CoP Concrete 2013 Cl. 6.2.1.1(c)–(e) & Table 6.11; 3D N-M-M capacity via strain-compatibility solver)]
]
#v(0.35em)
#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[CL2 — 大堂雙層高長細支撐柱（P–Δ 附加彎矩 M\_add）] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| Double-Height Slender Braced Lobby Column (P–Δ M\_add) (`?example=CL2`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#ecfdf5"), stroke: 0.4pt + rgb("#065f46"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#065f46"))[PASS]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* 400×400 mm、L\_0=7.50 m、Cond. 2/2（β=0.85），觸發長細柱分類與 Cl. 6.2.1.3 附加彎矩。 #text(fill: luma(95))[— 400×400 mm, L\_0=7.50 m, Cond. 2/2 (β=0.85); triggers slender classification and Cl. 6.2.1.3 M\_add.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Section / Shape]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[rectangular 400×400 mm]], [#text(size: 7.6pt, fill: luma(85))[A\_c = 160000 mm²]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Clear height, L\_0]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[7.5 m (braced)]], [#text(size: 7.6pt, fill: luma(85))[End X: 2/2, Y: 2/2]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Concrete / Rebar]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[C45 · 8T25]], [#text(size: 7.6pt, fill: luma(85))[A\_sc = 3927 mm² (ρ = 2.45%)]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Effective Height & Slenderness (CH6)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Eff. height factor, β]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[β\_x = 0.85, β\_y = 0.85]], [#text(size: 7.6pt, fill: luma(85))[Table 6.11–6.12]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Eff. height, l\_e = β l\_0]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[l\_e,x = 0.85×7.5 = 6.375 m ; l\_e,y = 6.375 m]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Slenderness l\_e / h]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[x: 15.94, y: 15.94]]], [#text(size: 7.6pt, fill: luma(85))[Limit 15 (SLENDER)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Add. moment M\_add]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[M\_add,x = 85.3, M\_add,y = 85.3 kN·m]], [#text(size: 7.6pt, fill: luma(85))[K\_x = 0.907]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Governing Biaxial Capacity & Shear]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Governing (LC1)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[N = 1850.0 kN, M\_dx = 172.3, M\_dy = 139.3 kN·m]], [#text(size: 7.6pt, fill: luma(85))[N+ = compression]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[DCR (Numerical Model)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[81.5%]]], [#text(size: 7.6pt, fill: luma(85))[Cl. 6.2.1.4(a) strain compat.]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[DCR (Simplified Method)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[84.7%]], [#text(size: 7.6pt, fill: luma(85))[Table 6.14 / Eq. 6.57–6.58]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Axial ratio / Shear]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[N/(f\_cu A\_c) = 0.257 · Shear: PASS]]], [#text(size: 7.6pt, fill: luma(85))[l\_cr = 1250 mm]],
)
  ]
  #v(0.18em)
  #block(breakable: false, width: 100%, inset: 4.5pt, radius: 2.5pt, fill: rgb("#fffbeb"), stroke: 0.4pt + rgb("#f59e0b"))[#text(size: 7.5pt, fill: rgb("#92400e"))[*參考手算註解 · Engineering Note:* 三維 N–M\_x–M\_y 為數值應變相容矩形應力塊模型（Fig. 6.1），與 CH6 簡化對稱配筋法（Eq. 6.57–6.58 / Table 6.14）數值可能略有差異。]]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* β=0.85, l\_e=6.375 m, l\_e/h=15.9375 \> 15 (Slender), β\_a & M\_add \> 0 (`Table 6.11 (2/2): β=0.85; β_a = (1/2000)(l_e/b′)²; a_u = β_a K h` · HK CoP Concrete 2013 Cl. 6.2.1.3 Eq. 6.48–6.51)]
]
#v(0.35em)
#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[CL3 — 高層塔樓 C80 雙向偏壓四角加大筋柱] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| High-Rise C80 Biaxial Column with Enlarged Corner Bars (`?example=CL3`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#ecfdf5"), stroke: 0.4pt + rgb("#065f46"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#065f46"))[PASS]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* 600×800 mm、C80 高強混凝土、四角 T40 加大筋，核對不同長短軸長細比與軸壓比檢核。 #text(fill: luma(95))[— 600×800 mm, C80 high-strength concrete, enlarged T40 corners; checks dual-axis slenderness and axial ratio.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Section / Shape]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[rectangular 600×800 mm]], [#text(size: 7.6pt, fill: luma(85))[A\_c = 480000 mm²]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Clear height, L\_0]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[3.5 m (braced)]], [#text(size: 7.6pt, fill: luma(85))[End X: 1/1, Y: 1/1]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Concrete / Rebar]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[C80 · 4T40 + 10T32]], [#text(size: 7.6pt, fill: luma(85))[A\_sc = 13069 mm² (ρ = 2.72%)]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Effective Height & Slenderness (CH6)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Eff. height factor, β]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[β\_x = 0.75, β\_y = 0.75]], [#text(size: 7.6pt, fill: luma(85))[Table 6.11–6.12]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Eff. height, l\_e = β l\_0]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[l\_e,x = 0.75×3.5 = 2.625 m ; l\_e,y = 2.625 m]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Slenderness l\_e / h]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[x: 3.28, y: 4.38]]], [#text(size: 7.6pt, fill: luma(85))[Limit 15 (SHORT)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Add. moment M\_add]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[M\_add,x = 0.0, M\_add,y = 0.0 kN·m]], [#text(size: 7.6pt, fill: luma(85))[K\_x = 1.000]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Governing Biaxial Capacity & Shear]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Governing (LC2)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[N = 11800.0 kN, M\_dx = 1180.0, M\_dy = 760.0 kN·m]], [#text(size: 7.6pt, fill: luma(85))[N+ = compression]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[DCR (Numerical Model)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[70.0%]]], [#text(size: 7.6pt, fill: luma(85))[Cl. 6.2.1.4(a) strain compat.]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[DCR (Simplified Method)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[75.3%]], [#text(size: 7.6pt, fill: luma(85))[Table 6.14 / Eq. 6.57–6.58]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Axial ratio / Shear]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[N/(f\_cu A\_c) = 0.422 · Shear: PASS]]], [#text(size: 7.6pt, fill: luma(85))[l\_cr = 1600 mm]],
)
  ]
  #v(0.18em)
  #block(breakable: false, width: 100%, inset: 4.5pt, radius: 2.5pt, fill: rgb("#fffbeb"), stroke: 0.4pt + rgb("#f59e0b"))[#text(size: 7.5pt, fill: rgb("#92400e"))[*參考手算註解 · Engineering Note:* 三維 N–M\_x–M\_y 為數值應變相容矩形應力塊模型（Fig. 6.1），與 CH6 簡化對稱配筋法（Eq. 6.57–6.58 / Table 6.14）數值可能略有差異。]]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* β=0.75, l\_ex/h=3.281, l\_ey/b=4.375, N/(f\_cu A\_c) for LC1 (`A_c = 600×800 = 480,000 mm²; N/(f_cu A_c) = 16200×10³/(80×480000) = 0.4219` · HK CoP Concrete 2013 Cl. 6.2.1 & Cl. 9.9.2.1 ductility axial ratio)]
]
#v(0.35em)
#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[CL4 — 圓形螺旋箍筋柱（Cl. 6.2.1.4 Eq. 6.58a/c）] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| Circular Ø600 Spiral Column (Cl. 6.2.1.4 Eq. 6.58a/c) (`?example=CL4`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#fffbeb"), stroke: 0.4pt + rgb("#92400e"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#92400e"))[WARN]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* 直徑 600 mm 圓形螺旋柱，核對有效寬度與圓柱抗剪面積、長細比及鋼筋配筋率。 #text(fill: luma(95))[— Ø600 mm circular spiral column; verifies circular area, steel ratio ρ, and slenderness.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Section / Shape]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[circular Ø600 mm]], [#text(size: 7.6pt, fill: luma(85))[A\_c = 282743 mm²]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Clear height, L\_0]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[4.2 m (braced)]], [#text(size: 7.6pt, fill: luma(85))[End X: 1/1, Y: 1/1]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Concrete / Rebar]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[C50 · 12T25]], [#text(size: 7.6pt, fill: luma(85))[A\_sc = 5890 mm² (ρ = 2.08%)]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Effective Height & Slenderness (CH6)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Eff. height factor, β]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[β\_x = 0.75, β\_y = 0.75]], [#text(size: 7.6pt, fill: luma(85))[Table 6.11–6.12]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Eff. height, l\_e = β l\_0]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[l\_e,x = 0.75×4.2 = 3.150 m ; l\_e,y = 3.150 m]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Slenderness l\_e / h]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[x: 5.25, y: 5.25]]], [#text(size: 7.6pt, fill: luma(85))[Limit 15 (SHORT)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Add. moment M\_add]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[M\_add,x = 0.0, M\_add,y = 0.0 kN·m]], [#text(size: 7.6pt, fill: luma(85))[K\_x = 1.000]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Governing Biaxial Capacity & Shear]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Governing (LC3)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[N = 1100.0 kN, M\_dx = 380.0, M\_dy = -195.0 kN·m]], [#text(size: 7.6pt, fill: luma(85))[N+ = compression]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[DCR (Numerical Model)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[65.8%]]], [#text(size: 7.6pt, fill: luma(85))[Cl. 6.2.1.4(a) strain compat.]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[DCR (Simplified Method)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[65.8%]], [#text(size: 7.6pt, fill: luma(85))[Directional numerical check]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Axial ratio / Shear]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[N/(f\_cu A\_c) = 0.340 · Shear: WARN]]], [#text(size: 7.6pt, fill: luma(85))[l\_cr = 1200 mm]],
)
  ]
  #v(0.18em)
  #block(breakable: false, width: 100%, inset: 4.5pt, radius: 2.5pt, fill: rgb("#fffbeb"), stroke: 0.4pt + rgb("#f59e0b"))[#text(size: 7.5pt, fill: rgb("#92400e"))[*參考手算註解 · Engineering Note:* 三維 N–M\_x–M\_y 為數值應變相容矩形應力塊模型（Fig. 6.1），與 CH6 簡化對稱配筋法（Eq. 6.57–6.58 / Table 6.14）數值可能略有差異。]]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* A\_c = πD²/4, A\_sc, ρ% (`A_c = π(600)²/4 = 282,743 mm²; ρ = 100·A_sc / A_c` · HK CoP Concrete 2013 Cl. 6.2.1.4(e)(iii) Eq. 6.58a–c)]
]
#v(0.35em)
#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[CL5 — 無側向支撐懸臂柱（頂部 Condition 4 自由端，β = 2.2）] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| Unbraced Cantilever Column (Top Cond. 4 Free End, β = 2.2) (`?example=CL5`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#ecfdf5"), stroke: 0.4pt + rgb("#065f46"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#065f46"))[PASS]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* 500×500 mm、L\_0=4.20 m、無側向支撐（Unbraced）頂端 Condition 4 / 底端 Condition 1，Table 6.12 β=2.20，長細比 18.48 \> 10。 #text(fill: luma(95))[— 500×500 mm, L\_0=4.20 m, unbraced Top Cond. 4 / Bot Cond. 1; Table 6.12 β=2.20, l\_e/h=18.48 \> 10 (Slender).]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Section / Shape]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[rectangular 500×500 mm]], [#text(size: 7.6pt, fill: luma(85))[A\_c = 250000 mm²]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Clear height, L\_0]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[4.2 m (unbraced)]], [#text(size: 7.6pt, fill: luma(85))[End X: 4/1, Y: 4/1]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Concrete / Rebar]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[C45 · 8T25]], [#text(size: 7.6pt, fill: luma(85))[A\_sc = 3927 mm² (ρ = 1.57%)]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Effective Height & Slenderness (CH6)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Eff. height factor, β]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[β\_x = 2.20, β\_y = 2.20]], [#text(size: 7.6pt, fill: luma(85))[Table 6.11–6.12]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Eff. height, l\_e = β l\_0]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[l\_e,x = 2.20×4.2 = 9.240 m ; l\_e,y = 9.240 m]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Slenderness l\_e / h]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[x: 18.48, y: 18.48]]], [#text(size: 7.6pt, fill: luma(85))[Limit 10 (SLENDER)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Add. moment M\_add]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[M\_add,x = 102.5, M\_add,y = 102.5 kN·m]], [#text(size: 7.6pt, fill: luma(85))[K\_x = 1.000]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Governing Biaxial Capacity & Shear]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Governing (LC1)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[N = 1200.0 kN, M\_dx = 282.5, M\_dy = 162.5 kN·m]], [#text(size: 7.6pt, fill: luma(85))[N+ = compression]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[DCR (Numerical Model)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[71.9%]]], [#text(size: 7.6pt, fill: luma(85))[Cl. 6.2.1.4(a) strain compat.]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[DCR (Simplified Method)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[84.5%]], [#text(size: 7.6pt, fill: luma(85))[Table 6.14 / Eq. 6.57–6.58]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Axial ratio / Shear]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[N/(f\_cu A\_c) = 0.107 · Shear: PASS]]], [#text(size: 7.6pt, fill: luma(85))[l\_cr = 750 mm]],
)
  ]
  #v(0.18em)
  #block(breakable: false, width: 100%, inset: 4.5pt, radius: 2.5pt, fill: rgb("#fffbeb"), stroke: 0.4pt + rgb("#f59e0b"))[#text(size: 7.5pt, fill: rgb("#92400e"))[*參考手算註解 · Engineering Note:* 三維 N–M\_x–M\_y 為數值應變相容矩形應力塊模型（Fig. 6.1），與 CH6 簡化對稱配筋法（Eq. 6.57–6.58 / Table 6.14）數值可能略有差異。]]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* β=2.20, l\_e=9.24 m, l\_e/h=18.48 \> 10 (Unbraced Slender) (`Table 6.12 (Unbraced Cond. 1 & 4): β=2.2; l_e/h = 2.2×4.2/0.5 = 18.48 > 10` · HK CoP Concrete 2013 Cl. 6.2.1.1(e)(ii) Table 6.12 (end rotational restraint ≠ sway bracing))]
]
#v(0.35em)

#pagebreak(weak: true)
= 第 5 章：單向板、雙向板、無梁板沖切與轉換板設計 · One-Way, Two-Way, Flat-Slab Punching & Transfer Plate Design

#chapter-opener(
  [第二篇：鋼筋混凝土構件設計與 35 算例精解 · Part II: Reinforced Concrete Element Design & 35 Verified Worked Examples],
  [5],
  [單向板、雙向板、無梁板沖切與轉換板設計],
  [One-Way, Two-Way, Flat-Slab Punching & Transfer Plate Design],
  [對標 HKCP-2013 Cl. 6.1.3–6.1.5、Table 6.13–6.14、D2-SLAB-01 三階段沖切與 PolyU Lectures 7–8（算例 SL1–SL5）],
  [
- 掌握單向板、雙向板（Table 6.13 彎矩係數與 Table 6.14 邊緣剪力）、肋形／華夫板及無梁板之受力機制與撓度跨厚比控制。
- 熟練無梁板與轉換板之柱周壓剪 u0 與 1.5d 周邊沖切（Eq. 6.40–6.43、Fig. 6.14 6d 範圍開孔射線扣減與托板外緣檢核）。
- 理解高層建築樓板橫隔（Diaphragm）傳力角色與 Cl. 5.5 / Cl. 6.9 厚轉換板三維壓拉桿檢核界線。
  ],
  [
- *Cl. 6.1.3 & Table 6.13–6.14*（CoP Concrete 2013）：雙向簡支／約束矩形板彎矩與支座線剪力係數
- *Cl. 6.1.5.7 Eq. 6.40–6.43 & Fig. 6.14–6.15*（CoP Concrete 2013）：不平衡彎矩係數 Veff、開孔 6d 射線扣減與多圈沖切
- *Cl. 7.3.4 & Table 7.3–7.4*（CoP Concrete 2013）：樓板基本跨厚比與受拉筋應力修正係數
  ],
)

#figure-box("diagrams/shear-truss.svg", [圖 5.1：45° 抗剪桁架類比、柱周沖切錐（u0 柱面壓剪與 1.5d 臨界沖切周長 u1）及 Fig. 6.14 開孔射線扣減示意。], [Fig. 5.1: 45° shear truss analogy, punching shear critical perimeters (column face u0 and 1.5d perimeter u1), and Fig. 6.14 radial opening shadow deduction.])

== 5.1 沖切剪力、不平衡彎矩與 6d 開孔扣減（Eq. 6.40–6.43） · 5.1 Punching Shear, Unbalanced Moment & 6d Opening Deduction

無梁板與轉換板常受沖切剪力主控。必須同時檢核柱面周長 u0 處之最大名義剪應力（v\_max ≤ min(0.8√fcu, 7.0 MPa)），以及距柱面 1.5d 處臨界周長 u1 之設計剪應力 v1 = Veff / (u1 d) ≤ vc（若超出 vc 則須按 Cl. 6.1.5.7 設置抗沖切筋並向外擴圈檢核至 u\_out）。

#text(size: 8.6pt, fill: luma(75))[Flat slabs and transfer plates are typically governed by punching shear at both column face u0 (v\_max \<= min(0.8√fcu, 7.0 MPa)) and critical perimeter u1 at 1.5d (v1 = Veff / (u1 d)).]

若柱邊 6d 範圍內設有管井或開孔，HKCP Fig. 6.14 要求從柱中心向開孔邊緣繪製切線，將被遮蔽的臨界周長段由 u1 中扣除（若開孔寬度超限或存在多開孔重疊，HKStructViz 會即時標示 NOT\_ASSESSED 防止假 PASS）。

#text(size: 8.6pt, fill: luma(75))[Openings within 6d of the column face reduce effective u1 by radial shadow projection per Fig. 6.14; multiple or oversized openings fail closed to NOT\_ASSESSED.]

#eq-box([Eq. 5.1], [有效沖切剪力與周長剪應力（Eq. 6.40–6.43） · Effective Punching Shear & Stress], [$ V_("eff") = V_t (1 + (1.5 M_t)/(V_t x)), quad v = V_("eff") / (u_("eff") d) $])
== 樓板抗剪與沖切檢核清單（D2-SLAB-01 三階段新規）· Slab Shear & Punching Checklist

#block(breakable: false)[
#table(
  columns: (22%, 39%, 39%),
  inset: 5pt,
  stroke: 0.45pt + rgb("#cbd5e1"),
  fill: (_, y) => if y == 0 { rgb("#e2ecf7") } else if calc.odd(y) { rgb("#f8fafc") } else { white },
  table.header([*板型 Slab Type*], [*必要參數與檢核重點（繁中）*], [*Key Inputs & Fail-Closed Guards (En)*]),
  [*雙向實心板* #linebreak() Two-Way Solid], [分別確認 X／Y 向支座頂筋（`slabYTopBarDia/SpacingMm`），逐邊按 Table 6.7 / 6.3 / 6.8 檢核。], [Explicit X & Y support top steel; per-edge Table 6.7 / 6.3 / 6.8 shear checks.],
  [*密肋／井字板* #linebreak() Ribbed / Waffle], [實心頭外緣負彎矩肋抗剪用實配頂筋與 `d_top`，嚴格 `v < vc`；`1.5d` 切入密肋標示 `NOT_ASSESSED`。], [Solid-head hogging rib shear uses provided top steel & `d_top`, strict `v < vc`, and Cl. 6.1.4.4(a) guard.],
  [*無梁平板* #linebreak() Flat Slab], [托板外緣獨立輸入實配外緣頂筋（缺欄 `BLOCKED`）；Fig. 6.14 精確射線扣減；`h ≤ 200 mm` 需箍筋直接 `FAIL`。], [Independent drop-edge steel (`BLOCKED` if missing); exact Fig. 6.14 ray opening deduction; `h <= 200 mm` link need `FAIL`.],
  [*轉換板* #linebreak() Transfer Plate], [600–4000 mm 多層鋼筋形心、上下柱雙重沖切與 Cl. 6.9 3D STM；維持誠實範圍標記。], [Multi-layer steel centroid, dual punching, Cl. 6.9 3D STM; honest `NOT ASSESSED` scope verdicts.],
)
]
#v(0.4em)

== 本章五個單一數據源實算例題 · Five Single-Source Worked Examples

#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[SL1 — 單向簡支寫字樓樓板（面荷載 → 1 m 板帶與自重切換）] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| One-Way Simply-Supported Office Slab (Area → 1 m Strip & SW Toggle) (`?example=SL1`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#fffbeb"), stroke: 0.4pt + rgb("#92400e"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#92400e"))[WARN]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* 4.0×9.0 m、h=175 mm、C35，核對自重 4.2875 kPa、設計面荷載 n=12.9025 kPa 及簡支跨中彎矩 n L\_x²/8。 #text(fill: luma(95))[— 4.0×9.0 m, h=175 mm, C35; checks SW=4.2875 kPa, n=12.9025 kPa, and midspan M = n L\_x²/8.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[System / Case]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[one-way (Case case1\_interior)]], [#text(size: 7.6pt, fill: luma(85))[L\_x × L\_y = 4 × 9 m]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Thickness / Cover]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[h = 175 mm, c = 25 mm]], [#text(size: 7.6pt, fill: luma(85))[C35, Grade 500B]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Loads (unfactored)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[Finishes = 1.5 kPa, Q\_k = 3 kPa]], [#text(size: 7.6pt, fill: luma(85))[Self-weight: ON]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Loading (per m width — CH5)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Slab self-weight, g\_sw]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[24.5 × 0.175 = 4.287 kN/m²]], [#text(size: 7.6pt, fill: luma(85))[DIL 2011 App. A]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[ULS load, n\_ULS]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[1.4(5.787) + 1.6(3.00) = 12.902 kN/m²]]], [#text(size: 7.6pt, fill: luma(85))[(SW OFF: 6.900 kN/m²)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Effective Depth & Flexure]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Effective depth, d\_x / d\_y]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[d\_x = 144.0 mm, d\_y = 133.0 mm]], [#text(size: 7.6pt, fill: luma(85))[Outer / inner layer]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Design moment, M\_max]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[25.80 kN·m/m]]], [#text(size: 7.6pt, fill: luma(85))[Gov: 橫向分佈鋼筋 (Y · Cl. 9.3.1.1)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[A\_s,req / A\_s,prov]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[0 / 393 mm²/m]]], [#text(size: 7.6pt, fill: luma(85))[Util = 57.9%]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Shear & Punching Check]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Line shear, v vs v\_c]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[0.179 vs 0.736 MPa]]], [#text(size: 7.6pt, fill: luma(85))[Status: WARN (Table 6.3)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Deflection & Crack Width (SLS)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Basic L/d & f\_s / m\_t]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[Basic = 20.0, f\_s = 191.7 MPa, m\_t = 1.659]], [#text(size: 7.6pt, fill: luma(85))[m\_c = 1.000]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[L/d Actual vs Allow.]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[27.8 vs 33.2]]], [#text(size: 7.6pt, fill: luma(85))[PASS (Table 7.3–7.5)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Crack width, w\_k]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.106 mm]], [#text(size: 7.6pt, fill: luma(85))[Limit 0.3 mm (PASS)]],
)
  ]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* SW (kPa), n\_ULS (kPa), M\_mid (kN·m/m), Δn when SW OFF (`g_sw = 24.5×0.175 = 4.2875 kPa; n = 1.4(4.2875+1.5)+1.6(3.0) = 12.9025 kPa; M = n·4²/8 = 25.805 kN·m/m` · One-way simply supported slab, CoP Concrete 2013 Cl. 6.1.3)]
  #v(0.15em)
  #text(size: 7.6pt, fill: rgb("#92400e"))[*只改一項練習 · Single-Parameter Exercise:* 關閉自重後 n\_ULS 減少 1.4×4.2875 = 6.0025 kPa（由 12.9025 → 6.9000 kPa），跨中彎矩減至 13.800 kN·m/m。 / Toggling self-weight OFF reduces n\_ULS by 1.4×4.2875 = 6.0025 kPa (12.9025 → 6.9000 kPa); M\_mid drops to 13.800 kN·m/m.]
]
#v(0.35em)
#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[SL2 — 雙向受約束住宅樓板（Table 6.6 Case 4，l\_y/l\_x = 1.20）] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| Two-Way Restrained Residential Slab (Table 6.6 Case 4, l\_y/l\_x = 1.20) (`?example=SL2`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#fffbeb"), stroke: 0.4pt + rgb("#92400e"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#92400e"))[WARN]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* 5.0×6.0 m、h=175 mm、Case 4（兩鄰邊不連續），採用 Table 6.6 雙向板係數（不套用單向板公式）。 #text(fill: luma(95))[— 5.0×6.0 m, h=175 mm, Case 4 (2 adj. discontinuous); uses Table 6.6 two-way coefficients directly.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[System / Case]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[two-way (Case case4\_two\_adj\_disc)]], [#text(size: 7.6pt, fill: luma(85))[L\_x × L\_y = 5 × 6 m]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Thickness / Cover]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[h = 175 mm, c = 25 mm]], [#text(size: 7.6pt, fill: luma(85))[C35, Grade 500B]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Loads (unfactored)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[Finishes = 1.5 kPa, Q\_k = 2.5 kPa]], [#text(size: 7.6pt, fill: luma(85))[Self-weight: ON]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Loading (per m width — CH5)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Slab self-weight, g\_sw]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[24.5 × 0.175 = 4.287 kN/m²]], [#text(size: 7.6pt, fill: luma(85))[DIL 2011 App. A]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[ULS load, n\_ULS]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[1.4(5.787) + 1.6(2.50) = 12.102 kN/m²]]], [#text(size: 7.6pt, fill: luma(85))[(SW OFF: 6.100 kN/m²)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Effective Depth & Flexure]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Effective depth, d\_x / d\_y]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[d\_x = 144.0 mm, d\_y = 133.0 mm]], [#text(size: 7.6pt, fill: luma(85))[Outer / inner layer]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Design moment, M\_max]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[19.06 kN·m/m]]], [#text(size: 7.6pt, fill: luma(85))[Gov: 長向跨中底筋 Msy+ (內層 dy)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[A\_s,req / A\_s,prov]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[187 / 449 mm²/m]]], [#text(size: 7.6pt, fill: luma(85))[Util = 50.7%]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Shear & Punching Check]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Line shear, v vs v\_c]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[0.198 vs 0.736 MPa]]], [#text(size: 7.6pt, fill: luma(85))[Status: WARN (Table 6.3)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Deflection & Crack Width (SLS)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Basic L/d & f\_s / m\_t]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[Basic = 23.0, f\_s = 105.6 MPa, m\_t = 2.000]], [#text(size: 7.6pt, fill: luma(85))[m\_c = 1.000]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[L/d Actual vs Allow.]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[34.7 vs 46.0]]], [#text(size: 7.6pt, fill: luma(85))[PASS (Table 7.3–7.5)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Crack width, w\_k]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.038 mm]], [#text(size: 7.6pt, fill: luma(85))[Limit 0.3 mm (PASS)]],
)
  ]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* n\_ULS = 12.1025 kPa; Table 6.6 Case 4 (l\_y/l\_x=1.2) β\_sx⁻ = 0.063 → M = 19.061 kN·m/m (`n = 1.4(4.2875+1.5)+1.6(2.5) = 12.1025 kPa; m_sx⁻ = 0.063 × n × 5.0²` · Two-way restrained slab, CoP Concrete 2013 Table 6.6 Case 4)]
]
#v(0.35em)
#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[SL3 — 外挑懸臂露台樓板（單向懸臂 L\_x = 2.00 m）] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| One-Way Cantilever Balcony Slab (L\_x = 2.00 m) (`?example=SL3`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#fef2f2"), stroke: 0.4pt + rgb("#991b1b"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#991b1b"))[FAIL]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* 2.0 m 懸臂板、h=200 mm、C40，核對根部負彎矩 n L\_x²/2 與單向抗剪 V = n L\_x。 #text(fill: luma(95))[— 2.0 m cantilever slab, h=200 mm, C40; checks root hogging moment n L\_x²/2 and shear V = n L\_x.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[System / Case]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[one-way (Case case1\_interior)]], [#text(size: 7.6pt, fill: luma(85))[L\_x × L\_y = 2 × 5 m]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Thickness / Cover]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[h = 200 mm, c = 30 mm]], [#text(size: 7.6pt, fill: luma(85))[C40, Grade 500B]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Loads (unfactored)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[Finishes = 2 kPa, Q\_k = 4 kPa]], [#text(size: 7.6pt, fill: luma(85))[Self-weight: ON]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Loading (per m width — CH5)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Slab self-weight, g\_sw]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[24.5 × 0.200 = 4.900 kN/m²]], [#text(size: 7.6pt, fill: luma(85))[DIL 2011 App. A]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[ULS load, n\_ULS]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[1.4(6.900) + 1.6(4.00) = 16.060 kN/m²]]], [#text(size: 7.6pt, fill: luma(85))[(SW OFF: 9.200 kN/m²)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Effective Depth & Flexure]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Effective depth, d\_x / d\_y]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[d\_x = 162.0 mm, d\_y = 149.0 mm]], [#text(size: 7.6pt, fill: luma(85))[Outer / inner layer]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Design moment, M\_max]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[32.12 kN·m/m]]], [#text(size: 7.6pt, fill: luma(85))[Gov: 次方向分佈鋼筋 (Y · ≥20%主筋)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[A\_s,req / A\_s,prov]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[0 / 393 mm²/m]]], [#text(size: 7.6pt, fill: luma(85))[Util = 66.2%]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Shear & Punching Check]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Line shear, v vs v\_c]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[0.196 vs 0.713 MPa]]], [#text(size: 7.6pt, fill: luma(85))[Status: WARN (Table 6.3)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Deflection & Crack Width (SLS)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Basic L/d & f\_s / m\_t]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[Basic = 7.0, f\_s = 209.5 MPa, m\_t = 1.614]], [#text(size: 7.6pt, fill: luma(85))[m\_c = 1.000]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[L/d Actual vs Allow.]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[12.2 vs 11.3]]], [#text(size: 7.6pt, fill: luma(85))[FAIL (Table 7.3–7.5)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Crack width, w\_k]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.123 mm]], [#text(size: 7.6pt, fill: luma(85))[Limit 0.3 mm (PASS)]],
)
  ]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* g\_sw=4.90 kPa, n\_ULS=16.06 kPa, M\_root = n L²/2 = 32.12 kN·m/m (`g_sw = 24.5×0.2 = 4.90 kPa; n = 1.4(6.90)+1.6(4.0) = 16.06 kPa; M = 16.06×2²/2 = 32.12 kN·m/m` · Cantilever solid slab, CoP Concrete 2013 Cl. 6.1.3 & Cl. 9.4)]
]
#v(0.35em)
#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[SL4 — 商廈無梁樓蓋連柱帽落板與開孔沖切（Cl. 6.1.5.7）] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| Commercial Flat Slab with Drop Panel & Opening Punching (Cl. 6.1.5.7) (`?example=SL4`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#fffbeb"), stroke: 0.4pt + rgb("#92400e"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#92400e"))[WARN]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* 8.0×8.0 m、h=275 mm 連 125 mm Drop Panel 及 400×400 開孔，核對柱周界 Eq. 6.42 剪應力與多圈沖切。 #text(fill: luma(95))[— 8.0×8.0 m, h=275 mm with 125 mm drop & 400×400 opening; checks column-face Eq. 6.42 and punching rings.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[System / Case]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[flat-slab (Case case1\_interior)]], [#text(size: 7.6pt, fill: luma(85))[L\_x × L\_y = 8 × 8 m]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Thickness / Cover]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[h = 275 mm, c = 30 mm]], [#text(size: 7.6pt, fill: luma(85))[C45, Grade 500B]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Loads (unfactored)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[Finishes = 2.5 kPa, Q\_k = 4 kPa]], [#text(size: 7.6pt, fill: luma(85))[Self-weight: ON]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Loading (per m width — CH5)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Slab self-weight, g\_sw]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[24.5 × 0.275 = 6.737 kN/m²]], [#text(size: 7.6pt, fill: luma(85))[DIL 2011 App. A]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[ULS load, n\_ULS]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[1.4(9.238) + 1.6(4.00) = 19.332 kN/m²]]], [#text(size: 7.6pt, fill: luma(85))[(SW OFF: 9.900 kN/m²)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Effective Depth & Flexure]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Effective depth, d\_x / d\_y]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[d\_x = 237.0 mm, d\_y = 221.0 mm]], [#text(size: 7.6pt, fill: luma(85))[Outer / inner layer]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Design moment, M\_max]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[141.56 kN·m/m]]], [#text(size: 7.6pt, fill: luma(85))[Gov: 柱上板帶底部正筋 (42%)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[A\_s,req / A\_s,prov]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[889 / 1340 mm²/m]]], [#text(size: 7.6pt, fill: luma(85))[Util = 66.3%]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Shear & Punching Check]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Line shear, v vs v\_c]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[0.359 vs 0.841 MPa]]], [#text(size: 7.6pt, fill: luma(85))[Status: PASS (Table 6.3)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Punching shear]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[WARN]]], [#text(size: 7.6pt, fill: luma(85))[Cl. 6.1.5.7 / Fig. 6.14]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Deflection & Crack Width (SLS)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Basic L/d & f\_s / m\_t]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[Basic = 26.0, f\_s = 221.0 MPa, m\_t = 1.421]], [#text(size: 7.6pt, fill: luma(85))[m\_c = 1.000]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[L/d Actual vs Allow.]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[33.8 vs 36.9]]], [#text(size: 7.6pt, fill: luma(85))[WARN (Table 7.3–7.5)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Crack width, w\_k]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.157 mm]], [#text(size: 7.6pt, fill: luma(85))[Limit 0.3 mm (PASS)]],
)
  ]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* SW=6.7375 kPa, n\_ULS=19.3325 kPa, Punching applicable = true (`g_sw = 24.5×0.275 = 6.7375 kPa; n = 1.4(6.7375+2.5)+1.6(4.0) = 19.3325 kPa` · Flat slab with drop panel & opening, CoP Concrete 2013 Cl. 6.1.5.6–6.1.5.7 Fig. 6.14)]
]
#v(0.35em)
#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[SL5 — 停車場大跨度井字／密肋樓板（Cl. 6.1.4 Waffle Slab）] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| Carpark Long-Span Waffle / Ribbed Slab (Cl. 6.1.4) (`?example=SL5`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#fffbeb"), stroke: 0.4pt + rgb("#92400e"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#92400e"))[WARN]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* 9.6×9.6 m、總厚 450 mm（100 mm 翼緣 + 175 mm 肋寬 \@ 900 mm），核對等效自重與肋部單向抗剪。 #text(fill: luma(95))[— 9.6×9.6 m, h=450 mm (100 mm topping + 175 mm ribs \@ 900 mm); checks waffle equivalent self-weight and rib shear.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[System / Case]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[waffle (Case case1\_interior)]], [#text(size: 7.6pt, fill: luma(85))[L\_x × L\_y = 9.6 × 9.6 m]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Thickness / Cover]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[h = 450 mm, c = 30 mm]], [#text(size: 7.6pt, fill: luma(85))[C40, Grade 500B]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Loads (unfactored)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[Finishes = 1.5 kPa, Q\_k = 2.5 kPa]], [#text(size: 7.6pt, fill: luma(85))[Self-weight: ON]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Loading (per m width — CH5)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Slab self-weight, g\_sw]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[24.5 × 0.450 = 5.460 kN/m²]], [#text(size: 7.6pt, fill: luma(85))[DIL 2011 App. A]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[ULS load, n\_ULS]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[1.4(6.960) + 1.6(2.50) = 13.745 kN/m²]]], [#text(size: 7.6pt, fill: luma(85))[(SW OFF: 6.100 kN/m²)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Effective Depth & Flexure]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Effective depth, d\_x / d\_y]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[d\_x = 407.5 mm, d\_y = 385.0 mm]], [#text(size: 7.6pt, fill: luma(85))[Outer / inner layer]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Design moment, M\_max]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[60.87 kN·m/m]]], [#text(size: 7.6pt, fill: luma(85))[Gov: 柱頂實心區（Solid Head）頂部負筋]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[A\_s,req / A\_s,prov]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[359 / 2094 mm²/m]]], [#text(size: 7.6pt, fill: luma(85))[Util = 27.9%]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Shear & Punching Check]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Line shear, v vs v\_c]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[0.506 vs 1.014 MPa]]], [#text(size: 7.6pt, fill: luma(85))[Status: WARN (Table 6.3)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Punching shear]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[WARN]]], [#text(size: 7.6pt, fill: luma(85))[Cl. 6.1.5.7 / Fig. 6.14]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Deflection & Crack Width (SLS)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Basic L/d & f\_s / m\_t]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[Basic = 21.0, f\_s = 69.0 MPa, m\_t = 2.000]], [#text(size: 7.6pt, fill: luma(85))[m\_c = 1.000]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[L/d Actual vs Allow.]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[23.6 vs 42.0]]], [#text(size: 7.6pt, fill: luma(85))[PASS (Table 7.3–7.5)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Crack width, w\_k]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.028 mm]], [#text(size: 7.6pt, fill: luma(85))[Limit 0.3 mm (PASS)]],
)
  ]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* Waffle equivalent thickness & n\_ULS (Cl. 6.1.4) (`h_eq = t_top + (h - t_top)·(2 s b_w - b_w²)/s² = 0.1 + 0.35×(2·0.9·0.175 - 0.175²)/0.9² = 0.2229 m` · Two-way waffle slab, CoP Concrete 2013 Cl. 6.1.4)]
]
#v(0.35em)

#pagebreak(weak: true)
= 第 6 章：鋼筋混凝土結構牆與剪力牆設計 · Reinforced Concrete Structural Walls & Shear Walls

#chapter-opener(
  [第二篇：鋼筋混凝土構件設計與 35 算例精解 · Part II: Reinforced Concrete Element Design & 35 Verified Worked Examples],
  [6],
  [鋼筋混凝土結構牆與剪力牆設計],
  [Reinforced Concrete Structural Walls & Shear Walls],
  [對標 HKCP-2013 Cl. 5.2.1.1(e)、Cl. 6.2.2、Cl. 9.6 / 9.9.3 與 PolyU Lecture 9（算例 WL1–WL5）],
  [
- 區分結構牆（L/t \> 4）與柱（L/t ≤ 4）之法定幾何門檻（Cl. 5.2.1.1(e)）。
- 理解懸臂剪力牆面內內力包絡（包含內部 V = 0 極值截面）、24 層纖維面內 N–M 應變相容及面內抗剪（Table 6.3）。
- 掌握香港高層剪力牆之延性軸壓比 Ncr（Eq. 9.8）、牆端邊界約束構件需求及雙面豎筋／水平筋最小配筋率（Cl. 9.6）。
  ],
  [
- *Cl. 5.2.1.1(e)*（CoP Concrete 2013）：結構牆定義門檻 L/t \> 4（L/t = 4 屬柱非牆）
- *Cl. 6.2.2 & Table 6.15*（CoP Concrete 2013）：牆身短／長細分界、軸壓承載力與面內彎剪驗算
- *Cl. 9.6 & Cl. 9.9.3.1 Eq. 9.8*（CoP Concrete 2013）：牆豎筋／水平筋最小配筋率與延性軸壓比 Ncr ≤ 0.75
  ],
)

== 6.1 懸臂剪力牆平衡極值、24 層面內 N–M 與牆端約束 · 6.1 Cantilever Equilibrium Extrema, 24-Layer In-Plane N–M & Boundary Confinement

剪力牆為香港高層樓宇的核心抗側力體系。當頂部水平力 P 與牆身均布水平力 q 方向相反時，最大彎矩未必發生於牆底，而可能出現在牆內 V(z) = 0 處；HKStructViz 自動枚舉牆底、牆頂及內部零剪力候選截面。

#text(size: 8.6pt, fill: luma(75))[Shear walls form the primary lateral resisting system in Hong Kong high-rise buildings. HKStructViz evaluates base, top, and interior zero-shear extrema alongside a 24-layer in-plane N–M fibre section, Table 6.3 in-plane shear, and Eq. 9.8 axial load ratio Ncr.]

截面承載力採用 24 層混凝土與雙面豎筋纖維模型求解面內 N–M 曲線，同時校核 Table 6.3 面內抗剪與 Eq. 9.8 延性軸壓比 Ncr（當 Ncr \> 0.40 時觸發牆端邊界約束構件提示，Ncr \> 0.75 則直接 FAIL）。

#eq-box([Eq. 6.1], [剪力牆面內彎矩極值與延性軸壓比 · Wall Shear Zero & Ductility Axial Ratio], [$ V(z) = P + q(H - z) = 0 => z^* = H + P/q, quad N_(c r) = N / (0.45 f_(c u) A_c) <= 0.75 $])

== 本章五個單一數據源實算例題 · Five Single-Source Worked Examples

#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[WL1 — 標準 6 m 懸臂剪力牆（底部控制彎矩與同截面 N/V/M）] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| Standard 6 m Cantilever Shear Wall (Base-Governing N/V/M) (`?example=WL1`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#ecfdf5"), stroke: 0.4pt + rgb("#065f46"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#065f46"))[SATISFIED]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* H=6 m、L=3 m、t=250 mm，核對底部 z=0 m 帶符號全牆內力 N=954.35 kN、V=240 kN、M=1080 kN·m 及每米豎筋。 #text(fill: luma(95))[— H=6 m, L=3 m, t=250 mm; checks base z=0 signed full-wall N=954.35 kN, V=240 kN, M=1080 kN·m and per-m bars.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Geometry L × t × H]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[3 m × 250 mm × 6 m]], [#text(size: 7.6pt, fill: luma(85))[L/t = 12.00]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Factored Top / UDL]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[N\_t = 800 kN, H\_t = 120 kN, w = 20 kN/m]], [#text(size: 7.6pt, fill: luma(85))[SW: ON]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Vertical Bars (2 faces)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[2 × T12 \@ 200 mm]], [#text(size: 7.6pt, fill: luma(85))[Cut z = 0 m]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Self-Weight & Section Forces (at cut z)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Area / Self-weight]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[A = 0.750 m², w\_sw = 24.5×A = 18.375 kN/m]], [#text(size: 7.6pt, fill: luma(85))[γ\_G w\_sw = 25.725 kN/m]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Lever arm, a = H − z]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[6 − 0 = 6.00 m]], [#text(size: 7.6pt, fill: luma(85))[Cantilever equilibrium]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Forces at z = 0 m]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[N = 954.35 kN, V = 240.00 kN, M = 1080.00 kN·m]]], [#text(size: 7.6pt, fill: luma(85))[|M|\_max = 1080.00 kN·m]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Vertical Reinforcement Check (per m)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[A\_s,prov vs A\_s,min]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[1131.0 vs 1000.0 mm²/m]]], [#text(size: 7.6pt, fill: luma(85))[ρ = 0.452% (SATISFIED)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Max spacing limit]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[400 mm]], [#text(size: 7.6pt, fill: luma(85))[Cl. 9.6.2]],
)
  ]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* z=0: N=954.35 kN, V=240.00 kN, M=1080.00 kN·m (First-Order Only) (`w_d = 1.4×24.5×3×0.25 = 25.725 kN/m; N(0)=800+6×25.725; V(0)=120+20×6; M(0)=120×6+20×6²/2` · Cantilever wall L/t=12 \> 4; first-order actions only (no full-wall capacity verdict))]
  #v(0.15em)
  #text(size: 7.6pt, fill: rgb("#92400e"))[*只改一項練習 · Single-Parameter Exercise:* 關閉自重後僅 N(0) 由 954.35 減至 800.00 kN；水平剪力 V=240 kN 與彎矩 M=1080 kN·m 完全不變（見 WL3）。 / Switching self-weight OFF changes only N(0) from 954.35 to 800.00 kN; V=240 kN and M=1080 kN·m stay identical (see WL3).]
]
#v(0.35em)
#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[WL2 — 反向頂部水平力 — 牆身內部 V = 0 控制極值截面] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| Reversing Tip Lateral Force — Interior V = 0 Moment Extremum (`?example=WL2`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#ecfdf5"), stroke: 0.4pt + rgb("#065f46"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#065f46"))[SATISFIED]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* P=-30 kN 與 q=+10 kN/m 反向作用，於牆身內部 z=3.00 m 出現剪力過零點 V=0 與最大負彎矩 M=-45.00 kN·m。 #text(fill: luma(95))[— Opposing P=-30 kN & q=+10 kN/m produces an interior V=0 stationary point at z=3.00 m with M=-45.00 kN·m.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Geometry L × t × H]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[3 m × 250 mm × 6 m]], [#text(size: 7.6pt, fill: luma(85))[L/t = 12.00]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Factored Top / UDL]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[N\_t = 600 kN, H\_t = -30 kN, w = 10 kN/m]], [#text(size: 7.6pt, fill: luma(85))[SW: ON]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Vertical Bars (2 faces)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[2 × T12 \@ 200 mm]], [#text(size: 7.6pt, fill: luma(85))[Cut z = 3 m]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Self-Weight & Section Forces (at cut z)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Area / Self-weight]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[A = 0.750 m², w\_sw = 24.5×A = 18.375 kN/m]], [#text(size: 7.6pt, fill: luma(85))[γ\_G w\_sw = 25.725 kN/m]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Lever arm, a = H − z]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[6 − 3 = 3.00 m]], [#text(size: 7.6pt, fill: luma(85))[Cantilever equilibrium]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Forces at z = 3 m]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[N = 677.17 kN, V = 0.00 kN, M = -45.00 kN·m]]], [#text(size: 7.6pt, fill: luma(85))[|M|\_max = 45.00 kN·m]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Vertical Reinforcement Check (per m)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[A\_s,prov vs A\_s,min]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[1131.0 vs 1000.0 mm²/m]]], [#text(size: 7.6pt, fill: luma(85))[ρ = 0.452% (SATISFIED)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Max spacing limit]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[400 mm]], [#text(size: 7.6pt, fill: luma(85))[Cl. 9.6.2]],
)
  ]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* z\* = H + P/q = 3.00 m: V(3)=0 kN, M(3)=-45.00 kN·m (Governing |M|) (`V(z) = -30 + 10(6-z) = 0 ⇒ z=3.0 m; M(3) = -30×3 + 10×3²/2 = -45.0 kN·m` · Interior moment extremum discovery under reversing lateral loads)]
]
#v(0.35em)
#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[WL3 — 關閉自重對照算例 — 驗證 V / M 嚴格不變] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| Self-Weight OFF Reference — Verifying V & M Invariance (`?example=WL3`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#ecfdf5"), stroke: 0.4pt + rgb("#065f46"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#065f46"))[SATISFIED]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* 與 WL1 同幾何及水平荷載但關閉自重，核對 N(0)=800.00 kN、V(0)=240.00 kN、M(0)=1080.00 kN·m。 #text(fill: luma(95))[— Same geometry & lateral loads as WL1 with self-weight OFF; verifies N(0)=800 kN while V and M remain unchanged.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Geometry L × t × H]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[3 m × 250 mm × 6 m]], [#text(size: 7.6pt, fill: luma(85))[L/t = 12.00]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Factored Top / UDL]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[N\_t = 800 kN, H\_t = 120 kN, w = 20 kN/m]], [#text(size: 7.6pt, fill: luma(85))[SW: OFF]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Vertical Bars (2 faces)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[2 × T12 \@ 200 mm]], [#text(size: 7.6pt, fill: luma(85))[Cut z = 0 m]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Self-Weight & Section Forces (at cut z)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Area / Self-weight]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[A = 0.750 m², w\_sw = 24.5×A = 18.375 kN/m]], [#text(size: 7.6pt, fill: luma(85))[γ\_G w\_sw = 0.000 kN/m]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Lever arm, a = H − z]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[6 − 0 = 6.00 m]], [#text(size: 7.6pt, fill: luma(85))[Cantilever equilibrium]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Forces at z = 0 m]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[N = 800.00 kN, V = 240.00 kN, M = 1080.00 kN·m]]], [#text(size: 7.6pt, fill: luma(85))[|M|\_max = 1080.00 kN·m]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Vertical Reinforcement Check (per m)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[A\_s,prov vs A\_s,min]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[1131.0 vs 1000.0 mm²/m]]], [#text(size: 7.6pt, fill: luma(85))[ρ = 0.452% (SATISFIED)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Max spacing limit]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[400 mm]], [#text(size: 7.6pt, fill: luma(85))[Cl. 9.6.2]],
)
  ]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* z=0: N=800.00 kN (SW=0), V=240.00 kN, M=1080.00 kN·m (`w_d = 0 ⇒ N(0) = N_t = 800 kN; V(0), M(0) identical to WL1` · Self-weight isolation check)]
]
#v(0.35em)
#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[WL4 — 牆長厚比門檻 L/t = 4.00 — 阻斷牆體分析（Cl. 1.4.4）] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| Wall Aspect Gate L/t = 4.00 — Wall Analysis Blocked (Cl. 1.4.4) (`?example=WL4`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#fef2f2"), stroke: 0.4pt + rgb("#991b1b"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#991b1b"))[BLOCKED]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* L=1.0 m、t=250 mm（L/t = 4.0 ≤ 4），依 Cl. 1.4.4 歸類為柱而非牆，觸發 Fail-Closed 阻斷內力圖並隱藏牆身結果。 #text(fill: luma(95))[— L=1.0 m, t=250 mm (L/t = 4.0 ≤ 4); classified as column per Cl. 1.4.4, triggering fail-closed wall analysis gate.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Geometry L × t × H]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[1 m × 250 mm × 4 m]], [#text(size: 7.6pt, fill: luma(85))[L/t = 4.00]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Factored Top / UDL]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[N\_t = 400 kN, H\_t = 50 kN, w = 10 kN/m]], [#text(size: 7.6pt, fill: luma(85))[SW: ON]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Vertical Bars (2 faces)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[2 × T12 \@ 200 mm]], [#text(size: 7.6pt, fill: luma(85))[Cut z = 0 m]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Wall Classification Gate (Cl. 6.2.1.1)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Aspect ratio, L/t]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[4.00 ≤ 4.0]]], [#text(size: 7.6pt, fill: luma(85))[BLOCKED — Fail-Closed]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Action]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[→]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[N / V / M suppressed — design as Column]], [#text(size: 7.6pt, fill: luma(85))[Cl. 6.2.1.1 / 1.4.4]],
)
  ]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* valid = false, L/t = 4.00 ≤ 4 (Blocked per CoP Cl. 1.4.4) (`L/t = 1000 / 250 = 4.00 ≤ 4 ⇒ Column classification, wall analysis blocked` · HK CoP Concrete 2013 Cl. 1.4.4 (Wall requires L/t \> 4))]
]
#v(0.35em)
#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[WL5 — 高牆每米豎筋面積不足與超間距局部不符（Cl. 9.6.2）] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| Tall Wall Local Vertical Bar Area & Spacing Fail (Cl. 9.6.2) (`?example=WL5`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#fef2f2"), stroke: 0.4pt + rgb("#991b1b"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#991b1b"))[NOT\_SATISFIED]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* H=8 m、L=4 m、t=300 mm 配 T10\@450 EF，實配 349 mm²/m \< 最小 1200 mm²/m 且 450 \> 400 mm，觸發 LOCAL FAIL。 #text(fill: luma(95))[— H=8 m, L=4 m, t=300 mm with T10\@450 EF; 349 \< 1200 mm²/m and s=450 \> 400 mm triggers LOCAL FAIL.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Geometry L × t × H]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[4 m × 300 mm × 8 m]], [#text(size: 7.6pt, fill: luma(85))[L/t = 13.33]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Factored Top / UDL]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[N\_t = 1200 kN, H\_t = 150 kN, w = 25 kN/m]], [#text(size: 7.6pt, fill: luma(85))[SW: ON]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Vertical Bars (2 faces)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[2 × T10 \@ 450 mm]], [#text(size: 7.6pt, fill: luma(85))[Cut z = 0 m]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Self-Weight & Section Forces (at cut z)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Area / Self-weight]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[A = 1.200 m², w\_sw = 24.5×A = 29.400 kN/m]], [#text(size: 7.6pt, fill: luma(85))[γ\_G w\_sw = 41.160 kN/m]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Lever arm, a = H − z]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[8 − 0 = 8.00 m]], [#text(size: 7.6pt, fill: luma(85))[Cantilever equilibrium]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Forces at z = 0 m]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[N = 1529.28 kN, V = 350.00 kN, M = 2000.00 kN·m]]], [#text(size: 7.6pt, fill: luma(85))[|M|\_max = 2000.00 kN·m]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Vertical Reinforcement Check (per m)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[A\_s,prov vs A\_s,min]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[349.1 vs 1200.0 mm²/m]]], [#text(size: 7.6pt, fill: luma(85))[ρ = 0.116% (NOT\_SATISFIED)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Max spacing limit]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[400 mm]], [#text(size: 7.6pt, fill: luma(85))[Cl. 9.6.2]],
)
  ]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* A\_s,prov = 349.07 mm²/m \< A\_s,min = 1200 mm²/m (0.4%); s = 450 \> 400 mm ⇒ FAIL (`A_s = 2×(π·10²/4)×(1000/450) = 349.07 mm²/m; A_min = 0.004×300×1000 = 1200 mm²/m` · HK CoP Concrete 2013 Cl. 9.6.2 & Table 9.1 (local vertical bar check only))]
]
#v(0.35em)

#pagebreak(weak: true)
= 第 7 章：鋼筋混凝土樓梯梯板設計 · Reinforced Concrete Staircase Flight & Landing Design

#chapter-opener(
  [第二篇：鋼筋混凝土構件設計與 35 算例精解 · Part II: Reinforced Concrete Element Design & 35 Verified Worked Examples],
  [7],
  [鋼筋混凝土樓梯梯板設計],
  [Reinforced Concrete Staircase Flight & Landing Design],
  [對標 HKCP-2013 Cl. 6.6.1–6.6.2、Eq. 6.70、Table 6.3 與 Table 7.3–7.4（算例 ST1–ST5）],
  [
- 將斜向梯腰板自重（t / cos θ）與三角形踏步平均厚度（r / 2）正確換算至水平投影線荷載。
- 掌握 Cl. 6.6.1.3 簡支梯段與 Eq. 6.70 整體現澆含平台有效跨度 l\_eff 計算，以及局部切面彎矩 M、剪力 V 與軸力 N 分解。
- 檢核梯板無箍筋抗剪（Table 6.3）、跨厚比撓度（含 Cl. 6.6.2.1 樓梯寬跨 +15% 獎勵）、橫向分布筋及陰角防拉脫交叉錨固。
  ],
  [
- *Cl. 6.6.1.3 & Eq. 6.70*（CoP Concrete 2013）：樓梯有效水平跨度 l\_eff（單梯段與整體現澆含上下平台）
- *Cl. 6.6.2.1 & Table 7.3–7.4*（CoP Concrete 2013）：樓梯撓度跨厚比與梯段占跨長 ≥60% 之 +15% 剛度折減
- *Cl. 8.4.4*（CoP Concrete 2013）：梯段與平台陰角受拉主筋交叉錨固防混凝土保護層拉脫
  ],
)

== 7.1 水平投影自重換算、局部切面內力與陰角防拉脫詳圖 · 7.1 Horizontal Projection Weight, Local Cut Actions & Re-entrant Corner Detailing

樓梯梯板傾斜角 θ = arctan(r / g)。每平方米水平投影之梯板及踏步混凝土自重為 24.5 × (t / cos θ + r / 2)。任意水平位置 x 處之豎向剪力 Fv = RL − wu x 須投影至斜板局部軸線：局部剪力 V = Fv cos θ、局部軸壓 N = +Fv sin θ（下端受壓、上端受拉）。

#text(size: 8.6pt, fill: luma(75))[Projected concrete self-weight per horizontal square metre equals 24.5 × (t / cos θ + r / 2). At any horizontal cut x, vertical shear Fv resolves into local waist-slab shear V = Fv cos θ and axial force N = +Fv sin θ.]

當梯板底部受拉筋轉折進入平台板陰角時，切忌以單根 L 形連續彎折筋繞過內角，否則拉力合力將把內角混凝土保護層拉裂脫落！必須將兩方向底筋分別延長伸入受壓區達 Cl. 8.4.4 完整受拉錨固長度 L\_anc。

#text(size: 8.6pt, fill: luma(75))[At re-entrant stair-to-landing corners, never bend a continuous tension bar around the inside corner—extend and cross both bars into compression concrete by full tension anchorage L\_anc per Cl. 8.4.4.]

#eq-box([Eq. 7.1s], [梯板水平投影自重與局部軸力分解 · Stair Projected Self-Weight & Local Resolution], [$ g_(s w) = 24.5 (t / cos theta + r / 2), quad V = F_v cos theta, quad N = +F_v sin theta $])

== 本章五個單一數據源實算例題 · Five Single-Source Worked Examples

#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[ST1 — 標準 12 級直線梯段（基準算例 · 面層 1.0 kPa）] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| Standard 12-Step Straight Flight (Baseline · Finishes 1.0 kPa) (`?example=ST1`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#ecfdf5"), stroke: 0.4pt + rgb("#065f46"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#065f46"))[CONDITIONAL\_PASS]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* 12 級 r=150/g=300 mm、t=200 mm、B=1.2 m、面層 1.0 kPa、活載 4.0 kPa；核對水平投影自重 7.316 kPa、w\_ULS=18.042 kN/m、M\_max=29.228 kN·m/m 與斜面局部 V/N。 #text(fill: luma(95))[— 12 steps r=150/g=300 mm, t=200 mm, B=1.2 m, finishes 1.0 kPa, Q\_k 4.0 kPa; checks plan SW=7.316 kPa, w\_ULS=18.042 kN/m, M\_max=29.228 kN·m/m, and inclined V/N.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Steps / R × G]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[12 risers × 150 mm / 300 mm]], [#text(size: 7.6pt, fill: luma(85))[Waist = 200 mm, B = 1.2 m]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Bearings / Cover / f\_cu]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[150/150 mm, c = 25 mm, C35]], [#text(size: 7.6pt, fill: luma(85))[T12 \@ 150 mm]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Loads (plan)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[Finishes = 1 kPa, Q\_k = 4 kPa]], [#text(size: 7.6pt, fill: luma(85))[SW: ON]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Effective Span & Loading (Plan Projection)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Eff. span, L\_eff]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[3.600 m]]], [#text(size: 7.6pt, fill: luma(85))[Slope = 26.6° (Cl. 6.6.1.3)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Plan self-weight, g\_sw]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[7.316 kN/m²]], [#text(size: 7.6pt, fill: luma(85))[Waist/cosθ + steps/2]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[ULS strip load, w\_ULS]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[1.4(8.316) + 1.6(4.00) = 18.042 kN/m]]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[End reaction]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.5 w L = 32.48 kN/m (1 m strip)]], [#text(size: 7.6pt, fill: luma(85))[Full B: 38.97 kN]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Design Moment & Flexure Check (1 m strip)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Max moment, M\_max]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[0.125 × 18.042 × 3.600² = 29.228 kN·m/m]]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Effective depth, d]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[200 − 25 − 12/2 = 169.0 mm]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[A\_s,req vs A\_s,prov]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[418.5 vs 754.0 mm²/m]]], [#text(size: 7.6pt, fill: luma(85))[CONDITIONAL\_PASS (min 260)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Finishes 1.0 → 1.5 kPa]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[→]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[w\_ULS = 18.742 kN/m, M\_max = 30.362 kN·m/m]], [#text(size: 7.6pt, fill: luma(85))[Single-param exercise]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Waist Shear, Deflection & Detailing (Table 6.3 / 7.3–7.4 / Cl. 8.4.4)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Waist shear, v vs v\_c]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[V\_local = 29.05 kN/m → v = 0.172 vs v\_c = 0.670 MPa]]], [#text(size: 7.6pt, fill: luma(85))[PASS (Table 6.3)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Deflection l/d (+15% bonus)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[Actual = 21.3 vs Allow = 41.7 (Basic 20 × m\_t 1.81 × 1.15)]]], [#text(size: 7.6pt, fill: luma(85))[PASS (Cl. 6.6.2.1)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Dist. steel & anchorage]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[T10\@200 (393 vs 260 mm²/m, PASS) · L\_anc = 450 mm]], [#text(size: 7.6pt, fill: luma(85))[Cl. 9.3.1.1 / 8.4.4]],
)
  ]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* SW=7.3159 kPa, w\_ULS=18.0422 kN/m, M\_max=29.2284 kN·m/m, R\_strip=32.476 kN/m, R\_total=38.971 kN (`cosθ=0.30/√(0.30²+0.15²); g_sw=24.5(0.20/cosθ+0.075)=7.31587 kPa; w_u=1.4(g_sw+1.0)+1.6(4.0)=18.0422 kN/m` · Simply-supported straight flight, CoP Concrete 2013 Cl. 6.6.1–6.6.2 (finishes=1.0 kPa baseline))]
  #v(0.15em)
  #text(size: 7.6pt, fill: rgb("#92400e"))[*只改一項練習 · Single-Parameter Exercise:* 只把面層恆載由 1.0 改為 1.5 kPa（跨度與坡度不變）：w\_ULS 由 18.0422 增至 18.7422 kN/m（+0.700 kN/m），跨中彎矩增至 30.3624 kN·m/m。 / Changing ONLY finishes from 1.0 to 1.5 kPa (span & slope unchanged): w\_ULS increases from 18.0422 to 18.7422 kN/m (+0.700 kN/m); M\_max becomes 30.3624 kN·m/m.]
]
#v(0.35em)
#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[ST2 — 商廈高人流寬梯段（Q\_k = 5.0 kPa · B = 1.80 m）] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| High-Occupancy Commercial Flight (Q\_k = 5.0 kPa · B = 1.80 m) (`?example=ST2`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#ecfdf5"), stroke: 0.4pt + rgb("#065f46"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#065f46"))[CONDITIONAL\_PASS]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* 14 級 r=160/g=280 mm、t=225 mm、B=1.80 m、C40、T16\@150，核對每米板帶反力與全梯寬 1.8 m 總反力分列。 #text(fill: luma(95))[— 14 steps r=160/g=280 mm, t=225 mm, B=1.80 m, C40, T16\@150; separates per-m strip reaction from full 1.8 m flight reaction.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Steps / R × G]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[14 risers × 160 mm / 280 mm]], [#text(size: 7.6pt, fill: luma(85))[Waist = 225 mm, B = 1.8 m]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Bearings / Cover / f\_cu]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[150/150 mm, c = 25 mm, C40]], [#text(size: 7.6pt, fill: luma(85))[T16 \@ 150 mm]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Loads (plan)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[Finishes = 1 kPa, Q\_k = 5 kPa]], [#text(size: 7.6pt, fill: luma(85))[SW: ON]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Effective Span & Loading (Plan Projection)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Eff. span, L\_eff]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[3.920 m]]], [#text(size: 7.6pt, fill: luma(85))[Slope = 29.7° (Cl. 6.6.1.3)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Plan self-weight, g\_sw]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[8.309 kN/m²]], [#text(size: 7.6pt, fill: luma(85))[Waist/cosθ + steps/2]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[ULS strip load, w\_ULS]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[1.4(9.309) + 1.6(5.00) = 21.033 kN/m]]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[End reaction]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.5 w L = 41.22 kN/m (1 m strip)]], [#text(size: 7.6pt, fill: luma(85))[Full B: 74.20 kN]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Design Moment & Flexure Check (1 m strip)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Max moment, M\_max]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[0.125 × 21.033 × 3.920² = 40.400 kN·m/m]]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Effective depth, d]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[225 − 25 − 16/2 = 192.0 mm]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[A\_s,req vs A\_s,prov]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[509.2 vs 1340.4 mm²/m]]], [#text(size: 7.6pt, fill: luma(85))[CONDITIONAL\_PASS (min 292)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Waist Shear, Deflection & Detailing (Table 6.3 / 7.3–7.4 / Cl. 8.4.4)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Waist shear, v vs v\_c]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[V\_local = 35.79 kN/m → v = 0.186 vs v\_c = 0.788 MPa]]], [#text(size: 7.6pt, fill: luma(85))[PASS (Table 6.3)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Deflection l/d (+15% bonus)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[Actual = 20.4 vs Allow = 46.0 (Basic 20 × m\_t 2.00 × 1.15)]]], [#text(size: 7.6pt, fill: luma(85))[PASS (Cl. 6.6.2.1)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Dist. steel & anchorage]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[T10\@200 (393 vs 292 mm²/m, PASS) · L\_anc = 560 mm]], [#text(size: 7.6pt, fill: luma(85))[Cl. 9.3.1.1 / 8.4.4]],
)
  ]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* w\_ULS, M\_max, R\_strip vs R\_full = B × R\_strip (`cosθ=0.28/√(0.28²+0.16²); L_eff = min(L_clear+s_avg, L_clear+d); R_full = 1.8 × R_strip` · CoP Concrete 2013 Cl. 6.6.1.3 & DIL 2011 Class 8 Table 3.9)]
]
#v(0.35em)
#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[ST3 — 寬支承墊塊有效跨度控制（淨跨 + 有效深度 d 控制）] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| Wide Bearing Effective Span Control (Clear Span + d Governs) (`?example=ST3`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#ecfdf5"), stroke: 0.4pt + rgb("#065f46"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#065f46"))[CONDITIONAL\_PASS]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* 上下支承寬各 300 mm（中心距 3.600 m、淨跨 3.300 m），令「淨跨 + d = 3.469 m」小於「中心距 3.600 m」，觸發 Cl. 6.6.1.3 較小值分支。 #text(fill: luma(95))[— 300 mm lower/upper bearings (3.600 m c/c, 3.300 m clear) make clear span + d (3.469 m) \< 3.600 m c/c, governing Cl. 6.6.1.3.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Steps / R × G]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[12 risers × 150 mm / 300 mm]], [#text(size: 7.6pt, fill: luma(85))[Waist = 200 mm, B = 1.2 m]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Bearings / Cover / f\_cu]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[300/300 mm, c = 25 mm, C35]], [#text(size: 7.6pt, fill: luma(85))[T12 \@ 150 mm]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Loads (plan)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[Finishes = 1 kPa, Q\_k = 4 kPa]], [#text(size: 7.6pt, fill: luma(85))[SW: ON]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Effective Span & Loading (Plan Projection)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Eff. span, L\_eff]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[3.469 m]]], [#text(size: 7.6pt, fill: luma(85))[Slope = 26.6° (Cl. 6.6.1.3)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Plan self-weight, g\_sw]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[7.316 kN/m²]], [#text(size: 7.6pt, fill: luma(85))[Waist/cosθ + steps/2]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[ULS strip load, w\_ULS]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[1.4(8.316) + 1.6(4.00) = 18.042 kN/m]]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[End reaction]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.5 w L = 31.29 kN/m (1 m strip)]], [#text(size: 7.6pt, fill: luma(85))[Full B: 37.55 kN]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Design Moment & Flexure Check (1 m strip)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Max moment, M\_max]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[0.125 × 18.042 × 3.469² = 27.140 kN·m/m]]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Effective depth, d]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[200 − 25 − 12/2 = 169.0 mm]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[A\_s,req vs A\_s,prov]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[388.6 vs 754.0 mm²/m]]], [#text(size: 7.6pt, fill: luma(85))[CONDITIONAL\_PASS (min 260)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Waist Shear, Deflection & Detailing (Table 6.3 / 7.3–7.4 / Cl. 8.4.4)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Waist shear, v vs v\_c]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[V\_local = 27.99 kN/m → v = 0.166 vs v\_c = 0.670 MPa]]], [#text(size: 7.6pt, fill: luma(85))[PASS (Table 6.3)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Deflection l/d (+15% bonus)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[Actual = 20.5 vs Allow = 44.3 (Basic 20 × m\_t 1.92 × 1.15)]]], [#text(size: 7.6pt, fill: luma(85))[PASS (Cl. 6.6.2.1)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Dist. steel & anchorage]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[T10\@200 (393 vs 260 mm²/m, PASS) · L\_anc = 450 mm]], [#text(size: 7.6pt, fill: luma(85))[Cl. 9.3.1.1 / 8.4.4]],
)
  ]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* L\_eff = min(3.600, 3.300+0.169) = 3.469 m (Clear+d governs) (`d = 200 - 25 - 12/2 = 169 mm; L_clear = 3.600 - 0.300 = 3.300 m; L_eff = min(3.600, 3.469) = 3.469 m` · HK CoP Concrete 2013 Cl. 6.6.1.3 effective span)]
]
#v(0.35em)
#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[ST4 — 薄腰板疏配筋觸發局部彎曲不足（LOCAL FAIL）] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| Thin Waist Under-Reinforced Flight (LOCAL FAIL) (`?example=ST4`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#fef2f2"), stroke: 0.4pt + rgb("#991b1b"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#991b1b"))[FAIL]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* 15 級、腰板僅 150 mm、T10\@250（314 mm²/m），跨中彎曲需求超越實配鋼筋，核對條件式 LOCAL FAIL 不被誤判。 #text(fill: luma(95))[— 15 steps, 150 mm waist, T10\@250 (314 mm²/m); flexural demand exceeds provided steel, asserting conditional LOCAL FAIL.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Steps / R × G]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[15 risers × 165 mm / 275 mm]], [#text(size: 7.6pt, fill: luma(85))[Waist = 150 mm, B = 1.2 m]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Bearings / Cover / f\_cu]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[150/150 mm, c = 25 mm, C35]], [#text(size: 7.6pt, fill: luma(85))[T10 \@ 250 mm]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Loads (plan)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[Finishes = 1 kPa, Q\_k = 4 kPa]], [#text(size: 7.6pt, fill: luma(85))[SW: ON]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Effective Span & Loading (Plan Projection)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Eff. span, L\_eff]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[4.095 m]]], [#text(size: 7.6pt, fill: luma(85))[Slope = 31.0° (Cl. 6.6.1.3)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Plan self-weight, g\_sw]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[6.307 kN/m²]], [#text(size: 7.6pt, fill: luma(85))[Waist/cosθ + steps/2]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[ULS strip load, w\_ULS]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[1.4(7.307) + 1.6(4.00) = 16.630 kN/m]]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[End reaction]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.5 w L = 34.05 kN/m (1 m strip)]], [#text(size: 7.6pt, fill: luma(85))[Full B: 40.86 kN]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Design Moment & Flexure Check (1 m strip)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Max moment, M\_max]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[0.125 × 16.630 × 4.095² = 34.858 kN·m/m]]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Effective depth, d]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[150 − 25 − 10/2 = 120.0 mm]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[A\_s,req vs A\_s,prov]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[728.9 vs 314.2 mm²/m]]], [#text(size: 7.6pt, fill: luma(85))[FAIL (min 195)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Waist Shear, Deflection & Detailing (Table 6.3 / 7.3–7.4 / Cl. 8.4.4)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Waist shear, v vs v\_c]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[V\_local = 29.20 kN/m → v = 0.243 vs v\_c = 0.611 MPa]]], [#text(size: 7.6pt, fill: luma(85))[PASS (Table 6.3)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Deflection l/d (+15% bonus)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[Actual = 34.1 vs Allow = 20.9 (Basic 20 × m\_t 0.91 × 1.15)]]], [#text(size: 7.6pt, fill: luma(85))[FAIL (Cl. 6.6.2.1)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Dist. steel & anchorage]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[T10\@200 (393 vs 195 mm²/m, PASS) · L\_anc = 370 mm]], [#text(size: 7.6pt, fill: luma(85))[Cl. 9.3.1.1 / 8.4.4]],
)
  ]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* A\_s,prov = 314.16 mm²/m \< A\_s,req ⇒ flexureStatus = fail (`A_s,prov = (π·10²/4)×(1000/250) = 314.16 mm²/m < A_s,req` · Conditional midspan flexure failure verification)]
]
#v(0.35em)
#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[ST5 — 窄梯寬 B = 0.80 m 寬度邊界與關閉自重敏感度] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| Narrow Flight B = 0.80 m & Self-Weight OFF Sensitivity (`?example=ST5`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#fffbeb"), stroke: 0.4pt + rgb("#92400e"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#92400e"))[NOT\_ASSESSED]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* B=0.80 m \< 1.0 m 且關閉自重，核對每米設計荷載降至 1.4×1.0+1.6×4.0 = 7.80 kN/m 與全梯寬反力 0.80×R\_strip。 #text(fill: luma(95))[— B=0.80 m \< 1.0 m with self-weight OFF; verifies w\_ULS = 7.80 kN/m and full-flight reaction = 0.80 × R\_strip.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Steps / R × G]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[12 risers × 150 mm / 300 mm]], [#text(size: 7.6pt, fill: luma(85))[Waist = 200 mm, B = 0.8 m]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Bearings / Cover / f\_cu]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[150/150 mm, c = 25 mm, C35]], [#text(size: 7.6pt, fill: luma(85))[T12 \@ 150 mm]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Loads (plan)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[Finishes = 1 kPa, Q\_k = 4 kPa]], [#text(size: 7.6pt, fill: luma(85))[SW: OFF]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Effective Span & Loading (Plan Projection)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Eff. span, L\_eff]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[3.600 m]]], [#text(size: 7.6pt, fill: luma(85))[Slope = 26.6° (Cl. 6.6.1.3)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Plan self-weight, g\_sw]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.000 kN/m²]], [#text(size: 7.6pt, fill: luma(85))[Waist/cosθ + steps/2]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[ULS strip load, w\_ULS]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[1.4(1.000) + 1.6(4.00) = 7.800 kN/m]]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[End reaction]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.5 w L = 14.04 kN/m (1 m strip)]], [#text(size: 7.6pt, fill: luma(85))[Full B: 11.23 kN]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Design Moment & Flexure Check (1 m strip)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Max moment, M\_max]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[0.125 × 7.800 × 3.600² = 12.636 kN·m/m]]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Effective depth, d]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[200 − 25 − 12/2 = 169.0 mm]], [],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[A\_s,req vs A\_s,prov]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[— vs 754.0 mm²/m]]], [#text(size: 7.6pt, fill: luma(85))[NOT\_ASSESSED (min 260)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Waist Shear, Deflection & Detailing (Table 6.3 / 7.3–7.4 / Cl. 8.4.4)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Waist shear, v vs v\_c]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[V\_local = 12.56 kN/m → v = 0.074 vs v\_c = 0.670 MPa]]], [#text(size: 7.6pt, fill: luma(85))[PASS (Table 6.3)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Deflection l/d (+15% bonus)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[Actual = 21.3 vs Allow = 46.0 (Basic 20 × m\_t 2.00 × 1.15)]]], [#text(size: 7.6pt, fill: luma(85))[PASS (Cl. 6.6.2.1)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Dist. steel & anchorage]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[T10\@200 (393 vs 260 mm²/m, PASS) · L\_anc = 450 mm]], [#text(size: 7.6pt, fill: luma(85))[Cl. 9.3.1.1 / 8.4.4]],
)
  ]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* w\_ULS = 7.800 kN/m, M\_max = 12.636 kN·m/m, R\_full = 0.80 × R\_strip (`SW OFF ⇒ w_u = 1.4(1.0)+1.6(4.0) = 7.80 kN/m; M_max = 7.80×3.6²/8 = 12.636 kN·m/m` · Self-weight OFF isolation & narrow-width Cl. 6.6.1.1 / strip scaling check)]
]
#v(0.35em)

#pagebreak(weak: true)
= 第 8 章：獨立基礎設計（雙向偏心、抗彎、單向剪與沖切） · Reinforced Concrete Pad Footing Design

#chapter-opener(
  [第二篇：鋼筋混凝土構件設計與 35 算例精解 · Part II: Reinforced Concrete Element Design & 35 Verified Worked Examples],
  [8],
  [獨立基礎設計（雙向偏心、抗彎、單向剪與沖切）],
  [Reinforced Concrete Pad Footing Design],
  [對標 CoP Foundations 2017 (2024 Ed. + Sep 2025) Ch. 4、HKCP-2013 Cl. 6.7 & CEDD Geoguide 1–3（算例 PF1–PF5）],
  [
- 嚴格區分地基承壓檢核（SLS，未分項荷載與毛／淨承載力 qa 基準）與結構抗彎／抗剪／沖切檢核（ULS，分項淨反力）。
- 掌握基底雙向偏心壓力分布與受拉開裂重分布（無拉應力接觸區迭代）及傾覆／滑移穩定安全係數（FOS ≥ 1.5）。
- 精確檢核柱面彎矩、距柱面 1.0d 單向剪力（無箍筋尺寸係數下限 0.67）及距柱面 1.5d 周邊沖切（Eq. 6.42–6.43 扣減基礎範圍內淨反力）。
  ],
  [
- *Cl. 4.2–4.4.1 & Cl. 2.5.4*（CoP Foundations 2017）：淺基礎容許地基承載力、沉降與傾覆／滑移安全係數
- *Cl. 6.7.2 & Cl. 6.1.5.7*（CoP Concrete 2013）：獨立基礎柱面抗彎、1.0d 單向剪與 1.5d 沖切
- *Table 9.1*（CoP Concrete 2013）：基礎底筋雙向最小配筋率 0.13% bh（T500）
  ],
)

== 8.1 SLS 與 ULS 嚴格分離及岩土依據 Fail-Closed 守衛 · 8.1 Strict SLS vs. ULS Separation & Fail-Closed Geotechnical Guard

獨立基礎最常見的工程錯誤是誤用 ULS 分項荷載對照 SLS 容許地基承載力 qa，或在未確認岩土勘探報告（GI）前隨意假定 qa。HKStructViz 強制要求提供明確的 qa 與毛／淨（gross/net）基準；若欠缺或匯入舊檔未填寫 qa，系統立刻封鎖為 BLOCKED，絕不默認假設數值。

#text(size: 8.6pt, fill: luma(75))[Bearing pressure must always be verified using unfactored SLS loads against GI-substantiated allowable bearing pressure qa (explicitly declared gross or net). Missing qa triggers Fail-Closed BLOCKED.]

#eq-box([Eq. 8.1], [雙向偏心基底壓力與 1.5d 淨沖切剪力 · Biaxial Footing Pressure & 1.5d Net Punching Force], [$ q = N_("tot") / (L_x L_y) (1 plus.minus (6 e_x)/L_x plus.minus (6 e_y)/L_y) <= q_a, quad V_(p,1.5d) = N_("ULS") - q_(u,"avg") A_(1.5d) $])

== 本章五個單一數據源實算例題 · Five Single-Source Worked Examples

#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[PF1 — 純軸心方形獨立基礎基準（2.4×2.4×0.55 m，全項手算校核）] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| Concentric Square RC Pad Footing Baseline (2.4×2.4×0.55 m) (`?example=PF1`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#ecfdf5"), stroke: 0.4pt + rgb("#065f46"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#065f46"))[PASS]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* C35、450×450 柱、qa=250 kPa (Gross)、N\_SLS=900 kN、N\_ULS=1320 kN、T16\@150 雙向底筋；均布地基反力、柱面抗彎、1.0d 單向剪及 1.5d 沖切全項手算對照。 #text(fill: luma(95))[— C35, 450×450 col, qa=250 kPa (gross), N\_SLS=900 kN, N\_ULS=1320 kN, T16\@150 both ways; uniform bearing, flexure, 1.0d shear & 1.5d punching baseline.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Pad L\_x × L\_y × h]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[2.4 m × 2.4 m × 550 mm]], [#text(size: 7.6pt, fill: luma(85))[Col: 450×450 mm]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Materials / Bearing]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[C35, q\_a = 250 kPa]], [#text(size: 7.6pt, fill: luma(85))[Basis: gross]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[SLS Actions]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[N = 900 kN, M\_x = 0, M\_y = 0 kN·m]], [#text(size: 7.6pt, fill: luma(85))[Serviceability]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[ULS Actions]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[N = 1320 kN, M\_x = 0, M\_y = 0 kN·m]], [#text(size: 7.6pt, fill: luma(85))[Ultimate]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Bottom Steel]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[X: T16\@150, Y: T16\@150]], [#text(size: 7.6pt, fill: luma(85))[Cover = 50 mm]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[SLS Ground Bearing Pressure (CH7)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[q\_max / q\_min (gross)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[176.93 / 176.93 kPa]]], [#text(size: 7.6pt, fill: luma(85))[vs q\_a = 250 kPa (PASS)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[ULS Bending Moment (Net Pressure)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Effective depths]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[d\_x = 492.0 mm, d\_y = 476.0 mm, d\_avg = 484.0 mm]], [#text(size: 7.6pt, fill: luma(85))[Net p\_avg = 229.17 kPa]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[M\_ux / M\_uy (col face)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[261.42 / 261.42 kN·m]]], [#text(size: 7.6pt, fill: luma(85))[Verdict: PASS/PASS]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[K / z (X-dir)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[K = 0.0129, z = 467.4 mm]], [#text(size: 7.6pt, fill: luma(85))[A\_s,req=1286 / min=1716 mm²]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[A\_s,gov / A\_s,prov (X)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[1716 / 3217 mm²]], [],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Shear & Stability Checks (Cl. 6.7 / CoP 2017)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[1.0d One-way shear (X)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[V\_1d = 265.6 kN → v = 0.225 vs v\_c = 0.435 MPa]]], [#text(size: 7.6pt, fill: luma(85))[PASS]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Col face u\_0 / v\_max]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[u\_0 = 1800 mm, v\_max = 1.515 MPa]], [#text(size: 7.6pt, fill: luma(85))[Cl. 6.7.2]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[1.5d Perimeter u\_1 / V\_p]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[u\_1 = 7608 mm, V\_p = 491.0 kN]], [#text(size: 7.6pt, fill: luma(85))[ρ\_avg = 0.28%]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[1.5d Punching v\_1 vs v\_c]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[v\_1 = 0.133 vs v\_c = 0.439 MPa]]], [#text(size: 7.6pt, fill: luma(85))[PASS]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Settlement / Sliding]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[NOT\_ASSESSED / NOT\_ASSESSED]], [#text(size: 7.6pt, fill: luma(85))[Not assessed in this module]],
)
  ]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* q\_gross=176.925 kPa, M\_ux=M\_uy=261.422 kNm, all RC checks PASS (`q = 900/5.76 + 24.5(0.55) + 18(0.4) = 176.925 kPa; M = 2.4×(1320/5.76)×0.975²/2 = 261.422 kNm` · BD Foundation Code 2017 Cl. 4.2 & Concrete CoP 2013 Cl. 6.7.1–6.7.2)]
]
#v(0.35em)
#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[PF2 — 單向偏心全基底受壓梯形反力（核內 e \< L/6）] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| Uniaxial Eccentric Full-Contact Trapezoidal Bearing (e \< L/6) (`?example=PF2`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#fffbeb"), stroke: 0.4pt + rgb("#92400e"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#92400e"))[WARN]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* 2.8×2.4×0.60 m 矩形基礎承受 N\_SLS=1000 kN、Mx\_SLS=280 kNm（核比 \< 1.0），驗算梯形積分平衡、不對稱懸挑彎矩與偏心沖切警示。 #text(fill: luma(95))[— 2.8×2.4×0.60 m rectangular footing under N\_SLS=1000 kN, Mx\_SLS=280 kNm (kern \< 1.0); checks trapezoidal bearing equilibrium and eccentric punching warning.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Pad L\_x × L\_y × h]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[2.8 m × 2.4 m × 600 mm]], [#text(size: 7.6pt, fill: luma(85))[Col: 450×450 mm]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Materials / Bearing]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[C35, q\_a = 300 kPa]], [#text(size: 7.6pt, fill: luma(85))[Basis: gross]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[SLS Actions]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[N = 1000 kN, M\_x = 280, M\_y = 0 kN·m]], [#text(size: 7.6pt, fill: luma(85))[Serviceability]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[ULS Actions]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[N = 1450 kN, M\_x = 400, M\_y = 0 kN·m]], [#text(size: 7.6pt, fill: luma(85))[Ultimate]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Bottom Steel]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[X: T20\@150, Y: T16\@150]], [#text(size: 7.6pt, fill: luma(85))[Cover = 50 mm]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[SLS Ground Bearing Pressure (CH7)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[q\_max / q\_min (gross)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[260.00 / 81.42 kPa]]], [#text(size: 7.6pt, fill: luma(85))[vs q\_a = 300 kPa (PASS)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[ULS Bending Moment (Net Pressure)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Effective depths]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[d\_x = 540.0 mm, d\_y = 522.0 mm, d\_avg = 531.0 mm]], [#text(size: 7.6pt, fill: luma(85))[Net p\_avg = 215.77 kPa]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[M\_ux / M\_uy (col face)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[509.68 / 287.17 kN·m]]], [#text(size: 7.6pt, fill: luma(85))[Verdict: PASS/PASS]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[K / z (X-dir)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[K = 0.0208, z = 513.0 mm]], [#text(size: 7.6pt, fill: luma(85))[A\_s,req=2284 / min=1872 mm²]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[A\_s,gov / A\_s,prov (X)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[2284 / 5027 mm²]], [],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Shear & Stability Checks (Cl. 6.7 / CoP 2017)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[1.0d One-way shear (X)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[V\_1d = 479.1 kN → v = 0.370 vs v\_c = 0.478 MPa]]], [#text(size: 7.6pt, fill: luma(85))[PASS]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Col face u\_0 / v\_max]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[u\_0 = 1800 mm, v\_max = 1.517 MPa]], [#text(size: 7.6pt, fill: luma(85))[Cl. 6.7.2]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[1.5d Perimeter u\_1 / V\_p]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[u\_1 = 8172 mm, V\_p = 549.4 kN]], [#text(size: 7.6pt, fill: luma(85))[ρ\_avg = 0.32%]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[1.5d Punching v\_1 vs v\_c]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[v\_1 = 0.127 vs v\_c = 0.448 MPa]]], [#text(size: 7.6pt, fill: luma(85))[WARN]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Settlement / Sliding]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[NOT\_ASSESSED / NOT\_ASSESSED]], [#text(size: 7.6pt, fill: luma(85))[Not assessed in this module]],
)
  ]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* q\_max=259.91 / q\_min=81.61 kPa (Gross) → adjust qa=300 kPa; exact integral residual = 0 (`q = N_tot/A ± 6Mx/(Ly Lx²); M_ux = Ly·a²·(p_face/6 + p_edge/3)` · Linear trapezoidal soil reaction inside middle-third)]
]
#v(0.35em)
#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[PF3 — 中三分之一核心邊界（q\_min = 0.00 kPa 零拉臨界警告）] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| Exact Middle-Third Boundary (q\_min = 0.00 kPa Zero-Tension Warning) (`?example=PF3`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#fffbeb"), stroke: 0.4pt + rgb("#92400e"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#92400e"))[WARN]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* 精準設定 N\_tot=1000.00 kN、Mx\_SLS=400.00 kNm（e\_x = 0.40 m = Lx/6），使最小基底壓應力恰好為 0.00 kPa，核對系統發出 WARN 而非誤報脫空或靜默通過。 #text(fill: luma(95))[— Exact N\_tot=1000.00 kN, Mx\_SLS=400.00 kNm (e\_x = 0.40 m = Lx/6) gives q\_min = 0.00 kPa exactly, triggering WARN at the zero-tension boundary.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Pad L\_x × L\_y × h]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[2.4 m × 2.4 m × 550 mm]], [#text(size: 7.6pt, fill: luma(85))[Col: 450×450 mm]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Materials / Bearing]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[C35, q\_a = 380 kPa]], [#text(size: 7.6pt, fill: luma(85))[Basis: gross]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[SLS Actions]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[N = 880.912 kN, M\_x = 400, M\_y = 0 kN·m]], [#text(size: 7.6pt, fill: luma(85))[Serviceability]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[ULS Actions]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[N = 1320 kN, M\_x = 500, M\_y = 0 kN·m]], [#text(size: 7.6pt, fill: luma(85))[Ultimate]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Bottom Steel]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[X: T20\@150, Y: T16\@150]], [#text(size: 7.6pt, fill: luma(85))[Cover = 50 mm]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[SLS Ground Bearing Pressure (CH7)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[q\_max / q\_min (gross)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[347.22 / 0.00 kPa]]], [#text(size: 7.6pt, fill: luma(85))[vs q\_a = 380 kPa (WARN)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[ULS Bending Moment (Net Pressure)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Effective depths]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[d\_x = 490.0 mm, d\_y = 472.0 mm, d\_avg = 481.0 mm]], [#text(size: 7.6pt, fill: luma(85))[Net p\_avg = 229.17 kPa]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[M\_ux / M\_uy (col face)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[441.93 / 261.42 kN·m]]], [#text(size: 7.6pt, fill: luma(85))[Verdict: PASS/PASS]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[K / z (X-dir)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[K = 0.0219, z = 465.5 mm]], [#text(size: 7.6pt, fill: luma(85))[A\_s,req=2182 / min=1716 mm²]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[A\_s,gov / A\_s,prov (X)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[2182 / 5027 mm²]], [],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Shear & Stability Checks (Cl. 6.7 / CoP 2017)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[1.0d One-way shear (X)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[V\_1d = 468.3 kN → v = 0.398 vs v\_c = 0.506 MPa]]], [#text(size: 7.6pt, fill: luma(85))[PASS]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Col face u\_0 / v\_max]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[u\_0 = 1800 mm, v\_max = 1.525 MPa]], [#text(size: 7.6pt, fill: luma(85))[Cl. 6.7.2]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[1.5d Perimeter u\_1 / V\_p]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[u\_1 = 7572 mm, V\_p = 498.8 kN]], [#text(size: 7.6pt, fill: luma(85))[ρ\_avg = 0.35%]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[1.5d Punching v\_1 vs v\_c]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[v\_1 = 0.137 vs v\_c = 0.475 MPa]]], [#text(size: 7.6pt, fill: luma(85))[WARN]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Settlement / Sliding]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[NOT\_ASSESSED / NOT\_ASSESSED]], [#text(size: 7.6pt, fill: luma(85))[Not assessed in this module]],
)
  ]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* q\_min = 0.000 kPa (exact boundary), q\_max = 347.222 kPa \<= 380 kPa ⇒ WARN (`e_x = 400 / 1000 = 0.400 m = L_x / 6 ⇒ 6e_x/L_x = 1.000, q_min = 0` · Middle-third zero-tension boundary guard)]
]
#v(0.35em)
#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[PF4 — 雙向偏心部分脫空 Fail-Closed 封鎖（q\_min \< 0，絕不歸零）] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| Biaxial Partial Uplift Fail-Closed Block (q\_min \< 0, Unclamped) (`?example=PF4`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#fef2f2"), stroke: 0.4pt + rgb("#991b1b"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#991b1b"))[BLOCKED]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* 大雙向彎矩（Mx\_SLS=420, My\_SLS=180 kNm）令角點出現負壓脫空（核比 \> 1.0），驗證系統以紅斜線標示脫空區、拒絕將負壓歸零，並同步封鎖承載力與 RC 通過結論。 #text(fill: luma(95))[— Large biaxial moments (Mx\_SLS=420, My\_SLS=180 kNm) cause corner tension (kern \> 1.0), triggering Fail-Closed BLOCKED with hatched uplift zone and no zero-clamping.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Pad L\_x × L\_y × h]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[2.4 m × 2.4 m × 550 mm]], [#text(size: 7.6pt, fill: luma(85))[Col: 450×450 mm]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Materials / Bearing]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[C35, q\_a = 250 kPa]], [#text(size: 7.6pt, fill: luma(85))[Basis: gross]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[SLS Actions]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[N = 700 kN, M\_x = 420, M\_y = 180 kN·m]], [#text(size: 7.6pt, fill: luma(85))[Serviceability]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[ULS Actions]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[N = 1000 kN, M\_x = 600, M\_y = 260 kN·m]], [#text(size: 7.6pt, fill: luma(85))[Ultimate]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Bottom Steel]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[X: T16\@150, Y: T16\@150]], [#text(size: 7.6pt, fill: luma(85))[Cover = 50 mm]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[SLS Bearing Pressure & Uplift Gate (CH7)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Gross q\_min]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[-118.21 kPa \< 0]]], [#text(size: 7.6pt, fill: luma(85))[Kern = 1.831 \> 1.0 (BLOCKED)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Verdicts]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[Bearing: BLOCKED · Flex: BLOCKED · Punch: BLOCKED]], [#text(size: 7.6pt, fill: luma(85))[Settlement: NOT\_ASSESSED]],
)
  ]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* q\_min = -118.29 kPa \< 0 ⇒ BLOCKED (fail-closed, never clamped to 0) (`q_min = N_tot/A - 6(|Mx|+|My|)/L³ < 0 ⇒ SLS & ULS BLOCKED` · Partial uplift beyond linear full-contact theory)]
]
#v(0.35em)
#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[PF5 — 薄板沖切剪力超限對比（h=350 mm FAIL → 改厚 550 mm PASS）] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| Punching-Shear-Governing Thin Pad (h=350 mm FAIL vs 550 mm PASS) (`?example=PF5`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#fef2f2"), stroke: 0.4pt + rgb("#991b1b"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#991b1b"))[FAIL]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* 2.6×2.6×0.35 m 薄獨立基礎受 N\_ULS=1650 kN（400×400 柱），1.5d 沖切剪應力超越 Table 6.3 vc 觸發 FAIL；只將厚度由 350 mm 增至 550 mm 即恢復 PASS。 #text(fill: luma(95))[— 2.6×2.6×0.35 m thin pad under N\_ULS=1650 kN (400×400 col) fails 1.5d punching (v1 \> vc); thickening h from 350 mm to 550 mm recovers PASS.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Pad L\_x × L\_y × h]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[2.6 m × 2.6 m × 350 mm]], [#text(size: 7.6pt, fill: luma(85))[Col: 400×400 mm]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Materials / Bearing]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[C35, q\_a = 250 kPa]], [#text(size: 7.6pt, fill: luma(85))[Basis: gross]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[SLS Actions]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[N = 1100 kN, M\_x = 0, M\_y = 0 kN·m]], [#text(size: 7.6pt, fill: luma(85))[Serviceability]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[ULS Actions]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[N = 1650 kN, M\_x = 0, M\_y = 0 kN·m]], [#text(size: 7.6pt, fill: luma(85))[Ultimate]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Bottom Steel]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[X: T20\@150, Y: T20\@150]], [#text(size: 7.6pt, fill: luma(85))[Cover = 50 mm]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[SLS Ground Bearing Pressure (CH7)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[q\_max / q\_min (gross)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[178.50 / 178.50 kPa]]], [#text(size: 7.6pt, fill: luma(85))[vs q\_a = 250 kPa (PASS)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[ULS Bending Moment (Net Pressure)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Effective depths]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[d\_x = 290.0 mm, d\_y = 270.0 mm, d\_avg = 280.0 mm]], [#text(size: 7.6pt, fill: luma(85))[Net p\_avg = 244.08 kPa]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[M\_ux / M\_uy (col face)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[383.94 / 383.94 kN·m]]], [#text(size: 7.6pt, fill: luma(85))[Verdict: PASS/PASS]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[K / z (X-dir)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[K = 0.0502, z = 272.8 mm]], [#text(size: 7.6pt, fill: luma(85))[A\_s,req=3235 / min=1183 mm²]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[A\_s,gov / A\_s,prov (X)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[3235 / 5445 mm²]], [],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[Shear & Stability Checks (Cl. 6.7 / CoP 2017)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[1.0d One-way shear (X)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[V\_1d = 514.0 kN → v = 0.682 vs v\_c = 0.687 MPa]]], [#text(size: 7.6pt, fill: luma(85))[PASS]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Col face u\_0 / v\_max]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[u\_0 = 1600 mm, v\_max = 3.683 MPa]], [#text(size: 7.6pt, fill: luma(85))[Cl. 6.7.2]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[1.5d Perimeter u\_1 / V\_p]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[u\_1 = 4960 mm, V\_p = 1274.7 kN]], [#text(size: 7.6pt, fill: luma(85))[ρ\_avg = 0.75%]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[1.5d Punching v\_1 vs v\_c]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[v\_1 = 0.918 vs v\_c = 0.702 MPa]]], [#text(size: 7.6pt, fill: luma(85))[FAIL]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Settlement / Sliding]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[NOT\_ASSESSED / NOT\_ASSESSED]], [#text(size: 7.6pt, fill: luma(85))[Not assessed in this module]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[h 350 → 550 mm exercise]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[→]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[v\_1 = 0.233 / 0.512 MPa (PASS)]], [#text(size: 7.6pt, fill: luma(85))[Single-param exercise]],
)
  ]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* h=350 mm: v1 \> vc (FAIL); single-param h=550 mm: v1 \< vc (PASS) (`v1 = (N_ULS - p_avg·A_in)/(u1·d_avg) vs Table 6.3 vc` · CoP Concrete 2013 Cl. 6.7.2.4(b) punching shear thickness control)]
  #v(0.15em)
  #text(size: 7.6pt, fill: rgb("#92400e"))[*只改一項練習 · Single-Parameter Exercise:* 只改一項練習：將底板厚 h 由 350 mm 增至 550 mm，1.5d 沖切剪應力即降至 vc 以下轉為 PASS。 / Single-parameter exercise: thicken h from 350 mm to 550 mm to drop punching shear v1 below vc (PASS).]
]
#v(0.35em)

#pagebreak(weak: true)
= 第 9 章：鋼筋混凝土樁承台設計（桁架類比與 0.2φ 增強抗剪） · Reinforced Concrete Pile Cap Design (Truss Analogy & 0.2φ Shear)

#chapter-opener(
  [第二篇：鋼筋混凝土構件設計與 35 算例精解 · Part II: Reinforced Concrete Element Design & 35 Verified Worked Examples],
  [9],
  [鋼筋混凝土樁承台設計（桁架類比與 0.2φ 增強抗剪）],
  [Reinforced Concrete Pile Cap Design (Truss Analogy & 0.2φ Shear)],
  [對標 HKCP-2013 Cl. 6.7.3、Fig. 6.19、CoP Foundations 2017 Ch. 5 與 IVE CON4339 CH7（算例 PC1–PC5）],
  [
- 掌握 2 樁深梁式、3 樁等邊切角三角形與 4 樁矩形剛性承台之 SLS/ULS 單樁反力分配及拉力樁 Fail-Closed 封鎖規則。
- 應用 Cl. 6.7.3.2 桁架類比公式（T = FuL/4d、FuL/9d、FuL/8d）及樁距 L/φ \> 3 時底筋集中於 1.5φ 拉力帶之構造要求。
- 精確執行柱周 u0 壓剪、距樁內緣 0.2φ 處臨界截面增強抗剪（Fig. 6.19：2 樁 2d/av、3/4 樁 1.5d/av）及 L/φ \> 3 條件式 1.5d 沖切檢核。
  ],
  [
- *Cl. 6.7.3.1–6.7.3.2*（CoP Concrete 2013）：樁承台桁架類比、拉力帶集中與 Table 9.1 最小底筋
- *Cl. 6.7.3.3 & Fig. 6.19*（CoP Concrete 2013）：0.2φ 臨界剪力截面、av 增強係數（2d/av 與 1.5d/av）及 ±0.3φ 沖切插值
- *Chapter 5*（CoP Foundations 2017）：單樁容許承載力 P\_allow、岩土／試樁依據與群樁間距
  ],
)

== 9.1 空間桁架拉力、0.2φ 剪力增強帶與條件式沖切 · 9.1 3D Truss Tension, 0.2φ Shear Enhancement Band & Conditional Punching

承台屬典型 D 區深構件，柱荷載透過斜向混凝土壓桿傳遞至樁頂，並由底層受拉鋼筋拉桿平衡。當樁距比 L/φ \> 3 時，僅樁心寬度 3φ 範圍內的混凝土可獲短剪跨增強（2d/av 或 1.5d/av），其餘區域只取基本 vc，且必須額外檢核柱周 1.5d 沖切（樁心落於距柱面 1.5d 外緣 ±0.3φ 過渡帶內按線性比例扣減）。

#text(size: 8.6pt, fill: luma(75))[Pile caps act as D-region truss members transferring column load via inclined concrete struts balanced by bottom tension ties. When L/φ \> 3, shear enhancement (2d/av or 1.5d/av) is limited to 3φ strips centred on piles and 1.5d punching around the column becomes mandatory.]

#eq-box([Eq. 9.1], [2 / 3 / 4 樁承台桁架拉力與 0.2φ 剪跨 · 2/3/4-Pile Truss Tension & 0.2φ Shear Span], [$ T_2 = (F_u L)/(4 d), quad T_3 = (F_u L)/(9 d), quad T_4 = (F_u L)/(8 d), quad a_v = x_("pile") - c/2 - 0.3 phi $])
== 2 樁／3 樁／4 樁承台桁架公式與短剪跨增強對照（IVE CH7 & HKCP Cl. 6.7.3）

#block(breakable: false)[
#table(
  columns: (16%, 24%, 22%, 38%),
  inset: 5pt,
  stroke: 0.45pt + rgb("#cbd5e1"),
  fill: (_, y) => if y == 0 { rgb("#e2ecf7") } else if calc.odd(y) { rgb("#f8fafc") } else { white },
  table.header([*承台型式*], [*桁架底筋拉力*], [*短剪跨增強*], [*適用條件與安全閘*]),
  [*2 樁承台*], [$T = (F_u L)/(4 d)$], [梁式 $v_c (2.0 d \/ a_v)$], [面外彎矩 $M_y != 0$ 強制 `BLOCKED`；承台寬 $>= max(phi+2e, c_y+200)$。],
  [*3 樁承台*], [$T_("band") = (F_u L)/(9 d)$], [板式 $v_c (1.5 d \/ a_v)$], [六頂點等邊切角三角形精確面積與 `0.2φ` 切面寬度。],
  [*4 樁承台*], [$T_("chord") = (F_u L)/(8 d)$], [板式 $v_c (1.5 d \/ a_v)$], [$L\/phi <= 3$ 豁免沖切；$L\/phi > 3$ 觸發 `1.5φ` 拉力帶、`3φ` 剪力帶與 `1.5d` 沖切。],
)
]
#v(0.4em)

== 本章五個單一數據源實算例題 · Five Single-Source Worked Examples

#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[PC1 — 標準四樁方形承台（IVE CH7 §7.2.4 基準算例）] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| Standard 4-Pile Square Cap (IVE CON4339 CH7 §7.2.4 Benchmark) (`?example=PC1`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#ecfdf5"), stroke: 0.4pt + rgb("#065f46"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#065f46"))[PASS]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* 4 支 Ø450 基樁、L=1350 mm（L/φ=3.0）、承台 2.1×2.1×0.70 m、C35、11T20、Gk=1100 / Qk=600 kN（Fu=2500 kN），精確對標 CH7 桁架類比 T=FuL/8d 與 0.2φ 增強抗剪。 #text(fill: luma(95))[— 4 × Ø450 piles at L=1350 mm (L/φ=3.0), 2.1×2.1×0.70 m cap, C35, 11T20, Fu=2500 kN; exact IVE CH7 §7.2.4 benchmark for T=FuL/8d & 0.2φ enhanced shear.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Pile Group / Spacing]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[4 × Ø450 mm, L = 1350 mm]], [#text(size: 7.6pt, fill: luma(85))[L/φ = 3.00 (Edge 150 mm)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Cap Size & Depth]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[2100 × 2100 × 700 mm (A = 4.41 m²)]], [#text(size: 7.6pt, fill: luma(85))[Col: 425×425 mm, c = 75 mm]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Materials / Steel]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[C35, Grade 500B · 11T20 (X) & 11T20 (Y)]], [#text(size: 7.6pt, fill: luma(85))[1.5φ conc.: YES]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Column Loads & Moments]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[G\_k = 1100 kN, Q\_k = 600 kN · M\_x,SLS/ULS = 0/0 kN·m]], [#text(size: 7.6pt, fill: luma(85))[Cap SW: OFF (75.6 kN)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Allowable Pile Load]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[P\_allow = 600 kN (SLS)]], [#text(size: 7.6pt, fill: luma(85))[CoP Foundations 2017 Ch. 5]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[SLS Pile Loads & Effective Depth (CoP Foundations 2017 Ch. 5)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Design column load, F\_u]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[1.4(1100) + 1.6(600) = 2500.0 kN]], [#text(size: 7.6pt, fill: luma(85))[SLS Col = 1700.0 kN]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Pile SLS max / min]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[425.0 / 425.0 kN (Util 70.8%)]]], [#text(size: 7.6pt, fill: luma(85))[vs P\_allow = 600 kN (PASS)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Effective depth, d]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[595.0 mm]]], [#text(size: 7.6pt, fill: luma(85))[Upper bottom bar layer (3/4-pile)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[(1) Bottom Tension Steel — Truss Analogy (Cl. 6.7.3.1–6.7.3.2)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Tie force, T\_chord / T\_tot]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[709.0 kN/chord (Total 1418.1 kN)]], [#text(size: 7.6pt, fill: luma(85))[Strut θ = 31.9°]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[A\_s,req vs A\_s,eff (prov)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[3259.9 vs 3455.8 mm² (Prov 3455.8)]]], [#text(size: 7.6pt, fill: luma(85))[min 1911 (PASS)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Anchorage L\_anc (Cl. 8.4.4)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[740 mm beyond pile c/l (Straight 300 mm)]], [#text(size: 7.6pt, fill: luma(85))[Bend up end faces]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[(2)–(4) Shear, Punching & Scope Checks (Cl. 6.7.3.3 / Fig. 6.19)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[(2) Col face u\_0 / v\_max]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[u\_0 = 1700 mm → v\_max = 2.472 vs 4.73 MPa]]], [#text(size: 7.6pt, fill: luma(85))[PASS (min 0.8√f\_cu, 7.0)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[(3) Critical section 0.2φ]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[a\_v = 327.5 mm, b\_v = 2100 mm, V = 1250.0 kN]], [#text(size: 7.6pt, fill: luma(85))[Fig. 6.19 (0.2φ inside pile)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[v\_c → v\_c,enh / v\_c,eff]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.417 × 2.73 (1.5d/a\_v) = 1.137 → eff 1.137 MPa]], [#text(size: 7.6pt, fill: luma(85))[Full width enhanced]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Applied v vs v\_c,eff]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[v = 1.000 vs v\_c,eff = 1.137 MPa]]], [#text(size: 7.6pt, fill: luma(85))[PASS (Table 6.3)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[(4) 1.5d Punching Check]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[EXEMPT — L/φ = 3.00 ≤ 3.0]], [#text(size: 7.6pt, fill: luma(85))[Cl. 6.7.3.3]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Pile Geotech / Settlement]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[NOT\_ASSESSED / NOT\_ASSESSED]], [#text(size: 7.6pt, fill: luma(85))[Separate GI / pile design required]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[CH7 Q.3 Exercise (Ø460)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[→]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[F\_u=2880 kN, A\_s,req=3755 mm², v\_max=2.85, a\_v=324.5 mm, v\_c,enh=1.21 MPa]], [#text(size: 7.6pt, fill: luma(85))[(PASS)]],
)
  ]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* d=595 mm, T=709.0 kN/chord, As,req=3260 mm², vmax=2.47 MPa, av=327.5 mm, vc=0.417 MPa, vc,enh=1.136 MPa, v=1.000 MPa (PASS) (`T=Fu·L/(8d); av=(L-c-φ)/2+0.2φ; vc,enh=vc·(1.5d/av)` · HKCP-2013 Cl. 6.7.3.1–6.7.3.3, Fig. 6.19 & IVE CON4339 CH7 §7.2.4)]
  #v(0.15em)
  #text(size: 7.6pt, fill: rgb("#92400e"))[*只改一項練習 · Single-Parameter Exercise:* IVE CH7 自測題 Q.3 練習：改為 Gk=1200、Qk=750 kN（Fu=2880 kN）、Ø460 樁與 13T20，As,req 升至 3755 mm²、vmax=2.85 MPa、av=324.5 mm、vc,enh=1.21 MPa，L/φ=2.93≤3 仍豁免沖切。 / IVE CH7 Self-Assessment Q.3 exercise: change to Gk=1200, Qk=750 kN (Fu=2880 kN), Ø460 pile & 13T20 -\> As,req=3755 mm², vmax=2.85 MPa, av=324.5 mm, vc,enh=1.21 MPa.]
]
#v(0.35em)
#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[PC2 — 兩樁深梁式承台（含單向偏心 Mx 與承台自重）] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| 2-Pile Beam-Type Cap (Eccentric Mx & Cap Self-Weight) (`?example=PC2`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#fef2f2"), stroke: 0.4pt + rgb("#991b1b"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#991b1b"))[FAIL]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* 2 支 Ø600 基樁、L=1800 mm（L/φ=3.0）、承台 2.7×0.9×0.85 m、C40、8T25、計入自重 50.6 kN 與偏心 Mx（150 SLS / 210 ULS kN·m），驗證 2-Pile 桁架 T=Pmax·L/(2d) 與 2d/av 梁式短剪跨增強。 #text(fill: luma(95))[— 2 × Ø600 piles at L=1800 mm, 2.7×0.9×0.85 m cap, C40, 8T25, incl. self-weight and eccentric Mx; verifies 2-pile T=Pmax·L/(2d) & 2d/av beam shear enhancement.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Pile Group / Spacing]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[2 × Ø600 mm, L = 1800 mm]], [#text(size: 7.6pt, fill: luma(85))[L/φ = 3.00 (Edge 150 mm)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Cap Size & Depth]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[2700 × 900 × 850 mm (A = 2.43 m²)]], [#text(size: 7.6pt, fill: luma(85))[Col: 450×450 mm, c = 75 mm]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Materials / Steel]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[C40, Grade 500B · 8T25 (main tie)]], [#text(size: 7.6pt, fill: luma(85))[1.5φ conc.: YES]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Column Loads & Moments]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[G\_k = 1600 kN, Q\_k = 900 kN · M\_x,SLS/ULS = 150/210 kN·m]], [#text(size: 7.6pt, fill: luma(85))[Cap SW: ON (50.6 kN)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Allowable Pile Load]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[P\_allow = 1600 kN (SLS)]], [#text(size: 7.6pt, fill: luma(85))[CoP Foundations 2017 Ch. 5]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[SLS Pile Loads & Effective Depth (CoP Foundations 2017 Ch. 5)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Design column load, F\_u]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[1.4(1600) + 1.6(900) = 3680.0 kN]], [#text(size: 7.6pt, fill: luma(85))[SLS Col = 2500.0 kN]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Pile SLS max / min]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[1358.6 / 1192.0 kN (Util 84.9%)]]], [#text(size: 7.6pt, fill: luma(85))[vs P\_allow = 1600 kN (PASS)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Effective depth, d]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[762.5 mm]]], [#text(size: 7.6pt, fill: luma(85))[Bottom bar centroid (2-pile)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[(1) Bottom Tension Steel — Truss Analogy (Cl. 6.7.3.1–6.7.3.2)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Tie force, T\_chord / T\_tot]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[2351.3 kN/chord (Total 2351.3 kN)]], [#text(size: 7.6pt, fill: luma(85))[Strut θ = 40.3°]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[A\_s,req vs A\_s,eff (prov)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[5405.3 vs 3927.0 mm² (Prov 3927.0)]]], [#text(size: 7.6pt, fill: luma(85))[min 994 (FAIL)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Anchorage L\_anc (Cl. 8.4.4)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[860 mm beyond pile c/l (Straight 375 mm)]], [#text(size: 7.6pt, fill: luma(85))[Bend up end faces]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[(2)–(4) Shear, Punching & Scope Checks (Cl. 6.7.3.3 / Fig. 6.19)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[(2) Col face u\_0 / v\_max]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[u\_0 = 1800 mm → v\_max = 2.681 vs 5.06 MPa]]], [#text(size: 7.6pt, fill: luma(85))[PASS (min 0.8√f\_cu, 7.0)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[(3) Critical section 0.2φ]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[a\_v = 495.0 mm, b\_v = 900 mm, V = 1992.1 kN]], [#text(size: 7.6pt, fill: luma(85))[Fig. 6.19 (0.2φ inside pile)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[v\_c → v\_c,enh / v\_c,eff]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.522 × 3.08 (2.0d/a\_v) = 1.609 → eff 1.609 MPa]], [#text(size: 7.6pt, fill: luma(85))[Full width enhanced]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Applied v vs v\_c,eff]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[v = 2.903 vs v\_c,eff = 1.609 MPa]]], [#text(size: 7.6pt, fill: luma(85))[FAIL (Table 6.3)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[(4) 1.5d Punching Check]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[EXEMPT — L/φ = 3.00 ≤ 3.0]], [#text(size: 7.6pt, fill: luma(85))[Cl. 6.7.3.3]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Pile Geotech / Settlement]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[NOT\_ASSESSED / NOT\_ASSESSED]], [#text(size: 7.6pt, fill: luma(85))[Separate GI / pile design required]],
)
  ]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* P\_SLS,max = 1358.6 kN ≤ 1600, d = 762.5 mm, T = 2079.9 kN, 2d/av enhancement PASS (`P_i = N/2 ± Mx/L; T = P_max·L/(2d); vc,enh = vc·(2d/av)` · HKCP-2013 Cl. 6.7.3.2–6.7.3.3 & Cl. 6.1.2.5(g) (My = 0; ground tie beam required for My))]
]
#v(0.35em)
#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[PC3 — 等邊三角形三樁承台（T = Fu·L / 9d 環帶拉力）] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| Equilateral 3-Pile Triangular Cap (T = Fu·L / 9d Band Tie) (`?example=PC3`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#ecfdf5"), stroke: 0.4pt + rgb("#065f46"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#065f46"))[PASS]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* 3 支 Ø600 等邊三角形基樁（L=1800 mm, h=1200 mm = 2φ, C40, 每帶 7T25, Gk=1600 / Qk=800 kN 含自重），驗證等邊三樁形心平衡、環帶拉力 T=Pmax·L/(3d) 與切角三角形 0.2φ 抗剪全項 PASS。 #text(fill: luma(95))[— 3 × Ø600 equilateral piles (L=1800 mm, h=1200 mm = 2φ, C40, 7T25/band, Gk=1600 / Qk=800 kN incl. cap SW); verifies centroidal symmetry, T=Pmax·L/(3d)=Fu·L/(9d), and truncated-triangle shear PASS.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Pile Group / Spacing]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[3 × Ø600 mm, L = 1800 mm]], [#text(size: 7.6pt, fill: luma(85))[L/φ = 3.00 (Edge 150 mm)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Cap Size & Depth]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[2700 × 2459 × 1200 mm (A = 4.53 m²)]], [#text(size: 7.6pt, fill: luma(85))[Col: 500×500 mm, c = 75 mm]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Materials / Steel]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[C40, Grade 500B · 7T25 (per band)]], [#text(size: 7.6pt, fill: luma(85))[1.5φ conc.: YES]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Column Loads & Moments]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[G\_k = 1600 kN, Q\_k = 800 kN · M\_x,SLS/ULS = 0/0 kN·m]], [#text(size: 7.6pt, fill: luma(85))[Cap SW: ON (133.3 kN)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Allowable Pile Load]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[P\_allow = 1000 kN (SLS)]], [#text(size: 7.6pt, fill: luma(85))[CoP Foundations 2017 Ch. 5]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[SLS Pile Loads & Effective Depth (CoP Foundations 2017 Ch. 5)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Design column load, F\_u]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[1.4(1600) + 1.6(800) = 3520.0 kN]], [#text(size: 7.6pt, fill: luma(85))[SLS Col = 2400.0 kN]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Pile SLS max / min]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[844.4 / 844.4 kN (Util 84.4%)]]], [#text(size: 7.6pt, fill: luma(85))[vs P\_allow = 1000 kN (PASS)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Effective depth, d]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[1087.5 mm]]], [#text(size: 7.6pt, fill: luma(85))[Upper bottom bar layer (3/4-pile)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[(1) Bottom Tension Steel — Truss Analogy (Cl. 6.7.3.1–6.7.3.2)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Tie force, T\_chord / T\_tot]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[681.7 kN/chord (Total 681.7 kN)]], [#text(size: 7.6pt, fill: luma(85))[Strut θ = 46.3°]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[A\_s,req vs A\_s,eff (prov)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[1567.1 vs 3436.1 mm² (Prov 3436.1)]]], [#text(size: 7.6pt, fill: luma(85))[min 1945 (PASS)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Anchorage L\_anc (Cl. 8.4.4)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[860 mm beyond pile c/l (Straight 375 mm)]], [#text(size: 7.6pt, fill: luma(85))[Bend up end faces]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[(2)–(4) Shear, Punching & Scope Checks (Cl. 6.7.3.3 / Fig. 6.19)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[(2) Col face u\_0 / v\_max]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[u\_0 = 2000 mm → v\_max = 1.618 vs 5.06 MPa]]], [#text(size: 7.6pt, fill: luma(85))[PASS (min 0.8√f\_cu, 7.0)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[(3) Critical section 0.2φ]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[a\_v = 609.2 mm, b\_v = 1247 mm, V = 1235.5 kN]], [#text(size: 7.6pt, fill: luma(85))[Fig. 6.19 (0.2φ inside pile)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[v\_c → v\_c,enh / v\_c,eff]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.364 × 2.68 (1.5d/a\_v) = 0.975 → eff 0.975 MPa]], [#text(size: 7.6pt, fill: luma(85))[Full width enhanced]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Applied v vs v\_c,eff]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[v = 0.911 vs v\_c,eff = 0.975 MPa]]], [#text(size: 7.6pt, fill: luma(85))[PASS (Table 6.3)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[(4) 1.5d Punching Check]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[EXEMPT — L/φ = 3.00 ≤ 3.0]], [#text(size: 7.6pt, fill: luma(85))[Cl. 6.7.3.3]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Pile Geotech / Settlement]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[NOT\_ASSESSED / NOT\_ASSESSED]], [#text(size: 7.6pt, fill: luma(85))[Separate GI / pile design required]],
)
  ]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* T\_band = P\_max·L/(3d) = Fu·L/(9d), truncated triangle area & cut width bv exact (PASS) (`T = Fu·L/(9d); av = L/√3 - c/2 - 0.3φ; bv = 2(2r_off + 0.3φ)/√3` · HKCP-2013 Cl. 6.7.3.2–6.7.3.3 & IVE CON4339 CH7 Table 7.1)]
]
#v(0.35em)
#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[PC4 — 大樁距四樁承台（L/φ = 4.50 \> 3 → 觸發 1.5d 沖切與 3φ 帶折減）] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| Wide-Spacing 4-Pile Cap (L/φ = 4.50 \> 3 → 1.5d Punching & 3φ Band) (`?example=PC4`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#fef2f2"), stroke: 0.4pt + rgb("#991b1b"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#991b1b"))[FAIL]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* 4 支 Ø400 基樁配 L=1800 mm（L/φ=4.50 \> 3.0）及 h=550 mm（16T20 均布未集中、Fu=1920 kN），同步觸發 Cl. 6.7.3.1 1.5φ 拉力帶折減（76% 有效）、Cl. 6.7.3.3 3φ 剪力帶加權與柱周 1.5d 沖切檢核（V\_p=1220 kN）。 #text(fill: luma(95))[— 4 × Ø400 piles at L=1800 mm (L/φ=4.50 \> 3.0) with h=550 mm (16T20 uniformly spaced, Fu=1920 kN); activates Cl. 6.7.3.1 1.5φ tie band reduction (76%), 3φ shear strip weighting, and active 1.5d punching (V\_p=1220 kN).]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Pile Group / Spacing]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[4 × Ø400 mm, L = 1800 mm]], [#text(size: 7.6pt, fill: luma(85))[L/φ = 4.50 (Edge 150 mm)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Cap Size & Depth]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[2500 × 2500 × 550 mm (A = 6.25 m²)]], [#text(size: 7.6pt, fill: luma(85))[Col: 400×400 mm, c = 75 mm]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Materials / Steel]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[C35, Grade 500B · 16T20 (X) & 16T20 (Y)]], [#text(size: 7.6pt, fill: luma(85))[1.5φ conc.: NO]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Column Loads & Moments]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[G\_k = 800 kN, Q\_k = 500 kN · M\_x,SLS/ULS = 0/0 kN·m]], [#text(size: 7.6pt, fill: luma(85))[Cap SW: OFF (84.2 kN)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Allowable Pile Load]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[P\_allow = 450 kN (SLS)]], [#text(size: 7.6pt, fill: luma(85))[CoP Foundations 2017 Ch. 5]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[SLS Pile Loads & Effective Depth (CoP Foundations 2017 Ch. 5)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Design column load, F\_u]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[1.4(800) + 1.6(500) = 1920.0 kN]], [#text(size: 7.6pt, fill: luma(85))[SLS Col = 1300.0 kN]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Pile SLS max / min]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[325.0 / 325.0 kN (Util 72.2%)]]], [#text(size: 7.6pt, fill: luma(85))[vs P\_allow = 450 kN (PASS)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Effective depth, d]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[445.0 mm]]], [#text(size: 7.6pt, fill: luma(85))[Upper bottom bar layer (3/4-pile)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[(1) Bottom Tension Steel — Truss Analogy (Cl. 6.7.3.1–6.7.3.2)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Tie force, T\_chord / T\_tot]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[970.8 kN/chord (Total 1941.6 kN)]], [#text(size: 7.6pt, fill: luma(85))[Strut θ = 19.3°]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[A\_s,req vs A\_s,eff (prov)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[4463.4 vs 3820.2 mm² (Prov 5026.5)]]], [#text(size: 7.6pt, fill: luma(85))[min 1788 (FAIL)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Anchorage L\_anc (Cl. 8.4.4)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[740 mm beyond pile c/l (Straight 275 mm)]], [#text(size: 7.6pt, fill: luma(85))[Bend up end faces]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[(2)–(4) Shear, Punching & Scope Checks (Cl. 6.7.3.3 / Fig. 6.19)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[(2) Col face u\_0 / v\_max]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[u\_0 = 1600 mm → v\_max = 2.697 vs 4.73 MPa]]], [#text(size: 7.6pt, fill: luma(85))[PASS (min 0.8√f\_cu, 7.0)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[(3) Critical section 0.2φ]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[a\_v = 580.0 mm, b\_v = 2500 mm, V = 960.0 kN]], [#text(size: 7.6pt, fill: luma(85))[Fig. 6.19 (0.2φ inside pile)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[v\_c → v\_c,enh / v\_c,eff]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[0.528 × 1.15 (1.5d/a\_v) = 0.608 → eff 0.589 MPa]], [#text(size: 7.6pt, fill: luma(85))[3φ strip weighted]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Applied v vs v\_c,eff]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[v = 0.863 vs v\_c,eff = 0.589 MPa]]], [#text(size: 7.6pt, fill: luma(85))[FAIL (Table 6.3)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[(4) 1.5d Punching (L \> 3φ)]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[u\_1 = 6940 mm, V\_p = 1220.0 kN → v\_1 = 0.395 vs v\_c = 0.528 MPa]]], [#text(size: 7.6pt, fill: luma(85))[PASS (Cl. 6.7.3.3)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Pile Geotech / Settlement]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[NOT\_ASSESSED / NOT\_ASSESSED]], [#text(size: 7.6pt, fill: luma(85))[Separate GI / pile design required]],
)
  ]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* L/φ=4.50, bandWidth=1900/2500 mm (76%), vc\_eff \< vc\_enh, V\_punch=1220 kN, u1=6940 mm, v1=0.395 MPa (`L/φ = 4.50 > 3 -> 1.5φ tie band + 3φ strip shear weighting + 1.5d punching check` · HKCP-2013 Cl. 6.7.3.1 & Cl. 6.7.3.3 (L \> 3φ mandatory rules))]
]
#v(0.35em)
#block(
  breakable: true,
  width: 100%,
  inset: 7.5pt,
  radius: 4pt,
  stroke: 0.6pt + luma(190),
  fill: rgb("#fcfdff"),
)[
  #block(breakable: false, width: 100%)[
    #grid(
      columns: (1fr, auto),
      column-gutter: 8pt,
      align: (left + horizon, right + horizon),
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[PC5 — 大偏心傾覆拉力樁（Fail-Closed 封鎖示範）] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| High-Eccentricity Tension Pile Uplift (Fail-Closed BLOCKED) (`?example=PC5`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("#fef2f2"), stroke: 0.4pt + rgb("#991b1b"))[#text(size: 7.3pt, weight: "bold", fill: rgb("#991b1b"))[BLOCKED]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* 輕軸力（Gk=600, Qk=200 kN）疊加巨幅風傾覆彎矩（Mx\_SLS=1400 kN·m）導致迎風側兩樁出現負反力受拉（P\_min \< 0），系統依安全閘直接封鎖受壓桁架結果（BLOCKED）。 #text(fill: luma(95))[— Light axial load (800 kN SLS) with high overturning Mx=1400 kN·m puts windward piles into tension (P\_min \< 0), triggering Fail-Closed BLOCKED because compression-only truss analogy is invalid.]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Pile Group / Spacing]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[4 × Ø500 mm, L = 1500 mm]], [#text(size: 7.6pt, fill: luma(85))[L/φ = 3.00 (Edge 150 mm)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Cap Size & Depth]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[2300 × 2300 × 800 mm (A = 5.29 m²)]], [#text(size: 7.6pt, fill: luma(85))[Col: 450×450 mm, c = 75 mm]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Materials / Steel]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[C40, Grade 500B · 10T25 (X) & 10T25 (Y)]], [#text(size: 7.6pt, fill: luma(85))[1.5φ conc.: YES]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Column Loads & Moments]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[G\_k = 600 kN, Q\_k = 200 kN · M\_x,SLS/ULS = 1400/1960 kN·m]], [#text(size: 7.6pt, fill: luma(85))[Cap SW: OFF (103.7 kN)]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Allowable Pile Load]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[P\_allow = 1200 kN (SLS)]], [#text(size: 7.6pt, fill: luma(85))[CoP Foundations 2017 Ch. 5]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.22.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[
    #text(size: 8.6pt, weight: "bold", fill: rgb("#1a4b84"))[SLS Pile Reactions & Fail-Closed Uplift Gate (Cl. 6.7.3)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.5pt, y: 2.0pt),
  stroke: none,
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[P\_SLS,max / P\_SLS,min]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[=]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[#underline[666.7 / -266.7 kN]]], [#text(size: 7.6pt, fill: luma(85))[Tension/uplift pile \< 0 → BLOCKED]],
    [#align(right)[#text(size: 8.2pt, fill: rgb("#1e293b"))[Verdicts]]], [#align(center)[#text(size: 8.2pt, fill: rgb("#1a4b84"))[:]]], [#text(size: 8.2pt, fill: rgb("#1a4b84"))[Overall: BLOCKED · Truss: BLOCKED · Shear: BLOCKED]], [#text(size: 7.6pt, fill: luma(85))[Geotech/Sett: NOT\_ASSESSED]],
)
  ]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* P\_min,SLS = -266.7 kN \< 0 -\> tensionPileDetected = true, blocked = true (`P_min = N/4 - Mx·(L/2)/L² < 0 -> BLOCKED` · CoP Foundations 2017 Ch. 5 & Concrete CoP Cl. 6.7.3 (compression-only truss guard))]
]
#v(0.35em)

#pagebreak(weak: true)
= 第 10 章：多層工程模型傳力路徑、風荷載與一鍵構件接力 · Multi-Storey Gravity & Wind Load Path and Element Handoff

#chapter-opener(
  [第三篇：整體結構傳力路徑、預應力導論與工程附錄 · Part III: Global Load Paths, Pre-stressed Concrete Intro & Engineering Appendices],
  [10],
  [多層工程模型傳力路徑、風荷載與一鍵構件接力],
  [Multi-Storey Gravity & Wind Load Path and Element Handoff],
  [對標 CoP DIL 2011 Table 3.12、CoP Wind 2019 (+ Dec 2023) 與 Project Workspace],
  [
- 建立「樓板 → 次梁 → 主梁 → 柱（含 Table 3.12 多層活載折減）→ 獨立基礎／樁承台」的貫通荷載傳遞模型。
- 理解香港《風效守則 2019（含 2023 年 12 月修訂）》參考風壓 q\_z、形狀係數與門式剛架反彎點柱端風彎矩估算。
- 善用 HKStructViz「工程模型 Project」一鍵傳送至梁、柱、樓板、獨立基礎與樁承台，並核對合併工程總報告。
  ],
  [
- *Table 3.12*（CoP DIL 2011）：承重柱與基礎之多層外加活荷載折減係數（最高 40%）
- *Cl. 3–6 & Dec 2023 Amend.*（CoP Wind 2019）：參考風壓剖面、地形／遮蔽修正與層間總風剪力
  ],
)

== 10.1 重力從屬面積傳力與香港多層活載折減 · 10.1 Tributary Gravity Load Path & HK Storey Live-Load Reduction

高層建築底層柱與基礎不必假設全部樓層同時出現滿載活荷載。依 CoP DIL 2011 Table 3.12，承擔 2 至 10 層以上普通用途樓面之柱及基礎可享 10% 至 40% 的外加荷載折減（儲物倉庫、機房及重型設備區不得折減）。在 Project Workspace 中，可將計算得出之柱底特徵恆載 Gk、折減活載 Qk 與風彎矩直接傳送至「獨立基礎」或「樁承台」（並保留岩土 qa / P\_allow Fail-Closed 守衛）。

#text(size: 8.6pt, fill: luma(75))[CoP DIL 2011 Table 3.12 permits 10%–40% imposed load reductions on columns and foundations supporting multiple general-occupancy floors (excluding storage/plant rooms). Project Workspace transfers characteristic Gk, reduced Qk, and wind moments straight into Pad Footing or Pile Cap while preserving Fail-Closed geotechnical guards.]

#eq-box([Eq. 10.1], [柱底特徵軸力與多層活載折減 · Column Base Characteristic Axial Load with Reduction], [$ N_(G,k) = sum_(i=1)^(n_s) G_(k,i), quad N_(Q,k,"red") = (1 - R_("Table 3.12")) sum_(i=1)^(n_s) Q_(k,i) $])

== 基準驗收模型 HK-PROJ-01 實算對照 · Benchmark Verification (`HK-PROJ-01`)

以下數值直接讀取自本版單一數據源快照（`S1: 4.0 m × 6.0 m, Gk = 5.0 kPa 含板自重, Qk = 3.0 kPa`；`B1/B2` 與 `C1–C4` 額外自重關閉）：

#block(breakable: false)[
#table(
  columns: (26%, 38%, 36%),
  inset: 5.5pt,
  stroke: 0.45pt + rgb("#cbd5e1"),
  fill: (_, y) => if y == 0 { rgb("#e2ecf7") } else if calc.odd(y) { rgb("#f8fafc") } else { white },
  table.header([*傳力階段 · Transfer Step*], [*手算公式 · Hand Formula*], [*實算輸出 · Verified Output*]),
  [S1 → B1 / B2 (分擔寬 2.0 m)], [`Gk = 5.0 × 2.0 = 10.00`; `Qk = 3.0 × 2.0 = 6.00`], [Gk = 10.00 kN/m · Qk = 6.00 kN/m],
  [B1 → C1 / C2 (簡支端反力)], [`RG = 10.0 × 6.0 / 2 = 30.00`; `RQ = 6.0 × 6.0 / 2 = 18.00`], [RG = 30.00 kN · RQ = 18.00 kN],
  [C1 SLS (1.0G + 1.0Q)], [`1.0 × 30.0 + 1.0 × 18.0 = 48.00 kN (+Down)`], [48.00 kN downward (Mx/My: not_provided)],
  [C1 ULS (1.4G + 1.6Q)], [`1.4 × 30.0 + 1.6 × 18.0 = 70.80 kN (+Down)`], [70.80 kN downward],
  [全域垂直平衡 SLS], [`(5.0 + 3.0) × 4.0 × 6.0 = 192.0000 kN`], [Applied 192.0000 vs ΣCols 192.0000 kN (殘差 0.000000 kN)],
  [全域垂直平衡 ULS], [`(1.4×5.0 + 1.6×3.0) × 24 = 283.2000 kN`], [Applied 283.2000 vs ΣCols 283.2000 kN (殘差 0.000000 kN ≤ 0.0001)],
)
]

#pagebreak(weak: true)
= 第 11 章：預應力混凝土結構設計導論（專章簡介） · Introduction to Pre-stressed Concrete Design (Textbook Overview)

#chapter-opener(
  [第三篇：整體結構傳力路徑、預應力導論與工程附錄 · Part III: Global Load Paths, Pre-stressed Concrete Intro & Engineering Appendices],
  [11],
  [預應力混凝土結構設計導論（專章簡介）],
  [Introduction to Pre-stressed Concrete Design (Textbook Overview)],
  [對標 PolyU CSE30310 Lectures 11–12 與 HKCP-2013 Section 12（下一大版本獨立互動構件預告）],
  [
- 理解預應力混凝土消除開裂、善用全截面剛度與高強預應力鋼絞線的核心原理，區分先張法（Pre-tensioning）與後張法（Post-tensioning）。
- 掌握正常使用階段三大經典分析法：應力疊加法（P/A ± Pe/Z ± M/Z）、Magnel 設計可行域圖解與拋物線鋼束荷載平衡法（wp = 8Pe/L²）。
- 認識預應力即時損失（彈性壓縮、摩阻、錨具回縮）與長期損失（混凝土徐變、收縮、鋼束鬆弛，合共約 20%–30%）及 HKCP Section 12 第 1/2/3 類構件應力限值。
  ],
  [
- *Cl. 12.1–12.3*（CoP Concrete 2013）：預應力構件分級（Class 1 無拉應力 / Class 2 無可見裂縫 / Class 3 限裂縫寬度）與正常使用容許應力
- *Cl. 12.4–12.6*（CoP Concrete 2013）：預應力即時與長期損失、張拉控制應力（≤ 0.75 fpu）與極限抗彎／抗剪
  ],
)

#figure-box("diagrams/prestressed-concept.svg", [圖 11.1：預應力混凝土三大分析視角 — (a) 偏心軸壓與外荷載彎矩應力疊加；(b) 拋物線預應力筋向上均布等效平衡荷載 wp = 8Pe / L²。], [Fig. 11.1: Pre-stressed concrete mechanics — (a) elastic stress superposition (P/A ± Pe/Z ± M/Z); (b) parabolic tendon upward load balancing wp = 8Pe / L².])

== 11.1 先張法與後張法系統及核心優勢（PolyU Lecture 11） · 11.1 Pre-tensioning vs. Post-tensioning Systems (PolyU Lecture 11)

普通鋼筋混凝土在正常使用荷載下必然受拉開裂，致使受拉區混凝土成為只增自重的「無效體積」，亦因裂縫寬度限制而無法充分發揮高強鋼材（如 1860 MPa 鋼絞線）。預應力混凝土藉由預先施加軸向壓力與偏心反拱彎矩，抵消使用荷載拉應力，令全截面保持未開裂高剛度 EI，大幅拉長跨度（香港常見於 12–25 m 平台大梁、薄型後張樓板及橋梁箱形梁）。

#text(size: 8.6pt, fill: luma(75))[Ordinary RC cracks under service tension, limiting span lengths and preventing economical use of 1860 MPa prestressing strands. Pre-stressed concrete introduces pre-compression and eccentric counter-moment to keep the full concrete section active, enabling slender long-span slabs, podium transfer girders, and segmental bridges.]

先張法（Pre-tensioning）於預製廠先張拉鋼絞線至約 70% 極限強度，澆築養護後放鬆錨具，靠握裹力傳力，適合標準化量產；後張法（Post-tensioning）於構件預埋波紋套管，待混凝土達指定傳力強度 fci 後現場穿束張拉錨固，分為有黏結（灌漿）、無黏結及體外預應力三類。

#text(size: 8.6pt, fill: luma(75))[Pre-tensioning stresses strands in a factory casting bed before pouring and transfers force via bond; post-tensioning threads tendons through cast-in ducts (bonded grouted, unbonded greased, or external) and jacks them once concrete attains transfer strength fci.]

#callout-box("principle", [原則原理 · KEY PRINCIPLE], [雙工況控制：傳力階段（Transfer）vs 正常使用階段（Service） · Two Governing Service Stages: Transfer vs. Working Load], [預應力設計核心在於同時滿足兩大階段之頂底緣纖維應力包絡：(1) 傳力瞬間（僅自重 Mmin、初期預應力 Pi、較低混凝土強度 fci）防止頂緣受拉開裂與底緣壓碎；(2) 長期使用階段（最大荷載 Mmax、扣除全部損失後有效預應力 Pe = R·Pi）防止底緣超限受拉與頂緣壓碎。], [Every prestressed beam must satisfy extreme-fibre stress envelopes at both Transfer (minimum moment Mmin, initial force Pi, lower strength fci) and Service (maximum moment Mmax, effective force Pe = R·Pi after losses).])
== 11.2 正常使用應力疊加、Magnel 圖解與荷載平衡法 · 11.2 Elastic Stress Superposition, Magnel Inequalities & Load Balancing

採用受壓為正符號慣例，任意截面在預應力 P、偏心距 e（向下為正）與彎矩 M 作用下的頂緣應力 ft 與底緣應力 fb 可由線性彈性疊加直接得出。將傳力與使用兩階段共四條應力不等式以 1/Pi 對偏心距 e 作圖，即圍出著名的 Magnel 可行域（Feasible Zone），工程師可直觀選取最小預應力 Pi 與合理偏心距 e。

#text(size: 8.6pt, fill: luma(75))[Taking compression positive and downward eccentricity e positive, extreme-fibre stresses follow linear superposition. Plotting the four Transfer + Service stress inequalities in (e, 1/Pi) space defines the Magnel feasible region for choosing minimum prestress force Pi.]

若將後張鋼束布置成跨中下垂量為 e 的拋物線線形，其對混凝土產生均勻向上的等效平衡荷載 wp = 8Pe / L²，直接抵消大部分恆載自重，極大幅度簡化連續後張樓板與大梁之撓度及彎矩設計。

#text(size: 8.6pt, fill: luma(75))[A parabolic tendon with drape e generates a uniform upward balancing load wp = 8Pe / L², directly counteracting permanent gravity loads.]

#eq-box([Eq. 11.1], [頂緣與底緣彈性應力疊加（受壓為正） · Top & Bottom Fibre Stress Superposition], [$ f_t = P/A - (P e)/Z_t + M/Z_t, quad f_b = P/A + (P e)/Z_b - M/Z_b $])
#eq-box([Eq. 11.2], [最小彈性截面模量（Magnel 邊界條件） · Minimum Elastic Section Moduli], [$ Z_t >= (M_max - R M_min)/(f_(c,"serv") - R f_(t,"trans")), quad Z_b >= (M_max - R M_min)/(R f_(c,"trans") - f_(t,"serv")) $])
#eq-box([Eq. 11.3], [拋物線鋼束等效向上平衡荷載 · Parabolic Tendon Load Balancing], [$ w_p = (8 P_e e)/L^2 $])
== 11.3 預應力損失估算（PolyU Lecture 12 & HKCP Cl. 12.4） · 11.3 Immediate & Time-Dependent Prestress Losses (PolyU Lec 12)

油壓千斤頂量測的張拉力 P0 會因即時與長期機制而逐步衰減，香港實務上總預應力損失通常約為初始張拉力的 20%–30%（即有效殘留係數 R = Pe / Pi ≈ 0.70–0.80）：

#text(size: 8.6pt, fill: luma(75))[Jacking force P0 decays through immediate losses (elastic shortening, duct curvature/wobble friction, anchorage wedge draw-in) and time-dependent losses (concrete creep, drying shrinkage, strand relaxation), typically totalling 20%–30% of initial prestress (loss ratio R ≈ 0.70–0.80).]

(1) 即時損失：先張法放張瞬間混凝土彈性壓縮（Eq. 11.4；後張法因分束順序張拉約減半至 50%）、後張套管彎折與偏差摩阻（P\_x = P\_0 exp(−μθ − kx)）及楔片錨具回縮滑移；(2) 長期損失：持續壓應力下混凝土徐變（Creep）、乾燥收縮（Shrinkage）與高強鋼絞線應力鬆弛（Relaxation）。

#eq-box([Eq. 11.4], [先張法彈性壓縮後殘留預應力（PolyU Lec 12 p.6） · Pre-tensioned Force After Elastic Shortening], [$ P' = P_0 / (1 + alpha_e A_(s t)/A (1 + (e^2 A)/I)), quad P_x = P_0 exp(-(mu theta + k x)) $])
#block(breakable: false, width: 100%, above: 0.45em, below: 0.55em)[
  #text(size: 8.3pt, weight: "bold", fill: report-accent)[表 11.1：HKCP-2013 Section 12 預應力混凝土構件正常使用分級摘要]
  #v(0.2em)
  #table(
    columns: (1fr, 1fr, 1fr),
    inset: 4.5pt,
    stroke: 0.45pt + rgb("#cbd5e1"),
    fill: (_, y) => if y == 0 { rgb("#e2ecf7") } else if calc.odd(y) { rgb("#f8fafc") } else { white },
    table.header([*構件類別 Class*], [*正常使用受拉準則*], [*典型香港應用場景*]),
    ..(    [Class 1（全預應力）], [嚴禁出現任何拉應力（ft ≤ 0）], [高腐蝕近海／橋梁、儲水結構、重型疲勞構件],
    [Class 2（有限預應力）], [允許拉應力但低於混凝土抗拉開裂強度（無可見裂縫）], [一般屋宇後張大梁、無梁後張平板、轉換結構],
    [Class 3（部分預應力）], [允許開裂但名義假設拉應力受控以滿足 0.1 / 0.2 mm 裂縫限值], [經濟型中等環境商業樓面大跨後張梁板],)
  )
]
#callout-box("caution", [工程警戒 · ENGINEERING CAUTION], [開發路線聲明：本章屬教科書理論導覽 · Roadmap Scope Notice], [HKStructViz 目前 v0.22.0 之 7 大互動計算工作區專注於普通鋼筋混凝土構件（Beam / Column / Slab / Wall / Staircase / Pad Footing / Pile Cap）。預應力混凝土互動計算模組（含 Magnel 圖繪製、套管摩阻損失與 Section 12 驗算）規劃於下一大版本獨立開闢。], [HKStructViz v0.22.0 interactive workspaces cover ordinary reinforced concrete elements. A dedicated interactive Pre-stressed Concrete solver (Magnel diagram, friction/time losses & Section 12 checks) is scheduled for a future major release.])

#pagebreak(weak: true)
= 附錄 A：香港屋宇署全部 39 本作業守則、設計手冊與指引總目暨 CEDD Geoguides 1–7

下表完整收錄香港特別行政區政府屋宇署（BD）官方總覽頁（`bd.gov.hk`）五大類別全部 39 份現行作業守則、設計手冊及技術指引（核對基準：2026 年 9 月），連同土木工程拓展署土力工程處（CEDD GEO）7 本岩土工程指南。線上互動教科書版本中每項均可直接點擊開啟官方 PDF。

#set text(size: 7.6pt)
#table(
  columns: (5%, 12%, 41%, 42%),
  inset: 3.8pt,
  stroke: 0.4pt + rgb("#cbd5e1"),
  fill: (_, y) => if y == 0 { rgb("#e2ecf7") } else if calc.odd(y) { rgb("#f8fafc") } else { white },
  table.header([*No.*], [*分類*], [*官方文件名稱與現行版本*], [*適用工程範疇摘要*]),
  [*1*], [結構], [*Code of Practice for Dead and Imposed Loads 2011* #linebreak() #text(size: 7pt, fill: luma(90))[2021 Edition]], [恆載、活載、RC 容重 24.5 kN/m³（附錄 A）、樓板／樓梯荷載分類及面積／層數折減（Table 3.12）。],
  [*2*], [結構], [*Code of Practice for Foundations 2017* #linebreak() #text(size: 7pt, fill: luma(90))[2024 Edition + Sep 2025 Amend. (PNAP APP-18)]], [岩土勘探（Ch. 3）、獨立／淺基礎承載力與沉降（Ch. 4）、樁基礎與樁承台（Ch. 5）及荷載試驗。],
  [*3*], [結構], [*Code of Practice for Precast Concrete Construction 2016* #linebreak() #text(size: 7pt, fill: luma(90))[2016 Ed. + Nov 2020 & Jun 2026 Amend. (PNAP APP-174)]], [預製混凝土構件設計、接縫構造、整體穩健性、工地水密試驗與工廠品管審核。],
  [*4*], [結構], [*Code of Practice for Structural Use of Concrete 2013* #linebreak() #text(size: 7pt, fill: luma(90))[2020 Ed. + Feb 2022, Jun 2023 & Apr 2024 Amend.]], [香港鋼筋及預應力混凝土核心設計守則（C30–C100、ULS/SLS、轉換結構、Cl. 6.7 基礎／樁承台、Cl. 6.9 STM、Ch. 8–9 細部）。],
  [*5*], [結構], [*Code of Practice for Structural Use of Glass 2018* #linebreak() #text(size: 7pt, fill: luma(90))[2018 Ed. + Jul 2020 & Feb 2024 Amend.]], [結構玻璃、夾層／強化玻璃、玻璃肋／幕牆及護欄之極限狀態設計與測試。],
  [*6*], [結構], [*Code of Practice for the Structural Use of Steel 2011* #linebreak() #text(size: 7pt, fill: luma(90))[2023 Ed. + Apr 2026 Amend. (PNAP APP-168)]], [結構鋼材、高強鋼（Class 1H）、二階穩定、組合柱（HSC/HSS）及行人天橋振動設計。],
  [*7*], [結構], [*Explanatory Materials to Code of Practice for the Structural Use of Steel 2011* #linebreak() #text(size: 7pt, fill: luma(90))[2011 Commentary]], [《鋼結構守則 2011》之技術背景與條文解說（非強制輔助解說）。],
  [*8*], [結構], [*Code of Practice on Wind Effects in Hong Kong 2019* #linebreak() #text(size: 7pt, fill: luma(90))[2019 Ed. + Dec 2023 Amend.]], [香港基本風壓、地形／遮蔽／風向係數、順風／橫風／扭轉組合及幕牆風壓。],
  [*9*], [結構], [*Explanatory Notes to the Code of Practice on Wind Effects in Hong Kong 2019* #linebreak() #text(size: 7pt, fill: luma(90))[2019 Commentary + Dec 2023 Amend.]], [風效守則技術註釋：24 個風荷載組合、置換高度及臨時構築物最低風壓。],
  [*10*], [地盤及建築工程], [*Code of Practice for Demolition of Buildings 2004* #linebreak() #text(size: 7pt, fill: luma(90))[2004 Ed. + Sep 2016 & Oct 2023 Amend.]], [拆卸前結構勘察、臨時支撐與安全網、預應力／懸臂結構拆卸及駐地盤工程師監管。],
  [*11*], [地盤及建築工程], [*Code of Practice for Site Supervision 2009* #linebreak() #text(size: 7pt, fill: luma(90))[2024 Edition]], [AP / RSE / RGE / RC 監工組別、T1–T5 適任技術人員、臨時工程分級覆核與塔吊安全。],
  [*12*], [地盤及建築工程], [*Technical Memorandum for Supervision Plans 2009* #linebreak() #text(size: 7pt, fill: luma(90))[2009 Statutory TM (BO s. 39A)]], [《建築物條例》第 39A 條下法定監工計劃書技術備忘錄。],
  [*13*], [規劃及建造], [*Code of Practice for Building Works for Lifts and Escalators 2011* #linebreak() #text(size: 7pt, fill: luma(90))[2020 Edition]], [升降機井道、底坑、機房結構與自動梯開孔支承要求。],
  [*14*], [規劃及建造], [*Code of Practice for Fire Safety in Buildings 2011* #linebreak() #text(size: 7pt, fill: luma(90))[2024 Edition (Consolidated Active Code)]], [現行綜合消防守則：耐火時效（FRR）、逃生途徑（MoE）、消防救援通道（MoA）及消防工程學方法。],
  [*15*], [規劃及建造], [*Code of Practice for Fire Resisting Construction 1996* #linebreak() #text(size: 7pt, fill: luma(90))[1996 (Legacy — superseded by FS 2011)]], [舊樓耐火結構歷史評估參考（新工程須用 FS 2011 2024 版）。],
  [*16*], [規劃及建造], [*Code of Practice for the Provision of Means of Access for Firefighting and Rescue 2004* #linebreak() #text(size: 7pt, fill: luma(90))[2004 (Legacy — superseded by FS 2011)]], [舊樓消防救援通道歷史參考。],
  [*17*], [規劃及建造], [*Code of Practice for the Provision of Means of Escape in Case of Fire 1996* #linebreak() #text(size: 7pt, fill: luma(90))[1996 (Legacy — superseded by FS 2011)]], [舊樓逃生途徑歷史參考。],
  [*18*], [規劃及建造], [*Code of Practice for Overall Thermal Transfer Value in Buildings 1995* #linebreak() #text(size: 7pt, fill: luma(90))[1995 Edition]], [商業樓宇及酒店外殼總熱傳送值（OTTV）能源效益規定。],
  [*19*], [規劃及建造], [*Code of Practice on Access for External Maintenance 2021* #linebreak() #text(size: 7pt, fill: luma(90))[2024 Edition]], [外牆、幕牆、天台及冷氣機平台維修通道、預埋吊環與棚架空間規定。],
  [*20*], [規劃及建造], [*Design Manual - Barrier Free Access 2008* #linebreak() #text(size: 7pt, fill: luma(90))[2025 Edition]], [暢通易達無障礙設計規定（斜道、樓梯、升降機、走廊及長者友善設施）。],
  [*21*], [規劃及建造], [*Design Manual on Universal Accessibility 2026* #linebreak() #text(size: 7pt, fill: luma(90))[2026 Edition]], [2026 年通用無障礙進階包容設計手冊，與 DMBFA 2008 互補。],
  [*22*], [雜項], [*Code of Practice for MBIS and MWIS 2012* #linebreak() #text(size: 7pt, fill: luma(90))[2023 Edition]], [強制驗樓（MBIS）及強制驗窗（MWIS）計劃註冊檢驗人員（RI）檢驗與修葺標準。],
  [*23*], [雜項], [*Code of Practice for Oil Storage Installations 1992* #linebreak() #text(size: 7pt, fill: luma(90))[1992 Edition]], [儲油裝置結構、圍堰防漏及消防安全設計規定。],
  [*24*], [雜項], [*Guide to Fire Safety Design for Caverns 1994* #linebreak() #text(size: 7pt, fill: luma(90))[1994 Edition]], [岩洞消防安全設計指引（配合 CEDD Geoguide 4 岩洞工程使用）。],
  [*25*], [指引], [*Guidelines on Design and Construction Requirements for Energy Efficiency of Residential Buildings 2014* #linebreak() #text(size: 7pt, fill: luma(90))[2014 + Appendices III–VI]], [住宅樓宇外殼熱傳送值（RTTV）與自然通風熱舒適度（NVTC）指引。],
  [*26*], [指引], [*General Guidelines on Minor Works Control System* #linebreak() #text(size: 7pt, fill: luma(90))[Active + Nov 2014 Addendum]], [第 I／II／III 級小型工程監管制度程序與招牌檢核概覽。],
  [*27*], [指引], [*Technical Guidelines on Minor Works Control System (2024 edition)* #linebreak() #text(size: 7pt, fill: luma(90))[2024 Ed. + Oct 2025 & Aug 2026 Amend.]], [各級小型工程詳細技術指引（含外牆阻燃棚網及長者友善設計修訂）。],
  [*28*], [指引], [*Practice Guidebook for Adaptive Re-use of and A&A Works to Heritage Buildings 2012* #linebreak() #text(size: 7pt, fill: luma(90))[2021 Edition]], [歷史建築活化及改動加建之效能為本合規與荷載論證指南。],
  [*29*], [指引], [*Guidelines on the Design and Construction of Bamboo Scaffolds* #linebreak() #text(size: 7pt, fill: luma(90))[Rev. April 2025]], [竹棚架（雙排／懸空 ≤ 6 m）、鋼托架、風荷載及 \> 15 m 專業工程師設計規定。],
  [*30*], [指引], [*BD Internal Guidelines on Imposition of a Surcharge on Defaulted Works — Summary* #linebreak() #text(size: 7pt, fill: luma(90))[Active Summary]], [代辦業主違令建築工程徵收附加費之行政指引摘要。],
  [*31*], [指引], [*Extract of BD Internal Guidelines on Prioritisation of Actionable UBW* #linebreak() #text(size: 7pt, fill: luma(90))[Active Extract]], [天台、平台、天井、後巷及地庫僭建物執法優次指引摘錄。],
  [*32*], [指引], [*Guidelines on Prevention of Water Seepage in New Buildings* #linebreak() #text(size: 7pt, fill: luma(90))[Active]], [新建樓宇防滲水施工、地庫止水帶、蓄水測試及濕區細部指引。],
  [*33*], [指引], [*Guidelines on Maintenance and Repair of Drainage System and Sanitary Fitments* #linebreak() #text(size: 7pt, fill: luma(90))[Active]], [排水系統及衛生設備保養維修技術指引。],
  [*34*], [指引], [*Guide on Erection & Maintenance of Advertising Signs* #linebreak() #text(size: 7pt, fill: luma(90))[Active]], [廣告招牌豎設結構、伸出淨空及保養指引。],
  [*35*], [指引], [*Guidelines for Identification of Abandoned or Dangerous Signboards* #linebreak() #text(size: 7pt, fill: luma(90))[Active]], [棄置或危險招牌識別與執法準則。],
  [*36*], [指引], [*Building Maintenance Guidebook* #linebreak() #text(size: 7pt, fill: luma(90))[Active (By Chapters)]], [業主與物業管理樓宇保養指南（涵蓋混凝土剝落、裂縫及滲水巡檢）。],
  [*37*], [指引], [*Introductory Guide on Greening in Buildings* #linebreak() #text(size: 7pt, fill: luma(90))[Active]], [空中／平台／垂直綠化之荷載、防水、排水及抗風考量指南。],
  [*38*], [指引], [*Guidelines for Using BIM in General Building Plans Submission 2019* #linebreak() #text(size: 7pt, fill: luma(90))[2019 Edition]], [建築信息模擬（BIM）呈交一般建築圖則（GBP）之模型細緻度與格式指引。],
  [*39*], [指引], [*Guidelines for Using BIM in Statutory Plan Submissions (other than GBP) 2023* #linebreak() #text(size: 7pt, fill: luma(90))[2023 Edition]], [結構、基礎、ELS、地盤平整及拆卸等法定圖則呈交之 BIM 技術指引。],
)
#set text(size: 9.8pt)

== CEDD 土力工程處岩土工程指南（Geoguides 1–7，良好實務建議標準）

#block(breakable: false)[
#set text(size: 7.9pt)
#table(
  columns: (8%, 31%, 15%, 46%),
  inset: 4.5pt,
  stroke: 0.45pt + rgb("#cbd5e1"),
  fill: (_, y) => if y == 0 { rgb("#e2ecf7") } else if calc.odd(y) { rgb("#f8fafc") } else { white },
  table.header([*編號*], [*指南名稱*], [*版本*], [*工程範疇與岩土溯源守則*]),
  [*GG1*], [*Geoguide 1: Guide to Retaining Wall Design*], [2020 Version], [陸上永久擋土牆、土壓與水壓分項係數（Tables 6–7）及淺基礎岩土承載力附錄 A。],
  [*GG2*], [*Geoguide 2: Guide to Site Investigation*], [2017 Version], [岩土勘探規劃、淺基礎勘探深度（≥1.5B）、載荷板試驗及兩部分事實／詮釋勘探報告。],
  [*GG3*], [*Geoguide 3: Guide to Rock and Soil Descriptions*], [2017 Version], [岩石強度、風化等級 I–VI、岩體風化帶及 SPT N／不排水抗剪強度 su 分級標準。],
  [*GG4*], [*Geoguide 4: Guide to Cavern Engineering*], [2nd Ed., 2018], [岩洞選址與覆蓋厚（≥0.5 跨度）、Q/RMR 岩體評級、穩定性 FS≥1.5 及爆破振動準則。],
  [*GG5*], [*Geoguide 5: Guide to Slope Maintenance*], [4th Ed., 2023], [斜坡與擋土牆例行保養檢查及 RPE(G) 工程師定期勘察（5/10 年期）指引。],
  [*GG6*], [*Geoguide 6: Guide to Reinforced Fill Structure and Slope Design*], [2022 Version], [加筋土結構（≤20°）及加筋斜坡分項係數設計與標準規格。],
  [*GG7*], [*Geoguide 7: Guide to Soil Nail Design and Construction*], [2023 Version], [鑽孔灌漿泥釘防腐分級（Class 1–3）、整體安全係數與拉拔／蠕變測試。],
)
]

#pagebreak(weak: true)
= 附錄 B：香港標準鋼筋截面積與雙肢箍筋 Asv/sv 速查表（PolyU CSE30310）

CS2:2012 / HKCP-2013 Cl. 3.2.1 & PolyU CSE30310 Lecture 8 reinforcement.pdf（精確公式 πφ²/4；箍筋表按雙肢 2-leg Asv/sv 計算）

== 表 B.1：1–12 支標準鋼筋總截面積（mm²）
#block(breakable: false)[
#set text(size: 7.5pt)
#table(
  columns: (auto, 1fr, 1fr, 1fr, 1fr, 1fr, 1fr, 1fr, 1fr, 1fr, 1fr, 1fr),
  align: (left, right, right, right, right, right, right, right, right, right, right, right),
  inset: 3.6pt,
  stroke: 0.4pt + rgb("#cbd5e1"),
  fill: (_, y) => if y == 0 { rgb("#e2ecf7") } else if calc.odd(y) { rgb("#f8fafc") } else { white },
  table.header([*φ (mm)*], [*1 支*], [*2 支*], [*3 支*], [*4 支*], [*5 支*], [*6 支*], [*7 支*], [*8 支*], [*9 支*], [*10 支*], [*12 支*]),
  [*T6*], [28.3], [57], [85], [113], [141], [170], [198], [226], [254], [283], [339],
  [*T8*], [50.3], [101], [151], [201], [251], [302], [352], [402], [452], [503], [603],
  [*T10*], [78.5], [157], [236], [314], [393], [471], [550], [628], [707], [785], [942],
  [*T12*], [113.1], [226], [339], [452], [565], [679], [792], [905], [1018], [1131], [1357],
  [*T16*], [201.1], [402], [603], [804], [1005], [1206], [1407], [1608], [1810], [2011], [2413],
  [*T20*], [314.2], [628], [942], [1257], [1571], [1885], [2199], [2513], [2827], [3142], [3770],
  [*T25*], [490.9], [982], [1473], [1963], [2454], [2945], [3436], [3927], [4418], [4909], [5890],
  [*T32*], [804.2], [1608], [2413], [3217], [4021], [4825], [5630], [6434], [7238], [8042], [9651],
  [*T40*], [1256.6], [2513], [3770], [5027], [6283], [7540], [8796], [10053], [11310], [12566], [15080],
  [*T50*], [1963.5], [3927], [5890], [7854], [9817], [11781], [13744], [15708], [17671], [19635], [23562],
)
]

== 表 B.2：樓板與牆身每米寬度鋼筋面積（mm²/m）
#block(breakable: false)[
#set text(size: 7.5pt)
#table(
  columns: (auto, 1fr, 1fr, 1fr, 1fr, 1fr, 1fr, 1fr, 1fr, 1fr),
  align: (left, right, right, right, right, right, right, right, right, right),
  inset: 3.6pt,
  stroke: 0.4pt + rgb("#cbd5e1"),
  fill: (_, y) => if y == 0 { rgb("#e2ecf7") } else if calc.odd(y) { rgb("#f8fafc") } else { white },
  table.header([*φ / 間距*], [*\@75*], [*\@100*], [*\@125*], [*\@150*], [*\@175*], [*\@200*], [*\@225*], [*\@250*], [*\@300*]),
  [*T6*], [377], [283], [226], [188], [162], [141], [126], [113], [94],
  [*T8*], [670], [503], [402], [335], [287], [251], [223], [201], [168],
  [*T10*], [1047], [785], [628], [524], [449], [393], [349], [314], [262],
  [*T12*], [1508], [1131], [905], [754], [646], [565], [503], [452], [377],
  [*T16*], [2681], [2011], [1608], [1340], [1149], [1005], [894], [804], [670],
  [*T20*], [4189], [3142], [2513], [2094], [1795], [1571], [1396], [1257], [1047],
  [*T25*], [6545], [4909], [3927], [3272], [2805], [2454], [2182], [1963], [1636],
  [*T32*], [10723], [8042], [6434], [5362], [4596], [4021], [3574], [3217], [2681],
  [*T40*], [16755], [12566], [10053], [8378], [7181], [6283], [5585], [5027], [4189],
  [*T50*], [26180], [19635], [15708], [13090], [11220], [9817], [8727], [7854], [6545],
)
]

== 表 B.3：雙肢箍筋（2-Leg Links）抗剪配筋率 Asv/sv（mm²/mm）
#block(breakable: false)[
#set text(size: 7.4pt)
#table(
  columns: (auto, 1fr, 1fr, 1fr, 1fr, 1fr, 1fr, 1fr, 1fr, 1fr, 1fr),
  align: (left, right, right, right, right, right, right, right, right, right, right),
  inset: 3.4pt,
  stroke: 0.4pt + rgb("#cbd5e1"),
  fill: (_, y) => if y == 0 { rgb("#e2ecf7") } else if calc.odd(y) { rgb("#f8fafc") } else { white },
  table.header([*雙肢 2L / sv*], [*\@75*], [*\@100*], [*\@125*], [*\@150*], [*\@175*], [*\@200*], [*\@225*], [*\@250*], [*\@275*], [*\@300*]),
  [*2L-φ6*], [0.754], [0.565], [0.452], [0.377], [0.323], [0.283], [0.251], [0.226], [0.206], [0.188],
  [*2L-φ8*], [1.340], [1.005], [0.804], [0.670], [0.574], [0.503], [0.447], [0.402], [0.366], [0.335],
  [*2L-φ10*], [2.094], [1.571], [1.257], [1.047], [0.898], [0.785], [0.698], [0.628], [0.571], [0.524],
  [*2L-φ12*], [3.016], [2.262], [1.810], [1.508], [1.293], [1.131], [1.005], [0.905], [0.823], [0.754],
  [*2L-φ16*], [5.362], [4.021], [3.217], [2.681], [2.298], [2.011], [1.787], [1.608], [1.462], [1.340],
  [*2L-φ20*], [8.378], [6.283], [5.027], [4.189], [3.590], [3.142], [2.793], [2.513], [2.285], [2.094],
  [*2L-φ25*], [13.090], [9.817], [7.854], [6.545], [5.610], [4.909], [4.363], [3.927], [3.570], [3.272],
)
]

#pagebreak(weak: true)
= 附錄 C：6 大結構工程合理性手算核對法則與版本演進摘要

任何軟件輸出皆須經獨立工程師心算／手算量級交叉核對，切忌盲目採信計算機報表：

#eq-box([R1], [簡支梁跨中彎矩與配筋速算估計 · Simply Supported Beam Moment & Quick Steel Estimate], [$ M = (w_u L^2)/8, quad A_s approx (M " (kNm)")/(0.37 d " (m)") " mm"^2 " (T500)" $])
#text(size: 8.4pt)[對一般單筋 T500 梁（z ≈ 0.85d），0.87×500×0.85 ≈ 370 N/mm²，心算 M / (0.37 d) 應與求解器 As,req 相差在 ±10% 內。]
#v(0.25em)
#eq-box([R2], [梁與板跨厚比經驗界線（L/d） · Span-to-Effective-Depth Ratio Rule of Thumb], [$ "簡支梁 " L/d approx 12"–"16, quad "連續梁 " 16"–"22, quad "雙向板 " 24"–"32, quad "懸臂 " 6"–"8 $])
#text(size: 8.4pt)[若輸入截面跨厚比遠離常規區間，撓度或抗剪往往會先於抗彎成為主控限制。]
#v(0.25em)
#eq-box([R3], [柱短柱軸壓上限與軸壓比紅線 · Column Axial Capacity & Ductility Ratio Limit], [$ N_(u z) = 0.45 f_(c u) A_c + 0.87 f_y A_(s c), quad N_(c r) = N/(0.45 f_(c u) A_c) <= 0.75 $])
#text(size: 8.4pt)[香港實務上柱設計軸壓比若超過 0.65 須留意延性箍筋加密；超過 0.75 則違反 Cl. 9.9.2 延性上限。]
#v(0.25em)
#eq-box([R4], [抗剪壓潰天花板（香港 7.0 MPa） · HK Shear Crushing Ceiling (7.0 MPa)], [$ v = V/(b_v d) <= min(0.8 sqrt(f_(c u)), 7.0 " MPa") $])
#text(size: 8.4pt)[無論加多密箍筋均無法拯救腹板混凝土斜壓壓潰；一旦 v 逼近上限必須加大截面寬度 bw 或深度 h。]
#v(0.25em)
#eq-box([R5], [獨立基礎 SLS 面積初估與雙向偏心核 · Pad Footing SLS Area & Middle-Third Kern Rule], [$ A_("req") approx (1.1 N_("SLS"))/q_a, quad (6 e_x)/L_x + (6 e_y)/L_y <= 1 $])
#text(size: 8.4pt)[預留約 10% 計入承台及覆土自重；當偏心超出核心區時必須採用無拉應力開裂重分布檢核最大角壓。]
#v(0.25em)
#eq-box([R6], [樁承台桁架反力平衡與 3φ 樁距門檻 · Pile Cap Equilibrium & 3φ Spacing Gate], [$ sum P_i = N_("tot"), quad L/phi > 3 => "須核 1.5d 沖切與 1.5" phi " 集中底筋" $])
#text(size: 8.4pt)[任何單樁反力為負（受拉拔）必須由 RSE 另作抗拔樁及頂筋設計，不可直接沿用純受壓承台簡化模型。]
#v(0.25em)

== 近期版本演進摘要 · Release Evolution (`v0.12.0 → v0.22.0`)

#table(
  columns: (14%, 19%, 67%),
  inset: 5.5pt,
  stroke: 0.5pt + luma(185),
  fill: (_, y) => if y == 0 { rgb("#e2e8f0") } else if calc.odd(y) { rgb("#f8fafc") } else { white },
  table.header([*版本 · Ver.*], [*性質 · Scope*], [*更新摘要 · Release Summary (Auto-Synced from `changelog.json`)*]),
  [*v0.22.0* #linebreak() #text(size: 7.5pt, fill: luma(95))[2027-01-02]], [#text(size: 7.8pt)[文件／介面／管線 · Docs/UI/CI]], [#text(size: 8.0pt)[Wave C 單一數據源雙軌專業工程教科書大升級：建立統一教科書數據源 textbookData.json，同時驅動全新「線上互動專業教科書閱讀器 OnlineTextbookReader」（預設護眼紙本淺色模式並可切換深色模式、支援條文／關鍵字即時搜尋、KaTeX 公式編號、6 幅原生向量工程示意圖、PolyU CSE30310 連續三跨 T 形梁 ABCD 專題及全 35 個單一數據源算例一鍵載入工作區，採懶載入對梁首屏體積零負擔）與全新大學教科書風格 Typst 排版 PDF（真正 Typst 數學排版...]],
  [*v0.21.0* #linebreak() #text(size: 7.5pt, fill: luma(95))[2027-01-02]], [#text(size: 7.8pt)[CoP 計算變動 · Calc Impact]], [#text(size: 8.0pt)[Wave B 全面重構全 7 大構件屋宇署 CoP 公式溯源抽屜、精簡梁翼緣寬度視覺化呈現，並實作 PolyU CSE30310 實戰細部與正常使用檢核：將梁、柱、板、牆、樓梯、獨立基礎與樁承台 7 個工作區的右側規範抽屜統一收斂至全新 UnifiedCopDrawer，改採「主結果 → 公式 → 實算代入 → 一鍵直開屋宇署官方 PDF 頁碼」直觀三層排版，附設「全部展開／收合」與分類篩選標籤；新增 BeamFlangePanel 即時 T/L 形截面 SVG 示意圖與三候選值比較卡片並精簡 b\_eff 算...]],
  [*v0.20.0* #linebreak() #text(size: 7.5pt, fill: luma(95))[2027-01-02]], [#text(size: 7.8pt)[文件／介面／管線 · Docs/UI/CI]], [#text(size: 8.0pt)[Wave A 全站止血修復、核心模組深化與 GitHub 倉庫大瘦身：修復「工程模型 Project」分享網址誤輸出梁連結、獨立基礎 CoP 卡片點擊展開失效、樁承台展開邏輯顛倒、剪力牆頂部過時矛盾橫幅及多處輸入框清空跳回最小值等 5 項缺陷；移除過時且含死連結之頂部 v0.6.1 驗算條；將 8 處重複 Table 6.3 混凝土抗剪強度 vc 收斂至唯一標準模組 evaluateTable63Vc、將 5 套重複滑桿統一至 NumericParamField、新增「工程模型 → 樁承台」一鍵荷載傳送；升級...]],
  [*v0.19.0* #linebreak() #text(size: 7.5pt, fill: luma(95))[2026-12-27]], [#text(size: 7.8pt)[CoP 計算變動 · Calc Impact]], [#text(size: 8.0pt)[Phase 3 新增第 7 個核心鋼筋混凝土構件「樁承台 Pile Cap（Cl. 6.7.3 桁架類比與 CoP Foundations 2017 第 5 章）」：完整支援 2 樁深梁式、3 樁等邊切角三角形及 4 樁矩形剛性樁承台，精確對標 IVE CON4339 CH7 §7.2.4 與自測題 Q.3，涵蓋剛性承台雙向偏心 SLS/ULS 單樁反力、桁架拉力類比（T=FL/4d、FL/9d、FL/8d）、L/φ \> 3 之 1.5φ 拉力帶與 3φ 剪力增強帶折減、柱周 u0 壓剪、樁內緣入內 0.2φ...]],
  [*v0.18.0* #linebreak() #text(size: 7.5pt, fill: luma(95))[2026-12-27]], [#text(size: 7.8pt)[文件／介面／管線 · Docs/UI/CI]], [#text(size: 8.0pt)[Phase 2 全構件內力圖讀數統一、樓梯進階檢核深度整合與實機瀏覽器全面驗證：統一梁 SFD/AFD、樓板、柱、結構牆及樓梯內力圖標題之作用極值、承載／限值與單位格式；將樓梯 stairDesign.ts（Eq. 6.70 整體現澆上下平台、Table 6.3 無箍筋抗剪、Table 7.3–7.4＋Cl. 6.6.2.1 撓度跨厚比及 Cl. 8.4.4 陰角錨固）深度接通至 KPI 儀表板、右側 CoP 溯源邊界橫幅、A4 原生白紙黑字列印與 ST1–ST5 雙語說明書（112 項獨立 Python 核...]],
  [*v0.17.0* #linebreak() #text(size: 7.5pt, fill: luma(95))[2026-12-27]], [#text(size: 7.8pt)[CoP 計算變動 · Calc Impact]], [#text(size: 8.0pt)[Phase 1 地基收口與工程嚴謹度大升級：梁實配抗彎承載力 Mu 全面改為嚴格 0.45 fcu 矩形應力塊平衡法（單筋不含頂部架立筋、雙筋採應變相容 fsc，BM1 由 321.7 修正為 307.3 kN·m）；合入梁剪力跳點左右截面選取與工況／A4 物理側別保持（原 PR \#8/\#7）；整合桌面單頁三欄無外捲修復、BMD 同步顯示作用彎矩 M 與 Cap Mu、CEDD Geoguides 1–7 規範溯源，並升級使用說明書 PDF 為正宗香港繁體字體（Noto CJK HK）及完整 CON4339...]],
  [*v0.16.9* #linebreak() #text(size: 7.5pt, fill: luma(95))[2026-12-10]], [#text(size: 7.8pt)[文件／介面／管線 · Docs/UI/CI]], [#text(size: 8.0pt)[使用說明書全面同步與每版自動發版守衛：將繁中加英文雙語 PDF 使用說明書由 v0.11.0 升級至 v0.16.9，納入轉換梁／轉換板、CEDD Geoguides 1–7、多層傳力與風荷載及 D2-SLAB-01 三階段樓板抗剪與沖切完整指南；右上角下載按鈕、單一數據源算例快照與 CI 發版檢查改為每版強制同步。Bilingual User Manual synchronized to v0.16.9 with dynamic version binding and mandatory per-relea...]],
  [*v0.16.8* #linebreak() #text(size: 7.5pt, fill: luma(95))[2026-12-10]], [#text(size: 7.8pt)[CoP 計算變動 · Calc Impact]], [#text(size: 8.0pt)[D2-SLAB-01 第三階段：完成無梁平板柱周與托板外緣沖切、Fig. 6.14 精確矩形周界射線開孔扣減、雙向頂筋及雙向井字板 Cl. 6.1.4.4(a) 實心頭沖切修復，解除全系列樓板之軟件產品封鎖；歷史已發出樓板計算書覆查仍維持獨立結案界線。Phase 3 (D2-SLAB-01): Completed flat-slab column & drop-edge punching, exact Fig. 6.14 rectangular ray opening deduction, orthogona...]],
  [*v0.16.7* #linebreak() #text(size: 7.5pt, fill: luma(95))[2026-12-10]], [#text(size: 7.8pt)[CoP 計算變動 · Calc Impact]], [#text(size: 8.0pt)[D2-SLAB-01 第二階段：修正密肋／井字板實心頭外緣負彎矩肋抗剪改用實配頂筋與頂層有效深度 d\_top、實作 Cl. 6.1.4.4(g) 嚴格 v \< vc 與 Cl. 6.1.4.4(a) 雙向 1.5d 沖切切入肋區守衛，並局部解除單向密肋板封鎖；雙向井字板與無梁平板維持封鎖待第三階段沖切修復。Phase 2 (D2-SLAB-01): Ribbed/waffle solid-head rib shear now uses hogging top steel and d\_top with stri...]],
  [*v0.16.6* #linebreak() #text(size: 7.5pt, fill: luma(95))[2026-12-10]], [#text(size: 7.8pt)[CoP 計算變動 · Calc Impact]], [#text(size: 8.0pt)[D2-SLAB-01 第一階段：修正雙向實心板線剪力為逐邊 Table 6.7 / Table 6.3 / Table 6.8 檢核，移除有效深度暗夾與 500 暗補並局部解除雙向實心板封鎖；平板沖切與井字板肋剪力仍維持封鎖。Phase 1 (D2-SLAB-01): Two-way solid slab linear shear now checks every active Table 6.7 edge with its own tension face, effective depth, provide...]],
)

#v(0.7em)
#block(
  width: 100%,
  inset: 8.5pt,
  radius: 4pt,
  fill: rgb("#eef4fb"),
  stroke: 0.6pt + report-accent,
  breakable: false,
)[
  #text(size: 8.4pt, fill: rgb("#0f172a"))[
    *線上平台、互動教科書與開源倉庫 · Live Static Webapp, Online Textbook & Repository:* #linebreak()
    Webapp: `https://dicky818.github.io/hk-struct-viz/` · Online Reader: `?manual=1` · GitHub: `https://github.com/Dicky818/hk-struct-viz` #linebreak()
    本教科書 PDF 對應版本：`v0.22.0`（`HKStructViz-User-Manual-v0.22.0.pdf`）。可於網址後方直接加上 `?example=BM1` 至 `?example=PC5` 一鍵重現全部 35 個單一數據源算例，或於網頁右上角點擊「線上教科書 Textbook」以紙本淺色模式互動閱讀。
  ]
]
