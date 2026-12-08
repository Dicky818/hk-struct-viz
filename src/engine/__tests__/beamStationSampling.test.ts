import { describe, expect, it } from 'vitest';
import { sampleBeamStations } from '../beamStationSampling';
const rows = [{ x: 0, v: 0 }, { x: 1, v: 10 }, { x: 1, v: 30 }, { x: 5, v: 38 }];
const get = (r: { v: number }) => r.v;
describe('Beam 3D sampling uses the physical station abscissa', () => {
  it('interpolates a field before and after a jump using separate one-sided ordinates', () => {
    expect(sampleBeamStations(rows, 0.5, get)).toBe(5);
    expect(sampleBeamStations(rows, 1, get)).toBe(30);
    expect(sampleBeamStations(rows, 3, get)).toBe(34);
  });
  it('preserves both boundaries and handles empty data', () => {
    expect(sampleBeamStations(rows, -1, get)).toBe(0);
    expect(sampleBeamStations(rows, 9, get)).toBe(38);
    expect(sampleBeamStations<{x:number,v:number}>([], 3, get)).toBe(0);
  });
});
