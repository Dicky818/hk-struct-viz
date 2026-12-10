// HKStructViz v0.16.9 Bilingual Traditional Chinese + English User Manual
// AUTO-GENERATED from package.json, src/data/changelog.json & src/data/workedExamples.snapshot.json
#import "report-theme.typ": report-accent, report-theme

#show: report-theme.with(
  title: "HKStructViz v0.16.9 使用說明書 · User Manual",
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
    #text(size: 24pt, weight: "bold", fill: report-accent)[HKStructViz v0.16.9 結構工程師使用說明書]
    #v(0.22em)
    #text(size: 15.5pt, weight: "bold", fill: luma(50))[Structural Engineer Bilingual User Manual (繁中加英文)]
    #v(0.8em)
    #text(size: 10.2pt, fill: luma(80))[
      六大鋼筋混凝土構件（梁／轉換梁 · 柱 · 樓板／轉換板 · 剪力牆 · 樓梯 · 獨立基礎）#linebreak()
      共 30 個單一數據源算例暨「工程模型 Project」多層重力傳力與風荷載指南 #linebreak()
      6 RC Elements (30 Single-Source Worked Examples), Transfer Structures & Project Load Transfer Guide
    ]
    #v(1.3em)
    #line(length: 55%, stroke: 0.7pt + report-accent)
    #v(1.2em)
    #table(
      columns: (30%, 70%),
      inset: 5.8pt,
      stroke: 0.5pt + luma(190),
      fill: (_, y) => if calc.odd(y) { rgb("#f8fafc") } else { white },
      [*版本 · Release*], [v0.16.9 (Schema v1.0.0 · Per-Release Auto-Synced PDF)],
      [*規範基準 · Standards*], [BD CoP Concrete 2013 (2020 Ed. + 2022–2024 Amend.) · CoP Foundations 2017 (2024 Ed. + Sep 2025 Amend., PNAP APP-18) · CoP DIL 2011 (2021 Ed.) · CoP Wind 2019 (+ Dec 2023) · CEDD Geoguides 1–7 · CS2:2012],
      [*算例覆蓋 · Coverage*], [30 個獨立完整算例（BM1–BM5、CL1–CL5、SL1–SL5、WL1–WL5、ST1–ST5、PF1–PF5）+ 工程模型重力傳力基準（HK-PROJ-01，283.20 kN 全域平衡）],
      [*核對基準 · Verification*], [單一數據源算例快照（106 項獨立第一性原理 Python 核對誤差 < 0.5%，平衡殘差 ≤ 0.0001 kN）+ 全套自動化 Vitest 及發版守衛驗證],
      [*發布日期 · Date*], [2026-12-10 · GitHub Pages Static App (No Supabase)],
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

HKStructViz 採用純前端靜態架構部署於 GitHub Pages（無需 Supabase 或外部資料庫），為六大鋼筋混凝土構件（梁／轉換梁 Beam、柱 Column、樓板／轉換板 Slab、結構牆 Wall、樓梯 Staircase、獨立基礎 Pad Footing）及「工程模型 Project」多層重力傳力與風荷載工作區提供一致的深色三欄排版。自 `v0.15.1` 起，梁與樓板優先呈現工程計算結果，3D 視口進入可視範圍時才延遲載入以加快首屏反應；自 `v0.16.9` 起，本雙語使用說明書已納入每一次版本更新之強制發版管線（`npm run build:manual` 及 `scripts/sync_release.mjs`）。

HKStructViz is a pure static GitHub Pages engineering platform (zero Supabase/backend dependency) providing one unified dark-slate tri-pane layout across all six RC elements plus the traceable Project workspace. Since `v0.15.1`, engineering results render immediately while 3D viewports defer loading until visible; since `v0.16.9`, this bilingual PDF manual is rebuilt and enforced automatically on every version update.

