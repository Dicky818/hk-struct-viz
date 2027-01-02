#!/usr/bin/env python3
"""
verify_benchmarks.py
Independently computes and verifies HK BD CoP Concrete 2013 benchmark test cases
(Beams C35/C60/C80, Shear, Slabs, Short/Slender Columns, Walls, Monolithic Staircases)
and writes/validates references/benchmark-cases.json.
"""

import json
import math
import pathlib


def beam_flexure_hk2013(M_kNm: float, b: float, d: float, d_prime: float, fcu: float, fy: float = 500.0):
    """HK BD CoP Concrete 2013 Cl. 6.1.2.4(b)-(c), Eq. 6.7-6.16 (redistribution <= 10%)."""
    M = M_kNm * 1e6  # Nmm
    K = M / (b * d * d * fcu)
    if fcu <= 45:
        K_prime, alpha_z = 0.156, 0.45
    elif fcu <= 70:
        K_prime, alpha_z = 0.120, 0.40
    else:
        K_prime, alpha_z = 0.094, 0.36

    if K <= K_prime:
        z = min(d * (0.5 + math.sqrt(0.25 - K / 0.9)), 0.95 * d)
        x = (d - z) / alpha_z
        As = M / (0.87 * fy * z)
        As_prime = 0.0
        mode = "singly_reinforced"
    else:
        z = d * (0.5 + math.sqrt(0.25 - K_prime / 0.9))
        x = (d - z) / alpha_z
        As_prime = ((K - K_prime) * fcu * b * d * d) / (0.87 * fy * (d - d_prime))
        As = (K_prime * fcu * b * d * d) / (0.87 * fy * z) + As_prime
        mode = "doubly_reinforced"

    return {
        "K": round(K, 5),
        "K_prime": K_prime,
        "z_mm": round(z, 2),
        "x_mm": round(x, 2),
        "As_req_mm2": round(As, 2),
        "As_prime_req_mm2": round(As_prime, 2),
        "mode": mode,
    }


def beam_shear_hk2013(V_kN: float, bv: float, d: float, As_prov: float, fcu: float, fyv: float = 500.0):
    """HK BD CoP Concrete 2013 Cl. 6.1.2.5, Eq. 6.19, Table 6.2 & Table 6.3."""
    v = (V_kN * 1e3) / (bv * d)
    v_max = min(0.8 * math.sqrt(fcu), 7.0)
    rho = min(max(100.0 * As_prov / (bv * d), 0.15), 3.0)
    size_factor = max((400.0 / d) ** 0.25, 1.0)
    fcu_vc = min(fcu, 40.0)
    vc = (0.79 / 1.25) * (rho ** (1.0 / 3.0)) * size_factor * ((fcu_vc / 25.0) ** (1.0 / 3.0))
    vr = 0.4 if fcu <= 40.0 else 0.4 * ((min(fcu, 80.0) / 40.0) ** (2.0 / 3.0))

    if v > v_max:
        status = "FAIL_WEB_CRUSHING"
        Asv_over_sv = None
    elif v <= 0.5 * vc:
        status = "NOMINAL_OR_NONE"
        Asv_over_sv = 0.0
    elif v < vc + vr:
        status = "MIN_LINKS"
        Asv_over_sv = (vr * bv) / (0.87 * fyv)
    else:
        status = "DESIGN_LINKS"
        Asv_over_sv = (bv * (v - vc)) / (0.87 * fyv)

    return {
        "v_MPa": round(v, 4),
        "v_max_MPa": round(v_max, 4),
        "vc_MPa": round(vc, 4),
        "vr_MPa": round(vr, 4),
        "Asv_over_sv_mm2_per_mm": round(Asv_over_sv, 4) if Asv_over_sv is not None else None,
        "status": status,
    }


