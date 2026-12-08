#!/usr/bin/env python3
"""Independent statics / detailing audit; no import of any application solver.
Run from repository root:
  python3 src/engine/__tests__/wallAudit061.reference.py
Optionally compare actual captured engine JSON (old and final):
  python3 src/engine/__tests__/wallAudit061.reference.py --compare /tmp/audit061-wall-evidence/old.json /tmp/audit061-wall-evidence/final.json
"""
import argparse
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
FIXTURE = ROOT / 'src/data/audit061/wall.json'

def independent(payload):
    i, b = payload['inputs'], payload['bars']
    H, L, t, P, q, Nt = (i[k] for k in ('heightM', 'lengthM', 'thicknessMm', 'topHkN', 'udlKNm', 'topNkN'))
    area = L * t / 1000
    wk = 24.5 * area
    wd = i['gammaG'] * wk if i['includeSelfWeight'] else 0
    def cut(z):
        a = H - z
        return dict(zM=z, nKN=Nt + wd*a, vKN=P + q*a, mKNm=P*a + q*a*a/2)
    cuts = [cut(0), cut(H)]
    if q != 0:
        x = -P/q
        if 0 < x < H:
            cuts.append(cut(H-x))
    ac = 1000*t
    steel = 2*math.pi*b['verticalDiaMm']**2/4*1000/b['verticalSpacingMm']
    return dict(areaM2=area, weightKNm=wk, factoredWeightKNm=wd,
                candidates=cuts, criticalStation=cut(payload['stationM']),
                maxAbsMomentKNm=max(abs(c['mKNm']) for c in cuts),
                bars=dict(concreteAreaMm2PerM=ac, providedMm2PerM=steel,
                          providedEachFaceMm2PerM=steel/2, minimumMm2PerM=.004*ac,
                          minimumEachFaceMm2PerM=.002*ac, maximumMm2PerM=.04*ac,
                          rhoPct=100*steel/ac, spacingLimitMm=min(3*t, 400)))

def close(actual, expected, name):
    # Much tighter than QA 0.5%; explicit unit-scale absolute tolerance near zero.
    assert math.isclose(actual, expected, rel_tol=1e-10, abs_tol=1e-9), (name, actual, expected)

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--compare', nargs='*', default=[])
    args = parser.parse_args()
    payload = json.loads(FIXTURE.read_text())
    ref = independent(payload)
    # Fixed regression truths; do not silently accept a different fixture.
    assert payload['stationM'] == 3
    assert ref['candidates'][0]['mKNm'] == ref['candidates'][1]['mKNm'] == 0
    assert ref['criticalStation'] == dict(zM=3, nKN=677.175, vKN=0, mKNm=-45)
    assert ref['maxAbsMomentKNm'] == 45
    close(ref['bars']['providedMm2PerM'], 1130.9733552923256, 'As mm2/m')
    for path in args.compare:
        actual = json.loads(Path(path).read_text())
        result = actual['result']
        assert result['valid'] is True
        for key in ('areaM2', 'weightKNm'):
            close(result[key], ref[key], key)
        for expected in ref['candidates']:
            station = next(s for s in result['stations'] if math.isclose(s['zM'], expected['zM'], abs_tol=1e-12))
            for key, value in expected.items():
                close(station[key], value, f'{path} {key}')
        for key, value in ref['criticalStation'].items():
            close(actual['criticalStation'][key], value, key)
        for key, value in ref['bars'].items():
            close(actual['bars'][key], value, key)
        # Compare all old/final plotted stations, not only a selected screenshot number.
        for station in result['stations']:
            custom = {**payload, 'stationM': station['zM']}
            expected = independent(custom)['criticalStation']
            for key, value in expected.items():
                close(station[key], value, key)
        if result.get('momentEnvelope') is not None:
            close(result['momentEnvelope']['maxAbsMomentKNm'], ref['maxAbsMomentKNm'], '|M|max')
            assert result['momentEnvelope']['governing'][0]['kind'] == 'INTERIOR_V_ZERO'
            assert result['momentEnvelope']['governing'][0]['station'] == ref['criticalStation']
        print(f'PASS independently compared actual engine: {path}')
    print(json.dumps(ref, ensure_ascii=False, indent=2))

if __name__ == '__main__':
    main()
