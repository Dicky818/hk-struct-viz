import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { analyzePadFooting } from '../padFootingSolver';
const frozen=JSON.parse(fs.readFileSync(new URL('../../../docs/audits/remediation-w5/exact-runtime-expected.json',import.meta.url),'utf8'));
describe('W5 supplementary independently sealed machine-exact equality',()=>{
 for(const c of frozen.cases) it(c.kind+' raw === 1',()=>{
  const r=analyzePadFooting(c.inputs);
  const selected=c.kind==='flexure' ? r.uls.flexureX : c.kind==='onewayX' ? r.uls.oneWayShearX : r.uls.oneWayShearY;
  expect(r.blocked).toBe(false);
  expect(selected.utilRatio).toBe(1);
  expect(selected.verdict).toBe(c.expectedVerdict);
 });
});
