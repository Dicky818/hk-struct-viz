// HKStructViz v0.21.0 Bilingual Traditional Chinese + English User Manual
// AUTO-GENERATED from package.json, src/data/changelog.json & src/data/workedExamples.snapshot.json
#import "report-theme.typ": report-accent, report-theme

#show: report-theme.with(
  title: "HKStructViz v0.21.0 使用說明書 · User Manual",
  author: "HKStructViz · HK BD CoP & CEDD Geoguides",
  rhythm: "longform",
  body-size: 9.6pt,
  running-header: true,
)

// ---------- Title page ----------
#page(margin: (top: 15%, bottom: 9%, x: 2.2cm), numbering: none, header: none)[
  #set par(first-line-indent: 0em)
  #align(center)[
    #text(size: 11pt, weight: "bold", fill: rgb("#0f766e"))[香港屋宇署規範互動式結構工程分析平台 · HK BD CoP Interactive Structural Platform]
    #v(0.7em)
    #text(size: 24pt, weight: "bold", fill: report-accent)[HKStructViz v0.21.0 結構工程師使用說明書]
    #v(0.22em)
    #text(size: 15.5pt, weight: "bold", fill: luma(50))[Structural Engineer Bilingual User Manual (繁中加英文)]
    #v(0.8em)
    #text(size: 10.2pt, fill: luma(80))[
      七大鋼筋混凝土構件（梁／轉換梁 · 柱 · 樓板／轉換板 · 剪力牆 · 樓梯 · 獨立基礎 · 樁承台）#linebreak()
      共 35 個單一數據源算例暨「工程模型 Project」多層重力傳力與風荷載指南 #linebreak()
      7 RC Elements (35 Single-Source Worked Examples), Transfer Structures & Project Load Transfer Guide
    ]
    #v(1.3em)
    #line(length: 55%, stroke: 0.7pt + report-accent)
    #v(1.2em)
    #table(
      columns: (30%, 70%),
      inset: 5.8pt,
      stroke: 0.5pt + luma(190),
      fill: (_, y) => if calc.odd(y) { rgb("#f8fafc") } else { white },
      [*版本 · Release*], [v0.21.0 (Schema v1.0.0 · Per-Release Auto-Synced PDF)],
      [*規範基準 · Standards*], [BD CoP Concrete 2013 (2020 Ed. + 2022–2024 Amend.) · CoP Foundations 2017 (2024 Ed. + Sep 2025 Amend., PNAP APP-18) · CoP DIL 2011 (2021 Ed.) · CoP Wind 2019 (+ Dec 2023) · CEDD Geoguides 1–7 · CS2:2012],
      [*算例覆蓋 · Coverage*], [35 個獨立完整算例（BM1–BM5、CL1–CL5、SL1–SL5、WL1–WL5、ST1–ST5、PF1–PF5、PC1–PC5）+ 工程模型重力傳力基準（HK-PROJ-01，283.20 kN 全域平衡）],
      [*核對基準 · Verification*], [單一數據源算例快照（145 項獨立第一性原理 Python 核對誤差 < 0.5%，平衡殘差 ≤ 0.0001 kN）+ 全套自動化 Vitest、實機瀏覽器與發版守衛驗證],
      [*發布日期 · Date*], [2027-01-02 · GitHub Pages Static App (No Supabase)],
    )
    #v(1.3em)
    #block(
      width: 100%,
      inset: 8.5pt,
      radius: 4pt,
      fill: rgb("#fffbeb"),
      stroke: 0.6pt + rgb("#d97706"),
    )[
      #text(size: 8.6pt, fill: rgb("#78350f"))[
        *工程責任聲明 · Statutory Disclaimer:* 本軟件及說明書為香港註冊結構工程師（RSE）及土木結構工程師之設計輔助與規範教學工具，所有法定結構安全責任均須依香港《建築物條例》（第 123 章）由註冊結構工程師獨立核實並簽署負責；凡標示 `WARN`、`BLOCKED` 或 `NOT ASSESSED` 之項目，絕不可視作通過設計。 / This tool and manual are engineering design aids only; statutory responsibility under the Buildings Ordinance (Cap. 123) remains solely with the Registered Structural Engineer (RSE). Items marked `WARN`, `BLOCKED`, or `NOT ASSESSED` are never a PASS.
      ]
    ]
  ]
]

// ---------- Table of contents ----------
#page(numbering: none, header: none)[
  #outline(title: [目錄 · Table of Contents], indent: 1.4em, depth: 2)
]

// ---------- Main body ----------
#counter(page).update(1)

= 平台總覽、統一三欄介面與單一數據源算例庫 · Platform Overview & Worked Examples Library

HKStructViz 採用純前端靜態架構部署於 GitHub Pages（無需 Supabase 或外部資料庫），為七大鋼筋混凝土構件（梁／轉換梁 Beam、柱 Column、樓板／轉換板 Slab、結構牆 Wall、樓梯 Staircase、獨立基礎 Pad Footing、樁承台 Pile Cap）及「工程模型 Project」多層重力傳力與風荷載工作區提供一致的深色三欄排版。自 `v0.15.1` 起，梁與樓板優先呈現工程計算結果，3D 視口進入可視範圍時才延遲載入以加快首屏反應；自 `v0.16.9` 起，本雙語使用說明書已納入每一次版本更新之強制發版管線（`npm run build:manual` 及 `scripts/sync_release.mjs`）。

HKStructViz is a pure static GitHub Pages engineering platform (zero Supabase/backend dependency) providing one unified dark-slate tri-pane layout across all seven RC elements plus the traceable Project workspace. Since `v0.15.1`, engineering results render immediately while 3D viewports defer loading until visible; since `v0.16.9`, this bilingual PDF manual is rebuilt and enforced automatically on every version update.