#table(
  columns: (22%, 39%, 39%),
  inset: 6pt,
  stroke: 0.5pt + luma(185),
  fill: (_, y) => if y == 0 { rgb("#e2e8f0") } else if calc.odd(y) { rgb("#f8fafc") } else { white },
  [*介面區域 · Pane*], [*功能與操作方式（繁體中文）*], [*Functionality & Controls (English)*],
  [*左側參數欄* #linebreak() Left Sidebar], [提供所有幾何、支承、材料（C30–C100、CS2 鋼筋）、荷載、錨固確認與自重開關（24.5 kN/m³）。每個連續數值均支援「拖動滑桿」與「直接輸入兩位小數」雙向同步；清空未完成輸入絕不靜默當作 0。], [All geometry, supports, materials (C30–C100, CS2 bars), loads, anchorage confirmations, and self-weight toggles (24.5 kN/m³). Every continuous field provides both a slider and 2-decimal numeric box; blank edits never silently revert to 0.],
  [*中央視口區* #linebreak() Center Pane], [由上至下依序為：4 格核心 KPI 儀表板 → 3D 鋼筋與變形模型（具自動 2D 向量後備）→ 同步互動式內力圖（BMD 受拉側向下、SFD、AFD、N–M 互動面、基底反力雲圖）。梁模組支援於 3D 直接點選求解站與內力圖同步。], [Strict top-to-bottom scan order: 4-card KPI strip, interactive Three.js 3D model (with 2D SVG fallback for print), and synchronized interactive force diagrams (BMD, SFD, AFD, N–M curves, or bearing heatmap). Beam supports direct 3D station picking synced with diagrams and A4 print.],
  [*右側溯源抽屜* #linebreak() Right CoP Drawer], [每一檢核步驟嚴格按三層次展示：(1) 規範公式 → (2) 當前數值代入 → (3) 逐步推導與香港屋宇署 CoP / CEDD Geoguides 確切書名、條文、公式／表號、印刷頁碼及官方 PDF 連結。], [Every verification card follows a strict 3-tier order: (1) Code/mechanics formula, (2) Live unrounded value substitution, and (3) Step-by-step derivation citing exact HK BD CoP / CEDD Geoguides book, clause, table/equation, printed page, and official PDF link.],
)

== 算例庫（Worked Examples Library）與資料保護操作 · Using the 30-Example Library

點擊頂部導覽列「算例庫 Examples」或透過網址參數（例如 `?example=ST1`、`?example=PF1`、`?example=BM1`）即可一鍵載入全部 30 個經獨立 Python 腳本核對的完整算例。系統提供四大防錯保障：

Clicking *算例庫 Examples* in the top header or opening a direct deep link (such as `?example=ST1`, `?example=PF1`, or `?example=BM1`) loads any of the 30 independently audited examples from the single source of truth (`src/data/workedExamples.ts`). Four safeguards protect active engineering work:

1. *單一數據源 · Single Source of Truth:* 算例庫、測試套件、快照檔 `workedExamples.snapshot.json` 及本說明書全部同步自目前版本 `v0.16.9` 之求解器。
2. *未儲存修改三選一保護 · Dirty-State 3-Choice Guard:* 若當前構件已有未儲存修改，切換算例前會彈出確認窗，提供「另存副本 JSON 並載入」、「直接覆蓋」或「取消」三個選項。
3. *即時欄位差異與一鍵還原 · Live Diff & Restore:* 載入算例後若調整任何參數，頂部橫幅立即列出被修改欄位（如 `finishesKPa: 1→1.5`），並提供「還原此例 Restore」一鍵回復基準。
4. *JSON 與 A4 列印元資料 · Export & Print Traceability:* 匯出 JSON 與 A4 列印表頭自動記錄算例 ID、修訂號、軟件版本與作用截面提示；若觸發 `BLOCKED` 則 A4 頁首亦同步標註 `BLOCKED`。

= 版本演進與最新功能摘要 · Release Evolution & Recent Updates (`v0.11.0 → v0.16.9`)

下表由 `src/data/changelog.json` 自動同步生成，匯總近期版本之核心工程升級、規範修正與發版守衛演進（完整歷史請於網頁右上角點擊版本徽章 `v0.16.9` 查閱）：

The table below is auto-generated from `src/data/changelog.json` on every release, summarizing key structural upgrades, CoP fixes, and fail-closed safeguards:

#table(
  columns: (14%, 19%, 67%),
  inset: 5.5pt,
  stroke: 0.5pt + luma(185),
  fill: (_, y) => if y == 0 { rgb("#e2e8f0") } else if calc.odd(y) { rgb("#f8fafc") } else { white },
  table.header([*版本 · Ver.*], [*性質 · Scope*], [*更新摘要 · Release Summary (Auto-Synced from `changelog.json`)*]),
  [*v0.16.9* #linebreak() #text(size: 7.5pt, fill: luma(95))[2026-12-10]], [#text(size: 7.8pt)[文件／介面／管線 · Docs/UI/CI]], [#text(size: 8.0pt)[使用說明書全面同步與每版自動發版守衛：將繁中加英文雙語 PDF 使用說明書由 v0.11.0 升級至 v0.16.9，納入轉換梁／轉換板、CEDD Geoguides 1–7、多層傳力與風荷載及 D2-SLAB-01 三階段樓板抗剪與沖切完整指南；右上角下載按鈕、單一數據源算例快照與 CI 發版檢查改為每版強制同步。Bilingual User Manual synchronized to v0.16.9 with dynamic version binding and mandatory per-relea...]],
  [*v0.16.8* #linebreak() #text(size: 7.5pt, fill: luma(95))[2026-12-10]], [#text(size: 7.8pt)[CoP 計算變動 · Calc Impact]], [#text(size: 8.0pt)[D2-SLAB-01 第三階段：完成無梁平板柱周與托板外緣沖切、Fig. 6.14 精確矩形周界射線開孔扣減、雙向頂筋及雙向井字板 Cl. 6.1.4.4(a) 實心頭沖切修復，解除全系列樓板之軟件產品封鎖；歷史已發出樓板計算書覆查仍維持獨立結案界線。Phase 3 (D2-SLAB-01): Completed flat-slab column & drop-edge punching, exact Fig. 6.14 rectangular ray opening deduction, orthogona...]],
  [*v0.16.7* #linebreak() #text(size: 7.5pt, fill: luma(95))[2026-12-10]], [#text(size: 7.8pt)[CoP 計算變動 · Calc Impact]], [#text(size: 8.0pt)[D2-SLAB-01 第二階段：修正密肋／井字板實心頭外緣負彎矩肋抗剪改用實配頂筋與頂層有效深度 d\_top、實作 Cl. 6.1.4.4(g) 嚴格 v \< vc 與 Cl. 6.1.4.4(a) 雙向 1.5d 沖切切入肋區守衛，並局部解除單向密肋板封鎖；雙向井字板與無梁平板維持封鎖待第三階段沖切修復。Phase 2 (D2-SLAB-01): Ribbed/waffle solid-head rib shear now uses hogging top steel and d\_top with stri...]],
  [*v0.16.6* #linebreak() #text(size: 7.5pt, fill: luma(95))[2026-12-10]], [#text(size: 7.8pt)[CoP 計算變動 · Calc Impact]], [#text(size: 8.0pt)[D2-SLAB-01 第一階段：修正雙向實心板線剪力為逐邊 Table 6.7 / Table 6.3 / Table 6.8 檢核，移除有效深度暗夾與 500 暗補並局部解除雙向實心板封鎖；平板沖切與井字板肋剪力仍維持封鎖。Phase 1 (D2-SLAB-01): Two-way solid slab linear shear now checks every active Table 6.7 edge with its own tension face, effective depth, provide...]],
  [*v0.16.5* #linebreak() #text(size: 7.5pt, fill: luma(95))[2026-12-09]], [#text(size: 7.8pt)[CoP 計算變動 · Calc Impact]], [#text(size: 8.0pt)[基腳容量不再容許超限值因 1e-6 偏移而通過。轉換板沒有足夠幾何證據時不享小開孔豁免。Footing capacity checks use unpadded limits; unverified opening exemptions are withheld.]],
  [*v0.16.4* #linebreak() #text(size: 7.5pt, fill: luma(95))[2026-12-09]], [#text(size: 7.8pt)[文件／介面／管線 · Docs/UI/CI]], [#text(size: 8.0pt)[梁的 3D 切面及內力圖共用求解站，可由 3D 點選截面，彎矩、剪力及軸力各自標示單位。Beam diagrams, 3D and A4 share the selected solver station.]],
  [*v0.16.3* #linebreak() #text(size: 7.5pt, fill: luma(95))[2026-12-09]], [#text(size: 7.8pt)[CoP 計算變動 · Calc Impact]], [#text(size: 8.0pt)[修正樓板共用 Table 6.3 抗剪強度及深度因子。受影響板型仍停止工程採用，並在原生 A4 註明。Corrected Table 6.3 factors; affected slab paths remain on engineering hold.]],
  [*v0.16.2* #linebreak() #text(size: 7.5pt, fill: luma(95))[2026-12-09]], [#text(size: 7.8pt)[CoP 計算變動 · Calc Impact]], [#text(size: 8.0pt)[梁高或板厚無效時，停止求解，畫面與 A4 顯示 BLOCKED；有效但容量不足仍為 FAIL。Invalid beam/slab depth blocks analysis and print.]],
  [*v0.16.1* #linebreak() #text(size: 7.5pt, fill: luma(95))[2026-12-09]], [#text(size: 7.8pt)[CoP 計算變動 · Calc Impact]], [#text(size: 8.0pt)[基腳匯入不再擅自補上 250 kPa 或示例岩土依據。缺少有效承壓值或來源，畫面與 A4 均封鎖判定。Pad footing imports require an explicit allowable pressure and its source; bearing formulas are unchanged.]],
  [*v0.16.0* #linebreak() #text(size: 7.5pt, fill: luma(95))[2026-12-09]], [#text(size: 7.8pt)[CoP 計算變動 · Calc Impact]], [#text(size: 8.0pt)[P0–P2 轉換梁／轉換板計算準確度、誠實範圍判定與手機首屏驗收升級：全面停止轉換梁及轉換板在畫面、舊檔匯入及 A4 列印中發出無條件全局 PASS（改為誠實 FAIL／BLOCKED／NOT ASSESSED）；修正多工況同源包絡與排序不變性、左右雙斜壓桿檢核、移除 1e-6 閾值平移、獨立上下層有效高度、Eq. 6.40/6.41 柱端彎矩傳遞、Fig. 6.15 邊／角柱截斷周界與重疊受力區檢出、Fig. 6.14 開孔精確放射扣減、上柱同向面載與官方 PDF 頁碼；同時瘦身手機頁頂至 105 px、首...]],
  [*v0.15.1* #linebreak() #text(size: 7.5pt, fill: luma(95))[2026-12-09]], [#text(size: 7.8pt)[文件／介面／管線 · Docs/UI/CI]], [#text(size: 8.0pt)[梁、板先顯示工程結果，3D 模型進入可視範圍才載入。轉換梁與轉換板停止操作後不再持續繪圖。Beam and Slab results no longer wait for offscreen 3D. Engineering formulas and verdict thresholds are unchanged.]],
  [*v0.15.0* #linebreak() #text(size: 7.5pt, fill: luma(95))[2026-12-09]], [#text(size: 7.8pt)[CoP 計算變動 · Calc Impact]], [#text(size: 8.0pt)[轉換結構專項升級：於梁（Beam）構件新增香港平台「轉換梁（Transfer Beam）」模式，並於樓板（Slab）構件新增「轉換板（Transfer Slab / Transfer Plate）」第 5 種結構系統，全面接入屋宇署《混凝土作業守則 2013》2024 年 4 月修訂版 Cl. 6.9 壓拉桿模型（Eq. 6.74–6.81）、Cl. 5.5(g) 相對側移限值 Hs/700、Cl. 6.1.2.5(g) 支座近距強化抗剪、上下雙重沖切抗剪（Cl. 6.1.5.7）與 3D 壓拉桿立體視口視覺化。]],
)


= 六大結構工程合理性手算核對法則 · Six Structural Engineering Sanity Checks

操作任何構件後，建議依以下六項原則快速交叉驗算，確保電腦結果符合物理直覺與香港屋宇署規範：

Always cross-verify interactive outputs against these six first-principles sanity checks before relying on results:

1. *荷載平衡與分項係數 · Equilibrium & Load Factors:* 核對重混凝土單位重為 `24.5 kN/m³`（CoP DIL 2011 Appendix A）、重力極限組合為 `1.4 G_k + 1.6 Q_k`（CoP Concrete 2013 Table 2.1），且支座反力總和必等於總向下外荷載（如基準模型殘差 `≤ 0.0001 kN`）。
2. *靜定內力量級校核 · Determinate Benchmarks:* 簡支均布荷載必滿足 `M_max = w L² / 8` 與 `V_max = w L / 2`；懸臂均布荷載必滿足 `M_root = w L² / 2` 與 `V_root = w L`。
3. *高強混凝土延性界限 · High-Strength Ductility (`K'`):* 香港 CoP Concrete 2013 Cl. 6.1.2.4 隨強度下調 `K'`（C30–C45 為 `0.156`、C50–C70 為 `0.120`、C80–C100 為 `0.094`）；當 `K > K'` 必須轉入雙筋設計並提供受壓筋。
4. *無放水邊界與嚴格抗剪／沖切判據 · Unpadded Limits & Strict Shear/Punching:* 獨立基礎容量檢核不套用 `1e-6` 偏移（`v0.16.5`）；樓板密肋與沖切採嚴格 `v < v_c`（等於臨界值須覆核不直接給無箍筋 `PASS`），且所有受拉縱筋計入 `v_c` 前須由工程師勾選確認 Cl. 6.1.2.5(c) / Cl. 6.1.5.7(c) 錨固長度。
5. *邊界條件與 Fail-Closed 封鎖 · Fail-Closed Boundaries:* 當輸入違反規範適用範圍（如零梁高／零板厚、柱無效端部條件組合、剪力牆 `L/t ≤ 4.0`、獨立基礎欠缺岩土 `q_a` 依據或基底脫空 `q_min < 0`、無梁平板托板舊檔漏填外緣頂筋、雙向井字板 `1.5d` 切入密肋區、多孔沖切開孔或轉換結構未驗證範圍）時，系統必須明確顯示 `BLOCKED` 或 `NOT ASSESSED`，絕不可輸出虛假 `PASS`。
6. *自重開關隔離檢查 · Self-Weight Isolation:* 關閉自重時，樓板／樓梯彎矩與牆底軸力必須按精確自重分量下降，而牆身純側向剪力與彎矩須維持不變。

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
  breakable: false,
  width: 100%,
  inset: 6.8pt,
  radius: 4pt,
  stroke: 0.6pt + luma(195),
  fill: rgb("#f8fafc"),
)[
  #text(size: 9.5pt, weight: "bold", fill: report-accent)[BM1 — 住宅標準矩形簡支梁（純均布荷載）] #h(0.4em)
  #text(size: 8.5pt, fill: luma(90))[| Residential Simply-Supported Rectangular Beam (Pure UDL) (`?example=BM1`)]
  #v(0.18em)
  #text(size: 8.5pt)[*目的 · Objective:* 6.0 m 跨、300×600 mm、C35，核對自重、w\_d、支座反力與跨中彎矩 w\_d L²/8。 #linebreak() 6.0 m span, 300×600 mm, C35; checks self-weight, w\_d, reactions, and midspan M = w\_d L²/8.]
  #v(0.18em)
  #text(size: 8.3pt, fill: rgb("#1e293b"))[*輸入參數 · Inputs:* Type: simply-supported (rectangular), Spans: \[6, 6\] m, bw×h=300×600 mm, C35, Gk=16 / Qk=12 kN/m, SW=ON]
  #v(0.15em)
  #text(size: 8.3pt, weight: "semibold", fill: rgb("#0f4c81"))[*實算結果 · Solver Output (v0.16.9):* Status: PASS | d=547.5 mm | b\_eff=300 mm | M+=214.98 / M-=0.00 kNm | V\_max=143.32 kN | Mode: singly\_reinforced (3T25) | Links: T10-300 (2L) | Defl: 10.96/25.68]
  #v(0.15em)
  #text(size: 8.0pt, fill: luma(80))[*獨立核對 · Independent Ref:* w\_d, R\_A, M\_mid (LC1 1.4G+1.6Q) (`w\_sw = 24.5 b h; w\_d = 1.4(w\_sw+g\_k)+1.6 q\_k; M\_mid = w\_d L²/8` · Simply supported (pinned–roller), rectangular section, CoP Concrete 2013 Cl. 6.1.2.4)]
]
#v(0.25em)
#block(
  breakable: false,
  width: 100%,
  inset: 6.8pt,
  radius: 4pt,
  stroke: 0.6pt + luma(195),
  fill: rgb("#f8fafc"),
)[
  #text(size: 9.5pt, weight: "bold", fill: report-accent)[BM2 — 商廈不等跨 3 跨連續 T 形梁（活載棋盤工況包絡）] #h(0.4em)
  #text(size: 8.5pt, fill: luma(90))[| 3-Span Unequal Continuous T-Beam (Pattern Load Envelope) (`?example=BM2`)]
  #v(0.18em)
  #text(size: 8.5pt)[*目的 · Objective:* 5.5 / 7.5 / 6.0 m 不等跨 T 形梁，核對 Cl. 5.2.1.2 有效翼緣寬度與多工況正負彎矩及剪力各自控制工況。 #linebreak() 5.5 / 7.5 / 6.0 m unequal T-beam; verifies Cl. 5.2.1.2 b\_eff and distinct governing cases for M+, M-, and V.]
  #v(0.18em)
  #text(size: 8.3pt, fill: rgb("#1e293b"))[*輸入參數 · Inputs:* Type: continuous (t-beam), Spans: \[6.5, 8.5, 6.5\] m, bw×h=350×700 mm, C45, Gk=22 / Qk=20 kN/m, SW=ON]
  #v(0.15em)
  #text(size: 8.3pt, weight: "semibold", fill: rgb("#0f4c81"))[*實算結果 · Solver Output (v0.16.9):* Status: WARN | d=642.5 mm | b\_eff=2500 mm | M+=555.65 / M-=-527.01 kNm | V\_max=420.80 kN | Mode: singly\_reinforced (5T25) | Links: T10-225 (2L) | Defl: 13.23/31.56]
  #v(0.15em)
  #text(size: 8.0pt, fill: luma(80))[*獨立核對 · Independent Ref:* b\_eff (Cl. 5.2.1.2) & governing M+/M-/V case IDs (`b\_eff = b\_w + 2·min(0.2 b\_i + 0.1 l\_0, 0.2 l\_0, b\_i)` · 3-span continuous T-beam, CoP Concrete 2013 Cl. 5.2.1.2 Eq. 5.1–5.3)]
]
#v(0.25em)
#block(
  breakable: false,
  width: 100%,
  inset: 6.8pt,
  radius: 4pt,
  stroke: 0.6pt + luma(195),
  fill: rgb("#f8fafc"),
)[
  #text(size: 9.5pt, weight: "bold", fill: report-accent)[BM3 — 外挑露台懸臂 L 形邊梁（固端－自由端）] #h(0.4em)
  #text(size: 8.5pt, fill: luma(90))[| Cantilever Balcony L-Beam (Fixed–Free) (`?example=BM3`)]
  #v(0.18em)
  #text(size: 8.5pt)[*目的 · Objective:* 2.5 m 懸臂 L 梁連端部點載，核對固端負彎矩與剪力靜力平衡。 #linebreak() 2.5 m cantilever L-beam with tip point load; checks fixed-end hogging moment and shear statics.]
  #v(0.18em)
  #text(size: 8.3pt, fill: rgb("#1e293b"))[*輸入參數 · Inputs:* Type: cantilever (l-beam), Spans: \[2.8, 2.8\] m, bw×h=250×500 mm, C40, Gk=12 / Qk=9 kN/m, SW=ON]
  #v(0.15em)
  #text(size: 8.3pt, weight: "semibold", fill: rgb("#0f4c81"))[*實算結果 · Solver Output (v0.16.9):* Status: FAIL | d=445.0 mm | b\_eff=350 mm | M+=0.00 / M-=-244.73 kNm | V\_max=137.81 kN | Mode: singly\_reinforced (5T20) | Links: T10-300 (2L) | Defl: 6.29/5.46]
  #v(0.15em)
  #text(size: 8.0pt, fill: luma(80))[*獨立核對 · Independent Ref:* Fixed-end V\_0 & M\_0 (LC1) (`V\_0 = w\_d L + P\_d; M\_0 = -(w\_d L²/2 + P\_d x\_p)` · Cantilever Fixed–Free, CoP Concrete 2013 Cl. 6.1.2)]
]
#v(0.25em)
#block(
  breakable: false,
  width: 100%,
  inset: 6.8pt,
  radius: 4pt,
  stroke: 0.6pt + luma(195),
  fill: rgb("#f8fafc"),
)[
  #text(size: 9.5pt, weight: "bold", fill: report-accent)[BM4 — 高強 C80 固端重載雙筋梁（高強分段 K′=0.094）] #h(0.4em)
  #text(size: 8.5pt, fill: luma(90))[| High-Strength C80 Fixed–Fixed Doubly-Reinforced Beam (`?example=BM4`)]
  #v(0.18em)
  #text(size: 8.5pt)[*目的 · Objective:* C80 混凝土（K′=0.094，禁止彎矩調幅，α\_z=0.36）高彎矩觸發雙筋配置與 7.0 N/mm² 剪應力上限。 #linebreak() C80 tier (K′=0.094, no redistribution, α\_z=0.36) triggering doubly-reinforced section and 7.0 MPa shear cap.]
  #v(0.18em)
  #text(size: 8.3pt, fill: rgb("#1e293b"))[*輸入參數 · Inputs:* Type: simply-supported (rectangular), Spans: \[7, 7\] m, bw×h=350×650 mm, C80, Gk=55 / Qk=45 kN/m, SW=ON]
  #v(0.15em)
  #text(size: 8.3pt, weight: "semibold", fill: rgb("#0f4c81"))[*實算結果 · Solver Output (v0.16.9):* Status: WARN | d=582.0 mm | b\_eff=350 mm | M+=798.98 / M-=-1179.35 kNm | V\_max=874.06 kN | Mode: doubly\_reinforced (7T32) | Links: T12-100 (2L) | Defl: 12.03/22.25]
  #v(0.15em)
  #text(size: 8.0pt, fill: luma(80))[*獨立核對 · Independent Ref:* K′=0.094, α\_z=0.36, v\_max=7.0 MPa, doubly-reinforced branch (`f\_cu \> 70 ⇒ x/d ≤ 0.33, K′=0.094, v\_max = min(0.8√f\_cu, 7.0)` · HK CoP Concrete 2013 Cl. 6.1.2.4(b)–(c) & Cl. 6.1.2.5(a) Eq. 6.19)]
]
#v(0.25em)
#block(
  breakable: false,
  width: 100%,
  inset: 6.8pt,
  radius: 4pt,
  stroke: 0.6pt + luma(195),
  fill: rgb("#f8fafc"),
)[
  #text(size: 9.5pt, weight: "bold", fill: report-accent)[BM5 — 偏置重集中荷載抗剪控制簡支梁（x\_P = 1.50 m）] #h(0.4em)
  #text(size: 8.5pt, fill: luma(90))[| Eccentric Heavy Point-Load Shear-Critical Beam (x\_P = 1.50 m) (`?example=BM5`)]
  #v(0.18em)
  #text(size: 8.5pt)[*目的 · Objective:* 5.0 m 簡支梁於 x = 1.50 m 施加 180/120 kN 集中力，核對左右反力、剪力跳幅 ΔV = P\_d 與臨界截面彎矩。 #linebreak() 5.0 m simply-supported beam with 180/120 kN point load at x = 1.50 m; checks R\_L, R\_R, shear jump ΔV = P\_d, and M(x\_P).]
  #v(0.18em)
  #text(size: 8.3pt, fill: rgb("#1e293b"))[*輸入參數 · Inputs:* Type: simply-supported (rectangular), Spans: \[5, 5\] m, bw×h=300×750 mm, C40, Gk=18 / Qk=12 kN/m, SW=ON]
  #v(0.15em)
  #text(size: 8.3pt, weight: "semibold", fill: rgb("#0f4c81"))[*實算結果 · Solver Output (v0.16.9):* Status: PASS | d=689.0 mm | b\_eff=300 mm | M+=603.01 / M-=0.00 kNm | V\_max=441.09 kN | Mode: singly\_reinforced (3T32) | Links: T10-175 (2L) | Defl: 7.26/17.02]
  #v(0.15em)
  #text(size: 8.0pt, fill: luma(80))[*獨立核對 · Independent Ref:* R\_L, R\_R, ΔV at x=1.50 m, M(1.50 m) (`P\_d = 1.4(180)+1.6(120) = 444 kN; R\_L = w\_d L/2 + P\_d(L-a)/L` · Simply supported beam with UDL + eccentric point load at a = 1.50 m)]
]
#v(0.25em)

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
  breakable: false,
  width: 100%,
  inset: 6.8pt,
  radius: 4pt,
  stroke: 0.6pt + luma(195),
  fill: rgb("#f8fafc"),
)[
  #text(size: 9.5pt, weight: "bold", fill: report-accent)[CL1 — 住宅標準短支撐矩形柱（Cond. 1/1，4 工況包絡）] #h(0.4em)
  #text(size: 8.5pt, fill: luma(90))[| Residential Short Braced Rectangular Column (Cond. 1/1) (`?example=CL1`)]
  #v(0.18em)
  #text(size: 8.5pt)[*目的 · Objective:* 500×500 mm、L\_0=3.15 m、C45、有側向支撐，核對 Table 6.11 β=0.75、短柱分類與多工況作用組。 #linebreak() 500×500 mm, L\_0=3.15 m, C45, braced; checks Table 6.11 β=0.75, short classification, and multi-case actions.]
  #v(0.18em)
  #text(size: 8.3pt, fill: rgb("#1e293b"))[*輸入參數 · Inputs:* Section: rectangular 500×500 mm, L0=3.15 m (braced), End Cond X: Top 1/Bot 1, C45, Rebar: 8T25 (ρ=1.57%)]
  #v(0.15em)
  #text(size: 8.3pt, weight: "semibold", fill: rgb("#0f4c81"))[*實算結果 · Solver Output (v0.16.9):* Status: PASS | βx=0.75, le,x=2.36 m, le/h=4.72 (SHORT) | Gov LC3: N=1350.0 kN, Mdx=265.0, Mdy=55.0 kNm | DCR Exact=55.3% / Simp=61.1% | Shear: PASS]
  #v(0.15em)
  #text(size: 8.0pt, fill: luma(80))[*獨立核對 · Independent Ref:* β=0.75, l\_e=2.3625 m, l\_e/h=4.725 ≤ 15 (Short), M\_add=0 (`Table 6.11 (Braced Cond. 1/1): β=0.75; l\_e = β L\_0; Short if l\_e/h \< 15` · HK CoP Concrete 2013 Cl. 6.2.1.1(c)–(e) & Table 6.11; 3D N-M-M capacity via strain-compatibility solver)]
]
#v(0.25em)
#block(
  breakable: false,
  width: 100%,
  inset: 6.8pt,
  radius: 4pt,
  stroke: 0.6pt + luma(195),
  fill: rgb("#f8fafc"),
)[
  #text(size: 9.5pt, weight: "bold", fill: report-accent)[CL2 — 大堂雙層高長細支撐柱（P–Δ 附加彎矩 M\_add）] #h(0.4em)
  #text(size: 8.5pt, fill: luma(90))[| Double-Height Slender Braced Lobby Column (P–Δ M\_add) (`?example=CL2`)]
  #v(0.18em)
  #text(size: 8.5pt)[*目的 · Objective:* 400×400 mm、L\_0=7.50 m、Cond. 2/2（β=0.85），觸發長細柱分類與 Cl. 6.2.1.3 附加彎矩。 #linebreak() 400×400 mm, L\_0=7.50 m, Cond. 2/2 (β=0.85); triggers slender classification and Cl. 6.2.1.3 M\_add.]
  #v(0.18em)
  #text(size: 8.3pt, fill: rgb("#1e293b"))[*輸入參數 · Inputs:* Section: rectangular 400×400 mm, L0=7.5 m (braced), End Cond X: Top 2/Bot 2, C45, Rebar: 8T25 (ρ=2.45%)]
  #v(0.15em)
  #text(size: 8.3pt, weight: "semibold", fill: rgb("#0f4c81"))[*實算結果 · Solver Output (v0.16.9):* Status: PASS | βx=0.85, le,x=6.38 m, le/h=15.94 (SLENDER) | Gov LC1: N=1850.0 kN, Mdx=172.3, Mdy=139.3 kNm | DCR Exact=81.5% / Simp=84.7% | Shear: PASS]
  #v(0.15em)
  #text(size: 8.0pt, fill: luma(80))[*獨立核對 · Independent Ref:* β=0.85, l\_e=6.375 m, l\_e/h=15.9375 \> 15 (Slender), β\_a & M\_add \> 0 (`Table 6.11 (2/2): β=0.85; β\_a = (1/2000)(l\_e/b′)²; a\_u = β\_a K h` · HK CoP Concrete 2013 Cl. 6.2.1.3 Eq. 6.48–6.51)]
]
#v(0.25em)
#block(
  breakable: false,
  width: 100%,
  inset: 6.8pt,
  radius: 4pt,
  stroke: 0.6pt + luma(195),
  fill: rgb("#f8fafc"),
)[
  #text(size: 9.5pt, weight: "bold", fill: report-accent)[CL3 — 高層塔樓 C80 雙向偏壓四角加大筋柱] #h(0.4em)
  #text(size: 8.5pt, fill: luma(90))[| High-Rise C80 Biaxial Column with Enlarged Corner Bars (`?example=CL3`)]
  #v(0.18em)
  #text(size: 8.5pt)[*目的 · Objective:* 600×800 mm、C80 高強混凝土、四角 T40 加大筋，核對不同長短軸長細比與軸壓比檢核。 #linebreak() 600×800 mm, C80 high-strength concrete, enlarged T40 corners; checks dual-axis slenderness and axial ratio.]
  #v(0.18em)
  #text(size: 8.3pt, fill: rgb("#1e293b"))[*輸入參數 · Inputs:* Section: rectangular 600×800 mm, L0=3.5 m (braced), End Cond X: Top 1/Bot 1, C80, Rebar: 4T40 + 10T32 (ρ=2.72%)]
  #v(0.15em)
  #text(size: 8.3pt, weight: "semibold", fill: rgb("#0f4c81"))[*實算結果 · Solver Output (v0.16.9):* Status: PASS | βx=0.75, le,x=2.62 m, le/h=3.28 (SHORT) | Gov LC2: N=11800.0 kN, Mdx=1180.0, Mdy=760.0 kNm | DCR Exact=70.0% / Simp=75.3% | Shear: PASS]
  #v(0.15em)
  #text(size: 8.0pt, fill: luma(80))[*獨立核對 · Independent Ref:* β=0.75, l\_ex/h=3.281, l\_ey/b=4.375, N/(f\_cu A\_c) for LC1 (`A\_c = 600×800 = 480,000 mm²; N/(f\_cu A\_c) = 16200×10³/(80×480000) = 0.4219` · HK CoP Concrete 2013 Cl. 6.2.1 & Cl. 9.9.2.1 ductility axial ratio)]
]
#v(0.25em)
#block(
  breakable: false,
  width: 100%,
  inset: 6.8pt,
  radius: 4pt,
  stroke: 0.6pt + luma(195),
  fill: rgb("#f8fafc"),
)[
  #text(size: 9.5pt, weight: "bold", fill: report-accent)[CL4 — 圓形螺旋箍筋柱（Cl. 6.2.1.4 Eq. 6.58a/c）] #h(0.4em)
  #text(size: 8.5pt, fill: luma(90))[| Circular Ø600 Spiral Column (Cl. 6.2.1.4 Eq. 6.58a/c) (`?example=CL4`)]
  #v(0.18em)
  #text(size: 8.5pt)[*目的 · Objective:* 直徑 600 mm 圓形螺旋柱，核對有效寬度與圓柱抗剪面積、長細比及鋼筋配筋率。 #linebreak() Ø600 mm circular spiral column; verifies circular area, steel ratio ρ, and slenderness.]
  #v(0.18em)
  #text(size: 8.3pt, fill: rgb("#1e293b"))[*輸入參數 · Inputs:* Section: circular Ø600 mm, L0=4.2 m (braced), End Cond X: Top 1/Bot 1, C50, Rebar: 12T25 (ρ=2.08%)]
  #v(0.15em)
  #text(size: 8.3pt, weight: "semibold", fill: rgb("#0f4c81"))[*實算結果 · Solver Output (v0.16.9):* Status: WARN | βx=0.75, le,x=3.15 m, le/h=5.25 (SHORT) | Gov LC3: N=1100.0 kN, Mdx=380.0, Mdy=-195.0 kNm | DCR Exact=65.8% / Simp=65.8% | Shear: WARN]
  #v(0.15em)
  #text(size: 8.0pt, fill: luma(80))[*獨立核對 · Independent Ref:* A\_c = πD²/4, A\_sc, ρ% (`A\_c = π(600)²/4 = 282,743 mm²; ρ = 100·A\_sc / A\_c` · HK CoP Concrete 2013 Cl. 6.2.1.4(e)(iii) Eq. 6.58a–c)]
]
#v(0.25em)
#block(
  breakable: false,
  width: 100%,
  inset: 6.8pt,
  radius: 4pt,
  stroke: 0.6pt + luma(195),
  fill: rgb("#f8fafc"),
)[
  #text(size: 9.5pt, weight: "bold", fill: report-accent)[CL5 — 無側向支撐懸臂柱（頂部 Condition 4 自由端，β = 2.2）] #h(0.4em)
  #text(size: 8.5pt, fill: luma(90))[| Unbraced Cantilever Column (Top Cond. 4 Free End, β = 2.2) (`?example=CL5`)]
  #v(0.18em)
  #text(size: 8.5pt)[*目的 · Objective:* 500×500 mm、L\_0=4.20 m、無側向支撐（Unbraced）頂端 Condition 4 / 底端 Condition 1，Table 6.12 β=2.20，長細比 18.48 \> 10。 #linebreak() 500×500 mm, L\_0=4.20 m, unbraced Top Cond. 4 / Bot Cond. 1; Table 6.12 β=2.20, l\_e/h=18.48 \> 10 (Slender).]
  #v(0.18em)
  #text(size: 8.3pt, fill: rgb("#1e293b"))[*輸入參數 · Inputs:* Section: rectangular 500×500 mm, L0=4.2 m (unbraced), End Cond X: Top 4/Bot 1, C45, Rebar: 8T25 (ρ=1.57%)]
  #v(0.15em)
  #text(size: 8.3pt, weight: "semibold", fill: rgb("#0f4c81"))[*實算結果 · Solver Output (v0.16.9):* Status: PASS | βx=2.20, le,x=9.24 m, le/h=18.48 (SLENDER) | Gov LC1: N=1200.0 kN, Mdx=282.5, Mdy=162.5 kNm | DCR Exact=71.9% / Simp=84.5% | Shear: PASS]
  #v(0.15em)
  #text(size: 8.0pt, fill: luma(80))[*獨立核對 · Independent Ref:* β=2.20, l\_e=9.24 m, l\_e/h=18.48 \> 10 (Unbraced Slender) (`Table 6.12 (Unbraced Cond. 1 & 4): β=2.2; l\_e/h = 2.2×4.2/0.5 = 18.48 \> 10` · HK CoP Concrete 2013 Cl. 6.2.1.1(e)(ii) Table 6.12 (end rotational restraint ≠ sway bracing))]
]
#v(0.25em)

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
  breakable: false,
  width: 100%,
  inset: 6.8pt,
  radius: 4pt,
  stroke: 0.6pt + luma(195),
  fill: rgb("#f8fafc"),
)[
  #text(size: 9.5pt, weight: "bold", fill: report-accent)[SL1 — 單向簡支寫字樓樓板（面荷載 → 1 m 板帶與自重切換）] #h(0.4em)
  #text(size: 8.5pt, fill: luma(90))[| One-Way Simply-Supported Office Slab (Area → 1 m Strip & SW Toggle) (`?example=SL1`)]
  #v(0.18em)
  #text(size: 8.5pt)[*目的 · Objective:* 4.0×9.0 m、h=175 mm、C35，核對自重 4.2875 kPa、設計面荷載 n=12.9025 kPa 及簡支跨中彎矩 n L\_x²/8。 #linebreak() 4.0×9.0 m, h=175 mm, C35; checks SW=4.2875 kPa, n=12.9025 kPa, and midspan M = n L\_x²/8.]
  #v(0.18em)
  #text(size: 8.3pt, fill: rgb("#1e293b"))[*輸入參數 · Inputs:* Type: one-way (Case case1\_interior), 4×9 m, h=175 mm, C35, Finishes=1.5 / Qk=3 kPa, SW=ON]
  #v(0.15em)
  #text(size: 8.3pt, weight: "semibold", fill: rgb("#0f4c81"))[*實算結果 · Solver Output (v0.16.9):* Status: WARN | SW=4.287 kPa | n\_ULS=12.902 kPa (SW OFF: 6.900 kPa) | M\_max=25.80 kNm/m | As,req/prov=0/393 mm²/m | Shear: v=0.179/0.736 MPa (WARN) | Defl: 27.8/33.2 (PASS) | wk=0.106 mm]
  #v(0.15em)
  #text(size: 8.0pt, fill: luma(80))[*獨立核對 · Independent Ref:* SW (kPa), n\_ULS (kPa), M\_mid (kN·m/m), Δn when SW OFF (`g\_sw = 24.5×0.175 = 4.2875 kPa; n = 1.4(4.2875+1.5)+1.6(3.0) = 12.9025 kPa; M = n·4²/8 = 25.805 kN·m/m` · One-way simply supported slab, CoP Concrete 2013 Cl. 6.1.3)]
  #text(size: 8.5pt, fill: rgb("#92400e"))[*只改一項練習 · Single-Parameter Exercise:* 關閉自重後 n\_ULS 減少 1.4×4.2875 = 6.0025 kPa（由 12.9025 → 6.9000 kPa），跨中彎矩減至 13.800 kN·m/m。 / Toggling self-weight OFF reduces n\_ULS by 1.4×4.2875 = 6.0025 kPa (12.9025 → 6.9000 kPa); M\_mid drops to 13.800 kN·m/m.]
]
#v(0.25em)
#block(
  breakable: false,
  width: 100%,
  inset: 6.8pt,
  radius: 4pt,
  stroke: 0.6pt + luma(195),
  fill: rgb("#f8fafc"),
)[
  #text(size: 9.5pt, weight: "bold", fill: report-accent)[SL2 — 雙向受約束住宅樓板（Table 6.6 Case 4，l\_y/l\_x = 1.20）] #h(0.4em)
  #text(size: 8.5pt, fill: luma(90))[| Two-Way Restrained Residential Slab (Table 6.6 Case 4, l\_y/l\_x = 1.20) (`?example=SL2`)]
  #v(0.18em)
  #text(size: 8.5pt)[*目的 · Objective:* 5.0×6.0 m、h=175 mm、Case 4（兩鄰邊不連續），採用 Table 6.6 雙向板係數（不套用單向板公式）。 #linebreak() 5.0×6.0 m, h=175 mm, Case 4 (2 adj. discontinuous); uses Table 6.6 two-way coefficients directly.]
  #v(0.18em)
  #text(size: 8.3pt, fill: rgb("#1e293b"))[*輸入參數 · Inputs:* Type: two-way (Case case4\_two\_adj\_disc), 5×6 m, h=175 mm, C35, Finishes=1.5 / Qk=2.5 kPa, SW=ON]
  #v(0.15em)
  #text(size: 8.3pt, weight: "semibold", fill: rgb("#0f4c81"))[*實算結果 · Solver Output (v0.16.9):* Status: WARN | SW=4.287 kPa | n\_ULS=12.102 kPa (SW OFF: 6.100 kPa) | M\_max=19.06 kNm/m | As,req/prov=187/449 mm²/m | Shear: v=0.198/0.736 MPa (WARN) | Defl: 34.7/46.0 (PASS) | wk=0.038 mm]
  #v(0.15em)
  #text(size: 8.0pt, fill: luma(80))[*獨立核對 · Independent Ref:* n\_ULS = 12.1025 kPa; Table 6.6 Case 4 (l\_y/l\_x=1.2) β\_sx⁻ = 0.063 → M = 19.061 kN·m/m (`n = 1.4(4.2875+1.5)+1.6(2.5) = 12.1025 kPa; m\_sx⁻ = 0.063 × n × 5.0²` · Two-way restrained slab, CoP Concrete 2013 Table 6.6 Case 4)]
]
#v(0.25em)
#block(
  breakable: false,
  width: 100%,
  inset: 6.8pt,
  radius: 4pt,
  stroke: 0.6pt + luma(195),
  fill: rgb("#f8fafc"),
)[
  #text(size: 9.5pt, weight: "bold", fill: report-accent)[SL3 — 外挑懸臂露台樓板（單向懸臂 L\_x = 2.00 m）] #h(0.4em)
  #text(size: 8.5pt, fill: luma(90))[| One-Way Cantilever Balcony Slab (L\_x = 2.00 m) (`?example=SL3`)]
  #v(0.18em)
  #text(size: 8.5pt)[*目的 · Objective:* 2.0 m 懸臂板、h=200 mm、C40，核對根部負彎矩 n L\_x²/2 與單向抗剪 V = n L\_x。 #linebreak() 2.0 m cantilever slab, h=200 mm, C40; checks root hogging moment n L\_x²/2 and shear V = n L\_x.]
  #v(0.18em)
  #text(size: 8.3pt, fill: rgb("#1e293b"))[*輸入參數 · Inputs:* Type: one-way (Case case1\_interior), 2×5 m, h=200 mm, C40, Finishes=2 / Qk=4 kPa, SW=ON]
  #v(0.15em)
  #text(size: 8.3pt, weight: "semibold", fill: rgb("#0f4c81"))[*實算結果 · Solver Output (v0.16.9):* Status: FAIL | SW=4.900 kPa | n\_ULS=16.060 kPa (SW OFF: 9.200 kPa) | M\_max=32.12 kNm/m | As,req/prov=0/393 mm²/m | Shear: v=0.196/0.713 MPa (WARN) | Defl: 12.2/11.3 (FAIL) | wk=0.123 mm]
  #v(0.15em)
  #text(size: 8.0pt, fill: luma(80))[*獨立核對 · Independent Ref:* g\_sw=4.90 kPa, n\_ULS=16.06 kPa, M\_root = n L²/2 = 32.12 kN·m/m (`g\_sw = 24.5×0.2 = 4.90 kPa; n = 1.4(6.90)+1.6(4.0) = 16.06 kPa; M = 16.06×2²/2 = 32.12 kN·m/m` · Cantilever solid slab, CoP Concrete 2013 Cl. 6.1.3 & Cl. 9.4)]
]
#v(0.25em)
#block(
  breakable: false,
  width: 100%,
  inset: 6.8pt,
  radius: 4pt,
  stroke: 0.6pt + luma(195),
  fill: rgb("#f8fafc"),
)[
  #text(size: 9.5pt, weight: "bold", fill: report-accent)[SL4 — 商廈無梁樓蓋連柱帽落板與開孔沖切（Cl. 6.1.5.7）] #h(0.4em)
  #text(size: 8.5pt, fill: luma(90))[| Commercial Flat Slab with Drop Panel & Opening Punching (Cl. 6.1.5.7) (`?example=SL4`)]
  #v(0.18em)
  #text(size: 8.5pt)[*目的 · Objective:* 8.0×8.0 m、h=275 mm 連 125 mm Drop Panel 及 400×400 開孔，核對柱周界 Eq. 6.42 剪應力與多圈沖切。 #linebreak() 8.0×8.0 m, h=275 mm with 125 mm drop & 400×400 opening; checks column-face Eq. 6.42 and punching rings.]
  #v(0.18em)
  #text(size: 8.3pt, fill: rgb("#1e293b"))[*輸入參數 · Inputs:* Type: flat-slab (Case case1\_interior), 8×8 m, h=275 mm, C45, Finishes=2.5 / Qk=4 kPa, SW=ON]
  #v(0.15em)
  #text(size: 8.3pt, weight: "semibold", fill: rgb("#0f4c81"))[*實算結果 · Solver Output (v0.16.9):* Status: WARN | SW=6.737 kPa | n\_ULS=19.332 kPa (SW OFF: 9.900 kPa) | M\_max=141.56 kNm/m | As,req/prov=889/1340 mm²/m | Shear: v=0.359/0.841 MPa (PASS) | Punch: WARN | Defl: 33.8/36.9 (WARN) | wk=0.157 mm]
  #v(0.15em)
  #text(size: 8.0pt, fill: luma(80))[*獨立核對 · Independent Ref:* SW=6.7375 kPa, n\_ULS=19.3325 kPa, Punching applicable = true (`g\_sw = 24.5×0.275 = 6.7375 kPa; n = 1.4(6.7375+2.5)+1.6(4.0) = 19.3325 kPa` · Flat slab with drop panel & opening, CoP Concrete 2013 Cl. 6.1.5.6–6.1.5.7 Fig. 6.14)]
]
#v(0.25em)
#block(
  breakable: false,
  width: 100%,
  inset: 6.8pt,
  radius: 4pt,
  stroke: 0.6pt + luma(195),
  fill: rgb("#f8fafc"),
)[
  #text(size: 9.5pt, weight: "bold", fill: report-accent)[SL5 — 停車場大跨度井字／密肋樓板（Cl. 6.1.4 Waffle Slab）] #h(0.4em)
  #text(size: 8.5pt, fill: luma(90))[| Carpark Long-Span Waffle / Ribbed Slab (Cl. 6.1.4) (`?example=SL5`)]
  #v(0.18em)
  #text(size: 8.5pt)[*目的 · Objective:* 9.6×9.6 m、總厚 450 mm（100 mm 翼緣 + 175 mm 肋寬 \@ 900 mm），核對等效自重與肋部單向抗剪。 #linebreak() 9.6×9.6 m, h=450 mm (100 mm topping + 175 mm ribs \@ 900 mm); checks waffle equivalent self-weight and rib shear.]
  #v(0.18em)
  #text(size: 8.3pt, fill: rgb("#1e293b"))[*輸入參數 · Inputs:* Type: waffle (Case case1\_interior), 9.6×9.6 m, h=450 mm, C40, Finishes=1.5 / Qk=2.5 kPa, SW=ON]
  #v(0.15em)
  #text(size: 8.3pt, weight: "semibold", fill: rgb("#0f4c81"))[*實算結果 · Solver Output (v0.16.9):* Status: WARN | SW=5.460 kPa | n\_ULS=13.745 kPa (SW OFF: 6.100 kPa) | M\_max=60.87 kNm/m | As,req/prov=359/2094 mm²/m | Shear: v=0.506/1.014 MPa (WARN) | Punch: WARN | Defl: 23.6/42.0 (PASS) | wk=0.028 mm]
  #v(0.15em)
  #text(size: 8.0pt, fill: luma(80))[*獨立核對 · Independent Ref:* Waffle equivalent thickness & n\_ULS (Cl. 6.1.4) (`h\_eq = t\_top + (h - t\_top)·(2 s b\_w - b\_w²)/s² = 0.1 + 0.35×(2·0.9·0.175 - 0.175²)/0.9² = 0.2229 m` · Two-way waffle slab, CoP Concrete 2013 Cl. 6.1.4)]
]
#v(0.25em)

