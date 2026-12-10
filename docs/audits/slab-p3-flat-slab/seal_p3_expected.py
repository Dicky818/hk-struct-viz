#!/usr/bin/env python3
"""
Independent first-principles HK BD CoP Concrete 2013 (2020 Ed.) Phase 3 benchmark sealer:
- Flat slab column punching (Cl. 6.1.5.6 - Cl. 6.1.5.7, printed p.71-76 / PDF p.85-90)
- Drop-panel outer perimeter punching with explicit outer top steel & ordinary slab top depth
- Exact Fig. 6.14 radial-ray projection onto rectangular perimeters (no circular arc approximation, no unverified small-hole exemption)
- Multi-opening NOT_ASSESSED guard
- Two-way waffle Cl. 6.1.4.4(a) solid-head 1.5d coverage guard (NOT_ASSESSED when cutting into ribs)
"""
import hashlib
import json
import math
import os

GAMMA_M_SHEAR = 1.25
GAMMA_CONC = 24.5

def bar_area(dia: float) -> float:
    return math.pi * dia * dia / 4.0

def calc_hk_vr(fcu: float) -> float:
    return 0.4 * ((min(fcu, 80.0) / 40.0) ** (2.0 / 3.0)) if fcu > 40.0 else 0.4

def calc_table63_vc(fcu: float, as_eff: float, b: float, d: float, qual_links: bool = False) -> float:
    rho_raw = (100.0 * as_eff) / (b * d)
    rho = min(3.0, max(0.15, rho_raw))
    depth_floor = 1.0 if qual_links else 0.67
    depth_factor = max(depth_floor, (400.0 / d) ** 0.25)
    fcu_shear = min(fcu, 80.0)
    strength_factor = (fcu_shear / 25.0) ** (1.0 / 3.0) if fcu_shear > 25.0 else 1.0
    return (0.79 / GAMMA_M_SHEAR) * (rho ** (1.0 / 3.0)) * depth_factor * strength_factor

def norm_angle_delta(angle: float, ref: float) -> float:
    diff = angle - ref
    while diff > math.pi:
        diff -= 2.0 * math.pi
    while diff < -math.pi:
        diff += 2.0 * math.pi
    return diff

def exact_rect_opening_deduction(location, cx, cy, dist_a, d_eff, has_opening, ox, oy, wx, wy):
    if (not has_opening) or wx <= 0 or wy <= 0:
        return {"within6d": False, "ignoredSmall": False, "angleDeg": 0.0, "deductMm": 0.0}
    dx_clear = max(0.0, abs(ox) - cx / 2.0 - wx / 2.0)
    dy_clear = max(0.0, abs(oy) - cy / 2.0 - wy / 2.0)
    clear_dist = math.hypot(dx_clear, dy_clear)
    within6d = clear_dist < 6.0 * d_eff
    if not within6d:
        return {"within6d": False, "ignoredSmall": False, "angleDeg": 0.0, "deductMm": 0.0}

    ref_angle = math.atan2(oy, ox)
    corners = [
        (ox - wx / 2.0, oy - wy / 2.0),
        (ox + wx / 2.0, oy - wy / 2.0),
        (ox + wx / 2.0, oy + wy / 2.0),
        (ox - wx / 2.0, oy + wy / 2.0),
    ]
    deltas = [norm_angle_delta(math.atan2(y, x), ref_angle) for (x, y) in corners]
    min_d, max_d = min(deltas), max(deltas)
    subtended = min(math.pi, max(0.0, max_d - min_d))
    angle_deg = subtended * 180.0 / math.pi

    if dist_a <= 1e-12:
        return {"within6d": True, "ignoredSmall": False, "angleDeg": angle_deg, "deductMm": 0.0}

    x_min = -(cx / 2.0 + dist_a) if location == "internal" else -cx / 2.0
    x_max = cx / 2.0 + dist_a
    y_min = -cy / 2.0 if location == "corner" else -(cy / 2.0 + dist_a)
    y_max = cy / 2.0 + dist_a

    segments = [
        (x_max, y_min, x_max, y_max),
        (x_min, y_max, x_max, y_max),
    ]
    if location != "corner":
        segments.append((x_min, y_min, x_max, y_min))
    if location == "internal":
        segments.append((x_min, y_min, x_min, y_max))

    def ray_param(seg, theta):
        x1, y1, x2, y2 = seg
        rx, ry = math.cos(theta), math.sin(theta)
        dx, dy = x2 - x1, y2 - y1
        denom = rx * dy - ry * dx
        if abs(denom) < 1e-12:
            return None
        s = (x1 * dy - y1 * dx) / denom
        t = (x1 * ry - y1 * rx) / denom
        if s > 0.0 and -1e-9 <= t <= 1.0 + 1e-9:
            return min(1.0, max(0.0, t))
        return None

    total_deduct = 0.0
    for seg in segments:
        x1, y1, x2, y2 = seg
        cands = [0.0, 1.0]
        for th in (ref_angle + min_d, ref_angle + max_d):
            t = ray_param(seg, th)
            if t is not None:
                cands.append(t)
        cands.sort()
        seg_len = math.hypot(x2 - x1, y2 - y1)
        for i in range(len(cands) - 1):
            tm = 0.5 * (cands[i] + cands[i + 1])
            px = x1 + tm * (x2 - x1)
            py = y1 + tm * (y2 - y1)
            rel = norm_angle_delta(math.atan2(py, px), ref_angle)
            if min_d - 1e-9 <= rel <= max_d + 1e-9:
                total_deduct += (cands[i + 1] - cands[i]) * seg_len

    return {"within6d": True, "ignoredSmall": False, "angleDeg": angle_deg, "deductMm": total_deduct}

