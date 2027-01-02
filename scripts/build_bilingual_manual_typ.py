#!/usr/bin/env python3
"""
Generate & compile the Bilingual Traditional Chinese + English (繁中加英文) Typst User Manual
directly from package.json, src/data/changelog.json, and src/data/workedExamples.snapshot.json
(100% single-source numbers, auto-synced on every release).
"""
from __future__ import annotations

import json
import pathlib
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
PKG_PATH = ROOT / "package.json"
CHANGELOG_PATH = ROOT / "src/data/changelog.json"
SNAPSHOT_PATH = ROOT / "src/data/workedExamples.snapshot.json"
TEXTBOOK_PATH = ROOT / "src/data/textbookData.json"
MANUAL_DIR = ROOT / "scripts/manual"
OUT_TYP_PATH = MANUAL_DIR / "main.typ"
PUBLIC_DIR = ROOT / "public"


def esc(text) -> str:
    s = str(text)
    for ch in ("\\", "#", "*", "_", "`", "$", "<", ">", "@", "[", "]"):
        s = s.replace(ch, "\\" + ch)
    return s


def esc_raw(text) -> str:
    return str(text).replace("`", "'")


def fmt_num(v, digits=2):
    if v is None:
        return "—"
    if isinstance(v, bool):
        return "YES" if v else "NO"
    if isinstance(v, (int, float)):
        return f"{v:.{digits}f}"
    return str(v)


def _calc_row(label: str, expr: str, note: str = "", underline: bool = False, op: str = "=") -> str:
    val_markup = f"#underline[{esc(expr)}]" if underline else esc(expr)
    note_markup = f"#text(size: 7.6pt, fill: luma(85))[{esc(note)}]" if note else ""
    return (
        f"    [#align(right)[#text(size: 8.2pt, fill: rgb(\"#1e293b\"))[{esc(label)}]]], "
        f"[#align(center)[#text(size: 8.2pt, fill: rgb(\"#1a4b84\"))[{esc(op)}]]], "
        f"[#text(size: 8.2pt, fill: rgb(\"#1a4b84\"))[{val_markup}]], "
        f"[{note_markup}],"
    )


def _calc_table(rows: list[str]) -> str:
    inner = "\n".join(rows)
    return (
        "#table(\n"
        "  columns: (27%, 3.5%, 44.5%, 25%),\n"
        "  inset: (x: 2.5pt, y: 2.0pt),\n"
        "  stroke: none,\n"
        f"{inner}\n"
        ")"
    )


def _calc_section(title: str, rows: list[str]) -> str:
    return (
        "  #block(breakable: false, width: 100%, above: 0.42em, below: 0.2em)[\n"
        f"    #text(size: 8.6pt, weight: \"bold\", fill: rgb(\"#1a4b84\"))[{esc(title)}]\n"
        f"    {_calc_table(rows)}\n"
        "  ]"
    )


def _status_badge_color(status: str) -> tuple[str, str]:
    s = str(status).upper()
    if s in ("PASS", "SATISFIED", "CONDITIONAL_PASS"):
        return ("#ecfdf5", "#065f46")
    if s in ("WARN", "MIN_LINKS", "NOT_ASSESSED"):
        return ("#fffbeb", "#92400e")
    return ("#fef2f2", "#991b1b")


def _pad_footing_governing_status(o: dict) -> str:
    if o.get("blocked"):
        return "BLOCKED"
    verdicts = [
        o.get("slsBearingVerdict"),
        o.get("flexureX_Verdict"),
        o.get("flexureY_Verdict"),
        o.get("oneWayX_Verdict"),
        o.get("punching_Verdict"),
    ]
    for sev in ("BLOCKED", "FAIL", "WARN"):
        if sev in verdicts:
            return sev
    return "PASS"