#table(
  columns: (22%, 39%, 39%),
  inset: 6pt,
  stroke: 0.5pt + luma(185),
  fill: (_, y) => if y == 0 { rgb("#e2e8f0") } else if calc.odd(y) { rgb("#f8fafc") } else { white },
  [*介面區域 · Pane*], [*功能與操作方式（繁體中文）*], [*Functionality & Controls (English)*],
  [*左側參數欄* #linebreak() Left Sidebar], [提供所有幾何、支承、材料（C30–C100、CS2 鋼筋）、荷載、錨固確認與自重開關（24.5 kN/m³）。每個連續數值均支援「拖動滑桿」與「直接輸入兩位小數」雙向同步；清空未完成輸入絕不靜默當作 0。], [All geometry, supports, materials (C30–C100, CS2 bars), loads, anchorage confirmations, and self-weight toggles (24.5 kN/m³). Every continuous field provides both a slider and 2-decimal numeric box; blank edits never silently revert to 0.],
  [*中央視口區* #linebreak() Center Pane], [由上至下依序為：4 格核心 KPI 儀表板 → 3D 鋼筋與變形模型（具自動 2D 向量後備）→ 同步互動式內力圖（BMD 受拉側向下、SFD、AFD、N–M 互動面、基底反力雲圖或樁承台平面／桁架立面圖）。梁模組支援於 3D 直接點選求解站與內力圖同步。], [Strict top-to-bottom scan order: 4-card KPI strip, interactive Three.js 3D model (with 2D SVG fallback for print), and synchronized interactive force diagrams (BMD, SFD, AFD, N–M curves, bearing heatmap, or pile-cap plan/truss elevation). Beam supports direct 3D station picking synced with diagrams and A4 print.],
  [*右側溯源抽屜* #linebreak() Right CoP Drawer], [每一檢核步驟嚴格按三層次展示：(1) 規範公式 → (2) 當前數值代入 → (3) 逐步推導與香港屋宇署 CoP / CEDD Geoguides 確切書名、條文、公式／表號、印刷頁碼及官方 PDF 連結。], [Every verification card follows a strict 3-tier order: (1) Code/mechanics formula, (2) Live unrounded value substitution, and (3) Step-by-step derivation citing exact HK BD CoP / CEDD Geoguides book, clause, table/equation, printed page, and official PDF link.],
)

== 算例庫（Worked Examples Library）與資料保護操作 · Using the 35-Example Library

點擊頂部導覽列「算例庫 Examples」或透過網址參數（例如 `?example=ST1`、`?example=PF1`、`?example=PC1`、`?example=BM1`）即可一鍵載入全部 35 個經獨立 Python 腳本核對的完整算例。系統提供四大防錯保障：

Clicking *算例庫 Examples* in the top header or opening a direct deep link (such as `?example=ST1`, `?example=PF1`, `?example=PC1`, or `?example=BM1`) loads any of the 35 independently audited examples from the single source of truth (`src/data/workedExamples.ts`). Four safeguards protect active engineering work:

1. *單一數據源 · Single Source of Truth:* 算例庫、測試套件、快照檔 `workedExamples.snapshot.json` 及本說明書全部同步自目前版本 `v0.21.0` 之求解器。
2. *未儲存修改三選一保護 · Dirty-State 3-Choice Guard:* 若當前構件已有未儲存修改，切換算例前會彈出確認窗，提供「另存副本 JSON 並載入」、「直接覆蓋」或「取消」三個選項。
3. *即時欄位差異與一鍵還原 · Live Diff & Restore:* 載入算例後若調整任何參數，頂部橫幅立即列出被修改欄位（如 `finishesKPa: 1→1.5`），並提供「還原此例 Restore」一鍵回復基準。
4. *JSON 與 A4 列印元資料 · Export & Print Traceability:* 匯出 JSON 與 A4 列印表頭自動記錄算例 ID、修訂號、軟件版本與作用截面提示；若觸發 `BLOCKED` 則 A4 頁首亦同步標註 `BLOCKED`。

= 版本演進與最新功能摘要 · Release Evolution & Recent Updates (`v0.11.0 → v0.21.0`)

下表由 `src/data/changelog.json` 自動同步生成，匯總近期版本之核心工程升級、規範修正與發版守衛演進（完整歷史請於網頁右上角點擊版本徽章 `v0.21.0` 查閱）：

The table below is auto-generated from `src/data/changelog.json` on every release, summarizing key structural upgrades, CoP fixes, and fail-closed safeguards:

#table(
  columns: (14%, 19%, 67%),
  inset: 5.5pt,
  stroke: 0.5pt + luma(185),
  fill: (_, y) => if y == 0 { rgb("#e2e8f0") } else if calc.odd(y) { rgb("#f8fafc") } else { white },
  table.header([*版本 · Ver.*], [*性質 · Scope*], [*更新摘要 · Release Summary (Auto-Synced from `changelog.json`)*]),
  [*v0.21.0* #linebreak() #text(size: 7.5pt, fill: luma(95))[2027-01-02]], [#text(size: 7.8pt)[CoP 計算變動 · Calc Impact]], [#text(size: 8.0pt)[Wave B 全面重構全 7 大構件屋宇署 CoP 公式溯源抽屜、精簡梁翼緣寬度視覺化呈現，並實作 PolyU CSE30310 實戰細部與正常使用檢核：將梁、柱、板、牆、樓梯、獨立基礎與樁承台 7 個工作區的右側規範抽屜統一收斂至全新 UnifiedCopDrawer，改採「主結果 → 公式 → 實算代入 → 一鍵直開屋宇署官方 PDF 頁碼」直觀三層排版，附設「全部展開／收合」與分類篩選標籤；新增 BeamFlangePanel 即時 T/L 形截面 SVG 示意圖與三候選值比較卡片並精簡 b\_eff 算...]],
  [*v0.20.0* #linebreak() #text(size: 7.5pt, fill: luma(95))[2027-01-02]], [#text(size: 7.8pt)[文件／介面／管線 · Docs/UI/CI]], [#text(size: 8.0pt)[Wave A 全站止血修復、核心模組深化與 GitHub 倉庫大瘦身：修復「工程模型 Project」分享網址誤輸出梁連結、獨立基礎 CoP 卡片點擊展開失效、樁承台展開邏輯顛倒、剪力牆頂部過時矛盾橫幅及多處輸入框清空跳回最小值等 5 項缺陷；移除過時且含死連結之頂部 v0.6.1 驗算條；將 8 處重複 Table 6.3 混凝土抗剪強度 vc 收斂至唯一標準模組 evaluateTable63Vc、將 5 套重複滑桿統一至 NumericParamField、新增「工程模型 → 樁承台」一鍵荷載傳送；升級...]],
  [*v0.19.0* #linebreak() #text(size: 7.5pt, fill: luma(95))[2026-12-27]], [#text(size: 7.8pt)[CoP 計算變動 · Calc Impact]], [#text(size: 8.0pt)[Phase 3 新增第 7 個核心鋼筋混凝土構件「樁承台 Pile Cap（Cl. 6.7.3 桁架類比與 CoP Foundations 2017 第 5 章）」：完整支援 2 樁深梁式、3 樁等邊切角三角形及 4 樁矩形剛性樁承台，精確對標 IVE CON4339 CH7 §7.2.4 與自測題 Q.3，涵蓋剛性承台雙向偏心 SLS/ULS 單樁反力、桁架拉力類比（T=FL/4d、FL/9d、FL/8d）、L/φ \> 3 之 1.5φ 拉力帶與 3φ 剪力增強帶折減、柱周 u0 壓剪、樁內緣入內 0.2φ...]],
  [*v0.18.0* #linebreak() #text(size: 7.5pt, fill: luma(95))[2026-12-27]], [#text(size: 7.8pt)[文件／介面／管線 · Docs/UI/CI]], [#text(size: 8.0pt)[Phase 2 全構件內力圖讀數統一、樓梯進階檢核深度整合與實機瀏覽器全面驗證：統一梁 SFD/AFD、樓板、柱、結構牆及樓梯內力圖標題之作用極值、承載／限值與單位格式；將樓梯 stairDesign.ts（Eq. 6.70 整體現澆上下平台、Table 6.3 無箍筋抗剪、Table 7.3–7.4＋Cl. 6.6.2.1 撓度跨厚比及 Cl. 8.4.4 陰角錨固）深度接通至 KPI 儀表板、右側 CoP 溯源邊界橫幅、A4 原生白紙黑字列印與 ST1–ST5 雙語說明書（112 項獨立 Python 核...]],
  [*v0.17.0* #linebreak() #text(size: 7.5pt, fill: luma(95))[2026-12-27]], [#text(size: 7.8pt)[CoP 計算變動 · Calc Impact]], [#text(size: 8.0pt)[Phase 1 地基收口與工程嚴謹度大升級：梁實配抗彎承載力 Mu 全面改為嚴格 0.45 fcu 矩形應力塊平衡法（單筋不含頂部架立筋、雙筋採應變相容 fsc，BM1 由 321.7 修正為 307.3 kN·m）；合入梁剪力跳點左右截面選取與工況／A4 物理側別保持（原 PR \#8/\#7）；整合桌面單頁三欄無外捲修復、BMD 同步顯示作用彎矩 M 與 Cap Mu、CEDD Geoguides 1–7 規範溯源，並升級使用說明書 PDF 為正宗香港繁體字體（Noto CJK HK）及完整 CON4339...]],
  [*v0.16.9* #linebreak() #text(size: 7.5pt, fill: luma(95))[2026-12-10]], [#text(size: 7.8pt)[文件／介面／管線 · Docs/UI/CI]], [#text(size: 8.0pt)[使用說明書全面同步與每版自動發版守衛：將繁中加英文雙語 PDF 使用說明書由 v0.11.0 升級至 v0.16.9，納入轉換梁／轉換板、CEDD Geoguides 1–7、多層傳力與風荷載及 D2-SLAB-01 三階段樓板抗剪與沖切完整指南；右上角下載按鈕、單一數據源算例快照與 CI 發版檢查改為每版強制同步。Bilingual User Manual synchronized to v0.16.9 with dynamic version binding and mandatory per-relea...]],
  [*v0.16.8* #linebreak() #text(size: 7.5pt, fill: luma(95))[2026-12-10]], [#text(size: 7.8pt)[CoP 計算變動 · Calc Impact]], [#text(size: 8.0pt)[D2-SLAB-01 第三階段：完成無梁平板柱周與托板外緣沖切、Fig. 6.14 精確矩形周界射線開孔扣減、雙向頂筋及雙向井字板 Cl. 6.1.4.4(a) 實心頭沖切修復，解除全系列樓板之軟件產品封鎖；歷史已發出樓板計算書覆查仍維持獨立結案界線。Phase 3 (D2-SLAB-01): Completed flat-slab column & drop-edge punching, exact Fig. 6.14 rectangular ray opening deduction, orthogona...]],
  [*v0.16.7* #linebreak() #text(size: 7.5pt, fill: luma(95))[2026-12-10]], [#text(size: 7.8pt)[CoP 計算變動 · Calc Impact]], [#text(size: 8.0pt)[D2-SLAB-01 第二階段：修正密肋／井字板實心頭外緣負彎矩肋抗剪改用實配頂筋與頂層有效深度 d\_top、實作 Cl. 6.1.4.4(g) 嚴格 v \< vc 與 Cl. 6.1.4.4(a) 雙向 1.5d 沖切切入肋區守衛，並局部解除單向密肋板封鎖；雙向井字板與無梁平板維持封鎖待第三階段沖切修復。Phase 2 (D2-SLAB-01): Ribbed/waffle solid-head rib shear now uses hogging top steel and d\_top with stri...]],
  [*v0.16.6* #linebreak() #text(size: 7.5pt, fill: luma(95))[2026-12-10]], [#text(size: 7.8pt)[CoP 計算變動 · Calc Impact]], [#text(size: 8.0pt)[D2-SLAB-01 第一階段：修正雙向實心板線剪力為逐邊 Table 6.7 / Table 6.3 / Table 6.8 檢核，移除有效深度暗夾與 500 暗補並局部解除雙向實心板封鎖；平板沖切與井字板肋剪力仍維持封鎖。Phase 1 (D2-SLAB-01): Two-way solid slab linear shear now checks every active Table 6.7 edge with its own tension face, effective depth, provide...]],
  [*v0.16.5* #linebreak() #text(size: 7.5pt, fill: luma(95))[2026-12-09]], [#text(size: 7.8pt)[CoP 計算變動 · Calc Impact]], [#text(size: 8.0pt)[基腳容量不再容許超限值因 1e-6 偏移而通過。轉換板沒有足夠幾何證據時不享小開孔豁免。Footing capacity checks use unpadded limits; unverified opening exemptions are withheld.]],
  [*v0.16.4* #linebreak() #text(size: 7.5pt, fill: luma(95))[2026-12-09]], [#text(size: 7.8pt)[文件／介面／管線 · Docs/UI/CI]], [#text(size: 8.0pt)[梁的 3D 切面及內力圖共用求解站，可由 3D 點選截面，彎矩、剪力及軸力各自標示單位。Beam diagrams, 3D and A4 share the selected solver station.]],
  [*v0.16.3* #linebreak() #text(size: 7.5pt, fill: luma(95))[2026-12-09]], [#text(size: 7.8pt)[CoP 計算變動 · Calc Impact]], [#text(size: 8.0pt)[修正樓板共用 Table 6.3 抗剪強度及深度因子。受影響板型仍停止工程採用，並在原生 A4 註明。Corrected Table 6.3 factors; affected slab paths remain on engineering hold.]],
)


= 六大結構工程合理性手算核對法則 · Six Structural Engineering Sanity Checks

操作任何構件後，建議依以下六項原則快速交叉驗算，確保電腦結果符合物理直覺與香港屋宇署規範：

Always cross-verify interactive outputs against these six first-principles sanity checks before relying on results:

1. *荷載平衡與分項係數 · Equilibrium & Load Factors:* 核對重混凝土單位重為 `24.5 kN/m³`（CoP DIL 2011 Appendix A）、重力極限組合為 `1.4 G_k + 1.6 Q_k`（CoP Concrete 2013 Table 2.1），且支座／基樁反力總和必等於總向下外荷載（如基準模型殘差 `≤ 0.0001 kN`）。
2. *靜定內力量級校核 · Determinate Benchmarks:* 簡支均布荷載必滿足 `M_max = w L² / 8` 與 `V_max = w L / 2`；懸臂均布荷載必滿足 `M_root = w L² / 2` 與 `V_root = w L`；對稱四樁承台每弦拉力必滿足 `T = F_u L / (8 d)`。
3. *高強混凝土延性界限 · High-Strength Ductility (`K'`):* 香港 CoP Concrete 2013 Cl. 6.1.2.4 隨強度下調 `K'`（C30–C45 為 `0.156`、C50–C70 為 `0.120`、C80–C100 為 `0.094`）；當 `K > K'` 必須轉入雙筋設計並提供受壓筋。
4. *無放水邊界與嚴格抗剪／沖切判據 · Unpadded Limits & Strict Shear/Punching:* 獨立基礎與樁承台容量檢核不套用 `1e-6` 偏移；樓板密肋與沖切採嚴格 `v < v_c`（等於臨界值須覆核不直接給無箍筋 `PASS`），且所有受拉縱筋計入 `v_c` 前須由工程師勾選確認 Cl. 6.1.2.5(c) / Cl. 6.1.5.7(c) 錨固長度。
5. *邊界條件與 Fail-Closed 封鎖 · Fail-Closed Boundaries:* 當輸入違反規範適用範圍（如零梁高／零板厚、柱無效端部條件組合、剪力牆 `L/t ≤ 4.0`、獨立基礎欠缺岩土 `q_a` 依據或基底脫空 `q_min < 0`、樁承台欠缺 `P_allow`／地勘依據或出現拉力樁 `P_min < 0`／兩樁面外 `M_y ≠ 0`、無梁平板托板舊檔漏填外緣頂筋、雙向井字板 `1.5d` 切入密肋區、多孔沖切開孔或轉換結構未驗證範圍）時，系統必須明確顯示 `BLOCKED` 或 `NOT ASSESSED`，絕不可輸出虛假 `PASS`。
6. *自重開關隔離檢查 · Self-Weight Isolation:* 關閉自重時，樓板／樓梯彎矩、樁承台反力與牆底軸力必須按精確自重分量下降，而牆身純側向剪力與彎矩須維持不變。

= 工程模型：多層重力傳力與風荷載 · Project Workspace: Gravity Transfer & Wind (`HK-PROJ-01`)

== 傳力範圍、多層重力折減與 7 項防錯守衛 · Scope, Multi-Storey Reduction & 7 Guards

「工程模型 Project」分頁支援從單層基準鏈（`單向簡支板 S1 (4.0 m × 6.0 m) → 兩條平行簡支梁 B1/B2 (6.0 m) → 四條支柱 C1–C4`）擴展至 *1–10 層多層框架重力累積*（依屋宇署 _CoP DIL 2011 Table 3.12_ 自動套用樓層活載折減）並接入香港《風力效應作業守則 2019》（Table 3.1 參考風壓插值與 Eq. 2-1）。每條傳力記錄保留來源修訂號、位置、方向符號轉換（例如梁支座向上反力 `+R_y` 轉換為柱頂向下軸壓 `+N_down`）、T 梁翼緣自重歸屬（`in-slab` / `web-drop-only` / `full-beam`），並嚴格執行 7 項防錯守衛（冪等防重計、單位不符攔截、同名衝突工況攔截、已分項 ULS 禁止二次分項或反推 SLS、有向無環圖防循環、上游刪除保護、以及上游變更即時標示 `待重算 Stale` 並封鎖 A4 列印直至確認同步）。

The *Project* workspace supports both the single-storey traceable gravity benchmark (*S1 → B1/B2 → C1–C4*) and *1–10 storey multi-storey gravity accumulation* with _CoP DIL 2011 Table 3.12_ imposed-load reduction plus _HK CoP Wind Effects 2019_ (Table 3.1 reference pressure interpolation & Eq. 2-1), enforcing 7 anti-error guards including idempotent links, unit/factor protection, DAG cycle rejection, and stale-state print blocking.

== 基準驗收模型 HK-PROJ-01 實算對照 · Benchmark Verification (`HK-PROJ-01`)

以下數值直接讀取自本版單一數據源快照（`S1: 4.0 m × 6.0 m, Gk = 5.0 kPa 含板自重, Qk = 3.0 kPa`；`B1/B2` 與 `C1–C4` 額外自重關閉）：

#table(
  columns: (26%, 38%, 36%),
  inset: 6pt,
  stroke: 0.5pt + luma(185),
  fill: (_, y) => if y == 0 { rgb("#e2e8f0") } else if calc.odd(y) { rgb("#f8fafc") } else { white },
  [*傳力階段 · Transfer Step*], [*手算公式 · Hand Formula*], [*實算輸出 · Verified Output*],
  [S1 → B1 / B2 (分擔寬 2.0 m)], [`Gk = 5.0 × 2.0 = 10.00`; `Qk = 3.0 × 2.0 = 6.00`], [Gk = 10.00 kN/m · Qk = 6.00 kN/m],
  [B1 → C1 / C2 (簡支端反力)], [`RG = 10.0 × 6.0 / 2 = 30.00`; `RQ = 6.0 × 6.0 / 2 = 18.00`], [RG = 30.00 kN · RQ = 18.00 kN],
  [C1 SLS (1.0G + 1.0Q)], [`1.0 × 30.0 + 1.0 × 18.0 = 48.00 kN (+Down)`], [48.00 kN downward (Mx/My: not_provided)],
  [C1 ULS (1.4G + 1.6Q)], [`1.4 × 30.0 + 1.6 × 18.0 = 70.80 kN (+Down)`], [70.80 kN downward],
  [全域垂直平衡 SLS], [`(5.0 + 3.0) × 4.0 × 6.0 = 192.0000 kN`], [Applied 192.0000 vs ΣCols 192.0000 kN (殘差 0.000000 kN)],
  [全域垂直平衡 ULS], [`(1.4×5.0 + 1.6×3.0) × 24 = 283.2000 kN`], [Applied 283.2000 vs ΣCols 283.2000 kN (殘差 0.000000 kN ≤ 0.0001)],
)

單獨開啟 B1 額外梁自重（僅計梁肋下垂 `h - hf` 避免與 S1 板厚重覆計重）時，僅 B1 與 C1／C2 數值改變，S1、B2 及 C3／C4 保持完全不變；同時每條支柱均支援一鍵「傳送至獨立基礎 Send to Pad Footing」，將已同步的 SLS 與 ULS 軸壓傳至第 6 構件進行獨立基礎核對。

= 梁與轉換梁模組指南及 5 個實算例子 · Beam & Transfer Beam Workspace (BM1–BM5)

支援簡支梁、懸臂梁、2–5 跨等跨／不等跨連續梁及「轉換梁（Transfer Beam，Cl. 5.5 + 2024 年 4 月修訂 Cl. 6.9 壓拉桿模型 STM）」模式，涵蓋矩形、T 形與 L 形截面、固定／鉸支／滾支端支座、多工況活載棋盤分佈包絡（CoP Concrete 2013 Cl. 5.2.5 / Table 2.1）、高強混凝土分段中性軸係數（K' = 0.156 / 0.120 / 0.094）、Table 6.3 抗剪及 Table 7.3–7.5 撓度核對。自 v0.16.4 起，3D 切面、內力圖（BMD/SFD/AFD）及 A4 列印嚴格共用離散求解站並支援 3D 點選截面，彎矩、剪力與軸力各自獨立標示單位；無效梁高觸發 Fail-Closed BLOCKED（v0.16.2）；轉換梁模式強制誠實範圍判定（不發出無條件全局 PASS，並依 Cl. 6.9.3.5 檢核 0.25% 腹板鋼筋網與 Cl. 7.2.4 早期熱裂）。

#text(fill: luma(70))[Supports simply-supported, cantilever, 2–5 span unequal continuous beams, and Transfer Beam mode (HKCP-2020 Cl. 5.5 + Apr 2024 Cl. 6.9 Strut-and-Tie Model, Cl. 6.1.2.5(g) short shear span, Cl. 6.9.3.5 0.25% web mesh, Cl. 7.2.4 thermal crack control, and honest FAIL/BLOCKED/NOT ASSESSED scope verdicts). Since v0.16.4, 3D cut planes, BMD/SFD/AFD diagrams, and A4 print share the exact discrete solver stations with interactive 3D picking and per-force unit labels; invalid section depth triggers Fail-Closed BLOCKED.]

== 五個單一數據源實算例題 · Five Single-Source Worked Examples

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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Support / Section]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[simply-supported · rectangular]], [#text(size: 7.3pt, fill: luma(85))[Spans: \[6, 6\] m]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Beam b\_w × h]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[300 mm × 600 mm]], [#text(size: 7.3pt, fill: luma(85))[Cover c = 30 mm]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Materials f\_cu / f\_y]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[C35 (35 MPa) / Grade 500B]], [#text(size: 7.3pt, fill: luma(85))[Link Grade 500B (f\_yv=500)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Bars φ / Link φ\_v]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[T25 / φ\_v = 10 mm]], [#text(size: 7.3pt, fill: luma(85))[Self-weight: ON]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Unfactored Loads]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[g\_k,extra = 16 kN/m, q\_k = 12 kN/m]], [#text(size: 7.3pt, fill: luma(85))[DIL 2011 App. A: 24.5 kN/m³]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Effective Depth & Section]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Effective depth, d]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[600 − 30 − 10 − 25/2]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[547.5 mm]]], [#text(size: 7.3pt, fill: luma(85))[Cl. 1.5 / 4.2.4.1]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Loading & Design Forces]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Self-weight, w\_sw]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[24.5 × A\_sw = 4.410 kN/m]], [#text(size: 7.3pt, fill: luma(85))[DIL 2011 App. A]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[ULS UDL (LC1), w\_d]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[1.4(20.410) + 1.6(12.00) = 47.774 kN/m]], [#text(size: 7.3pt, fill: luma(85))[Table 2.1]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Max Sagging, M+]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[214.98 kN·m]], [#text(size: 7.3pt, fill: luma(85))[Gov: LC1]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Max Hogging, M−]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.00 kN·m]], [#text(size: 7.3pt, fill: luma(85))[Gov: LC1]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Design Moment, M\_gov]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[214.98 kN·m]]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Max Shear, V\_max]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[143.32 kN]]], [#text(size: 7.3pt, fill: luma(85))[Gov: LC1]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Design for Bending Moment (CH4)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[K = M / (b d² f\_cu)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[214.98×10⁶ / (300 × 547.5² × 35)]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.0683]], [#text(size: 7.3pt, fill: luma(85))[K' = 0.156 (Singly reinforced)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Lever arm, z]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[min(d\[0.5+√(0.25−K/0.9)\], 0.95d) = 502.2 mm]], [#text(size: 7.3pt, fill: luma(85))[x = 100.7 mm (α\_z=0.45)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Tension steel, A\_s,req]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[214.98×10⁶ / (0.87 × 500 × 502.2) = 984.1 mm²]], [#text(size: 7.3pt, fill: luma(85))[A\_s,min = 234.0 mm²]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Provided A\_s,prov]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[3T25 = 1472.6 mm²]]], [#text(size: 7.3pt, fill: luma(85))[100A\_s/bh = 0.82%]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Exact capacity, M\_u]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[307.30 kN·m]]], [#text(size: 7.3pt, fill: luma(85))[0.45 f\_cu block (no carriers)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Design for Shear at Support (Table 6.3)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Critical shear, V\_crit]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[114.66 kN]], [#text(size: 7.3pt, fill: luma(85))[at d from support face]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Shear stress, v]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[114.66×10³ / (300 × 547.5) = 0.698 MPa]], [#text(size: 7.3pt, fill: luma(85))[v\_max = min(0.8√f\_cu, 7.0) = 4.73 MPa]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[100A\_s/(b\_v d) & (400/d)^¼]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.90% (≤ 3.0) ; (400/547.5)^¼ → 1.000]], [#text(size: 7.3pt, fill: luma(85))[(f\_cu/25)^⅓ = (35/25)^⅓]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Concrete shear, v\_c]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.79×(0.90)^⅓×1.00/1.25×(35/25)^⅓ = 0.682 MPa]], [#text(size: 7.3pt, fill: luma(85))[v\_c + 0.4 = 1.082 MPa (Table 6.3)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Req. A\_sv / s\_v]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.276 mm²/mm]], [#text(size: 7.3pt, fill: luma(85))[max s\_v ≤ 0.75d = 411 mm]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Links provided]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[T10-300 (2L) (500B)]]], [#text(size: 7.3pt, fill: luma(85))[Status: MIN\_LINKS]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Check Deflection by Span-to-depth Ratio]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Basic L/d (Table 7.3)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[20.0]], [#text(size: 7.3pt, fill: luma(85))[m\_l = 1.000 (Cl. 7.3.4.3)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Service stress, f\_s]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[⅔ f\_y (A\_s,req / A\_s,prov) = 222.8 MPa]], [#text(size: 7.3pt, fill: luma(85))[m\_t = 1.194 (Table 7.4), m\_c = 1.075]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Allowable L/d]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[20.0 × 1.000 × 1.194 × 1.075 = 25.68]], [#text(size: 7.3pt, fill: luma(85))[Table 7.3–7.5]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Actual L/d vs Allow.]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[10.96 vs 25.68]]], [#text(size: 7.3pt, fill: luma(85))[(Deflection ok)]],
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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Support / Section]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[continuous · t-beam]], [#text(size: 7.3pt, fill: luma(85))[Spans: \[6.5, 8.5, 6.5\] m]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Beam b\_w × h]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[350 mm × 700 mm]], [#text(size: 7.3pt, fill: luma(85))[Cover c = 35 mm]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Materials f\_cu / f\_y]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[C45 (45 MPa) / Grade 500B]], [#text(size: 7.3pt, fill: luma(85))[Link Grade 500B (f\_yv=500)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Bars φ / Link φ\_v]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[T25 / φ\_v = 10 mm]], [#text(size: 7.3pt, fill: luma(85))[Self-weight: ON]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Unfactored Loads]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[g\_k,extra = 22 kN/m, q\_k = 20 kN/m]], [#text(size: 7.3pt, fill: luma(85))[DIL 2011 App. A: 24.5 kN/m³]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Effective Depth & Section]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Effective depth, d]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[700 − 35 − 10 − 25/2]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[642.5 mm]]], [#text(size: 7.3pt, fill: luma(85))[Cl. 1.5 / 4.2.4.1]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Eff. flange width, b\_eff]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[2500 mm]]], [#text(size: 7.3pt, fill: luma(85))[Cl. 5.2.1.2 Eq. 5.1–5.3]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Loading & Design Forces]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Self-weight, w\_sw]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[24.5 × A\_sw = 13.904 kN/m]], [#text(size: 7.3pt, fill: luma(85))[DIL 2011 App. A]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[ULS UDL (LC1), w\_d]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[1.4(35.904) + 1.6(20.00) = 82.265 kN/m]], [#text(size: 7.3pt, fill: luma(85))[Table 2.1]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Max Sagging, M+]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[555.65 kN·m]], [#text(size: 7.3pt, fill: luma(85))[Gov: LC3]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Max Hogging, M−]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[-527.01 kN·m]], [#text(size: 7.3pt, fill: luma(85))[Gov: LC4]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Design Moment, M\_gov]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[555.65 kN·m]]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Max Shear, V\_max]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[420.80 kN]]], [#text(size: 7.3pt, fill: luma(85))[Gov: LC4]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Design for Bending Moment (CH4)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[K = M / (b d² f\_cu)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[527.01×10⁶ / (350 × 642.5² × 45)]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.0811]], [#text(size: 7.3pt, fill: luma(85))[K' = 0.156 (Singly reinforced)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Lever arm, z]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[min(d\[0.5+√(0.25−K/0.9)\], 0.95d) = 578.2 mm]], [#text(size: 7.3pt, fill: luma(85))[x = 142.9 mm (α\_z=0.45)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Tension steel, A\_s,req]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[527.01×10⁶ / (0.87 × 500 × 578.2) = 2095.3 mm²]], [#text(size: 7.3pt, fill: luma(85))[A\_s,min = 644.7 mm²]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Provided A\_s,prov]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[5T25 = 2454.4 mm²]]], [#text(size: 7.3pt, fill: luma(85))[100A\_s/bh = 1.00%]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Exact capacity, M\_u]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[605.55 kN·m]]], [#text(size: 7.3pt, fill: luma(85))[0.45 f\_cu block (no carriers)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Design for Shear at Support (Table 6.3)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Critical shear, V\_crit]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[362.53 kN]], [#text(size: 7.3pt, fill: luma(85))[at d from support face]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Shear stress, v]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[362.53×10³ / (350 × 642.5) = 1.612 MPa]], [#text(size: 7.3pt, fill: luma(85))[v\_max = min(0.8√f\_cu, 7.0) = 5.37 MPa]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[100A\_s/(b\_v d) & (400/d)^¼]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[1.09% (≤ 3.0) ; (400/642.5)^¼ → 1.000]], [#text(size: 7.3pt, fill: luma(85))[(f\_cu/25)^⅓ = (45/25)^⅓]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Concrete shear, v\_c]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.79×(1.09)^⅓×1.00/1.25×(45/25)^⅓ = 0.791 MPa]], [#text(size: 7.3pt, fill: luma(85))[v\_c + 0.4 = 1.192 MPa (Table 6.3)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Req. A\_sv / s\_v]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.660 mm²/mm]], [#text(size: 7.3pt, fill: luma(85))[max s\_v ≤ 0.75d = 482 mm]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Links provided]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[T10-225 (2L) (500B)]]], [#text(size: 7.3pt, fill: luma(85))[Status: DESIGN\_LINKS]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Check Deflection by Span-to-depth Ratio]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Basic L/d (Table 7.3)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[21.0]], [#text(size: 7.3pt, fill: luma(85))[m\_l = 1.000 (Cl. 7.3.4.3)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Service stress, f\_s]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[⅔ f\_y (A\_s,req / A\_s,prov) = 315.8 MPa]], [#text(size: 7.3pt, fill: luma(85))[m\_t = 1.484 (Table 7.4), m\_c = 1.013]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Allowable L/d]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[21.0 × 1.000 × 1.484 × 1.013 = 31.56]], [#text(size: 7.3pt, fill: luma(85))[Table 7.3–7.5]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Actual L/d vs Allow.]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[13.23 vs 31.56]]], [#text(size: 7.3pt, fill: luma(85))[(Deflection ok)]],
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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Support / Section]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[cantilever · l-beam]], [#text(size: 7.3pt, fill: luma(85))[Spans: \[2.8, 2.8\] m]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Beam b\_w × h]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[250 mm × 500 mm]], [#text(size: 7.3pt, fill: luma(85))[Cover c = 35 mm]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Materials f\_cu / f\_y]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[C40 (40 MPa) / Grade 500B]], [#text(size: 7.3pt, fill: luma(85))[Link Grade 500B (f\_yv=500)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Bars φ / Link φ\_v]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[T20 / φ\_v = 10 mm]], [#text(size: 7.3pt, fill: luma(85))[Self-weight: ON]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Unfactored Loads]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[g\_k,extra = 12 kN/m, q\_k = 9 kN/m]], [#text(size: 7.3pt, fill: luma(85))[DIL 2011 App. A: 24.5 kN/m³]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Effective Depth & Section]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Effective depth, d]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[500 − 35 − 10 − 20/2]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[445.0 mm]]], [#text(size: 7.3pt, fill: luma(85))[Cl. 1.5 / 4.2.4.1]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Eff. flange width, b\_eff]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[350 mm]]], [#text(size: 7.3pt, fill: luma(85))[Cl. 5.2.1.2 Eq. 5.1–5.3]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Loading & Design Forces]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Self-weight, w\_sw]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[24.5 × A\_sw = 3.430 kN/m]], [#text(size: 7.3pt, fill: luma(85))[DIL 2011 App. A]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[ULS UDL (LC1), w\_d]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[1.4(15.430) + 1.6(9.00) = 36.002 kN/m]], [#text(size: 7.3pt, fill: luma(85))[Table 2.1]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Max Sagging, M+]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.00 kN·m]], [#text(size: 7.3pt, fill: luma(85))[Gov: LC1]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Max Hogging, M−]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[-244.73 kN·m]], [#text(size: 7.3pt, fill: luma(85))[Gov: LC1]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Design Moment, M\_gov]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[244.73 kN·m]]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Max Shear, V\_max]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[137.81 kN]]], [#text(size: 7.3pt, fill: luma(85))[Gov: LC1]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Design for Bending Moment (CH4)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[K = M / (b d² f\_cu)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[244.73×10⁶ / (250 × 445.0² × 40)]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.1236]], [#text(size: 7.3pt, fill: luma(85))[K' = 0.156 (Singly reinforced)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Lever arm, z]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[min(d\[0.5+√(0.25−K/0.9)\], 0.95d) = 371.9 mm]], [#text(size: 7.3pt, fill: luma(85))[x = 162.5 mm (α\_z=0.45)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Tension steel, A\_s,req]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[244.73×10⁶ / (0.87 × 500 × 371.9) = 1512.8 mm²]], [#text(size: 7.3pt, fill: luma(85))[A\_s,min = 250.0 mm²]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Provided A\_s,prov]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[5T20 = 1570.8 mm²]]], [#text(size: 7.3pt, fill: luma(85))[100A\_s/bh = 1.26%]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Exact capacity, M\_u]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[252.19 kN·m]]], [#text(size: 7.3pt, fill: luma(85))[0.45 f\_cu block (no carriers)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Design for Shear at Support (Table 6.3)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Critical shear, V\_crit]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[121.00 kN]], [#text(size: 7.3pt, fill: luma(85))[at d from support face]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Shear stress, v]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[121.00×10³ / (250 × 445.0) = 1.088 MPa]], [#text(size: 7.3pt, fill: luma(85))[v\_max = min(0.8√f\_cu, 7.0) = 5.06 MPa]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[100A\_s/(b\_v d) & (400/d)^¼]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[1.41% (≤ 3.0) ; (400/445.0)^¼ → 1.000]], [#text(size: 7.3pt, fill: luma(85))[(f\_cu/25)^⅓ = (40/25)^⅓]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Concrete shear, v\_c]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.79×(1.41)^⅓×1.00/1.25×(40/25)^⅓ = 0.829 MPa]], [#text(size: 7.3pt, fill: luma(85))[v\_c + 0.4 = 1.229 MPa (Table 6.3)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Req. A\_sv / s\_v]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.230 mm²/mm]], [#text(size: 7.3pt, fill: luma(85))[max s\_v ≤ 0.75d = 334 mm]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Links provided]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[T10-300 (2L) (500B)]]], [#text(size: 7.3pt, fill: luma(85))[Status: MIN\_LINKS]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Check Deflection by Span-to-depth Ratio]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Basic L/d (Table 7.3)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[6.4]], [#text(size: 7.3pt, fill: luma(85))[m\_l = 1.000 (Cl. 7.3.4.3)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Service stress, f\_s]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[⅔ f\_y (A\_s,req / A\_s,prov) = 321.0 MPa]], [#text(size: 7.3pt, fill: luma(85))[m\_t = 0.772 (Table 7.4), m\_c = 1.107]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Allowable L/d]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[6.4 × 1.000 × 0.772 × 1.107 = 5.46]], [#text(size: 7.3pt, fill: luma(85))[Table 7.3–7.5]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Actual L/d vs Allow.]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[6.29 vs 5.46]]], [#text(size: 7.3pt, fill: luma(85))[(FAIL — increase depth / steel)]],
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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Support / Section]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[simply-supported · rectangular]], [#text(size: 7.3pt, fill: luma(85))[Spans: \[7, 7\] m]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Beam b\_w × h]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[350 mm × 650 mm]], [#text(size: 7.3pt, fill: luma(85))[Cover c = 40 mm]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Materials f\_cu / f\_y]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[C80 (80 MPa) / Grade 500C]], [#text(size: 7.3pt, fill: luma(85))[Link Grade 500B (f\_yv=500)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Bars φ / Link φ\_v]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[T32 / φ\_v = 12 mm]], [#text(size: 7.3pt, fill: luma(85))[Self-weight: ON]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Unfactored Loads]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[g\_k,extra = 55 kN/m, q\_k = 45 kN/m]], [#text(size: 7.3pt, fill: luma(85))[DIL 2011 App. A: 24.5 kN/m³]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Effective Depth & Section]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Effective depth, d]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[650 − 40 − 12 − 32/2]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[582.0 mm]]], [#text(size: 7.3pt, fill: luma(85))[Cl. 1.5 / 4.2.4.1]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Loading & Design Forces]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Self-weight, w\_sw]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[24.5 × A\_sw = 5.574 kN/m]], [#text(size: 7.3pt, fill: luma(85))[DIL 2011 App. A]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[ULS UDL (LC1), w\_d]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[1.4(60.574) + 1.6(45.00) = 156.803 kN/m]], [#text(size: 7.3pt, fill: luma(85))[Table 2.1]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Max Sagging, M+]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[798.98 kN·m]], [#text(size: 7.3pt, fill: luma(85))[Gov: LC1]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Max Hogging, M−]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[-1179.35 kN·m]], [#text(size: 7.3pt, fill: luma(85))[Gov: LC1]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Design Moment, M\_gov]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[1179.35 kN·m]]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Max Shear, V\_max]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[874.06 kN]]], [#text(size: 7.3pt, fill: luma(85))[Gov: LC1]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Design for Bending Moment (CH4)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[K = M / (b d² f\_cu)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[1179.35×10⁶ / (350 × 582.0² × 80)]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.1243]], [#text(size: 7.3pt, fill: luma(85))[K' = 0.094 (Doubly reinforced — A'\_s req'd)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Lever arm, z]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[min(d\[0.5+√(0.25−K/0.9)\], 0.95d) = 513.0 mm]], [#text(size: 7.3pt, fill: luma(85))[x = 191.5 mm (α\_z=0.36)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Tension steel, A\_s,req]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[1179.35×10⁶ / (0.87 × 500 × 513.0) = 5273.4 mm²]], [#text(size: 7.3pt, fill: luma(85))[A\_s,min = 439.3 mm²]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Provided A\_s,prov]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[7T32 = 5629.7 mm²]]], [#text(size: 7.3pt, fill: luma(85))[100A\_s/bh = 2.47%]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Comp. steel, A'\_s,req]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[1278.6 mm² (Prov: 3T25 = 1472.6 mm²)]], [#text(size: 7.3pt, fill: luma(85))[Eq. 6.13–6.16]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Exact capacity, M\_u]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[1218.22 kN·m]]], [#text(size: 7.3pt, fill: luma(85))[0.45 f\_cu + strain-compat. f\_sc]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Design for Shear at Support (Table 6.3)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Critical shear, V\_crit]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[779.72 kN]], [#text(size: 7.3pt, fill: luma(85))[at d from support face]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Shear stress, v]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[779.72×10³ / (350 × 582.0) = 3.828 MPa]], [#text(size: 7.3pt, fill: luma(85))[v\_max = min(0.8√f\_cu, 7.0) = 7.00 MPa]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[100A\_s/(b\_v d) & (400/d)^¼]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[2.76% (≤ 3.0) ; (400/582.0)^¼ → 1.000]], [#text(size: 7.3pt, fill: luma(85))[(f\_cu/25)^⅓ = (80/25)^⅓]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Concrete shear, v\_c]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.79×(2.76)^⅓×1.00/1.25×(80/25)^⅓ = 1.307 MPa]], [#text(size: 7.3pt, fill: luma(85))[v\_c + 0.4 = 1.707 MPa (Table 6.3)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Req. A\_sv / s\_v]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[2.028 mm²/mm]], [#text(size: 7.3pt, fill: luma(85))[max s\_v ≤ 0.75d = 436 mm]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Links provided]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[T12-100 (2L) (500B)]]], [#text(size: 7.3pt, fill: luma(85))[Status: DESIGN\_LINKS]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Check Deflection by Span-to-depth Ratio]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Basic L/d (Table 7.3)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[26.0]], [#text(size: 7.3pt, fill: luma(85))[m\_l = 1.000 (Cl. 7.3.4.3)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Service stress, f\_s]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[⅔ f\_y (A\_s,req / A\_s,prov) = 292.1 MPa]], [#text(size: 7.3pt, fill: luma(85))[m\_t = 0.752 (Table 7.4), m\_c = 1.138]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Allowable L/d]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[26.0 × 1.000 × 0.752 × 1.138 = 22.25]], [#text(size: 7.3pt, fill: luma(85))[Table 7.3–7.5]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Actual L/d vs Allow.]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[12.03 vs 22.25]]], [#text(size: 7.3pt, fill: luma(85))[(Deflection ok)]],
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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Support / Section]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[simply-supported · rectangular]], [#text(size: 7.3pt, fill: luma(85))[Spans: \[5, 5\] m]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Beam b\_w × h]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[300 mm × 750 mm]], [#text(size: 7.3pt, fill: luma(85))[Cover c = 35 mm]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Materials f\_cu / f\_y]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[C40 (40 MPa) / Grade 500B]], [#text(size: 7.3pt, fill: luma(85))[Link Grade 500B (f\_yv=500)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Bars φ / Link φ\_v]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[T32 / φ\_v = 10 mm]], [#text(size: 7.3pt, fill: luma(85))[Self-weight: ON]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Unfactored Loads]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[g\_k,extra = 18 kN/m, q\_k = 12 kN/m]], [#text(size: 7.3pt, fill: luma(85))[DIL 2011 App. A: 24.5 kN/m³]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Effective Depth & Section]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Effective depth, d]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[750 − 35 − 10 − 32/2]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[689.0 mm]]], [#text(size: 7.3pt, fill: luma(85))[Cl. 1.5 / 4.2.4.1]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Loading & Design Forces]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Self-weight, w\_sw]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[24.5 × A\_sw = 5.513 kN/m]], [#text(size: 7.3pt, fill: luma(85))[DIL 2011 App. A]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[ULS UDL (LC1), w\_d]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[1.4(23.512) + 1.6(12.00) = 52.117 kN/m]], [#text(size: 7.3pt, fill: luma(85))[Table 2.1]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Max Sagging, M+]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[603.01 kN·m]], [#text(size: 7.3pt, fill: luma(85))[Gov: LC1]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Max Hogging, M−]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.00 kN·m]], [#text(size: 7.3pt, fill: luma(85))[Gov: LC1]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Design Moment, M\_gov]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[603.01 kN·m]]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Max Shear, V\_max]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[441.09 kN]]], [#text(size: 7.3pt, fill: luma(85))[Gov: LC1]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Design for Bending Moment (CH4)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[K = M / (b d² f\_cu)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[603.01×10⁶ / (300 × 689.0² × 40)]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.1059]], [#text(size: 7.3pt, fill: luma(85))[K' = 0.156 (Singly reinforced)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Lever arm, z]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[min(d\[0.5+√(0.25−K/0.9)\], 0.95d) = 595.2 mm]], [#text(size: 7.3pt, fill: luma(85))[x = 208.5 mm (α\_z=0.45)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Tension steel, A\_s,req]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[603.01×10⁶ / (0.87 × 500 × 595.2) = 2329.0 mm²]], [#text(size: 7.3pt, fill: luma(85))[A\_s,min = 292.5 mm²]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Provided A\_s,prov]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[3T32 = 2412.7 mm²]]], [#text(size: 7.3pt, fill: luma(85))[100A\_s/bh = 1.07%]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Exact capacity, M\_u]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[621.14 kN·m]]], [#text(size: 7.3pt, fill: luma(85))[0.45 f\_cu block (no carriers)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Design for Shear at Support (Table 6.3)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Critical shear, V\_crit]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[402.01 kN]], [#text(size: 7.3pt, fill: luma(85))[at d from support face]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Shear stress, v]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[402.01×10³ / (300 × 689.0) = 1.945 MPa]], [#text(size: 7.3pt, fill: luma(85))[v\_max = min(0.8√f\_cu, 7.0) = 5.06 MPa]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[100A\_s/(b\_v d) & (400/d)^¼]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[1.17% (≤ 3.0) ; (400/689.0)^¼ → 1.000]], [#text(size: 7.3pt, fill: luma(85))[(f\_cu/25)^⅓ = (40/25)^⅓]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Concrete shear, v\_c]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.79×(1.17)^⅓×1.00/1.25×(40/25)^⅓ = 0.778 MPa]], [#text(size: 7.3pt, fill: luma(85))[v\_c + 0.4 = 1.178 MPa (Table 6.3)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Req. A\_sv / s\_v]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.804 mm²/mm]], [#text(size: 7.3pt, fill: luma(85))[max s\_v ≤ 0.75d = 517 mm]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Links provided]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[T10-175 (2L) (500B)]]], [#text(size: 7.3pt, fill: luma(85))[Status: DESIGN\_LINKS]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Check Deflection by Span-to-depth Ratio]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Basic L/d (Table 7.3)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[20.0]], [#text(size: 7.3pt, fill: luma(85))[m\_l = 1.000 (Cl. 7.3.4.3)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Service stress, f\_s]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[⅔ f\_y (A\_s,req / A\_s,prov) = 321.8 MPa]], [#text(size: 7.3pt, fill: luma(85))[m\_t = 0.802 (Table 7.4), m\_c = 1.061]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Allowable L/d]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[20.0 × 1.000 × 0.802 × 1.061 = 17.02]], [#text(size: 7.3pt, fill: luma(85))[Table 7.3–7.5]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Actual L/d vs Allow.]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[7.26 vs 17.02]]], [#text(size: 7.3pt, fill: luma(85))[(Deflection ok)]],
)
  ]
  #v(0.18em)
  #block(breakable: false, width: 100%, inset: 4.5pt, radius: 2.5pt, fill: rgb("#fffbeb"), stroke: 0.4pt + rgb("#f59e0b"))[#text(size: 7.5pt, fill: rgb("#92400e"))[*參考手算註解 · Engineering Note:* v0.17.0 求解器已改用嚴格 0.45 f\_cu 矩形應力塊平衡計算 M\_u = 621.14 kN·m，並依 IVE CH4 §4.2.3(a) 排除單筋梁頂部架立筋（2T16），與手算平衡法完全一致。]]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* R\_L, R\_R, ΔV at x=1.50 m, M(1.50 m) (`P_d = 1.4(180)+1.6(120) = 444 kN; R_L = w_d L/2 + P_d(L-a)/L` · Simply supported beam with UDL + eccentric point load at a = 1.50 m)]
]
#v(0.35em)

= 柱模組使用指南、端部條件 1–4 詳解與 5 個實算例子 · Column Workspace, End Conditions 1–4 & Examples (CL1–CL5)

支援矩形及圓形（含螺旋箍筋 Cl. 6.2.1.4(e)(iii) Eq. 6.58a）鋼筋混凝土柱，具備多工況雙向偏心 N–Mx–My 3D 極限破壞曲面及同截面帶符號抗剪檢核（Eq. 6.22）。側欄內置端部支承條件 1–4 對照卡（Condition 1 剛接 Fixed、Condition 2 半剛接 Semi-rigid、Condition 3 鉸支 Pinned、Condition 4 自由端 Free End — 僅限無支撐柱頂 Unbraced Top，且兩端不得同為 3/4；Braced vs Unbraced 明確區分是否具側向滾支／側移自由度）。

#text(fill: luma(70))[Supports rectangular and circular (including helical links per Cl. 6.2.1.4(e)(iii) Eq. 6.58a) RC columns with multi-case biaxial N–Mx–My 3D failure surfaces and same-section signed shear checks (Eq. 6.22). Includes the interactive End Conditions 1–4 guide (Fixed / Semi-rigid / Pinned / Free End) and Braced vs Unbraced Table 6.11–6.12 fail-closed guards.]

== 柱端部支承條件 1–4 與側移（Braced / Unbraced）對照表 · End Conditions 1–4 Reference

#table(
  columns: (14%, 24%, 31%, 31%),
  inset: 5.5pt,
  stroke: 0.5pt + luma(185),
  fill: (_, y) => if y == 0 { rgb("#e2e8f0") } else if calc.odd(y) { rgb("#f8fafc") } else { white },
  [*條件 · Cond.*], [*支承類型 · Support*], [*繁體中文工程含義（CoP Cl. 6.2.1.1(e)）*], [*English Meaning (Tables 6.11–6.12)*],
  [*Condition 1*], [剛接 Fixed], [柱端與剛度至少相等的梁或基礎整體澆築，轉動完全受約束。], [Monolithic connection to beams/base of at least equal stiffness (full rotational restraint).],
  [*Condition 2*], [半剛接 Semi-rigid], [柱端與較淺梁整體連接，提供部分轉動約束。], [Monolithic connection to shallower beams providing partial rotational restraint.],
  [*Condition 3*], [鉸支 Pinned], [名義鉸接支座，可自由轉動但水平位移受約束（僅傳軸力與剪力）。], [Nominal pin allowing rotation with negligible moment restraint.],
  [*Condition 4*], [自由端 Free End], [僅適用於*無支撐柱頂（Unbraced Top）*之自由懸臂端（如 CL5，`β = 2.20`）；若於有支撐柱或底端選用則觸發 Fail-Closed 封鎖。], [Free cantilever top in *Unbraced* columns only (e.g., CL5 `β = 2.20`); blocked fail-closed in braced frames or at column base.],
)
#v(0.4em)
== 五個單一數據源實算例題 · Five Single-Source Worked Examples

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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Section / Shape]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[rectangular 500×500 mm]], [#text(size: 7.3pt, fill: luma(85))[A\_c = 250000 mm²]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Clear height, L\_0]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[3.15 m (braced)]], [#text(size: 7.3pt, fill: luma(85))[End X: 1/1, Y: 1/1]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Concrete / Rebar]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[C45 · 8T25]], [#text(size: 7.3pt, fill: luma(85))[A\_sc = 3927 mm² (ρ = 1.57%)]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Effective Height & Slenderness (CH6)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Eff. height factor, β]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[β\_x = 0.75, β\_y = 0.75]], [#text(size: 7.3pt, fill: luma(85))[Table 6.11–6.12]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Eff. height, l\_e = β l\_0]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[l\_e,x = 0.75×3.15 = 2.362 m ; l\_e,y = 2.362 m]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Slenderness l\_e / h]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[x: 4.72, y: 4.72]]], [#text(size: 7.3pt, fill: luma(85))[Limit 15 (SHORT)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Add. moment M\_add]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[M\_add,x = 0.0, M\_add,y = 0.0 kN·m]], [#text(size: 7.3pt, fill: luma(85))[K\_x = 1.000]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Governing Biaxial Capacity & Shear]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Governing (LC3)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[N = 1350.0 kN, M\_dx = 265.0, M\_dy = 55.0 kN·m]], [#text(size: 7.3pt, fill: luma(85))[N+ = compression]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[DCR (Numerical Model)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[55.3%]]], [#text(size: 7.3pt, fill: luma(85))[Cl. 6.2.1.4(a) strain compat.]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[DCR (Simplified Method)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[61.1%]], [#text(size: 7.3pt, fill: luma(85))[Table 6.14 / Eq. 6.57–6.58]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Axial ratio / Shear]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[N/(f\_cu A\_c) = 0.320 · Shear: PASS]]], [#text(size: 7.3pt, fill: luma(85))[l\_cr = 1000 mm]],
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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Section / Shape]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[rectangular 400×400 mm]], [#text(size: 7.3pt, fill: luma(85))[A\_c = 160000 mm²]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Clear height, L\_0]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[7.5 m (braced)]], [#text(size: 7.3pt, fill: luma(85))[End X: 2/2, Y: 2/2]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Concrete / Rebar]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[C45 · 8T25]], [#text(size: 7.3pt, fill: luma(85))[A\_sc = 3927 mm² (ρ = 2.45%)]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Effective Height & Slenderness (CH6)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Eff. height factor, β]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[β\_x = 0.85, β\_y = 0.85]], [#text(size: 7.3pt, fill: luma(85))[Table 6.11–6.12]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Eff. height, l\_e = β l\_0]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[l\_e,x = 0.85×7.5 = 6.375 m ; l\_e,y = 6.375 m]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Slenderness l\_e / h]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[x: 15.94, y: 15.94]]], [#text(size: 7.3pt, fill: luma(85))[Limit 15 (SLENDER)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Add. moment M\_add]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[M\_add,x = 85.3, M\_add,y = 85.3 kN·m]], [#text(size: 7.3pt, fill: luma(85))[K\_x = 0.907]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Governing Biaxial Capacity & Shear]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Governing (LC1)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[N = 1850.0 kN, M\_dx = 172.3, M\_dy = 139.3 kN·m]], [#text(size: 7.3pt, fill: luma(85))[N+ = compression]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[DCR (Numerical Model)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[81.5%]]], [#text(size: 7.3pt, fill: luma(85))[Cl. 6.2.1.4(a) strain compat.]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[DCR (Simplified Method)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[84.7%]], [#text(size: 7.3pt, fill: luma(85))[Table 6.14 / Eq. 6.57–6.58]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Axial ratio / Shear]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[N/(f\_cu A\_c) = 0.257 · Shear: PASS]]], [#text(size: 7.3pt, fill: luma(85))[l\_cr = 1250 mm]],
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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Section / Shape]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[rectangular 600×800 mm]], [#text(size: 7.3pt, fill: luma(85))[A\_c = 480000 mm²]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Clear height, L\_0]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[3.5 m (braced)]], [#text(size: 7.3pt, fill: luma(85))[End X: 1/1, Y: 1/1]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Concrete / Rebar]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[C80 · 4T40 + 10T32]], [#text(size: 7.3pt, fill: luma(85))[A\_sc = 13069 mm² (ρ = 2.72%)]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Effective Height & Slenderness (CH6)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Eff. height factor, β]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[β\_x = 0.75, β\_y = 0.75]], [#text(size: 7.3pt, fill: luma(85))[Table 6.11–6.12]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Eff. height, l\_e = β l\_0]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[l\_e,x = 0.75×3.5 = 2.625 m ; l\_e,y = 2.625 m]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Slenderness l\_e / h]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[x: 3.28, y: 4.38]]], [#text(size: 7.3pt, fill: luma(85))[Limit 15 (SHORT)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Add. moment M\_add]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[M\_add,x = 0.0, M\_add,y = 0.0 kN·m]], [#text(size: 7.3pt, fill: luma(85))[K\_x = 1.000]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Governing Biaxial Capacity & Shear]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Governing (LC2)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[N = 11800.0 kN, M\_dx = 1180.0, M\_dy = 760.0 kN·m]], [#text(size: 7.3pt, fill: luma(85))[N+ = compression]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[DCR (Numerical Model)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[70.0%]]], [#text(size: 7.3pt, fill: luma(85))[Cl. 6.2.1.4(a) strain compat.]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[DCR (Simplified Method)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[75.3%]], [#text(size: 7.3pt, fill: luma(85))[Table 6.14 / Eq. 6.57–6.58]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Axial ratio / Shear]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[N/(f\_cu A\_c) = 0.422 · Shear: PASS]]], [#text(size: 7.3pt, fill: luma(85))[l\_cr = 1600 mm]],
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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Section / Shape]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[circular Ø600 mm]], [#text(size: 7.3pt, fill: luma(85))[A\_c = 282743 mm²]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Clear height, L\_0]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[4.2 m (braced)]], [#text(size: 7.3pt, fill: luma(85))[End X: 1/1, Y: 1/1]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Concrete / Rebar]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[C50 · 12T25]], [#text(size: 7.3pt, fill: luma(85))[A\_sc = 5890 mm² (ρ = 2.08%)]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Effective Height & Slenderness (CH6)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Eff. height factor, β]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[β\_x = 0.75, β\_y = 0.75]], [#text(size: 7.3pt, fill: luma(85))[Table 6.11–6.12]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Eff. height, l\_e = β l\_0]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[l\_e,x = 0.75×4.2 = 3.150 m ; l\_e,y = 3.150 m]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Slenderness l\_e / h]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[x: 5.25, y: 5.25]]], [#text(size: 7.3pt, fill: luma(85))[Limit 15 (SHORT)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Add. moment M\_add]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[M\_add,x = 0.0, M\_add,y = 0.0 kN·m]], [#text(size: 7.3pt, fill: luma(85))[K\_x = 1.000]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Governing Biaxial Capacity & Shear]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Governing (LC3)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[N = 1100.0 kN, M\_dx = 380.0, M\_dy = -195.0 kN·m]], [#text(size: 7.3pt, fill: luma(85))[N+ = compression]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[DCR (Numerical Model)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[65.8%]]], [#text(size: 7.3pt, fill: luma(85))[Cl. 6.2.1.4(a) strain compat.]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[DCR (Simplified Method)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[65.8%]], [#text(size: 7.3pt, fill: luma(85))[Directional numerical check]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Axial ratio / Shear]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[N/(f\_cu A\_c) = 0.340 · Shear: WARN]]], [#text(size: 7.3pt, fill: luma(85))[l\_cr = 1200 mm]],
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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Section / Shape]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[rectangular 500×500 mm]], [#text(size: 7.3pt, fill: luma(85))[A\_c = 250000 mm²]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Clear height, L\_0]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[4.2 m (unbraced)]], [#text(size: 7.3pt, fill: luma(85))[End X: 4/1, Y: 4/1]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Concrete / Rebar]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[C45 · 8T25]], [#text(size: 7.3pt, fill: luma(85))[A\_sc = 3927 mm² (ρ = 1.57%)]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Effective Height & Slenderness (CH6)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Eff. height factor, β]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[β\_x = 2.20, β\_y = 2.20]], [#text(size: 7.3pt, fill: luma(85))[Table 6.11–6.12]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Eff. height, l\_e = β l\_0]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[l\_e,x = 2.20×4.2 = 9.240 m ; l\_e,y = 9.240 m]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Slenderness l\_e / h]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[x: 18.48, y: 18.48]]], [#text(size: 7.3pt, fill: luma(85))[Limit 10 (SLENDER)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Add. moment M\_add]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[M\_add,x = 102.5, M\_add,y = 102.5 kN·m]], [#text(size: 7.3pt, fill: luma(85))[K\_x = 1.000]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Governing Biaxial Capacity & Shear]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Governing (LC1)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[N = 1200.0 kN, M\_dx = 282.5, M\_dy = 162.5 kN·m]], [#text(size: 7.3pt, fill: luma(85))[N+ = compression]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[DCR (Numerical Model)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[71.9%]]], [#text(size: 7.3pt, fill: luma(85))[Cl. 6.2.1.4(a) strain compat.]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[DCR (Simplified Method)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[84.5%]], [#text(size: 7.3pt, fill: luma(85))[Table 6.14 / Eq. 6.57–6.58]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Axial ratio / Shear]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[N/(f\_cu A\_c) = 0.107 · Shear: PASS]]], [#text(size: 7.3pt, fill: luma(85))[l\_cr = 750 mm]],
)
  ]
  #v(0.18em)
  #block(breakable: false, width: 100%, inset: 4.5pt, radius: 2.5pt, fill: rgb("#fffbeb"), stroke: 0.4pt + rgb("#f59e0b"))[#text(size: 7.5pt, fill: rgb("#92400e"))[*參考手算註解 · Engineering Note:* 三維 N–M\_x–M\_y 為數值應變相容矩形應力塊模型（Fig. 6.1），與 CH6 簡化對稱配筋法（Eq. 6.57–6.58 / Table 6.14）數值可能略有差異。]]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* β=2.20, l\_e=9.24 m, l\_e/h=18.48 \> 10 (Unbraced Slender) (`Table 6.12 (Unbraced Cond. 1 & 4): β=2.2; l_e/h = 2.2×4.2/0.5 = 18.48 > 10` · HK CoP Concrete 2013 Cl. 6.2.1.1(e)(ii) Table 6.12 (end rotational restraint ≠ sway bracing))]
]
#v(0.35em)

