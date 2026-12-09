#!/usr/bin/env python3
"""Two buildable faults; use --out NEW_DIR; always restore source and rebuild.
Run only in the isolated W4 tree. Never edits archived D5 runner.
"""
from pathlib import Path
import argparse, subprocess, json, hashlib
ROOT=Path(__file__).resolve().parents[3]
HERE=Path(__file__).resolve().parent
ap=argparse.ArgumentParser();ap.add_argument('--out',type=Path,required=True);args=ap.parse_args()
OUT=args.out.resolve();OUT.mkdir(parents=True,exist_ok=True)
if any(OUT.iterdir()):raise SystemExit('preserve prior evidence; use a new empty output directory')
source=ROOT/'src/components/BeamStationScene.tsx'
original=source.read_text()
mutations={
 'picking-disabled':('const hit = ray.intersectObject(mesh.current, false)[0];','const hit = ray.intersectObject(mesh.current, false).find(() => false);'),
 'dispatcher-disabled':('onSelect(selected.sample.x); invalidate();','/* mutation: selected station is not dispatched */ invalidate();'),
}
rows=[]
try:
    for name,(old,new) in mutations.items():
        if original.count(old)!=1:raise RuntimeError('mutation anchor mismatch')
        source.write_text(original.replace(old,new))
        with (OUT/f'{name}-build.log').open('w') as log:
            build=subprocess.run(['npm','run','build'],cwd=ROOT,stdout=log,stderr=subprocess.STDOUT)
        if build.returncode:raise RuntimeError('compile failure does not count as detection')
        out=OUT/name
        with (OUT/f'{name}.log').open('w') as log:
            run=subprocess.run(['python3',str(HERE/'run_focused.py'),'--out',str(out)],cwd=ROOT,stdout=log,stderr=subprocess.STDOUT)
        result=json.loads((out/'results.json').read_text())
        reverse=next(r for r in result['rows'] if r['id']=='D5-STATION-REVERSE')
        detected=reverse['status']=='FAIL' and reverse['detail']['before']['stationId']==reverse['detail']['after']['stationId']
        rows.append(dict(name=name,buildExit=build.returncode,runnerExit=run.returncode,detectedForStationUnchanged=detected,reverse=reverse))
        print(name,'detected:',detected,flush=True)
finally:
    source.write_text(original)
    with (OUT/'restored-build.log').open('w') as log:
        restored=subprocess.run(['npm','run','build'],cwd=ROOT,stdout=log,stderr=subprocess.STDOUT)
    (OUT/'results.json').write_text(json.dumps(dict(rows=rows,sourceRestoredSHA256=hashlib.sha256(source.read_bytes()).hexdigest(),restoreBuildExit=restored.returncode),indent=2)+'\n')
if not all(r['detectedForStationUnchanged'] for r in rows) or len(rows)!=2 or restored.returncode:raise SystemExit(1)