def rect_perim(location, cx, cy, dist_a):
    if location == "internal":
        wx, wy = cx + 2.0 * dist_a, cy + 2.0 * dist_a
        return wx, wy, 2.0 * (wx + wy)
    if location == "edge":
        wx, wy = cx + dist_a, cy + 2.0 * dist_a
        return wx, wy, 2.0 * wx + wy
    wx, wy = cx + dist_a, cy + dist_a
    return wx, wy, wx + wy

def n_uls_kpa(inp):
    if inp["slabType"] == "waffle":
        sr = inp["ribSpacingMm"]
        bw = inp["ribWidthMm"]
        hf = inp["toppingMm"]
        h = inp["thicknessMm"]
        rib_depth = h - hf
        phi = (bw / sr) if inp["waffleDirection"] == "one-way" else (2.0 * bw / sr - (bw / sr) ** 2)
        teq = (hf + rib_depth * phi) / 1000.0
    else:
        teq = inp["thicknessMm"] / 1000.0
    sw = teq * GAMMA_CONC if inp["includeSelfWeight"] else 0.0
    gk = sw + inp["gkFinishesKPa"]
    return 1.4 * gk + 1.6 * inp["qkImposedKPa"]

def eval_case(inp):
    n_uls = n_uls_kpa(inp)
    fcu = inp["fcu"]
    fyv = 250.0 if inp["linkSteelGrade"] == "250" else 500.0
    h_at_col = inp["thicknessMm"] + inp["dropExtraDepthMm"] if (inp["slabType"] == "flat-slab" and inp["hasDropPanel"]) else inp["thicknessMm"]
    top_x = inp["topBarDia"]
    top_y = inp.get("topBarDiaY", top_x)
    sp_x = inp["topBarSpacingMm"]
    sp_y = inp.get("topBarSpacingYmm", sp_x)

    d_top_x = h_at_col - inp["coverMm"] - top_x / 2.0
    d_top_y = h_at_col - inp["coverMm"] - top_x - top_y / 2.0
    d_at_col = 0.5 * (d_top_x + d_top_y)

    as_x = bar_area(top_x) * 1000.0 / sp_x
    as_y = bar_area(top_y) * 1000.0 / sp_y
    as_top_avg = 0.5 * (as_x + as_y)

    vc = calc_table63_vc(fcu, as_top_avg, 1000.0, d_at_col, False)
    vr = calc_hk_vr(fcu)
    vmax_lim = min(0.8 * math.sqrt(fcu), 7.0)

    cx_eff = max(inp["colWidthXmm"], inp["columnHeadDiaMm"]) if inp["hasColumnHead"] else inp["colWidthXmm"]
    cy_eff = max(inp["colWidthYmm"], inp["columnHeadDiaMm"]) if inp["hasColumnHead"] else inp["colWidthYmm"]

    loc = inp["columnLocation"]
    loc_factor = 1.0 if loc == "internal" else (0.55 if loc == "edge" else 0.30)
    vt = n_uls * inp["lxM"] * inp["lyM"] * loc_factor
    xsp = cx_eff + 3.0 * d_at_col
    if loc == "internal":
        beta = 1.0 + (1.5 * abs(inp["mtTransferKNm"]) * 1000.0) / max(1.0, vt * xsp) if inp["useExactMomentTransfer"] else 1.15
    elif loc == "edge":
        beta = 1.25 + (1.5 * abs(inp["mtTransferKNm"]) * 1000.0) / max(1.0, vt * xsp) if inp["useExactMomentTransfer"] else 1.40
    else:
        beta = 1.25
    veff = vt * beta

    _, _, u0 = rect_perim(loc, cx_eff, cy_eff, 0.0)
    v_face = (veff * 1000.0) / (u0 * d_at_col)

    anchorage = inp.get("slabShearAnchorageConfirmed") is True
    multi_opening = inp["hasOpening"] and inp.get("openingCount") is not None and inp["openingCount"] != 1

    # Ring 1 (1.5d)
    dist1 = 1.5 * d_at_col
    wx1, wy1, u1_gross = rect_perim(loc, cx_eff, cy_eff, dist1)
    od1 = exact_rect_opening_deduction(
        loc, cx_eff, cy_eff, dist1, d_at_col,
        inp["hasOpening"], inp["openingOffsetXmm"], inp["openingOffsetYmm"],
        inp["openingWidthXmm"], inp["openingWidthYmm"]
    )
    u1_eff = u1_gross - od1["deductMm"]
    v1 = (veff * 1000.0) / (u1_eff * d_at_col)

    boundary_review = (v1 == vc)
    if v1 < vc:
        r1_regime = "SAFE_NO_LINKS"
        r1_asv = 0.0
        r1_status = "PASS" if anchorage else "WARN"
        links_req = False
        over_2vc = False
    elif v1 <= 1.6 * vc:
        r1_regime = "EQ_6_44"
        r1_asv = max(((v1 - vc) * u1_eff * d_at_col) / (0.87 * fyv), (vr * u1_eff * d_at_col) / (0.87 * fyv))
        r1_status = "FAIL" if h_at_col <= 200.0 else "WARN"
        links_req = True
        over_2vc = False
    elif v1 <= 2.0 * vc:
        r1_regime = "EQ_6_45"
        r1_asv = max((5.0 * (0.7 * v1 - vc) * u1_eff * d_at_col) / (0.87 * fyv), (vr * u1_eff * d_at_col) / (0.87 * fyv))
        r1_status = "FAIL" if h_at_col <= 200.0 else "WARN"
        links_req = True
        over_2vc = False
    else:
        r1_regime = "OVER_2VC"
        r1_asv = (5.0 * (0.7 * v1 - vc) * u1_eff * d_at_col) / (0.87 * fyv)
        r1_status = "FAIL"
        links_req = True
        over_2vc = True

    # Drop panel outer perimeter
    drop_exp = None
    if inp["slabType"] == "flat-slab" and inp["hasDropPanel"] and inp["dropExtraDepthMm"] > 0:
        de_dia_x = inp["dropEdgeTopBarDia"]
        de_dia_y = inp.get("dropEdgeTopBarDiaY", de_dia_x)
        de_sp_x = inp["dropEdgeTopBarSpacingMm"]
        de_sp_y = inp.get("dropEdgeTopBarSpacingYmm", de_sp_x)
        d_slab_top_x = inp["thicknessMm"] - inp["coverMm"] - de_dia_x / 2.0
        d_slab_top_y = inp["thicknessMm"] - inp["coverMm"] - de_dia_x - de_dia_y / 2.0
        d_slab_top_avg = 0.5 * (d_slab_top_x + d_slab_top_y)
        as_de_x = bar_area(de_dia_x) * 1000.0 / de_sp_x
        as_de_y = bar_area(de_dia_y) * 1000.0 / de_sp_y
        as_de_avg = 0.5 * (as_de_x + as_de_y)
        a_drop = 1.5 * d_slab_top_avg
        _, _, u_drop_gross = rect_perim(loc, inp["dropSizeXmm"], inp["dropSizeYmm"], a_drop)
        od_drop = exact_rect_opening_deduction(
            loc, inp["dropSizeXmm"], inp["dropSizeYmm"], a_drop, d_slab_top_avg,
            inp["hasOpening"], inp["openingOffsetXmm"], inp["openingOffsetYmm"],
            inp["openingWidthXmm"], inp["openingWidthYmm"]
        )
        u_drop_eff = u_drop_gross - od_drop["deductMm"]
        vc_slab = calc_table63_vc(fcu, as_de_avg, 1000.0, d_slab_top_avg, False)
        v_drop = (veff * 1000.0) / (u_drop_eff * d_slab_top_avg)
        drop_status = "FAIL" if (v_drop >= vc_slab or u_drop_eff <= 0) else ("PASS" if anchorage else "WARN")
        drop_exp = {
            "dSlabTopAvgMm": d_slab_top_avg,
            "AsDropEdgeAvgPerM": as_de_avg,
            "uDropGrossMm": u_drop_gross,
            "uDropOpeningDeductMm": od_drop["deductMm"],
            "uDropEffMm": u_drop_eff,
            "vDropMPa": v_drop,
            "vcSlabMPa": vc_slab,
            "status": drop_status,
        }

    # Two-way waffle solid-head coverage check (Cl. 6.1.4.4(a))
    waffle_cuts_ribs = False
    if inp["slabType"] == "waffle" and inp["waffleDirection"] == "two-way":
        if wx1 > inp["solidHeadSizeMm"] or wy1 > inp["solidHeadSizeMm"]:
            waffle_cuts_ribs = True

    h_under_200 = links_req and (h_at_col <= 200.0)
    if multi_opening or waffle_cuts_ribs:
        overall_punch_status = "NOT_ASSESSED"
    elif v_face > vmax_lim or over_2vc or h_under_200 or (drop_exp and drop_exp["status"] == "FAIL"):
        overall_punch_status = "FAIL"
    elif links_req or (not anchorage) or (drop_exp and drop_exp["status"] == "WARN"):
        overall_punch_status = "WARN"
    else:
        overall_punch_status = "PASS"

    return {
        "nUlsKPa": n_uls,
        "hAtColMm": h_at_col,
        "dAtColMm": d_at_col,
        "AsTopAvgPerM": as_top_avg,
        "vcMPa": vc,
        "vrMPa": vr,
        "Veff_kN": veff,
        "vMaxFaceMPa": v_face,
        "u1GrossMm": u1_gross,
        "u1OpeningDeductMm": od1["deductMm"],
        "u1EffMm": u1_eff,
        "v1MPa": v1,
        "ring1Regime": r1_regime,
        "ring1AsvReqMm2": r1_asv,
        "ring1Status": r1_status,
        "boundaryReview": boundary_review,
        "thicknessUnder200Block": h_under_200,
        "over2VcFailure": over_2vc,
        "linksRequired": links_req,
        "installedLinksVerified": False,
        "multiOpeningUnsupported": multi_opening,
        "wafflePunchingCutsIntoRibs": waffle_cuts_ribs,
        "dropEdgeCheck": drop_exp,
        "status": overall_punch_status,
        "heldInPhase3": False,
    }