= 結構牆／剪力牆模組指南與 5 個實算例子 · Structural Wall Workspace (WL1–WL5)

分析單片固定底懸臂結構牆在頂部軸力、側向推力、均布風壓及自重（24.5 kN/m³）下的全高軸力、剪力與彎矩包絡，自動尋找反向側荷載引起的內部 V=0 極值點（WL2）。自 v0.13.0 起進一步補齊 HKCP-2020 Cl. 6.2.2 短牆／長細軸壓、24 層面內壓彎應變協調、面內抗剪、Cl. 9.6.2 豎向筋、Cl. 9.6.3 水平筋與 Cl. 9.9.3.1 軸壓比檢核。當牆長厚比 L/t ≤ 4.0（如 WL4）時觸發 Fail-Closed 封鎖，依 Cl. 6.2.1.1 提示改按柱設計。

#text(fill: luma(70))[Analyzes fixed-base cantilevered RC shear walls under top axial/horizontal loads, lateral pressure, and self-weight (24.5 kN/m³), locating interior V=0 extrema (WL2). Since v0.13.0, also covers Cl. 6.2.2 short/slender axial capacity, 24-layer in-plane strain-compatibility flexure, in-plane shear, Cl. 9.6.2/9.6.3 vertical & horizontal detailing, and Cl. 9.9.3.1 axial ratio. Enforces a Fail-Closed block when L/t \<= 4.0 (WL4, Cl. 6.2.1.1).]