def render_example_card(ex: dict) -> str:
    eid = ex["id"]
    el = ex["element"]
    o = ex["solverOutputs"]
    inp = ex["payload"]["inputs"]
    ref = ex["independentRef"]

    if el == "pad-footing":
        status_label = _pad_footing_governing_status(o)
    else:
        status_label = str(
            o.get("overallStatus")
            or ("BLOCKED" if o.get("blocked") or o.get("valid") is False else o.get("flexureStatus") or o.get("barLocalStatus") or "OK")
        )
    badge_bg, badge_fg = _status_badge_color(status_label)

    param_rows: list[str] = []
    solution_blocks: list[str] = []
    diff_note = ""

    if el == "beam":
        bw = inp["widthMm"]
        h = inp["depthMm"]
        c = inp["coverMm"]
        fcu = inp["fcu"]
        fy = 250 if str(inp["mainSteelGrade"]) == "250" else 500
        fyv = 250 if str(inp["linkSteelGrade"]) == "250" else 500
        bar_dia = inp["mainBarDia"]
        link_dia = inp["linkDia"]
        spans = inp.get("spanLengthsM", [inp["spanM"]])
        d = o["d_mm"]
        sw = o["selfWeight_kNm"]
        wd = o["wd_kNm"]
        gk_extra = inp["gkExtra"]
        qk = inp["qk"]
        M_sag = o["maxSagging_kNm"]
        M_hog = o["maxHogging_kNm"]
        M_gov = o["governingMoment_kNm"]
        b_eff = o["effectiveFlangeWidthMm"]
        b_comp = o.get("bComp_mm") or (b_eff if M_sag >= abs(M_hog) else bw)
        K = o["K"]
        Kp = o["K_prime"]
        z_mm = o.get("z_mm")
        x_mm = o.get("x_mm")
        As_req = o["As_req_mm2"]
        As_min = o.get("As_min_mm2")
        As_prov = o["As_prov_mm2"]
        As_p_req = o["As_prime_req_mm2"]
        As_p_prov = o.get("As_prime_prov_mm2")
        Mu_cap = o["Mu_cap_kNm"]
        V_max = o["maxShear_kN"]
        V_crit = o["V_crit_kN"]
        v = o["v_MPa"]
        vc = o["vc_MPa"]
        v_max = o["v_max_MPa"]
        asv_sv = o.get("Asv_over_sv")

        param_rows = [
            _calc_row("Support / Section", f"{inp['supportType']} · {inp['sectionType']}", f"Spans: {spans} m"),
            _calc_row("Beam b_w × h", f"{bw} mm × {h} mm", f"Cover c = {c} mm"),
            _calc_row("Materials f_cu / f_y", f"C{fcu} ({fcu} MPa) / Grade {inp['mainSteelGrade']}", f"Link Grade {inp['linkSteelGrade']} (f_yv={fyv})"),
            _calc_row("Bars φ / Link φ_v", f"T{bar_dia} / φ_v = {link_dia} mm", f"Self-weight: {'ON' if inp['includeSelfWeight'] else 'OFF'}"),
            _calc_row("Unfactored Loads", f"g_k,extra = {gk_extra} kN/m, q_k = {qk} kN/m", "DIL 2011 App. A: 24.5 kN/m³"),
        ]

        # Effective Depth
        solution_blocks.append(_calc_section("Effective Depth & Section", [
            _calc_row("Effective depth, d", f"{h} − {c} − {link_dia} − {bar_dia}/2"),
            _calc_row("", f"{fmt_num(d, 1)} mm", "Cl. 1.5 / 4.2.4.1", underline=True),
            *([_calc_row("Eff. flange width, b_eff", f"{fmt_num(b_eff, 0)} mm", "Cl. 5.2.1.2 Eq. 5.1–5.3", underline=True)] if b_eff != bw else []),
        ]))

        # Loading & Design Forces
        load_rows = [
            _calc_row("Self-weight, w_sw", f"24.5 × A_sw = {fmt_num(sw, 3)} kN/m", "DIL 2011 App. A"),
            _calc_row("ULS UDL (LC1), w_d", f"1.4({fmt_num(sw + gk_extra, 3)}) + 1.6({fmt_num(qk, 2)}) = {fmt_num(wd, 3)} kN/m", "Table 2.1"),
            _calc_row("Max Sagging, M+", f"{fmt_num(M_sag, 2)} kN·m", f"Gov: {o['govSagCaseId']}"),
            _calc_row("Max Hogging, M−", f"{fmt_num(M_hog, 2)} kN·m", f"Gov: {o['govHogCaseId']}"),
            _calc_row("Design Moment, M_gov", f"{fmt_num(M_gov, 2)} kN·m", underline=True),
            _calc_row("Max Shear, V_max", f"{fmt_num(V_max, 2)} kN", f"Gov: {o['govShearCaseId']}", underline=True),
        ]
        solution_blocks.append(_calc_section("Loading & Design Forces", load_rows))

        # Bending Moment (CH4 aligned substitutions)
        M_flex = o.get("flexureM_kNm") if o.get("flexureM_kNm") is not None else M_gov
        mode_note = "(Singly reinforced)" if o["flexureMode"] == "singly_reinforced" else "(Doubly reinforced — A'_s req'd)"
        steel_pct = (100.0 * As_prov) / (bw * h) if bw * h > 0 else 0.0
        bend_rows = [
            _calc_row("K = M / (b d² f_cu)", f"{fmt_num(M_flex, 2)}×10⁶ / ({fmt_num(b_comp, 0)} × {fmt_num(d, 1)}² × {fcu})"),
            _calc_row("", f"{fmt_num(K, 4)}", f"K' = {fmt_num(Kp, 3)} {mode_note}"),
            _calc_row("Lever arm, z", f"min(d[0.5+√(0.25−K/0.9)], 0.95d) = {fmt_num(z_mm, 1)} mm", f"x = {fmt_num(x_mm, 1)} mm (α_z={fmt_num(o['alpha_z'], 2)})"),
            _calc_row("Tension steel, A_s,req", f"{fmt_num(M_flex, 2)}×10⁶ / (0.87 × {fy} × {fmt_num(z_mm, 1)}) = {fmt_num(As_req, 1)} mm²", f"A_s,min = {fmt_num(As_min, 1)} mm²" if As_min is not None else "Table 9.1"),
            _calc_row("Provided A_s,prov", f"{o['mainBarLabel']} = {fmt_num(As_prov, 1)} mm²", f"100A_s/bh = {fmt_num(steel_pct, 2)}%", underline=True),
        ]
        if As_p_req > 0:
            bend_rows.append(_calc_row("Comp. steel, A'_s,req", f"{fmt_num(As_p_req, 1)} mm² (Prov: {o['compBarLabel']} = {fmt_num(As_p_prov, 1)} mm²)", "Eq. 6.13–6.16"))
        bend_rows.append(
            _calc_row(
                "Exact capacity, M_u",
                f"{fmt_num(Mu_cap, 2)} kN·m",
                "0.45 f_cu block (no carriers)" if o["flexureMode"] == "singly_reinforced" else "0.45 f_cu + strain-compat. f_sc",
                underline=True,
            )
        )
        solution_blocks.append(_calc_section("Design for Bending Moment (CH4)", bend_rows))

        # Shear (CH4 Table 6.3 explicit factors)
        rho_v = min(3.0, (100.0 * As_prov) / (bw * d)) if bw * d > 0 else 0.0
        d_fac = max(1.0, (400.0 / d) ** 0.25) if d > 0 else 1.0
        fcu_eff = min(80.0, max(25.0, float(fcu)))
        shear_rows = [
            _calc_row("Critical shear, V_crit", f"{fmt_num(V_crit, 2)} kN", "at d from support face"),
            _calc_row("Shear stress, v", f"{fmt_num(V_crit, 2)}×10³ / ({bw} × {fmt_num(d, 1)}) = {fmt_num(v, 3)} MPa", f"v_max = min(0.8√f_cu, 7.0) = {fmt_num(v_max, 2)} MPa"),
            _calc_row("100A_s/(b_v d) & (400/d)^¼", f"{fmt_num(rho_v, 2)}% (≤ 3.0) ; (400/{fmt_num(d, 1)})^¼ → {fmt_num(d_fac, 3)}", f"(f_cu/25)^⅓ = ({fmt_num(fcu_eff, 0)}/25)^⅓"),
            _calc_row("Concrete shear, v_c", f"0.79×({fmt_num(rho_v, 2)})^⅓×{fmt_num(d_fac, 2)}/1.25×({fmt_num(fcu_eff, 0)}/25)^⅓ = {fmt_num(vc, 3)} MPa", f"v_c + 0.4 = {fmt_num(vc + 0.4, 3)} MPa (Table 6.3)"),
            *([_calc_row("Req. A_sv / s_v", f"{fmt_num(asv_sv, 3)} mm²/mm", f"max s_v ≤ 0.75d = {fmt_num(0.75 * d, 0)} mm")] if asv_sv is not None else []),
            _calc_row("Links provided", f"{o['linkLabel']} ({inp['linkSteelGrade']})", f"Status: {o['shearStatus']}", underline=True),
        ]
        solution_blocks.append(_calc_section("Design for Shear at Support (Table 6.3)", shear_rows))

        # Deflection (CH4 Table 7.3–7.5 explicit steps)
        defl_ok = "Deflection ok" if o["deflPass"] else "FAIL — increase depth / steel"
        basic_r = o.get("deflBasicRatio")
        fs_val = o.get("deflFs_MPa")
        mt_val = o.get("deflTensionMF")
        mc_val = o.get("deflCompMF")
        ml_val = o.get("deflLongSpanFactor")
        defl_rows = [
            _calc_row("Basic L/d (Table 7.3)", f"{fmt_num(basic_r, 1)}", f"m_l = {fmt_num(ml_val, 3)} (Cl. 7.3.4.3)"),
            _calc_row("Service stress, f_s", f"⅔ f_y (A_s,req / A_s,prov) = {fmt_num(fs_val, 1)} MPa", f"m_t = {fmt_num(mt_val, 3)} (Table 7.4), m_c = {fmt_num(mc_val, 3)}"),
            _calc_row("Allowable L/d", f"{fmt_num(basic_r, 1)} × {fmt_num(ml_val, 3)} × {fmt_num(mt_val, 3)} × {fmt_num(mc_val, 3)} = {fmt_num(o['deflAllow'], 2)}", "Table 7.3–7.5"),
            _calc_row("Actual L/d vs Allow.", f"{fmt_num(o['deflActual'], 2)} vs {fmt_num(o['deflAllow'], 2)}", f"({defl_ok})", underline=True, op=":"),
        ]
        solution_blocks.append(_calc_section("Check Deflection by Span-to-depth Ratio", defl_rows))

        if o["flexureMode"] == "singly_reinforced":
            diff_note = (
                f"v0.17.0 求解器已改用嚴格 0.45 f_cu 矩形應力塊平衡計算 M_u = {fmt_num(Mu_cap, 2)} kN·m，"
                f"並依 IVE CH4 §4.2.3(a) 排除單筋梁頂部架立筋（{o['compBarLabel']}），與手算平衡法完全一致。"
            )
        else:
            diff_note = (
                f"v0.17.0 雙筋梁承載力 M_u = {fmt_num(Mu_cap, 2)} kN·m 已依 CH4 p.35 及 Cl. 6.1.2.4(c) 採應變相容受壓筋應力 "
                f"f_sc = min(0.87 f_y, E_s ε_cu(1 − d'/x))，高強混凝土或調幅未屈服時自動折減。"
            )

    elif el == "column":
        sec = f"Ø{inp['diameterMm']} mm" if inp["shape"] == "circular" else f"{inp['widthMm']}×{inp['depthMm']} mm"
        param_rows = [
            _calc_row("Section / Shape", f"{inp['shape']} {sec}", f"A_c = {fmt_num(o['Ac_mm2'], 0)} mm²"),
            _calc_row("Clear height, L_0", f"{inp['clearHeightM']} m ({inp['bracing']})", f"End X: {inp['endCondTopX']}/{inp['endCondBotX']}, Y: {inp['endCondTopY']}/{inp['endCondBotY']}"),
            _calc_row("Concrete / Rebar", f"C{inp['fcu']} · {o['barSummaryLabel']}", f"A_sc = {fmt_num(o['Asc_mm2'], 0)} mm² (ρ = {fmt_num(o['rhoPct'], 2)}%)"),
        ]
        solution_blocks.append(_calc_section("Effective Height & Slenderness (CH6)", [
            _calc_row("Eff. height factor, β", f"β_x = {fmt_num(o['betaEffX'], 2)}, β_y = {fmt_num(o['betaEffY'], 2)}", "Table 6.11–6.12"),
            _calc_row("Eff. height, l_e = β l_0", f"l_e,x = {fmt_num(o['betaEffX'], 2)}×{inp['clearHeightM']} = {fmt_num(o['lexM'], 3)} m ; l_e,y = {fmt_num(o['leyM'], 3)} m"),
            _calc_row("Slenderness l_e / h", f"x: {fmt_num(o['slenderRatioX'], 2)}, y: {fmt_num(o['slenderRatioY'], 2)}", f"Limit {o['slenderLimit']} ({'SLENDER' if o['isSlender'] else 'SHORT'})", underline=True),
            _calc_row("Add. moment M_add", f"M_add,x = {fmt_num(o['MaddX_kNm'], 1)}, M_add,y = {fmt_num(o['MaddY_kNm'], 1)} kN·m", f"K_x = {fmt_num(o['Kx'], 3)}"),
        ]))
        solution_blocks.append(_calc_section("Governing Biaxial Capacity & Shear", [
            _calc_row(f"Governing ({o['govCaseId']})", f"N = {fmt_num(o['N_kN'], 1)} kN, M_dx = {fmt_num(o['Mdx_kNm'], 1)}, M_dy = {fmt_num(o['Mdy_kNm'], 1)} kN·m", "N+ = compression"),
            _calc_row("DCR (Numerical Model)", f"{fmt_num(o['dcrExactPct'], 1)}%", "Cl. 6.2.1.4(a) strain compat.", underline=True),
            _calc_row("DCR (Simplified Method)", f"{fmt_num(o['dcrSimplifiedPct'], 1)}%", "Table 6.14 / Eq. 6.57–6.58" if inp["shape"] == "rectangular" else "Directional numerical check"),
            _calc_row("Axial ratio / Shear", f"N/(f_cu A_c) = {fmt_num(o['maxAxialRatio'], 3)} · Shear: {o['shearStatus']}", f"l_cr = {o['lcrGoverningMm']} mm", underline=True, op=":"),
        ]))
        diff_note = (
            "三維 N–M_x–M_y 為數值應變相容矩形應力塊模型（Fig. 6.1），與 CH6 簡化對稱配筋法（Eq. 6.57–6.58 / Table 6.14）數值可能略有差異。"
        )

    elif el == "slab":
        param_rows = [
            _calc_row("System / Case", f"{inp['slabType']} (Case {inp['twoWayCase']})", f"L_x × L_y = {inp['lxM']} × {inp['lyM']} m"),
            _calc_row("Thickness / Cover", f"h = {inp['thicknessMm']} mm, c = {inp['coverMm']} mm", f"C{inp['fcu']}, Grade {inp['mainSteelGrade']}"),
            _calc_row("Loads (unfactored)", f"Finishes = {inp['gkFinishesKPa']} kPa, Q_k = {inp['qkImposedKPa']} kPa", f"Self-weight: {'ON' if inp['includeSelfWeight'] else 'OFF'}"),
        ]
        sw_kpa = o["selfWeightKPa"]
        gk_slab = (sw_kpa if inp["includeSelfWeight"] else 0.0) + inp["gkFinishesKPa"]
        solution_blocks.append(_calc_section("Loading (per m width — CH5)", [
            _calc_row("Slab self-weight, g_sw", f"24.5 × {fmt_num(inp['thicknessMm']/1000.0, 3)} = {fmt_num(sw_kpa, 3)} kN/m²", "DIL 2011 App. A"),
            _calc_row("ULS load, n_ULS", f"1.4({fmt_num(gk_slab, 3)}) + 1.6({fmt_num(inp['qkImposedKPa'], 2)}) = {fmt_num(o['nUlsKPa'], 3)} kN/m²", f"(SW OFF: {fmt_num(o['nUlsSwOffKPa'], 3)} kN/m²)", underline=True),
        ]))
        solution_blocks.append(_calc_section("Effective Depth & Flexure", [
            _calc_row("Effective depth, d_x / d_y", f"d_x = {fmt_num(o['dxMm'], 1)} mm, d_y = {fmt_num(o.get('dyMm'), 1)} mm", "Outer / inner layer"),
            _calc_row("Design moment, M_max", f"{fmt_num(o['maxMomentKNmPerM'], 2)} kN·m/m", f"Gov: {o['govStripLabel']}", underline=True),
            _calc_row("A_s,req / A_s,prov", f"{fmt_num(o['govAsReqMm2PerM'], 0)} / {fmt_num(o['govAsProvMm2PerM'], 0)} mm²/m", f"Util = {fmt_num(o['govUtilPct'], 1)}%", underline=True, op=":"),
        ]))
        shear_rows = [
            _calc_row("Line shear, v vs v_c", f"{fmt_num(o['slabShearStressMPa'], 3)} vs {fmt_num(o['slabVcMPa'], 3)} MPa", f"Status: {o['slabShearStatus']} (Table 6.3)", underline=True, op=":"),
        ]
        if o.get("punchApplicable"):
            shear_rows.append(_calc_row("Punching shear", f"{o['punchStatus']}", "Cl. 6.1.5.7 / Fig. 6.14", underline=True, op=":"))
        solution_blocks.append(_calc_section("Shear & Punching Check", shear_rows))
        solution_blocks.append(_calc_section("Deflection & Crack Width (SLS)", [
            _calc_row("Basic L/d & f_s / m_t", f"Basic = {fmt_num(o.get('deflBasicRatio'), 1)}, f_s = {fmt_num(o.get('deflFs_MPa'), 1)} MPa, m_t = {fmt_num(o.get('deflTensionMF'), 3)}", f"m_c = {fmt_num(o.get('deflCompMF'), 3)}"),
            _calc_row("L/d Actual vs Allow.", f"{fmt_num(o['deflActual'], 1)} vs {fmt_num(o['deflAllow'], 1)}", f"{o['deflStatus']} (Table 7.3–7.5)", underline=True, op=":"),
            _calc_row("Crack width, w_k", f"{fmt_num(o['wkMm'], 3)} mm", f"Limit {inp['crackLimitMm']} mm ({o['crackStatus']})"),
        ]))

    elif el == "wall":
        bars = ex["payload"]["bars"]
        param_rows = [
            _calc_row("Geometry L × t × H", f"{inp['lengthM']} m × {inp['thicknessMm']} mm × {inp['heightM']} m", f"L/t = {fmt_num(o['lengthThicknessRatio'], 2)}"),
            _calc_row("Factored Top / UDL", f"N_t = {inp['topNkN']} kN, H_t = {inp['topHkN']} kN, w = {inp['udlKNm']} kN/m", f"SW: {'ON' if inp['includeSelfWeight'] else 'OFF'}"),
            _calc_row("Vertical Bars (2 faces)", f"2 × T{bars['verticalDiaMm']} @ {bars['verticalSpacingMm']} mm", f"Cut z = {o['cutZM']} m"),
        ]
        if not o["valid"]:
            solution_blocks.append(_calc_section("Wall Classification Gate (Cl. 6.2.1.1)", [
                _calc_row("Aspect ratio, L/t", f"{fmt_num(o['lengthThicknessRatio'], 2)} ≤ 4.0", "BLOCKED — Fail-Closed", underline=True),
                _calc_row("Action", "N / V / M suppressed — design as Column", "Cl. 6.2.1.1 / 1.4.4", op="→"),
            ]))
        else:
            a_arm = inp["heightM"] - o["cutZM"]
            solution_blocks.append(_calc_section("Self-Weight & Section Forces (at cut z)", [
                _calc_row("Area / Self-weight", f"A = {fmt_num(o['areaM2'], 3)} m², w_sw = 24.5×A = {fmt_num(o['weightKNm'], 3)} kN/m", f"γ_G w_sw = {fmt_num(o['wdKNm'], 3)} kN/m"),
                _calc_row("Lever arm, a = H − z", f"{inp['heightM']} − {o['cutZM']} = {fmt_num(a_arm, 2)} m", "Cantilever equilibrium"),
                _calc_row(f"Forces at z = {o['cutZM']} m", f"N = {fmt_num(o['cutN_kN'], 2)} kN, V = {fmt_num(o['cutV_kN'], 2)} kN, M = {fmt_num(o['cutM_kNm'], 2)} kN·m", f"|M|_max = {fmt_num(o['maxAbsMomentKNm'], 2)} kN·m", underline=True, op=":"),
            ]))
            solution_blocks.append(_calc_section("Vertical Reinforcement Check (per m)", [
                _calc_row("A_s,prov vs A_s,min", f"{fmt_num(o['barProvidedMm2PerM'], 1)} vs {fmt_num(o['barMinimumMm2PerM'], 1)} mm²/m", f"ρ = {fmt_num(o['barRhoPct'], 3)}% ({o['barLocalStatus']})", underline=True, op=":"),
                _calc_row("Max spacing limit", f"{o['barSpacingLimitMm']} mm", "Cl. 9.6.2"),
            ]))

    elif el == "staircase":
        param_rows = [
            _calc_row("Steps / R × G", f"{inp['steps']} risers × {inp['riseMm']} mm / {inp['goingMm']} mm", f"Waist = {inp['waistMm']} mm, B = {inp['widthM']} m"),
            _calc_row("Bearings / Cover / f_cu", f"{inp['supportLeftMm']}/{inp['supportRightMm']} mm, c = {inp['coverMm']} mm, C{inp['fcu']}", f"T{inp['barDiaMm']} @ {inp['barSpacingMm']} mm"),
            _calc_row("Loads (plan)", f"Finishes = {inp['finishesKPa']} kPa, Q_k = {inp['imposedKPa']} kPa", f"SW: {'ON' if inp['includeSelfWeight'] else 'OFF'}"),
        ]
        solution_blocks.append(_calc_section("Effective Span & Loading (Plan Projection)", [
            _calc_row("Eff. span, L_eff", f"{fmt_num(o['spanM'], 3)} m", f"Slope = {fmt_num(o['slopeDeg'], 1)}° (Cl. 6.6.1.3)", underline=True),
            _calc_row("Plan self-weight, g_sw", f"{fmt_num(o['selfWeightPlanKPa'], 3)} kN/m²", "Waist/cosθ + steps/2"),
            _calc_row("ULS strip load, w_ULS", f"1.4({fmt_num(o['selfWeightPlanKPa'] + inp['finishesKPa'], 3)}) + 1.6({fmt_num(inp['imposedKPa'], 2)}) = {fmt_num(o['wULS_kNm'], 3)} kN/m", underline=True),
            _calc_row("End reaction", f"0.5 w L = {fmt_num(o['reactionStrip_kNm'], 2)} kN/m (1 m strip)", f"Full B: {fmt_num(o['reactionFullWidth_kN'], 2)} kN"),
        ]))
        flex_rows = [
            _calc_row("Max moment, M_max", f"0.125 × {fmt_num(o['wULS_kNm'], 3)} × {fmt_num(o['spanM'], 3)}² = {fmt_num(o['maxMoment_kNmPerM'], 3)} kN·m/m", underline=True),
            _calc_row("Effective depth, d", f"{inp['waistMm']} − {inp['coverMm']} − {inp['barDiaMm']}/2 = {fmt_num(o['dMm'], 1)} mm"),
            _calc_row("A_s,req vs A_s,prov", f"{fmt_num(o['asReqMm2PerM'], 1)} vs {fmt_num(o['asProvMm2PerM'], 1)} mm²/m", f"{o['flexureStatus']} (min {fmt_num(o['asMinMm2PerM'], 0)})", underline=True, op=":"),
        ]
        if "exercise15Finishes" in o:
            ex15 = o["exercise15Finishes"]
            flex_rows.append(_calc_row("Finishes 1.0 → 1.5 kPa", f"w_ULS = {fmt_num(ex15['wULS_kNm'], 3)} kN/m, M_max = {fmt_num(ex15['maxMoment_kNmPerM'], 3)} kN·m/m", "Single-param exercise", op="→"))
        solution_blocks.append(_calc_section("Design Moment & Flexure Check (1 m strip)", flex_rows))
        ext = o.get("extendedDesign")
        if ext:
            solution_blocks.append(_calc_section("Waist Shear, Deflection & Detailing (Table 6.3 / 7.3–7.4 / Cl. 8.4.4)", [
                _calc_row(
                    "Waist shear, v vs v_c",
                    f"V_local = {fmt_num(ext['maxLocalShearKNPerM'], 2)} kN/m → v = {fmt_num(ext['vShearMPa'], 3)} vs v_c = {fmt_num(ext['vcMPa'], 3)} MPa",
                    f"{ext['shearStatus']} (Table 6.3)",
                    underline=True,
                    op=":",
                ),
                _calc_row(
                    "Deflection l/d (+15% bonus)",
                    f"Actual = {fmt_num(ext['actualLD'], 1)} vs Allow = {fmt_num(ext['allowableLD'], 1)} (Basic {ext['basicLD']} × m_t {fmt_num(ext['mfTension'], 2)} × {fmt_num(ext['flightBonusFactor'], 2)})",
                    f"{ext['deflectionStatus']} (Cl. 6.6.2.1)",
                    underline=True,
                    op=":",
                ),
                _calc_row(
                    "Dist. steel & anchorage",
                    f"{ext['transverseLabel']} ({fmt_num(ext['asTransProvMm2PerM'], 0)} vs {fmt_num(ext['asTransReqMm2PerM'], 0)} mm²/m, {ext['transverseStatus']}) · L_anc = {ext['anchorageLengthMm']} mm",
                    "Cl. 9.3.1.1 / 8.4.4",
                    op=":",
                ),
            ]))

    elif el == "pad-footing":  # pad-footing (CH7)
        param_rows = [
            _calc_row("Pad L_x × L_y × h", f"{inp['lxM']} m × {inp['lyM']} m × {inp['thicknessMm']} mm", f"Col: {inp['colCxMm']}×{inp['colCyMm']} mm"),
            _calc_row("Materials / Bearing", f"C{inp['fcu']}, q_a = {inp['soilBearingKPa']} kPa", f"Basis: {inp['soilBearingBasis']}"),
            _calc_row("SLS Actions", f"N = {inp['nSlsKN']} kN, M_x = {inp['mxSlsKNm']}, M_y = {inp['mySlsKNm']} kN·m", "Serviceability"),
            _calc_row("ULS Actions", f"N = {inp['nUlsKN']} kN, M_x = {inp['mxUlsKNm']}, M_y = {inp['myUlsKNm']} kN·m", "Ultimate"),
            _calc_row("Bottom Steel", f"X: T{inp['barDiaX']}@{inp['barSpacingXMm']}, Y: T{inp['barDiaY']}@{inp['barSpacingYMm']}", f"Cover = {inp['coverMm']} mm"),
        ]
        if o["blocked"]:
            solution_blocks.append(_calc_section("SLS Bearing Pressure & Uplift Gate (CH7)", [
                _calc_row("Gross q_min", f"{fmt_num(o['slsQMinGrossKPa'], 2)} kPa < 0", f"Kern = {fmt_num(o['slsKernRatio'], 3)} > 1.0 (BLOCKED)", underline=True),
                _calc_row("Verdicts", f"Bearing: {o['slsBearingVerdict']} · Flex: {o['flexureX_Verdict']} · Punch: {o['punching_Verdict']}", f"Settlement: {o['settlementVerdict']}", op=":"),
            ]))
        else:
            solution_blocks.append(_calc_section("SLS Ground Bearing Pressure (CH7)", [
                _calc_row("q_max / q_min (gross)", f"{fmt_num(o['slsQMaxGrossKPa'], 2)} / {fmt_num(o['slsQMinGrossKPa'], 2)} kPa", f"vs q_a = {inp['soilBearingKPa']} kPa ({o['slsBearingVerdict']})", underline=True),
            ]))
            solution_blocks.append(_calc_section("ULS Bending Moment (Net Pressure)", [
                _calc_row("Effective depths", f"d_x = {fmt_num(o.get('dXMm'), 1)} mm, d_y = {fmt_num(o.get('dYMm'), 1)} mm, d_avg = {fmt_num(o.get('dAvgMm'), 1)} mm", f"Net p_avg = {fmt_num(o['ulsPAvgKPa'], 2)} kPa"),
                _calc_row("M_ux / M_uy (col face)", f"{fmt_num(o['flexureX_M_kNm'], 2)} / {fmt_num(o['flexureY_M_kNm'], 2)} kN·m", f"Verdict: {o['flexureX_Verdict']}/{o['flexureY_Verdict']}", underline=True),
                _calc_row("K / z (X-dir)", f"K = {fmt_num(o.get('flexureX_K'), 4)}, z = {fmt_num(o.get('flexureX_zMm'), 1)} mm", f"A_s,req={fmt_num(o.get('flexureX_AsReq'), 0)} / min={fmt_num(o.get('flexureX_AsMin'), 0)} mm²"),
                _calc_row("A_s,gov / A_s,prov (X)", f"{fmt_num(o['flexureX_AsGov'], 0)} / {fmt_num(o['flexureX_AsProv'], 0)} mm²", op=":"),
            ]))
            shear_rows = [
                _calc_row("1.0d One-way shear (X)", f"V_1d = {fmt_num(o.get('oneWayX_V_kN'), 1)} kN → v = {fmt_num(o['oneWayX_vMPa'], 3)} vs v_c = {fmt_num(o['oneWayX_vcMPa'], 3)} MPa", f"{o['oneWayX_Verdict']}", underline=True, op=":"),
                _calc_row("Col face u_0 / v_max", f"u_0 = {fmt_num(o.get('punching_u0Mm'), 0)} mm, v_max = {fmt_num(o.get('punching_vMaxMPa'), 3)} MPa", "Cl. 6.7.2"),
                _calc_row("1.5d Perimeter u_1 / V_p", f"u_1 = {fmt_num(o.get('punching_u1Mm'), 0)} mm, V_p = {fmt_num(o.get('punching_Vp_kN'), 1)} kN", f"ρ_avg = {fmt_num(o.get('punching_rhoAvgPct'), 2)}%"),
                _calc_row("1.5d Punching v_1 vs v_c", f"v_1 = {fmt_num(o['punching_v1MPa'], 3)} vs v_c = {fmt_num(o['punching_vcMPa'], 3)} MPa", f"{o['punching_Verdict']}", underline=True, op=":"),
                _calc_row("Settlement / Sliding", f"{o['settlementVerdict']} / {o['slidingOverturningVerdict']}", "Not assessed in this module", op=":"),
            ]
            if "thick550Comparison" in o:
                tc = o["thick550Comparison"]
                shear_rows.append(_calc_row("h 350 → 550 mm exercise", f"v_1 = {fmt_num(tc['punching_v1MPa'], 3)} / {fmt_num(tc['punching_vcMPa'], 3)} MPa ({tc['punching_Verdict']})", "Single-param exercise", op="→"))
            solution_blocks.append(_calc_section("Shear & Stability Checks (Cl. 6.7 / CoP 2017)", shear_rows))

    else:  # pile-cap (CH7 §7.2.4 / HKCP-2013 Cl. 6.7.3)
        v = o["verdicts"]
        n_p = inp["pileCount"]
        steel_desc = (
            f"{inp['barCountX']}T{inp['barDiaXMm']} (X) & {inp['barCountY']}T{inp['barDiaYMm']} (Y)"
            if n_p == 4
            else f"{inp['barCountX']}T{inp['barDiaXMm']} ({'per band' if n_p == 3 else 'main tie'})"
        )
        param_rows = [
            _calc_row("Pile Group / Spacing", f"{n_p} × Ø{inp['pileDiaMm']} mm, L = {inp['pileSpacingXMm']} mm", f"L/φ = {fmt_num(o['maxSpacingRatio'], 2)} (Edge {inp['edgeClearanceMm']} mm)"),
            _calc_row("Cap Size & Depth", f"{fmt_num(o['capLxMm'], 0)} × {fmt_num(o['capLyMm'], 0)} × {inp['thicknessMm']} mm (A = {fmt_num(o['planAreaM2'], 2)} m²)", f"Col: {inp['colCxMm']}×{inp['colCyMm']} mm, c = {inp['coverMm']} mm"),
            _calc_row("Materials / Steel", f"C{inp['fcu']}, Grade {inp['steelGrade']} · {steel_desc}", f"1.5φ conc.: {'YES' if inp['concentrateBarsInPileBands'] else 'NO'}"),
            _calc_row("Column Loads & Moments", f"G_k = {inp['gkKN']} kN, Q_k = {inp['qkKN']} kN · M_x,SLS/ULS = {inp['mxSlsKNm']}/{inp['mxUlsKNm']} kN·m", f"Cap SW: {'ON' if inp['includeCapSelfWeight'] else 'OFF'} ({fmt_num(o['capSelfWeightKN'], 1)} kN)"),
            _calc_row("Allowable Pile Load", f"P_allow = {inp['pileAllowableLoadKN']} kN (SLS)", "CoP Foundations 2017 Ch. 5"),
        ]
        if o["blocked"]:
            solution_blocks.append(_calc_section("SLS Pile Reactions & Fail-Closed Uplift Gate (Cl. 6.7.3)", [
                _calc_row("P_SLS,max / P_SLS,min", f"{fmt_num(o['pSlsMaxKN'], 1)} / {fmt_num(o['pSlsMinKN'], 1)} kN", "Tension/uplift pile < 0 → BLOCKED" if o["tensionPileDetected"] else "Precondition BLOCKED", underline=True),
                _calc_row("Verdicts", f"Overall: {v['overall']} · Truss: {v['trussFlexureX']} · Shear: {v['criticalSectionShear']}", f"Geotech/Sett: {v['pileGeotechCapacity']}", op=":"),
            ]))
        else:
            solution_blocks.append(_calc_section("SLS Pile Loads & Effective Depth (CoP Foundations 2017 Ch. 5)", [
                _calc_row("Design column load, F_u", f"1.4({inp['gkKN']}) + 1.6({inp['qkKN']}) = {fmt_num(o['nUlsColKN'], 1)} kN", f"SLS Col = {fmt_num(o['nSlsColKN'], 1)} kN"),
                _calc_row("Pile SLS max / min", f"{fmt_num(o['pSlsMaxKN'], 1)} / {fmt_num(o['pSlsMinKN'], 1)} kN (Util {fmt_num(o['slsUtilMaxPct'], 1)}%)", f"vs P_allow = {inp['pileAllowableLoadKN']} kN ({v['slsPileLoad']})", underline=True),
                _calc_row("Effective depth, d", f"{fmt_num(o['dDesignMm'], 1)} mm", "Upper bottom bar layer (3/4-pile)" if n_p >= 3 else "Bottom bar centroid (2-pile)", underline=True),
            ]))
            truss_rows = [
                _calc_row("Tie force, T_chord / T_tot", f"{fmt_num(o['tensionPerChordXKN'], 1)} kN/chord (Total {fmt_num(o['tensionTotalXKN'], 1)} kN)", f"Strut θ = {fmt_num(o['strutAngleDeg'], 1)}°"),
                _calc_row("A_s,req vs A_s,eff (prov)", f"{fmt_num(o['asReqXMm2'], 1)} vs {fmt_num(o['asEffXMm2'], 1)} mm² (Prov {fmt_num(o['asProvXMm2'], 1)})", f"min {fmt_num(o['asMinXMm2'], 0)} ({v['trussFlexureX']})", underline=True, op=":"),
                _calc_row("Anchorage L_anc (Cl. 8.4.4)", f"{fmt_num(o['anchorageLengthMm'], 0)} mm beyond pile c/l (Straight {fmt_num(o['availableStraightOverhangMm'], 0)} mm)", "Bend up end faces" if o["bendUpHookRequired"] else "Straight OK", op=":"),
            ]
            solution_blocks.append(_calc_section("(1) Bottom Tension Steel — Truss Analogy (Cl. 6.7.3.1–6.7.3.2)", truss_rows))
            enh_label = "2.0d/a_v" if n_p == 2 else "1.5d/a_v"
            shear_rows = [
                _calc_row("(2) Col face u_0 / v_max", f"u_0 = {fmt_num(o['u0Mm'], 0)} mm → v_max = {fmt_num(o['vMaxAppliedMPa'], 3)} vs {fmt_num(o['vMaxAllowMPa'], 2)} MPa", f"{v['colFaceShear']} (min 0.8√f_cu, 7.0)", underline=True, op=":"),
                _calc_row("(3) Critical section 0.2φ", f"a_v = {fmt_num(o['avXMm'], 1)} mm, b_v = {fmt_num(o['bvXMm'], 0)} mm, V = {fmt_num(o['vDesignXKN'], 1)} kN", "Fig. 6.19 (0.2φ inside pile)"),
                _calc_row("v_c → v_c,enh / v_c,eff", f"{fmt_num(o['vcBaseXMPa'], 3)} × {fmt_num(o['enhFactorX'], 2)} ({enh_label}) = {fmt_num(o['vcEnhXMPa'], 3)} → eff {fmt_num(o['vcEffXMPa'], 3)} MPa", "3φ strip weighted" if o["wideSpacingTriggered"] else "Full width enhanced"),
                _calc_row("Applied v vs v_c,eff", f"v = {fmt_num(o['vAppliedXMPa'], 3)} vs v_c,eff = {fmt_num(o['vcEffXMPa'], 3)} MPa", f"{v['criticalSectionShear']} (Table 6.3)", underline=True, op=":"),
            ]
            if o["punchingRequired"]:
                shear_rows.append(_calc_row("(4) 1.5d Punching (L > 3φ)", f"u_1 = {fmt_num(o['u1Mm'], 0)} mm, V_p = {fmt_num(o['vPunchKN'], 1)} kN → v_1 = {fmt_num(o['v1MPa'], 3)} vs v_c = {fmt_num(o['vcPunchMPa'], 3)} MPa", f"{v['punchingShear']} (Cl. 6.7.3.3)", underline=True, op=":"))
            else:
                shear_rows.append(_calc_row("(4) 1.5d Punching Check", f"EXEMPT — L/φ = {fmt_num(o['maxSpacingRatio'], 2)} ≤ 3.0", "Cl. 6.7.3.3", op=":"))
            shear_rows.append(_calc_row("Pile Geotech / Settlement", f"{v['pileGeotechCapacity']} / {v['groupSettlementLateral']}", "Separate GI / pile design required", op=":"))
            if "q3Exercise" in o:
                q3 = o["q3Exercise"]
                shear_rows.append(_calc_row("CH7 Q.3 Exercise (Ø460)", f"F_u={fmt_num(q3['nUlsColKN'], 0)} kN, A_s,req={fmt_num(q3['asReqXMm2'], 0)} mm², v_max={fmt_num(q3['vMaxAppliedMPa'], 2)}, a_v={fmt_num(q3['avXMm'], 1)} mm, v_c,enh={fmt_num(q3['vcEnhXMPa'], 2)} MPa", f"({q3['overall']})", op="→"))
            solution_blocks.append(_calc_section("(2)–(4) Shear, Punching & Scope Checks (Cl. 6.7.3.3 / Fig. 6.19)", shear_rows))

    diff_block = ""
    if diff_note:
        diff_block = (
            f"\n  #v(0.18em)\n"
            f"  #block(breakable: false, width: 100%, inset: 4.5pt, radius: 2.5pt, fill: rgb(\"#fffbeb\"), stroke: 0.4pt + rgb(\"#f59e0b\"))["
            f"#text(size: 7.5pt, fill: rgb(\"#92400e\"))[*參考手算註解 · Engineering Note:* {esc(diff_note)}]]"
        )

    exercise_block = ""
    if ex.get("singleParamExercise"):
        sp = ex["singleParamExercise"]
        exercise_block = (
            f"\n  #v(0.15em)\n"
            f"  #text(size: 7.6pt, fill: rgb(\"#92400e\"))[*只改一項練習 · Single-Parameter Exercise:* "
            f"{esc(sp['noteZh'])} / {esc(sp['noteEn'])}]"
        )

    sol_joined = "\n".join(solution_blocks)

    return f"""#block(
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
      [#text(size: 9.4pt, weight: "bold", fill: report-accent)[{esc(eid)} — {esc(ex['titleZh'])}] #h(0.3em) #text(size: 8.0pt, fill: luma(90))[| {esc(ex['titleEn'])} (`?example={esc_raw(eid)}`)]],
      [#box(inset: (x: 5pt, y: 2pt), radius: 3pt, fill: rgb("{badge_bg}"), stroke: 0.4pt + rgb("{badge_fg}"))[#text(size: 7.3pt, weight: "bold", fill: rgb("{badge_fg}"))[{esc(status_label)}]]],
    )
    #v(0.15em)
    #line(length: 100%, stroke: 0.4pt + luma(210))
    #v(0.15em)
    #text(size: 8.0pt)[*Question / 題目：* {esc(ex['summaryZh'])} #text(fill: luma(95))[— {esc(ex['summaryEn'])}]]
    #v(0.18em)
    #text(size: 8.1pt, weight: "bold", fill: rgb("#1e293b"))[Design parameters]
    {_calc_table(param_rows)}
  ]
  #v(0.16em)
  #text(size: 8.5pt, weight: "bold", fill: rgb("#0f4c81"))[Solution (v{esc(ex['solverVersion'])} — CON4339 CH1–CH7 Aligned Format)]
{sol_joined}{diff_block}
  #v(0.16em)
  #text(size: 7.4pt, fill: luma(90))[*獨立核對 · Independent Ref:* {esc(ref['metric'])} (`{esc_raw(ref['formula'])}` · {esc(ref['applicability'])})]{exercise_block}
]
#v(0.35em)
"""


