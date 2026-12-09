#!/usr/bin/env python3
"""D2 fixed-case analytical reference; stdlib only; NOT engineering signoff.

Default: derive and freeze results WITHOUT reading D1 or any solver.
--compare: requires an existing intact freeze; reads D1 records only AFTER
checking that freshly derived results have the same frozen SHA256.
Writes only the sibling shear-independent.json. No imported solver, old
script, expected result, third-party package, subprocess or network access.
"""
import argparse
import hashlib
import json
import math
from datetime import datetime, timezone
from pathlib import Path

CASES = (
    {"id": "D2-C35-control", "V_kN": 260, "bv_mm": 300, "d_mm": 535,
     "As_mm2": 1520, "fcu_MPa": 35, "fyv_MPa": 500},
    {"id": "D2-C60", "V_kN": 170, "bv_mm": 300, "d_mm": 535,
     "As_mm2": 1520, "fcu_MPa": 60, "fyv_MPa": 500},
    {"id": "D2-C80", "V_kN": 1200, "bv_mm": 300, "d_mm": 535,
     "As_mm2": 2450, "fcu_MPa": 80, "fyv_MPa": 500},
)
BASE_URL = "https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/"
SOURCES = {
    "code": {"url": BASE_URL + "CoP_SUC2013e.pdf", "edition": "2013, 2020 Edition; revision December 2020",
             "sha256_local_pdf": "2af81851e1db0a7ce9bdd96d6714885d7d6fc408861060aeec247935da1e5664",
             "clause": "6.1.2.5(a)-(d), Eq.6.19, Tables 6.2 and 6.3 Notes 1-3",
             "printed_pages": [48, 49], "pdf_pages_one_based": [62, 63]},
    "amendment202202": {"url": BASE_URL + "CoP_SUC2013e_amendment202202.pdf",
                         "sha256_local_pdf": "a824ca1fa850faae8eb390e66f246eb19970449a7f72a93528114b7433338edb",
                         "printed_pages_reviewed": "1-9", "pdf_pages_reviewed": "1-9"},
    "amendment202306": {"url": BASE_URL + "CoP_SUC2013e_amendment202306.pdf",
                         "sha256_local_pdf": "84e1254130abbc70a3d36e316750e712389ebaa875e353c8a86b6e9780620bdd",
                         "printed_pages_reviewed": "1-4", "pdf_pages_reviewed": "1-4"},
    "amendment202404": {"url": BASE_URL + "CoP_SUC2013e_amendment202404.pdf",
                         "sha256_local_pdf": "19835165b297115767c08c2b57ae4acfbbebdbbec41c0b7501e315640a713e7e",
                         "printed_pages_reviewed": "1-15", "pdf_pages_reviewed": "1-15"},
    "live_index": {"url": "https://www.bd.gov.hk/en/resources/codes-and-references/codes-and-design-manuals/index.html",
                   "verified_date_HKT": "2026-12-09"},
}


def canonical(value):
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False, allow_nan=False).encode()


def sha(value):
    return hashlib.sha256(canonical(value)).hexdigest()


