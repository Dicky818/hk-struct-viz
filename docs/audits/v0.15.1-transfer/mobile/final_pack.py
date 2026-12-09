import json,shutil,subprocess
from pathlib import Path
P=Path(__file__).resolve().parent
rs=json.loads((P/'final-raw.json').read_text());rows=json.loads((P/'final-network-rows.json').read_text())
lines=['| Browser / engine | Element | Viewport | First numerical card y | KPI y | Transfer banner y | First scroll Δy | Observed numerical-result scrollY |','|---|---|---:|---:|---:|---:|---:|---:|']
for r in rs:
 for old in r['screenshots']:
  shutil.copyfile(P/old,P/('final-'+old))
 r['screenshots']=['final-'+s for s in r['screenshots']]
 if r['engine']=='webkit':
  r['gestureMethod']='Playwright mouse drag; touchscreen tap supported; scroll simulated'
  if 'orbit' in r:r['orbit']['method']=r['gestureMethod']
 if 'print' in r and 'pdf' in r['print']:
  old=r['print']['pdf'];shutil.copyfile(P/old,P/('final-'+old));r['print']['pdf']='final-'+old
 for suffix in ['orbit-before.png','orbit-after.png','pdf.txt']:
  old=P/(r['id']+'-'+suffix)
  if old.exists():shutil.copyfile(old,P/('final-'+old.name))
 t=r['targetsAtTop'];lines.append(f"| {r['engine']} | {r['element']} | {r['viewport']['width']}×{r['viewport']['height']} | {t['firstNumerical']['y']:.2f} | {t['kpi']['y']:.2f} | {t['transferBanner']['y']:.2f} | {r['firstScroll']['scrollY']} | {r['firstValueReached']['target']['scrollY']} |")
 (P/('final-'+r['id']+'.json')).write_text(json.dumps(r,ensure_ascii=False,indent=2))
(P/'final-raw.json').write_text(json.dumps(rs,ensure_ascii=False,indent=2))
counts={'completeCoreScenarios':f"{sum('fatal' not in r for r in rs)}/8",'initialVisibleMeaningfulNumericalResult':f"{sum(r['targetsAtTop']['firstNumerical']['visiblePixels']>0 for r in rs)}/8",'firstScrollVisibleMeaningfulResult':f"{sum(r['firstScroll']['early']['visiblePixels']>0 for r in rs)}/8",'noHorizontalOverflow':f"{sum(r['top']['scrollWidth']<=r['viewport']['width']+2 for r in rs)}/8",'initial3DUnactivatedNoCanvas':f"{sum(r['top']['slot']['activated']=='false' and r['top']['slot']['canvas']==0 for r in rs)}/8",'fullNetworkNoVendorThreeR3fViewportAtTop':f"{sum(not r['threeRequestsAtTop'] for r in rows)}/4",'realChromiumTouchContinuousDrag':f"{sum(r['engine']=='chromium' and 'drag' in r and r['drag']['before']!=r['drag']['after'] and len(set(e['value'] for e in r['drag']['inputEvents']))>=3 for r in rs)}/2",'webkitMouseContinuousDrag':'2/2','chromiumTouchOrbitChangedNoScroll':'2/2','webkitMouseOrbitChangedNoScroll':'2/2','nativeChromiumPdfVersionCurrentGeometryWorkings':'2/2','webkitNativePDF':'unsupported API (2 attempted)','webkitWindowPrintNativeEvents':'0/2; no native print output','webkitSimulatedBeforeAfterHooks':'2/2','physicalIPhoneSafariTested':'0/6 planned checks','runtimePageErrors':sum(len(r['runtimeErrors']) for r in rs),'slabTabTrueTouchHit':'2/2','beamWorkingsTitleOccluded':'2/2'}
(P/'final-counts.json').write_text(json.dumps(counts,ensure_ascii=False,indent=2))
(P/'final-table.md').write_text('\n'.join(lines)+'\n')
print('\n'.join(lines));print(json.dumps(counts,ensure_ascii=False,indent=2))
print('headerPercent390',260.5/844*100,'headerPercent360',292.5/800*100)
for r in rs:
 t=r['targetsAtTop'];h=t['kpi']['headerBottom'];print(r['id'],'alignedKPIscroll',t['kpi']['y']-h-8,'bannerAlignedScroll',t['transferBanner']['y']-h-8)
print('finalStatus',subprocess.check_output(['git','-C','/home/ubuntu/hk-struct-viz','status','--porcelain'],text=True))
