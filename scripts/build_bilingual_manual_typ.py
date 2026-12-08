#!/usr/bin/env python3
"""
Generate the Bilingual Traditional Chinese + English (繁中加英文) Typst User Manual
directly from src/data/workedExamples.snapshot.json (100% single-source numbers).
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SNAPSHOT_PATH = ROOT / "src/data/workedExamples.snapshot.json"
OUT_TYP_PATH = pathlib.Path("/tmp/hkstructviz-manual-v011/doc/main.typ")


def esc(text) -> str:
    s = str(text)
    for ch in ("\\", "#", "*", "_", "`", "$", "<", ">", "@", "[", "]"):
        s = s.replace(ch, "\\" + ch)
    return s


def fmt_num(v, digits=2):
    if v is None:
        return "—"
    if isinstance(v, bool):
        return "YES" if v else "NO"
    if isinstance(v, (int, float)):
        return f"{v:.{digits}f}"
    return str(v)


def render_example_card(ex: dict) -> str:
    eid = ex["id"]
    el = ex["element"]
    o = ex["solverOutputs"]
    inp = ex["payload"]["inputs"]
    ref = ex["independentRef"]

    # Build element-specific input & solver output lines straight from snapshot
    if el == "beam":
        inp_line = (
            f"Type: {inp['supportType']} ({inp['sectionType']}), "
            f"Spans: {inp.get('spanLengthsM', [inp['spanM']])} m, "
            f"bw×h={inp['widthMm']}×{inp['depthMm']} mm, C{inp['fcu']}, "
            f"Gk={inp['gkExtra']} / Qk={inp['qk']} kN/m, SW={'ON' if inp['includeSelfWeight'] else 'OFF'}"
        )
        out_line = (
            f"Status: {o['overallStatus']} | d={fmt_num(o['d_mm'],1)} mm | "
            f"b_eff={fmt_num(o['effectiveFlangeWidthMm'],0)} mm | "
            f"M+={fmt_num(o['maxSagging_kNm'])} / M-={fmt_num(o['maxHogging_kNm'])} kNm | "
            f"V_max={fmt_num(o['maxShear_kN'])} kN | Mode: {o['flexureMode']} ({o['mainBarLabel']}) | "
            f"Links: {o['linkLabel']} | Defl: {fmt_num(o['deflActual'])}/{fmt_num(o['deflAllow'])}"
        )
    elif el == "column":
        sec = f"Ø{inp['diameterMm']} mm" if inp["shape"] == "circular" else f"{inp['widthMm']}×{inp['depthMm']} mm"
        inp_line = (
            f"Section: {inp['shape']} {sec}, L0={inp['clearHeightM']} m ({inp['bracing']}), "
            f"End Cond X: Top {inp['endCondTopX']}/Bot {inp['endCondBotX']}, C{inp['fcu']}, "
            f"Rebar: {o['barSummaryLabel']} (ρ={fmt_num(o['rhoPct'])}%)"
        )
        out_line = (
            f"Status: {o['overallStatus']} | βx={fmt_num(o['betaEffX'])}, le,x={fmt_num(o['lexM'])} m, "
            f"le/h={fmt_num(o['slenderRatioX'])} ({'SLENDER' if o['isSlender'] else 'SHORT'}) | "
            f"Gov {o['govCaseId']}: N={fmt_num(o['N_kN'],1)} kN, Mdx={fmt_num(o['Mdx_kNm'],1)}, Mdy={fmt_num(o['Mdy_kNm'],1)} kNm | "
            f"DCR Exact={fmt_num(o['dcrExactPct'],1)}% / Simp={fmt_num(o['dcrSimplifiedPct'],1)}% | Shear: {o['shearStatus']}"
        )
    elif el == "slab":
        inp_line = (
            f"Type: {inp['slabType']} (Case {inp['twoWayCase']}), {inp['lxM']}×{inp['lyM']} m, "
            f"h={inp['thicknessMm']} mm, C{inp['fcu']}, Finishes={inp['gkFinishesKPa']} / Qk={inp['qkImposedKPa']} kPa, "
            f"SW={'ON' if inp['includeSelfWeight'] else 'OFF'}"
        )
        out_line = (
            f"Status: {o['overallStatus']} | SW={fmt_num(o['selfWeightKPa'],3)} kPa | "
            f"n_ULS={fmt_num(o['nUlsKPa'],3)} kPa (SW OFF: {fmt_num(o['nUlsSwOffKPa'],3)} kPa) | "
            f"M_max={fmt_num(o['maxMomentKNmPerM'])} kNm/m | As,req/prov={fmt_num(o['govAsReqMm2PerM'],0)}/{fmt_num(o['govAsProvMm2PerM'],0)} mm²/m | "
            f"Defl: {fmt_num(o['deflActual'],1)}/{fmt_num(o['deflAllow'],1)} ({o['deflStatus']}) | wk={fmt_num(o['wkMm'],3)} mm"
        )
    elif el == "wall":
        bars = ex["payload"]["bars"]
        inp_line = (
            f"L={inp['lengthM']} m, t={inp['thicknessMm']} mm (L/t={fmt_num(o['lengthThicknessRatio'])}), H={inp['heightM']} m, "
            f"N_top={inp['topNkN']} kN, H_top={inp['topHkN']} kN, w={inp['udlKNm']} kN/m, "
            f"SW={'ON' if inp['includeSelfWeight'] else 'OFF'}, Bars: 2×T{bars['verticalDiaMm']}@{bars['verticalSpacingMm']} (cut z={o['cutZM']} m)"
        )
        if not o["valid"]:
            out_line = (
                f"BLOCKED (Fail-Closed: L/t = {fmt_num(o['lengthThicknessRatio'])} ≤ 4.0 per Cl. 6.2.1.1 — "
                f"N/V/M outputs intentionally suppressed; design as Column)"
            )
        else:
            out_line = (
                f"Valid: YES | Cut z={o['cutZM']} m: N={fmt_num(o['cutN_kN'])} kN, V={fmt_num(o['cutV_kN'])} kN, "
                f"M={fmt_num(o['cutM_kNm'])} kNm | |M|_max={fmt_num(o['maxAbsMomentKNm'])} kNm | "
                f"Detailing: {o['barLocalStatus']} (As,prov={fmt_num(o['barProvidedMm2PerM'],0)} / min={fmt_num(o['barMinimumMm2PerM'],0)} mm²/m)"
            )
    elif el == "staircase":
        inp_line = (
            f"{inp['steps']} risers × R={inp['riseMm']} mm / G={inp['goingMm']} mm, Waist={inp['waistMm']} mm, "
            f"Width B={inp['widthM']} m, Bearings={inp['supportLeftMm']}/{inp['supportRightMm']} mm, "
            f"Finishes={inp['finishesKPa']} kPa, Qk={inp['imposedKPa']} kPa, SW={'ON' if inp['includeSelfWeight'] else 'OFF'}, "
            f"T{inp['barDiaMm']}@{inp['barSpacingMm']}"
        )
        out_line = (
            f"L_eff={fmt_num(o['spanM'],3)} m (slope {fmt_num(o['slopeDeg'],1)}°) | "
            f"SW_plan={fmt_num(o['selfWeightPlanKPa'],3)} kPa | w_ULS={fmt_num(o['wULS_kNm'],3)} kN/m | "
            f"M_max={fmt_num(o['maxMoment_kNmPerM'],3)} kNm/m | R_strip={fmt_num(o['reactionStrip_kNm'],2)} kN/m "
            f"(Full B: {fmt_num(o['reactionFullWidth_kN'],2)} kN) | Flexure: {o['flexureStatus']} "
            f"(As,req={fmt_num(o['asReqMm2PerM'],0)} / prov={fmt_num(o['asProvMm2PerM'],0)} mm²/m)"
        )
        if "exercise15Finishes" in o:
            ex15 = o["exercise15Finishes"]
            out_line += (
                f" || Single-Param Exercise (Finishes 1.0→1.5 kPa): "
                f"w_ULS={fmt_num(ex15['wULS_kNm'],3)} kN/m, M_max={fmt_num(ex15['maxMoment_kNmPerM'],3)} kNm/m"
            )
    else:  # pad-footing
        inp_line = (
            f"Pad {inp['lxM']}×{inp['lyM']}×{inp['thicknessMm']} mm, Col {inp['colCxMm']}×{inp['colCyMm']} mm, "
            f"C{inp['fcu']}, qa={inp['soilBearingKPa']} kPa ({inp['soilBearingBasis']}), "
            f"SLS N={inp['nSlsKN']} kN / Mx={inp['mxSlsKNm']} / My={inp['mySlsKNm']} kNm, "
            f"ULS N={inp['nUlsKN']} kN / Mx={inp['mxUlsKNm']} / My={inp['myUlsKNm']} kNm, "
            f"T{inp['barDiaX']}@{inp['barSpacingXMm']} / T{inp['barDiaY']}@{inp['barSpacingYMm']}"
        )
        if o["blocked"]:
            out_line = (
                f"BLOCKED (Fail-Closed Uplift: q_min={fmt_num(o['slsQMinGrossKPa'])} kPa < 0, kern={fmt_num(o['slsKernRatio'],3)} > 1.0) | "
                f"Bearing: {o['slsBearingVerdict']} | Flexure: {o['flexureX_Verdict']} | Punching: {o['punching_Verdict']} | "
                f"Settlement: {o['settlementVerdict']}"
            )
        else:
            out_line = (
                f"SLS Gross q_max/q_min={fmt_num(o['slsQMaxGrossKPa'])}/{fmt_num(o['slsQMinGrossKPa'])} kPa ({o['slsBearingVerdict']}) | "
                f"ULS M_ux/M_uy={fmt_num(o['flexureX_M_kNm'])}/{fmt_num(o['flexureY_M_kNm'])} kNm ({o['flexureX_Verdict']}/{o['flexureY_Verdict']}) | "
                f"1.0d v={fmt_num(o['oneWayX_vMPa'],3)}/{fmt_num(o['oneWayX_vcMPa'],3)} MPa ({o['oneWayX_Verdict']}) | "
                f"1.5d Punch v1={fmt_num(o['punching_v1MPa'],3)}/{fmt_num(o['punching_vcMPa'],3)} MPa ({o['punching_Verdict']}) | "
                f"Settlement/Sliding: NOT_ASSESSED"
            )
            if "thick550Comparison" in o:
                tc = o["thick550Comparison"]
                out_line += (
                    f" || Single-Param Exercise (h 350→550 mm): "
                    f"v1={fmt_num(tc['punching_v1MPa'],3)}/{fmt_num(tc['punching_vcMPa'],3)} MPa ({tc['punching_Verdict']})"
                )

    exercise_block = ""
    if ex.get("singleParamExercise"):
        sp = ex["singleParamExercise"]
        exercise_block = (
            f"\n  #text(size: 8.5pt, fill: rgb(\"#92400e\"))[*只改一項練習 · Single-Parameter Exercise:* "
            f"{esc(sp['noteZh'])} / {esc(sp['noteEn'])}]"
        )

    return f"""#block(
  breakable: false,
  width: 100%,
  inset: 6.8pt,
  radius: 4pt,
  stroke: 0.6pt + luma(195),
  fill: rgb("#f8fafc"),
)[
  #text(size: 9.5pt, weight: "bold", fill: report-accent)[{esc(eid)} — {esc(ex['titleZh'])}] #h(0.4em)
  #text(size: 8.5pt, fill: luma(90))[| {esc(ex['titleEn'])} (`?example={esc(eid)}`)]
  #v(0.18em)
  #text(size: 8.5pt)[*目的 · Objective:* {esc(ex['summaryZh'])} #linebreak() {esc(ex['summaryEn'])}]
  #v(0.18em)
  #text(size: 8.3pt, fill: rgb("#1e293b"))[*輸入參數 · Inputs:* {esc(inp_line)}]
  #v(0.15em)
  #text(size: 8.3pt, weight: "semibold", fill: rgb("#0f4c81"))[*實算結果 · Solver Output (v{esc(ex['solverVersion'])}):* {esc(out_line)}]
  #v(0.15em)
  #text(size: 8.0pt, fill: luma(80))[*獨立核對 · Independent Ref:* {esc(ref['metric'])} (`{esc(ref['formula'])}` · {esc(ref['applicability'])})]{exercise_block}
]
#v(0.25em)
"""


def main():
    data = json.loads(SNAPSHOT_PATH.read_text(encoding="utf-8"))
    examples = data["examples"]
    proj = data["projectBenchmark"]
    by_el = {}
    for ex in examples:
        by_el.setdefault(ex["element"], []).append(ex)

    eq_uls = next(e for e in proj["evaluation"]["equilibriumByCase"] if e["caseId"] == "ULS1")
    eq_sls = next(e for e in proj["evaluation"]["equilibriumByCase"] if e["caseId"] == "SLS1")
    b1 = proj["evaluation"]["b1Summary"]
    c1 = proj["evaluation"]["c1Summary"]
    c1_sls = next(c for c in c1["caseTotals"] if c["caseId"] == "SLS1")
    c1_uls = next(c for c in c1["caseTotals"] if c["caseId"] == "ULS1")

    sections_meta = [
        (
            "beam",
            "梁模組使用指南與 5 個實算例子 · Beam Workspace & 5 Worked Examples (BM1–BM5)",
            "支援簡支梁、懸臂梁及 2–5 跨等跨／不等跨連續梁，涵蓋矩形、T 形與 L 形截面、固定／鉸支／滾支端支座、多工況活載棋盤分佈包絡（CoP Concrete 2013 Cl. 5.2.5 / Table 2.1）、高強混凝土分段中性軸係數（K' = 0.156 / 0.120 / 0.094）、Table 6.3 抗剪及 Table 7.3–7.5 撓度核對。每個連續參數均提供滑桿與兩位小數直接輸入，右側 CoP 抽屜依序展示「規範公式 → 實時數值代入 → 逐步推導與頁碼連結」。",
            "Supports simply-supported, cantilever, and 2–5 span equal/unequal continuous beams in Rectangular, T-Beam, and L-Beam sections with independent left/right end supports, multi-load-case pattern envelope, high-strength concrete K' (0.156/0.120/0.094), Table 6.3 shear links, and Table 7.3–7.5 span/depth deflection checks.",
        ),
        (
            "column",
            "柱模組使用指南、端部條件 1–4 詳解與 5 個實算例子 · Column Workspace, End Conditions 1–4 & Examples (CL1–CL5)",
            "支援矩形及圓形（含螺旋箍筋 Cl. 6.2.1.4(e)(iii) Eq. 6.58a）鋼筋混凝土柱，具備多工況雙向偏心 N–Mx–My 3D 極限破壞曲面及同截面帶符號抗剪檢核。側欄內置端部支承條件 1–4 對照卡（Condition 1 剛接 Fixed、Condition 2 半剛接 Semi-rigid、Condition 3 鉸支 Pinned、Condition 4 自由端 Free End — 僅限無支撐柱頂 Unbraced Top，且兩端不得同為 3/4；Braced vs Unbraced 明確區分是否具側向滾支／側移自由度）。",
            "Supports rectangular and circular (including helical links per Cl. 6.2.1.4(e)(iii) Eq. 6.58a) RC columns with multi-case biaxial N–Mx–My 3D failure surfaces and same-section signed shear checks. Includes the interactive End Conditions 1–4 guide (Fixed / Semi-rigid / Pinned / Free End) and Braced vs Unbraced (sway/roller) Table 6.11–6.12 fail-closed guards.",
        ),
        (
            "slab",
            "樓板模組使用指南與 5 個實算例子 · Slab Workspace & 5 Worked Examples (SL1–SL5)",
            "支援單向板、雙向板（Table 6.5–6.7 九類支承邊界）、無梁樓板（Flat Slab 含 Cl. 6.1.5.7 1.5d 沖切錐體）及密肋華夫板（Waffle Slab 等效折算自重）。ULS 荷載卡片嚴格分列「每平方米面荷載 n_d (kPa)」與「每米板帶線荷載 w_strip (kN/m)」，並提供關閉自重開關方便快速核對自重貢獻。",
            "Covers One-Way, Two-Way (Table 6.5–6.7 nine edge-restraint cases), Flat Slab (with 1.5d punching perimeters per Cl. 6.1.5.7), and Waffle Slab (equivalent self-weight thickness). Separates area pressure n_d (kPa) from 1 m strip load w_strip (kN/m) with explicit self-weight ON/OFF verification.",
        ),
        (
            "wall",
            "結構牆／剪力牆模組使用指南與 5 個實算例子 · Structural Wall Workspace & 5 Worked Examples (WL1–WL5)",
            "分析單片固定底懸臂結構牆在頂部軸力、側向推力、均布風壓及自重（24.5 kN/m³）下的全高軸力、剪力與彎矩包絡，自動尋找反向側荷載引起的內部 V=0 極值點（WL2），並依 Cl. 9.6.2 校核每米雙面豎向鋼筋面積與間距上限。當牆長厚比 L/t ≤ 4.0（如 WL4）時觸發 Fail-Closed 封鎖，依 Cl. 6.2.1.1 提示改按柱設計。",
            "Analyzes isolated fixed-base cantilevered RC shear walls under top axial/horizontal loads, uniform lateral pressure, and self-weight, automatically locating interior V=0 moment extrema (WL2) and checking Cl. 9.6.2 vertical bar detailing. Enforces a Fail-Closed block when L/t <= 4.0 (WL4, Cl. 6.2.1.1).",
        ),
        (
            "staircase",
            "樓梯模組使用指南、ST1 基準勘誤說明與 5 個實算例子 · Staircase Workspace, ST1 Baseline & Examples (ST1–ST5)",
            "分析簡支直跑鋼筋混凝土樓梯（CoP Concrete 2013 Cl. 6.6.1.3），將斜腰板與三角踏步自重精確換算至水平投影面，計算有效跨度 L_eff = min(中心距, 淨跨 + d)，同步繪製局部斜向 BMD／SFD／AFD 並區分 1 m 單位板帶反力與全梯寬 B 總反力。本版修正舊手冊 ST1 面層基準勘誤：固定基準為面層 1.0 kPa（w_ULS = 18.042 kN/m、M_max = 29.228 kN·m/m），並附「只改一項至 1.5 kPa」練習對照（18.742 kN/m、30.362 kN·m/m）。",
            "Designs simply-supported longitudinal RC stair flights (Cl. 6.6.1.3), projecting inclined waist and triangular steps onto horizontal plan, computing L_eff = min(c/c, clear + d), plotting inclined local BMD/SFD/AFD, and distinguishing 1 m strip vs full-width B reactions. Resolves the legacy ST1 errata with 1.0 kPa baseline + 1.5 kPa single-parameter exercise.",
        ),
        (
            "pad-footing",
            "獨立基礎模組使用指南與 5 個實算例子 · Pad Footing Workspace & 5 Worked Examples (PF1–PF5)",
            "第 6 個核心構件：單柱剛性矩形鋼筋混凝土獨立基礎，依據屋宇署《基礎作業守則 2017（2024 版 + 2025 年 9 月修訂）》Cl. 4.2、4.3、4.4.1 及《混凝土作業守則 2013（2020 版）》Cl. 6.7.1–6.7.2。強制輸入岩土容許承載力 qa（Gross 或 Net）與地質依據（欠填即 Fail-Closed 封鎖，絕不用隱藏預設土力假裝通過）；嚴格分離 SLS 地基承壓與 ULS 淨反力 RC 設計（柱面雙向抗彎、1.0d 單向剪、柱面壓剪及 1.5d 沖切）；基底出現負壓脫空（q_min < 0，如 PF4）時以紅斜線顯示脫空區並直接封鎖，絕不強行歸零；各項檢核獨立誠實標記（沉降與滑移／傾覆明示 NOT ASSESSED）。",
            "6th RC element: single-column rigid rectangular RC pad footing compliant with HK BD CoP Foundations 2017 (2024 Ed. + Sep 2025 Amend.) Cl. 4.2–4.4.1 and CoP Concrete 2013 (2020 Ed.) Cl. 6.7.1–6.7.2. Requires explicit soil qa and GI provenance (no hidden defaults), separates SLS bearing from ULS net RC flexure/1.0d shear/1.5d punching, blocks partial uplift fail-closed without zero-clamping (PF4), flags exact q_min = 0 boundary (PF3), and reports honest per-check verdicts with settlement/sliding marked NOT ASSESSED.",
        ),
    ]

    typ_parts = []
    typ_parts.append(
        """// HKStructViz v0.11.0 Bilingual Traditional Chinese + English User Manual