= 樓板與轉換板模組指南（含 D2-SLAB-01 三階段抗剪／沖切）及 5 個例子 · Slab & Transfer Plate Workspace (SL1–SL5)

涵蓋五大結構系統：單向板、雙向板（Table 6.5–6.7 九類支承邊界）、無梁平板（Flat Slab）、密肋／井字板（Waffle / Ribbed Slab）及轉換板（Transfer Plate，600–4000 mm 多層鋼筋形心、上下柱雙重沖切與 Cl. 6.9 三維 STM；缺少幾何證據時不享小開孔豁免）。自 v0.16.6–v0.16.8 完成 D2-SLAB-01 三階段修復後，全面落實：(1) 雙向實心板逐邊 Table 6.7 線剪力與獨立 Y 向頂筋檢核、取消 Table 6.3 深度因子暗夾；(2) 密肋／井字板實心頭外緣負彎矩肋抗剪改用實配頂筋與 d\_top、每肋頂筋枝數（waffleTopBarsPerRib）、Cl. 6.1.4.4(g) 嚴格 v \< vc 及 Cl. 6.1.4.4(a) 雙向 1.5d 沖切切入密肋區 NOT\_ASSESSED 守衛；(3) 無梁平板柱周與托板外緣改用普通板頂層深度與實配外緣頂筋（舊檔缺欄 Fail-Closed BLOCKED）、Fig. 6.14 精確矩形周界射線開孔扣減（多孔開孔 NOT\_ASSESSED）、h ≤ 200 mm 需沖切箍筋直接 FAIL、以及 Cl. 6.1.2.5(c) / Cl. 6.1.5.7(c) 鋼筋錨固確認機制。

