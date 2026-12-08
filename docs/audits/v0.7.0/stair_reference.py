#!/usr/bin/env python3
"""Independent v0.7.0 staircase arithmetic. Python stdlib only; no app/engine imports.

Run: python3 docs/audits/v0.7.0/stair_reference.py
Regenerate: python3 docs/audits/v0.7.0/stair_reference.py --write
The code model's effective-span inset is an explicit modelling assumption, not
an assertion that shortened support positions describe a physical flight.
"""
from __future__ import annotations
import argparse
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
FIXTURE = ROOT / 'src/data/stair070.json'


def reference(p: dict) -> dict:
    """Plan UDL on a 1 m strip; lower pin/upper vertical reaction roller."""
    required_positive = ('steps', 'riseMm', 'goingMm', 'widthM', 'waistMm',
                         'supportLeftMm', 'supportRightMm', 'barDiaMm',
                         'barSpacingMm', 'fcu')
    if any(not math.isfinite(p[k]) or p[k] <= 0 for k in required_positive):
        return {'valid': False, 'reason': 'Nonpositive or nonfinite geometry/material'}
    if any(not math.isfinite(p[k]) or p[k] < 0 for k in ('coverMm', 'finishesKPa', 'imposedKPa')):
        return {'valid': False, 'reason': 'Negative or nonfinite cover/load'}
    if int(p['steps']) != p['steps']:
        return {'valid': False, 'reason': 'Module count must be an integer'}
    # 12 identical modules between physical support centre lines.
    centre = p['steps'] * p['goingMm'] / 1000
    rise = p['steps'] * p['riseMm'] / 1000
    slope = p['riseMm'] / p['goingMm']
    cos = 1 / math.sqrt(1 + slope * slope)
    sin = slope * cos
    d = p['waistMm'] - p['coverMm'] - p['barDiaMm'] / 2
    clear = centre - (p['supportLeftMm'] + p['supportRightMm']) / 2000
    if d <= 0 or clear <= 0:
        return {'valid': False, 'reason': 'Nonpositive effective depth or clear span'}
    span = min(centre, clear + d / 1000)
    offset = (centre - span) * p['supportLeftMm'] / (p['supportLeftMm'] + p['supportRightMm'])
    # Per plan area: waist volume t/cos; triangle fill has mean depth rise/2.
    waist_weight = 24.5 * (p['waistMm'] / 1000) / cos if p['includeSelfWeight'] else 0
    step_weight = 24.5 * (p['riseMm'] / 1000) / 2 if p['includeSelfWeight'] else 0
    sw = waist_weight + step_weight
    g = sw + p['finishesKPa']
    w = 1.4 * g + 1.6 * p['imposedKPa']
    reaction = w * span / 2
    mmax = w * span * span / 8
    stations = {}
    for ratio in (0, 0.25, 0.5, 0.75, 1):
        x = ratio * span
        vertical = reaction - w * x
        stations[str(ratio)] = {'xM': x, 'mKNm': reaction*x-w*x*x/2,
                                'vKN': vertical*cos, 'nKN': vertical*sin,
                                'verticalKN': vertical}
    # Local midspan N=V=0; C35 singly reinforced flexure only, fy=500 MPa.
    K = mmax * 1e6 / (1000*d*d*p['fcu'])
    kprime = 0.156 if p['fcu'] <= 45 else 0.120 if p['fcu'] <= 70 else 0.094
    z = min(0.95*d, d*(0.5+math.sqrt(0.25-K/0.9))) if K <= kprime else None
    xna = (d-z) / (0.45 if p['fcu'] <= 45 else 0.40 if p['fcu'] <= 70 else 0.36) if z else None
    As = mmax*1e6/(0.87*500*z) if z else None
    Asprov = math.pi*p['barDiaMm']**2/4 * 1000/p['barSpacingMm']
    alpha_min = max(40*p['fcu']**(2/3)/500, 1)
    Asmin = 0.0013 * alpha_min * 1000 * p['waistMm']
    assert abs(2*reaction-w*span) < 1e-10
    assert abs(stations['0.5']['nKN']) < 1e-10
    assert abs(stations['0.25']['mKNm']-stations['0.75']['mKNm']) < 1e-10
    return {'valid': True, 'runM': centre, 'riseM': rise, 'clearM': clear,
            'spanM': span, 'offsetM': offset, 'cos': cos, 'sin': sin,
            'slopingEffectiveLengthM': span/cos, 'dMm': d,
            'waistWeightKPa': waist_weight, 'stepWeightKPa': step_weight,
            'selfWeightKPa': sw, 'gkTotalKPa': g, 'wULS': w,
            'slopeVerticalUdlKNPerM': w*cos,
            'reactionKN': reaction, 'wholeReactionKN': reaction*p['widthM'],
            'maxMoment': mmax, 'stations': stations,
            'midspanFlexure': {'K': K, 'Kprime': kprime, 'zMm': z, 'xMm': xna,
                               'AsReqMm2PerM': As, 'AsProvMm2PerM': Asprov,
                               'alphaMin': alpha_min, 'AsMinMm2PerM': Asmin,
                               'AsDesignMm2PerM': max(As, Asmin) if As is not None else None}}


def all_cases() -> dict:
    p = json.loads(FIXTURE.read_text())['inputs']
    variants = {'fixed': {}, 'widthOnly': {'widthM': 2.4},
                'selfWeightOff': {'includeSelfWeight': False},
                'clearPlusDepth': {'supportLeftMm': 300, 'supportRightMm': 300},
                'asymmetricBearings': {'supportLeftMm': 50, 'supportRightMm': 1050},
                'invalidSpan': {'supportLeftMm': 4000, 'supportRightMm': 4000}}
    return {name: reference({**p, **changes}) for name, changes in variants.items()}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true', help='write independent expected JSON beside script')
    args = parser.parse_args()
    text = json.dumps(all_cases(), indent=2, ensure_ascii=False, allow_nan=False) + '\n'
    if args.write:
        target = Path(__file__).with_name('stair_reference_expected.json')
        target.write_text(text)
        print(f'Independent expectations written: {target}')
    else:
        print(text, end='')