def derive(c):
    """Use the Table 6.3 note expression, not rounded table interpolation."""
    V, b, d, As, fcu, fyv = (c[k] for k in ("V_kN", "bv_mm", "d_mm", "As_mm2", "fcu_MPa", "fyv_MPa"))
    if not all(math.isfinite(x) and x > 0 for x in (V, b, d, As, fcu, fyv)):
        raise ValueError("All six fixed-case inputs must be finite and positive")
    if not 25 < fcu <= 80:
        raise ValueError("This fixed-example reference is restricted to 25 < fcu <= 80 MPa")
    p_raw = 100 * As / (b * d)
    p = min(p_raw, 3.0)  # Note 2 upper limit; no invented lower bound.
    depth_raw = (400 / d) ** 0.25
    strength = (min(fcu, 80) / 25) ** (1 / 3)
    vr = 0.4 if fcu <= 40 else 0.4 * (min(fcu, 80) / 40) ** (2 / 3)
    v = V * 1000 / (b * d)
    vmax = min(0.8 * math.sqrt(fcu), 7.0)
    q_min = vr * b / (0.87 * fyv)
    scenarios = {}
    for name, floor in (("no_links", 0.67), ("qualifying_minimum_links", 1.0)):
        depth = max(depth_raw, floor)
        vc = (0.79 / 1.25) * p ** (1 / 3) * depth * strength
        q_demand = b * max(v - vc, 0.0) / (0.87 * fyv)
        # Exact thresholds; no tolerance can change these verdicts. The printed
        # table uses open intervals. Equality is assigned conservatively to the
        # next row; vmax equality is allowed by clause (a), 'should not exceed'.
        if v > vmax:
            verdict = "FAIL_MAX_SHEAR"
            q_required = None  # links alone cannot cure a ceiling failure
        elif v < 0.5 * vc:
            verdict = "LOW_SHEAR_NOTE1_REQUIRES_MEMBER_CONTEXT"
            q_required = q_min  # conservative structural-important-beam assumption
        elif v < vc + vr:
            verdict = "MINIMUM_LINKS_REQUIRED"
            q_required = q_min
        else:
            verdict = "DESIGN_LINKS_REQUIRED"
            q_required = max(q_min, q_demand)
        scenarios[name] = {
            "depth_factor_floor": floor, "depth_factor_used": depth,
            "vc_MPa": vc, "half_vc_MPa": 0.5 * vc,
            "vc_plus_vr_MPa": vc + vr, "v_minus_vc_MPa": v - vc,
            "concrete_only_stress_check": "PASS" if v <= vc else "FAIL",
            "beam_link_demand_verdict": verdict,
            "minimum_Asv_over_sv_mm2_per_mm": q_min,
            "formal_demand_Asv_over_sv_mm2_per_mm": q_demand,
            "required_Asv_over_sv_mm2_per_mm": q_required,
            "credit_assumption": "no shear reinforcement" if name == "no_links" else "links are assumed to satisfy Table 6.2 Note 2 AND anchorage/spacing; not demonstrated by case inputs",
        }
    return {
        "inputs": c, "section_bv_d_mm2": b * d,
        "rho_percent_raw": p_raw, "rho_percent_used": p,
        "depth_factor_raw": depth_raw, "strength_factor": strength,
        "v_MPa": v, "vmax_MPa": vmax, "v_over_vmax": v / vmax,
        "Vmax_kN": vmax * b * d / 1000,
        "max_shear_verdict": "PASS" if v <= vmax else "FAIL",
        "vr_MPa": vr, "max_link_spacing_span_mm": 0.75 * d,
        "actual_link_provision_verdict": "NOT_ASSESSED_NO_ASV_OR_SPACING_INPUT",
        "scenarios": scenarios,
    }


