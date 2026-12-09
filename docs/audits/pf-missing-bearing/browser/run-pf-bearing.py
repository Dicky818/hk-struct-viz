#!/usr/bin/env python3
"""Portable focused synthetic PF1 QA. Requires Python Playwright+Chromium, Node/npm, pdftotext.
No D3/D5 helper imports. Builds git archive SHA in /tmp, or copies --snapshot (PRELIMINARY).
python3 run-pf-bearing.py --root REPO --sha FULL_SHA --modules NODE_MODULES --out EMPTY_DIR
Optional --snapshot PATH tests an uncommitted isolated source snapshot; never labels it pinned.
"""
import argparse, copy, hashlib, io, json, os, re, shutil, signal, socket, subprocess, tarfile, tempfile, time, urllib.request
from pathlib import Path
from collections import Counter
from playwright.sync_api import sync_playwright

INPUTS = {'lxM':2.4,'lyM':2.4,'thicknessMm':550,'colCxMm':450,'colCyMm':450,'coverMm':50,'backfillDepthM':0.4,'soilUnitWeightKNm3':18.0,'includeOverburdenInSls':True,'fcu':35,'steelGrade':'500B','barDiaX':16,'barSpacingXMm':150,'barDiaY':16,'barSpacingYMm':150,'layerOrder':'x-bottom','soilBearingKPa':250,'soilBearingBasis':'gross','soilProvenanceNote':'Synthetic PF1 only: qa=250 kPa assumed; no GI verification or real project evidence.','nSlsKN':900,'mxSlsKNm':0,'mySlsKNm':0,'nUlsKN':1320,'mxUlsKNm':0,'myUlsKNm':0,'allowCrackedUpliftRedistribution':False,'enableStabilityChecks':False,'hxSlsKN':0,'hySlsKN':0,'baseFrictionCoeff':0.45,'overturningFosRequired':2.0,'slidingFosRequired':1.5}
LABELS=['SLS 地基承壓 Bearing','ULS X向抗彎 Flexure X','ULS Y向抗彎 Flexure Y','ULS 1.0d 單向剪 X','ULS 1.0d 單向剪 Y','ULS 1.5d 沖切 Punching','沉降 / 差異沉降 Cl.4.4.1','滑移 / 傾覆穩定 Cl.2.5.4']
STATES=['valid','omitted','null','zero','restored','reopened-missing','user-restored']
def digest(b): return hashlib.sha256(b).hexdigest()
def norm(t): return re.sub(r'\s+','',t)
def dump(p,o): p.write_text(json.dumps(o,ensure_ascii=False,indent=2)+'\n')
def run(cmd,**kw): return subprocess.check_output(cmd,text=True,stderr=subprocess.STDOUT,**kw)
def utc(): return time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime())
def main():
    ap=argparse.ArgumentParser(description=__doc__); ap.add_argument('--root',type=Path,required=True); ap.add_argument('--sha',required=True); ap.add_argument('--modules',type=Path); ap.add_argument('--out',type=Path,required=True); ap.add_argument('--snapshot',type=Path); ap.add_argument('--port',type=int,default=4398); ap.add_argument('--chromium',default=os.environ.get('PF_CHROMIUM') or shutil.which('chromium') or shutil.which('chromium-browser')); args=ap.parse_args()
    root=args.root.resolve(); out=args.out.resolve(); out.mkdir(parents=True,exist_ok=True)
    if any(out.iterdir()): raise SystemExit('Output directory must be empty')
    sha=run(['git','-C',str(root),'rev-parse',args.sha+'^{commit}']).strip()
    if sha!=args.sha: raise SystemExit('Full exact SHA required')
    modules=(args.modules or root/'node_modules').resolve(); results=[]; errors={}; server=None; log=None
    meta={'startedUTC':utc(),'candidateSHA':sha,'candidateTree':run(['git','-C',str(root),'rev-parse',sha+'^{tree}']).strip(),'buildKind':'PRELIMINARY uncommitted snapshot' if args.snapshot else 'immutable git archive production build','runnerSHA256':digest(Path(__file__).read_bytes()),'port':args.port,'humanSignatureCount':0,'historicalProjectCasesTested':0,'syntheticStateCount':7,'expectedDenominator':31,'scope':'PF bearing input integrity only; no release signoff; no full structural or mutation audit'}
    def record(id,ok,detail):
        results.append({'id':id,'status':'PASS' if ok else 'FAIL','detail':detail}); print(results[-1]['status'],id,flush=True)
    fixtures=out/'fixtures'; fixtures.mkdir()
    for state in STATES[:5]:
        d={'app':'HKStructViz','schemaVersion':'2.0.0','version':'0.16.0','element':'pad-footing','inputs':copy.deepcopy(INPUTS),'auditMeta':{'id':'synthetic-PF1-'+state,'synthetic':True,'humanSignoffs':'0/3'}}
        if state=='omitted': del d['inputs']['soilBearingKPa']
        if state=='null': d['inputs']['soilBearingKPa']=None
        if state=='zero': d['inputs']['soilBearingKPa']=0
        dump(fixtures/(state+'.hkstruct.json'),d)
    assert 'soilBearingKPa' not in json.loads((fixtures/'omitted.hkstruct.json').read_text())['inputs']
    dump(out/'matrix-frozen.json',{'states':STATES,'viewports':['desktop-1440x900','mobile-390x844'],'pdfStates':STATES,'validExpected':['PASS']*6+['NOT_ASSESSED']*2,'invalidExpected':['BLOCKED']*6+['NOT_ASSESSED']*2,'labelsInOrder':LABELS,'qMaxKPa':(900/2.4**2)+.55*24.5+.4*18,'qMaxDisplayToleranceKPa':.005000001,'verifiedUserSample':'250 kPa from frozen synthetic D3 PF1; not site GI verification','fixturesSHA256':{p.name:digest(p.read_bytes()) for p in fixtures.iterdir()},'shareCases':['missing','explicit-nondefault-275'],'denominator':31})
    def export(page,name):
        p=out/(name+'.hkstruct.json')
        with page.expect_download() as info: page.get_by_role('button',name='匯出 Export',exact=True).click()
        info.value.save_as(p); return json.loads(p.read_text()),p
    def capture(page,state,view):
        valid=state in ('valid','restored','user-restored'); expected=['PASS' if valid else 'BLOCKED']*6+['NOT_ASSESSED']*2
        workspace=page.locator('[data-testid="pad-footing-workspace"]'); matrix=workspace.locator('h3',has_text='Honest Per-Check Verdict Matrix').locator('..')
        rows=matrix.locator('div.grid > div').evaluate_all('es=>es.map(e=>({label:e.children[0].innerText,status:e.children[1].innerText}))')
        alert=workspace.locator('[data-testid="pad-footing-blocked-alert"]'); qa=workspace.locator('input[placeholder="必填 Required"]').input_value()
        kpis=workspace.locator('section > div.grid').first.inner_text(); bearing=workspace.locator('button',has_text='SLS Geotechnical Bearing & Kern Check').locator('..'); bearingtext=bearing.inner_text()
        expectedinput='250' if valid else '0' if state=='zero' else ''
        qmatch=re.search(r'q_max\(gross\)=([0-9.]+)kPa',norm(bearingtext)); qok=bool(qmatch) and abs(float(qmatch.group(1))-176.925)<=.005000001
        sok=[r['label'] for r in rows]==LABELS and [r['status'] for r in rows]==expected and qa==expectedinput and bool(alert.count())==(not valid) and qok
        if valid: sok &= '261.4 / 261.4 kNm' in kpis and '0.133 / 0.439 MPa' in kpis and '176.9 / 250 kPa' in kpis
        else: sok &= '261.4 / 261.4 kNm' not in kpis and '0.133 / 0.439 MPa' not in kpis and '176.9 / 250 kPa' not in kpis and kpis.count('BLOCKED')>=6 and 'PASS' not in ''.join(r['status'] for r in rows)
        screen={'input':qa,'matrixRows':rows,'KPIText':kpis,'bearingRow':bearingtext,'alert':alert.inner_text() if alert.count() else ''}
        dump(out/(view+'-'+state+'-screen.json'),screen); record(view+'-'+state+'-screen',bool(sok),screen)
        if state in ('valid','omitted','user-restored'): page.screenshot(path=str(out/(view+'-'+state+'.png')))
        if view!='desktop': return
        try:
            page.emulate_media(media='print'); page.evaluate("window.dispatchEvent(new Event('beforeprint'))"); page.wait_for_timeout(100)
            printrows=matrix.locator('div.grid > div').evaluate_all('es=>es.map(e=>({label:e.children[0].innerText,status:e.children[1].innerText}))')
            pdf=out/(state+'-A4.pdf'); page.pdf(path=str(pdf),format='A4',print_background=True)
            text=run(['pdftotext','-layout',str(pdf),'-']); nt=norm(text)
            def bound(a,b):
                start=nt.find(norm(a)); end=nt.find(norm(b),start+len(norm(a))) if start>=0 else -1
                return {'start':start,'end':end,'text':nt[start:end] if end>start>=0 else ''}
            mb=bound('獨立分項檢核總表','屋宇署 CoP 公式溯源'); hb=bound('HKStructViz v','SLS 地基承壓 Bearing'); bb=bound('SLS Geotechnical Bearing & Kern Check','ULS Net Soil Reaction')
            statuses=re.findall('NOT_ASSESSED|BLOCKED|PASS|FAIL|WARN',mb['text'])
            # Native print CSS truncates labels with ellipses. Do not demand nonexistent
            # full PDF strings: bind exact DOM labels/order, all eight PDF statuses,
            # and identifying prefixes within the exact matrix-only PDF interval.
            prefixes=['SLS地基承壓','ULSX向抗彎','ULSY向抗彎','ULS1.0d單向','ULS1.5d沖切','沉降/差','滑移/傾']
            pok=printrows==rows and [r['label'] for r in printrows]==LABELS and statuses==expected and all(t in mb['text'] for t in prefixes) and mb['text'].count('ULS1.0d單向')==2
            pok &= norm('qa='+('250' if valid else '0' if state=='zero' else 'MISSING')+' kPa') in hb['text']
            pok &= bool(bb['text']) and '176.93' in bb['text'] and ('qa=250.0' if valid else 'qa=MISSING') in bb['text']
            if not valid: pok &= 'PASS' not in mb['text'] and 'PADFOOTINGBLOCKED' in hb['text'] and '261.4/261.4kNm' not in nt and '0.133/0.439MPa' not in nt
            evidence={'matrix':mb,'header':hb,'bearingRow':bb,'statuses':statuses,'nativeRows':printrows,'pdfSHA256':digest(pdf.read_bytes())}
            dump(out/(state+'-print-binding.json'),evidence); record(state+'-A4',bool(pok),evidence)
        finally:
            page.emulate_media(media='screen'); page.evaluate("window.dispatchEvent(new Event('afterprint'))")
    try:
        with socket.socket() as sock:
            sock.setsockopt(socket.SOL_SOCKET,socket.SO_REUSEADDR,1)
            sock.bind(('127.0.0.1',args.port))
        with tempfile.TemporaryDirectory(prefix='hksv-pf-browser-') as tmp:
            product=Path(tmp)/'product'; product.mkdir()
            if args.snapshot:
                # Some src test files import frozen JSON under docs at tsc build time.
                shutil.copytree(args.snapshot,product,dirs_exist_ok=True,ignore=shutil.ignore_patterns('.git','node_modules','dist','browser','*.tsbuildinfo'))
                dump(out/'snapshot-source-sha256.json',{str(p.relative_to(product)):digest(p.read_bytes()) for p in product.rglob('*') if p.is_file()})
            else: tarfile.open(fileobj=io.BytesIO(subprocess.check_output(['git','-C',str(root),'archive',sha]))).extractall(product,filter='data')
            (product/'node_modules').symlink_to(modules,target_is_directory=True)
            env=dict(os.environ,VITE_GIT_SHA=sha); print('Building '+meta['buildKind']+' '+sha,flush=True)
            try: buildlog=run(['npm','run','build'],cwd=product,env=env)
            except subprocess.CalledProcessError as exc:
                (out/'build.log').write_text(exc.output.replace(str(product),'<isolated-product>'))
                raise
            (out/'build.log').write_text(buildlog.replace(str(product),'<isolated-product>'))
            artifacts={str(p.relative_to(product/'dist')):digest(p.read_bytes()) for p in (product/'dist').rglob('*') if p.is_file()}; dump(out/'build-artifacts-sha256.json',artifacts)
            meta['buildArtifactIdentity']=digest(json.dumps(artifacts,sort_keys=True).encode()); fingerprint={'sha':sha,'artifactIdentity':meta['buildArtifactIdentity'],'kind':meta['buildKind']}; dump(product/'dist/qa-fingerprint.json',fingerprint)
            log=(out/'server.log').open('w'); server=subprocess.Popen([str(modules/'.bin/vite'),'preview','--host','127.0.0.1','--port',str(args.port),'--strictPort'],cwd=product,env=env,stdout=log,stderr=subprocess.STDOUT,start_new_session=True)
            base=f'http://127.0.0.1:{args.port}/hk-struct-viz/'
            for _ in range(80):
                try: body=urllib.request.urlopen(base,timeout=1).read(); break
                except OSError: time.sleep(.2)
            else: raise RuntimeError('Strict preview failed')
            assert server.poll() is None and body==(product/'dist/index.html').read_bytes() and json.load(urllib.request.urlopen(base+'qa-fingerprint.json'))==fingerprint
            meta['ownedServerPID']=server.pid
            with sync_playwright() as pw:
                launch={'headless':True,'args':['--no-sandbox']}
                if args.chromium: launch['executable_path']=args.chromium
                browser=pw.chromium.launch(**launch); meta['chromiumVersion']=browser.version
                for view,w,h in [('desktop',1440,900),('mobile',390,844)]:
                    ctx=browser.new_context(viewport={'width':w,'height':h},accept_downloads=True,has_touch=view=='mobile',is_mobile=view=='mobile')
                    # Capture only the app's real clipboard URL, never inject a URL.
                    ctx.add_init_script("Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.__pfShared=text}}})")
                    page=ctx.new_page(); page.set_default_timeout(10000); errors[view]=[]
                    page.on('pageerror',lambda e,v=view:errors[v].append(str(e)))
                    page.on('console',lambda m,v=view:errors[v].append(m.text) if m.type=='error' else None)
                    page.on('dialog',lambda d,v=view:(errors[v].append('dialog: '+d.message),d.accept()))
                    page.goto(base,wait_until='networkidle'); page.wait_for_selector('[data-testid$="-workspace"]'); savedmissing=None
                    for state in STATES:
                        if state=='user-restored':
                            workspace=page.locator('[data-testid="pad-footing-workspace"]'); workspace.locator('input[placeholder="必填 Required"]').fill('250'); workspace.locator('input[placeholder="必填 Required"]').blur()
                        else:
                            source=savedmissing if state=='reopened-missing' else fixtures/(state+'.hkstruct.json'); page.locator('input[type="file"]').set_input_files(str(source))
                        page.wait_for_selector('[data-testid="pad-footing-workspace"]'); page.wait_for_timeout(220)
                        if state=='valid': page.get_by_role('button',name='僅顯示 2D 雲圖',exact=True).click()
                        capture(page,state,view)
                        if state in ('omitted','user-restored'):
                            saved,path=export(page,view+'-'+state+'-export'); value=saved.get('inputs',{}).get('soilBearingKPa','ABSENT'); record(view+'-'+state+'-export',value==(None if state=='omitted' else 250),{'soilBearingKPa':value,'keyPresent':'soilBearingKPa' in saved.get('inputs',{}),'exportSHA256':digest(path.read_bytes())})
                            if state=='omitted': savedmissing=path
                    overflow=page.evaluate('Math.max(0,document.documentElement.scrollWidth-innerWidth)'); record(view+'-overflow',overflow==0,{'horizontalOverflowPx':overflow})
                    if view=='desktop':
                        for sharecase,value in [('missing',None),('explicit-nondefault',275)]:
                            page.locator('input[type="file"]').set_input_files(str(fixtures/('omitted.hkstruct.json' if value is None else 'valid.hkstruct.json'))); page.wait_for_timeout(200)
                            if value is not None:
                                qa=page.locator('[data-testid="pad-footing-workspace"] input[placeholder="必填 Required"]'); qa.fill(str(value)); qa.blur()
                            original,_=export(page,'share-'+sharecase+'-source')
                            page.evaluate('window.__pfShared=null'); page.get_by_role('button',name='分享 Share',exact=True).click(); page.wait_for_function('typeof window.__pfShared === "string"')
                            url=page.evaluate('window.__pfShared'); assert url.startswith(base+'#state=')
                            (out/('share-'+sharecase+'-actual-url.txt')).write_text(url+'\n')
                            fresh=ctx.new_page(); fresh.set_default_timeout(10000)
                            fresh.on('pageerror',lambda e:errors['desktop'].append('share: '+str(e)))
                            fresh.on('console',lambda m:errors['desktop'].append('share: '+m.text) if m.type=='error' else None)
                            fresh.goto(url,wait_until='networkidle'); fresh.wait_for_selector('[data-testid="pad-footing-workspace"]'); fresh.wait_for_timeout(200)
                            ws=fresh.locator('[data-testid="pad-footing-workspace"]'); mr=ws.locator('h3',has_text='Honest Per-Check Verdict Matrix').locator('..').locator('div.grid > div').evaluate_all('es=>es.map(e=>({label:e.children[0].innerText,status:e.children[1].innerText}))')
                            reopened,_=export(fresh,'share-'+sharecase+'-reopened'); actual=ws.locator('input[placeholder="必填 Required"]').input_value(); blocked=ws.locator('[data-testid="pad-footing-blocked-alert"]').count()>0
                            expected=['BLOCKED' if value is None else 'PASS']*6+['NOT_ASSESSED']*2
                            ok=original['inputs']==reopened['inputs'] and reopened['inputs'].get('soilBearingKPa','ABSENT')==value and actual==('' if value is None else str(value)) and blocked==(value is None) and [r['label'] for r in mr]==LABELS and [r['status'] for r in mr]==expected
                            detail={'qaInput':actual,'matrixRows':mr,'blocked':blocked,'sourceBearing':original['inputs'].get('soilBearingKPa','ABSENT'),'reopenedBearing':reopened['inputs'].get('soilBearingKPa','ABSENT'),'allInputsEqual':original['inputs']==reopened['inputs'],'actualUIURLSHA256':digest(url.encode()),'freshPage':True}
                            dump(out/('share-'+sharecase+'-binding.json'),detail); record('share-'+sharecase+'-fresh-page',bool(ok),detail); fresh.close(); page.wait_for_timeout(2100)
                    record(view+'-runtime',not errors[view],{'errors':errors[view]}); ctx.close()
                browser.close()
    except Exception as e: meta['executionFault']=str(e); print('EXECUTION FAULT:',e,flush=True)
    finally:
        if server and server.poll() is None:
            os.killpg(server.pid,signal.SIGTERM)
            try: server.wait(timeout=10)
            except subprocess.TimeoutExpired: os.killpg(server.pid,signal.SIGKILL); server.wait()
        if log: log.close()
        meta.update(finishedUTC=utc(),serverStopped=server is None or server.poll() is not None,counts=dict(Counter(r['status'] for r in results)),executedDenominator=len(results),browserErrors=errors)
        # Actual denominator: 14 screen + 7 A4 + 4 exports + 2 overflow + 2 runtime + 2 share = 31.
        meta['expectedDenominator']=31
        dump(out/'results.json',results); dump(out/'execution.json',meta); dump(out/'evidence-sha256.json',{str(p.relative_to(out)):digest(p.read_bytes()) for p in out.rglob('*') if p.is_file() and p.name!='evidence-sha256.json'})
        print(json.dumps(meta,ensure_ascii=False),flush=True)
    return 0 if len(results)==31 and all(r['status']=='PASS' for r in results) and not meta.get('executionFault') else 1
if __name__=='__main__': raise SystemExit(main())