== 五個單一數據源實算例題 · Five Single-Source Worked Examples

#block(
  breakable: false,
  width: 100%,
  inset: 6.8pt,
  radius: 4pt,
  stroke: 0.6pt + luma(195),
  fill: rgb("#f8fafc"),
)[
  #text(size: 9.5pt, weight: "bold", fill: report-accent)[WL1 — 標準 6 m 懸臂剪力牆（底部控制彎矩與同截面 N/V/M）] #h(0.4em)
  #text(size: 8.5pt, fill: luma(90))[| Standard 6 m Cantilever Shear Wall (Base-Governing N/V/M) (`?example=WL1`)]
  #v(0.18em)
  #text(size: 8.5pt)[*目的 · Objective:* H=6 m、L=3 m、t=250 mm，核對底部 z=0 m 帶符號全牆內力 N=954.35 kN、V=240 kN、M=1080 kN·m 及每米豎筋。 #linebreak() H=6 m, L=3 m, t=250 mm; checks base z=0 signed full-wall N=954.35 kN, V=240 kN, M=1080 kN·m and per-m bars.]
  #v(0.18em)
  #text(size: 8.3pt, fill: rgb("#1e293b"))[*輸入參數 · Inputs:* L=3 m, t=250 mm (L/t=12.00), H=6 m, N\_top=800 kN, H\_top=120 kN, w=20 kN/m, SW=ON, Bars: 2×T12\@200 (cut z=0 m)]
  #v(0.15em)
  #text(size: 8.3pt, weight: "semibold", fill: rgb("#0f4c81"))[*實算結果 · Solver Output (v0.16.9):* Valid: YES | Cut z=0 m: N=954.35 kN, V=240.00 kN, M=1080.00 kNm | |M|\_max=1080.00 kNm | Detailing: SATISFIED (As,prov=1131 / min=1000 mm²/m)]
  #v(0.15em)
  #text(size: 8.0pt, fill: luma(80))[*獨立核對 · Independent Ref:* z=0: N=954.35 kN, V=240.00 kN, M=1080.00 kN·m (First-Order Only) (`w\_d = 1.4×24.5×3×0.25 = 25.725 kN/m; N(0)=800+6×25.725; V(0)=120+20×6; M(0)=120×6+20×6²/2` · Cantilever wall L/t=12 \> 4; first-order actions only (no full-wall capacity verdict))]
  #text(size: 8.5pt, fill: rgb("#92400e"))[*只改一項練習 · Single-Parameter Exercise:* 關閉自重後僅 N(0) 由 954.35 減至 800.00 kN；水平剪力 V=240 kN 與彎矩 M=1080 kN·m 完全不變（見 WL3）。 / Switching self-weight OFF changes only N(0) from 954.35 to 800.00 kN; V=240 kN and M=1080 kN·m stay identical (see WL3).]
]
#v(0.25em)
#block(
  breakable: false,
  width: 100%,
  inset: 6.8pt,
  radius: 4pt,
  stroke: 0.6pt + luma(195),
  fill: rgb("#f8fafc"),
)[
  #text(size: 9.5pt, weight: "bold", fill: report-accent)[WL2 — 反向頂部水平力 — 牆身內部 V = 0 控制極值截面] #h(0.4em)
  #text(size: 8.5pt, fill: luma(90))[| Reversing Tip Lateral Force — Interior V = 0 Moment Extremum (`?example=WL2`)]
  #v(0.18em)
  #text(size: 8.5pt)[*目的 · Objective:* P=-30 kN 與 q=+10 kN/m 反向作用，於牆身內部 z=3.00 m 出現剪力過零點 V=0 與最大負彎矩 M=-45.00 kN·m。 #linebreak() Opposing P=-30 kN & q=+10 kN/m produces an interior V=0 stationary point at z=3.00 m with M=-45.00 kN·m.]
  #v(0.18em)
  #text(size: 8.3pt, fill: rgb("#1e293b"))[*輸入參數 · Inputs:* L=3 m, t=250 mm (L/t=12.00), H=6 m, N\_top=600 kN, H\_top=-30 kN, w=10 kN/m, SW=ON, Bars: 2×T12\@200 (cut z=3 m)]
  #v(0.15em)
  #text(size: 8.3pt, weight: "semibold", fill: rgb("#0f4c81"))[*實算結果 · Solver Output (v0.16.9):* Valid: YES | Cut z=3 m: N=677.17 kN, V=0.00 kN, M=-45.00 kNm | |M|\_max=45.00 kNm | Detailing: SATISFIED (As,prov=1131 / min=1000 mm²/m)]
  #v(0.15em)
  #text(size: 8.0pt, fill: luma(80))[*獨立核對 · Independent Ref:* z\* = H + P/q = 3.00 m: V(3)=0 kN, M(3)=-45.00 kN·m (Governing |M|) (`V(z) = -30 + 10(6-z) = 0 ⇒ z=3.0 m; M(3) = -30×3 + 10×3²/2 = -45.0 kN·m` · Interior moment extremum discovery under reversing lateral loads)]
]
#v(0.25em)
#block(
  breakable: false,
  width: 100%,
  inset: 6.8pt,
  radius: 4pt,
  stroke: 0.6pt + luma(195),
  fill: rgb("#f8fafc"),
)[
  #text(size: 9.5pt, weight: "bold", fill: report-accent)[WL3 — 關閉自重對照算例 — 驗證 V / M 嚴格不變] #h(0.4em)
  #text(size: 8.5pt, fill: luma(90))[| Self-Weight OFF Reference — Verifying V & M Invariance (`?example=WL3`)]
  #v(0.18em)
  #text(size: 8.5pt)[*目的 · Objective:* 與 WL1 同幾何及水平荷載但關閉自重，核對 N(0)=800.00 kN、V(0)=240.00 kN、M(0)=1080.00 kN·m。 #linebreak() Same geometry & lateral loads as WL1 with self-weight OFF; verifies N(0)=800 kN while V and M remain unchanged.]
  #v(0.18em)
  #text(size: 8.3pt, fill: rgb("#1e293b"))[*輸入參數 · Inputs:* L=3 m, t=250 mm (L/t=12.00), H=6 m, N\_top=800 kN, H\_top=120 kN, w=20 kN/m, SW=OFF, Bars: 2×T12\@200 (cut z=0 m)]
  #v(0.15em)
  #text(size: 8.3pt, weight: "semibold", fill: rgb("#0f4c81"))[*實算結果 · Solver Output (v0.16.9):* Valid: YES | Cut z=0 m: N=800.00 kN, V=240.00 kN, M=1080.00 kNm | |M|\_max=1080.00 kNm | Detailing: SATISFIED (As,prov=1131 / min=1000 mm²/m)]
  #v(0.15em)
  #text(size: 8.0pt, fill: luma(80))[*獨立核對 · Independent Ref:* z=0: N=800.00 kN (SW=0), V=240.00 kN, M=1080.00 kN·m (`w\_d = 0 ⇒ N(0) = N\_t = 800 kN; V(0), M(0) identical to WL1` · Self-weight isolation check)]
]
#v(0.25em)
#block(
  breakable: false,
  width: 100%,
  inset: 6.8pt,
  radius: 4pt,
  stroke: 0.6pt + luma(195),
  fill: rgb("#f8fafc"),
)[
  #text(size: 9.5pt, weight: "bold", fill: report-accent)[WL4 — 牆長厚比門檻 L/t = 4.00 — 阻斷牆體分析（Cl. 1.4.4）] #h(0.4em)
  #text(size: 8.5pt, fill: luma(90))[| Wall Aspect Gate L/t = 4.00 — Wall Analysis Blocked (Cl. 1.4.4) (`?example=WL4`)]
  #v(0.18em)
  #text(size: 8.5pt)[*目的 · Objective:* L=1.0 m、t=250 mm（L/t = 4.0 ≤ 4），依 Cl. 1.4.4 歸類為柱而非牆，觸發 Fail-Closed 阻斷內力圖並隱藏牆身結果。 #linebreak() L=1.0 m, t=250 mm (L/t = 4.0 ≤ 4); classified as column per Cl. 1.4.4, triggering fail-closed wall analysis gate.]
  #v(0.18em)
  #text(size: 8.3pt, fill: rgb("#1e293b"))[*輸入參數 · Inputs:* L=1 m, t=250 mm (L/t=4.00), H=4 m, N\_top=400 kN, H\_top=50 kN, w=10 kN/m, SW=ON, Bars: 2×T12\@200 (cut z=0 m)]
  #v(0.15em)
  #text(size: 8.3pt, weight: "semibold", fill: rgb("#0f4c81"))[*實算結果 · Solver Output (v0.16.9):* BLOCKED (Fail-Closed: L/t = 4.00 ≤ 4.0 per Cl. 6.2.1.1 — N/V/M outputs intentionally suppressed; design as Column)]
  #v(0.15em)
  #text(size: 8.0pt, fill: luma(80))[*獨立核對 · Independent Ref:* valid = false, L/t = 4.00 ≤ 4 (Blocked per CoP Cl. 1.4.4) (`L/t = 1000 / 250 = 4.00 ≤ 4 ⇒ Column classification, wall analysis blocked` · HK CoP Concrete 2013 Cl. 1.4.4 (Wall requires L/t \> 4))]
]
#v(0.25em)
#block(
  breakable: false,
  width: 100%,
  inset: 6.8pt,
  radius: 4pt,
  stroke: 0.6pt + luma(195),
  fill: rgb("#f8fafc"),
)[
  #text(size: 9.5pt, weight: "bold", fill: report-accent)[WL5 — 高牆每米豎筋面積不足與超間距局部不符（Cl. 9.6.2）] #h(0.4em)
  #text(size: 8.5pt, fill: luma(90))[| Tall Wall Local Vertical Bar Area & Spacing Fail (Cl. 9.6.2) (`?example=WL5`)]
  #v(0.18em)
  #text(size: 8.5pt)[*目的 · Objective:* H=8 m、L=4 m、t=300 mm 配 T10\@450 EF，實配 349 mm²/m \< 最小 1200 mm²/m 且 450 \> 400 mm，觸發 LOCAL FAIL。 #linebreak() H=8 m, L=4 m, t=300 mm with T10\@450 EF; 349 \< 1200 mm²/m and s=450 \> 400 mm triggers LOCAL FAIL.]
  #v(0.18em)
  #text(size: 8.3pt, fill: rgb("#1e293b"))[*輸入參數 · Inputs:* L=4 m, t=300 mm (L/t=13.33), H=8 m, N\_top=1200 kN, H\_top=150 kN, w=25 kN/m, SW=ON, Bars: 2×T10\@450 (cut z=0 m)]
  #v(0.15em)
  #text(size: 8.3pt, weight: "semibold", fill: rgb("#0f4c81"))[*實算結果 · Solver Output (v0.16.9):* Valid: YES | Cut z=0 m: N=1529.28 kN, V=350.00 kN, M=2000.00 kNm | |M|\_max=2000.00 kNm | Detailing: NOT\_SATISFIED (As,prov=349 / min=1200 mm²/m)]
  #v(0.15em)
  #text(size: 8.0pt, fill: luma(80))[*獨立核對 · Independent Ref:* A\_s,prov = 349.07 mm²/m \< A\_s,min = 1200 mm²/m (0.4%); s = 450 \> 400 mm ⇒ FAIL (`A\_s = 2×(π·10²/4)×(1000/450) = 349.07 mm²/m; A\_min = 0.004×300×1000 = 1200 mm²/m` · HK CoP Concrete 2013 Cl. 9.6.2 & Table 9.1 (local vertical bar check only))]
]
#v(0.25em)

