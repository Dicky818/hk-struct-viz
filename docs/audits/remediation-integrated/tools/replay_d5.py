#!/usr/bin/env python3
"""Run the archived D5 matrix on an exact product commit in a disposable clone.
This is an adapted run: only the literal expected UI version in the D1 sub-suite is replaced.
D5's source-text check and hardcoded False for reverse picking are retained as-is; evaluate the product separately with the new real GPU interaction test. Never represents physical Safari.
"""
import argparse,hashlib,io,json,os,subprocess,tarfile,tempfile
from pathlib import Path
P='2ce6a522241947d141c7664c40ef3e959125112f'; D='docs/audits/phase-1-d1/browser'; R='skills/hkstructviz-element-layout/scripts/run_d5_browser_qa.py'
def md(b):return hashlib.sha256(b).hexdigest()
def main():
    ap=argparse.ArgumentParser();ap.add_argument('--repo',type=Path,required=True);ap.add_argument('--sha',required=True);ap.add_argument('--phase',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);ap.add_argument('--port',type=int,required=True);a=ap.parse_args();a.out.mkdir(parents=True,exist_ok=False);out=a.out.resolve()
    with tempfile.TemporaryDirectory(prefix='hksv-d5-rebind-') as t:
        root=Path(t)/'product';subprocess.run(['git','clone','-q','--local','--no-checkout',str(a.repo.resolve()),str(root)],check=True);subprocess.run(['git','-C',str(root),'checkout','-q','--detach',a.sha],check=True);assert subprocess.check_output(['git','-C',str(root),'rev-parse','HEAD'],text=True).strip()==a.sha
        # Documentation overlay only. Product build uses git archive HEAD inside the original runner.
        with tarfile.open(fileobj=io.BytesIO(subprocess.check_output(['git','-C',str(a.phase),'archive',P,D+'/original',D+'/fixtures',R]))) as ar:ar.extractall(root,filter='data')
        f=root/D/'original/runner-v0.16.0-exact.py';original=f.read_bytes();v='v'+json.loads((root/'package.json').read_text())['version'];count=original.count(b'v0.16.0');assert count>0;f.write_bytes(original.replace(b'v0.16.0',v.encode()));bound=f.read_bytes();assert bound.replace(v.encode(),b'v0.16.0')==original
        (out/'adapter.json').write_text(json.dumps({'productSHA':a.sha,'phaseSHA':P,'runnerSHA256':md((root/R).read_bytes()),'originalD1SHA256':md(original),'boundD1SHA256':md(bound),'literal':'v0.16.0','bound':v,'literalOccurrences':count,'manualSignoff':False,'notAmended':['all engineering assertions','all 117 D5 rows including hardcoded REVERSE=false']},indent=2)+'\n')
        return subprocess.run(['python3',str(root/R),'--root',str(root),'--expected-sha',a.sha,'--out',str(out/'matrix'),'--port',str(a.port),'--node-modules',str((a.repo/'node_modules').resolve())],cwd=root).returncode
if __name__=='__main__':raise SystemExit(main())
