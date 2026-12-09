#!/usr/bin/env python3
"""Synthetic harness unit tests only; NOT D5 browser/product observations."""
import json
import os
from pathlib import Path
import tempfile
import unittest
import run_d5_mutations as h

class HarnessTests(unittest.TestCase):
    def test_fingerprint_copy_excludes_git_file_and_outputs(self):
        with tempfile.TemporaryDirectory(dir=Path(__file__).parent) as tmp:
            root = Path(tmp)/'source'; root.mkdir()
            (root/'.git').write_text('gitdir: /not/read')
            (root/'src').mkdir(); (root/'src/a.ts').write_text('export const a=1;')
            (root/'dist').mkdir(); (root/'dist/build.js').write_text('generated')
            (root/'node_modules').mkdir(); (root/'node_modules/a.js').write_text('dependency')
            clone = Path(tmp)/'copy'; h.copy_source(root, clone)
            self.assertEqual(h.fingerprint(root), h.fingerprint(clone))
            self.assertFalse((clone/'.git').exists())
            self.assertFalse((clone/'dist').exists())
            self.assertFalse((clone/'node_modules').exists())

    def test_five_patch_anchors_unique_and_original_unchanged(self):
        path = os.environ.get('D5_TEST_PRODUCT')
        if not path: self.skipTest('Set D5_TEST_PRODUCT for optional real-source patch checks')
        baseline = Path(path)
        if not baseline.exists(): self.skipTest('Optional baseline source fixture unavailable')
        for fault in h.FAULTS:
            with self.subTest(fault=fault[0]), tempfile.TemporaryDirectory(dir=Path(__file__).parent) as tmp:
                target = Path(tmp)/fault[2]; target.parent.mkdir(parents=True)
                original = (baseline/fault[2]).read_bytes(); target.write_bytes(original)
                record = h.patch(Path(tmp), fault)
                self.assertNotEqual(record['originalSHA256'], record['mutantSHA256'])
                self.assertEqual((baseline/fault[2]).read_bytes(), original)
                for before, after in reversed(fault[3]):
                    text = target.read_text(); self.assertEqual(text.count(after), 1)
                    target.write_text(text.replace(after, before, 1))
                self.assertEqual(target.read_bytes(), original)

    def parse(self, data):
        with tempfile.TemporaryDirectory(dir=Path(__file__).parent) as tmp:
            path = Path(tmp)/'result.json'; path.write_text(json.dumps(data))
            return h.parse_results(path)

    def result(self):
        return {'rows': [{'id': ident, 'pass': True, 'evidence': {'synthetic': True}}
                         for ident in h.IDS], 'exceptions': []}

    def test_all_four_rows_required(self):
        result = self.result(); result['rows'].pop()
        with self.assertRaisesRegex(RuntimeError, 'Missing focused IDs'): self.parse(result)

    def test_infrastructure_failure_not_a_kill(self):
        result = self.result(); result['exceptions'] = ['WebGL unavailable']
        with self.assertRaisesRegex(RuntimeError, 'infrastructure'): self.parse(result)

    def test_console_failure_not_a_kill(self):
        result = self.result()
        result['rows'].append({'id': 'D5-DESKTOP-CONSOLE', 'status': 'FAIL', 'detail': [{'text': 'runtime error'}]})
        with self.assertRaisesRegex(RuntimeError, 'infrastructure prerequisite'): self.parse(result)

    def test_missing_direct_evidence_rejected(self):
        result = self.result(); result['rows'][0]['evidence'] = {}
        with self.assertRaisesRegex(RuntimeError, 'observation evidence missing'): self.parse(result)

    def test_duplicate_assertion_rejected(self):
        result = self.result(); result['rows'].append(result['rows'][0])
        with self.assertRaisesRegex(RuntimeError, 'Duplicate'): self.parse(result)

    def test_nonexecuted_status_rejected(self):
        result = self.result(); result['rows'][0]['pass'] = 'NOT_EXECUTED'
        with self.assertRaisesRegex(RuntimeError, 'did not execute'): self.parse(result)

    def test_target_fail_does_not_establish_specific_cause(self):
        result = self.result(); result['rows'][0]['pass'] = False
        rows = self.parse(result)
        self.assertFalse(rows[h.IDS[0]]['pass'])
        self.assertFalse(h.verify_cause('cut-offset', rows[h.IDS[0]]['row']))

if __name__ == '__main__': unittest.main(verbosity=2)
