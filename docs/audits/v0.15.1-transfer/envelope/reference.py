#!/usr/bin/env python3
"""Independent statics: the added design point action acts at the same column station.
No production import.  Compression/bearing demand magnitudes positive, reactions upwards.
"""
import json
from pathlib import Path
out={}
for case_id,additional in [('LC-A',0),('LC-B',1700)]:
    L,a,G,Q=6.,3.,500.,0.
    P=1.4*G+1.6*Q+additional
    rr=P*a/L; rl=P-rr; moment=rl*a
    sigma=P*1000/(300*300)
    out[case_id]=dict(Gk_kN=G,Qk_kN=Q,additional_design_point_kN=additional,P_kN=P,R_L_kN=rl,R_R_kN=rr,M_kNm=moment,stress_MPa=sigma,CCC_limit_MPa=0.45*50,bedded_limit_MPa=0.4*50,CCC_with_m1='PASS' if sigma<=0.45*50 else 'FAIL',bedded_with_m1='PASS' if sigma<=0.4*50 else 'FAIL')
assert out['LC-B']['CCC_with_m1']=='FAIL' and out['LC-A']['CCC_with_m1']=='PASS'
Path(__file__).with_name('expected.json').write_text(json.dumps(out,indent=2)+'\n')