def render_release_history_table(changelog: list[dict], max_rows: int = 12) -> str:
    rows = []
    for entry in changelog[:max_rows]:
        ver = f"v{entry['version']}"
        dt = entry.get("releaseDate", "")
        impact = "CoP 計算變動 · Calc Impact" if entry.get("calculationImpact") else "文件／介面／管線 · Docs/UI/CI"
        summary = entry.get("summary", "").strip()
        if len(summary) > 260:
            summary = summary[:257].rstrip() + "..."
        rows.append(
            f"  [*{esc(ver)}* #linebreak() #text(size: 7.5pt, fill: luma(95))[{esc(dt)}]], "
            f"[#text(size: 7.8pt)[{esc(impact)}]], "
            f"[#text(size: 8.0pt)[{esc(summary)}]],"
        )
    body = "\n".join(rows)
    return f"""#table(
  columns: (14%, 19%, 67%),
  inset: 5.5pt,
  stroke: 0.5pt + luma(185),
  fill: (_, y) => if y == 0 {{ rgb("#e2e8f0") }} else if calc.odd(y) {{ rgb("#f8fafc") }} else {{ white }},
  table.header([*版本 · Ver.*], [*性質 · Scope*], [*更新摘要 · Release Summary (Auto-Synced from `changelog.json`)*]),
{body}
)
"""