= 樓梯模組指南、ST1 基準與 5 個實算例子 · Staircase Workspace & Examples (ST1–ST5)

分析簡支直跑鋼筋混凝土樓梯（CoP Concrete 2013 Cl. 6.6.1.3），將斜腰板與三角踏步自重精確換算至水平投影面，計算有效跨度 L\_eff = min(中心距, 淨跨 + d)，同步繪製局部斜向 BMD／SFD／AFD 並區分 1 m 單位板帶反力與全梯寬 B 總反力。ST1 基準固定為面層 1.0 kPa（w\_ULS = 18.042 kN/m、M\_max = 29.228 kN·m/m），並附「只改一項至 1.5 kPa」練習對照（18.742 kN/m、30.362 kN·m/m）。

#text(fill: luma(70))[Designs simply-supported longitudinal RC stair flights (Cl. 6.6.1.3), projecting inclined waist and triangular steps onto horizontal plan, computing L\_eff = min(c/c, clear + d), plotting inclined local BMD/SFD/AFD, and distinguishing 1 m strip vs full-width B reactions. Maintains ST1 1.0 kPa baseline + 1.5 kPa single-parameter exercise.]

== 五個單一數據源實算例題 · Five Single-Source Worked Examples

#block(
  breakable: false,
  width: 100%,
  inset: 6.8pt,
  radius: 4pt,
  stroke: 0.6pt + luma(195),
  fill: rgb("#f8fafc"),
)[
  #text(size: 9.5pt, weight: "bold", fill: report-accent)[ST1 — 標準 12 級直線梯段（基準算例 · 面層 1.0 kPa）] #h(0.4em)
  #text(size: 8.5pt, fill: luma(90))[| Standard 12-Step Straight Flight (Baseline · Finishes 1.0 kPa) (`?example=ST1`)]
  #v(0.18em)
  #text(size: 8.5pt)[*目的 · Objective:* 12 級 r=150/g=300 mm、t=200 mm、B=1.2 m、面層 1.0 kPa、活載 4.0 kPa；核對水平投影自重 7.316 kPa、w\_ULS=18.042 kN/m、M\_max=29.228 kN·m/m 與斜面局部 V/N。 #linebreak() 12 steps r=150/g=300 mm, t=200 mm, B=1.2 m, finishes 1.0 kPa, Q\_k 4.0 kPa; checks plan SW=7.316 kPa, w\_ULS=18.042 kN/m, M\_max=29.228 kN·m/m, and inclined V/N.]
  #v(0.18em)
  #text(size: 8.3pt, fill: rgb("#1e293b"))[*輸入參數 · Inputs:* 12 risers × R=150 mm / G=300 mm, Waist=200 mm, Width B=1.2 m, Bearings=150/150 mm, Finishes=1 kPa, Qk=4 kPa, SW=ON, T12\@150]
  #v(0.15em)
  #text(size: 8.3pt, weight: "semibold", fill: rgb("#0f4c81"))[*實算結果 · Solver Output (v0.16.9):* L\_eff=3.600 m (slope 26.6°) | SW\_plan=7.316 kPa | w\_ULS=18.042 kN/m | M\_max=29.228 kNm/m | R\_strip=32.48 kN/m (Full B: 38.97 kN) | Flexure: CONDITIONAL\_PASS (As,req=419 / prov=754 mm²/m) || Single-Param Exercise (Finishes 1.0→1.5 kPa): w\_ULS=18.742 kN/m, M\_max=30.362 kNm/m]
  #v(0.15em)
  #text(size: 8.0pt, fill: luma(80))[*獨立核對 · Independent Ref:* SW=7.3159 kPa, w\_ULS=18.0422 kN/m, M\_max=29.2284 kN·m/m, R\_strip=32.476 kN/m, R\_total=38.971 kN (`cosθ=0.30/√(0.30²+0.15²); g\_sw=24.5(0.20/cosθ+0.075)=7.31587 kPa; w\_u=1.4(g\_sw+1.0)+1.6(4.0)=18.0422 kN/m` · Simply-supported straight flight, CoP Concrete 2013 Cl. 6.6.1–6.6.2 (finishes=1.0 kPa baseline))]
  #text(size: 8.5pt, fill: rgb("#92400e"))[*只改一項練習 · Single-Parameter Exercise:* 只把面層恆載由 1.0 改為 1.5 kPa（跨度與坡度不變）：w\_ULS 由 18.0422 增至 18.7422 kN/m（+0.700 kN/m），跨中彎矩增至 30.3624 kN·m/m。 / Changing ONLY finishes from 1.0 to 1.5 kPa (span & slope unchanged): w\_ULS increases from 18.0422 to 18.7422 kN/m (+0.700 kN/m); M\_max becomes 30.3624 kN·m/m.]
]
#v(0.25em)
#block(
  breakable: false,
  width: 100%,
  inset: 6.8pt,
  radius: 4pt,
  stroke: 0.6pt + luma(195),
  fill: rgb("#f8fafc"),
)[
  #text(size: 9.5pt, weight: "bold", fill: report-accent)[ST2 — 商廈高人流寬梯段（Q\_k = 5.0 kPa · B = 1.80 m）] #h(0.4em)
  #text(size: 8.5pt, fill: luma(90))[| High-Occupancy Commercial Flight (Q\_k = 5.0 kPa · B = 1.80 m) (`?example=ST2`)]
  #v(0.18em)
  #text(size: 8.5pt)[*目的 · Objective:* 14 級 r=160/g=280 mm、t=225 mm、B=1.80 m、C40、T16\@150，核對每米板帶反力與全梯寬 1.8 m 總反力分列。 #linebreak() 14 steps r=160/g=280 mm, t=225 mm, B=1.80 m, C40, T16\@150; separates per-m strip reaction from full 1.8 m flight reaction.]
  #v(0.18em)
  #text(size: 8.3pt, fill: rgb("#1e293b"))[*輸入參數 · Inputs:* 14 risers × R=160 mm / G=280 mm, Waist=225 mm, Width B=1.8 m, Bearings=150/150 mm, Finishes=1 kPa, Qk=5 kPa, SW=ON, T16\@150]
  #v(0.15em)
  #text(size: 8.3pt, weight: "semibold", fill: rgb("#0f4c81"))[*實算結果 · Solver Output (v0.16.9):* L\_eff=3.920 m (slope 29.7°) | SW\_plan=8.309 kPa | w\_ULS=21.033 kN/m | M\_max=40.400 kNm/m | R\_strip=41.22 kN/m (Full B: 74.20 kN) | Flexure: CONDITIONAL\_PASS (As,req=509 / prov=1340 mm²/m)]
  #v(0.15em)
  #text(size: 8.0pt, fill: luma(80))[*獨立核對 · Independent Ref:* w\_ULS, M\_max, R\_strip vs R\_full = B × R\_strip (`cosθ=0.28/√(0.28²+0.16²); L\_eff = min(L\_clear+s\_avg, L\_clear+d); R\_full = 1.8 × R\_strip` · CoP Concrete 2013 Cl. 6.6.1.3 & DIL 2011 Class 8 Table 3.9)]
]
#v(0.25em)
#block(
  breakable: false,
  width: 100%,
  inset: 6.8pt,
  radius: 4pt,
  stroke: 0.6pt + luma(195),
  fill: rgb("#f8fafc"),
)[
  #text(size: 9.5pt, weight: "bold", fill: report-accent)[ST3 — 寬支承墊塊有效跨度控制（淨跨 + 有效深度 d 控制）] #h(0.4em)
  #text(size: 8.5pt, fill: luma(90))[| Wide Bearing Effective Span Control (Clear Span + d Governs) (`?example=ST3`)]
  #v(0.18em)
  #text(size: 8.5pt)[*目的 · Objective:* 上下支承寬各 300 mm（中心距 3.600 m、淨跨 3.300 m），令「淨跨 + d = 3.469 m」小於「中心距 3.600 m」，觸發 Cl. 6.6.1.3 較小值分支。 #linebreak() 300 mm lower/upper bearings (3.600 m c/c, 3.300 m clear) make clear span + d (3.469 m) \< 3.600 m c/c, governing Cl. 6.6.1.3.]
  #v(0.18em)
  #text(size: 8.3pt, fill: rgb("#1e293b"))[*輸入參數 · Inputs:* 12 risers × R=150 mm / G=300 mm, Waist=200 mm, Width B=1.2 m, Bearings=300/300 mm, Finishes=1 kPa, Qk=4 kPa, SW=ON, T12\@150]
  #v(0.15em)
  #text(size: 8.3pt, weight: "semibold", fill: rgb("#0f4c81"))[*實算結果 · Solver Output (v0.16.9):* L\_eff=3.469 m (slope 26.6°) | SW\_plan=7.316 kPa | w\_ULS=18.042 kN/m | M\_max=27.140 kNm/m | R\_strip=31.29 kN/m (Full B: 37.55 kN) | Flexure: CONDITIONAL\_PASS (As,req=389 / prov=754 mm²/m)]
  #v(0.15em)
  #text(size: 8.0pt, fill: luma(80))[*獨立核對 · Independent Ref:* L\_eff = min(3.600, 3.300+0.169) = 3.469 m (Clear+d governs) (`d = 200 - 25 - 12/2 = 169 mm; L\_clear = 3.600 - 0.300 = 3.300 m; L\_eff = min(3.600, 3.469) = 3.469 m` · HK CoP Concrete 2013 Cl. 6.6.1.3 effective span)]
]
#v(0.25em)
#block(
  breakable: false,
  width: 100%,
  inset: 6.8pt,
  radius: 4pt,
  stroke: 0.6pt + luma(195),
  fill: rgb("#f8fafc"),
)[
  #text(size: 9.5pt, weight: "bold", fill: report-accent)[ST4 — 薄腰板疏配筋觸發局部彎曲不足（LOCAL FAIL）] #h(0.4em)
  #text(size: 8.5pt, fill: luma(90))[| Thin Waist Under-Reinforced Flight (LOCAL FAIL) (`?example=ST4`)]
  #v(0.18em)
  #text(size: 8.5pt)[*目的 · Objective:* 15 級、腰板僅 150 mm、T10\@250（314 mm²/m），跨中彎曲需求超越實配鋼筋，核對條件式 LOCAL FAIL 不被誤判。 #linebreak() 15 steps, 150 mm waist, T10\@250 (314 mm²/m); flexural demand exceeds provided steel, asserting conditional LOCAL FAIL.]
  #v(0.18em)
  #text(size: 8.3pt, fill: rgb("#1e293b"))[*輸入參數 · Inputs:* 15 risers × R=165 mm / G=275 mm, Waist=150 mm, Width B=1.2 m, Bearings=150/150 mm, Finishes=1 kPa, Qk=4 kPa, SW=ON, T10\@250]
  #v(0.15em)
  #text(size: 8.3pt, weight: "semibold", fill: rgb("#0f4c81"))[*實算結果 · Solver Output (v0.16.9):* L\_eff=4.095 m (slope 31.0°) | SW\_plan=6.307 kPa | w\_ULS=16.630 kN/m | M\_max=34.858 kNm/m | R\_strip=34.05 kN/m (Full B: 40.86 kN) | Flexure: FAIL (As,req=729 / prov=314 mm²/m)]
  #v(0.15em)
  #text(size: 8.0pt, fill: luma(80))[*獨立核對 · Independent Ref:* A\_s,prov = 314.16 mm²/m \< A\_s,req ⇒ flexureStatus = fail (`A\_s,prov = (π·10²/4)×(1000/250) = 314.16 mm²/m \< A\_s,req` · Conditional midspan flexure failure verification)]
]
#v(0.25em)
#block(
  breakable: false,
  width: 100%,
  inset: 6.8pt,
  radius: 4pt,
  stroke: 0.6pt + luma(195),
  fill: rgb("#f8fafc"),
)[
  #text(size: 9.5pt, weight: "bold", fill: report-accent)[ST5 — 窄梯寬 B = 0.80 m 寬度邊界與關閉自重敏感度] #h(0.4em)
  #text(size: 8.5pt, fill: luma(90))[| Narrow Flight B = 0.80 m & Self-Weight OFF Sensitivity (`?example=ST5`)]
  #v(0.18em)
  #text(size: 8.5pt)[*目的 · Objective:* B=0.80 m \< 1.0 m 且關閉自重，核對每米設計荷載降至 1.4×1.0+1.6×4.0 = 7.80 kN/m 與全梯寬反力 0.80×R\_strip。 #linebreak() B=0.80 m \< 1.0 m with self-weight OFF; verifies w\_ULS = 7.80 kN/m and full-flight reaction = 0.80 × R\_strip.]
  #v(0.18em)
  #text(size: 8.3pt, fill: rgb("#1e293b"))[*輸入參數 · Inputs:* 12 risers × R=150 mm / G=300 mm, Waist=200 mm, Width B=0.8 m, Bearings=150/150 mm, Finishes=1 kPa, Qk=4 kPa, SW=OFF, T12\@150]
  #v(0.15em)
  #text(size: 8.3pt, weight: "semibold", fill: rgb("#0f4c81"))[*實算結果 · Solver Output (v0.16.9):* L\_eff=3.600 m (slope 26.6°) | SW\_plan=0.000 kPa | w\_ULS=7.800 kN/m | M\_max=12.636 kNm/m | R\_strip=14.04 kN/m (Full B: 11.23 kN) | Flexure: NOT\_ASSESSED (As,req=— / prov=754 mm²/m)]
  #v(0.15em)
  #text(size: 8.0pt, fill: luma(80))[*獨立核對 · Independent Ref:* w\_ULS = 7.800 kN/m, M\_max = 12.636 kN·m/m, R\_full = 0.80 × R\_strip (`SW OFF ⇒ w\_u = 1.4(1.0)+1.6(4.0) = 7.80 kN/m; M\_max = 7.80×3.6²/8 = 12.636 kN·m/m` · Self-weight OFF isolation & narrow-width Cl. 6.6.1.1 / strip scaling check)]
]
#v(0.25em)

