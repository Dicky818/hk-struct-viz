"""W5 test-the-tests: mutate an isolated copy INSIDE this worktree, never another worktree."""
import pathlib, shutil, subprocess, json, hashlib
repo = pathlib.Path(__file__).resolve().parents[3]
evidence = pathlib.Path(__file__).parent
scratch = evidence / 'mutation-work'
if scratch.exists():
    raise SystemExit('Refusing to replace existing mutation-work')
mutants = [
 ('W5-M1-flexure-padding','padFootingSolver.ts',"overKPrime || utilRatio > 1.0 ?", "overKPrime || utilRatio > 1.0 + 1e-6 ?", 'flexure-1.0000005'),
 ('W5-M2-oneway-padding','padFootingSolver.ts',"verdict: utilRatio > 1.0 ?", "verdict: utilRatio > 1.0 + 1e-6 ?", 'onewayX-1.0000005'),
 ('W5-M3-face-padding','padFootingSolver.ts',"vMaxMPa > vMaxLimitMPa ?", "vMaxMPa > vMaxLimitMPa + 1e-6 ?", 'face-5e-07'),
 ('W5-M4-punching-padding','padFootingSolver.ts',"faceVerdict === 'FAIL' || punchUtil > 1.0)", "faceVerdict === 'FAIL' || punchUtil > 1.0 + 1e-6)", 'punching-1.0000005'),
 ('W5-M5-unconditional-small-hole','transferSlabDesign.ts',"  const refAngle = Math.atan2(offsetYmm, offsetXmm);", "  if (Math.max(widthXmm, widthYmm) <= Math.min(cxMm / 4, cyMm / 4, dAvgMm / 2)) return { within6d: true, ignoredSmall: true, angleDeg: 0, deductMm: 0 };\n  const refAngle = Math.atan2(offsetYmm, offsetXmm);", 'hole 299.999 independent'),
 ('W5-M6-h-d-confusion','transferSlabDesign.ts',"Math.min(cxLow / 4, cyLow / 4, h / 2)", "Math.min(cxLow / 4, cyLow / 4, dTopAvgMm / 2)", 'uses h not d'),
]
results=[]
try:
    scratch.mkdir()
    shutil.copytree(repo/'src',scratch/'src')
    shutil.copyfile(repo/'package.json',scratch/'package.json')
    shutil.copyfile(repo/'vite.config.ts',scratch/'vite.config.ts')
    (scratch/'node_modules').symlink_to(repo/'node_modules',target_is_directory=True)
    target=scratch/'docs/audits/remediation-w5'
    target.mkdir(parents=True)
    for filename in ['expected.json','PF1-valid.hkstruct.json','TP08-opening.hkstruct.json','TP08-off.hkstruct.json','TP04-overlap.hkstruct.json']:
        shutil.copyfile(evidence/filename,target/filename)
    cmd=['node',str(repo/'node_modules/vitest/vitest.mjs'),'run','src/engine/__tests__/remediationW5.test.ts']
    for name,file,old,new,assertion in mutants:
        path=scratch/'src/engine'/file
        original=path.read_text()
        if original.count(old)!=1: raise RuntimeError(f'{name}: locator count {original.count(old)}')
        path.write_text(original.replace(old,new))
        run=subprocess.run(cmd,cwd=scratch,capture_output=True,text=True)
        output=run.stdout+run.stderr
        (evidence/(name+'.log')).write_text(output)
        detected=run.returncode!=0 and 'FAIL  src/engine/__tests__/remediationW5.test.ts' in output and assertion in output and 'AssertionError' in output and 'Transform failed' not in output
        path.write_text(original)
        restore=subprocess.run(cmd,cwd=scratch,capture_output=True,text=True)
        (evidence/(name+'-restored.log')).write_text(restore.stdout+restore.stderr)
        result=dict(id=name,expectedAssertion=assertion,exit=run.returncode,detectedForExpectedReason=detected,restoredExit=restore.returncode,sourceRestored=hashlib.sha256(path.read_bytes()).hexdigest()==hashlib.sha256(original.encode()).hexdigest())
        results.append(result)
        print(json.dumps(result),flush=True)
finally:
    shutil.rmtree(scratch)
(evidence/'mutation-results.json').write_text(json.dumps(results,indent=2)+'\n')
raise SystemExit(0 if len(results)==6 and all(r['detectedForExpectedReason'] and r['restoredExit']==0 and r['sourceRestored'] for r in results) else 1)
