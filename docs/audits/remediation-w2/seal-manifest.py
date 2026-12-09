"""Seal the uncommitted candidate and evidence; do not regenerate expectations."""
import pathlib,json,hashlib,subprocess,datetime
root=pathlib.Path(__file__).resolve().parents[3]; audit=root/'docs/audits/remediation-w2'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
for name in ['expectation-seal.json','controls-seal.json']:
    seal=json.loads((audit/name).read_text())
    for p,h in seal['hashes'].items():
        if sha(audit/p)!=h:raise RuntimeError(f'Immutable expectation mismatch: {p}')
source=list(subprocess.check_output(['git','diff','--name-only'],cwd=root,text=True).splitlines())
source += [p for p in subprocess.check_output(['git','ls-files','--others','--exclude-standard'],cwd=root,text=True).splitlines() if p.startswith('src/')]
source=sorted(set(source))
patch=subprocess.check_output(['git','diff','--binary'],cwd=root)
for p in source:
    if subprocess.run(['git','ls-files','--error-unmatch',p],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL).returncode:
        patch+=subprocess.run(['git','diff','--no-index','--binary','--','/dev/null',p],cwd=root,stdout=subprocess.PIPE).stdout
(audit/'candidate.patch').write_bytes(patch)
files=[p for p in audit.rglob('*') if p.is_file() and p.name not in ['manifest.json','SHA256SUMS']]
artifacts={str(p.relative_to(root)):sha(p) for p in sorted(files)}
manifest=dict(createdUtc=datetime.datetime.now(datetime.timezone.utc).isoformat(),baseSha=subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip(),candidate='uncommitted W2 patch; not released',authorization='only /home/ubuntu/hksv-repair-w2; no browser, version, README, commit, push, or other worktree writes',standard='BD Concrete2013 (2020 Ed.) + declared2022/2023/2024 amendments; Table6.3 PDF63/printed49',roles=dict(developer='Manus AI',independentEngineeringChecker='PENDING',engineeringLead='PENDING',releaseOwner='PENDING'),formalApproval=False,humanSignoff=False,engineeringReliance='STOP D2-SLAB-01',environment={k:subprocess.check_output(cmd,cwd=root,text=True).strip() for k,cmd in {'node':['node','--version'],'npm':['npm','--version'],'vitest':[str(root/'node_modules/.bin/vitest'),'--version'],'typescript':[str(root/'node_modules/.bin/tsc'),'--version']}.items()},lockfileSha256=sha(root/'package-lock.json'),sourceHashes={p:sha(root/p) for p in source},artifacts=artifacts,results=dict(originalIds='4/4 conditional regression',helper='48/48',specialist='69/69',fullSuite='718/718, 54 files',mutations='4/4 designated; 4 restored69/69',oldProductRed='14 passed,55 failed,69 total,exit1',typecheckExit=0,buildExit=0,browserE2E=0,nativeA4Pdf=0,historicalCases=0))
(audit/'manifest.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+'\n')
allhash=dict(artifacts);allhash.update(manifest['sourceHashes']);allhash[str((audit/'manifest.json').relative_to(root))]=sha(audit/'manifest.json')
(audit/'SHA256SUMS').write_text(''.join(f'{h}  {p}\n' for p,h in sorted(allhash.items())))
print('Sealed',len(source),'source files and',len(files),'evidence artifacts. Immutable expectation hashes matched.')