= 獨立基礎模組指南（含 CEDD Geoguides 1–7）與 5 個實算例子 · Pad Footing Workspace (PF1–PF5)

第 6 個核心構件：單柱剛性矩形鋼筋混凝土獨立基礎，依據屋宇署《基礎作業守則 2017（2024 版 + 2025 年 9 月修訂）》Cl. 4.2–4.4.1、《混凝土作業守則 2013（2020 版）》Cl. 6.7.1–6.7.2 及土木工程拓展署（CEDD）Geoguides 1–7 岩土工程指南。自 v0.16.1 起，匯入舊檔或輸入介面欠缺明確容許承壓值 qa 或地勘依據時直接 Fail-Closed 封鎖（絕不擅自補上 250 kPa 預設值）；自 v0.16.5 起移除所有容量門檻之 1e-6 偏移，嚴格落實不放水邊界判定。嚴格分離 SLS 地基承壓與 ULS 淨反力 RC 設計（柱面雙向抗彎、1.0d 單向剪、柱面壓剪及 1.5d 沖切）；基底出現負壓脫空（q\_min \< 0，如 PF4）時以紅斜線顯示脫空區並直接封鎖；沉降與滑移／傾覆明示 NOT ASSESSED。

#text(fill: luma(70))[6th RC element: single-column rigid rectangular RC pad footing compliant with HK BD CoP Foundations 2017 (2024 Ed. + Sep 2025 Amend.), CoP Concrete 2013 Cl. 6.7.1–6.7.2, and CEDD Geoguides 1–7. Since v0.16.1, missing soilBearingKPa or GI provenance fails closed BLOCKED on both UI and A4 print (zero silent 250 kPa fallback); since v0.16.5, all capacity checks use unpadded limits (1e-6 padding removed). Separates SLS bearing from ULS net RC flexure/1.0d shear/1.5d punching, blocks partial uplift fail-closed (PF4), and reports settlement/sliding as NOT ASSESSED.]