#text(fill: luma(70))[Covers five structural systems: One-Way, Two-Way (Table 6.5–6.7), Flat Slab, Ribbed/Waffle Slab, and Transfer Plate (600–4000 mm multi-layer steel centroid, dual punching, Cl. 6.9 3D STM, and strict opening-exemption evidence rules). Following D2-SLAB-01 Phases 1–3 (v0.16.6–v0.16.8), the solver enforces: (1) two-way per-edge Table 6.7 linear shear with explicit Y top steel and un-clamped Table 6.3 depth factor; (2) ribbed/waffle solid-head hogging rib shear using provided top steel and d\_top, strict v \< vc (Cl. 6.1.4.4(g)), and Cl. 6.1.4.4(a) NOT\_ASSESSED guard when 1.5d cuts into ribs; (3) flat-slab column and drop-panel outer-edge punching with independent drop-edge top steel (legacy missing-field Fail-Closed BLOCKED), exact Fig. 6.14 rectangular ray opening deduction (multi-opening NOT\_ASSESSED), h \<= 200 mm link prohibition FAIL, and Cl. 6.1.2.5(c)/6.1.5.7(c) anchorage confirmation.]

== 樓板抗剪與沖切輸入核對表（D2-SLAB-01 三階段新規）· Slab Shear & Punching Input Checklist