BASE_FS = {
    "slabType": "flat-slab",
    "lxM": 6.5, "lyM": 6.5, "thicknessMm": 300, "coverMm": 30,
    "oneWaySupport": "continuous", "oneWaySpanCount": 3,
    "twoWayCase": "case1_interior",
    "columnLocation": "internal", "colWidthXmm": 600, "colWidthYmm": 600,
    "hasDropPanel": False, "dropSizeXmm": 2400, "dropSizeYmm": 2400, "dropExtraDepthMm": 0,
    "hasColumnHead": False, "columnHeadDiaMm": 1000,
    "useExactMomentTransfer": False, "mtTransferKNm": 0,
    "applyFlatSlab09Factor": True,
    "hasOpening": False, "openingOffsetXmm": 600, "openingOffsetYmm": 0,
    "openingWidthXmm": 300, "openingWidthYmm": 300,
    "waffleDirection": "two-way", "toppingMm": 75, "ribWidthMm": 175,
    "ribSpacingMm": 750, "solidHeadSizeMm": 2200, "waffleBarsPerRib": 2,
    "fcu": 40, "mainSteelGrade": "500B", "linkSteelGrade": "250",
    "barDiaX": 12, "barSpacingXmm": 150, "barDiaY": 12, "barSpacingYmm": 175,
    "topBarDia": 16, "topBarSpacingMm": 125,
    "topBarDiaY": 12, "topBarSpacingYmm": 175,
    "punchLinkDia": 10,
    "includeSelfWeight": True, "gkFinishesKPa": 1.5, "qkImposedKPa": 3.0,
    "slabShearAnchorageConfirmed": False,
    "crackLimitMm": 0.3,
}

