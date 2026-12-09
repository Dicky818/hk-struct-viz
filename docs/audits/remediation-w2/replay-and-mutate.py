"""All disposable writes stay INSIDE the authorized W2 worktree.
Each mutant starts from the green candidate; source SHA hashes captured.
Compile/import errors do not count as a caught engineering fault.
"""
import pathlib,shutil,subprocess,json,hashlib,datetime,os
root=pathlib.Path(__file__).resolve().parents[3]
audit=root/'docs/audits/remediation-w2'
tmp=root/'.w2-audit-tmp'
TEST='src/engine/__tests__/slabRemediationW2.test.tsx'
base=(audit/'base-sha.txt').read_text().strip()

def setup(old=False):
    if tmp.exists(): shutil.rmtree(tmp)
    tmp.mkdir()
    if old:
        a=subprocess.Popen(['git','archive',base,'src'],cwd=root,stdout=subprocess.PIPE)
        subprocess.run(['tar','-x','-C',str(tmp)],stdin=a.stdout,check=True);a.wait()
    else: shutil.copytree(root/'src',tmp/'src')
    for name in ['package.json','vite.config.ts','tsconfig.json']:
        shutil.copy2(root/name,tmp/name)
    (tmp/'node_modules').symlink_to(root/'node_modules',target_is_directory=True)
    shutil.copy2(root/TEST,tmp/TEST)
    (tmp/'docs/audits/remediation-w2').mkdir(parents=True)
    for name in ['fixtures.json','controls.json']:
        shutil.copy2(audit/name,tmp/'docs/audits/remediation-w2'/name)

def run(label, needle=None):
    cmd=[str(root/'node_modules/.bin/vitest'),'run',TEST,'--reporter=json','--outputFile',str(audit/'logs'/f'{label}.json')]
    proc=subprocess.run(cmd,cwd=tmp,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
    (audit/'logs'/f'{label}.log').write_text(proc.stdout)
    (audit/'logs'/f'{label}.exit').write_text(str(proc.returncode)+'\n')
    data=json.loads((audit/'logs'/f'{label}.json').read_text())
    failed=[a for suite in data['testResults'] for a in suite.get('assertionResults',[]) if a['status']=='failed']
    hit=any(needle in a['fullName'] for a in failed) if needle else False
    return dict(label=label,command=cmd,exit=proc.returncode,passed=data['numPassedTests'],failed=data['numFailedTests'],failureNames=[a['fullName'] for a in failed],designatedAssertion=needle,detected=proc.returncode!=0 and hit and not data.get('numRuntimeErrorTestSuites',0))

results=[]
try:
    print('Replaying corrected test harness on fixed old product',flush=True)
    setup(old=True);results.append(run('red-final'))
    print('Checking clean candidate before mutation',flush=True)
    setup();green=run('green-final');results.append(green)
    if green['exit']!=0: raise RuntimeError('Green suite must pass before mutation')
    mutations=[
      ('M-cap','src/engine/hkcpMaterials.ts','const fcuEff = Math.min(fcu, 80);','const fcuEff = Math.min(fcu, 40);','C80-d200-linksFalse'),
      ('M-floor','src/engine/hkcpMaterials.ts','const sizeFloor = hasShearLinks ? 1.0 : 0.67;','const sizeFloor = hasShearLinks ? 0.67 : 1.0;','C40-d1000-linksFalse'),
      ('M-steel','src/engine/slabSolver.ts','AsTopPerM: AsTopProvPerM,','AsTopPerM: (barAreaMm2(inputs.barDiaX) * 1000) / inputs.barSpacingXmm,','punching uses specified top steel'),
      ('M-threshold','src/engine/slabSolver.ts','if (vMPa <= vcMPa) {','if (vMPa <= 1.2 * vcMPa) {',"'flat-C40-deep' same-section resistance"),
    ]
    for label,name,old,new,needle in mutations:
        print('Running',label,flush=True)
        setup();p=tmp/name;s=p.read_text()
        if s.count(old)!=1: raise RuntimeError(f'{label}: unique mutation anchor required')
        p.write_text(s.replace(old,new))
        r=run(label,needle);r['mutation']=dict(path=name,before=old,after=new,sha256=hashlib.sha256(p.read_bytes()).hexdigest());results.append(r)
        if not r['detected']: raise RuntimeError(f'{label} not detected for designated reason')
        setup();restored=run(label+'-restored');results.append(restored)
        if restored['exit']!=0: raise RuntimeError(f'{label} restoration not green')
finally:
    if tmp.exists():shutil.rmtree(tmp)
    (audit/'mutation-execution.json').write_text(json.dumps(dict(createdUtc=datetime.datetime.now(datetime.timezone.utc).isoformat(),baseSha=base,candidate='uncommitted W2 source; manifest hashes required',results=results,humanSignoff=False,formalApproval=False),indent=2)+'\n')
print('4/4 designated mutants detected and each restored suite green.',flush=True)