#table(
  columns: (24%, 38%, 38%),
  inset: 5.5pt,
  stroke: 0.5pt + luma(185),
  fill: (_, y) => if y == 0 { rgb("#e2e8f0") } else if calc.odd(y) { rgb("#f8fafc") } else { white },
  [*板型 · Slab Type*], [*新增必要參數與檢核重點（繁體中文）*], [*Key Inputs & Fail-Closed Guards (English)*],
  [*雙向實心板* #linebreak() Two-Way Solid], [須分別確認 X／Y 方向支座頂筋（`slabYTopBarDia`、`slabYTopBarSpacingMm`），逐邊按 Table 6.7 / Table 6.3 / Table 6.8 檢核，取消 `d` 暗夾與 `500` 暗補。], [Verify both X and Y support top bars (`slabYTopBarDia/SpacingMm`); per-edge Table 6.7 / Table 6.3 / Table 6.8 shear with un-clamped depth factor.],
  [*密肋／井字板* #linebreak() Ribbed / Waffle], [實心頭外緣負彎矩肋抗剪採實配頂筋與 `d_top`（可填 `waffleTopBarsPerRib`）；嚴格 `v < v_c`；雙向井字板 `1.5d` 若切入密肋區即標示 `NOT_ASSESSED`（Cl. 6.1.4.4(a)）。], [Solid-head hogging rib shear uses provided top bars & `d_top` (`waffleTopBarsPerRib`), strict `v < vc`, and Cl. 6.1.4.4(a) `NOT_ASSESSED` if `1.5d` cuts into ribs.],
  [*無梁平板* #linebreak() Flat Slab], [托板外緣須獨立輸入實配外緣頂筋（`dropEdgeTopBarDia/SpacingMm`），舊檔缺欄 Fail-Closed `BLOCKED`；開孔按 Fig. 6.14 精確矩形射線扣減（多孔 `NOT_ASSESSED`）；`h ≤ 200 mm` 需箍筋直接 `FAIL`。], [Independent drop-edge top steel required (legacy missing-field `BLOCKED`); exact Fig. 6.14 rectangular ray opening deduction (multi-opening `NOT_ASSESSED`); `h <= 200 mm` link need `FAIL`.],
  [*轉換板* #linebreak() Transfer Plate], [600–4000 mm 多層配筋形心、上下柱雙重沖切與 Cl. 6.9 3D STM；無足夠幾何證據不享小開孔豁免；維持誠實 `FAIL / BLOCKED / NOT ASSESSED` 範圍標記。], [600–4000 mm multi-layer centroid, dual punching, Cl. 6.9 3D STM; unverified opening exemptions withheld; honest `FAIL / BLOCKED / NOT ASSESSED` verdicts.],
)
#v(0.4em)
== 五個單一數據源實算例題 · Five Single-Source Worked Examples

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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[System / Case]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[one-way (Case case1\_interior)]], [#text(size: 7.3pt, fill: luma(85))[L\_x × L\_y = 4 × 9 m]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Thickness / Cover]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[h = 175 mm, c = 25 mm]], [#text(size: 7.3pt, fill: luma(85))[C35, Grade 500B]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Loads (unfactored)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[Finishes = 1.5 kPa, Q\_k = 3 kPa]], [#text(size: 7.3pt, fill: luma(85))[Self-weight: ON]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Loading (per m width — CH5)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Slab self-weight, g\_sw]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[24.5 × 0.175 = 4.287 kN/m²]], [#text(size: 7.3pt, fill: luma(85))[DIL 2011 App. A]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[ULS load, n\_ULS]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[1.4(5.787) + 1.6(3.00) = 12.902 kN/m²]]], [#text(size: 7.3pt, fill: luma(85))[(SW OFF: 6.900 kN/m²)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Effective Depth & Flexure]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Effective depth, d\_x / d\_y]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[d\_x = 144.0 mm, d\_y = 133.0 mm]], [#text(size: 7.3pt, fill: luma(85))[Outer / inner layer]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Design moment, M\_max]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[25.80 kN·m/m]]], [#text(size: 7.3pt, fill: luma(85))[Gov: 橫向分佈鋼筋 (Y · Cl. 9.3.1.1)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[A\_s,req / A\_s,prov]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[0 / 393 mm²/m]]], [#text(size: 7.3pt, fill: luma(85))[Util = 57.9%]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Shear & Punching Check]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Line shear, v vs v\_c]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[0.179 vs 0.736 MPa]]], [#text(size: 7.3pt, fill: luma(85))[Status: WARN (Table 6.3)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Deflection & Crack Width (SLS)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Basic L/d & f\_s / m\_t]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[Basic = 20.0, f\_s = 191.7 MPa, m\_t = 1.659]], [#text(size: 7.3pt, fill: luma(85))[m\_c = 1.000]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[L/d Actual vs Allow.]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[27.8 vs 33.2]]], [#text(size: 7.3pt, fill: luma(85))[PASS (Table 7.3–7.5)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Crack width, w\_k]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.106 mm]], [#text(size: 7.3pt, fill: luma(85))[Limit 0.3 mm (PASS)]],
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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[System / Case]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[two-way (Case case4\_two\_adj\_disc)]], [#text(size: 7.3pt, fill: luma(85))[L\_x × L\_y = 5 × 6 m]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Thickness / Cover]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[h = 175 mm, c = 25 mm]], [#text(size: 7.3pt, fill: luma(85))[C35, Grade 500B]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Loads (unfactored)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[Finishes = 1.5 kPa, Q\_k = 2.5 kPa]], [#text(size: 7.3pt, fill: luma(85))[Self-weight: ON]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Loading (per m width — CH5)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Slab self-weight, g\_sw]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[24.5 × 0.175 = 4.287 kN/m²]], [#text(size: 7.3pt, fill: luma(85))[DIL 2011 App. A]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[ULS load, n\_ULS]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[1.4(5.787) + 1.6(2.50) = 12.102 kN/m²]]], [#text(size: 7.3pt, fill: luma(85))[(SW OFF: 6.100 kN/m²)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Effective Depth & Flexure]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Effective depth, d\_x / d\_y]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[d\_x = 144.0 mm, d\_y = 133.0 mm]], [#text(size: 7.3pt, fill: luma(85))[Outer / inner layer]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Design moment, M\_max]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[19.06 kN·m/m]]], [#text(size: 7.3pt, fill: luma(85))[Gov: 長向跨中底筋 Msy+ (內層 dy)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[A\_s,req / A\_s,prov]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[187 / 449 mm²/m]]], [#text(size: 7.3pt, fill: luma(85))[Util = 50.7%]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Shear & Punching Check]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Line shear, v vs v\_c]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[0.198 vs 0.736 MPa]]], [#text(size: 7.3pt, fill: luma(85))[Status: WARN (Table 6.3)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Deflection & Crack Width (SLS)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Basic L/d & f\_s / m\_t]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[Basic = 23.0, f\_s = 105.6 MPa, m\_t = 2.000]], [#text(size: 7.3pt, fill: luma(85))[m\_c = 1.000]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[L/d Actual vs Allow.]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[34.7 vs 46.0]]], [#text(size: 7.3pt, fill: luma(85))[PASS (Table 7.3–7.5)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Crack width, w\_k]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.038 mm]], [#text(size: 7.3pt, fill: luma(85))[Limit 0.3 mm (PASS)]],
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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[System / Case]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[one-way (Case case1\_interior)]], [#text(size: 7.3pt, fill: luma(85))[L\_x × L\_y = 2 × 5 m]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Thickness / Cover]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[h = 200 mm, c = 30 mm]], [#text(size: 7.3pt, fill: luma(85))[C40, Grade 500B]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Loads (unfactored)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[Finishes = 2 kPa, Q\_k = 4 kPa]], [#text(size: 7.3pt, fill: luma(85))[Self-weight: ON]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Loading (per m width — CH5)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Slab self-weight, g\_sw]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[24.5 × 0.200 = 4.900 kN/m²]], [#text(size: 7.3pt, fill: luma(85))[DIL 2011 App. A]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[ULS load, n\_ULS]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[1.4(6.900) + 1.6(4.00) = 16.060 kN/m²]]], [#text(size: 7.3pt, fill: luma(85))[(SW OFF: 9.200 kN/m²)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Effective Depth & Flexure]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Effective depth, d\_x / d\_y]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[d\_x = 162.0 mm, d\_y = 149.0 mm]], [#text(size: 7.3pt, fill: luma(85))[Outer / inner layer]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Design moment, M\_max]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[32.12 kN·m/m]]], [#text(size: 7.3pt, fill: luma(85))[Gov: 次方向分佈鋼筋 (Y · ≥20%主筋)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[A\_s,req / A\_s,prov]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[0 / 393 mm²/m]]], [#text(size: 7.3pt, fill: luma(85))[Util = 66.2%]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Shear & Punching Check]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Line shear, v vs v\_c]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[0.196 vs 0.713 MPa]]], [#text(size: 7.3pt, fill: luma(85))[Status: WARN (Table 6.3)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Deflection & Crack Width (SLS)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Basic L/d & f\_s / m\_t]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[Basic = 7.0, f\_s = 209.5 MPa, m\_t = 1.614]], [#text(size: 7.3pt, fill: luma(85))[m\_c = 1.000]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[L/d Actual vs Allow.]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[12.2 vs 11.3]]], [#text(size: 7.3pt, fill: luma(85))[FAIL (Table 7.3–7.5)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Crack width, w\_k]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.123 mm]], [#text(size: 7.3pt, fill: luma(85))[Limit 0.3 mm (PASS)]],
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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[System / Case]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[flat-slab (Case case1\_interior)]], [#text(size: 7.3pt, fill: luma(85))[L\_x × L\_y = 8 × 8 m]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Thickness / Cover]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[h = 275 mm, c = 30 mm]], [#text(size: 7.3pt, fill: luma(85))[C45, Grade 500B]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Loads (unfactored)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[Finishes = 2.5 kPa, Q\_k = 4 kPa]], [#text(size: 7.3pt, fill: luma(85))[Self-weight: ON]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Loading (per m width — CH5)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Slab self-weight, g\_sw]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[24.5 × 0.275 = 6.737 kN/m²]], [#text(size: 7.3pt, fill: luma(85))[DIL 2011 App. A]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[ULS load, n\_ULS]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[1.4(9.238) + 1.6(4.00) = 19.332 kN/m²]]], [#text(size: 7.3pt, fill: luma(85))[(SW OFF: 9.900 kN/m²)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Effective Depth & Flexure]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Effective depth, d\_x / d\_y]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[d\_x = 237.0 mm, d\_y = 221.0 mm]], [#text(size: 7.3pt, fill: luma(85))[Outer / inner layer]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Design moment, M\_max]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[141.56 kN·m/m]]], [#text(size: 7.3pt, fill: luma(85))[Gov: 柱上板帶底部正筋 (42%)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[A\_s,req / A\_s,prov]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[889 / 1340 mm²/m]]], [#text(size: 7.3pt, fill: luma(85))[Util = 66.3%]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Shear & Punching Check]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Line shear, v vs v\_c]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[0.359 vs 0.841 MPa]]], [#text(size: 7.3pt, fill: luma(85))[Status: PASS (Table 6.3)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Punching shear]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[WARN]]], [#text(size: 7.3pt, fill: luma(85))[Cl. 6.1.5.7 / Fig. 6.14]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Deflection & Crack Width (SLS)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Basic L/d & f\_s / m\_t]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[Basic = 26.0, f\_s = 221.0 MPa, m\_t = 1.421]], [#text(size: 7.3pt, fill: luma(85))[m\_c = 1.000]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[L/d Actual vs Allow.]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[33.8 vs 36.9]]], [#text(size: 7.3pt, fill: luma(85))[WARN (Table 7.3–7.5)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Crack width, w\_k]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.157 mm]], [#text(size: 7.3pt, fill: luma(85))[Limit 0.3 mm (PASS)]],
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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[System / Case]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[waffle (Case case1\_interior)]], [#text(size: 7.3pt, fill: luma(85))[L\_x × L\_y = 9.6 × 9.6 m]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Thickness / Cover]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[h = 450 mm, c = 30 mm]], [#text(size: 7.3pt, fill: luma(85))[C40, Grade 500B]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Loads (unfactored)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[Finishes = 1.5 kPa, Q\_k = 2.5 kPa]], [#text(size: 7.3pt, fill: luma(85))[Self-weight: ON]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Loading (per m width — CH5)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Slab self-weight, g\_sw]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[24.5 × 0.450 = 5.460 kN/m²]], [#text(size: 7.3pt, fill: luma(85))[DIL 2011 App. A]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[ULS load, n\_ULS]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[1.4(6.960) + 1.6(2.50) = 13.745 kN/m²]]], [#text(size: 7.3pt, fill: luma(85))[(SW OFF: 6.100 kN/m²)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Effective Depth & Flexure]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Effective depth, d\_x / d\_y]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[d\_x = 407.5 mm, d\_y = 385.0 mm]], [#text(size: 7.3pt, fill: luma(85))[Outer / inner layer]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Design moment, M\_max]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[60.87 kN·m/m]]], [#text(size: 7.3pt, fill: luma(85))[Gov: 柱頂實心區（Solid Head）頂部負筋]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[A\_s,req / A\_s,prov]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[359 / 2094 mm²/m]]], [#text(size: 7.3pt, fill: luma(85))[Util = 27.9%]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Shear & Punching Check]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Line shear, v vs v\_c]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[0.506 vs 1.014 MPa]]], [#text(size: 7.3pt, fill: luma(85))[Status: WARN (Table 6.3)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Punching shear]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[WARN]]], [#text(size: 7.3pt, fill: luma(85))[Cl. 6.1.5.7 / Fig. 6.14]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Deflection & Crack Width (SLS)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Basic L/d & f\_s / m\_t]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[Basic = 21.0, f\_s = 69.0 MPa, m\_t = 2.000]], [#text(size: 7.3pt, fill: luma(85))[m\_c = 1.000]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[L/d Actual vs Allow.]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[23.6 vs 42.0]]], [#text(size: 7.3pt, fill: luma(85))[PASS (Table 7.3–7.5)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Crack width, w\_k]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.028 mm]], [#text(size: 7.3pt, fill: luma(85))[Limit 0.3 mm (PASS)]],
)
  ]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* Waffle equivalent thickness & n\_ULS (Cl. 6.1.4) (`h_eq = t_top + (h - t_top)·(2 s b_w - b_w²)/s² = 0.1 + 0.35×(2·0.9·0.175 - 0.175²)/0.9² = 0.2229 m` · Two-way waffle slab, CoP Concrete 2013 Cl. 6.1.4)]
]
#v(0.35em)

= 結構牆／剪力牆模組指南與 5 個實算例子 · Structural Wall Workspace (WL1–WL5)

分析單片固定底懸臂結構牆在頂部軸力、側向推力、均布風壓及自重（24.5 kN/m³）下的全高軸力、剪力與彎矩包絡，自動尋找反向側荷載引起的內部 V=0 極值點（WL2）。自 v0.13.0 起進一步補齊 HKCP-2020 Cl. 6.2.2 短牆／長細軸壓、24 層面內壓彎應變協調、面內抗剪、Cl. 9.6.2 豎向筋、Cl. 9.6.3 水平筋與 Cl. 9.9.3.1 軸壓比檢核。當牆長厚比 L/t ≤ 4.0（如 WL4）時觸發 Fail-Closed 封鎖，依 Cl. 6.2.1.1 提示改按柱設計。

#text(fill: luma(70))[Analyzes fixed-base cantilevered RC shear walls under top axial/horizontal loads, lateral pressure, and self-weight (24.5 kN/m³), locating interior V=0 extrema (WL2). Since v0.13.0, also covers Cl. 6.2.2 short/slender axial capacity, 24-layer in-plane strain-compatibility flexure, in-plane shear, Cl. 9.6.2/9.6.3 vertical & horizontal detailing, and Cl. 9.9.3.1 axial ratio. Enforces a Fail-Closed block when L/t \<= 4.0 (WL4, Cl. 6.2.1.1).]

== 五個單一數據源實算例題 · Five Single-Source Worked Examples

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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Geometry L × t × H]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[3 m × 250 mm × 6 m]], [#text(size: 7.3pt, fill: luma(85))[L/t = 12.00]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Factored Top / UDL]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[N\_t = 800 kN, H\_t = 120 kN, w = 20 kN/m]], [#text(size: 7.3pt, fill: luma(85))[SW: ON]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Vertical Bars (2 faces)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[2 × T12 \@ 200 mm]], [#text(size: 7.3pt, fill: luma(85))[Cut z = 0 m]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Self-Weight & Section Forces (at cut z)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Area / Self-weight]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[A = 0.750 m², w\_sw = 24.5×A = 18.375 kN/m]], [#text(size: 7.3pt, fill: luma(85))[γ\_G w\_sw = 25.725 kN/m]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Lever arm, a = H − z]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[6 − 0 = 6.00 m]], [#text(size: 7.3pt, fill: luma(85))[Cantilever equilibrium]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Forces at z = 0 m]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[N = 954.35 kN, V = 240.00 kN, M = 1080.00 kN·m]]], [#text(size: 7.3pt, fill: luma(85))[|M|\_max = 1080.00 kN·m]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Vertical Reinforcement Check (per m)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[A\_s,prov vs A\_s,min]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[1131.0 vs 1000.0 mm²/m]]], [#text(size: 7.3pt, fill: luma(85))[ρ = 0.452% (SATISFIED)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Max spacing limit]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[400 mm]], [#text(size: 7.3pt, fill: luma(85))[Cl. 9.6.2]],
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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Geometry L × t × H]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[3 m × 250 mm × 6 m]], [#text(size: 7.3pt, fill: luma(85))[L/t = 12.00]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Factored Top / UDL]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[N\_t = 600 kN, H\_t = -30 kN, w = 10 kN/m]], [#text(size: 7.3pt, fill: luma(85))[SW: ON]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Vertical Bars (2 faces)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[2 × T12 \@ 200 mm]], [#text(size: 7.3pt, fill: luma(85))[Cut z = 3 m]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Self-Weight & Section Forces (at cut z)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Area / Self-weight]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[A = 0.750 m², w\_sw = 24.5×A = 18.375 kN/m]], [#text(size: 7.3pt, fill: luma(85))[γ\_G w\_sw = 25.725 kN/m]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Lever arm, a = H − z]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[6 − 3 = 3.00 m]], [#text(size: 7.3pt, fill: luma(85))[Cantilever equilibrium]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Forces at z = 3 m]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[N = 677.17 kN, V = 0.00 kN, M = -45.00 kN·m]]], [#text(size: 7.3pt, fill: luma(85))[|M|\_max = 45.00 kN·m]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Vertical Reinforcement Check (per m)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[A\_s,prov vs A\_s,min]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[1131.0 vs 1000.0 mm²/m]]], [#text(size: 7.3pt, fill: luma(85))[ρ = 0.452% (SATISFIED)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Max spacing limit]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[400 mm]], [#text(size: 7.3pt, fill: luma(85))[Cl. 9.6.2]],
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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Geometry L × t × H]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[3 m × 250 mm × 6 m]], [#text(size: 7.3pt, fill: luma(85))[L/t = 12.00]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Factored Top / UDL]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[N\_t = 800 kN, H\_t = 120 kN, w = 20 kN/m]], [#text(size: 7.3pt, fill: luma(85))[SW: OFF]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Vertical Bars (2 faces)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[2 × T12 \@ 200 mm]], [#text(size: 7.3pt, fill: luma(85))[Cut z = 0 m]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Self-Weight & Section Forces (at cut z)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Area / Self-weight]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[A = 0.750 m², w\_sw = 24.5×A = 18.375 kN/m]], [#text(size: 7.3pt, fill: luma(85))[γ\_G w\_sw = 0.000 kN/m]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Lever arm, a = H − z]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[6 − 0 = 6.00 m]], [#text(size: 7.3pt, fill: luma(85))[Cantilever equilibrium]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Forces at z = 0 m]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[N = 800.00 kN, V = 240.00 kN, M = 1080.00 kN·m]]], [#text(size: 7.3pt, fill: luma(85))[|M|\_max = 1080.00 kN·m]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Vertical Reinforcement Check (per m)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[A\_s,prov vs A\_s,min]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[1131.0 vs 1000.0 mm²/m]]], [#text(size: 7.3pt, fill: luma(85))[ρ = 0.452% (SATISFIED)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Max spacing limit]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[400 mm]], [#text(size: 7.3pt, fill: luma(85))[Cl. 9.6.2]],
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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Geometry L × t × H]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[1 m × 250 mm × 4 m]], [#text(size: 7.3pt, fill: luma(85))[L/t = 4.00]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Factored Top / UDL]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[N\_t = 400 kN, H\_t = 50 kN, w = 10 kN/m]], [#text(size: 7.3pt, fill: luma(85))[SW: ON]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Vertical Bars (2 faces)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[2 × T12 \@ 200 mm]], [#text(size: 7.3pt, fill: luma(85))[Cut z = 0 m]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Wall Classification Gate (Cl. 6.2.1.1)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Aspect ratio, L/t]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[4.00 ≤ 4.0]]], [#text(size: 7.3pt, fill: luma(85))[BLOCKED — Fail-Closed]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Action]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[→]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[N / V / M suppressed — design as Column]], [#text(size: 7.3pt, fill: luma(85))[Cl. 6.2.1.1 / 1.4.4]],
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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Geometry L × t × H]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[4 m × 300 mm × 8 m]], [#text(size: 7.3pt, fill: luma(85))[L/t = 13.33]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Factored Top / UDL]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[N\_t = 1200 kN, H\_t = 150 kN, w = 25 kN/m]], [#text(size: 7.3pt, fill: luma(85))[SW: ON]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Vertical Bars (2 faces)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[2 × T10 \@ 450 mm]], [#text(size: 7.3pt, fill: luma(85))[Cut z = 0 m]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Self-Weight & Section Forces (at cut z)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Area / Self-weight]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[A = 1.200 m², w\_sw = 24.5×A = 29.400 kN/m]], [#text(size: 7.3pt, fill: luma(85))[γ\_G w\_sw = 41.160 kN/m]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Lever arm, a = H − z]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[8 − 0 = 8.00 m]], [#text(size: 7.3pt, fill: luma(85))[Cantilever equilibrium]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Forces at z = 0 m]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[N = 1529.28 kN, V = 350.00 kN, M = 2000.00 kN·m]]], [#text(size: 7.3pt, fill: luma(85))[|M|\_max = 2000.00 kN·m]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Vertical Reinforcement Check (per m)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[A\_s,prov vs A\_s,min]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[349.1 vs 1200.0 mm²/m]]], [#text(size: 7.3pt, fill: luma(85))[ρ = 0.116% (NOT\_SATISFIED)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Max spacing limit]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[400 mm]], [#text(size: 7.3pt, fill: luma(85))[Cl. 9.6.2]],
)
  ]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* A\_s,prov = 349.07 mm²/m \< A\_s,min = 1200 mm²/m (0.4%); s = 450 \> 400 mm ⇒ FAIL (`A_s = 2×(π·10²/4)×(1000/450) = 349.07 mm²/m; A_min = 0.004×300×1000 = 1200 mm²/m` · HK CoP Concrete 2013 Cl. 9.6.2 & Table 9.1 (local vertical bar check only))]
]
#v(0.35em)