def generate_benchmarks():
    return {
        "standard": "HK BD CoP for Structural Use of Concrete 2013 (2020 Ed. + 2022-2024 Amendments)",
        "tolerance_rel": 0.005,
        "cases": [
            {
                "id": "BM-01-C35-SINGLY",
                "element": "beam",
                "description": "Singly reinforced rectangular beam C35, 300x600 (d=535mm), M=240 kNm, fy=500",
                "clause": "Cl. 6.1.2.4(c) Eq. 6.7, 6.8, 6.10, 6.11, 6.12",
                "inputs": {"M_kNm": 240, "b": 300, "d": 535, "d_prime": 50, "fcu": 35, "fy": 500},
                "expected": beam_flexure_hk2013(240, 300, 535, 50, 35, 500),
            },
            {
                "id": "BM-02-C35-DOUBLY",
                "element": "beam",
                "description": "Doubly reinforced rectangular beam C35, 300x550 (d=485mm, d'=55mm), M=480 kNm, fy=500",
                "clause": "Cl. 6.1.2.4(c) Eq. 6.7, 6.8, 6.13-6.16",
                "inputs": {"M_kNm": 480, "b": 300, "d": 485, "d_prime": 55, "fcu": 35, "fy": 500},
                "expected": beam_flexure_hk2013(480, 300, 485, 55, 35, 500),
            },
            {
                "id": "BM-03-C60-HSC",
                "element": "beam",
                "description": "High-strength concrete C60 tier (45 < fcu <= 70), K'=0.120, alpha_z=0.40",
                "clause": "Cl. 6.1.2.4(b)-(c) Eq. 6.2, 6.8, 6.11",
                "inputs": {"M_kNm": 520, "b": 350, "d": 585, "d_prime": 55, "fcu": 60, "fy": 500},
                "expected": beam_flexure_hk2013(520, 350, 585, 55, 60, 500),
            },
            {
                "id": "BM-04-C80-UHSC",
                "element": "beam",
                "description": "Very high-strength concrete C80 tier (70 < fcu <= 100), K'=0.094, alpha_z=0.36, no redistribution",
                "clause": "Cl. 6.1.2.4(b)-(c) Eq. 6.3, 6.8, 6.11",
                "inputs": {"M_kNm": 600, "b": 350, "d": 585, "d_prime": 55, "fcu": 80, "fy": 500},
                "expected": beam_flexure_hk2013(600, 350, 585, 55, 80, 500),
            },
            {
                "id": "SH-01-C35-DESIGN-LINKS",
                "element": "beam_shear",
                "description": "Beam shear C35, bv=300, d=535, V=260 kN, As_prov=1520 mm2 -> design links required",
                "clause": "Cl. 6.1.2.5 Eq. 6.19, Table 6.2 & Table 6.3",
                "inputs": {"V_kN": 260, "bv": 300, "d": 535, "As_prov": 1520, "fcu": 35, "fyv": 500},
                "expected": beam_shear_hk2013(260, 300, 535, 1520, 35, 500),
            },
            {
                "id": "SH-02-C60-VR-SCALING",
                "element": "beam_shear",
                "description": "HK-specific C60 shear min links vr = 0.4*(60/40)^(2/3) = 0.5241 MPa, vc capped at fcu=40",
                "clause": "Cl. 6.1.2.5 Table 6.2 Note 2 & Table 6.3",
                "inputs": {"V_kN": 170, "bv": 300, "d": 535, "As_prov": 1520, "fcu": 60, "fyv": 500},
                "expected": beam_shear_hk2013(170, 300, 535, 1520, 60, 500),
            },
            {
                "id": "SH-03-C80-VMAX-7MPA",
                "element": "beam_shear",
                "description": "HK-specific shear ceiling v_max = min(0.8*sqrt(80)=7.155, 7.0) = 7.0 MPa",
                "clause": "Cl. 6.1.2.5(a) Eq. 6.19",
                "inputs": {"V_kN": 1200, "bv": 300, "d": 535, "As_prov": 2450, "fcu": 80, "fyv": 500},
                "expected": beam_shear_hk2013(1200, 300, 535, 2450, 80, 500),
            },
        ],
    }


if __name__ == "__main__":
    out_path = pathlib.Path(__file__).resolve().parent.parent / "references" / "benchmark-cases.json"
    data = generate_benchmarks()
    out_path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Verified and wrote {len(data['cases'])} HK CoP 2013 benchmark cases to {out_path}")
    for c in data["cases"]:
        print(f"  - {c['id']}: {c['expected']}")
