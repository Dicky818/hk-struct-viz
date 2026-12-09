#!/usr/bin/env python3
"""Compare a fixed product commit against the separately pinned Phase-1 D4 suite.
No checkout edits, no change to the original 20+13 assertions, no live project data.
Pass: --repo PATH --sha FULL_SHA --phase PATH --tsx PATH --out NEW_DIR
"""
import argparse, hashlib, importlib.util, io, json, shutil, subprocess, tarfile, tempfile
from pathlib import Path
P='2ce6a522241947d141c7664c40ef3e959125112f'
def git(r,*args):return subprocess.check_output(['git','-C',str(r),*args])
def hash_(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def write(p,d):p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
def materialize(r,sha,dest,paths):tarfile.open(fileobj=io.BytesIO(git(r,'archive',sha,*paths))).extractall(dest,filter='data')
def main():
    ap=argparse.ArgumentParser();ap.add_argument('--repo',required=True,type=Path);ap.add_argument('--sha',required=True);ap.add_argument('--phase',required=True,type=Path);ap.add_argument('--tsx',required=True,type=Path);ap.add_argument('--out',required=True,type=Path);a=ap.parse_args(); a.out.mkdir(parents=True,exist_ok=False);tsx=a.tsx.resolve();s='skills/structural-calculation-audit/scripts/'; run=s+'run_d4_rehearsal.py'; report={'product':a.sha,'phaseEvidence':P,'humanApproval':False,'mutations':[]}
    assert git(a.repo,'rev-parse',a.sha).decode().strip()==a.sha
    with tempfile.TemporaryDirectory(prefix='hksv-mutations-') as t:
        root=Path(t);materialize(a.repo,a.sha,root,['src','package.json','package-lock.json']);materialize(a.phase,P,root,[run,s+'run_calculation_audit.ts',s+'run_d4_assertions.ts']);(root/'node_modules').symlink_to((a.repo/'node_modules').resolve(),target_is_directory=True)
        spec=importlib.util.spec_from_file_location('original_d4',root/run);h=importlib.util.module_from_spec(spec);spec.loader.exec_module(h)
        report['harnessSHA256']=hash_(root/run);report['packageLockSHA256']=hash_(root/'package-lock.json');base=h.suite(root,tsx,a.out,'control');report['control']={'old':len([r for r in base['findings'] if not r['id'].startswith('D4-')]),'added':len([r for r in base['findings'] if r['id'].startswith('D4-')]),'green':base['green'],'findings':base['findings']};write(a.out/'result.json',report)
        if not base['green']:return 1
        for m in h.MUTANTS:
            original={};row={'id':m['id'],'target':m['target'],'expectedFailures':m['failures']};report['mutations'].append(row)
            try:
                for edit in [m]+m.get('additionalEdits',[]):
                    f=root/edit['path']; txt=f.read_text();assert txt.count(edit['old'])==1,'mutation no longer matches: '+str(f);original[f]=txt;f.write_text(txt.replace(edit['old'],edit['new'],1))
                r=h.suite(root,tsx,a.out,m['id']+'-mutated'); fails=[f['id'] for f in r['findings'] if f['status']=='DISCREPANCY'];code=[r['old']['exitStatus'],r['added']['exitStatus']];row.update(observed=fails,exits=code,targetReason=h.target_reason(m,r['findings']),inputsUnchanged=r['inputs']==base['inputs'],complete=r['complete']);row['detected']=r['complete'] and row['targetReason'] and row['inputsUnchanged'] and set(fails)==set(m['failures']) and code==([2,0] if m['id'] in ['M1','M2','M3','M4'] else [0,2])
            except Exception as ex:row['error']=str(ex);row['detected']=False
            finally:
                for f,txt in original.items():f.write_text(txt)
            restored=h.suite(root,tsx,a.out,m['id']+'-restored');row['restored']=restored['green'] and restored['inputs']==base['inputs']; print(m['id'],row.get('detected'),row['restored'],flush=True);write(a.out/'result.json',report)
        return int(not all(r['detected'] and r['restored'] for r in report['mutations']))
if __name__=='__main__':raise SystemExit(main())