= 樓梯模組指南、ST1 基準與 5 個實算例子 · Staircase Workspace & Examples (ST1–ST5)

分析簡支直跑及整體現澆含上下平台之鋼筋混凝土樓梯（CoP Concrete 2013 Cl. 6.6.1.2 Eq. 6.70 & Cl. 6.6.1.3），將斜腰板與三角踏步自重精確換算至水平投影面，計算有效跨度 L\_eff 並同步繪製局部斜向 BMD／SFD／AFD（顯示切面值與 |max|），區分 1 m 單位板帶反力與全梯寬 B 總反力。自 v0.18.0 起深度整合 stairDesign.ts 進階檢核至 KPI、右側溯源、A4 列印與本說明書，完整涵蓋 Table 6.3 無箍筋腰板抗剪（含 0.67 深度係數下限及 80 MPa 上限）、Table 7.3–7.4 暨 Cl. 6.6.2.1（梯段佔比 ≥ 60% 之 +15% 跨厚比增益）撓度檢核、Cl. 9.3.1.1(a) 橫向分布筋與 Cl. 8.4.4 陰角防拉脫交叉錨固 L\_anc；4.5 kN 集中活載與直接裂縫寬度仍誠實標示為 NOT ASSESSED。ST1 基準固定為面層 1.0 kPa（w\_ULS = 18.042 kN/m、M\_max = 29.228 kN·m/m），並附「只改一項至 1.5 kPa」練習對照。

#text(fill: luma(70))[Designs simply-supported and monolithic RC stair flights with optional landings (Cl. 6.6.1.2 Eq. 6.70 & Cl. 6.6.1.3), projecting inclined waist and triangular steps onto horizontal plan, plotting inclined local BMD/SFD/AFD with |max| readouts, and distinguishing 1 m strip vs full-width B reactions. Since v0.18.0, stairDesign.ts is deeply integrated into KPIs, provenance, A4 print, and this manual: Table 6.3 waist shear without links (0.67 floor, 80 MPa cap), Table 7.3–7.4 + Cl. 6.6.2.1 (+15% flight bonus) deflection, Cl. 9.3.1.1(a) transverse steel, and Cl. 8.4.4 re-entrant corner anchorage L\_anc, while keeping 4.5 kN point load and direct crack width honestly NOT ASSESSED. Maintains ST1 1.0 kPa baseline + 1.5 kPa single-parameter exercise.]

== 五個單一數據源實算例題 · Five Single-Source Worked Examples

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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Steps / R × G]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[12 risers × 150 mm / 300 mm]], [#text(size: 7.3pt, fill: luma(85))[Waist = 200 mm, B = 1.2 m]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Bearings / Cover / f\_cu]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[150/150 mm, c = 25 mm, C35]], [#text(size: 7.3pt, fill: luma(85))[T12 \@ 150 mm]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Loads (plan)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[Finishes = 1 kPa, Q\_k = 4 kPa]], [#text(size: 7.3pt, fill: luma(85))[SW: ON]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Effective Span & Loading (Plan Projection)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Eff. span, L\_eff]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[3.600 m]]], [#text(size: 7.3pt, fill: luma(85))[Slope = 26.6° (Cl. 6.6.1.3)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Plan self-weight, g\_sw]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[7.316 kN/m²]], [#text(size: 7.3pt, fill: luma(85))[Waist/cosθ + steps/2]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[ULS strip load, w\_ULS]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[1.4(8.316) + 1.6(4.00) = 18.042 kN/m]]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[End reaction]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.5 w L = 32.48 kN/m (1 m strip)]], [#text(size: 7.3pt, fill: luma(85))[Full B: 38.97 kN]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Design Moment & Flexure Check (1 m strip)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Max moment, M\_max]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[0.125 × 18.042 × 3.600² = 29.228 kN·m/m]]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Effective depth, d]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[200 − 25 − 12/2 = 169.0 mm]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[A\_s,req vs A\_s,prov]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[418.5 vs 754.0 mm²/m]]], [#text(size: 7.3pt, fill: luma(85))[CONDITIONAL\_PASS (min 260)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Finishes 1.0 → 1.5 kPa]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[→]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[w\_ULS = 18.742 kN/m, M\_max = 30.362 kN·m/m]], [#text(size: 7.3pt, fill: luma(85))[Single-param exercise]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Waist Shear, Deflection & Detailing (Table 6.3 / 7.3–7.4 / Cl. 8.4.4)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Waist shear, v vs v\_c]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[V\_local = 29.05 kN/m → v = 0.172 vs v\_c = 0.670 MPa]]], [#text(size: 7.3pt, fill: luma(85))[PASS (Table 6.3)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Deflection l/d (+15% bonus)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[Actual = 21.3 vs Allow = 41.7 (Basic 20 × m\_t 1.81 × 1.15)]]], [#text(size: 7.3pt, fill: luma(85))[PASS (Cl. 6.6.2.1)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Dist. steel & anchorage]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[T10\@200 (393 vs 260 mm²/m, PASS) · L\_anc = 450 mm]], [#text(size: 7.3pt, fill: luma(85))[Cl. 9.3.1.1 / 8.4.4]],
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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Steps / R × G]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[14 risers × 160 mm / 280 mm]], [#text(size: 7.3pt, fill: luma(85))[Waist = 225 mm, B = 1.8 m]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Bearings / Cover / f\_cu]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[150/150 mm, c = 25 mm, C40]], [#text(size: 7.3pt, fill: luma(85))[T16 \@ 150 mm]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Loads (plan)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[Finishes = 1 kPa, Q\_k = 5 kPa]], [#text(size: 7.3pt, fill: luma(85))[SW: ON]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Effective Span & Loading (Plan Projection)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Eff. span, L\_eff]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[3.920 m]]], [#text(size: 7.3pt, fill: luma(85))[Slope = 29.7° (Cl. 6.6.1.3)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Plan self-weight, g\_sw]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[8.309 kN/m²]], [#text(size: 7.3pt, fill: luma(85))[Waist/cosθ + steps/2]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[ULS strip load, w\_ULS]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[1.4(9.309) + 1.6(5.00) = 21.033 kN/m]]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[End reaction]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.5 w L = 41.22 kN/m (1 m strip)]], [#text(size: 7.3pt, fill: luma(85))[Full B: 74.20 kN]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Design Moment & Flexure Check (1 m strip)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Max moment, M\_max]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[0.125 × 21.033 × 3.920² = 40.400 kN·m/m]]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Effective depth, d]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[225 − 25 − 16/2 = 192.0 mm]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[A\_s,req vs A\_s,prov]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[509.2 vs 1340.4 mm²/m]]], [#text(size: 7.3pt, fill: luma(85))[CONDITIONAL\_PASS (min 292)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Waist Shear, Deflection & Detailing (Table 6.3 / 7.3–7.4 / Cl. 8.4.4)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Waist shear, v vs v\_c]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[V\_local = 35.79 kN/m → v = 0.186 vs v\_c = 0.788 MPa]]], [#text(size: 7.3pt, fill: luma(85))[PASS (Table 6.3)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Deflection l/d (+15% bonus)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[Actual = 20.4 vs Allow = 46.0 (Basic 20 × m\_t 2.00 × 1.15)]]], [#text(size: 7.3pt, fill: luma(85))[PASS (Cl. 6.6.2.1)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Dist. steel & anchorage]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[T10\@200 (393 vs 292 mm²/m, PASS) · L\_anc = 560 mm]], [#text(size: 7.3pt, fill: luma(85))[Cl. 9.3.1.1 / 8.4.4]],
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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Steps / R × G]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[12 risers × 150 mm / 300 mm]], [#text(size: 7.3pt, fill: luma(85))[Waist = 200 mm, B = 1.2 m]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Bearings / Cover / f\_cu]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[300/300 mm, c = 25 mm, C35]], [#text(size: 7.3pt, fill: luma(85))[T12 \@ 150 mm]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Loads (plan)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[Finishes = 1 kPa, Q\_k = 4 kPa]], [#text(size: 7.3pt, fill: luma(85))[SW: ON]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Effective Span & Loading (Plan Projection)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Eff. span, L\_eff]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[3.469 m]]], [#text(size: 7.3pt, fill: luma(85))[Slope = 26.6° (Cl. 6.6.1.3)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Plan self-weight, g\_sw]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[7.316 kN/m²]], [#text(size: 7.3pt, fill: luma(85))[Waist/cosθ + steps/2]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[ULS strip load, w\_ULS]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[1.4(8.316) + 1.6(4.00) = 18.042 kN/m]]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[End reaction]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.5 w L = 31.29 kN/m (1 m strip)]], [#text(size: 7.3pt, fill: luma(85))[Full B: 37.55 kN]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Design Moment & Flexure Check (1 m strip)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Max moment, M\_max]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[0.125 × 18.042 × 3.469² = 27.140 kN·m/m]]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Effective depth, d]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[200 − 25 − 12/2 = 169.0 mm]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[A\_s,req vs A\_s,prov]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[388.6 vs 754.0 mm²/m]]], [#text(size: 7.3pt, fill: luma(85))[CONDITIONAL\_PASS (min 260)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Waist Shear, Deflection & Detailing (Table 6.3 / 7.3–7.4 / Cl. 8.4.4)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Waist shear, v vs v\_c]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[V\_local = 27.99 kN/m → v = 0.166 vs v\_c = 0.670 MPa]]], [#text(size: 7.3pt, fill: luma(85))[PASS (Table 6.3)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Deflection l/d (+15% bonus)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[Actual = 20.5 vs Allow = 44.3 (Basic 20 × m\_t 1.92 × 1.15)]]], [#text(size: 7.3pt, fill: luma(85))[PASS (Cl. 6.6.2.1)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Dist. steel & anchorage]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[T10\@200 (393 vs 260 mm²/m, PASS) · L\_anc = 450 mm]], [#text(size: 7.3pt, fill: luma(85))[Cl. 9.3.1.1 / 8.4.4]],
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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Steps / R × G]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[15 risers × 165 mm / 275 mm]], [#text(size: 7.3pt, fill: luma(85))[Waist = 150 mm, B = 1.2 m]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Bearings / Cover / f\_cu]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[150/150 mm, c = 25 mm, C35]], [#text(size: 7.3pt, fill: luma(85))[T10 \@ 250 mm]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Loads (plan)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[Finishes = 1 kPa, Q\_k = 4 kPa]], [#text(size: 7.3pt, fill: luma(85))[SW: ON]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Effective Span & Loading (Plan Projection)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Eff. span, L\_eff]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[4.095 m]]], [#text(size: 7.3pt, fill: luma(85))[Slope = 31.0° (Cl. 6.6.1.3)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Plan self-weight, g\_sw]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[6.307 kN/m²]], [#text(size: 7.3pt, fill: luma(85))[Waist/cosθ + steps/2]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[ULS strip load, w\_ULS]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[1.4(7.307) + 1.6(4.00) = 16.630 kN/m]]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[End reaction]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.5 w L = 34.05 kN/m (1 m strip)]], [#text(size: 7.3pt, fill: luma(85))[Full B: 40.86 kN]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Design Moment & Flexure Check (1 m strip)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Max moment, M\_max]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[0.125 × 16.630 × 4.095² = 34.858 kN·m/m]]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Effective depth, d]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[150 − 25 − 10/2 = 120.0 mm]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[A\_s,req vs A\_s,prov]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[728.9 vs 314.2 mm²/m]]], [#text(size: 7.3pt, fill: luma(85))[FAIL (min 195)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Waist Shear, Deflection & Detailing (Table 6.3 / 7.3–7.4 / Cl. 8.4.4)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Waist shear, v vs v\_c]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[V\_local = 29.20 kN/m → v = 0.243 vs v\_c = 0.611 MPa]]], [#text(size: 7.3pt, fill: luma(85))[PASS (Table 6.3)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Deflection l/d (+15% bonus)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[Actual = 34.1 vs Allow = 20.9 (Basic 20 × m\_t 0.91 × 1.15)]]], [#text(size: 7.3pt, fill: luma(85))[FAIL (Cl. 6.6.2.1)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Dist. steel & anchorage]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[T10\@200 (393 vs 195 mm²/m, PASS) · L\_anc = 370 mm]], [#text(size: 7.3pt, fill: luma(85))[Cl. 9.3.1.1 / 8.4.4]],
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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Steps / R × G]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[12 risers × 150 mm / 300 mm]], [#text(size: 7.3pt, fill: luma(85))[Waist = 200 mm, B = 0.8 m]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Bearings / Cover / f\_cu]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[150/150 mm, c = 25 mm, C35]], [#text(size: 7.3pt, fill: luma(85))[T12 \@ 150 mm]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Loads (plan)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[Finishes = 1 kPa, Q\_k = 4 kPa]], [#text(size: 7.3pt, fill: luma(85))[SW: OFF]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Effective Span & Loading (Plan Projection)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Eff. span, L\_eff]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[3.600 m]]], [#text(size: 7.3pt, fill: luma(85))[Slope = 26.6° (Cl. 6.6.1.3)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Plan self-weight, g\_sw]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.000 kN/m²]], [#text(size: 7.3pt, fill: luma(85))[Waist/cosθ + steps/2]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[ULS strip load, w\_ULS]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[1.4(1.000) + 1.6(4.00) = 7.800 kN/m]]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[End reaction]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.5 w L = 14.04 kN/m (1 m strip)]], [#text(size: 7.3pt, fill: luma(85))[Full B: 11.23 kN]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Design Moment & Flexure Check (1 m strip)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Max moment, M\_max]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[0.125 × 7.800 × 3.600² = 12.636 kN·m/m]]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Effective depth, d]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[200 − 25 − 12/2 = 169.0 mm]], [],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[A\_s,req vs A\_s,prov]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[— vs 754.0 mm²/m]]], [#text(size: 7.3pt, fill: luma(85))[NOT\_ASSESSED (min 260)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Waist Shear, Deflection & Detailing (Table 6.3 / 7.3–7.4 / Cl. 8.4.4)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Waist shear, v vs v\_c]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[V\_local = 12.56 kN/m → v = 0.074 vs v\_c = 0.670 MPa]]], [#text(size: 7.3pt, fill: luma(85))[PASS (Table 6.3)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Deflection l/d (+15% bonus)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[Actual = 21.3 vs Allow = 46.0 (Basic 20 × m\_t 2.00 × 1.15)]]], [#text(size: 7.3pt, fill: luma(85))[PASS (Cl. 6.6.2.1)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Dist. steel & anchorage]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[T10\@200 (393 vs 260 mm²/m, PASS) · L\_anc = 450 mm]], [#text(size: 7.3pt, fill: luma(85))[Cl. 9.3.1.1 / 8.4.4]],
)
  ]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* w\_ULS = 7.800 kN/m, M\_max = 12.636 kN·m/m, R\_full = 0.80 × R\_strip (`SW OFF ⇒ w_u = 1.4(1.0)+1.6(4.0) = 7.80 kN/m; M_max = 7.80×3.6²/8 = 12.636 kN·m/m` · Self-weight OFF isolation & narrow-width Cl. 6.6.1.1 / strip scaling check)]
]
#v(0.35em)

= 獨立基礎模組指南（含 CEDD Geoguides 1–7）與 5 個實算例子 · Pad Footing Workspace (PF1–PF5)

第 6 個核心構件：單柱剛性矩形鋼筋混凝土獨立基礎，依據屋宇署《基礎作業守則 2017（2024 版 + 2025 年 9 月修訂）》Cl. 4.2–4.4.1、《混凝土作業守則 2013（2020 版）》Cl. 6.7.1–6.7.2 及土木工程拓展署（CEDD）Geoguides 1–7 岩土工程指南。自 v0.16.1 起，匯入舊檔或輸入介面欠缺明確容許承壓值 qa 或地勘依據時直接 Fail-Closed 封鎖（絕不擅自補上 250 kPa 預設值）；自 v0.16.5 起移除所有容量門檻之 1e-6 偏移，嚴格落實不放水邊界判定。嚴格分離 SLS 地基承壓與 ULS 淨反力 RC 設計（柱面雙向抗彎、1.0d 單向剪、柱面壓剪及 1.5d 沖切）；基底出現負壓脫空（q\_min \< 0，如 PF4）時以紅斜線顯示脫空區並直接封鎖；沉降與滑移／傾覆明示 NOT ASSESSED。

#text(fill: luma(70))[6th RC element: single-column rigid rectangular RC pad footing compliant with HK BD CoP Foundations 2017 (2024 Ed. + Sep 2025 Amend.), CoP Concrete 2013 Cl. 6.7.1–6.7.2, and CEDD Geoguides 1–7. Since v0.16.1, missing soilBearingKPa or GI provenance fails closed BLOCKED on both UI and A4 print (zero silent 250 kPa fallback); since v0.16.5, all capacity checks use unpadded limits (1e-6 padding removed). Separates SLS bearing from ULS net RC flexure/1.0d shear/1.5d punching, blocks partial uplift fail-closed (PF4), and reports settlement/sliding as NOT ASSESSED.]

