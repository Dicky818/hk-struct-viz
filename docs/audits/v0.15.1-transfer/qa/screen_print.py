#!/usr/bin/env python3
"""Read-only test of public v0.15.1. Needs python-playwright, Chromium, pdftotext, pdfinfo.
python3 qa/screen_print.py [path/to/case.hkstruct.json ...]; output beside this file (qa/runs).
Schema 2.0 imports and browser re-export must agree; status parity != engineering validity.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import argparse,json,re,shutil,subprocess,hashlib,sys
from urllib.parse import urlsplit
ROOT=Path(__file__).resolve().parent.parent
RUN=ROOT/'qa'/'runs'; RUN.mkdir(parents=True,exist_ok=True)
URL='https://dicky818.github.io/hk-struct-viz/'
def output(path, data): path.write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n')
def short(x):return re.sub(r'\s+',' ',x).strip()
def test(browser,case,version):
 inp=json.loads(case.read_text());element=inp['element']; name=case.name.removesuffix('.hkstruct.json'); caseOut=RUN/name;caseOut.mkdir(exist_ok=True)
 context=browser.new_context(viewport={'width':1440,'height':900},ignore_https_errors=False,accept_downloads=True)
 errors=[];page=context.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.set_default_timeout(14000)
 try:
  r=page.goto(URL,wait_until='domcontentloaded',timeout=60000);assert r and r.ok
  expect(page.get_by_role('button',name=re.compile(r'v0\.15\.1\b')).first).to_be_visible();page.locator('input[type=file]').set_input_files(str(case))
  banner=page.get_by_test_id('transfer-'+element+'-banner');expect(banner).to_be_visible();bannerText=short(banner.inner_text());banner.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})"); box=banner.bounding_box(); page.screenshot(path=str(caseOut/'banner.png'),clip=box,timeout=45000,animations='disabled') if box and box['y']>=0 and box['y']+box['height']<=900 else page.screenshot(path=str(caseOut/'banner.png'),timeout=45000,animations='disabled')
  with page.expect_download() as download:page.get_by_role('button',name=re.compile('匯出|Export')).first.evaluate('e=>e.click()')
  exp=json.loads(Path(download.value.path()).read_text()); delta={k:[inp['inputs'].get(k),exp['inputs'].get(k)] for k in inp['inputs'].keys()|exp['inputs'].keys() if inp['inputs'].get(k)!=exp['inputs'].get(k)}
  assert exp['version']=='0.15.1' and exp['element']==element
  cards=page.locator('[data-step^="'+element+'.transfer"]');assert cards.count()>0
  scr={}
  for card in cards.all():
   sid=card.get_attribute('data-step'); btn=card.locator('button').first
   if btn.get_attribute('aria-expanded')!='true':btn.evaluate('e=>e.click()')
   expect(btn).to_have_attribute('aria-expanded','true');tex=card.locator('annotation[encoding="application/x-tex"]').all_text_contents();assert len(tex)>=2
   scr[sid]={'screen':tex,'label':short(btn.inner_text()),'workings':card.locator('[data-working]').evaluate_all('(xs)=>xs.map(s=>s.getAttribute("data-working"))')}
  # No print CSS emulation before this PDF: exercise actual Chromium print lifecycle.
  pdf=caseOut/'app-a4.pdf';page.pdf(path=str(pdf),format='A4',print_background=True)
  text=subprocess.check_output(['pdftotext','-raw',str(pdf),'-']).decode();(caseOut/'app-a4.txt').write_text(text); text1=short(text)
  ver=re.search(r'Version:\s*v0\.15\.1\s*\(([^)]+)\)',text1);stat=re.search(r'Status:\s*(PASS|WARN|FAIL)',text1);assert ver and stat and 'Disclaimer' in text and not re.search(r'\b(?:NaN|Infinity)\b',text)
  assert '7377333' in ver[1], ('unexpected deployed build SHA',ver[1]);
  page.emulate_media(media='print'); sheet=page.locator('section').filter(has=page.get_by_role('heading',name=re.compile('Reinforced Concrete '+element.title()+' Design Calculation Sheet'),include_hidden=True)).first;expect(sheet).to_be_visible()
  # Each print group is associated with the exact main step row until the next step row.
  for sid,v in scr.items():
   row=sheet.locator('[data-print-step="'+sid+'"]'); assert row.count()==1
   v['paper']=row.evaluate('''x=>{const a=[];for(let e=x;e;e=e.nextElementSibling){if(e!==x&&e.hasAttribute('data-print-step'))break;a.push(...[...e.querySelectorAll('annotation[encoding="application/x-tex"]')].map(q=>q.textContent));}return a}''');v['missingFromPaper']=[t for t in v['screen'] if t not in v['paper']];v['paperHeading']=short(row.locator('td').first.locator('div.font-bold').first.inner_text())
   v['stepStatus']=re.findall(r'\[(PASS|WARN|FAIL|INFO)\]',v['paperHeading'])[-1]
  page.emulate_media(media='null');pages=int(re.search(r'Pages:\s*(\d+)',subprocess.check_output(['pdfinfo',str(pdf)]).decode())[1]); assert pages>=1
  out={'case':name,'source':URL,'sha':ver[1],'chromium':version,'element':element,'banner':bannerText,'overallOnA4':stat[1],'nativePdfPages':pages,'nativePdfSHA256':hashlib.sha256(pdf.read_bytes()).hexdigest(),'roundtripDelta':delta,'steps':scr,'runtimeErrors':errors};output(caseOut/'screen-print.json',out); print(name,bannerText, 'A4='+stat[1], 'pages='+str(pages), 'roundtrip diff='+str(list(delta)),'missingTex='+str([sid for sid,v in scr.items() if v['missingFromPaper']]), flush=True)
  assert not errors
 finally:context.close()
if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('case',type=Path,nargs='*');args=ap.parse_args();cases=sorted(args.case or [*[q for q in ROOT.glob('beam/**/*.hkstruct.json') if not q.name.startswith('BEAM-threshold-')],*ROOT.glob('plate/**/*.hkstruct.json'),*ROOT.glob('envelope/**/*.hkstruct.json'),*ROOT.glob('small-moment/**/*.hkstruct.json'),*ROOT.glob('micro/**/*.hkstruct.json')]); assert cases
 with sync_playwright() as pw:
  b=pw.chromium.launch(headless=True,executable_path=shutil.which('chromium') or None,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']);
  try:
   for case in cases:test(b,case,b.version)
  finally:b.close()
