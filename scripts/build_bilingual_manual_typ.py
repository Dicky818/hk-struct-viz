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
    note_markup = f"#text(size: 7.3pt, fill: luma(85))[{esc(note)}]" if note else ""
    return (
        f"    [#align(right)[#text(size: 7.8pt, fill: rgb(\"#1e293b\"))[{esc(label)}]]], "
        f"[#align(center)[#text(size: 7.8pt, fill: rgb(\"#0f4c81\"))[{esc(op)}]]], "
        f"[#text(size: 7.8pt, fill: rgb(\"#0f4c81\"))[{val_markup}]], "
        f"[{note_markup}],"
    )


def _calc_table(rows: list[str]) -> str:
    inner = "\n".join(rows)
    return (
        "#table(\n"
        "  columns: (27%, 3.5%, 44.5%, 25%),\n"
        "  inset: (x: 2.2pt, y: 1.7pt),\n"
        "  stroke: none,\n"
        f"{inner}\n"
        ")"
    )


def _calc_section(title: str, rows: list[str]) -> str:
    return (
        "  #block(breakable: false, width: 100%, above: 0.35em, below: 0.15em)[\n"
        f"    #text(size: 8.2pt, weight: \"bold\", fill: rgb(\"#0f4c81\"))[{esc(title)}]\n"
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


def main() -> int:
    pkg = json.loads(PKG_PATH.read_text(encoding="utf-8"))
    changelog = json.loads(CHANGELOG_PATH.read_text(encoding="utf-8"))
    data = json.loads(SNAPSHOT_PATH.read_text(encoding="utf-8"))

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

    sections_meta = [
        (
            "beam",
            "梁與轉換梁模組指南及 5 個實算例子 · Beam & Transfer Beam Workspace (BM1–BM5)",
            "支援簡支梁、懸臂梁、2–5 跨等跨／不等跨連續梁及「轉換梁（Transfer Beam，Cl. 5.5 + 2024 年 4 月修訂 Cl. 6.9 壓拉桿模型 STM）」模式，涵蓋矩形、T 形與 L 形截面、固定／鉸支／滾支端支座、多工況活載棋盤分佈包絡（CoP Concrete 2013 Cl. 5.2.5 / Table 2.1）、高強混凝土分段中性軸係數（K' = 0.156 / 0.120 / 0.094）、Table 6.3 抗剪及 Table 7.3–7.5 撓度核對。自 v0.16.4 起，3D 切面、內力圖（BMD/SFD/AFD）及 A4 列印嚴格共用離散求解站並支援 3D 點選截面，彎矩、剪力與軸力各自獨立標示單位；無效梁高觸發 Fail-Closed BLOCKED（v0.16.2）；轉換梁模式強制誠實範圍判定（不發出無條件全局 PASS，並依 Cl. 6.9.3.5 檢核 0.25% 腹板鋼筋網與 Cl. 7.2.4 早期熱裂）。",
            "Supports simply-supported, cantilever, 2–5 span unequal continuous beams, and Transfer Beam mode (HKCP-2020 Cl. 5.5 + Apr 2024 Cl. 6.9 Strut-and-Tie Model, Cl. 6.1.2.5(g) short shear span, Cl. 6.9.3.5 0.25% web mesh, Cl. 7.2.4 thermal crack control, and honest FAIL/BLOCKED/NOT ASSESSED scope verdicts). Since v0.16.4, 3D cut planes, BMD/SFD/AFD diagrams, and A4 print share the exact discrete solver stations with interactive 3D picking and per-force unit labels; invalid section depth triggers Fail-Closed BLOCKED.",
        ),
        (
            "column",
            "柱模組使用指南、端部條件 1–4 詳解與 5 個實算例子 · Column Workspace, End Conditions 1–4 & Examples (CL1–CL5)",
            "支援矩形及圓形（含螺旋箍筋 Cl. 6.2.1.4(e)(iii) Eq. 6.58a）鋼筋混凝土柱，具備多工況雙向偏心 N–Mx–My 3D 極限破壞曲面及同截面帶符號抗剪檢核（Eq. 6.22）。側欄內置端部支承條件 1–4 對照卡（Condition 1 剛接 Fixed、Condition 2 半剛接 Semi-rigid、Condition 3 鉸支 Pinned、Condition 4 自由端 Free End — 僅限無支撐柱頂 Unbraced Top，且兩端不得同為 3/4；Braced vs Unbraced 明確區分是否具側向滾支／側移自由度）。",
            "Supports rectangular and circular (including helical links per Cl. 6.2.1.4(e)(iii) Eq. 6.58a) RC columns with multi-case biaxial N–Mx–My 3D failure surfaces and same-section signed shear checks (Eq. 6.22). Includes the interactive End Conditions 1–4 guide (Fixed / Semi-rigid / Pinned / Free End) and Braced vs Unbraced Table 6.11–6.12 fail-closed guards.",
        ),
        (
            "slab",
            "樓板與轉換板模組指南（含 D2-SLAB-01 三階段抗剪／沖切）及 5 個例子 · Slab & Transfer Plate Workspace (SL1–SL5)",
            "涵蓋五大結構系統：單向板、雙向板（Table 6.5–6.7 九類支承邊界）、無梁平板（Flat Slab）、密肋／井字板（Waffle / Ribbed Slab）及轉換板（Transfer Plate，600–4000 mm 多層鋼筋形心、上下柱雙重沖切與 Cl. 6.9 三維 STM；缺少幾何證據時不享小開孔豁免）。自 v0.16.6–v0.16.8 完成 D2-SLAB-01 三階段修復後，全面落實：(1) 雙向實心板逐邊 Table 6.7 線剪力與獨立 Y 向頂筋檢核、取消 Table 6.3 深度因子暗夾；(2) 密肋／井字板實心頭外緣負彎矩肋抗剪改用實配頂筋與 d_top、每肋頂筋枝數（waffleTopBarsPerRib）、Cl. 6.1.4.4(g) 嚴格 v < vc 及 Cl. 6.1.4.4(a) 雙向 1.5d 沖切切入密肋區 NOT_ASSESSED 守衛；(3) 無梁平板柱周與托板外緣改用普通板頂層深度與實配外緣頂筋（舊檔缺欄 Fail-Closed BLOCKED）、Fig. 6.14 精確矩形周界射線開孔扣減（多孔開孔 NOT_ASSESSED）、h ≤ 200 mm 需沖切箍筋直接 FAIL、以及 Cl. 6.1.2.5(c) / Cl. 6.1.5.7(c) 鋼筋錨固確認機制。",
            "Covers five structural systems: One-Way, Two-Way (Table 6.5–6.7), Flat Slab, Ribbed/Waffle Slab, and Transfer Plate (600–4000 mm multi-layer steel centroid, dual punching, Cl. 6.9 3D STM, and strict opening-exemption evidence rules). Following D2-SLAB-01 Phases 1–3 (v0.16.6–v0.16.8), the solver enforces: (1) two-way per-edge Table 6.7 linear shear with explicit Y top steel and un-clamped Table 6.3 depth factor; (2) ribbed/waffle solid-head hogging rib shear using provided top steel and d_top, strict v < vc (Cl. 6.1.4.4(g)), and Cl. 6.1.4.4(a) NOT_ASSESSED guard when 1.5d cuts into ribs; (3) flat-slab column and drop-panel outer-edge punching with independent drop-edge top steel (legacy missing-field Fail-Closed BLOCKED), exact Fig. 6.14 rectangular ray opening deduction (multi-opening NOT_ASSESSED), h <= 200 mm link prohibition FAIL, and Cl. 6.1.2.5(c)/6.1.5.7(c) anchorage confirmation.",
        ),
        (
            "wall",
            "結構牆／剪力牆模組指南與 5 個實算例子 · Structural Wall Workspace (WL1–WL5)",
            "分析單片固定底懸臂結構牆在頂部軸力、側向推力、均布風壓及自重（24.5 kN/m³）下的全高軸力、剪力與彎矩包絡，自動尋找反向側荷載引起的內部 V=0 極值點（WL2）。自 v0.13.0 起進一步補齊 HKCP-2020 Cl. 6.2.2 短牆／長細軸壓、24 層面內壓彎應變協調、面內抗剪、Cl. 9.6.2 豎向筋、Cl. 9.6.3 水平筋與 Cl. 9.9.3.1 軸壓比檢核。當牆長厚比 L/t ≤ 4.0（如 WL4）時觸發 Fail-Closed 封鎖，依 Cl. 6.2.1.1 提示改按柱設計。",
            "Analyzes fixed-base cantilevered RC shear walls under top axial/horizontal loads, lateral pressure, and self-weight (24.5 kN/m³), locating interior V=0 extrema (WL2). Since v0.13.0, also covers Cl. 6.2.2 short/slender axial capacity, 24-layer in-plane strain-compatibility flexure, in-plane shear, Cl. 9.6.2/9.6.3 vertical & horizontal detailing, and Cl. 9.9.3.1 axial ratio. Enforces a Fail-Closed block when L/t <= 4.0 (WL4, Cl. 6.2.1.1).",
        ),
        (
            "staircase",
            "樓梯模組指南、ST1 基準與 5 個實算例子 · Staircase Workspace & Examples (ST1–ST5)",
            "分析簡支直跑及整體現澆含上下平台之鋼筋混凝土樓梯（CoP Concrete 2013 Cl. 6.6.1.2 Eq. 6.70 & Cl. 6.6.1.3），將斜腰板與三角踏步自重精確換算至水平投影面，計算有效跨度 L_eff 並同步繪製局部斜向 BMD／SFD／AFD（顯示切面值與 |max|），區分 1 m 單位板帶反力與全梯寬 B 總反力。自 v0.18.0 起深度整合 stairDesign.ts 進階檢核至 KPI、右側溯源、A4 列印與本說明書，完整涵蓋 Table 6.3 無箍筋腰板抗剪（含 0.67 深度係數下限及 80 MPa 上限）、Table 7.3–7.4 暨 Cl. 6.6.2.1（梯段佔比 ≥ 60% 之 +15% 跨厚比增益）撓度檢核、Cl. 9.3.1.1(a) 橫向分布筋與 Cl. 8.4.4 陰角防拉脫交叉錨固 L_anc；4.5 kN 集中活載與直接裂縫寬度仍誠實標示為 NOT ASSESSED。ST1 基準固定為面層 1.0 kPa（w_ULS = 18.042 kN/m、M_max = 29.228 kN·m/m），並附「只改一項至 1.5 kPa」練習對照。",
            "Designs simply-supported and monolithic RC stair flights with optional landings (Cl. 6.6.1.2 Eq. 6.70 & Cl. 6.6.1.3), projecting inclined waist and triangular steps onto horizontal plan, plotting inclined local BMD/SFD/AFD with |max| readouts, and distinguishing 1 m strip vs full-width B reactions. Since v0.18.0, stairDesign.ts is deeply integrated into KPIs, provenance, A4 print, and this manual: Table 6.3 waist shear without links (0.67 floor, 80 MPa cap), Table 7.3–7.4 + Cl. 6.6.2.1 (+15% flight bonus) deflection, Cl. 9.3.1.1(a) transverse steel, and Cl. 8.4.4 re-entrant corner anchorage L_anc, while keeping 4.5 kN point load and direct crack width honestly NOT ASSESSED. Maintains ST1 1.0 kPa baseline + 1.5 kPa single-parameter exercise.",
        ),
        (
            "pad-footing",
            "獨立基礎模組指南（含 CEDD Geoguides 1–7）與 5 個實算例子 · Pad Footing Workspace (PF1–PF5)",
            "第 6 個核心構件：單柱剛性矩形鋼筋混凝土獨立基礎，依據屋宇署《基礎作業守則 2017（2024 版 + 2025 年 9 月修訂）》Cl. 4.2–4.4.1、《混凝土作業守則 2013（2020 版）》Cl. 6.7.1–6.7.2 及土木工程拓展署（CEDD）Geoguides 1–7 岩土工程指南。自 v0.16.1 起，匯入舊檔或輸入介面欠缺明確容許承壓值 qa 或地勘依據時直接 Fail-Closed 封鎖（絕不擅自補上 250 kPa 預設值）；自 v0.16.5 起移除所有容量門檻之 1e-6 偏移，嚴格落實不放水邊界判定。嚴格分離 SLS 地基承壓與 ULS 淨反力 RC 設計（柱面雙向抗彎、1.0d 單向剪、柱面壓剪及 1.5d 沖切）；基底出現負壓脫空（q_min < 0，如 PF4）時以紅斜線顯示脫空區並直接封鎖；沉降與滑移／傾覆明示 NOT ASSESSED。",
            "6th RC element: single-column rigid rectangular RC pad footing compliant with HK BD CoP Foundations 2017 (2024 Ed. + Sep 2025 Amend.), CoP Concrete 2013 Cl. 6.7.1–6.7.2, and CEDD Geoguides 1–7. Since v0.16.1, missing soilBearingKPa or GI provenance fails closed BLOCKED on both UI and A4 print (zero silent 250 kPa fallback); since v0.16.5, all capacity checks use unpadded limits (1e-6 padding removed). Separates SLS bearing from ULS net RC flexure/1.0d shear/1.5d punching, blocks partial uplift fail-closed (PF4), and reports settlement/sliding as NOT ASSESSED.",
        ),
        (
            "pile-cap",
            "樁承台模組指南（Cl. 6.7.3 桁架類比與 CoP Foundations 2017 第 5 章）與 5 個實算例子 · Pile Cap Workspace (PC1–PC5)",
            "第 7 個核心構件（v0.19.0 新增）：剛性 2 樁深梁式、3 樁等邊切角三角形及 4 樁矩形鋼筋混凝土樁承台，依據屋宇署《混凝土作業守則 2013（2020 版）》Cl. 6.7.3、Fig. 6.19、Table 6.3、Cl. 8.4.4 與《基礎作業守則 2017（2024 版）》第 5 章編寫，並精確對標 IVE CON4339 CH7 §7.2.4 基準例與自測題 Q.3。嚴格執行 Fail-Closed 守衛：欠缺明確單樁容許工作荷載 P_allow 或地勘／試樁依據（含舊檔 JSON／網址匯入）、兩樁面外彎矩 My ≠ 0、基樁重疊（L ≤ φ）或任一基樁受拉拔（P_min < 0，如 PC5）均直接封鎖輸出 BLOCKED；當樁心距 L/φ > 3.0（如 PC4）自動觸發 Cl. 6.7.3.1 1.5φ 拉力帶折減、Cl. 6.7.3.3 3φ 剪力增強帶加權與柱周 1.5d 沖切檢核；單樁岩土承載力及群樁沉降／水平抗力均誠實標示 NOT ASSESSED。",
            "7th RC element (added in v0.19.0): rigid 2-pile beam-type, 3-pile truncated equilateral triangular, and 4-pile rectangular RC pile caps compliant with HK BD CoP Concrete 2013 Cl. 6.7.3, Fig. 6.19, Table 6.3, Cl. 8.4.4, and CoP Foundations 2017 Ch. 5, benchmarked directly against IVE CON4339 CH7 §7.2.4 and Self-Assessment Q.3. Enforces Fail-Closed BLOCKED on missing P_allow/GI provenance, 2-pile out-of-plane My != 0, overlapping piles, or tension/uplift piles (PC5); activates 1.5φ tie band reduction, 3φ shear strip weighting, and 1.5d punching check whenever L/φ > 3.0 (PC4); explicitly reports pile geotechnical capacity and group settlement/lateral resistance as NOT ASSESSED.",
        ),
    ]

    typ_parts: list[str] = []
    typ_parts.append(
        f"""// HKStructViz v{version} Bilingual Traditional Chinese + English User Manual
// AUTO-GENERATED from package.json, src/data/changelog.json & src/data/workedExamples.snapshot.json
#import "report-theme.typ": report-accent, report-theme

#show: report-theme.with(
  title: "HKStructViz v{version} 使用說明書 · User Manual",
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
    #text(size: 24pt, weight: "bold", fill: report-accent)[HKStructViz v{version} 結構工程師使用說明書]
    #v(0.22em)
    #text(size: 15.5pt, weight: "bold", fill: luma(50))[Structural Engineer Bilingual User Manual (繁中加英文)]
    #v(0.8em)
    #text(size: 10.2pt, fill: luma(80))[
      七大鋼筋混凝土構件（梁／轉換梁 · 柱 · 樓板／轉換板 · 剪力牆 · 樓梯 · 獨立基礎 · 樁承台）#linebreak()
      共 {len(examples)} 個單一數據源算例暨「工程模型 Project」多層重力傳力與風荷載指南 #linebreak()
      7 RC Elements ({len(examples)} Single-Source Worked Examples), Transfer Structures & Project Load Transfer Guide
    ]
    #v(1.3em)
    #line(length: 55%, stroke: 0.7pt + report-accent)
    #v(1.2em)
    #table(
      columns: (30%, 70%),
      inset: 5.8pt,
      stroke: 0.5pt + luma(190),
      fill: (_, y) => if calc.odd(y) {{ rgb("#f8fafc") }} else {{ white }},
      [*版本 · Release*], [v{esc(version)} (Schema v{esc(data['schemaVersion'])} · Per-Release Auto-Synced PDF)],
      [*規範基準 · Standards*], [BD CoP Concrete 2013 (2020 Ed. + 2022–2024 Amend.) · CoP Foundations 2017 (2024 Ed. + Sep 2025 Amend., PNAP APP-18) · CoP DIL 2011 (2021 Ed.) · CoP Wind 2019 (+ Dec 2023) · CEDD Geoguides 1–7 · CS2:2012],
      [*算例覆蓋 · Coverage*], [{len(examples)} 個獨立完整算例（BM1–BM5、CL1–CL5、SL1–SL5、WL1–WL5、ST1–ST5、PF1–PF5、PC1–PC5）+ 工程模型重力傳力基準（HK-PROJ-01，283.20 kN 全域平衡）],
      [*核對基準 · Verification*], [單一數據源算例快照（145 項獨立第一性原理 Python 核對誤差 < 0.5%，平衡殘差 ≤ 0.0001 kN）+ 全套自動化 Vitest、實機瀏覽器與發版守衛驗證],
      [*發布日期 · Date*], [{esc(release_date)} · GitHub Pages Static App (No Supabase)],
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
  fill: (_, y) => if y == 0 {{ rgb("#e2e8f0") }} else if calc.odd(y) {{ rgb("#f8fafc") }} else {{ white }},
  [*介面區域 · Pane*], [*功能與操作方式（繁體中文）*], [*Functionality & Controls (English)*],
  [*左側參數欄* #linebreak() Left Sidebar], [提供所有幾何、支承、材料（C30–C100、CS2 鋼筋）、荷載、錨固確認與自重開關（24.5 kN/m³）。每個連續數值均支援「拖動滑桿」與「直接輸入兩位小數」雙向同步；清空未完成輸入絕不靜默當作 0。], [All geometry, supports, materials (C30–C100, CS2 bars), loads, anchorage confirmations, and self-weight toggles (24.5 kN/m³). Every continuous field provides both a slider and 2-decimal numeric box; blank edits never silently revert to 0.],
  [*中央視口區* #linebreak() Center Pane], [由上至下依序為：4 格核心 KPI 儀表板 → 3D 鋼筋與變形模型（具自動 2D 向量後備）→ 同步互動式內力圖（BMD 受拉側向下、SFD、AFD、N–M 互動面、基底反力雲圖或樁承台平面／桁架立面圖）。梁模組支援於 3D 直接點選求解站與內力圖同步。], [Strict top-to-bottom scan order: 4-card KPI strip, interactive Three.js 3D model (with 2D SVG fallback for print), and synchronized interactive force diagrams (BMD, SFD, AFD, N–M curves, bearing heatmap, or pile-cap plan/truss elevation). Beam supports direct 3D station picking synced with diagrams and A4 print.],
  [*右側溯源抽屜* #linebreak() Right CoP Drawer], [每一檢核步驟嚴格按三層次展示：(1) 規範公式 → (2) 當前數值代入 → (3) 逐步推導與香港屋宇署 CoP / CEDD Geoguides 確切書名、條文、公式／表號、印刷頁碼及官方 PDF 連結。], [Every verification card follows a strict 3-tier order: (1) Code/mechanics formula, (2) Live unrounded value substitution, and (3) Step-by-step derivation citing exact HK BD CoP / CEDD Geoguides book, clause, table/equation, printed page, and official PDF link.],
)

== 算例庫（Worked Examples Library）與資料保護操作 · Using the {len(examples)}-Example Library

點擊頂部導覽列「算例庫 Examples」或透過網址參數（例如 `?example=ST1`、`?example=PF1`、`?example=PC1`、`?example=BM1`）即可一鍵載入全部 {len(examples)} 個經獨立 Python 腳本核對的完整算例。系統提供四大防錯保障：

Clicking *算例庫 Examples* in the top header or opening a direct deep link (such as `?example=ST1`, `?example=PF1`, `?example=PC1`, or `?example=BM1`) loads any of the {len(examples)} independently audited examples from the single source of truth (`src/data/workedExamples.ts`). Four safeguards protect active engineering work:

1. *單一數據源 · Single Source of Truth:* 算例庫、測試套件、快照檔 `workedExamples.snapshot.json` 及本說明書全部同步自目前版本 `v{esc(version)}` 之求解器。
2. *未儲存修改三選一保護 · Dirty-State 3-Choice Guard:* 若當前構件已有未儲存修改，切換算例前會彈出確認窗，提供「另存副本 JSON 並載入」、「直接覆蓋」或「取消」三個選項。
3. *即時欄位差異與一鍵還原 · Live Diff & Restore:* 載入算例後若調整任何參數，頂部橫幅立即列出被修改欄位（如 `finishesKPa: 1→1.5`），並提供「還原此例 Restore」一鍵回復基準。
4. *JSON 與 A4 列印元資料 · Export & Print Traceability:* 匯出 JSON 與 A4 列印表頭自動記錄算例 ID、修訂號、軟件版本與作用截面提示；若觸發 `BLOCKED` 則 A4 頁首亦同步標註 `BLOCKED`。

= 版本演進與最新功能摘要 · Release Evolution & Recent Updates (`v0.11.0 → v{esc(version)}`)

下表由 `src/data/changelog.json` 自動同步生成，匯總近期版本之核心工程升級、規範修正與發版守衛演進（完整歷史請於網頁右上角點擊版本徽章 `v{esc(version)}` 查閱）：

The table below is auto-generated from `src/data/changelog.json` on every release, summarizing key structural upgrades, CoP fixes, and fail-closed safeguards:

{render_release_history_table(changelog, max_rows=12)}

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

    # Render Chapters 5–11 (7 elements × 5 examples = 35 examples)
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

        if el_key == "slab":
            typ_parts.append(
                """== 樓板抗剪與沖切輸入核對表（D2-SLAB-01 三階段新規）· Slab Shear & Punching Input Checklist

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
"""
            )

        if el_key == "pile-cap":
            typ_parts.append(
                """#block(breakable: false)[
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
"""
            )

        typ_parts.append("== 五個單一數據源實算例題 · Five Single-Source Worked Examples\n\n")
        for ex in by_el.get(el_key, []):
            typ_parts.append(render_example_card(ex))

    # Chapter 12: Official HK BD Code & CEDD Geoguides Baseline Table
    typ_parts.append(
        f"""
#pagebreak(weak: true)
= 香港屋宇署官方規範與 CEDD 岩土指南清單 · Authoritative HK BD Codes & CEDD Geoguides

本平台所有結構公式、條文編號、係數表、岩土依據及頁碼均核對自香港特別行政區政府屋宇署（BD）與土木工程拓展署（CEDD）官方發布之現行文件：

#block(breakable: false)[
#table(
  columns: (29%, 23%, 48%),
  inset: 5.8pt,
  stroke: 0.5pt + luma(185),
  fill: (_, y) => if y == 0 {{ rgb("#e2e8f0") }} else if calc.odd(y) {{ rgb("#f8fafc") }} else {{ white }},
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
    本手冊對應版本：`v{esc(version)}`（`HKStructViz-User-Manual-v{esc(version)}.pdf`）。可於網址後方直接加上 `?example=BM1` 至 `?example=PC5` 一鍵重現全部 {len(examples)} 個單一數據源算例，並點擊頂部右上角按鈕隨時下載最新版繁中加英文 PDF 使用說明書。
  ]
]
]
"""
    )

    MANUAL_DIR.mkdir(parents=True, exist_ok=True)
    OUT_TYP_PATH.write_text("".join(typ_parts), encoding="utf-8")
    print(f"[build_manual] Generated {OUT_TYP_PATH} ({len(''.join(typ_parts))} chars) for v{version} ({len(examples)} examples).")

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