== 五個單一數據源實算例題 · Five Single-Source Worked Examples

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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Pad L\_x × L\_y × h]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[2.4 m × 2.4 m × 550 mm]], [#text(size: 7.3pt, fill: luma(85))[Col: 450×450 mm]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Materials / Bearing]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[C35, q\_a = 250 kPa]], [#text(size: 7.3pt, fill: luma(85))[Basis: gross]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[SLS Actions]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[N = 900 kN, M\_x = 0, M\_y = 0 kN·m]], [#text(size: 7.3pt, fill: luma(85))[Serviceability]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[ULS Actions]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[N = 1320 kN, M\_x = 0, M\_y = 0 kN·m]], [#text(size: 7.3pt, fill: luma(85))[Ultimate]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Bottom Steel]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[X: T16\@150, Y: T16\@150]], [#text(size: 7.3pt, fill: luma(85))[Cover = 50 mm]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[SLS Ground Bearing Pressure (CH7)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[q\_max / q\_min (gross)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[176.93 / 176.93 kPa]]], [#text(size: 7.3pt, fill: luma(85))[vs q\_a = 250 kPa (PASS)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[ULS Bending Moment (Net Pressure)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Effective depths]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[d\_x = 492.0 mm, d\_y = 476.0 mm, d\_avg = 484.0 mm]], [#text(size: 7.3pt, fill: luma(85))[Net p\_avg = 229.17 kPa]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[M\_ux / M\_uy (col face)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[261.42 / 261.42 kN·m]]], [#text(size: 7.3pt, fill: luma(85))[Verdict: PASS/PASS]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[K / z (X-dir)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[K = 0.0129, z = 467.4 mm]], [#text(size: 7.3pt, fill: luma(85))[A\_s,req=1286 / min=1716 mm²]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[A\_s,gov / A\_s,prov (X)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[1716 / 3217 mm²]], [],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Shear & Stability Checks (Cl. 6.7 / CoP 2017)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[1.0d One-way shear (X)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[V\_1d = 265.6 kN → v = 0.225 vs v\_c = 0.435 MPa]]], [#text(size: 7.3pt, fill: luma(85))[PASS]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Col face u\_0 / v\_max]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[u\_0 = 1800 mm, v\_max = 1.515 MPa]], [#text(size: 7.3pt, fill: luma(85))[Cl. 6.7.2]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[1.5d Perimeter u\_1 / V\_p]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[u\_1 = 7608 mm, V\_p = 491.0 kN]], [#text(size: 7.3pt, fill: luma(85))[ρ\_avg = 0.28%]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[1.5d Punching v\_1 vs v\_c]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[v\_1 = 0.133 vs v\_c = 0.439 MPa]]], [#text(size: 7.3pt, fill: luma(85))[PASS]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Settlement / Sliding]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[NOT\_ASSESSED / NOT\_ASSESSED]], [#text(size: 7.3pt, fill: luma(85))[Not assessed in this module]],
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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Pad L\_x × L\_y × h]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[2.8 m × 2.4 m × 600 mm]], [#text(size: 7.3pt, fill: luma(85))[Col: 450×450 mm]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Materials / Bearing]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[C35, q\_a = 300 kPa]], [#text(size: 7.3pt, fill: luma(85))[Basis: gross]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[SLS Actions]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[N = 1000 kN, M\_x = 280, M\_y = 0 kN·m]], [#text(size: 7.3pt, fill: luma(85))[Serviceability]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[ULS Actions]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[N = 1450 kN, M\_x = 400, M\_y = 0 kN·m]], [#text(size: 7.3pt, fill: luma(85))[Ultimate]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Bottom Steel]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[X: T20\@150, Y: T16\@150]], [#text(size: 7.3pt, fill: luma(85))[Cover = 50 mm]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[SLS Ground Bearing Pressure (CH7)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[q\_max / q\_min (gross)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[260.00 / 81.42 kPa]]], [#text(size: 7.3pt, fill: luma(85))[vs q\_a = 300 kPa (PASS)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[ULS Bending Moment (Net Pressure)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Effective depths]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[d\_x = 540.0 mm, d\_y = 522.0 mm, d\_avg = 531.0 mm]], [#text(size: 7.3pt, fill: luma(85))[Net p\_avg = 215.77 kPa]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[M\_ux / M\_uy (col face)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[509.68 / 287.17 kN·m]]], [#text(size: 7.3pt, fill: luma(85))[Verdict: PASS/PASS]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[K / z (X-dir)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[K = 0.0208, z = 513.0 mm]], [#text(size: 7.3pt, fill: luma(85))[A\_s,req=2284 / min=1872 mm²]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[A\_s,gov / A\_s,prov (X)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[2284 / 5027 mm²]], [],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Shear & Stability Checks (Cl. 6.7 / CoP 2017)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[1.0d One-way shear (X)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[V\_1d = 479.1 kN → v = 0.370 vs v\_c = 0.478 MPa]]], [#text(size: 7.3pt, fill: luma(85))[PASS]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Col face u\_0 / v\_max]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[u\_0 = 1800 mm, v\_max = 1.517 MPa]], [#text(size: 7.3pt, fill: luma(85))[Cl. 6.7.2]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[1.5d Perimeter u\_1 / V\_p]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[u\_1 = 8172 mm, V\_p = 549.4 kN]], [#text(size: 7.3pt, fill: luma(85))[ρ\_avg = 0.32%]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[1.5d Punching v\_1 vs v\_c]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[v\_1 = 0.127 vs v\_c = 0.448 MPa]]], [#text(size: 7.3pt, fill: luma(85))[WARN]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Settlement / Sliding]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[NOT\_ASSESSED / NOT\_ASSESSED]], [#text(size: 7.3pt, fill: luma(85))[Not assessed in this module]],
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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Pad L\_x × L\_y × h]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[2.4 m × 2.4 m × 550 mm]], [#text(size: 7.3pt, fill: luma(85))[Col: 450×450 mm]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Materials / Bearing]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[C35, q\_a = 380 kPa]], [#text(size: 7.3pt, fill: luma(85))[Basis: gross]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[SLS Actions]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[N = 880.912 kN, M\_x = 400, M\_y = 0 kN·m]], [#text(size: 7.3pt, fill: luma(85))[Serviceability]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[ULS Actions]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[N = 1320 kN, M\_x = 500, M\_y = 0 kN·m]], [#text(size: 7.3pt, fill: luma(85))[Ultimate]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Bottom Steel]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[X: T20\@150, Y: T16\@150]], [#text(size: 7.3pt, fill: luma(85))[Cover = 50 mm]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[SLS Ground Bearing Pressure (CH7)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[q\_max / q\_min (gross)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[347.22 / 0.00 kPa]]], [#text(size: 7.3pt, fill: luma(85))[vs q\_a = 380 kPa (WARN)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[ULS Bending Moment (Net Pressure)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Effective depths]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[d\_x = 490.0 mm, d\_y = 472.0 mm, d\_avg = 481.0 mm]], [#text(size: 7.3pt, fill: luma(85))[Net p\_avg = 229.17 kPa]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[M\_ux / M\_uy (col face)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[441.93 / 261.42 kN·m]]], [#text(size: 7.3pt, fill: luma(85))[Verdict: PASS/PASS]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[K / z (X-dir)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[K = 0.0219, z = 465.5 mm]], [#text(size: 7.3pt, fill: luma(85))[A\_s,req=2182 / min=1716 mm²]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[A\_s,gov / A\_s,prov (X)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[2182 / 5027 mm²]], [],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Shear & Stability Checks (Cl. 6.7 / CoP 2017)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[1.0d One-way shear (X)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[V\_1d = 468.3 kN → v = 0.398 vs v\_c = 0.506 MPa]]], [#text(size: 7.3pt, fill: luma(85))[PASS]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Col face u\_0 / v\_max]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[u\_0 = 1800 mm, v\_max = 1.525 MPa]], [#text(size: 7.3pt, fill: luma(85))[Cl. 6.7.2]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[1.5d Perimeter u\_1 / V\_p]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[u\_1 = 7572 mm, V\_p = 498.8 kN]], [#text(size: 7.3pt, fill: luma(85))[ρ\_avg = 0.35%]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[1.5d Punching v\_1 vs v\_c]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[v\_1 = 0.137 vs v\_c = 0.475 MPa]]], [#text(size: 7.3pt, fill: luma(85))[WARN]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Settlement / Sliding]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[NOT\_ASSESSED / NOT\_ASSESSED]], [#text(size: 7.3pt, fill: luma(85))[Not assessed in this module]],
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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Pad L\_x × L\_y × h]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[2.4 m × 2.4 m × 550 mm]], [#text(size: 7.3pt, fill: luma(85))[Col: 450×450 mm]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Materials / Bearing]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[C35, q\_a = 250 kPa]], [#text(size: 7.3pt, fill: luma(85))[Basis: gross]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[SLS Actions]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[N = 700 kN, M\_x = 420, M\_y = 180 kN·m]], [#text(size: 7.3pt, fill: luma(85))[Serviceability]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[ULS Actions]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[N = 1000 kN, M\_x = 600, M\_y = 260 kN·m]], [#text(size: 7.3pt, fill: luma(85))[Ultimate]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Bottom Steel]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[X: T16\@150, Y: T16\@150]], [#text(size: 7.3pt, fill: luma(85))[Cover = 50 mm]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[SLS Bearing Pressure & Uplift Gate (CH7)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Gross q\_min]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[-118.21 kPa \< 0]]], [#text(size: 7.3pt, fill: luma(85))[Kern = 1.831 \> 1.0 (BLOCKED)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Verdicts]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[Bearing: BLOCKED · Flex: BLOCKED · Punch: BLOCKED]], [#text(size: 7.3pt, fill: luma(85))[Settlement: NOT\_ASSESSED]],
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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Pad L\_x × L\_y × h]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[2.6 m × 2.6 m × 350 mm]], [#text(size: 7.3pt, fill: luma(85))[Col: 400×400 mm]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Materials / Bearing]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[C35, q\_a = 250 kPa]], [#text(size: 7.3pt, fill: luma(85))[Basis: gross]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[SLS Actions]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[N = 1100 kN, M\_x = 0, M\_y = 0 kN·m]], [#text(size: 7.3pt, fill: luma(85))[Serviceability]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[ULS Actions]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[N = 1650 kN, M\_x = 0, M\_y = 0 kN·m]], [#text(size: 7.3pt, fill: luma(85))[Ultimate]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Bottom Steel]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[X: T20\@150, Y: T20\@150]], [#text(size: 7.3pt, fill: luma(85))[Cover = 50 mm]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[SLS Ground Bearing Pressure (CH7)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[q\_max / q\_min (gross)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[178.50 / 178.50 kPa]]], [#text(size: 7.3pt, fill: luma(85))[vs q\_a = 250 kPa (PASS)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[ULS Bending Moment (Net Pressure)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Effective depths]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[d\_x = 290.0 mm, d\_y = 270.0 mm, d\_avg = 280.0 mm]], [#text(size: 7.3pt, fill: luma(85))[Net p\_avg = 244.08 kPa]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[M\_ux / M\_uy (col face)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[383.94 / 383.94 kN·m]]], [#text(size: 7.3pt, fill: luma(85))[Verdict: PASS/PASS]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[K / z (X-dir)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[K = 0.0502, z = 272.8 mm]], [#text(size: 7.3pt, fill: luma(85))[A\_s,req=3235 / min=1183 mm²]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[A\_s,gov / A\_s,prov (X)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[3235 / 5445 mm²]], [],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[Shear & Stability Checks (Cl. 6.7 / CoP 2017)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[1.0d One-way shear (X)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[V\_1d = 514.0 kN → v = 0.682 vs v\_c = 0.687 MPa]]], [#text(size: 7.3pt, fill: luma(85))[PASS]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Col face u\_0 / v\_max]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[u\_0 = 1600 mm, v\_max = 3.683 MPa]], [#text(size: 7.3pt, fill: luma(85))[Cl. 6.7.2]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[1.5d Perimeter u\_1 / V\_p]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[u\_1 = 4960 mm, V\_p = 1274.7 kN]], [#text(size: 7.3pt, fill: luma(85))[ρ\_avg = 0.75%]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[1.5d Punching v\_1 vs v\_c]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[v\_1 = 0.918 vs v\_c = 0.702 MPa]]], [#text(size: 7.3pt, fill: luma(85))[FAIL]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Settlement / Sliding]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[NOT\_ASSESSED / NOT\_ASSESSED]], [#text(size: 7.3pt, fill: luma(85))[Not assessed in this module]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[h 350 → 550 mm exercise]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[→]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[v\_1 = 0.233 / 0.512 MPa (PASS)]], [#text(size: 7.3pt, fill: luma(85))[Single-param exercise]],
)
  ]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* h=350 mm: v1 \> vc (FAIL); single-param h=550 mm: v1 \< vc (PASS) (`v1 = (N_ULS - p_avg·A_in)/(u1·d_avg) vs Table 6.3 vc` · CoP Concrete 2013 Cl. 6.7.2.4(b) punching shear thickness control)]
  #v(0.15em)
  #text(size: 7.6pt, fill: rgb("#92400e"))[*只改一項練習 · Single-Parameter Exercise:* 只改一項練習：將底板厚 h 由 350 mm 增至 550 mm，1.5d 沖切剪應力即降至 vc 以下轉為 PASS。 / Single-parameter exercise: thicken h from 350 mm to 550 mm to drop punching shear v1 below vc (PASS).]
]
#v(0.35em)

= 樁承台模組指南（Cl. 6.7.3 桁架類比與 CoP Foundations 2017 第 5 章）與 5 個實算例子 · Pile Cap Workspace (PC1–PC5)

第 7 個核心構件（v0.19.0 新增）：剛性 2 樁深梁式、3 樁等邊切角三角形及 4 樁矩形鋼筋混凝土樁承台，依據屋宇署《混凝土作業守則 2013（2020 版）》Cl. 6.7.3、Fig. 6.19、Table 6.3、Cl. 8.4.4 與《基礎作業守則 2017（2024 版）》第 5 章編寫，並精確對標 IVE CON4339 CH7 §7.2.4 基準例與自測題 Q.3。嚴格執行 Fail-Closed 守衛：欠缺明確單樁容許工作荷載 P\_allow 或地勘／試樁依據（含舊檔 JSON／網址匯入）、兩樁面外彎矩 My ≠ 0、基樁重疊（L ≤ φ）或任一基樁受拉拔（P\_min \< 0，如 PC5）均直接封鎖輸出 BLOCKED；當樁心距 L/φ \> 3.0（如 PC4）自動觸發 Cl. 6.7.3.1 1.5φ 拉力帶折減、Cl. 6.7.3.3 3φ 剪力增強帶加權與柱周 1.5d 沖切檢核；單樁岩土承載力及群樁沉降／水平抗力均誠實標示 NOT ASSESSED。

#text(fill: luma(70))[7th RC element (added in v0.19.0): rigid 2-pile beam-type, 3-pile truncated equilateral triangular, and 4-pile rectangular RC pile caps compliant with HK BD CoP Concrete 2013 Cl. 6.7.3, Fig. 6.19, Table 6.3, Cl. 8.4.4, and CoP Foundations 2017 Ch. 5, benchmarked directly against IVE CON4339 CH7 §7.2.4 and Self-Assessment Q.3. Enforces Fail-Closed BLOCKED on missing P\_allow/GI provenance, 2-pile out-of-plane My != 0, overlapping piles, or tension/uplift piles (PC5); activates 1.5φ tie band reduction, 3φ shear strip weighting, and 1.5d punching check whenever L/φ \> 3.0 (PC4); explicitly reports pile geotechnical capacity and group settlement/lateral resistance as NOT ASSESSED.]

#block(breakable: false)[
== 2 樁／3 樁／4 樁承台桁架公式與短剪跨增強對照（IVE CH7 Table 7.1 & HKCP Cl. 6.7.3）