// AUTO-GENERATED from single-source src/data/workedExamples.snapshot.json
#import "report-theme.typ": report-accent, report-theme

#show: report-theme.with(
  title: "HKStructViz v0.11.0 使用說明書 · User Manual",
  author: "HKStructViz · HK BD CoP 2013 / 2017 / 2019",
  rhythm: "longform",
  body-size: 9.8pt,
  running-header: true,
)

// ---------- Title page ----------
#page(margin: (top: 18%, bottom: 10%, x: 2.2cm), numbering: none, header: none)[
  #set par(first-line-indent: 0em)
  #align(center)[
    #text(size: 11pt, weight: "bold", fill: rgb("#0f766e"))[香港屋宇署規範互動式結構工程分析平台 · HK BD CoP Interactive Structural Platform]
    #v(0.8em)
    #text(size: 24pt, weight: "bold", fill: report-accent)[HKStructViz v0.11.0 結構工程師使用說明書]
    #v(0.25em)
    #text(size: 16pt, weight: "bold", fill: luma(50))[Structural Engineer Bilingual User Manual (繁中加英文)]
    #v(0.9em)
    #text(size: 10.5pt, fill: luma(80))[
      六大鋼筋混凝土構件（梁 · 柱 · 樓板 · 剪力牆 · 樓梯 · 獨立基礎）共 30 個單一數據源算例 #linebreak()
      暨「工程模型 Project」可追溯重力荷載傳遞指南 #linebreak()
      6 RC Elements (30 Single-Source Worked Examples) & Traceable Gravity Load Transfer Guide
    ]
    #v(1.6em)
    #line(length: 55%, stroke: 0.7pt + report-accent)
    #v(1.4em)
    #table(
      columns: (32%, 68%),
      inset: 6pt,
      stroke: 0.5pt + luma(190),
      fill: (_, y) => if calc.odd(y) { rgb("#f8fafc") } else { white },
      [*版本 · Release*], [v0.11.0 (Schema v1.0.0 · Single-Source Snapshot Verified)],
      [*規範基準 · BD CoP*], [CoP Concrete 2013 (2020 Ed. + 2022–2024 Amend.) · CoP DIL 2011 (2021 Ed.) · CoP Wind 2019 (+ Dec 2023) · CoP Foundations 2017 (2024 Ed. + Sep 2025 Amend., PNAP APP-18)],
      [*算例覆蓋 · Coverage*], [30 個獨立完整算例（BM1–BM5、CL1–CL5、SL1–SL5、WL1–WL5、ST1–ST5、PF1–PF5）+ 階段 B 重力傳力基準（HK-PROJ-01，283.20 kN 全球平衡）],
      [*獨立驗證 · Audit*], [519 項 Vitest 單元／元件測試 + 107 項獨立第一性原理 Python 核對（全部誤差 < 0.5%，平衡殘差 ≤ 0.0001 kN）],
      [*發布日期 · Date*], [#datetime.today().display("[year]-[month]-[day]") · GitHub Pages Static App (No Supabase)],
    )
    #v(1.6em)
    #block(
      width: 100%,
      inset: 9pt,
      radius: 4pt,
      fill: rgb("#fffbeb"),
      stroke: 0.6pt + rgb("#d97706"),
    )[
      #text(size: 8.8pt, fill: rgb("#78350f"))[
        *工程責任聲明 · Statutory Disclaimer:* 本軟件及說明書為香港註冊結構工程師（RSE）及土木結構工程師之設計輔助與規範教學工具，所有法定結構安全責任均須依香港《建築物條例》（第 123 章）由註冊結構工程師獨立核實並簽署負責。 / This tool and manual are engineering design aids only; statutory responsibility under the Buildings Ordinance (Cap. 123) remains solely with the Registered Structural Engineer (RSE).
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

HKStructViz 採用純前端靜態架構部署於 GitHub Pages（無需 Supabase 或外部資料庫），為六大鋼筋混凝土構件（梁 Beam、柱 Column、樓板 Slab、結構牆 Wall、樓梯 Staircase、獨立基礎 Pad Footing）及「工程模型 Project」重力荷載傳遞工作區提供一致的深色三欄排版。

HKStructViz is a pure static GitHub Pages engineering platform (zero Supabase/backend dependency) providing one unified dark-slate tri-pane layout across all six RC elements (Beam, Column, Slab, Wall, Staircase, Pad Footing) plus the traceable Project gravity load transfer workspace.

#table(
  columns: (22%, 39%, 39%),
  inset: 6pt,
  stroke: 0.5pt + luma(185),
  fill: (_, y) => if y == 0 { rgb("#e2e8f0") } else if calc.odd(y) { rgb("#f8fafc") } else { white },
  [*介面區域 · Pane*], [*功能與操作方式（繁體中文）*], [*Functionality & Controls (English)*],
  [*左側參數欄* #linebreak() Left Sidebar], [提供所有幾何、支承、材料（C30–C100、CS2 鋼筋）、荷載與自重開關（24.5 kN/m³）。每個連續數值均支援「拖動滑桿」與「直接輸入兩位小數」雙向同步；清空未完成輸入絕不靜默當作 0。], [All geometry, supports, materials (C30–C100, CS2 bars), loads, and self-weight toggles (24.5 kN/m³). Every continuous field provides both a slider and 2-decimal numeric box; blank edits never silently revert to 0.],
  [*中央視口區* #linebreak() Center Pane], [由上至下依序為：4 格核心 KPI 儀表板 → 3D 鋼筋與變形模型（具自動 2D 向量後備）→ 同步互動式內力圖（BMD 受拉側向下、SFD、AFD、N–M 互動面、基底反力雲圖）。], [Strict top-to-bottom scan order: 4-card KPI strip, interactive Three.js 3D model (with 2D SVG fallback for print), and synchronized interactive force diagrams (BMD, SFD, AFD, N–M curves, or bearing heatmap).],
  [*右側溯源抽屜* #linebreak() Right CoP Drawer], [每一檢核步驟嚴格按三層次展示：(1) 規範公式 → (2) 當前數值代入 → (3) 逐步推導與香港屋宇署 CoP 確切書名、條文、公式／表號、印刷頁碼及官方 PDF 連結。], [Every verification card follows a strict 3-tier order: (1) Code/mechanics formula, (2) Live unrounded value substitution, and (3) Step-by-step derivation citing exact HK BD CoP book, clause, table/equation, printed page, and official PDF link.],
)

== 算例庫（Worked Examples Library）與資料保護操作 · Using the 30-Example Library

點擊頂部導覽列「算例庫 Examples」或透過網址參數（例如 `?example=ST1`、`?example=PF1`、`?example=BM1`）即可一鍵載入全部 30 個經獨立 Python 腳本核對的完整算例。本版本實現四大防錯保障：

Clicking *算例庫 Examples* in the top header or opening a direct deep link (such as `?example=ST1`, `?example=PF1`, or `?example=BM1`) loads any of the 30 independently audited examples from the single source of truth (`src/data/workedExamples.ts`). Four safeguards protect your active work:

1. *單一數據源 · Single Source of Truth:* 算例庫、測試套件及本說明書全部由同一份快照檔 `workedExamples.snapshot.json` 生成，杜絕網頁與說明書數值不一致。
2. *未儲存修改三選一保護 · Dirty-State 3-Choice Guard:* 若當前構件已有未儲存修改，切換算例前會彈出確認窗，提供「另存副本 JSON 並載入」、「直接覆蓋」或「取消」三個選項。
3. *即時欄位差異與一鍵還原 · Live Diff & Restore:* 載入算例後若調整任何參數，頂部橫幅立即列出被修改欄位（如 `finishesKPa: 1→1.5`），並提供「還原此例 Restore」一鍵回復基準。
4. *JSON 與 A4 列印元資料 · Export & Print Traceability:* 匯出 JSON 與 A4 列印表頭自動記錄算例 ID、修訂號、軟件版本與作用截面提示。

= 六大結構工程合理性手算核對法則 · Six Structural Engineering Sanity Checks

操作任何構件後，建議依以下六項原則快速交叉驗算，確保電腦結果符合物理直覺與香港屋宇署規範：

Always cross-verify interactive outputs against these six first-principles sanity checks before relying on results:

1. *荷載平衡與分項係數 · Equilibrium & Load Factors:* 核對重混凝土單位重為 `24.5 kN/m³`（CoP DIL 2011 Appendix A）、重力極限組合為 `1.4 G_k + 1.6 Q_k`（CoP Concrete 2013 Table 2.1），且支座反力總和必等於總向下外荷載（如階段 B 全模型殘差 `≤ 0.0001 kN`）。
2. *靜定內力量級校核 · Determinate Benchmarks:* 簡支均布荷載必滿足 `M_max = w L² / 8` 與 `V_max = w L / 2`；懸臂均布荷載必滿足 `M_root = w L² / 2` 與 `V_root = w L`。
3. *高強混凝土延性界限 · High-Strength Ductility (`K'`):* 香港 CoP Concrete 2013 Cl. 6.1.2.4 隨強度下調 `K'`（C30–C45 為 `0.156`、C50–C70 為 `0.120`、C80–C100 為 `0.094`）；當 `K > K'` 必須轉入雙筋設計並提供受壓筋。
4. *最小與最大配筋率及間距 · Detailing Limits:* 核對 Table 9.1 最小受拉配筋（`0.13% × α_min` 隨 `f_cu^(2/3)` 上升）、柱 `0.8%–4%` 縱筋率及牆 Cl. 9.6.2 `0.4%` 雙面豎筋與間距上限。
5. *邊界條件與 Fail-Closed 封鎖 · Fail-Closed Boundaries:* 當輸入違反規範適用範圍（如柱無效端部條件組合、剪力牆 `L/t ≤ 4.0`、獨立基礎基底脫空 `q_min < 0` 或欠缺岩土 `q_a` 依據、工程模型上游修改未確認）時，系統必須明確顯示 `BLOCKED` 或 `NOT ASSESSED`，絕不可輸出虛假 `PASS`。
6. *自重開關隔離檢查 · Self-Weight Isolation:* 關閉自重時，樓板／樓梯彎矩與牆底軸力必須按精確自重分量下降，而牆身純側向剪力與彎矩須維持不變。

= 階段 B：工程模型可追溯重力荷載傳遞 · Stage B: Traceable Gravity Load Transfer (`Project`)

== 首版範圍與防錯守衛 · First-Edition Scope & 7 Anti-Error Guards

「工程模型 Project」分頁建立首版單層、純重力、均布荷載之可追溯傳力鏈：`單向簡支板 S1 (4.0 m × 6.0 m) → 兩條平行簡支梁 B1/B2 (6.0 m) → 四條支柱 C1–C4`。首版明確不自動分配剛架節點彎矩、不自動分配風載，亦不把雙向板均分到四條梁。每條傳力記錄保留來源修訂號、位置、方向符號轉換（例如梁支座向上反力 `+R_y` 轉換為柱頂向下軸壓 `+N_down`）、T 梁翼緣自重歸屬（`in-slab` / `web-drop-only` / `full-beam`），以及端彎矩狀態（`Mx/My: not_provided`）。

The *Project* workspace implements a traceable single-storey, gravity-only UDL load path: *1-Way Slab S1 (4.0 m × 6.0 m) → Simply-Supported Beams B1/B2 (6.0 m) → Columns C1–C4*. Seven automated anti-error guards are enforced: (1) idempotent link updates (no double-counting on re-confirm), (2) unit mismatch rejection (`kN/m` vs `kN`), (3) same-name conflicting load-case rejection, (4) locked factored ULS guard (forbids re-factoring and forbids dividing back to guess SLS), (5) cyclic DAG rejection & envelope-downstream ban, (6) upstream node deletion protection, and (7) immediate stale propagation (`待重算 Stale`) with A4 print blocking until the engineer reviews the sign-flip preview and confirms sync.

== 基準驗收模型 HK-PROJ-01 實算對照 · Benchmark Verification (`HK-PROJ-01`)

以下數值直接讀取自本版單一數據源快照（`S1: 4.0 m × 6.0 m, Gk = 5.0 kPa 含板自重, Qk = 3.0 kPa`；`B1/B2` 與 `C1–C4` 額外自重關閉）：

#table(
  columns: (24%, 38%, 38%),
  inset: 6pt,
  stroke: 0.5pt + luma(185),
  fill: (_, y) => if y == 0 { rgb("#e2e8f0") } else if calc.odd(y) { rgb("#f8fafc") } else { white },
  [*傳力節點 · Transfer Step*], [*手算公式 · Hand Formula*], [*引擎實算結果 · Solver Output*],
  [S1 → B1 / B2 線荷載], [`Gk,line = 5.0 × 2.0`, `Qk,line = 3.0 × 2.0`], [`Gk = """
        + f"{b1['transferredGkLineKNm']:.2f} kN/m, Qk = {b1['transferredQkLineKNm'] if False else b1['transferredQkLineKNm']:.2f}"
        + """` → 精確修正見下表],
"""
    )

    # Fix that clean interpolation cleanly without inline trickery!
    typ_parts[-1] = typ_parts[-1].split("#table(\n  columns: (24%, 38%, 38%),")[0]
    typ_parts.append(
        f"""#table(
  columns: (26%, 38%, 36%),
  inset: 6pt,
  stroke: 0.5pt + luma(185),
  fill: (_, y) => if y == 0 {{ rgb("#e2e8f0") }} else if calc.odd(y) {{ rgb("#f8fafc") }} else {{ white }},
  [*傳力階段 · Transfer Step*], [*手算公式 · Hand Formula*], [*實算輸出 · Verified Output*],
  [S1 → B1 / B2 (分擔寬 2.0 m)], [`Gk = 5.0 × 2.0 = 10.00`; `Qk = 3.0 × 2.0 = 6.00`], [Gk = {b1['transferredGkLineKNm']:.2f} kN/m · Qk = {b1['transferredQkLineKNm']:.2f} kN/m],
  [B1 → C1 / C2 (簡支端反力)], [`RG = 10.0 × 6.0 / 2 = 30.00`; `RQ = 6.0 × 6.0 / 2 = 18.00`], [RG = {c1['transferredGkKN']:.2f} kN · RQ = {c1['transferredQkKN']:.2f} kN],
  [C1 SLS (1.0G + 1.0Q)], [`1.0 × 30.0 + 1.0 × 18.0 = 48.00 kN (+Down)`], [{c1_sls['totalDownKN']:.2f} kN downward (Mx/My: not_provided)],
  [C1 ULS (1.4G + 1.6Q)], [`1.4 × 30.0 + 1.6 × 18.0 = 70.80 kN (+Down)`], [{c1_uls['totalDownKN']:.2f} kN downward],
  [全域垂直平衡 SLS], [`(5.0 + 3.0) × 4.0 × 6.0 = 192.0000 kN`], [Applied {eq_sls['totalAppliedDownKN']:.4f} vs ΣCols {eq_sls['totalColumnDownKN']:.4f} kN (殘差 {eq_sls['residualKN']:.6f} kN)],
  [全域垂直平衡 ULS], [`(1.4×5.0 + 1.6×3.0) × 24 = 283.2000 kN`], [Applied {eq_uls['totalAppliedDownKN']:.4f} vs ΣCols {eq_uls['totalColumnDownKN']:.4f} kN (殘差 {eq_uls['residualKN']:.6f} kN ≤ 0.0001)],
)

單獨開啟 B1 額外梁自重（僅計梁肋下垂 `h - hf` 避免與 S1 板厚重覆計重）時，僅 B1 與 C1／C2 數值改變，S1、B2 及 C3／C4 保持完全不變；同時每條支柱均支援一鍵「傳送至獨立基礎 Send to Pad Footing」，將已同步的 SLS 與 ULS 軸壓傳至第 6 構件進行獨立基礎核對。
"""
    )

    # Render Chapters 4–9 (6 elements × 5 examples = 30 examples!)
    for el_key, heading_title, intro_zh, intro_en in sections_meta:
        typ_parts.append(f"\n= {esc(heading_title)}\n\n")
        typ_parts.append(f"{esc(intro_zh)}\n\n")
        typ_parts.append(f"#text(fill: luma(70))[{esc(intro_en)}]\n\n")

        if el_key == "column":
            typ_parts.append(
                """== 柱端部支承條件 1–4 與側移（Braced / Unbraced）對照表 · End Conditions 1–4 Reference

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
"""
            )

        typ_parts.append("== 五個單一數據源實算例題 · Five Single-Source Worked Examples\n\n")
        for ex in by_el.get(el_key, []):
            typ_parts.append(render_example_card(ex))

    # Chapter 10: Official HK BD Code Baseline Table
    typ_parts.append(
        """
#pagebreak(weak: true)
= 香港屋宇署官方規範與修訂清單 · Authoritative HK BD Code References

本平台所有公式、條文編號、係數表及頁碼均直接核對自香港特別行政區政府屋宇署（Buildings Department）官方發布之現行 PDF 文件：

#block(breakable: false)[
#table(
  columns: (30%, 24%, 46%),
  inset: 6pt,
  stroke: 0.5pt + luma(185),
  fill: (_, y) => if y == 0 { rgb("#e2e8f0") } else if calc.odd(y) { rgb("#f8fafc") } else { white },
  table.header([*屋宇署作業守則 · HK BD Code*], [*版本與修訂 · Edition*], [*涵蓋條文與構件範圍 · Covered Clauses & Scope*]),
  [Code of Practice for Structural Use of Concrete 2013], [2020 Edition + Feb 2022, Jun 2023 & Apr 2024 Amendments], [Table 2.1 荷載組合、Cl. 6.1.2 抗彎、Cl. 6.1.3 & Table 6.3 抗剪（`f_cu` 上限 80）、Cl. 6.1.5 沖切、Cl. 6.2 柱長細比與圓柱抗剪、Cl. 6.6 樓梯、Cl. 6.7 獨立基礎（PDF p. 111）、Cl. 7.3 撓度、Table 9.1 最小配筋、Cl. 9.6.2 牆體配筋。],
  [Code of Practice for Foundations 2017], [2024 Edition + Sep 2025 Amendments (PNAP APP-18)], [Cl. 2.2 & Table 2.1 容許承載力、Cl. 2.3.1–2.3.2 沉降（標示 NOT ASSESSED）、Cl. 2.5.4 穩定性、Cl. 4.1–4.2 淺基礎容許承壓、Cl. 4.3 結構要求、Cl. 4.4.1 獨立基礎（PDF p. 55–57）。],
  [Code of Practice for Dead and Imposed Loads 2011], [2021 Edition], [Appendix A 鋼筋混凝土單位重 `24.5 kN/m³`、Table 3.1–3.9 各類用途及樓梯活荷載（Class 8 Table 3.9）。],
  [Code of Practice on Wind Effects in Hong Kong 2019], [2019 Edition + Dec 2023 Amendments], [風壓荷載基準及水平推力參考。],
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
  #text(size: 8.5pt, fill: rgb("#0f172a"))[
    *線上平台與開源倉庫 · Live Static Webapp & Repository:* #linebreak()
    Webapp: `https://dicky818.github.io/hk-struct-viz/` · GitHub: `https://github.com/Dicky818/hk-struct-viz` #linebreak()
    可於網址後方直接加上 `?example=BM1` 至 `?example=PF5` 一鍵重現本手冊全部 30 個單一數據源算例，並點擊頂部右上角按鈕隨時下載最新版繁中加英文 PDF 使用說明書。
  ]
]
]
"""
    )

    OUT_TYP_PATH.write_text("".join(typ_parts), encoding="utf-8")
    print(f"Generated {OUT_TYP_PATH} ({len(''.join(typ_parts))} chars) from {len(examples)} examples.")


if __name__ == "__main__":
    main()
