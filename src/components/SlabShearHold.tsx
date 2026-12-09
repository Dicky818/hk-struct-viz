import type { SlabInputs } from '../types/slab';
import { SLAB_SHEAR_HOLD_EN, SLAB_SHEAR_HOLD_ZH } from '../engine/slabShearReliance';

export function SlabShearHoldNotice() {
  return <div role="alert" data-testid="slab-shear-reliance-hold" className="rounded-lg border-2 border-amber-500 bg-amber-950/30 p-3 text-sm text-amber-100 print:bg-white print:text-black print:border-black break-inside-avoid">
    <p className="font-bold">NOT ASSESSED · 未評估</p>
    <p className="mt-2">{SLAB_SHEAR_HOLD_ZH}</p>
    <p className="mt-2">{SLAB_SHEAR_HOLD_EN}</p>
  </div>;
}

/** Always mounted for native Ctrl+P: no result table, link schedule or 3D.
 * Raw user input is preserved, explicitly labelled unverified, never silently
 * repaired. The ordinary one-way and transfer print layouts are untouched.
 */
export function SlabShearHoldPrint({ inputs, version, sha }: { inputs: SlabInputs; version: string; sha: string }) {
  return <section data-testid="slab-shear-hold-print" className="hidden print:block p-6 bg-white text-black text-xs">
    <h1 className="text-base font-bold">HKStructViz — 樓板工程依賴封鎖 / Slab engineering reliance hold</h1>
    <p>Version: {version} ({sha}) · Status: NOT ASSESSED · D2-SLAB-01</p>
    <SlabShearHoldNotice />
    <h2 className="mt-3 font-bold">原輸入（未驗證） / Original inputs (unverified)</h2>
    <pre className="mt-2 whitespace-pre-wrap break-words text-[10px]">{JSON.stringify(inputs, null, 2)}</pre>
  </section>;
}
