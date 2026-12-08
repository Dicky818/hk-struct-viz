import { afterEach, describe, expect, it } from 'vitest';
import { useBeamStore } from '../../store/useBeamStore';
import { makeWallExample, parseWallProject, useWallStore, wallPayload, wallShareUrl } from '../../store/useWallStore';
import { openRefinementExample } from '../openRefinementExample';
import { readRefinementExample } from '../refinementRoute';

const w0=useWallStore.getState(), b0=useBeamStore.getState();
afterEach(()=>{useWallStore.setState(w0,true);useBeamStore.setState(b0,true);});
describe('Wall state isolation and exchange',()=>{
  it('shares signed inputs, local reinforcement, zero values and physical station together',()=>{
    const initial=makeWallExample(); const s={...initial,inputs:{...initial.inputs,topHkN:-35.7,topNkN:0,includeSelfWeight:false},bars:{verticalDiaMm:16,verticalSpacingMm:185.5},stationM:2.15};
    const url=wallShareUrl(s,'https://example.test/demo/?example=wall-cantilever#old');
    expect(url.startsWith('https://example.test/demo/#state=')).toBe(true);
    const raw=JSON.parse(decodeURIComponent(atob(url.split('#state=')[1])));expect(parseWallProject(raw)).toEqual(s);
    useWallStore.getState().importProject(raw);expect(useWallStore.getState()).toMatchObject({...s,error:null});
  });
  it('does not replace malformed fields with a default or zero',()=>{
    const s=makeWallExample(), raw=wallPayload(s);
    for(const altered of [{...raw,element:'slab'},{...raw,inputs:{...s.inputs,topHkN:null}},{...raw,inputs:{...s.inputs,includeSelfWeight:'false'}},{...raw,inputs:{...s.inputs,heightM:10000}},{...raw,bars:{...raw.bars,verticalDiaMm:9}},{...raw,stationM:6.01}]) expect(parseWallProject(altered)).toBeNull();
    useWallStore.getState().importProject({...raw,bars:null});expect(useWallStore.getState().error).toBeTruthy();useWallStore.getState().reset();expect(useWallStore.getState().error).toBeNull();
  });
  it('opens a fresh worked example and leaves an explicit share untouched',()=>{
    expect(readRefinementExample('?example=wall-cantilever','')).toBe('wall-cantilever');
    useWallStore.getState().update('topHkN',-10);useWallStore.getState().setStation(5);const state=useWallStore.getState();
    openRefinementExample('?example=wall-cantilever','#state=explicit');expect(useWallStore.getState()).toBe(state);
    openRefinementExample('?example=wall-cantilever','');expect(useBeamStore.getState().activeElement).toBe('wall');expect(useBeamStore.getState().inputs).toBe(b0.inputs);expect(useWallStore.getState()).toMatchObject(makeWallExample());
  });
  it('keeps the current cut within a shortened wall without changing the load case',()=>{
    const s=useWallStore.getState();s.setStation(5.9);s.update('heightM',3);expect(useWallStore.getState().stationM).toBe(3);expect(useWallStore.getState().inputs.topHkN).toBe(120);
  });
});