def compare(frozen, d1_path):
    """Read-only D1 comparison after the caller verifies the freeze."""
    raw = d1_path.read_bytes()
    d1 = json.loads(raw)
    records = []
    for d2 in frozen:
        c = d2["inputs"]
        target = {"V_kN": c["V_kN"], "bv": c["bv_mm"], "d": c["d_mm"],
                  "As_prov": c["As_mm2"], "fcu": c["fcu_MPa"], "fyv": c["fyv_MPa"]}
        matches = [r for r in d1 if r.get("inputs") == target]
        if len(matches) != 1:
            raise ValueError("D1 must contain exactly one record with these six inputs")
        r = matches[0]
        deltas = {}
        for branch, s in d2["scenarios"].items():
            deltas[branch] = {}
            for origin in ("legacy", "engine"):
                vc_recorded = r.get(origin + "_vc_MPa")
                q_recorded = r.get(origin + "_Asv_over_sv")
                deltas[branch][origin] = {
                    "vc_D1_minus_D2_MPa": None if vc_recorded is None else vc_recorded - s["vc_MPa"],
                    "vc_relative_error_abs": None if vc_recorded is None else abs(vc_recorded - s["vc_MPa"]) / s["vc_MPa"],
                    "vc_within_0_5_percent": False if vc_recorded is None else abs(vc_recorded - s["vc_MPa"]) / s["vc_MPa"] < 0.005,
                    "formal_Asv_over_sv_D1_minus_D2": None if q_recorded is None else q_recorded - s["formal_demand_Asv_over_sv_mm2_per_mm"],
                    "required_Asv_over_sv_D1_minus_D2": None if q_recorded is None or s["required_Asv_over_sv_mm2_per_mm"] is None else q_recorded - s["required_Asv_over_sv_mm2_per_mm"],
                    "D1_status": r.get(origin + "_status"),
                    "D2_beam_link_demand_verdict": s["beam_link_demand_verdict"],
                }
        records.append({"D2_id": c["id"], "D1_record": r, "differences": deltas,
                        "D1_absent_metrics": ["v", "vmax", "vr", "actual provided Asv and sv"],
                        "status_normalized_matches": {
                            origin: {"DESIGN_LINKS": "DESIGN_LINKS_REQUIRED", "MIN_LINKS": "MINIMUM_LINKS_REQUIRED", "FAIL_WEB_CRUSHING": "FAIL_MAX_SHEAR"}.get(r.get(origin + "_status")) == d2["scenarios"]["qualifying_minimum_links"]["beam_link_demand_verdict"]
                            for origin in ("legacy", "engine")},
                        "postfreeze_legacy_cap40_diagnostic_vc_MPa": d2["scenarios"]["qualifying_minimum_links"]["vc_MPa"] * (min(c["fcu_MPa"], 40) / c["fcu_MPa"]) ** (1 / 3),
                        "status_comparison_limit": "Matching demand categories do not demonstrate installed-link area, spacing or anchorage; no actual-provision PASS is asserted"})
    return {"compared_at_utc": datetime.now(timezone.utc).isoformat(),
            "source_path": str(d1_path), "source_sha256": hashlib.sha256(raw).hexdigest(),
            "numeric_relative_tolerance": 0.005, "tolerance_affects_verdict": False,
            "records": records}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--compare", action="store_true")
    args = parser.parse_args()
    output = Path(__file__).resolve().with_suffix(".json")
    independent = {"sources": SOURCES, "results": [derive(c) for c in CASES],
                   "assumptions": {
                       "As": "all supplied As is longitudinal tension steel continuing >=d beyond section, or fully anchored at support under 6.1.2.5(c)",
                       "beam": "normal-proportion structural-important beam; no near-support enhancement, axial shear enhancement, torsion or bent-up bars",
                       "links": "two conditional scenarios; no provided link area, spacing or anchorage in the six inputs",
                       "longitudinal_minimum": "not checked: total h and longitudinal fy are absent; fyv is shear-steel strength only",
                       "floor": "0.67 without links; 1.0 only with qualifying minimum links",
                       "boundary": "conservative upper row at equality half-vc or vc+vr; ceiling v<=vmax; numerical tolerances never pad verdicts"}}
    digest = sha(independent)
    if args.compare:
        if not output.is_file():
            parser.error("Freeze first by running without --compare")
        doc = json.loads(output.read_text())
        if sha(doc["independent_frozen"]) != doc["freeze_sha256"] or digest != doc["freeze_sha256"]:
            parser.error("Independent freeze changed; comparison forbidden")
        # The first read of D1 numerical results happens ONLY here.
        d1_path = output.parents[1] / "phase-1-d1" / "shear-crosscheck.json"
        doc["comparison"] = compare(doc["independent_frozen"]["results"], d1_path)
    else:
        if output.exists():
            parser.error("Refusing to overwrite the frozen artifact; use --compare")
        doc = {"track": "D2 independent analytical fixed examples",
               "operational_status": "pending human checker",
               "professional_signoff": False,
               "repo_branch_at_start": "migration/phase-1-core-skills",
               "repo_HEAD_at_start": "5b858a886713cda39aa2e1a2c910b2574eb93a9d",
               "frozen_at_utc": datetime.now(timezone.utc).isoformat(),
               "freeze_sha256": digest, "independent_frozen": independent,
               "comparison": None}
    output.write_text(json.dumps(doc, ensure_ascii=False, indent=2, allow_nan=False) + "\n")
    print("freeze_sha256=" + digest)
    print("operational_status=pending human checker")
    for r in independent["results"]:
        print(r["inputs"]["id"], json.dumps({k: r[k] for k in ("v_MPa", "vmax_MPa", "vr_MPa", "max_shear_verdict")}))
        for branch, s in r["scenarios"].items():
            print(" ", branch, json.dumps(s, ensure_ascii=False))
    print("comparison=" + ("completed" if args.compare else "not yet read"))


if __name__ == "__main__":
    main()