def render_textbook_table(tbl: dict) -> str:
    headers = tbl["headers"]
    rows = tbl["rows"]
    ncols = len(headers)
    col_spec = ", ".join(["1fr"] * ncols)
    hdr_cells = ", ".join(f"[*{esc(h)}*]" for h in headers)
    body_lines = []
    for row in rows:
        cells = ", ".join(f"[{esc(c)}]" for c in row)
        body_lines.append(f"    {cells},")
    body_str = "\n".join(body_lines)
    return (
        f"#block(breakable: false, width: 100%, above: 0.45em, below: 0.55em)[\n"
        f"  #text(size: 8.3pt, weight: \"bold\", fill: report-accent)[{esc(tbl['captionZh'])}]\n"
        f"  #v(0.2em)\n"
        f"  #table(\n"
        f"    columns: ({col_spec}),\n"
        f"    inset: 4.5pt,\n"
        f"    stroke: 0.45pt + rgb(\"#cbd5e1\"),\n"
        f"    fill: (_, y) => if y == 0 {{ rgb(\"#e2ecf7\") }} else if calc.odd(y) {{ rgb(\"#f8fafc\") }} else {{ white }},\n"
        f"    table.header({hdr_cells}),\n"
        f"    ..({body_str})\n"
        f"  )\n"
        f"]\n"
    )


