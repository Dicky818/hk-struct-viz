#!/usr/bin/env python3
"""D3 original-fixture supplemental crosscheck; no product writes, no frozen D5 count changes.
python3 docs/audits/phase-1-d3-d5-cross/run-cross.py --root . --sha EXACT_C1 --out docs/audits/phase-1-d3-d5-cross/c1
Uses D5 setup/export/screen/pdf helpers from the read-only delivered snapshot.
"""
import argparse, hashlib, importlib.util, io, json, os, re, signal, socket, subprocess, tarfile, tempfile, time, traceback, urllib.request
from pathlib import Path
from collections import Counter
from playwright.sync_api import sync_playwright
CASES=['TB-ENV-AB','TB-ENV-BA','TB-ENV-B-disabled','TP08-opening','TP08-off','TP04-overlap','PF1-valid','PF1-null','PF1-restored']
def sha(b): return hashlib.sha256(b).hexdigest()
def dump(p,o): p.write_text(json.dumps(o,ensure_ascii=False,indent=2)+'\n')
def run(cmd,**kw): return subprocess.check_output(cmd,text=True,stderr=subprocess.STDOUT,**kw)
def utc(): return time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime())
def main():
    ap=argparse.ArgumentParser(description=__doc__); ap.add_argument('--root',type=Path,required=True); ap.add_argument('--sha',required=True); ap.add_argument('--out',type=Path,required=True); ap.add_argument('--prototype',action='store_true'); args=ap.parse_args()
    root=args.root.resolve(); out=args.out.resolve(); out.mkdir(parents=True,exist_ok=True)
    if any(out.iterdir()): raise SystemExit('Output must be empty; preserve prior evidence')
    candidate=run(['git','-C',str(root),'rev-parse',args.sha+'^{commit}']).strip()
    if candidate!=args.sha: raise SystemExit('Full exact commit SHA required')
    d3=root/'docs/audits/phase-1-d3/engineering'; expected=json.loads((d3/'expected.json').read_text()); seal=json.loads((d3/'expectation-seal.json').read_text())
    hashes={p.name:sha(p.read_bytes()) for p in (d3/'fixtures').glob('*.json')}
    assert hashes==seal['fixtureSHA256'] and sha((d3/'expected.json').read_bytes())==seal['expectedSHA256'], 'D3 expectation seal mismatch'
    # Explicitly check D3 SHA256SUMS entries as a second frozen register.
    register={line.split('  ',1)[1]:line.split('  ',1)[0] for line in (d3/'SHA256SUMS').read_text().splitlines()}
    for name,h in hashes.items(): assert register['fixtures/'+name]==h
    assert register['expected.json']==seal['expectedSHA256']
    source_path=root/'docs/audits/phase-1-d5/rehearsal-03-harness-delivery-snapshot.py'
    spec=importlib.util.spec_from_file_location('d5_helper',source_path); helper=importlib.util.module_from_spec(spec); spec.loader.exec_module(helper); norm=helper.norm
    matrix={'frozenUTC':utc(),'candidateSHA':candidate,'kind':'prototype' if args.prototype else 'C1 supplemental chromium; not signed gate','humanSignatureCount':0,'frozenD5DenominatorUnchanged':117,'supplementalDenominator':27,'fixtureSource':'docs/audits/phase-1-d3/engineering/fixtures','fixturesSHA256':hashes,'expectedSHA256':seal['expectedSHA256'],'planSHA256':sha((Path(__file__).parent/'PLAN.md').read_bytes()),'rows':[{'id':case+'-'+track,'case':case,'track':track,'expected':expected['cases'][case]} for case in CASES for track in ['import','screen','pdf']]}
    dump(out/'matrix-frozen.json',matrix)
    meta={'candidateSHA':candidate,'candidateTree':run(['git','-C',str(root),'rev-parse',candidate+'^{tree}']).strip(),'kind':matrix['kind'],'matrixSHA256':sha((out/'matrix-frozen.json').read_bytes()),'runnerSHA256':sha(Path(__file__).read_bytes()),'D5HelperSHA256':sha(source_path.read_bytes()),'startedUTC':utc(),'port':4297,'humanSignatureCount':0}
    results=[]; server=None; log=None
    def record(case,track,ok,detail):
        results.append({'id':case+'-'+track,'status':'PASS' if ok else 'FAIL','detail':detail}); print(results[-1]['status'],results[-1]['id'],flush=True)
    def transfer_checks(case,screen,printed):
        e=expected['cases'][case]; el='beam' if case.startswith('TB') else 'slab'
        globalstatus=e['overall'].replace('_',' '); local=e.get('local')
        sr=norm(screen['row']); pr=norm(printed['printRow'].get('textContent',printed['printRow']['text'])); block=printed['pdfBoundRowText']
        if el=='beam':
            tokens=[e['governingTopBearing'],f"{e['Pd_kN']:.2f}",f"{e['sigmaTopMPa']:.2f}",f"{e['topBearingLimitMPa']:.2f}",'kN','MPa']
        else:
            tokens=[f"{e['dTopAvgMm']:.1f}",f"{e['u1GrossMm']:.1f}",f"{e['openingDeductMm']:.2f}",f"{e['u1Mm']:.2f}",'mm']
            if case=='TP04-overlap': tokens += [f"{e['u0Mm']:.1f}"]
        scope=norm(screen['scope']); ps=norm(printed['scope']); header=printed['pdfBoundHeader']; scopeblock=printed['pdfBoundScope']
        screenok=norm('Global verdict='+e['overall']) in scope and all(norm(t) in sr for t in tokens)
        pdfok=printed['status']=='Status: '+globalstatus and norm(printed['status']) in header and norm('Global Verdict: ['+globalstatus+']') in ps and norm('Global Verdict: ['+globalstatus+']') in scopeblock and bool(block) and all(norm(t) in pr and norm(t) in block for t in tokens)
        if local:
            screenok &= norm('Local checks='+local) in scope
            pdfok &= norm('Local Checks: ['+local.replace('_',' ')+']') in ps and norm('Local Checks: ['+local.replace('_',' ')+']') in scopeblock
        if case=='TP04-overlap':
            screenok &= 'NOTASSESSED' in sr and '[PASS]' not in sr
            pdfok &= '[NOT_ASSESSED]' in pr and '[NOT_ASSESSED]' in block and '[PASS]' not in block and 'Upper' in printed['scope'] and '[NOT_ASSESSED]' in scopeblock
        detail={'tokens':tokens,'missingScreen':[t for t in tokens if norm(t) not in sr],'missingPDF':[t for t in tokens if norm(t) not in block],'screenScope':screen['scope'],'printStatus':printed['status'],'printScope':printed['scope'],'boundedHeader':header,'boundedScope':scopeblock,'rowBounds':[printed['pdfRowBoundStart'],printed['pdfRowBoundEnd']]}
        return screenok,pdfok,detail
    def pf_capture(page,case):
        workspace=page.locator('[data-testid="pad-footing-workspace"]')
        matrixloc=workspace.locator('div').filter(has=page.locator('h3',has_text='Honest Per-Check Verdict Matrix')).last
        # Exact DOM root is the immediate h3 parent, not a whole-workspace text search.
        matrixloc=workspace.locator('h3',has_text='Honest Per-Check Verdict Matrix').locator('..')
        rows=matrixloc.locator('div.grid > div').evaluate_all("es=>es.map(e=>({label:e.children[0].innerText,status:e.children[1].innerText,text:e.innerText}))")
        bearing=workspace.locator('button',has_text='SLS Geotechnical Bearing & Kern Check').locator('..')
        following=workspace.locator('button',has_text='ULS Net Soil Reaction').locator('..')
        text=bearing.inner_text(); title=bearing.locator('button').inner_text().splitlines()[0]; nexttitle=following.locator('button').inner_text().splitlines()[0]
        alert=workspace.locator('[data-testid="pad-footing-blocked-alert"]')
        qa=workspace.locator('input[placeholder="必填 Required"]').input_value()
        screen={'qaInput':qa,'matrixRows':rows,'row':text,'alert':alert.inner_text() if alert.count() else '', 'workspaceText':workspace.inner_text()}
        dump(out/(case+'-screen.json'),screen); (out/(case+'-screen.txt')).write_text(screen['workspaceText']+'\n')
        page.emulate_media(media='print'); page.evaluate("window.dispatchEvent(new Event('beforeprint'))")
        header=workspace.locator('h2',has_text='RC Pad Footing Calculation Sheet').locator('../..').inner_text()
        printrows=matrixloc.inner_text(); printrow=bearing.inner_text(); path=out/'pdf'/(case+'.pdf')
        page.pdf(path=str(path),format='A4',print_background=True)
        extracted=run(['pdftotext','-layout',str(path),'-']); path.with_suffix('.txt').write_text(extracted); run(['pdftotext','-bbox-layout',str(path),str(path.with_suffix('.bbox.html'))])
        nt=norm(extracted)
        def bounded(a,b):
            start=nt.find(norm(a)); end=nt.find(norm(b),start+len(norm(a))) if start>=0 else -1
            return {'start':start,'end':end,'text':nt[start:end] if end>start>=0 else ''}
        rowblock=bounded(title,nexttitle); matrixblock=bounded('獨立分項檢核總表','屋宇署 CoP 公式溯源'); headerblock=bounded('HKStructViz v','SLS 地基承壓 Bearing')
        printed={'header':header,'matrix':printrows,'row':printrow,'boundedRow':rowblock,'boundedMatrix':matrixblock,'boundedHeader':headerblock,'pdfSHA256':sha(path.read_bytes())}
        dump(out/(case+'-print-binding.json'),printed)
        page.emulate_media(media='screen'); page.evaluate("window.dispatchEvent(new Event('afterprint'))")
        expectedstatuses=list(expected['cases'][case]['verdicts'].values()); actual=[r['status'] for r in rows]
        null=case=='PF1-null'; tokens=['kPa','qa=MISSING' if null else 'qa=250.0']
        # Fixed decimal display tolerance, not an engineering-verdict tolerance.
        def qcheck(t):
            match=re.search(r'q_max\(gross\)=([0-9.]+)kPa',norm(t))
            return bool(match) and abs(float(match.group(1))-expected['cases'][case]['numeric']['qMaxKPa'])<=0.005000001
        screenok=actual==expectedstatuses and qa==('' if null else '250') and bool(screen['alert'])==null and all(t in norm(text) for t in tokens) and qcheck(text)
        pdfstatuses=re.findall(r'NOT_ASSESSED|BLOCKED|PASS|FAIL|WARN',matrixblock['text'])
        pdfok=pdfstatuses==expectedstatuses and all(t in rowblock['text'] for t in tokens) and qcheck(rowblock['text']) and norm('qa=MISSING kPa' if null else 'qa=250 kPa') in headerblock['text']
        if null:
            screenok &= actual.count('BLOCKED')==6 and actual.count('PASS')==0 and '[MISSING_SOIL_PROVENANCE]' in screen['alert']
            pdfok &= matrixblock['text'].count('BLOCKED')==6 and 'PASS' not in matrixblock['text'] and 'PADFOOTINGBLOCKED' in headerblock['text']
        return screenok,pdfok,{'qaInput':qa,'expectedStatuses':expectedstatuses,'actualStatuses':actual,'pdfStatuses':pdfstatuses,'qMaxExpected':expected['cases'][case]['numeric']['qMaxKPa'],'qMaxDisplayToleranceKPa':0.005000001,'screenAlert':screen['alert'],'tokens':tokens,'missingScreen':[t for t in tokens if t not in norm(text)],'missingPDF':[t for t in tokens if t not in rowblock['text']],'boundedHeader':headerblock,'boundedMatrix':matrixblock,'rowBounds':[rowblock['start'],rowblock['end']]}
    try:
        with socket.socket() as s:
            s.setsockopt(socket.SOL_SOCKET,socket.SO_REUSEADDR,1)
            s.bind(('127.0.0.1',4297))
        with tempfile.TemporaryDirectory(prefix='hksv-d3-d5-cross-') as tmp:
            product=Path(tmp)/'candidate'; product.mkdir(); archive=subprocess.check_output(['git','-C',str(root),'archive',candidate]); tarfile.open(fileobj=io.BytesIO(archive)).extractall(product,filter='data')
            modules=root/'node_modules'; (product/'node_modules').symlink_to(modules,target_is_directory=True)
            env=dict(os.environ,VITE_GIT_SHA=candidate); print('Build immutable '+candidate,flush=True)
            (out/'build.log').write_text(run(['npm','run','build'],cwd=product,env=env).replace(str(product),'<isolated-candidate>'))
            artifacts={str(p.relative_to(product/'dist')):sha(p.read_bytes()) for p in (product/'dist').rglob('*') if p.is_file()}; dump(out/'production-artifacts-sha256.json',artifacts)
            fingerprint={'candidateSHA':candidate,'matrixSHA256':meta['matrixSHA256'],'artifactsSHA256':sha(json.dumps(artifacts,sort_keys=True).encode())}; dump(product/'dist/cross-fingerprint.json',fingerprint)
            log=(out/'preview.log').open('w'); server=subprocess.Popen([str(modules/'.bin/vite'),'preview','--host','127.0.0.1','--port','4297','--strictPort'],cwd=product,env=env,stdout=log,stderr=subprocess.STDOUT,start_new_session=True)
            base='http://127.0.0.1:4297/hk-struct-viz/'
            for _ in range(100):
                try: body=urllib.request.urlopen(base,timeout=1).read(); break
                except OSError: time.sleep(.2)
            else: raise RuntimeError('Preview timeout')
            assert server.poll() is None and body==(product/'dist/index.html').read_bytes() and json.load(urllib.request.urlopen(base+'cross-fingerprint.json'))==fingerprint
            meta['preview']={'ownedPID':server.pid,'fingerprint':fingerprint,'indexSHA256':sha(body)}
            qa=helper.QA(out,base,d3/'fixtures',{'rows':[]}); (out/'pdf').mkdir()
            with sync_playwright() as p:
                browser=p.chromium.launch(executable_path=helper.CHROMIUM,headless=True,args=['--no-sandbox']); meta['chromiumVersion']=browser.version
                ctx,page,errs,requests,responses=qa.setup(browser,1440,900); dialogs=[]
                page.on('dialog',lambda d:(dialogs.append({'type':d.type,'message':d.message}),d.accept()))
                qa.goto(page)
                for case in CASES:
                    el='beam' if case.startswith('TB') else 'slab' if case.startswith('TP') else 'pad-footing'; beforedialogs=len(dialogs)
                    try:
                        page.locator('input[type="file"]').set_input_files(str(d3/'fixtures'/(case+'.hkstruct.json'))); page.wait_for_timeout(600)
                        loaded=page.locator(f'[data-testid="{el}-workspace"]').count()>0
                        saved,path=qa.export(page,case+'-native-export'); payload=json.loads((d3/'fixtures'/(case+'.hkstruct.json')).read_text())
                        differences={k:{'fixture':v,'export':saved.get('inputs',{}).get(k)} for k,v in payload['inputs'].items() if saved.get('inputs',{}).get(k)!=v}
                        record(case,'import',loaded and not differences and len(dialogs)==beforedialogs,{'workspaceLoaded':loaded,'fixtureSHA256':hashes[case+'.hkstruct.json'],'exportSHA256':sha(path.read_bytes()),'inputDifferences':differences,'dialogs':dialogs[beforedialogs:]})
                        page.screenshot(path=str(out/(case+'-screen.png')))
                        if el=='pad-footing': sok,pok,detail=pf_capture(page,case)
                        else:
                            screen=qa.screen(page,el); dump(out/(case+'-screen.json'),screen); (out/(case+'-screen.txt')).write_text(json.dumps(screen,ensure_ascii=False,indent=2)+'\n')
                            page.emulate_media(media='print'); page.evaluate("window.dispatchEvent(new Event('beforeprint'))")
                            page.wait_for_timeout(350)
                            printed=qa.pdf(page,el,case)
                            # KaTeX innerText splits glyph runs; use the exact same native row's textContent (including MathML annotations).
                            page.emulate_media(media='print'); page.evaluate("window.dispatchEvent(new Event('beforeprint'))")
                            page.wait_for_timeout(350)
                            nativeRows=page.locator('[data-print-step="'+qa.stepid(el)+'"]').evaluate("e=>{const rows=[];for(let r=e;r;r=r.nextElementSibling){if(r!==e&&r.hasAttribute('data-print-step'))break;rows.push({step:r.getAttribute('data-print-step'),working:r.getAttribute('data-print-working'),text:r.innerText,textContent:r.textContent});}return rows;}")
                            printed['boundedNativeRows']=nativeRows
                            printed['printRow']['textContent']='\n'.join(r['textContent'] for r in nativeRows)
                            dump(out/(case+'-print-binding.json'),printed)
                            page.emulate_media(media='screen'); page.evaluate("window.dispatchEvent(new Event('afterprint'))")
                            sok,pok,detail=transfer_checks(case,screen,printed)
                        record(case,'screen',bool(sok),detail); record(case,'pdf',bool(pok),detail)
                    except Exception as e:
                        fault={'error':str(e),'traceback':traceback.format_exc(),'dialogs':dialogs[beforedialogs:],'body':page.locator('body').inner_text()}; dump(out/(case+'-fault.json'),fault)
                        for track in ['import','screen','pdf']:
                            if not any(r['id']==case+'-'+track for r in results): record(case,track,False,fault)
                    finally:
                        page.emulate_media(media='screen'); page.evaluate("window.dispatchEvent(new Event('afterprint'))")
                meta['unexpectedBrowserErrors']=errs; meta['dialogs']=dialogs; ctx.close(); browser.close()
    except BaseException as e: meta['executionFault']={'error':str(e),'traceback':traceback.format_exc()}; traceback.print_exc()
    finally:
        if server and server.poll() is None:
            os.killpg(server.pid,signal.SIGTERM)
            try: server.wait(timeout=15)
            except subprocess.TimeoutExpired: os.killpg(server.pid,signal.SIGKILL); server.wait()
        if log: log.close()
        for case in CASES:
            for track in ['import','screen','pdf']:
                if not any(r['id']==case+'-'+track for r in results): record(case,track,False,{'notExecuted':True,'executionFault':meta.get('executionFault')})
        meta.update(finishedUTC=utc(),serverStopped=server is None or server.poll() is not None,counts=dict(Counter(r['status'] for r in results)),denominator=27)
        dump(out/'results.json',results); dump(out/'execution.json',meta)
        dump(out/'evidence-sha256.json',{str(p.relative_to(out)):sha(p.read_bytes()) for p in out.rglob('*') if p.is_file() and p.name!='evidence-sha256.json'})
        print(json.dumps(meta['counts']),flush=True)
    return 0 if all(r['status']=='PASS' for r in results) and not meta.get('executionFault') and not meta.get('unexpectedBrowserErrors') else 1
if __name__=='__main__': raise SystemExit(main())
