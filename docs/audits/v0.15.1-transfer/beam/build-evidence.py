#!/usr/bin/env python3
import json,hashlib
from pathlib import Path
from reference import calc
R=Path(__file__).resolve().parent
actual=json.loads((R/'actual-solver-output.json').read_text())
ref=json.loads((R/'independent-output.json').read_text())
manifest={'release':'v0.15.1','sha':actual['sha'],'role':'Independent checker; not production author','productModified':False,'browserPrint':'parent owned; not exercised here','cases':[]}
diagnostics={}
for name,entry in actual['cases'].items():
 i=entry['inputs'];a=entry['result'];t=a['transferBeam'];r=ref['cases'][name];c=calc(i,z=t['zStmMm'])
 LC_P=a['loadCaseResults'][0]['ulsTrace']['spans'][0]['point_kN']
 diagnostics[name]={
  'independent_prescribed_model':r,
  'conditional_recalculation_at_exact_app_z':c,
  'load_mismatch':{'LC_Pd_kN':LC_P,'STM_Pd_kN':t['Pd_col_kN'],'reaction_sum_kN':sum(a['reactions_kN']),'top_node_vertical_residual_kN':sum(a['reactions_kN'])-t['Pd_col_kN'],'app_tie_minus_strut_horizontal_kN':t['T_tie_kN']-c['T_tie_kN']},
  'strut_governing_error':{'app_side':'L' if t['Cs_left_kN']>=t['Cs_right_kN'] else 'R','correct_side':c['governing_strut_side'],'app_DCR':t['strutUtilRatio'],'correct_DCR':c['strut_DCR'],'understatement_pct':(1-t['strutUtilRatio']/c['strut_DCR'])*100},
  'tie_overstatement_vs_own_equilibrium_pct':(t['T_tie_kN']/c['T_tie_kN']-1)*100,
  'tie_difference_vs_prescribed_model_pct':(t['T_tie_kN']/r['T_tie_kN']-1)*100}
 expected={
  'overallStatus':a['overallStatus'],'transfer_status':t['status'],'regime':t['regime'],
  'Pd_kN':a['Pd_kN'],'LC_Pd_kN':LC_P,
  'R_L_signed_kN':a['reactions_kN'][0],'R_R_signed_kN':a['reactions_kN'][1],
  'Mmax_kNm':a['maxSagging_kNm'],'theta_L_deg':t['thetaLeftDeg'],'theta_R_deg':t['thetaRightDeg'],
  'strut_C_L_kN':t['Cs_left_kN'],'strut_C_R_kN':t['Cs_right_kN'],'T_tie_kN':t['T_tie_kN'],
  'tie_DCR':t['tieUtilRatio'],'strut_DCR':t['strutUtilRatio'],
  'top_bearing_DCR':t['topBearingUtilRatio'],'support_node_DCR':t['supBearingUtilRatio'],
  'mainBarLabel':a['saggingFlexure']['mainBarLabel'],'compBarLabel':a['saggingFlexure']['compBarLabel'],'linkLabel':a['shear']['linkLabel'],
  'traceStatuses':[{'stepId':s['stepId'],'status':s['status'],'value':s['value'],'unit':s['unit']} for s in a['steps'] if s['stepId'].startswith('beam.transfer')]}
 manifest['cases'].append({'id':name,'file':name+'.hkstruct.json','sha256':hashlib.sha256((R/(name+'.hkstruct.json')).read_bytes()).hexdigest(),'changed_fields_from_centre':[k for k in i if i[k]!=actual['cases']['BEAM-centre']['inputs'][k]],'independent_local_tie_DCR':r['tie_DCR'],'independent_local_tie_status':r['tie_status'],'independent_overall_status':'NOT_ASSESSED','expected_actual':expected})
assert manifest['cases'][1]['changed_fields_from_centre']==['pointLoadPosM']
assert ref['cases']['BEAM-below']['tie_DCR']<1<ref['cases']['BEAM-above']['tie_DCR']
(R/'case-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
(R/'discrepancy-evidence.json').write_text(json.dumps(diagnostics,ensure_ascii=False,indent=2)+'\n')
print('4 import cases; independent local tie crossing 0.9999/1.0001; exact app labels recorded; offset differs only position.')