def render_textbook_chapter(
    ch: dict,
    by_el: dict[str, list[dict]],
    case_study: dict | None = None,
    proj_benchmark_block: str = "",
) -> str:
    parts: list[str] = []
    parts.append("\n#pagebreak(weak: true)\n")
    parts.append(f"= 第 {esc(ch['number'])} 章：{esc(ch['titleZh'])} · {esc(ch['titleEn'])}\n\n")

    obj_items = "\n".join(f"- {esc(o)}" for o in ch.get("learningObjectivesZh", []))
    clause_items = "\n".join(
        f"- *{esc(c['clause'])}*（{esc(c['code'])}）：{esc(c['descZh'])}"
        for c in ch.get("keyClauses", [])
    )
    parts.append(
        "#chapter-opener(\n"
        f"  [{esc(ch['partZh'])} · {esc(ch['partEn'])}],\n"
        f"  [{esc(ch['number'])}],\n"
        f"  [{esc(ch['titleZh'])}],\n"
        f"  [{esc(ch['titleEn'])}],\n"
        f"  [{esc(ch['subtitleZh'])}],\n"
        f"  [\n{obj_items}\n  ],\n"
        f"  [\n{clause_items}\n  ],\n"
        ")\n\n"
    )

    if ch.get("diagramId"):
        diag_path = f"diagrams/{ch['diagramId']}.svg"
        parts.append(
            f"#figure-box(\"{diag_path}\", [{esc(ch.get('diagramCaptionZh', ''))}], [{esc(ch.get('diagramCaptionEn', ''))}])\n\n"
        )

    for sec in ch.get("sections", []):
        parts.append(f"== {esc(sec['headingZh'])} · {esc(sec['headingEn'])}\n\n")
        p_zh = sec.get("paragraphsZh", [])
        p_en = sec.get("paragraphsEn", [])
        for idx, pz in enumerate(p_zh):
            parts.append(f"{esc(pz)}\n\n")
            if idx < len(p_en) and p_en[idx]:
                parts.append(f"#text(size: 8.6pt, fill: luma(75))[{esc(p_en[idx])}]\n\n")

        for eq in sec.get("equations", []):
            parts.append(
                f"#eq-box([{esc(eq['eqNo'])}], [{esc(eq['labelZh'])} · {esc(eq['labelEn'])}], [$ {eq['typst']} $])\n"
            )

        for tbl in sec.get("tables", []):
            parts.append(render_textbook_table(tbl))

        for callout in sec.get("callouts", []):
            kind = callout["kind"]
            badge = (
                "原則原理 · KEY PRINCIPLE"
                if kind == "principle"
                else "屋宇署條文精要 · HK BD CoP SPOTLIGHT"
                if kind == "cop"
                else "工程警戒 · ENGINEERING CAUTION"
            )
            title_txt = f"{callout['titleZh']} · {callout['titleEn']}"
            parts.append(
                f"#callout-box(\"{kind}\", [{esc(badge)}], [{esc(title_txt)}], [{esc(callout['bodyZh'])}], [{esc(callout['bodyEn'])}])\n"
            )

    # Chapter 3 Special: PolyU CSE30310 Lecture 5 Continuous T-Beam ABCD Case Study
    if case_study is not None:
        parts.append(f"\n== {esc(case_study['titleZh'])}\n\n")
        parts.append(f"#text(size: 8.4pt, fill: luma(80))[{esc(case_study['sourceNote'])}]\n\n")
        parts.append(f"{esc(case_study['problemZh'])}\n\n")
        parts.append(
            "#figure-box(\"diagrams/continuous-tbeam-abcd.svg\", [圖 3.2：PolyU CSE30310 三跨連續 T 形梁 ABCD（3×5.0 m）Table 6.6 彎矩包絡與配筋分區。], [Fig. 3.2: Continuous 3-span T-beam ABCD moment envelope — midspans act as T-beams; interior supports act as doubly reinforced rectangular sections.])\n\n"
        )
        for st in case_study["steps"]:
            parts.append(
                "#block(breakable: false, width: 100%, radius: 4pt, fill: rgb(\"#f8fafc\"), stroke: 0.5pt + rgb(\"#cbd5e1\"), inset: 7pt, above: 0.35em, below: 0.4em)[\n"
                f"  #grid(columns: (1fr, auto), gutter: 6pt, [#text(size: 8.6pt, weight: \"bold\", fill: report-accent)[{esc(st['stepNo'])} · {esc(st['headingZh'])}]], [#box(fill: rgb(\"#ecfdf5\"), stroke: 0.4pt + rgb(\"#059669\"), radius: 3pt, inset: (x: 5pt, y: 2pt))[#text(size: 7.4pt, weight: \"bold\", fill: rgb(\"#065f46\"))[{esc(st['resultBadge'])}]]])\n"
                f"  #v(0.2em)\n"
                f"  #text(size: 8.2pt)[{esc(st['summaryZh'])}]\n"
                f"  #v(0.25em)\n"
                f"  #align(center)[#text(size: 9.2pt, fill: rgb(\"#0f172a\"))[$ {st['typst']} $]]\n"
                "]\n"
            )

    # Extra element reference tables preserved cleanly
    el_key = ch.get("elementKey")
    if el_key == "column":
        parts.append(
            """== 柱端部支承條件 1–4 與側移（Braced / Unbraced）對照表 · End Conditions 1–4 Reference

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
"""
        )
    elif el_key == "slab":
        parts.append(
            """== 樓板抗剪與沖切檢核清單（D2-SLAB-01 三階段新規）· Slab Shear & Punching Checklist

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
"""
        )
    elif el_key == "pile-cap":
        parts.append(
            r"""== 2 樁／3 樁／4 樁承台桁架公式與短剪跨增強對照（IVE CH7 & HKCP Cl. 6.7.3）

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
"""
        )

    if proj_benchmark_block:
        parts.append(proj_benchmark_block)

    # Render linked worked examples from snapshot
    if el_key and by_el.get(el_key):
        parts.append("\n== 本章五個單一數據源實算例題 · Five Single-Source Worked Examples\n\n")
        for ex in by_el[el_key]:
            parts.append(render_example_card(ex))

    return "".join(parts)


