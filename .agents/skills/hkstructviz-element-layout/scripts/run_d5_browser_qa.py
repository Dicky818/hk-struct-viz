#!/usr/bin/env python3
"""CI D5 technical rehearsal. Builds an exact separate product SHA in a temp copy.
Use --qa QA_TREE --product PRODUCT_REPO --product-sha SHA --out NEW_DIR.
Add --station-only for the same formal station() used by the full matrix; optionally --base URL.
D1 UI-version strings are narrowly rebound with exact reversal and AST evidence.
python3 .agents/skills/hkstructviz-element-layout/scripts/run_d5_browser_qa.py --root . --expected-sha $(git rev-parse HEAD) --out docs/audits/phase-1-d5/rehearsal --port 4295
Requires Node/npm, candidate node_modules, Python Playwright, Chromium, WebKit,
Pillow and pdftotext. Exit 0 ONLY if every frozen automated row passes and no exceptions;
manual iPhone remains an explicit hold and makes the signed gate unavailable.
"""
import argparse, ast, hashlib, io, json, os, platform, re, shutil, signal, socket
import subprocess, sys, tarfile, tempfile, time, traceback, urllib.request
import unicodedata
from pathlib import Path
from collections import Counter
from playwright.sync_api import sync_playwright
from PIL import Image

MOBILES = [('chromium',360,800),('chromium',390,844),('webkit',360,800),('webkit',390,844)]
CASES = [('beam-preset','beam'),('slab-preset','slab'),('TB-ENV-AB','beam'),('TP-M800','slab'),('TP04-corner','slab'),('TP08-opening','slab')]
MOBILE_RULES = {
 'header':'Unscrolled sticky header <=110 px',
 'summary':'Entire summary and all displayed units below header and within first viewport',
 'overflow':'Exactly zero page horizontal overflow',
 'targets':'Every header/summary action has width AND height >=44 px',
 'jump-inputs':'Touch Inputs target heading below sticky header and in viewport',
 'jump-results':'Touch Results target heading below sticky header and in viewport',
 'jump-workings':'Touch Workings heading below sticky header and in viewport',
 'share':'Genuine app-produced share URL survives all touch jumps, fresh reopen and input export equality',
 'initial-renderer':'Fresh first viewport has zero canvas and no Three/R3F network requests',
 'activation':'Activate actual 3D: successful renderer requests and nonblank canvas',
}
DESKTOP_RULES = {
 'D5-AST':'Original D1 assert_ok call AST list unchanged',
 'D5-TARGET':'Owned isolated production preview serves SHA-tagged fingerprint and exact built index',
 'D5-BUDGET':'Existing startup closure budget script passes <800000 raw / <260000 gzip',
 'D5-DESKTOP-CONSOLE':'Zero desktop unexpected console/page errors',
 'D5-STATION-3D':'Nonmidspan x=1.50m cut label and centered world placement evidence',
 'D5-STATION-CURSORS':'BMD/SFD/AFD cursor lines all at physical x=1.50m',
 'D5-STATION-VALUES':'Independent simple UDL fixture M=+33.75 kNm V=+15 kN N=+100 kN at x=1.5m',
 'D5-STATION-UNITS':'Selected same-case M/V/N all carry explicit matching units',
 'D5-STATION-REVERSE':'3D picking changes same station in SVG (bidirectional)',
 'D5-STATION-EVIDENCE':'Available independent mechanics evidence is recorded with input SHA and tolerances',
}
def freeze():
    rows=[dict(id=k,device='desktop-chromium-1440x900',predicate=v) for k,v in DESKTOP_RULES.items()]
    for case,el in CASES:
        for key,pred in [('roundtrip','Edit depth +100mm -> recalculate -> actual Export download -> fresh reopen/import -> exact inputs and engineering text'),('status','Native A4 bound status and local/global scope agree with screen'),('row','Specified engineering row is bound in screen, print DOM and extracted PDF; case/value/unit parity')]:
            rows.append(dict(id=f'D5-{case}-{key}',device='desktop-chromium-1440x900',predicate=pred))
    for el in ['beam','slab']:
        for key in ['screen','print']:
            rows.append(dict(id=f'D5-INVALID-{el}-{key}',device='desktop-chromium-1440x900',predicate='Invalid imported geometry clears previous capacity verdicts, diagrams/canvas and actions on '+key))
    for engine,w,h in MOBILES:
        dev=f'{engine}-{w}x{h}'
        for el in ['beam','slab']:
            for key,pred in MOBILE_RULES.items():
                rows.append(dict(id=f'D5-{dev}-{el}-{key}',device=dev,predicate=pred))
        rows.append(dict(id=f'D5-{dev}-console',device=dev,predicate='Zero unexpected console/page errors across fresh Beam/Slab sessions'))
    rows.append(dict(id='D5-IPHONE-SAFARI',device='physical-iPhone-Safari',predicate='Named physical-device signoff; Linux WebKit cannot substitute',manual=True))
    return dict(schemaVersion=1,kind='technical-rehearsal-not-signed-gate',originalD1Denominator=44,additionalDenominator=len(rows),deviceDenominators=dict(Counter(r['device'] for r in rows)),rows=rows)

