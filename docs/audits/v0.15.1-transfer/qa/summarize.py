#!/usr/bin/env python3
from pathlib import Path
import json,re
D=Path(__file__).resolve().parent;root=D.parent
J=lambda p:json.loads(p.read_text());B=J(root/'beam'/'independent-output.json')['cases'];BA=J(root/'beam'/'actual-solver-output.json')['cases'];P=J(root/'plate'/'oracle-results.json');E=J(root/'envelope'/'expected.json');EA=J(root/'envelope'/'actual.json');rows=[]
for f in sorted((D/'runs').glob('*/screen-print.json')):
 d=f.parent;x=J(f);k=x['case'];text=re.sub(r'\s+',' ',(d/'app-a4.txt').read_text().replace('\u200b',''));el=x['element'];assert not x['roundtripDelta'] and not x['runtimeErrors'] and all(not s['missingFromPaper'] for s in x['steps'].values());
 if k.startswith('TB-STRICT'):
  t=J(root/'micro'/'strict.json')[k];whole=t['overall'];sid='beam.transfer.stm_tie_web';v=x['steps'][sid];assert v['stepStatus']==t['local']; assert re.search(r'6\.9\.3\.5\)\s*—\s*\['+t['local']+r'\]',text.replace('）',')')),(k,'native PDF tie verdict');metric='拉桿局部判定 → 整體';direct=f"DCR={t['ratio']:.7f}：{t['engLocal']}";app=paper=t['local']+' → '+whole
 elif el=='beam':
  if k in B: oracle=B[k]['top_bearing_MPa'];act=BA[k]['result']['transferBeam']['sigmaNodeTopCCC_MPa'];whole=BA[k]['result']['overallStatus'];metric='上柱承壓 σ_top (MPa)';
  else:oracle=E['LC-B']['stress_MPa'];act=EA[k.rsplit('-',1)[1]]['topBearingMPa'];whole=EA[k.rsplit('-',1)[1]]['overall'];metric='LC-B 上柱承壓 σ_top (MPa)';
  rg=re.search(r'b,top\s+([\d.]+)\s*≤',text);assert rg,(k,'native PDF value');paper=rg[1];assert float(paper)==float(f'{act:.2f}') and (f'{act:.2f}/' in x['banner']);direct=f'{oracle:.4f}';app=f'{act:.2f}'
 elif k=='TP-M800':
  t=J(root/'small-moment'/'actual.json');o=J(root/'small-moment'/'expected.json');whole=t['overall']; rg=re.search(r'Lower:\s*v\s*=\s*0\s+([\d.]+)',text);assert rg;paper=rg[1];app=f"{t['lower']['v0FaceMPa']:.2f}";direct=f"{o['v']:.4f}";metric='下柱面，800 kN·m (MPa)';assert app==paper and any(app in a for a in x['steps']['slab.transfer.dual_punching']['screen']);
 else:
  t=J(root/'plate'/(k+'.solver.json'))['result'];whole=t['overallStatus'];s=t['transferSlab'];o=P[k];rg=re.search(r'Upper:\s*v\s*=\s*0\s+([\d.]+),\s*v\s*=\s*1\s+([\d.]+).*?Lower:\s*v\s*=\s*0\s+([\d.]+),\s*v\s*=\s*1\s+([\d.]+)',text);assert rg,(k,'native PDF upper/lower values');p0,p1,q0,q1=rg.groups();u=s['upperPunching'];l=s['lowerPunching'];assert [float(n) for n in (p0,p1,q0,q1)]==[float(f'{z:.2f}') for z in (u['v0FaceMPa'],u['v1MPa'],l['v0FaceMPa'],l['v1MPa'])]; assert f'v₁={p1}' in x['banner'] and f'v₁={q1}' in x['banner'];
  if o['exactMoment']:
   direct=f"{o['exactMoment']['vFace']:.4f}";metric='下柱面，計入輸入彎矩 (MPa)'; app=f"{l['v0FaceMPa']:.2f}";paper=q0
  elif o['scenario'].get('isolated'):direct='上、下受力區相交／支承須確認，不出獨立整體判定';metric='上／下首圈 v₁ (MPa)';app=paper=p1+' / '+q1
  else:
   metric='上／下首圈 v₁ (MPa)';direct=f"{o['upper']['v1']:.4f} / {o['lower']['v1']:.4f}"; app=paper=p1+' / '+q1
   if o['opening']:direct=f"{o['upper']['v1']:.4f} / 見板算例孔洞投影";
 assert whole==x['overallOnA4']; rows.append([k,metric,direct,app,paper,whole,x['nativePdfPages'],len(x['steps'])]);
lines=['# 正式站畫面及原生 A4 對照 · Case-by-case','',f'共 {len(rows)} 份 JSON。逐例匯入正式站、再匯出核對所有輸入欄位，取得原生 Chromium A4，由 `pdftotext -raw` 獨立讀出表中數字及整體狀態。每個案例均以 PDF 頁首 `v0.15.1 (7377333)` 確認版本。共 {sum(r[-1] for r in rows)} 個轉換專項卡逐式對應同一個列印步驟及其 working groups。原生 PDF 的專項數字再比對求解器，而不是僅檢查有否一張 A4。','', '「手算」按各章列出的特定荷載面積、邊界及有效高度；只與同定義值比較。表中標明欄位是其中一個核對點，不能取代完整手算。最後的 PASS/FAIL 是**未修正軟件**的整體判定。原始 A4 只作錯誤證據，不可用作工程設計。','', '| 案例（點擊看原始 PDF） | 核對值 | 獨立手算 | App 畫面¹ | A4 原生文字 | A4 總判定 | 頁數 |','|---|---|---|---:|---:|---|---:|'];
for k,m,o,a,p,s,n,_ in rows:lines.append(f'| [{k}](runs/{k}/app-a4.pdf) | {m} | {o} | {a} | {p} | {s} | {n} |')
lines+=['','¹ 梁柱底及板首圈可見於專項橫幅；TP07 及 TP-M800 下柱面於雙沖切詳算卡。逐卡未取整求解器存檔、畫面及列印 TeX 的紀錄在各 `runs/<案例>/screen-print.json`。數字相同只表示同一結果傳到兩個介面。',''];(D/'parity.md').write_text('\n'.join(lines));print('PDF localization and exact case identity:',len(rows),'cases,',sum(r[-1] for r in rows),'transfer step groups')
