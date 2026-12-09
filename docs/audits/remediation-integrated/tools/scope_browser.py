#!/usr/bin/env python3
"""Exercise synthetic W2/W5 inputs via actual UI, including A4; not signoff."""
from pathlib import Path
import argparse,json,re
from playwright.sync_api import sync_playwright
from geometry_browser import pdftext,digest

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--base',required=True);ap.add_argument('--repo',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);a=ap.parse_args();a.out.mkdir(parents=True,exist_ok=False);D=a.repo/'docs/audits';w2=D/'remediation-w2';w5=D/'remediation-w5';load=lambda f: json.loads(f.read_text());rows=[]; errs=[]
 def row(id,yes,**detail):rows.append(dict(id=id,ok=bool(yes),**detail));print('PASS' if yes else 'FAIL',id,flush=True)
 def imp(p,obj):p.locator('input[type=file]').set_input_files({'name':'synthetic.hkstruct.json','mimeType':'application/json','buffer':json.dumps(obj).encode()});p.wait_for_timeout(500)
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);ctx=b.new_context(viewport={'width':1440,'height':900});p=ctx.new_page();p.set_default_timeout(6000);p.on('pageerror',lambda e:errs.append(str(e)));p.goto(a.base,wait_until='networkidle')
  ctx.add_init_script("Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async s=>{window.__scopeShare=s}}})");p.reload(wait_until='networkidle');
  try:
   cases=load(w2/'fixtures.json')['cases']; proto=load(w5/'TP08-opening.hkstruct.json')
   for id in ['flat-C40-deep','waffle-C40-deep-one-way','ordinary-one-way-C80']:
    obj=dict(proto,inputs=next(c['inputs'] for c in cases if c['id']==id));imp(p,obj);h=p.locator('[data-testid=slab-shear-reliance-hold]:visible'); held=id!='ordinary-one-way-C80'; modal=p.locator('canvas,svg.cursor-crosshair,[data-testid=transfer-slab-verdict-badge]').count();state=h.count();row(id+'-screen',(state>0 and modal==0) if held else state==0,holds=state,canvasOrOutput=modal)
    if held:
     text=pdftext(p,a.out/(id+'.pdf'));row(id+'-native-A4','D2-SLAB-01' in text and 'NOT ASSESSED' in text and 'Original inputs' in text and 'Global Verdict:' not in text,sha256=digest((a.out/(id+'.pdf')).read_bytes()))
   inputs=next(c['inputs'] for c in load(w5/'expected.json')['cases'] if c['id']=='flexure-1.0000005');imp(p,dict(load(w5/'PF1-valid.hkstruct.json'),inputs=inputs));p.wait_for_selector('[data-testid=pad-footing-workspace]');text=pdftext(p,a.out/'pf-above.pdf');joined=' '.join(text.split());row('pf-above-native-A4',bool(re.search(r'X Flexure.{0,160}FAIL|FAIL.{0,120}X Flexure|X.*?Flexure.{0,90}FAIL',joined,re.I)) and '6.42' in joined and '6.43' in joined,sample='; '.join(l.strip() for l in text.splitlines() if 'FAIL' in l)[:550]);
   multi=dict(proto,inputs=dict(proto['inputs'],openingCount=2,openingWidthXmm=299.999,openingWidthYmm=299.999));imp(p,multi);p.wait_for_selector('[data-testid=transfer-slab-verdict-badge]');text=pdftext(p,a.out/'multi.pdf');norm=' '.join(text.split());row('multiple-openings-native-A4','Declared multiple openings' in norm and ('NOT_ASSESSED' in norm or 'NOT ASSESSED' in norm),sha256=digest((a.out/'multi.pdf').read_bytes()));
   p.get_by_role('button',name=re.compile('分享|Share')).first.click();p.wait_for_function('!!window.__scopeShare');fresh=ctx.new_page();fresh.goto(p.evaluate('window.__scopeShare'),wait_until='networkidle');text=pdftext(fresh,a.out/'multi-fresh-share.pdf');row('multiple-openings-fresh-share','Declared multiple openings' in ' '.join(text.split()),sha256=digest((a.out/'multi-fresh-share.pdf').read_bytes()));fresh.close()
  except Exception as e:row('instrumentation',False,error=str(e))
  row('runtime',not errs,errors=errs);b.close()
 (a.out/'result.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n');return int(not all(r['ok'] for r in rows))
if __name__=='__main__':raise SystemExit(main())