def sha(data): return hashlib.sha256(data).hexdigest()
def utc(): return time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime())
def dump(path,obj): path.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n')
def norm(s): return re.sub(r'[\s\u200b\u200c\u200d]+','',unicodedata.normalize('NFKC',s)).replace('−','-')
def calls(text): return [ast.dump(n,include_attributes=False) for n in ast.walk(ast.parse(text)) if isinstance(n,ast.Call) and isinstance(n.func,ast.Name) and n.func.id=='assert_ok']
def run(cmd,**kw): return subprocess.check_output(cmd,text=True,stderr=subprocess.STDOUT,**kw)

class QA:
    def __init__(self,out,base,fixtures,matrix):
        self.out,self.base,self.fixtures,self.matrix=out,base,fixtures,matrix
        self.results={r['id']:dict(r,status='NOT_EXECUTED',classification='not-executed',detail='Not reached') for r in matrix['rows']}
        self.exceptions=[]; self.errors=[]; self.browser_versions={}
    def record(self,id,cond,detail,classification='product-failure'):
        self.results[id].update(status='PASS' if cond else 'FAIL',classification='automated-pass' if cond else classification,detail=detail)
        print(f'[{self.results[id]["status"]}] {id}',flush=True)
    def attempt(self,id,fn):
        try:
            result=fn(); self.record(id,*result)
        except Exception as e:
            self.results[id].update(status='ERROR',classification='instrumentation-limitation',detail=f'{type(e).__name__}: {e}')
            self.exceptions.append(dict(id=id,error=f'{type(e).__name__}: {e}'))
            print(f'[ERROR] {id}: {e}',flush=True)
    def setup(self,browser,w,h,touch=False,mobile=False):
        ctx=browser.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=mobile,accept_downloads=True)
        # Capture the app's own clipboard output. No URL is synthesized or injected.
        ctx.add_init_script("Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.__qaShared=text}}})")
        page=ctx.new_page(); page.set_default_timeout(10000)
        errs=[]; requests=[]; responses=[]
        page.on('console',lambda m: errs.append({'kind':'console','text':m.text}) if m.type=='error' else None)
        page.on('pageerror',lambda e: errs.append({'kind':'pageerror','text':str(e)}))
        page.on('request',lambda r: requests.append(r.url))
        page.on('response',lambda r: responses.append({'url':r.url,'status':r.status}))
        return ctx,page,errs,requests,responses
    def goto(self,page):
        page.goto(self.base,wait_until='networkidle'); page.wait_for_selector('[data-testid$="-workspace"]')
        page.locator('nav button',has_text='Beam').first.click()
        page.wait_for_selector('[data-testid="beam-workspace"]')
    def load(self,page,case,el):
        if case.endswith('preset'):
            if el=='slab': page.locator('nav button',has_text='Slab').first.click()
            page.locator('button',has_text='轉換梁' if el=='beam' else '轉換板').first.click()
        else: page.locator('input[type="file"]').set_input_files(str(self.fixtures/f'{case}.hkstruct.json'))
        page.wait_for_selector(f'[data-testid="transfer-{el}-verdict-badge"]'); page.wait_for_timeout(350)
    def export(self,page,name):
        with page.expect_download() as info: page.get_by_role('button',name='匯出 Export',exact=True).click()
        path=self.out/'saved'/f'{name}.hkstruct.json'; path.parent.mkdir(exist_ok=True)
        info.value.save_as(path); return json.loads(path.read_text()),path
    def stepid(self,el): return 'beam.transfer.stm_strut_nodes' if el=='beam' else 'slab.transfer.dual_punching'
    def screen(self,page,el):
        scope=page.locator('[id="trace-'+el+'.transfer.scope_gate"]')
        if scope.locator('button').first.get_attribute('aria-expanded')!='true': scope.locator('button').first.click()
        scope_text=scope.inner_text()
        row=page.locator('[id="trace-'+self.stepid(el)+'"]')
        if row.locator('button').first.get_attribute('aria-expanded')!='true': row.locator('button').first.click()
        return {'badge':page.locator(f'[data-testid="transfer-{el}-verdict-badge"]').inner_text(),
                'banner':page.locator(f'[data-testid="transfer-{el}-banner"]').inner_text(),
                'scope':scope_text,'row':row.inner_text()}
    def pdf(self,page,el,name):
        page.emulate_media(media='print'); page.evaluate("window.dispatchEvent(new Event('beforeprint'))")
        page.wait_for_selector(f'[data-testid="{el}-print-status"]')
        status=page.locator(f'[data-testid="{el}-print-status"]').inner_text()
        scope=page.locator(f'[data-testid="transfer-{el}-print-scope"]').inner_text()
        rows=page.locator('[data-print-step]').evaluate_all("es=>es.map(e=>({id:e.getAttribute('data-print-step'),text:e.innerText,title:e.querySelector('.font-bold')?.innerText||''}))")
        row=next(r for r in rows if r['id']==self.stepid(el)); idx=rows.index(row)
        path=self.out/'pdf'/f'{name}.pdf'; path.parent.mkdir(exist_ok=True)
        page.pdf(path=str(path),format='A4',print_background=True)
        text=run(['pdftotext','-layout',str(path),'-']); path.with_suffix('.txt').write_text(text)
        run(['pdftotext','-bbox-layout',str(path),str(path.with_suffix('.bbox.html'))])
        # Bound extracted evidence to this specific calculation row, ending at next row's title.
        nt=norm(text); start=nt.find(norm(row['title'])); end=-1
        if start>=0 and idx+1<len(rows): end=nt.find(norm(rows[idx+1]['title']),start+len(norm(row['title'])))
        block=nt[start:end] if start>=0 and end>start else ''
        page.emulate_media(media='screen'); page.evaluate("window.dispatchEvent(new Event('afterprint'))")
        scope_start=nt.find(norm(scope.splitlines()[0]))
        first_row=nt.find(norm(rows[0]['title']))
        evidence={'status':status,'scope':scope,'printRow':row,'pdfRowBoundStart':start,'pdfRowBoundEnd':end,'pdfBoundRowText':block,'pdfBoundHeader':nt[:scope_start] if scope_start>=0 else '', 'pdfBoundScope':nt[scope_start:first_row] if scope_start>=0 and first_row>scope_start else '', 'pdfSHA256':sha(path.read_bytes())}
        dump(self.out/f'{name}-print-binding.json',evidence)
        return evidence
    def mobile(self,p,engine,w,h):
        browser=(p.chromium.launch(executable_path=CHROMIUM,headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader']) if engine=='chromium' else p.webkit.launch(headless=True))
        self.browser_versions[engine]=browser.version; allerrs=[]; dev=f'{engine}-{w}x{h}'
        for el,case in [('beam','TB-ENV-AB'),('slab','TP-M800')]:
            prefix=f'D5-{dev}-{el}-'; ctx,page,errs,requests,responses=self.setup(browser,w,h,True,engine=='chromium')
            try:
                self.goto(page); self.load(page,case,el)
                page.evaluate('window.scrollTo(0,0)'); page.wait_for_timeout(200)
                initial={'canvas':page.locator('canvas').count(),'rendererRequests':[u for u in requests if re.search(r'vendor-(three|r3f)|Viewport3D',u)],'allRequests':[u.split('/hk-struct-viz/')[-1] for u in requests]}
                self.record(prefix+'initial-renderer',initial['canvas']==0 and not initial['rendererRequests'],initial)
                metrics=page.evaluate("""el=>{
                  const h=document.querySelector('[data-testid="app-sticky-header"]'), s=document.querySelector('[data-testid="'+el+'-mobile-summary"]');
                  const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom,right:r.right}};
                  return {header:rect(h),summary:rect(s),overflow:document.documentElement.scrollWidth-innerWidth,
                    actions:[...h.querySelectorAll('button,a'),...s.querySelectorAll('button,a')].map(e=>({text:e.textContent.trim(),...rect(e)})),
                    units:[...s.querySelectorAll('.font-bold')].filter(e=>/kNm|MPa|mm|kN/.test(e.textContent)).map(e=>({text:e.textContent.trim(),...rect(e)}))};
                }""",el)
                self.record(prefix+'header',metrics['header']['height']<=110,metrics['header'])
                self.record(prefix+'overflow',metrics['overflow']==0,metrics['overflow'])
                self.record(prefix+'targets',bool(metrics['actions']) and all(a['width']>=44 and a['height']>=44 for a in metrics['actions']),metrics['actions'])
                self.record(prefix+'summary',metrics['summary']['y']>=metrics['header']['bottom'] and metrics['summary']['bottom']<=h and bool(metrics['units']) and all(u['y']>=metrics['header']['bottom'] and u['bottom']<=h and u['x']>=0 and u['right']<=w for u in metrics['units']),metrics)
                page.screenshot(path=str(self.out/f'{dev}-{el}-first-screen.png'))
                before,_=self.export(page,dev+'-'+el+'-before-share')
                page.get_by_role('button',name='分享 Share',exact=True).tap(); page.wait_for_function('!!window.__qaShared')
                url=page.evaluate('window.__qaShared'); page.goto(url,wait_until='networkidle'); page.wait_for_selector(f'[data-testid="{el}-mobile-summary"]')
                original_hash=page.evaluate('location.hash'); hashes=[]
                for label,key,target in [('Inputs','jump-inputs',el+'-inputs-pane'),('Results','jump-results',el+'-results-pane'),('Workings','jump-workings','trace-'+self.stepid(el))]:
                    def jump():
                        page.evaluate('window.scrollTo(0,0)'); page.wait_for_timeout(180)
                        page.locator(f'[data-testid="{el}-mobile-summary"]').get_by_role('button',name=re.compile(label)).tap(); page.wait_for_timeout(550)
                        value=page.evaluate("""id=>{const e=document.getElementById(id),r=e.getBoundingClientRect(),h=document.querySelector('[data-testid="app-sticky-header"]').getBoundingClientRect(); const heading=e.querySelector('button,h1,h2,h3')?.getBoundingClientRect();return {top:r.top,headerBottom:h.bottom,viewport:innerHeight,headingTop:heading?.top,headingBottom:heading?.bottom,hash:location.hash}}""",target)
                        hashes.append(value['hash']); return value['top']>=value['headerBottom'] and value['top']<h and value.get('headingTop',-1)>=value['headerBottom'] and value.get('headingBottom',h+1)<=h,value
                    self.attempt(prefix+key,jump)
                # Reopen in a genuinely fresh page and export actual restored store inputs.
                fresh=ctx.new_page(); fresh.set_default_timeout(10000)
                fresh.on('pageerror',lambda e: errs.append({'kind':'pageerror-reopen','text':str(e)}))
                fresh.on('console',lambda m: errs.append({'kind':'console-reopen','text':m.text}) if m.type=='error' else None)
                fresh.goto(url,wait_until='networkidle'); fresh.wait_for_selector(f'[data-testid="{el}-workspace"]')
                after,_=self.export(fresh,dev+'-'+el+'-reopened-share'); fresh.close()
                self.record(prefix+'share','#state=' in url and original_hash.startswith('#state=') and len(hashes)==3 and all(x==original_hash for x in hashes) and before['inputs']==after['inputs'],{'inputSHA256':sha(json.dumps(before['inputs'],sort_keys=True).encode()),'equalInputs':before['inputs']==after['inputs'],'hashPreserved':all(x==original_hash for x in hashes),'hashSHA256':sha(original_hash.encode())})
                def activate():
                    slot=page.locator(f'[data-testid="{el}-viewport-slot"]'); slot.scroll_into_view_if_needed(); page.wait_for_timeout(1200)
                    button=slot.get_by_role('button',name=re.compile('Activate 3D'))
                    if button.count(): button.tap()
                    canvas=slot.locator('canvas'); canvas.wait_for(state='visible',timeout=15000); page.wait_for_timeout(600)
                    png=canvas.screenshot(); (self.out/f'{dev}-{el}-activated-canvas.png').write_bytes(png)
                    colors=len(Image.open(io.BytesIO(png)).convert('RGB').getcolors(1000000) or [])
                    relevant=[{'asset':r['url'].split('/')[-1],'status':r['status']} for r in responses if re.search(r'vendor-(three|r3f)|Viewport3D',r['url'])]
                    dump(self.out/f'{dev}-{el}-network.json',{'firstViewport':initial,'activation':relevant})
                    return canvas.count()>0 and colors>16 and bool(relevant) and all(r['status']==200 for r in relevant),{'canvasColors':colors,'rendererResponses':relevant,'slotActivated':slot.get_attribute('data-activated')}
                self.attempt(prefix+'activation',activate)
            except Exception as e:
                self.exceptions.append({'device':dev,'element':el,'error':f'{type(e).__name__}: {e}'})
                print(f'[SESSION ERROR] {dev} {el} {e}',flush=True)
            finally:
                allerrs.extend(errs); ctx.close()
        self.record(f'D5-{dev}-console',not allerrs,allerrs); browser.close()
    def desktop(self,p):
        browser=p.chromium.launch(executable_path=CHROMIUM,headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader']); self.browser_versions['chromium']=browser.version
        ctx,page,errs,requests,responses=self.setup(browser,1440,900)
        try:
            for case,el in CASES:
                self.goto(page); self.load(page,case,el)
                def roundtrip():
                    before,beforepath=self.export(page,case+'-before-edit')
                    key='depthMm' if el=='beam' else 'thicknessMm'; value=before['inputs'][key]+100
                    label='梁總深 Overall Depth h' if el=='beam' else '轉換板厚度 h (1000–3500)'
                    page.get_by_role('textbox',name=label,exact=True).fill(str(value)); page.get_by_role('textbox',name=label,exact=True).press('Enter'); page.wait_for_timeout(350)
                    edited=self.screen(page,el); saved,path=self.export(page,case+'-edited')
                    self.goto(page); page.locator('input[type="file"]').set_input_files(str(path)); page.wait_for_selector(f'[data-testid="transfer-{el}-verdict-badge"]'); page.wait_for_timeout(350)
                    reopened,_=self.export(page,case+'-reopened'); current=self.screen(page,el)
                    return saved['inputs'][key]==value and saved['inputs']==reopened['inputs'] and current==edited and saved['inputs']!=before['inputs'],{'field':key,'before':before['inputs'][key],'after':saved['inputs'][key],'exactReopenedInputs':saved['inputs']==reopened['inputs'],'engineeringTextEqual':current==edited,'inputSHA256':sha(json.dumps(saved['inputs'],sort_keys=True).encode())}
                self.attempt(f'D5-{case}-roundtrip',roundtrip)
                screen=self.screen(page,el)
                try: printed=self.pdf(page,el,case+'-edited')
                except Exception as e:
                    for key in ['status','row']: self.attempt(f'D5-{case}-{key}',lambda: (_ for _ in ()).throw(e))
                    continue
                def statuscheck():
                    st=norm(screen['scope'])
                    global_status=re.search(r'Globalverdict=(NOT_ASSESSED|BLOCKED|PASS|FAIL|WARN)',st).group(1).replace('_',' ')
                    local=re.search(r'Localchecks=(NOT_ASSESSED|BLOCKED|PASS|FAIL|WARN)',st).group(1).replace('_',' ')
                    return printed['status']=='Status: '+global_status and f'Global Verdict: [{global_status}]' in printed['scope'] and f'Local Checks: [{local}]' in printed['scope'] and norm(printed['status']) in printed['pdfBoundHeader'] and norm(f'Global Verdict: [{global_status}]') in printed['pdfBoundScope'] and norm(f'Local Checks: [{local}]') in printed['pdfBoundScope'],{'screenBadge':screen['badge'],'boundPrintStatus':printed['status'],'boundPrintScope':printed['scope'],'pdfBoundHeader':printed['pdfBoundHeader'],'pdfBoundScope':printed['pdfBoundScope']}
                self.attempt(f'D5-{case}-status',statuscheck)
                def rowcheck():
                    block=printed['pdfBoundRowText']; pr=printed['printRow']['text']; sr=screen['row']
                    # All decimal demand/capacity values in the precise print step must occur in screen step AND bounded PDF step.
                    tokens=sorted(set(re.findall(r'(?<![\w.])\d+\.\d{2,4}(?!\d)',pr)))
                    missing_screen=[x for x in tokens if x not in norm(sr)]; missing_pdf=[x for x in tokens if x not in block]
                    caseok=('LC-B' in norm(pr) and 'LC-B' in block and 'LC-B' in norm(sr)) if case=='TB-ENV-AB' else True
                    if case=='TP-M800': caseok=caseok and '800.0' in block
                    return bool(block) and bool(tokens) and not missing_screen and not missing_pdf and 'MPa' in pr and 'MPa' in block and 'MPa' in sr and caseok,{'stepId':self.stepid(el),'decimals':tokens,'missingScreen':missing_screen,'missingBoundPDF':missing_pdf,'controlCaseRequired':case=='TB-ENV-AB','rowBounds':[printed['pdfRowBoundStart'],printed['pdfRowBoundEnd']]}
                self.attempt(f'D5-{case}-row',rowcheck)
            for el,case in [('beam','TB-ENV-AB'),('slab','TP-M800')]:
                self.goto(page); self.load(page,case,el)
                payload=json.loads((self.fixtures/f'{case}.hkstruct.json').read_text()); payload['inputs']['depthMm' if el=='beam' else 'thicknessMm']=0
                path=self.out/f'invalid-{el}.hkstruct.json'; dump(path,payload)
                page.locator('input[type="file"]').set_input_files(str(path)); page.wait_for_timeout(450)
                alerts=page.get_by_role('alert').all_inner_texts(); stale=page.locator('canvas,svg.cursor-crosshair,[data-testid="transfer-'+el+'-verdict-badge"]').count()
                self.record(f'D5-INVALID-{el}-screen',bool(alerts) and stale==0,{'alerts':alerts,'staleCanvasDiagramVerdictCount':stale,'bodyExcerpt':page.locator('body').inner_text()[:500]})
                def invalidprint():
                    page.emulate_media(media='print'); page.evaluate("window.dispatchEvent(new Event('beforeprint'))")
                    page.pdf(path=str(self.out/'pdf'/f'invalid-{el}.pdf'),format='A4',print_background=True)
                    text=run(['pdftotext',str(self.out/'pdf'/f'invalid-{el}.pdf'),'-']); (self.out/'pdf'/f'invalid-{el}.txt').write_text(text)
                    page.emulate_media(media='screen'); page.evaluate("window.dispatchEvent(new Event('afterprint'))")
                    return ('BLOCKED' in text or 'INVALID' in text) and not re.search(r'Status: (PASS|FAIL|WARN|NOT ASSESSED)',text),{'statusLines':[x for x in text.splitlines() if 'Status:' in x],'blockedOrInvalid':'BLOCKED' in text or 'INVALID' in text}
                self.attempt(f'D5-INVALID-{el}-print',invalidprint)
            self.station(page)
        except Exception as e:
            self.exceptions.append({'device':'desktop','error':f'{type(e).__name__}: {e}'}); traceback.print_exc()
        finally:
            self.record('D5-DESKTOP-CONSOLE',not errs,errs); ctx.close(); browser.close()
    def station(self,page):
        from d5_station_checks import station
        station(self,page)
    def dump_station(self,snapshots):
        dump(self.out/'station-observations.json',snapshots)
    def focused(self,p):
        browser=p.chromium.launch(executable_path=CHROMIUM,headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader'])
        self.browser_versions['chromium']=browser.version
        ctx,page,errs,_,_=self.setup(browser,1440,900)
        try: self.station(page)
        finally:
            self.record('D5-DESKTOP-CONSOLE',not errs,errs)
            ctx.close();browser.close()

CHROMIUM=os.environ.get('D5_CHROMIUM','/usr/bin/chromium')
def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--root','--qa',dest='root',type=Path,required=True,help='QA source tree; never built as product')
    ap.add_argument('--product',type=Path,help='Separate product Git repository (default: QA tree)')
    ap.add_argument('--expected-sha','--product-sha',dest='expected_sha',required=True,help='Exact product commit to archive/build')
    ap.add_argument('--out',type=Path,required=True);ap.add_argument('--port',type=int,default=4295)
    ap.add_argument('--node-modules',type=Path);ap.add_argument('--station-only',action='store_true')
    ap.add_argument('--base',help='Existing preview; focused only, requires SHA-tagged fingerprint')
    args=ap.parse_args()
    root=args.root.resolve(); product_repo=(args.product or root).resolve();out=args.out.resolve();out.mkdir(parents=True,exist_ok=True)
    if any(out.iterdir()):raise SystemExit('Output directory must be empty; preserve earlier runs')
    if args.base and not args.station_only:raise SystemExit('--base is only supported with --station-only')
    candidate=run(['git','-C',str(product_repo),'rev-parse',args.expected_sha+'^{commit}']).strip()
    (out/'runner-source.py').write_bytes(Path(__file__).read_bytes())
    (out/'station-source.py').write_bytes((Path(__file__).parent/'d5_station_checks.py').read_bytes())
    matrix=freeze(); matrix['frozenUTC']=utc(); matrix['candidateSHA']=candidate
    dump(out/'matrix-frozen.json',matrix); matrixhash=sha((out/'matrix-frozen.json').read_bytes())
    print(f'FROZEN original=44 additional={matrix["additionalDenominator"]} devices={matrix["deviceDenominators"]}',flush=True)
    # Freeze independently derived synthetic station fixture before any build/browser execution.
    fixtures=root/'docs/audits/phase-1-d1/browser/fixtures'
    payload=json.loads((fixtures/'TB-ENV-AB.hkstruct.json').read_text()); inputs=payload['inputs']
    inputs.update(supportType='simply-supported',spanCount=1,spanM=6,spanMode='equal',spanLengthsM=[6],leftSupport='pinned',rightSupport='roller',isTransferBeam=False,includeSelfWeight=False,gkExtra=10,qk=0,pointLoadGk=0,pointLoadQk=0,pointLoadPosM=3,axialNk=100,redistributionPct=0,activeLoadCaseId='QA-UDL',loadCases=[dict(id='QA-UDL',name='Independent uniform load fixture',enabled=True,gammaG=1,gammaGMin=1,gammaQ=0,patternMode='all-spans',extraPoint_kN=0,extraUdl_kNm=0,axialScale=1)])
    dump(out/'station.hkstruct.json',payload)
    dump(out/'station-expected.json',{'kind':'independent-mechanics-not-D3-engineering-signoff','inputSHA256':sha((out/'station.hkstruct.json').read_bytes()),'case':'QA-UDL','spanM':6,'stationM':1.5,'M_kNm':33.75,'V_kN':15,'N_kN':100,'formula':'R=wL/2=30kN; M=Rx-wx²/2=33.75kNm; V=R-wx=15kN; compression N=100kN','toleranceRaw':0.0001,'toleranceDisplayed':0.051,'BMDConvention':'positive sagging below tension face; +SVG y down','worldX_m':-1.5,'independentChecker':'not signed'})
    half=json.loads((out/'station.hkstruct.json').read_text())
    half['inputs']['loadCases'].append(dict(id='QA-HALF',name='Half UDL tensile independent control',enabled=True,gammaG=.5,gammaGMin=.5,gammaQ=0,patternMode='all-spans',extraPoint_kN=0,extraUdl_kNm=0,axialScale=-1))
    dump(out/'station-half-control.hkstruct.json',half)
    from d5_station_checks import RAW_TOL, DISPLAY_TOL, WORLD_TOL, SVG_TOL, expected
    dump(out/'station-migration-expected.json',{'kind':'independent first-principles equilibrium, not engineering signoff','stations':[expected(c,x) for c in ['QA-UDL','QA-HALF'] for x in [1.5,4.5]],'rawTolerance':RAW_TOL,'visibleTolerance':DISPLAY_TOL,'worldToleranceM':WORLD_TOL,'svgTolerancePx':SVG_TOL,'controlSHA256':sha((out/'station-half-control.hkstruct.json').read_bytes())})
    if not args.base:
        with socket.socket() as s:s.bind(('127.0.0.1',args.port))
    meta={'kind':'technical rehearsal; not signed D5 gate','harnessSHA256':sha((out/'runner-source.py').read_bytes()),'candidateSHA':candidate,'candidateTree':run(['git','-C',str(product_repo),'rev-parse',candidate+'^{tree}']).strip(),'matrixSHA256':matrixhash,'startedUTC':utc(),'environment':{'python':sys.version.split()[0],'node':run(['node','--version']).strip(),'npm':run(['npm','--version']).strip(),'platform':platform.system()+' '+platform.release(),'playwright':run([sys.executable,'-m','pip','show','playwright']).split('Version: ')[1].splitlines()[0],'chromium':run([CHROMIUM,'--version']).strip(),'webkit':'installed Playwright Linux WebKit; not physical Safari'},'sourceSnapshot':'git archive exact selected product SHA; QA executable source frozen separately; no shared dist writes','fixturesSHA256':{p.name:sha(p.read_bytes()) for p in fixtures.glob('*.json')},'scopeHold':['D3 named independent engineering review not supplied','D4 signed release gate not supplied','Physical iPhone Safari not executed','Known D2 slab engineering restrictions remain; parity is not correctness']}
    qa=QA(out,args.base or f'http://127.0.0.1:{args.port}/hk-struct-viz/',fixtures,matrix); server=None; log=None; d1={}; rc=1
    try:
        with tempfile.TemporaryDirectory(prefix='hksv-d5-') as tmp:
            product=Path(tmp)/'candidate'; product.mkdir(); qa.product=product
            archive=subprocess.check_output(['git','-C',str(product_repo),'archive',candidate]); tarfile.open(fileobj=io.BytesIO(archive)).extractall(product,filter='data')
            modules=(args.node_modules or product_repo/'node_modules').resolve()
            if not (modules/'.bin/vite').exists(): raise RuntimeError('Provide installed candidate dependencies via --node-modules')
            (product/'node_modules').symlink_to(modules,target_is_directory=True)
            meta['dependencyReuse']={'strategy':'read-only existing Node dependency cache symlink','packageLockSHA256':sha((product/'package-lock.json').read_bytes()) if (product/'package-lock.json').exists() else None,'installedLockSHA256':sha((modules/'.package-lock.json').read_bytes()) if (modules/'.package-lock.json').exists() else None}
            if not args.base:
                print('Building isolated committed candidate...',flush=True)
                env=dict(os.environ,VITE_GIT_SHA=candidate)
                build=run(['npm','run','build'],cwd=product,env=env); (out/'build.log').write_text(build.replace(str(product),'<isolated-candidate>'))
                artifacts={str(p.relative_to(product/'dist')):sha(p.read_bytes()) for p in (product/'dist').rglob('*') if p.is_file()}
                dump(out/'production-artifacts-sha256.json',artifacts)
                fingerprint={'candidateSHA':candidate,'artifactsSHA256':sha(json.dumps(artifacts,sort_keys=True).encode()),'matrixSHA256':matrixhash}
                dump(product/'dist/d5-build-fingerprint.json',fingerprint)
                qa.attempt('D5-BUDGET',lambda: (True,json.loads(run(['node','scripts/check_startup_budget.mjs','dist'],cwd=product))))
                log=(out/'preview.log').open('w'); server=subprocess.Popen([str(modules/'.bin/vite'),'preview','--host','127.0.0.1','--port',str(args.port),'--strictPort'],cwd=product,env=env,stdout=log,stderr=subprocess.STDOUT,start_new_session=True)
                for _ in range(100):
                    if server.poll() is not None: raise RuntimeError('Owned preview process exited')
                    try:
                        with urllib.request.urlopen(qa.base,timeout=1) as r: body=r.read()
                        break
                    except OSError: time.sleep(.2)
                else: raise RuntimeError('Owned preview startup timeout')
                served=json.load(urllib.request.urlopen(qa.base+'d5-build-fingerprint.json')); targetok=server.poll() is None and served==fingerprint and body==(product/'dist/index.html').read_bytes()
                meta['preview']={'port':args.port,'ownedPID':server.pid,'ownedProcessGroup':os.getpgid(server.pid),'strictPort':True,'fingerprint':served,'servedIndexSHA256':sha(body),'basePath':'/hk-struct-viz/'}
                qa.record('D5-TARGET',targetok,meta['preview'])
            else:
                served=json.load(urllib.request.urlopen(qa.base+'d5-build-fingerprint.json'))
                if served.get('candidateSHA')!=candidate:raise RuntimeError('Existing preview product SHA fingerprint mismatch')
                meta['preview']={'base':qa.base,'owned':False,'fingerprint':served}
                qa.record('D5-TARGET',True,meta['preview'])
            meta.update(qaSource=str(root),productRepository=str(product_repo),mode='station-only' if args.station_only else 'full',qaGitSHA=run(['git','-C',str(root),'rev-parse','HEAD']).strip(),stationImplementationSHA256=sha((out/'station-source.py').read_bytes()),stationFixtureSHA256=sha((out/'station.hkstruct.json').read_bytes()),stationExpectedSHA256=sha((out/'station-expected.json').read_bytes()))
            if not args.station_only:
                original=(root/'docs/audits/phase-1-d1/browser/original/runner-v0.16.0-exact.py').read_text()
                start=original.index('proc = subprocess.Popen('); end=original.index('results = {',start); code=original[:start]+original[end:]
                for old,new in [('/home/ubuntu/transfer-audit151/envelope/',str(fixtures)+'/'),('/home/ubuntu/transfer-audit151/small-moment/',str(fixtures)+'/'),('/home/ubuntu/transfer-audit151/plate/',str(fixtures)+'/'),('/tmp/v016_',str(out/'pdf')+'/v016_')]: code=code.replace(old,new)
                code=code.replace('    proc.terminate()\n    proc.wait()','    pass  # isolated outer CLI owns server')
                version='v'+json.loads((product/'package.json').read_text())['version']
                before_version=code
                code=code.replace('v0.16.0',version)
                restored=code.replace(version,'v0.16.0')
                if restored!=before_version:raise RuntimeError('D1 version rebinding is not reversible')
                dump(out/'d1-version-rebinding.json',{'old':'v0.16.0','new':version,'occurrences':before_version.count('v0.16.0'),'beforeSHA256':sha(before_version.encode()),'afterSHA256':sha(code.encode()),'reversedSHA256':sha(restored.encode()),'reversedExact':restored==before_version})
                same=calls(original)==calls(restored); qa.record('D5-AST',same,{'originalRunnerSHA256':sha(original.encode()),'originalAssertCalls':len(calls(original)),'assertASTSHA256':sha(json.dumps(calls(original)).encode()),'ASTUnchanged':same})
                assert same
                (out/'pdf').mkdir(exist_ok=True); (out/'d1-adapted-executable.py').write_text(code)
                ns={'BASE_URL':qa.base,'__name__':'__main__'}
                try: exec(compile(code,'D1-original-I-O-adapted','exec'),ns)
                except BaseException as e: meta['d1Exception']=f'{type(e).__name__}: {e}'
                d1=ns.get('results',{'checks':[],'errors':[]}); d1['denominator']=44; dump(out/'d1-results.json',d1)
                for pdf in (out/'pdf').glob('v016_*.pdf'): pdf.with_suffix('.txt').write_text(run(['pdftotext','-layout',str(pdf),'-']))
            with sync_playwright() as p:
                if args.station_only:qa.focused(p)
                else:
                    qa.desktop(p)
                    for engine,w,h in MOBILES:qa.mobile(p,engine,w,h)
            qa.results['D5-IPHONE-SAFARI'].update(status='MANUAL_REQUIRED',classification='manual-not-executed',detail='No physical iPhone available. Linux WebKit is a separate automated denominator.')
            if args.station_only:
                focused_ids=[r for r in qa.results if r.startswith('D5-STATION-')]+['D5-DESKTOP-CONSOLE','D5-TARGET']
                rc=0 if all(qa.results[k]['status']=='PASS' for k in focused_ids) and not qa.exceptions else 1
            else:
                rc=0 if all(r['status']=='PASS' for r in qa.results.values() if not r.get('manual')) and len(d1['checks'])==44 and all(r['status']=='PASS' for r in d1['checks']) and not qa.exceptions and not meta.get('d1Exception') else 1

    except BaseException as e:
        meta['executionException']=f'{type(e).__name__}: {e}'; traceback.print_exc(); rc=2
    finally:
        if server and server.poll() is None:
            os.killpg(server.pid,signal.SIGTERM)
            try: server.wait(timeout=15)
            except subprocess.TimeoutExpired: os.killpg(server.pid,signal.SIGKILL); server.wait()
        if log: log.close()
        meta.update(finishedUTC=utc(),serverStopped=server is None or server.poll() is not None,browserVersions=qa.browser_versions,exitCode=rc)
        counts=dict(Counter(r['status'] for r in qa.results.values())); meta['summary']={'originalPass':sum(r['status']=='PASS' for r in d1.get('checks',[])),'originalExecuted':len(d1.get('checks',[])),'originalDenominator':44,'additionalCounts':counts,'additionalDenominator':matrix['additionalDenominator'],'executionExceptions':len(qa.exceptions)+bool(meta.get('executionException'))+bool(meta.get('d1Exception')),'deviceCounts':{dev:dict(Counter(r['status'] for r in qa.results.values() if r['device']==dev)) for dev in matrix['deviceDenominators']}}
        dump(out/'additional-results.json',{'matrixSHA256':matrixhash,'results':list(qa.results.values()),'exceptions':qa.exceptions}); dump(out/'execution.json',meta)
        evidencehash={str(p.relative_to(out)):sha(p.read_bytes()) for p in out.rglob('*') if p.is_file() and p.name!='evidence-sha256.json'}; dump(out/'evidence-sha256.json',evidencehash)
        print(json.dumps(meta['summary'],indent=2),flush=True)
    return rc
if __name__=='__main__': raise SystemExit(main())