# Solve exact qk so v1 == vc for P3-FS-05
# Solve exact qk so v1 == vc (strict IEEE-754 float64 equality)
c5 = dict(BASE_FS, includeSelfWeight=False, gkFinishesKPa=0.0, lxM=8.0, lyM=8.0, slabShearAnchorageConfirmed=True)
d_c5 = 0.5 * ((300 - 30 - 8) + (300 - 30 - 16 - 6))
as_c5 = 0.5 * (bar_area(16) * 1000 / 125 + bar_area(12) * 1000 / 175)
vc_c5 = calc_table63_vc(40, as_c5, 1000.0, d_c5, False)
_, _, u1_c5 = rect_perim("internal", 600, 600, 1.5 * d_c5)
veff_exact = vc_c5 * u1_c5 * d_c5 / 1000.0
qk_try = veff_exact / (1.15 * 64.0 * 1.6)
found = False
for step in range(-5, 6):
    cand = qk_try
    for _ in range(abs(step)):
        cand = math.nextafter(cand, math.inf if step > 0 else -math.inf)
    c5["qkImposedKPa"] = cand
    if eval_case(c5)["v1MPa"] == vc_c5:
        found = True
        break
assert found, "Could not find exact float64 v1 == vc!"

cases_raw = [
    ("P3-FS-01-internal-unconfirmed-WARN", dict(BASE_FS)),
    ("P3-FS-02-internal-confirmed-PASS", dict(BASE_FS, slabShearAnchorageConfirmed=True)),
    ("P3-FS-03-deep-C40-design-links-WARN", dict(BASE_FS, lxM=8.0, lyM=8.0, thicknessMm=500, colWidthXmm=500, colWidthYmm=500, qkImposedKPa=7.5, topBarDia=16, topBarSpacingMm=150, topBarDiaY=16, topBarSpacingYmm=150, slabShearAnchorageConfirmed=True)),
    ("P3-FS-04-shallow-h200-exact-FAIL", dict(BASE_FS, lxM=7.0, lyM=7.0, thicknessMm=200, colWidthXmm=450, colWidthYmm=450, qkImposedKPa=5.0, slabShearAnchorageConfirmed=True)),
    ("P3-FS-05-exact-v-eq-vc-boundary-WARN", c5),
    ("P3-FS-06-over-2vc-FAIL", dict(BASE_FS, lxM=9.5, lyM=9.5, thicknessMm=240, colWidthXmm=400, colWidthYmm=400, qkImposedKPa=10.0, slabShearAnchorageConfirmed=True)),
    ("P3-FS-07-drop-panel-outer-top-steel-PASS", dict(BASE_FS, lxM=7.0, lyM=7.0, thicknessMm=250, hasDropPanel=True, dropSizeXmm=2400, dropSizeYmm=2400, dropExtraDepthMm=125, dropEdgeTopBarDia=16, dropEdgeTopBarSpacingMm=150, dropEdgeTopBarDiaY=12, dropEdgeTopBarSpacingYmm=175, qkImposedKPa=4.0, slabShearAnchorageConfirmed=True)),
    ("P3-FS-08-drop-panel-weak-outer-steel-opening-FAIL", dict(BASE_FS, lxM=8.0, lyM=8.0, thicknessMm=225, hasDropPanel=True, dropSizeXmm=2000, dropSizeYmm=2000, dropExtraDepthMm=125, dropEdgeTopBarDia=10, dropEdgeTopBarSpacingMm=300, dropEdgeTopBarDiaY=10, dropEdgeTopBarSpacingYmm=300, hasOpening=True, openingOffsetXmm=1250, openingOffsetYmm=0, openingWidthXmm=450, openingWidthYmm=450, qkImposedKPa=6.0, slabShearAnchorageConfirmed=True)),
    ("P3-FS-09-rect-opening-exact-ray-no-small-exemption", dict(BASE_FS, hasOpening=True, openingOffsetXmm=450, openingOffsetYmm=0, openingWidthXmm=100, openingWidthYmm=100, slabShearAnchorageConfirmed=True)),
    ("P3-FS-10-multi-opening-NOT-ASSESSED", dict(BASE_FS, hasOpening=True, openingCount=2, openingOffsetXmm=600, openingOffsetYmm=0, openingWidthXmm=300, openingWidthYmm=300, slabShearAnchorageConfirmed=True)),
    ("P3-WAF-11-two-way-solid-head-sufficient-PASS", dict(BASE_FS, slabType="waffle", waffleDirection="two-way", lxM=6.5, lyM=6.5, thicknessMm=450, toppingMm=75, ribWidthMm=175, ribSpacingMm=750, colWidthXmm=500, colWidthYmm=500, solidHeadSizeMm=2200, topBarDia=16, topBarSpacingMm=150, topBarDiaY=16, topBarSpacingYmm=150, qkImposedKPa=3.0, slabShearAnchorageConfirmed=True)),
    ("P3-WAF-12-two-way-u1-cuts-into-ribs-NOT-ASSESSED", dict(BASE_FS, slabType="waffle", waffleDirection="two-way", lxM=6.5, lyM=6.5, thicknessMm=450, toppingMm=75, ribWidthMm=175, ribSpacingMm=750, colWidthXmm=500, colWidthYmm=500, solidHeadSizeMm=1200, topBarDia=16, topBarSpacingMm=150, topBarDiaY=16, topBarSpacingYmm=150, qkImposedKPa=3.0, slabShearAnchorageConfirmed=True)),
]