#table(
  columns: (16%, 24%, 22%, 38%),
  inset: 5.5pt,
  stroke: 0.5pt + luma(185),
  fill: (_, y) => if y == 0 { rgb("#e2e8f0") } else if calc.odd(y) { rgb("#f8fafc") } else { white },
  table.header([*承台型式 · Cap*], [*桁架底筋拉力 · Truss Tie*], [*短剪跨增強 · Shear Enh.*], [*適用條件與安全閘 · Guards & Cl. 6.7.3 Rules*]),
  [*2 樁承台* #linebreak() 2-Pile Beam], [`T = F_u L / (4 d)` #linebreak() `= P_max L / (2 d)`], [梁式增強 `v_c · (2.0 d / a_v)`], [面外彎矩 `M_y ≠ 0` 強制 `BLOCKED`（須另設地梁 Ground Tie Beam）；承台寬 ≥ `max(φ+2e, c_y+200)`。],
  [*3 樁承台* #linebreak() 3-Pile Triangle], [`T_band = F_u L / (9 d)` #linebreak() `= P_max L / (3 d)`（每條邊帶）], [板式增強 `v_c · (1.5 d / a_v)`], [六頂點等邊切角三角形精確面積與 `0.2φ` 截面寬度 `b_v = 2(2r_off+0.3φ)/√3`。],
  [*4 樁承台* #linebreak() 4-Pile Square/Rect], [`T_chord = F_u L / (8 d)` #linebreak() 全寬 `2 T_chord = V_side L / (2 d)`], [板式增強 `v_c · (1.5 d / a_v)`], [`L/φ ≤ 3` 全寬增強且豁免 1.5d 沖切；`L/φ > 3` 觸發 `1.5φ` 拉力帶折減、`3φ` 剪力帶加權與柱周 `1.5d` 沖切。],
)
]
#v(0.4em)
== 五個單一數據源實算例題 · Five Single-Source Worked Examples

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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Pile Group / Spacing]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[4 × Ø450 mm, L = 1350 mm]], [#text(size: 7.3pt, fill: luma(85))[L/φ = 3.00 (Edge 150 mm)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Cap Size & Depth]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[2100 × 2100 × 700 mm (A = 4.41 m²)]], [#text(size: 7.3pt, fill: luma(85))[Col: 425×425 mm, c = 75 mm]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Materials / Steel]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[C35, Grade 500B · 11T20 (X) & 11T20 (Y)]], [#text(size: 7.3pt, fill: luma(85))[1.5φ conc.: YES]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Column Loads & Moments]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[G\_k = 1100 kN, Q\_k = 600 kN · M\_x,SLS/ULS = 0/0 kN·m]], [#text(size: 7.3pt, fill: luma(85))[Cap SW: OFF (75.6 kN)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Allowable Pile Load]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[P\_allow = 600 kN (SLS)]], [#text(size: 7.3pt, fill: luma(85))[CoP Foundations 2017 Ch. 5]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[SLS Pile Loads & Effective Depth (CoP Foundations 2017 Ch. 5)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Design column load, F\_u]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[1.4(1100) + 1.6(600) = 2500.0 kN]], [#text(size: 7.3pt, fill: luma(85))[SLS Col = 1700.0 kN]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Pile SLS max / min]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[425.0 / 425.0 kN (Util 70.8%)]]], [#text(size: 7.3pt, fill: luma(85))[vs P\_allow = 600 kN (PASS)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Effective depth, d]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[595.0 mm]]], [#text(size: 7.3pt, fill: luma(85))[Upper bottom bar layer (3/4-pile)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[(1) Bottom Tension Steel — Truss Analogy (Cl. 6.7.3.1–6.7.3.2)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Tie force, T\_chord / T\_tot]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[709.0 kN/chord (Total 1418.1 kN)]], [#text(size: 7.3pt, fill: luma(85))[Strut θ = 31.9°]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[A\_s,req vs A\_s,eff (prov)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[3259.9 vs 3455.8 mm² (Prov 3455.8)]]], [#text(size: 7.3pt, fill: luma(85))[min 1911 (PASS)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Anchorage L\_anc (Cl. 8.4.4)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[740 mm beyond pile c/l (Straight 300 mm)]], [#text(size: 7.3pt, fill: luma(85))[Bend up end faces]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[(2)–(4) Shear, Punching & Scope Checks (Cl. 6.7.3.3 / Fig. 6.19)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[(2) Col face u\_0 / v\_max]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[u\_0 = 1700 mm → v\_max = 2.472 vs 4.73 MPa]]], [#text(size: 7.3pt, fill: luma(85))[PASS (min 0.8√f\_cu, 7.0)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[(3) Critical section 0.2φ]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[a\_v = 327.5 mm, b\_v = 2100 mm, V = 1250.0 kN]], [#text(size: 7.3pt, fill: luma(85))[Fig. 6.19 (0.2φ inside pile)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[v\_c → v\_c,enh / v\_c,eff]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.417 × 2.73 (1.5d/a\_v) = 1.137 → eff 1.137 MPa]], [#text(size: 7.3pt, fill: luma(85))[Full width enhanced]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Applied v vs v\_c,eff]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[v = 1.000 vs v\_c,eff = 1.137 MPa]]], [#text(size: 7.3pt, fill: luma(85))[PASS (Table 6.3)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[(4) 1.5d Punching Check]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[EXEMPT — L/φ = 3.00 ≤ 3.0]], [#text(size: 7.3pt, fill: luma(85))[Cl. 6.7.3.3]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Pile Geotech / Settlement]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[NOT\_ASSESSED / NOT\_ASSESSED]], [#text(size: 7.3pt, fill: luma(85))[Separate GI / pile design required]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[CH7 Q.3 Exercise (Ø460)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[→]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[F\_u=2880 kN, A\_s,req=3755 mm², v\_max=2.85, a\_v=324.5 mm, v\_c,enh=1.21 MPa]], [#text(size: 7.3pt, fill: luma(85))[(PASS)]],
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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Pile Group / Spacing]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[2 × Ø600 mm, L = 1800 mm]], [#text(size: 7.3pt, fill: luma(85))[L/φ = 3.00 (Edge 150 mm)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Cap Size & Depth]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[2700 × 900 × 850 mm (A = 2.43 m²)]], [#text(size: 7.3pt, fill: luma(85))[Col: 450×450 mm, c = 75 mm]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Materials / Steel]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[C40, Grade 500B · 8T25 (main tie)]], [#text(size: 7.3pt, fill: luma(85))[1.5φ conc.: YES]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Column Loads & Moments]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[G\_k = 1600 kN, Q\_k = 900 kN · M\_x,SLS/ULS = 150/210 kN·m]], [#text(size: 7.3pt, fill: luma(85))[Cap SW: ON (50.6 kN)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Allowable Pile Load]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[P\_allow = 1600 kN (SLS)]], [#text(size: 7.3pt, fill: luma(85))[CoP Foundations 2017 Ch. 5]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[SLS Pile Loads & Effective Depth (CoP Foundations 2017 Ch. 5)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Design column load, F\_u]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[1.4(1600) + 1.6(900) = 3680.0 kN]], [#text(size: 7.3pt, fill: luma(85))[SLS Col = 2500.0 kN]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Pile SLS max / min]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[1358.6 / 1192.0 kN (Util 84.9%)]]], [#text(size: 7.3pt, fill: luma(85))[vs P\_allow = 1600 kN (PASS)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Effective depth, d]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[762.5 mm]]], [#text(size: 7.3pt, fill: luma(85))[Bottom bar centroid (2-pile)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[(1) Bottom Tension Steel — Truss Analogy (Cl. 6.7.3.1–6.7.3.2)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Tie force, T\_chord / T\_tot]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[2351.3 kN/chord (Total 2351.3 kN)]], [#text(size: 7.3pt, fill: luma(85))[Strut θ = 40.3°]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[A\_s,req vs A\_s,eff (prov)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[5405.3 vs 3927.0 mm² (Prov 3927.0)]]], [#text(size: 7.3pt, fill: luma(85))[min 994 (FAIL)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Anchorage L\_anc (Cl. 8.4.4)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[860 mm beyond pile c/l (Straight 375 mm)]], [#text(size: 7.3pt, fill: luma(85))[Bend up end faces]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[(2)–(4) Shear, Punching & Scope Checks (Cl. 6.7.3.3 / Fig. 6.19)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[(2) Col face u\_0 / v\_max]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[u\_0 = 1800 mm → v\_max = 2.681 vs 5.06 MPa]]], [#text(size: 7.3pt, fill: luma(85))[PASS (min 0.8√f\_cu, 7.0)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[(3) Critical section 0.2φ]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[a\_v = 495.0 mm, b\_v = 900 mm, V = 1992.1 kN]], [#text(size: 7.3pt, fill: luma(85))[Fig. 6.19 (0.2φ inside pile)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[v\_c → v\_c,enh / v\_c,eff]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.522 × 3.08 (2.0d/a\_v) = 1.609 → eff 1.609 MPa]], [#text(size: 7.3pt, fill: luma(85))[Full width enhanced]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Applied v vs v\_c,eff]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[v = 2.903 vs v\_c,eff = 1.609 MPa]]], [#text(size: 7.3pt, fill: luma(85))[FAIL (Table 6.3)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[(4) 1.5d Punching Check]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[EXEMPT — L/φ = 3.00 ≤ 3.0]], [#text(size: 7.3pt, fill: luma(85))[Cl. 6.7.3.3]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Pile Geotech / Settlement]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[NOT\_ASSESSED / NOT\_ASSESSED]], [#text(size: 7.3pt, fill: luma(85))[Separate GI / pile design required]],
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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Pile Group / Spacing]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[3 × Ø600 mm, L = 1800 mm]], [#text(size: 7.3pt, fill: luma(85))[L/φ = 3.00 (Edge 150 mm)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Cap Size & Depth]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[2700 × 2459 × 1200 mm (A = 4.53 m²)]], [#text(size: 7.3pt, fill: luma(85))[Col: 500×500 mm, c = 75 mm]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Materials / Steel]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[C40, Grade 500B · 7T25 (per band)]], [#text(size: 7.3pt, fill: luma(85))[1.5φ conc.: YES]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Column Loads & Moments]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[G\_k = 1600 kN, Q\_k = 800 kN · M\_x,SLS/ULS = 0/0 kN·m]], [#text(size: 7.3pt, fill: luma(85))[Cap SW: ON (133.3 kN)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Allowable Pile Load]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[P\_allow = 1000 kN (SLS)]], [#text(size: 7.3pt, fill: luma(85))[CoP Foundations 2017 Ch. 5]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[SLS Pile Loads & Effective Depth (CoP Foundations 2017 Ch. 5)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Design column load, F\_u]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[1.4(1600) + 1.6(800) = 3520.0 kN]], [#text(size: 7.3pt, fill: luma(85))[SLS Col = 2400.0 kN]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Pile SLS max / min]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[844.4 / 844.4 kN (Util 84.4%)]]], [#text(size: 7.3pt, fill: luma(85))[vs P\_allow = 1000 kN (PASS)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Effective depth, d]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[1087.5 mm]]], [#text(size: 7.3pt, fill: luma(85))[Upper bottom bar layer (3/4-pile)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[(1) Bottom Tension Steel — Truss Analogy (Cl. 6.7.3.1–6.7.3.2)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Tie force, T\_chord / T\_tot]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[681.7 kN/chord (Total 681.7 kN)]], [#text(size: 7.3pt, fill: luma(85))[Strut θ = 46.3°]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[A\_s,req vs A\_s,eff (prov)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[1567.1 vs 3436.1 mm² (Prov 3436.1)]]], [#text(size: 7.3pt, fill: luma(85))[min 1945 (PASS)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Anchorage L\_anc (Cl. 8.4.4)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[860 mm beyond pile c/l (Straight 375 mm)]], [#text(size: 7.3pt, fill: luma(85))[Bend up end faces]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[(2)–(4) Shear, Punching & Scope Checks (Cl. 6.7.3.3 / Fig. 6.19)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[(2) Col face u\_0 / v\_max]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[u\_0 = 2000 mm → v\_max = 1.618 vs 5.06 MPa]]], [#text(size: 7.3pt, fill: luma(85))[PASS (min 0.8√f\_cu, 7.0)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[(3) Critical section 0.2φ]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[a\_v = 609.2 mm, b\_v = 1247 mm, V = 1235.5 kN]], [#text(size: 7.3pt, fill: luma(85))[Fig. 6.19 (0.2φ inside pile)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[v\_c → v\_c,enh / v\_c,eff]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.364 × 2.68 (1.5d/a\_v) = 0.975 → eff 0.975 MPa]], [#text(size: 7.3pt, fill: luma(85))[Full width enhanced]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Applied v vs v\_c,eff]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[v = 0.911 vs v\_c,eff = 0.975 MPa]]], [#text(size: 7.3pt, fill: luma(85))[PASS (Table 6.3)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[(4) 1.5d Punching Check]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[EXEMPT — L/φ = 3.00 ≤ 3.0]], [#text(size: 7.3pt, fill: luma(85))[Cl. 6.7.3.3]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Pile Geotech / Settlement]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[NOT\_ASSESSED / NOT\_ASSESSED]], [#text(size: 7.3pt, fill: luma(85))[Separate GI / pile design required]],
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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Pile Group / Spacing]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[4 × Ø400 mm, L = 1800 mm]], [#text(size: 7.3pt, fill: luma(85))[L/φ = 4.50 (Edge 150 mm)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Cap Size & Depth]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[2500 × 2500 × 550 mm (A = 6.25 m²)]], [#text(size: 7.3pt, fill: luma(85))[Col: 400×400 mm, c = 75 mm]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Materials / Steel]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[C35, Grade 500B · 16T20 (X) & 16T20 (Y)]], [#text(size: 7.3pt, fill: luma(85))[1.5φ conc.: NO]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Column Loads & Moments]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[G\_k = 800 kN, Q\_k = 500 kN · M\_x,SLS/ULS = 0/0 kN·m]], [#text(size: 7.3pt, fill: luma(85))[Cap SW: OFF (84.2 kN)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Allowable Pile Load]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[P\_allow = 450 kN (SLS)]], [#text(size: 7.3pt, fill: luma(85))[CoP Foundations 2017 Ch. 5]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[SLS Pile Loads & Effective Depth (CoP Foundations 2017 Ch. 5)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Design column load, F\_u]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[1.4(800) + 1.6(500) = 1920.0 kN]], [#text(size: 7.3pt, fill: luma(85))[SLS Col = 1300.0 kN]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Pile SLS max / min]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[325.0 / 325.0 kN (Util 72.2%)]]], [#text(size: 7.3pt, fill: luma(85))[vs P\_allow = 450 kN (PASS)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Effective depth, d]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[445.0 mm]]], [#text(size: 7.3pt, fill: luma(85))[Upper bottom bar layer (3/4-pile)]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[(1) Bottom Tension Steel — Truss Analogy (Cl. 6.7.3.1–6.7.3.2)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Tie force, T\_chord / T\_tot]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[970.8 kN/chord (Total 1941.6 kN)]], [#text(size: 7.3pt, fill: luma(85))[Strut θ = 19.3°]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[A\_s,req vs A\_s,eff (prov)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[4463.4 vs 3820.2 mm² (Prov 5026.5)]]], [#text(size: 7.3pt, fill: luma(85))[min 1788 (FAIL)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Anchorage L\_anc (Cl. 8.4.4)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[740 mm beyond pile c/l (Straight 275 mm)]], [#text(size: 7.3pt, fill: luma(85))[Bend up end faces]],
)
  ]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[(2)–(4) Shear, Punching & Scope Checks (Cl. 6.7.3.3 / Fig. 6.19)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[(2) Col face u\_0 / v\_max]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[u\_0 = 1600 mm → v\_max = 2.697 vs 4.73 MPa]]], [#text(size: 7.3pt, fill: luma(85))[PASS (min 0.8√f\_cu, 7.0)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[(3) Critical section 0.2φ]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[a\_v = 580.0 mm, b\_v = 2500 mm, V = 960.0 kN]], [#text(size: 7.3pt, fill: luma(85))[Fig. 6.19 (0.2φ inside pile)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[v\_c → v\_c,enh / v\_c,eff]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[0.528 × 1.15 (1.5d/a\_v) = 0.608 → eff 0.589 MPa]], [#text(size: 7.3pt, fill: luma(85))[3φ strip weighted]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Applied v vs v\_c,eff]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[v = 0.863 vs v\_c,eff = 0.589 MPa]]], [#text(size: 7.3pt, fill: luma(85))[FAIL (Table 6.3)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[(4) 1.5d Punching (L \> 3φ)]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[u\_1 = 6940 mm, V\_p = 1220.0 kN → v\_1 = 0.395 vs v\_c = 0.528 MPa]]], [#text(size: 7.3pt, fill: luma(85))[PASS (Cl. 6.7.3.3)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Pile Geotech / Settlement]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[NOT\_ASSESSED / NOT\_ASSESSED]], [#text(size: 7.3pt, fill: luma(85))[Separate GI / pile design required]],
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
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Pile Group / Spacing]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[4 × Ø500 mm, L = 1500 mm]], [#text(size: 7.3pt, fill: luma(85))[L/φ = 3.00 (Edge 150 mm)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Cap Size & Depth]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[2300 × 2300 × 800 mm (A = 5.29 m²)]], [#text(size: 7.3pt, fill: luma(85))[Col: 450×450 mm, c = 75 mm]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Materials / Steel]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[C40, Grade 500B · 10T25 (X) & 10T25 (Y)]], [#text(size: 7.3pt, fill: luma(85))[1.5φ conc.: YES]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Column Loads & Moments]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[G\_k = 600 kN, Q\_k = 200 kN · M\_x,SLS/ULS = 1400/1960 kN·m]], [#text(size: 7.3pt, fill: luma(85))[Cap SW: OFF (103.7 kN)]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Allowable Pile Load]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[P\_allow = 1200 kN (SLS)]], [#text(size: 7.3pt, fill: luma(85))[CoP Foundations 2017 Ch. 5]],
)
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v0.21.0 — CON4339 CH1–CH7 Aligned Format)]
  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[
    #text(size: 8.2pt, weight: "bold", fill: rgb("#0f4c81"))[SLS Pile Reactions & Fail-Closed Uplift Gate (Cl. 6.7.3)]
    #table(
  columns: (27%, 3.5%, 44.5%, 25%),
  inset: (x: 2.2pt, y: 1.7pt),
  stroke: none,
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[P\_SLS,max / P\_SLS,min]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[=]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[#underline[666.7 / -266.7 kN]]], [#text(size: 7.3pt, fill: luma(85))[Tension/uplift pile \< 0 → BLOCKED]],
    [#align(right)[#text(size: 7.8pt, fill: rgb("#1e293b"))[Verdicts]]], [#align(center)[#text(size: 7.8pt, fill: rgb("#0f4c81"))[:]]], [#text(size: 7.8pt, fill: rgb("#0f4c81"))[Overall: BLOCKED · Truss: BLOCKED · Shear: BLOCKED]], [#text(size: 7.3pt, fill: luma(85))[Geotech/Sett: NOT\_ASSESSED]],
)
  ]
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* P\_min,SLS = -266.7 kN \< 0 -\> tensionPileDetected = true, blocked = true (`P_min = N/4 - Mx·(L/2)/L² < 0 -> BLOCKED` · CoP Foundations 2017 Ch. 5 & Concrete CoP Cl. 6.7.3 (compression-only truss guard))]
]
#v(0.35em)

#pagebreak(weak: true)
= 香港屋宇署官方規範與 CEDD 岩土指南清單 · Authoritative HK BD Codes & CEDD Geoguides

本平台所有結構公式、條文編號、係數表、岩土依據及頁碼均核對自香港特別行政區政府屋宇署（BD）與土木工程拓展署（CEDD）官方發布之現行文件：

#block(breakable: false)[
#table(
  columns: (29%, 23%, 48%),
  inset: 5.8pt,
  stroke: 0.5pt + luma(185),
  fill: (_, y) => if y == 0 { rgb("#e2e8f0") } else if calc.odd(y) { rgb("#f8fafc") } else { white },
  table.header([*官方守則／指南 · Authority & Code*], [*版本與修訂 · Edition*], [*涵蓋條文與構件範圍 · Covered Clauses & Scope*]),
  [BD CoP for Structural Use of Concrete 2013], [2020 Edition + Feb 2022, Jun 2023 & Apr 2024 Amendments], [Table 2.1 荷載組合、Cl. 5.5 轉換結構、Cl. 6.1.2 抗彎、Cl. 6.1.3 & Table 6.3 抗剪（`f_cu` 上限 80）、Cl. 6.1.4 密肋／井字板、Cl. 6.1.5 沖切與 Fig. 6.14 開孔扣減、Cl. 6.2 柱與牆、Cl. 6.6 樓梯、Cl. 6.7.1–6.7.2 獨立基礎、Cl. 6.7.3 & Fig. 6.19 樁承台、Cl. 6.9 壓拉桿模型（STM）、Cl. 7.2–7.3 裂縫與撓度、Cl. 8.4.4 錨固、Cl. 9 最小配筋與細部。],
  [BD CoP for Foundations 2017], [2024 Edition + Sep 2025 Amendments (PNAP APP-18)], [Cl. 2.2 & Table 2.1 容許承載力、Cl. 2.3.1–2.3.2 沉降（標示 NOT ASSESSED）、Cl. 2.5.4 穩定性、Cl. 4.1–4.4 淺基礎與獨立基礎（PDF p. 55–57）、Ch. 5（Cl. 5.1–5.5）深基礎樁基、樁距與剛性樁承台。],
  [CEDD Geoguides 1–7 (GEO)], [Current Hong Kong Geotechnical Engineering Office Editions], [岩土工程依據：Geoguide 1（擋土牆設計）、Geoguide 2（地質勘探與取樣）、Geoguide 3（香港岩土分類與描述）、Geoguide 4（洞室工程）、Geoguide 5（斜坡維修）、Geoguide 6（大理岩／喀斯特地區基礎）、Geoguide 7（斜坡穩定性與加固）。供獨立基礎 `q_a` 與樁基 `P_allow` 地勘依據溯源參考。],
  [BD CoP for Dead and Imposed Loads 2011], [2021 Edition], [Appendix A 鋼筋混凝土單位重 `24.5 kN/m³`、Table 3.1–3.9 各類用途及樓梯活荷載、Table 3.12 多層樓面活荷載折減。],
  [BD CoP on Wind Effects in Hong Kong 2019], [2019 Edition + Dec 2023 Amendments], [Table 3.1 參考風壓插值、Eq. 2-1 設計風壓及工程模型側向風力計算。],
  [Construction Standard CS2:2012], [2012 Edition], [香港標準鋼筋直徑（6–50 mm）及 Grade 500B / 500C / 250 鋼材參數。],
)
#v(0.8em)
#block(
  width: 100%,
  inset: 8pt,
  radius: 4pt,
  fill: rgb("#f0f9ff"),
  stroke: 0.6pt + report-accent,
)[
  #text(size: 8.4pt, fill: rgb("#0f172a"))[
    *線上平台與開源倉庫 · Live Static Webapp & Repository:* #linebreak()
    Webapp: `https://dicky818.github.io/hk-struct-viz/` · GitHub: `https://github.com/Dicky818/hk-struct-viz` #linebreak()
    本手冊對應版本：`v0.21.0`（`HKStructViz-User-Manual-v0.21.0.pdf`）。可於網址後方直接加上 `?example=BM1` 至 `?example=PC5` 一鍵重現全部 35 個單一數據源算例，並點擊頂部右上角按鈕隨時下載最新版繁中加英文 PDF 使用說明書。
  ]
]
]
