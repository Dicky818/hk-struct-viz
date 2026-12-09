"""Reuse canonical fault definitions; redirect all scratch work INSIDE W5 and use installed vite-node."""
import importlib.util, pathlib, subprocess, tempfile, sys, os, shutil
repo=pathlib.Path(__file__).resolve().parents[3]
evidence=pathlib.Path(__file__).parent
source=repo/'skills/structural-calculation-audit/scripts/run_mutation_check.py'
spec=importlib.util.spec_from_file_location('canonical',source)
module=importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
scratch=evidence/'canonical-temp'
if scratch.exists(): raise SystemExit('Refusing existing canonical-temp')
scratch.mkdir()
original_run=subprocess.run
counter=0
def run(args,**kwargs):
    global counter
    if args[:3]==['npx','-y','tsx']:
        args=['node',str(repo/'node_modules/vite-node/vite-node.mjs'),args[3]]
    counter+=1
    result=original_run(args,**kwargs)
    (evidence/f'canonical-M{counter}.log').write_text(result.stdout+result.stderr)
    return result
oldtemp=tempfile.tempdir
try:
    tempfile.tempdir=str(scratch)
    module.subprocess.run=run
    sys.argv=[str(source),'--repo',str(repo)]
    exitcode=module.main()
finally:
    subprocess.run=original_run
    tempfile.tempdir=oldtemp
    shutil.rmtree(scratch)
raise SystemExit(exitcode)
