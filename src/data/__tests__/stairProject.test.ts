import { afterEach, describe, expect, it } from 'vitest';
import fixed from '../stair070.json';
import { makeStairExample, parseStairProject, stairPayload, stairShareUrl, useStairStore } from '../../store/useStairStore';
import { openRefinementExample } from '../openRefinementExample';
import { auditReportUrl, readRefinementExample } from '../refinementRoute';
import { useBeamStore } from '../../store/useBeamStore';

const before = useStairStore.getState(), beam = useBeamStore.getState();
afterEach(() => {useStairStore.setState(before,true);useBeamStore.setState(beam,true);});

describe('Staircase v0.7.0: project identity, signed station and transfer', () => {
  it('round trips the entire public example and strips unrelated fields', () => {
    const s=makeStairExample();expect(stairPayload(s)).toEqual(fixed);
    expect(parseStairProject({...fixed,inputs:{...fixed.inputs,unknown:10}})).toEqual(s);
    expect(parseStairProject({...fixed,stationRatio:0})).toMatchObject({stationRatio:0});
    expect(parseStairProject({...fixed,stationRatio:1})).toMatchObject({stationRatio:1});
  });
  it('does not accept missing inputs, NaN, an unsupported bar/grade, invalid geometry or a non-numeric cut', () => {
    expect(parseStairProject({...fixed,element:'wall'})).toBeNull();
    const {goingMm:_, ...incomplete}=fixed.inputs;
    for(const i of [incomplete, {...fixed.inputs,steps:12.5},{...fixed.inputs,waistMm:NaN},{...fixed.inputs,steps:2,goingMm:150,supportLeftMm:1500,supportRightMm:1500},{...fixed.inputs,coverMm:95,waistMm:80},{...fixed.inputs,fcu:38},{...fixed.inputs,barDiaMm:14},{...fixed.inputs,includeSelfWeight:1},{...fixed.inputs,imposedKPa:-1}]){
      expect(parseStairProject({...fixed,inputs:i})).toBeNull();
    }
    for(const r of ['0.25',-0.2,1.2,Infinity]) expect(parseStairProject({...fixed,stationRatio:r})).toBeNull();
  });
  it('shares the true, edited cut, loads a fixed example without mutation and gives #state priority', () => {
    useStairStore.getState().setStationRatio(.75);
    const url=new URL(stairShareUrl(useStairStore.getState(),'https://example.test/stairs/?example=stair-flight#old'));
    const decoded=JSON.parse(decodeURIComponent(atob(url.hash.slice(7))));
    expect(url.search).toBe('');expect(decoded.stationRatio).toBe(.75);
    expect(readRefinementExample('?example=stair-flight',url.hash)).toBeNull();
    openRefinementExample('?example=stair-flight',url.hash);expect(useStairStore.getState().stationRatio).toBe(.75);
    openRefinementExample('?example=stair-flight','');expect(useBeamStore.getState().activeElement).toBe('staircase');
    expect(stairPayload(useStairStore.getState())).toEqual(fixed);expect(useStairStore.getState().inputs).not.toBe(fixed.inputs);
    expect(auditReportUrl('staircase')).toMatch(/v0\.7\.0\/staircase\.md$/);
  });
  it('blocks stale values after invalid import until a valid import or explicit reset', () => {
    useStairStore.getState().importProject({...fixed,inputs:{}});expect(useStairStore.getState().error).toBeTruthy();
    useStairStore.getState().setStationRatio(.9);expect(useStairStore.getState().stationRatio).toBe(before.stationRatio);
    useStairStore.getState().importProject({...fixed,stationRatio:.9});expect(useStairStore.getState()).toMatchObject({stationRatio:.9,error:null});
    useStairStore.getState().reset();expect(stairPayload(useStairStore.getState())).toEqual(fixed);
  });
});
