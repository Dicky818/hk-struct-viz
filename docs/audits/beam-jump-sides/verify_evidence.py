#!/usr/bin/env python3
"""Read-only product evidence verification; does not run WebApp tests or D5 matrices."""
import hashlib
import json
import re
import subprocess
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent

def load(path):
    return json.loads((ROOT / path).read_text())

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def near(a, b):
    assert abs(a - b) <= 1e-4, (a, b)

summary = {"scope": "Product #8 frozen evidence only; latest D5 and incident closure belong to QA #7"}
summary["focused"] = {}
for folder, expected in [("red-production", (20, 16)), ("first-candidate", (27, 9)), ("final-browser", (36, 0))]:
    raw = load(folder + "/evidence.json")
    counts = Counter(row["status"] for row in raw["rows"])
    assert len(raw["rows"]) == 36
    assert (counts["PASS"], counts["FAIL"]) == expected
    for group, totals in raw["totals"].items():
        rows = [row for row in raw["rows"] if row["group"] == group]
        assert len(rows) == totals["rows"]
        assert sum(row["status"] == "PASS" for row in rows) == totals["pass"]
    summary["focused"][folder] = dict(counts)
    for name, sha in raw["fixtureSHA256"].items():
        assert digest(ROOT / "browser" / "fixtures" / name) == sha
    runner = "run_jump_e2e.red-production.py" if folder == "red-production" else "run_jump_e2e.py"
    assert digest(ROOT / "browser" / runner) == raw["runnerSHA256"]

# Independent first-principles arithmetic; no solver imports or solver-generated expectations.
L, w, P = 6.0, 10.0, 60.0
R = (w * L + P) / 2
point = {"M": R * L / 2 - w * (L / 2) ** 2 / 2, "Vleft": R - w * L / 2,
         "Vright": R - w * L / 2 - P, "N": 100.0, "reactions": [R, R], "jump": -P}
MB = -w * L ** 2 / 8
RA = w * L / 2 + MB / L
RB = 2 * (w * L - RA)
continuous = {"M": MB, "Vleft": RA - w * L, "Vright": RA - w * L + RB,
              "N": 100.0, "reactions": [RA, RB, RA], "jump": RB}
near(2 * R, w * L + P)
near(2 * RA + RB, 2 * w * L)
near(RA * L - w * L ** 2 / 2, MB)
for name, expected in [("point", point), ("continuous", continuous)]:
    obs = load("final-browser/" + name + "-solver-observation.json")
    assert obs["case"] == ("QA-JUMP" if name == "point" else "QA-SUPPORT")
    assert len(obs["reactions"]) == len(expected["reactions"])
    for a, b in zip(obs["reactions"], expected["reactions"]):
        near(a, b)
    rows = obs["stations"]
    for side in ["left", "right"]:
        assert any(abs(row["V"] - expected["V" + side]) <= 1e-4 and abs(row["M"] - expected["M"]) <= 1e-4 for row in rows)
    assert all(s["totalUdl"] == w and s["selfWeight"] == 0 and s["gammaG"] == 1 and s["gammaQ"] == 0 for s in obs["loads"])
    near(sum(s["point"] for s in obs["loads"]), P if name == "point" else 0)
summary["independentMechanics"] = {"point": point, "continuous": continuous}

raw = load("final-browser/evidence.json")
for prefix, exp in [("point", point), ("continuous", continuous)]:
    half = next(r["detail"]["after"] for r in raw["rows"] if r["id"] == prefix + "-CASE-LEFT-IDENTITY")
    assert half["caseId"] == "QA-HALF" and half["side"] == "left"
    near(half["M"], exp["M"] / 2)
    near(half["V"], exp["Vleft"] / 2)
    near(half["N"], -100)

source_manifest = load("final-browser/source-sha256.json")
checked = []
for name, sha in source_manifest.items():
    file = ROOT / "final-browser" / name
    if file.is_file():
        assert digest(file) == sha
        checked.append(name)
assert len([name for name in checked if name.endswith(".pdf")]) == 5
for name in ["w4-ordinary", "point-left", "point-right", "continuous-left", "continuous-right"]:
    text = subprocess.check_output(["pdftotext", "-layout", str(ROOT / "final-browser" / (name + ".pdf")), "-"], text=True)
    matches = list(re.finditer(r"Same section[^\n]*(?:\n(?!\s*M\s*=)[^\n]*){0,2}\n\s*M\s*=.*?N\s*=.*?(?:\n|$)", text))
    assert len(matches) == 1, name
    bound = (ROOT / "final-browser" / (name + ".bound.txt")).read_text().strip()
    assert matches[0][0].strip() == bound, name
summary["matchedOriginalDigestFiles"] = checked

summary["vitest"] = {}
for folder, n, files in [("first-candidate", 953, 62), ("final-product", 967, 63)]:
    v = load(folder + "/vitest.raw.json")
    assert v["success"] and v["numTotalTests"] == n and v["numPassedTests"] == n and v["numFailedTests"] == 0
    assert len(v["testResults"]) == files
    assert sum(len(r["assertionResults"]) for r in v["testResults"]) == n
    summary["vitest"][folder] = {"passed": n, "files": files}
v = load("final-product/vitest.json")
assert v["numTotalTests"] == 967 and v["files"] == 63
w4 = load("final-product/w4.raw.json")
assert len(w4["rows"]) == 18 and all(r["status"] == "PASS" for r in w4["rows"])
d3 = load("final-product/d3.raw.json")
assert d3["counts"]["assertions"] == 615 and d3["counts"]["matched"] == 615 and len(d3["checks"]) == 615
assert d3["namedSignoffs"] == "0/3"
d4 = load("final-product/d4.raw.json")
assert len(d4["mutations"]) == 6 and all(m["detected"] and m["restored"] and m["targetReason"] for m in d4["mutations"])
assert d4["humanApproval"] is False
parity = load("final-product/design-parity.json")
assert parity["passed"] == parity["executed"] == 7 and all(not c["differences"] for c in parity["cases"])
summary["additionalFrozenResults"] = {"W4": "18/18", "D3": "615/615, signoffs 0/3", "D4": "6/6 detected and restored, no human approval", "designParity": "7/7"}
for copy in load("evidence-provenance.json")["copies"]:
    assert digest(ROOT / copy["destination"]) == copy["sha256"]
summary["result"] = "PASS for evidence consistency, not release or incident approval"
print(json.dumps(summary, ensure_ascii=False, indent=2))
