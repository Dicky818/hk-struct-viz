#!/usr/bin/env python3
"""Recompute sealed independent results in a disposable child directory; no solver imports."""
import contextlib
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import shutil
import tempfile

HERE=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('d3_independent',HERE/'freeze-independent.py')
module=importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
seal=json.loads((HERE/'expectation-seal.json').read_text())
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(HERE/'freeze-independent.py')==seal['independentScriptSHA256']
assert sha(HERE/'expected.json')==seal['expectedSHA256']
with tempfile.TemporaryDirectory(prefix='.independent-check-',dir=HERE) as tmp:
    module.HERE=Path(tmp)
    shutil.copy2(HERE/'d2-entry-replay.json',module.HERE/'d2-entry-replay.json')
    with contextlib.redirect_stdout(io.StringIO()): module.main()
    assert (module.HERE/'expected.json').read_bytes()==(HERE/'expected.json').read_bytes(), 'Independent result drift'
    for name,h in seal['fixtureSHA256'].items():
        assert sha(module.HERE/'fixtures'/name)==h, 'Fixture drift: '+name
print(json.dumps({'independentExpectedByteIdentical':True,'fixturesIdentical':'9/9',
    'expectedSHA256':seal['expectedSHA256'],'productImports':False,
    'sealedFilesUnchanged':True,'humanSignoffs':'0/3'},indent=2))