def render_appendix_a(bd_codes: list[dict], geoguides: list[dict]) -> str:
    parts: list[str] = []
    parts.append("\n#pagebreak(weak: true)\n")
    parts.append("= 附錄 A：香港屋宇署全部 39 本作業守則、設計手冊與指引總目暨 CEDD Geoguides 1–7\n\n")
    parts.append(
        "下表完整收錄香港特別行政區政府屋宇署（BD）官方總覽頁（`bd.gov.hk`）五大類別全部 39 份現行作業守則、設計手冊及技術指引（核對基準：2026 年 9 月），連同土木工程拓展署土力工程處（CEDD GEO）7 本岩土工程指南。線上互動教科書版本中每項均可直接點擊開啟官方 PDF。\n\n"
    )
    rows = []
    for c in bd_codes:
        rows.append(
            f"  [*{c['no']}*], [{esc(c['categoryZh'])}], [*{esc(c['title'])}* #linebreak() #text(size: 7pt, fill: luma(90))[{esc(c['edition'])}]], [{esc(c['scopeZh'])}],"
        )
    parts.append(
        "#set text(size: 7.6pt)\n"
        "#table(\n"
        "  columns: (5%, 12%, 41%, 42%),\n"
        "  inset: 3.8pt,\n"
        "  stroke: 0.4pt + rgb(\"#cbd5e1\"),\n"
        "  fill: (_, y) => if y == 0 { rgb(\"#e2ecf7\") } else if calc.odd(y) { rgb(\"#f8fafc\") } else { white },\n"
        "  table.header([*No.*], [*分類*], [*官方文件名稱與現行版本*], [*適用工程範疇摘要*]),\n"
        + "\n".join(rows)
        + "\n)\n#set text(size: 9.8pt)\n\n"
    )

    gg_rows = []
    for g in geoguides:
        gg_rows.append(
            f"  [*GG{g['no']}*], [*{esc(g['title'])}*], [{esc(g['edition'])}], [{esc(g['scopeZh'])}],"
        )
    parts.append(
        "== CEDD 土力工程處岩土工程指南（Geoguides 1–7，良好實務建議標準）\n\n"
        "#block(breakable: false)[\n"
        "#set text(size: 7.9pt)\n"
        "#table(\n"
        "  columns: (8%, 31%, 15%, 46%),\n"
        "  inset: 4.5pt,\n"
        "  stroke: 0.45pt + rgb(\"#cbd5e1\"),\n"
        "  fill: (_, y) => if y == 0 { rgb(\"#e2ecf7\") } else if calc.odd(y) { rgb(\"#f8fafc\") } else { white },\n"
        "  table.header([*編號*], [*指南名稱*], [*版本*], [*工程範疇與岩土溯源守則*]),\n"
        + "\n".join(gg_rows)
        + "\n)\n]\n"
    )
    return "".join(parts)