== 五個單一數據源實算例題 · Five Single-Source Worked Examples

#block(
  breakable: false,
  width: 100%,
  inset: 6.8pt,
  radius: 4pt,
  stroke: 0.6pt + luma(195),
  fill: rgb("#f8fafc"),
)[
  #text(size: 9.5pt, weight: "bold", fill: report-accent)[PF1 — 純軸心方形獨立基礎基準（2.4×2.4×0.55 m，全項手算校核）] #h(0.4em)
  #text(size: 8.5pt, fill: luma(90))[| Concentric Square RC Pad Footing Baseline (2.4×2.4×0.55 m) (`?example=PF1`)]
  #v(0.18em)
  #text(size: 8.5pt)[*目的 · Objective:* C35、450×450 柱、qa=250 kPa (Gross)、N\_SLS=900 kN、N\_ULS=1320 kN、T16\@150 雙向底筋；均布地基反力、柱面抗彎、1.0d 單向剪及 1.5d 沖切全項手算對照。 #linebreak() C35, 450×450 col, qa=250 kPa (gross), N\_SLS=900 kN, N\_ULS=1320 kN, T16\@150 both ways; uniform bearing, flexure, 1.0d shear & 1.5d punching baseline.]
  #v(0.18em)
  #text(size: 8.3pt, fill: rgb("#1e293b"))[*輸入參數 · Inputs:* Pad 2.4×2.4×550 mm, Col 450×450 mm, C35, qa=250 kPa (gross), SLS N=900 kN / Mx=0 / My=0 kNm, ULS N=1320 kN / Mx=0 / My=0 kNm, T16\@150 / T16\@150]
  #v(0.15em)
  #text(size: 8.3pt, weight: "semibold", fill: rgb("#0f4c81"))[*實算結果 · Solver Output (v0.16.9):* SLS Gross q\_max/q\_min=176.93/176.93 kPa (PASS) | ULS M\_ux/M\_uy=261.42/261.42 kNm (PASS/PASS) | 1.0d v=0.225/0.435 MPa (PASS) | 1.5d Punch v1=0.133/0.439 MPa (PASS) | Settlement/Sliding: NOT\_ASSESSED]
  #v(0.15em)
  #text(size: 8.0pt, fill: luma(80))[*獨立核對 · Independent Ref:* q\_gross=176.925 kPa, M\_ux=M\_uy=261.422 kNm, all RC checks PASS (`q = 900/5.76 + 24.5(0.55) + 18(0.4) = 176.925 kPa; M = 2.4×(1320/5.76)×0.975²/2 = 261.422 kNm` · BD Foundation Code 2017 Cl. 4.2 & Concrete CoP 2013 Cl. 6.7.1–6.7.2)]
]
#v(0.25em)
#block(
  breakable: false,
  width: 100%,
  inset: 6.8pt,
  radius: 4pt,
  stroke: 0.6pt + luma(195),
  fill: rgb("#f8fafc"),
)[
  #text(size: 9.5pt, weight: "bold", fill: report-accent)[PF2 — 單向偏心全基底受壓梯形反力（核內 e \< L/6）] #h(0.4em)
  #text(size: 8.5pt, fill: luma(90))[| Uniaxial Eccentric Full-Contact Trapezoidal Bearing (e \< L/6) (`?example=PF2`)]
  #v(0.18em)
  #text(size: 8.5pt)[*目的 · Objective:* 2.8×2.4×0.60 m 矩形基礎承受 N\_SLS=1000 kN、Mx\_SLS=280 kNm（核比 \< 1.0），驗算梯形積分平衡、不對稱懸挑彎矩與偏心沖切警示。 #linebreak() 2.8×2.4×0.60 m rectangular footing under N\_SLS=1000 kN, Mx\_SLS=280 kNm (kern \< 1.0); checks trapezoidal bearing equilibrium and eccentric punching warning.]
  #v(0.18em)
  #text(size: 8.3pt, fill: rgb("#1e293b"))[*輸入參數 · Inputs:* Pad 2.8×2.4×600 mm, Col 450×450 mm, C35, qa=300 kPa (gross), SLS N=1000 kN / Mx=280 / My=0 kNm, ULS N=1450 kN / Mx=400 / My=0 kNm, T20\@150 / T16\@150]
  #v(0.15em)
  #text(size: 8.3pt, weight: "semibold", fill: rgb("#0f4c81"))[*實算結果 · Solver Output (v0.16.9):* SLS Gross q\_max/q\_min=260.00/81.42 kPa (PASS) | ULS M\_ux/M\_uy=509.68/287.17 kNm (PASS/PASS) | 1.0d v=0.370/0.478 MPa (PASS) | 1.5d Punch v1=0.127/0.448 MPa (WARN) | Settlement/Sliding: NOT\_ASSESSED]
  #v(0.15em)
  #text(size: 8.0pt, fill: luma(80))[*獨立核對 · Independent Ref:* q\_max=259.91 / q\_min=81.61 kPa (Gross) → adjust qa=300 kPa; exact integral residual = 0 (`q = N\_tot/A ± 6Mx/(Ly Lx²); M\_ux = Ly·a²·(p\_face/6 + p\_edge/3)` · Linear trapezoidal soil reaction inside middle-third)]
]
#v(0.25em)
#block(
  breakable: false,
  width: 100%,
  inset: 6.8pt,
  radius: 4pt,
  stroke: 0.6pt + luma(195),
  fill: rgb("#f8fafc"),
)[
  #text(size: 9.5pt, weight: "bold", fill: report-accent)[PF3 — 中三分之一核心邊界（q\_min = 0.00 kPa 零拉臨界警告）] #h(0.4em)
  #text(size: 8.5pt, fill: luma(90))[| Exact Middle-Third Boundary (q\_min = 0.00 kPa Zero-Tension Warning) (`?example=PF3`)]
  #v(0.18em)
  #text(size: 8.5pt)[*目的 · Objective:* 精準設定 N\_tot=1000.00 kN、Mx\_SLS=400.00 kNm（e\_x = 0.40 m = Lx/6），使最小基底壓應力恰好為 0.00 kPa，核對系統發出 WARN 而非誤報脫空或靜默通過。 #linebreak() Exact N\_tot=1000.00 kN, Mx\_SLS=400.00 kNm (e\_x = 0.40 m = Lx/6) gives q\_min = 0.00 kPa exactly, triggering WARN at the zero-tension boundary.]
  #v(0.18em)
  #text(size: 8.3pt, fill: rgb("#1e293b"))[*輸入參數 · Inputs:* Pad 2.4×2.4×550 mm, Col 450×450 mm, C35, qa=380 kPa (gross), SLS N=880.912 kN / Mx=400 / My=0 kNm, ULS N=1320 kN / Mx=500 / My=0 kNm, T20\@150 / T16\@150]
  #v(0.15em)
  #text(size: 8.3pt, weight: "semibold", fill: rgb("#0f4c81"))[*實算結果 · Solver Output (v0.16.9):* SLS Gross q\_max/q\_min=347.22/0.00 kPa (WARN) | ULS M\_ux/M\_uy=441.93/261.42 kNm (PASS/PASS) | 1.0d v=0.398/0.506 MPa (PASS) | 1.5d Punch v1=0.137/0.475 MPa (WARN) | Settlement/Sliding: NOT\_ASSESSED]
  #v(0.15em)
  #text(size: 8.0pt, fill: luma(80))[*獨立核對 · Independent Ref:* q\_min = 0.000 kPa (exact boundary), q\_max = 347.222 kPa \<= 380 kPa ⇒ WARN (`e\_x = 400 / 1000 = 0.400 m = L\_x / 6 ⇒ 6e\_x/L\_x = 1.000, q\_min = 0` · Middle-third zero-tension boundary guard)]
]
#v(0.25em)
#block(
  breakable: false,
  width: 100%,
  inset: 6.8pt,
  radius: 4pt,
  stroke: 0.6pt + luma(195),
  fill: rgb("#f8fafc"),
)[
  #text(size: 9.5pt, weight: "bold", fill: report-accent)[PF4 — 雙向偏心部分脫空 Fail-Closed 封鎖（q\_min \< 0，絕不歸零）] #h(0.4em)
  #text(size: 8.5pt, fill: luma(90))[| Biaxial Partial Uplift Fail-Closed Block (q\_min \< 0, Unclamped) (`?example=PF4`)]
  #v(0.18em)
  #text(size: 8.5pt)[*目的 · Objective:* 大雙向彎矩（Mx\_SLS=420, My\_SLS=180 kNm）令角點出現負壓脫空（核比 \> 1.0），驗證系統以紅斜線標示脫空區、拒絕將負壓歸零，並同步封鎖承載力與 RC 通過結論。 #linebreak() Large biaxial moments (Mx\_SLS=420, My\_SLS=180 kNm) cause corner tension (kern \> 1.0), triggering Fail-Closed BLOCKED with hatched uplift zone and no zero-clamping.]
  #v(0.18em)
  #text(size: 8.3pt, fill: rgb("#1e293b"))[*輸入參數 · Inputs:* Pad 2.4×2.4×550 mm, Col 450×450 mm, C35, qa=250 kPa (gross), SLS N=700 kN / Mx=420 / My=180 kNm, ULS N=1000 kN / Mx=600 / My=260 kNm, T16\@150 / T16\@150]
  #v(0.15em)
  #text(size: 8.3pt, weight: "semibold", fill: rgb("#0f4c81"))[*實算結果 · Solver Output (v0.16.9):* BLOCKED (Fail-Closed Uplift: q\_min=-118.21 kPa \< 0, kern=1.831 \> 1.0) | Bearing: BLOCKED | Flexure: BLOCKED | Punching: BLOCKED | Settlement: NOT\_ASSESSED]
  #v(0.15em)
  #text(size: 8.0pt, fill: luma(80))[*獨立核對 · Independent Ref:* q\_min = -118.29 kPa \< 0 ⇒ BLOCKED (fail-closed, never clamped to 0) (`q\_min = N\_tot/A - 6(|Mx|+|My|)/L³ \< 0 ⇒ SLS & ULS BLOCKED` · Partial uplift beyond linear full-contact theory)]
]
#v(0.25em)
#block(
  breakable: false,
  width: 100%,
  inset: 6.8pt,
  radius: 4pt,
  stroke: 0.6pt + luma(195),
  fill: rgb("#f8fafc"),
)[
  #text(size: 9.5pt, weight: "bold", fill: report-accent)[PF5 — 薄板沖切剪力超限對比（h=350 mm FAIL → 改厚 550 mm PASS）] #h(0.4em)
  #text(size: 8.5pt, fill: luma(90))[| Punching-Shear-Governing Thin Pad (h=350 mm FAIL vs 550 mm PASS) (`?example=PF5`)]
  #v(0.18em)
  #text(size: 8.5pt)[*目的 · Objective:* 2.6×2.6×0.35 m 薄獨立基礎受 N\_ULS=1650 kN（400×400 柱），1.5d 沖切剪應力超越 Table 6.3 vc 觸發 FAIL；只將厚度由 350 mm 增至 550 mm 即恢復 PASS。 #linebreak() 2.6×2.6×0.35 m thin pad under N\_ULS=1650 kN (400×400 col) fails 1.5d punching (v1 \> vc); thickening h from 350 mm to 550 mm recovers PASS.]
  #v(0.18em)
  #text(size: 8.3pt, fill: rgb("#1e293b"))[*輸入參數 · Inputs:* Pad 2.6×2.6×350 mm, Col 400×400 mm, C35, qa=250 kPa (gross), SLS N=1100 kN / Mx=0 / My=0 kNm, ULS N=1650 kN / Mx=0 / My=0 kNm, T20\@150 / T20\@150]
  #v(0.15em)
  #text(size: 8.3pt, weight: "semibold", fill: rgb("#0f4c81"))[*實算結果 · Solver Output (v0.16.9):* SLS Gross q\_max/q\_min=178.50/178.50 kPa (PASS) | ULS M\_ux/M\_uy=383.94/383.94 kNm (PASS/PASS) | 1.0d v=0.682/0.687 MPa (PASS) | 1.5d Punch v1=0.918/0.702 MPa (FAIL) | Settlement/Sliding: NOT\_ASSESSED || Single-Param Exercise (h 350→550 mm): v1=0.233/0.512 MPa (PASS)]
  #v(0.15em)
  #text(size: 8.0pt, fill: luma(80))[*獨立核對 · Independent Ref:* h=350 mm: v1 \> vc (FAIL); single-param h=550 mm: v1 \< vc (PASS) (`v1 = (N\_ULS - p\_avg·A\_in)/(u1·d\_avg) vs Table 6.3 vc` · CoP Concrete 2013 Cl. 6.7.2.4(b) punching shear thickness control)]
  #text(size: 8.5pt, fill: rgb("#92400e"))[*只改一項練習 · Single-Parameter Exercise:* 只改一項練習：將底板厚 h 由 350 mm 增至 550 mm，1.5d 沖切剪應力即降至 vc 以下轉為 PASS。 / Single-parameter exercise: thicken h from 350 mm to 550 mm to drop punching shear v1 below vc (PASS).]
]
#v(0.25em)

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
  [BD CoP for Structural Use of Concrete 2013], [2020 Edition + Feb 2022, Jun 2023 & Apr 2024 Amendments], [Table 2.1 荷載組合、Cl. 5.5 轉換結構、Cl. 6.1.2 抗彎、Cl. 6.1.3 & Table 6.3 抗剪（`f_cu` 上限 80）、Cl. 6.1.4 密肋／井字板、Cl. 6.1.5 沖切與 Fig. 6.14 開孔扣減、Cl. 6.2 柱與牆、Cl. 6.6 樓梯、Cl. 6.7 獨立基礎、Cl. 6.9 壓拉桿模型（STM）、Cl. 7.2–7.3 裂縫與撓度、Cl. 9 最小配筋與細部。],
  [BD CoP for Foundations 2017], [2024 Edition + Sep 2025 Amendments (PNAP APP-18)], [Cl. 2.2 & Table 2.1 容許承載力、Cl. 2.3.1–2.3.2 沉降（標示 NOT ASSESSED）、Cl. 2.5.4 穩定性、Cl. 4.1–4.2 淺基礎容許承壓、Cl. 4.3 結構要求、Cl. 4.4.1 獨立基礎（PDF p. 55–57）。],
  [CEDD Geoguides 1–7 (GEO)], [Current Hong Kong Geotechnical Engineering Office Editions], [岩土工程依據：Geoguide 1（擋土牆設計）、Geoguide 2（地質勘探與取樣）、Geoguide 3（香港岩土分類與描述）、Geoguide 4（洞室工程）、Geoguide 5（斜坡維修）、Geoguide 6（大理岩／喀斯特地區基礎）、Geoguide 7（斜坡穩定性與加固）。供獨立基礎容許承載力 `q_a` 與地勘依據溯源參考。],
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
    本手冊對應版本：`v0.16.9`（`HKStructViz-User-Manual-v0.16.9.pdf`）。可於網址後方直接加上 `?example=BM1` 至 `?example=PF5` 一鍵重現全部 30 個單一數據源算例，並點擊頂部右上角按鈕隨時下載最新版繁中加英文 PDF 使用說明書。
  ]
]
]
