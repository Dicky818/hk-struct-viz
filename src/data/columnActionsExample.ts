import type { ColumnInputs } from '../types/structural';
import { HK_COLUMN_PRESETS } from '../engine/columnSolver';

/** Already-factored demand example; not a capacity/whole-column certification. */
export function makeColumnActionsExample(): ColumnInputs {
  const base = HK_COLUMN_PRESETS.residential_rect.inputs;
  return {
    ...base, shape: 'rectangular', widthMm: 400, depthMm: 600,
    fcu: 40, nx: 3, ny: 4, mainBarDia: 25, useEnlargedCorners: false,
    ductilityMode: false, linkSpacingCritMm: 100, linkSpacingGenMm: 100,
    activeLoadCaseId: 'LC-A',
    loadCases: [
      {
        id: 'LC-A', name: '合力示例 / Resultant example', enabled: true,
        N_kN: 1000, MxTop_kNm: -90, MxBot_kNm: 12, MyTop_kNm: 18, MyBot_kNm: 95,
        Vx_kN: 20, Vy_kN: 30,
        sameSectionShear: {
          enabled: true, verified: true, sectionId: 'S1', sectionLabel: '教學合力截面，非現場認證 / Teaching example, not site certified',
          N_kN: 1000, Mx_kNm: -56, My_kNm: 62, Vx_kN: 20, Vy_kN: 30,
        },
      },
      {
        id: 'LC-B', name: '另一獨立組合 / Independent second case', enabled: true,
        N_kN: 1600, MxTop_kNm: 150, MxBot_kNm: -80, MyTop_kNm: -90, MyBot_kNm: 45,
        Vx_kN: 35, Vy_kN: 50,
        sameSectionShear: {
          enabled: true, verified: true, sectionId: 'S2', sectionLabel: '另一截面 / Second station',
          N_kN: 1600, Mx_kNm: 110, My_kNm: -75, Vx_kN: -35, Vy_kN: 50,
        },
      },
    ],
  };
}