def render_appendix_b(rebar: dict) -> str:
    parts: list[str] = []
    parts.append("\n#pagebreak(weak: true)\n")
    parts.append("= 附錄 B：香港標準鋼筋截面積與雙肢箍筋 Asv/sv 速查表（PolyU CSE30310）\n\n")
    parts.append(f"{esc(rebar['sourceNote'])}\n\n")

    # Table B.1: 1-12 bars
    counts = rebar["barCounts"]
    hdr1 = ", ".join(["[*φ (mm)*]"] + [f"[*{n} 支*]" for n in counts])
    rows1 = []
    for d in rebar["barDiasMm"]:
        vals = rebar["barCountAreasMm2"][str(d)]
        cells = ", ".join([f"[*T{d}*]"] + [f"[{v}]" for v in vals])
        rows1.append(f"  {cells},")
    parts.append(
        "== 表 B.1：1–12 支標準鋼筋總截面積（mm²）\n"
        "#block(breakable: false)[\n"
        "#set text(size: 7.5pt)\n"
        "#table(\n"
        f"  columns: (auto, {', '.join(['1fr'] * len(counts))}),\n"
        "  align: (left, " + ", ".join(["right"] * len(counts)) + "),\n"
        "  inset: 3.6pt,\n"
        "  stroke: 0.4pt + rgb(\"#cbd5e1\"),\n"
        "  fill: (_, y) => if y == 0 { rgb(\"#e2ecf7\") } else if calc.odd(y) { rgb(\"#f8fafc\") } else { white },\n"
        f"  table.header({hdr1}),\n"
        + "\n".join(rows1)
        + "\n)\n]\n\n"
    )

    # Table B.2: Spacing mm2/m
    sp = rebar["spacingsMm"]
    hdr2 = ", ".join(["[*φ / 間距*]"] + [f"[*\\@{s}*]" for s in sp])
    rows2 = []
    for d in rebar["barDiasMm"]:
        vals = rebar["barSpacingAreasMm2PerM"][str(d)]
        cells = ", ".join([f"[*T{d}*]"] + [f"[{v}]" for v in vals])
        rows2.append(f"  {cells},")
    parts.append(
        "== 表 B.2：樓板與牆身每米寬度鋼筋面積（mm²/m）\n"
        "#block(breakable: false)[\n"
        "#set text(size: 7.5pt)\n"
        "#table(\n"
        f"  columns: (auto, {', '.join(['1fr'] * len(sp))}),\n"
        "  align: (left, " + ", ".join(["right"] * len(sp)) + "),\n"
        "  inset: 3.6pt,\n"
        "  stroke: 0.4pt + rgb(\"#cbd5e1\"),\n"
        "  fill: (_, y) => if y == 0 { rgb(\"#e2ecf7\") } else if calc.odd(y) { rgb(\"#f8fafc\") } else { white },\n"
        f"  table.header({hdr2}),\n"
        + "\n".join(rows2)
        + "\n)\n]\n\n"
    )

    # Table B.3: 2-leg links Asv/sv
    lsp = rebar["linkSpacingsMm"]
    hdr3 = ", ".join(["[*雙肢 2L / sv*]"] + [f"[*\\@{s}*]" for s in lsp])
    rows3 = []
    for d in rebar["linkDiasMm"]:
        vals = rebar["linkTwoLegAsvOverSv"][str(d)]
        cells = ", ".join([f"[*2L-φ{d}*]"] + [f"[{v:.3f}]" for v in vals])
        rows3.append(f"  {cells},")
    parts.append(
        "== 表 B.3：雙肢箍筋（2-Leg Links）抗剪配筋率 Asv/sv（mm²/mm）\n"
        "#block(breakable: false)[\n"
        "#set text(size: 7.4pt)\n"
        "#table(\n"
        f"  columns: (auto, {', '.join(['1fr'] * len(lsp))}),\n"
        "  align: (left, " + ", ".join(["right"] * len(lsp)) + "),\n"
        "  inset: 3.4pt,\n"
        "  stroke: 0.4pt + rgb(\"#cbd5e1\"),\n"
        "  fill: (_, y) => if y == 0 { rgb(\"#e2ecf7\") } else if calc.odd(y) { rgb(\"#f8fafc\") } else { white },\n"
        f"  table.header({hdr3}),\n"
        + "\n".join(rows3)
        + "\n)\n]\n"
    )
    return "".join(parts)


def render_appendix_c(rules: list[dict], changelog: list[dict], version: str, example_count: int) -> str:
    parts: list[str] = []
    parts.append("\n#pagebreak(weak: true)\n")
    parts.append("= 附錄 C：6 大結構工程合理性手算核對法則與版本演進摘要\n\n")
    parts.append("任何軟件輸出皆須經獨立工程師心算／手算量級交叉核對，切忌盲目採信計算機報表：\n\n")
    for r in rules:
        parts.append(
            f"#eq-box([{esc(r['no'])}], [{esc(r['titleZh'])} · {esc(r['titleEn'])}], [$ {r['formulaTypst']} $])\n"
            f"#text(size: 8.4pt)[{esc(r['guidanceZh'])}]\n"
            f"#v(0.25em)\n"
        )
    parts.append(f"\n== 近期版本演進摘要 · Release Evolution (`v0.12.0 → v{esc(version)}`)\n\n")
    parts.append(render_release_history_table(changelog, max_rows=10))
    parts.append(
        f"""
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
    本教科書 PDF 對應版本：`v{esc(version)}`（`HKStructViz-User-Manual-v{esc(version)}.pdf`）。可於網址後方直接加上 `?example=BM1` 至 `?example=PC5` 一鍵重現全部 {example_count} 個單一數據源算例，或於網頁右上角點擊「線上教科書 Textbook」以紙本淺色模式互動閱讀。
  ]
]
"""
    )
    return "".join(parts)


