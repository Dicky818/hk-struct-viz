#!/usr/bin/env python3
"""Invoke unchanged published QA.focused() on a pinned source copy, without Git.
No assertion is reimplemented here. Fixture setup executes the exact source block
from the published main() to avoid duplicating fixture policy.
"""
import argparse
import ast
import hashlib
import importlib.util
import json
from pathlib import Path
import sys
import textwrap
import traceback
import urllib.request

def sha(data): return hashlib.sha256(data).hexdigest()
def dump(path,obj): path.write_text(json.dumps(obj,indent=2,ensure_ascii=False)+'\n')

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--qa',type=Path,required=True);ap.add_argument('--product',type=Path,required=True)
    ap.add_argument('--sha',required=True);ap.add_argument('--base',required=True)
    ap.add_argument('--out',type=Path,required=True)
    a=ap.parse_args();root=a.qa.resolve();out=a.out.resolve()
    if not out.exists():out.mkdir(parents=True)
    if any(out.iterdir()):raise RuntimeError('Focused output must be empty')
    script=root/'skills/hkstructviz-element-layout/scripts/run_d5_browser_qa.py'
    sys.path.insert(0,str(script.parent))
    spec=importlib.util.spec_from_file_location('published_d5_qa',script)
    mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
    source=script.read_text();tree=ast.parse(source)
    main_node=next(n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name=='main')
    statements=main_node.body
    # Bind from fixtures assignment through station-migration-expected output.
    start=next(i for i,n in enumerate(statements) if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='fixtures' for t in n.targets))
    stop=next(i for i,n in enumerate(statements[start:],start) if isinstance(n,ast.If) and ast.unparse(n.test)=='not args.base')
    fixture_nodes=statements[start:stop]
    code=ast.Module(body=fixture_nodes,type_ignores=[]);ast.fix_missing_locations(code)
    ns={**mod.__dict__,'root':root,'out':out}
    exec(compile(code,str(script)+':original-fixture-block','exec'),ns)
    matrix=mod.freeze();dump(out/'matrix-frozen.json',matrix)
    qa=mod.QA(out,a.base,ns['fixtures'],matrix);qa.product=a.product.resolve()
    fingerprint=json.load(urllib.request.urlopen(a.base+'d5-build-fingerprint.json'))
    if fingerprint.get('candidateSHA')!=a.sha:raise RuntimeError('Preview SHA fingerprint mismatch')
    qa.record('D5-TARGET',True,{'fingerprint':fingerprint,'base':a.base,'ownedBy':'mutation-harness'})
    exceptions=[]
    try:
        with mod.sync_playwright() as playwright:qa.focused(playwright)
    except Exception as exc:
        exceptions.append({'error':f'{type(exc).__name__}: {exc}'});traceback.print_exc()
    ids=[ident for ident in qa.results if ident.startswith('D5-STATION-')]+['D5-DESKTOP-CONSOLE','D5-TARGET']
    rc=2 if exceptions or qa.exceptions else 0 if all(qa.results[i]['status']=='PASS' for i in ids) else 1
    dump(out/'additional-results.json',{'results':list(qa.results.values()),'exceptions':qa.exceptions+exceptions})
    dump(out/'execution.json',{'candidateSHA':a.sha,'mode':'same-published-QA.focused-no-git-adapter','exitCode':rc,
         'qaSourceSHA256':sha(script.read_bytes()),'stationImplementationSHA256':sha((script.parent/'d5_station_checks.py').read_bytes()),
         'fixtureSourceBlockASTSHA256':sha(ast.dump(code).encode()),'browserVersions':qa.browser_versions,
         'executedIDs':ids,'originalDenominator':44,'originalExecuted':0,'additionalDenominator':117,
         'nonfocused':'NOT_EXECUTED','preview':fingerprint,'exceptions':qa.exceptions+exceptions})
    dump(out/'evidence-sha256.json',{str(p.relative_to(out)):sha(p.read_bytes()) for p in out.rglob('*') if p.is_file() and p.name!='evidence-sha256.json'})
    return rc
if __name__=='__main__':raise SystemExit(main())