out = {
    "phase": "Phase 3 - Flat Slab Column/Drop-Edge Punching & Two-Way Waffle Punching",
    "copReference": "HK BD CoP Concrete 2013 (2020 Ed.): Table 6.3 (p.49/PDF 63), Cl. 6.1.4.4(a) (p.62/PDF 76), Cl. 6.1.5.6-6.1.5.7 Eq. 6.40-6.45 & Fig. 6.14-6.15 (p.71-76/PDF 85-90), Cl. 9.3.2 (p.140/PDF 154)",
    "cases": [{"id": cid, "inputs": inp, "expected": eval_case(inp)} for cid, inp in cases_raw],
}

OUT_DIR = "/home/ubuntu/hksv-slab-remediation/docs/audits/slab-p3-flat-slab"
JSON_PATH = os.path.join(OUT_DIR, "p3-flat-slab-fixtures.json")
SHA_PATH = os.path.join(OUT_DIR, "p3-flat-slab-fixtures.sha256")
raw = json.dumps(out, indent=2, ensure_ascii=False) + "\n"
with open(JSON_PATH, "w", encoding="utf-8") as f:
    f.write(raw)
digest = hashlib.sha256(raw.encode("utf-8")).hexdigest()
with open(SHA_PATH, "w", encoding="utf-8") as f:
    f.write(f"{digest}  p3-flat-slab-fixtures.json\n")

print(f"SEALED {len(out['cases'])} Phase 3 fixtures -> SHA-256: {digest}")
for c in out["cases"]:
    e = c["expected"]
    de = f" drop={e['dropEdgeCheck']['status']}({e['dropEdgeCheck']['vDropMPa']:.4f}/{e['dropEdgeCheck']['vcSlabMPa']:.4f})" if e["dropEdgeCheck"] else ""
    print(f"  {c['id']}: v1={e['v1MPa']:.6f} vc={e['vcMPa']:.6f} u1Ded={e['u1OpeningDeductMm']:.2f} regime={e['ring1Regime']} status={e['status']}{de}")