def main() -> int:
    pkg = json.loads(PKG_PATH.read_text(encoding="utf-8"))
    changelog = json.loads(CHANGELOG_PATH.read_text(encoding="utf-8"))
    data = json.loads(SNAPSHOT_PATH.read_text(encoding="utf-8"))
    textbook = json.loads(TEXTBOOK_PATH.read_text(encoding="utf-8"))

    version = pkg["version"]
    latest_cl = changelog[0]
    if latest_cl["version"] != version:
        print(
            f"[build_manual] ERROR: package.json ({version}) !== changelog.json[0] ({latest_cl['version']})",
            file=sys.stderr,
        )
        return 1
    if data.get("solverVersion") != version:
        print(
            f"[build_manual] ERROR: workedExamples.snapshot.json solverVersion ({data.get('solverVersion')}) !== {version}. "
            "Run `npx tsx scripts/export_worked_examples.ts` first.",
            file=sys.stderr,
        )
        return 1

    # Ensure crisp vector SVG diagrams exist before Typst compilation
    diag_gen = ROOT / "scripts" / "generate_manual_diagrams.py"
    if diag_gen.exists():
        subprocess.run([sys.executable, str(diag_gen)], check=True)

    release_date = latest_cl.get("releaseDate", "")
    examples = data["examples"]
    proj = data["projectBenchmark"]
    by_el: dict[str, list[dict]] = {}
    for ex in examples:
        by_el.setdefault(ex["element"], []).append(ex)

    eq_uls = next(e for e in proj["evaluation"]["equilibriumByCase"] if e["caseId"] == "ULS1")
    eq_sls = next(e for e in proj["evaluation"]["equilibriumByCase"] if e["caseId"] == "SLS1")
    b1 = proj["evaluation"]["b1Summary"]
    c1 = proj["evaluation"]["c1Summary"]
    c1_sls = next(c for c in c1["caseTotals"] if c["caseId"] == "SLS1")
    c1_uls = next(c for c in c1["caseTotals"] if c["caseId"] == "ULS1")

    proj_benchmark_block = f"""
== 基準驗收模型 HK-PROJ-01 實算對照 · Benchmark Verification (`HK-PROJ-01`)

以下數值直接讀取自本版單一數據源快照（`S1: 4.0 m × 6.0 m, Gk = 5.0 kPa 含板自重, Qk = 3.0 kPa`；`B1/B2` 與 `C1–C4` 額外自重關閉）：

#block(breakable: false)[
#table(
  columns: (26%, 38%, 36%),
  inset: 5.5pt,
  stroke: 0.45pt + rgb("#cbd5e1"),
  fill: (_, y) => if y == 0 {{ rgb("#e2ecf7") }} else if calc.odd(y) {{ rgb("#f8fafc") }} else {{ white }},
  table.header([*傳力階段 · Transfer Step*], [*手算公式 · Hand Formula*], [*實算輸出 · Verified Output*]),
  [S1 → B1 / B2 (分擔寬 2.0 m)], [`Gk = 5.0 × 2.0 = 10.00`; `Qk = 3.0 × 2.0 = 6.00`], [Gk = {b1['transferredGkLineKNm']:.2f} kN/m · Qk = {b1['transferredQkLineKNm']:.2f} kN/m],
  [B1 → C1 / C2 (簡支端反力)], [`RG = 10.0 × 6.0 / 2 = 30.00`; `RQ = 6.0 × 6.0 / 2 = 18.00`], [RG = {c1['transferredGkKN']:.2f} kN · RQ = {c1['transferredQkKN']:.2f} kN],
  [C1 SLS (1.0G + 1.0Q)], [`1.0 × 30.0 + 1.0 × 18.0 = 48.00 kN (+Down)`], [{c1_sls['totalDownKN']:.2f} kN downward (Mx/My: not_provided)],
  [C1 ULS (1.4G + 1.6Q)], [`1.4 × 30.0 + 1.6 × 18.0 = 70.80 kN (+Down)`], [{c1_uls['totalDownKN']:.2f} kN downward],
  [全域垂直平衡 SLS], [`(5.0 + 3.0) × 4.0 × 6.0 = 192.0000 kN`], [Applied {eq_sls['totalAppliedDownKN']:.4f} vs ΣCols {eq_sls['totalColumnDownKN']:.4f} kN (殘差 {eq_sls['residualKN']:.6f} kN)],
  [全域垂直平衡 ULS], [`(1.4×5.0 + 1.6×3.0) × 24 = 283.2000 kN`], [Applied {eq_uls['totalAppliedDownKN']:.4f} vs ΣCols {eq_uls['totalColumnDownKN']:.4f} kN (殘差 {eq_uls['residualKN']:.6f} kN ≤ 0.0001)],
)
]
"""

    meta = textbook["meta"]
    sources_bullets = "\n".join(f"    - {esc(s)}" for s in meta["academicSources"])

    typ_parts: list[str] = []
    typ_parts.append(
        f"""// HKStructViz v{version} Hong Kong RC Structural Engineering Textbook & Bilingual User Manual
// AUTO-GENERATED from src/data/textbookData.json, workedExamples.snapshot.json & changelog.json
#import "report-theme.typ": report-accent, textbook-gold, report-theme, chapter-opener, eq-box, callout-box, figure-box

#show: report-theme.with(
  title: "HKStructViz v{version} 結構工程教科書",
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
          HONG KONG STRUCTURAL ENGINEERING TEXTBOOK SERIES · VERSION {esc(version)}
        ]
      ]
      #v(1.0em)
      #text(size: 22pt, weight: "bold", fill: report-accent)[{esc(meta['bookTitleZh'])}]
      #v(0.35em)
      #text(size: 13.5pt, weight: "semibold", fill: luma(55))[{esc(meta['bookTitleEn'])}]
      #v(0.8em)
      #line(length: 100%, stroke: 1.2pt + textbook-gold)
      #v(0.8em)
      #text(size: 9.8pt, fill: rgb("#334155"))[{esc(meta['subtitleZh'])}]
      #v(0.25em)
      #text(size: 8.6pt, style: "italic", fill: luma(85))[{esc(meta['subtitleEn'])}]
      #v(1.1em)
      #table(
        columns: (28%, 72%),
        inset: 5.5pt,
        stroke: 0.45pt + rgb("#cbd5e1"),
        fill: (_, y) => if calc.odd(y) {{ rgb("#f8fafc") }} else {{ white }},
        [*出版版本 · Edition*], [v{esc(version)}（發布日期：{esc(release_date)} · Schema v{esc(data['schemaVersion'])}）],
        [*雙軌架構 · Dual Output*], [{esc(meta['editionNoteZh'])}],
        [*構件與算例 · Scope*], [11 章專業結構設計教程（含 PolyU CSE30310 連續 T 形梁 ABCD 專題與第 11 章預應力混凝土導論）＋ 全 7 構件 {len(examples)} 個單一數據源算例（145 項獨立 Python 核對通過）],
        [*工程附錄 · Appendices*], [附錄 A（香港屋宇署全 39 份官方規範＋CEDD Geoguides 1–7）· 附錄 B（PolyU 標準鋼筋面積與箍筋 Asv/sv 表）· 附錄 C（6 大手算核對法則與版本演進）],
      )
      #v(1.0em)
      #text(size: 8.8pt, weight: "bold", fill: report-accent)[參考規範與香港大專教學體系 · Authoritative Standards & Academic Basis]
      #v(0.2em)
      #set text(size: 8.1pt, fill: rgb("#334155"))
{sources_bullets}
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
"""
    )

    # Render all 11 Textbook Chapters from single-source textbookData.json
    for ch in textbook["chapters"]:
        cs = textbook["continuousTBeamCaseStudy"] if ch["id"] == "ch3-beam" else None
        p_block = proj_benchmark_block if ch["id"] == "ch10-project-transfer" else ""
        typ_parts.append(render_textbook_chapter(ch, by_el, case_study=cs, proj_benchmark_block=p_block))

    # Render Appendices A, B, C
    typ_parts.append(render_appendix_a(textbook["bdCodesCatalogue"], textbook["ceddGeoguides"]))
    typ_parts.append(render_appendix_b(textbook["rebarTables"]))
    typ_parts.append(render_appendix_c(textbook["sanityRules"], changelog, version, len(examples)))

    MANUAL_DIR.mkdir(parents=True, exist_ok=True)
    full_typ = "".join(typ_parts)
    OUT_TYP_PATH.write_text(full_typ, encoding="utf-8")
    print(f"[build_manual] Generated {OUT_TYP_PATH} ({len(full_typ)} chars) for v{version} ({len(textbook['chapters'])} chapters, {len(examples)} examples).")

    target_pdf = PUBLIC_DIR / f"HKStructViz-User-Manual-v{version}.pdf"
    cmd = ["typst", "compile", str(OUT_TYP_PATH), str(target_pdf)]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        print(f"[build_manual] ERROR: typst compile failed:\n{res.stderr}", file=sys.stderr)
        return res.returncode
    if res.stderr.strip():
        print(f"[build_manual] Typst notes:\n{res.stderr.strip()}")

    # Remove stale older-version manual PDFs in public/
    removed_old = []
    for pdf in sorted(PUBLIC_DIR.glob("HKStructViz-User-Manual-v*.pdf")):
        if pdf.resolve() != target_pdf.resolve():
            pdf.unlink()
            removed_old.append(pdf.name)

    size_kb = target_pdf.stat().st_size / 1024.0
    print(f"[build_manual] Compiled {target_pdf} ({size_kb:.1f} KB).")
    if removed_old:
        print(f"[build_manual] Removed stale manual PDF(s): {', '.join(removed_old)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
