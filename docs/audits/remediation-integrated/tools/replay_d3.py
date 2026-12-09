#!/usr/bin/env python3
"""Replay phase D3 hand expectations on another commit. Only rebind source identities in a disposable checkout; never rebaseline inputs/expected or sign off.
Arguments: --repo PATH --sha FULL_SHA --phase PATH --tsx PATH --out NEW_DIRECTORY
"""
import argparse,hashlib,io,json,shutil,subprocess,tarfile,tempfile
from pathlib import Path
P='2ce6a522241947d141c7664c40ef3e959125112f';D='docs/audits/phase-1-d3/engineering'
def hash_(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def dump(p,d):p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
def main():
    ap=argparse.ArgumentParser();ap.add_argument('--repo',required=True,type=Path);ap.add_argument('--sha',required=True);ap.add_argument('--phase',required=True,type=Path);ap.add_argument('--tsx',required=True,type=Path);ap.add_argument('--out',required=True,type=Path);a=ap.parse_args();a.out.mkdir(parents=True,exist_ok=False)
    with tempfile.TemporaryDirectory(prefix='hksv-d3-pair-') as t:
        root=Path(t)/'repo';subprocess.run(['git','clone','-q','--local','--no-checkout',str(a.repo.resolve()),str(root)],check=True);subprocess.run(['git','-C',str(root),'checkout','-q','--detach',a.sha],check=True);assert subprocess.check_output(['git','-C',str(root),'rev-parse','HEAD'],text=True).strip()==a.sha
        (root/'node_modules').symlink_to((a.repo/'node_modules').resolve(),target_is_directory=True);tarfile.open(fileobj=io.BytesIO(subprocess.check_output(['git','-C',str(a.phase),'archive',P,D,'docs/audits/phase-1-d1/browser/fixtures']))).extractall(root,filter='data');here=root/D; sealfile=here/'expectation-seal.json';seal=json.loads(sealfile.read_text()); old=hash_(sealfile);inputHash=hash_(here/'expected.json');assert inputHash==seal['expectedSHA256']; (a.out/'phase-seal.json').write_bytes(sealfile.read_bytes())
        seal['sourceSHA256']={p:hash_(root/p) for p in seal['sourceSHA256']};seal['solverSourceTreeSHA256']=hashlib.sha256(json.dumps(seal['sourceSHA256'],sort_keys=True,separators=(',',':')).encode()).hexdigest();dump(sealfile,seal);dump(a.out/'replay-seal.json',seal)
        with (a.out/'independent.log').open('w') as f:subprocess.run(['python3',str(here/'verify-independent.py')],cwd=root,check=True,stdout=f,stderr=subprocess.STDOUT)
        # Old comparison is not output for this candidate: remove it before running.
        (here/'solver-comparison.json').unlink();r=subprocess.run([str(a.tsx.resolve()),str(here/'replay-solver.ts')],cwd=root,text=True,capture_output=True);(a.out/'console.log').write_text(r.stdout+r.stderr)
        report={'candidate':a.sha,'upstream':P,'phaseSeal':old,'replaySeal':hash_(sealfile),'frozenExpected':inputHash,'namedSignoffs':'0/3','exit':r.returncode};f=here/'solver-comparison.json'
        if f.exists():
            j=json.loads(f.read_text());report.update(counts=j['counts'],diagnostic=j['diagnostic'],failed=[x for x in j['checks'] if not x['match']],checks=j['checks']);assert j['solverGitHead']==a.sha and hash_(here/'expected.json')==inputHash
        dump(a.out/'result.json',report); print(json.dumps({k:v for k,v in report.items() if k not in ('checks','failed')},indent=2),flush=True);return r.returncode
if __name__=='__main__':raise SystemExit(main())
