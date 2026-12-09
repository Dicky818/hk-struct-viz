#!/usr/bin/env python3
"""Owned headless Chromium + production preview, no shared browser, no store injection.
python3 docs/audits/remediation-w4/run_focused.py --out docs/audits/remediation-w4/run-01
Build first: npm run build. Out must be new. Exit 1 on failed predicates.
"""
import argparse, json, subprocess, time, urllib.request, hashlib, os, signal, traceback
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parents[3]
HERE = Path(__file__).resolve().parent

def dump(p, v): p.write_text(json.dumps(v, ensure_ascii=False, indent=2)+'\n')
def main():
    ap=argparse.ArgumentParser(); ap.add_argument('--out',type=Path,required=True); ap.add_argument('--port',type=int,default=5394); args=ap.parse_args()
    out=args.out.resolve(); out.mkdir(parents=True,exist_ok=True)
    if any(out.iterdir()): raise SystemExit('preserve old evidence; use a new empty out')
    expected=json.loads((HERE/'station-expected.json').read_text()); rows=[]; events=[]; errors=[]; snapshots=[]
    sourcefiles=[*ROOT.glob('src/**/*.ts'),*ROOT.glob('src/**/*.tsx'),ROOT/'package-lock.json',HERE/'station.hkstruct.json',HERE/'station-expected.json',Path(__file__)]
    dump(out/'manifest.json',dict(head=subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip(),dirty=subprocess.check_output(['git','status','--porcelain'],cwd=ROOT,text=True),sourceSHA256={str(f.relative_to(ROOT)):hashlib.sha256(f.read_bytes()).hexdigest() for f in sourcefiles},artifactsSHA256={str(f.relative_to(ROOT)):hashlib.sha256(f.read_bytes()).hexdigest() for f in (ROOT/'dist').rglob('*') if f.is_file()}))
    def check(id, cond, detail):
        rows.append(dict(id=id,status='PASS' if cond else 'FAIL',detail=detail)); print(rows[-1]['status'],id,flush=True)
    log=(out/'preview.log').open('w')
    proc=subprocess.Popen([str(ROOT/'node_modules/.bin/vite'),'preview','--host','127.0.0.1','--port',str(args.port),'--strictPort'],cwd=ROOT,stdout=log,stderr=subprocess.STDOUT,start_new_session=True)
    base=f'http://127.0.0.1:{args.port}/hk-struct-viz/'
    rc=2
    try:
        for _ in range(100):
            if proc.poll() is not None: raise RuntimeError('owned preview exited')
            try: urllib.request.urlopen(base,timeout=1); break
            except OSError: time.sleep(.2)
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader'])
            ctx=browser.new_context(viewport=dict(width=1440,height=1000),record_video_dir=str(out/'video'))
            ctx.add_init_script("window.__w4events=[]; for(const name of ['beam-station-selection','beam-station-gesture']) window.addEventListener(name,e=>window.__w4events.push({type:name,...e.detail}));")
            page=ctx.new_page(); page.set_default_timeout(15000)
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
            page.goto(base,wait_until='networkidle')
            page.locator('nav button',has_text='Beam').first.click()
            page.locator('input[type=file]').set_input_files(str(HERE/'station.hkstruct.json'))
            page.wait_for_selector('svg.cursor-crosshair')
            def state(label):
                s=page.locator('[data-testid=beam-same-station]')
                v=dict(label=label,x=float(s.get_attribute('data-x-m')),stationId=s.get_attribute('data-station-id'),caseId=s.get_attribute('data-case-id'))
                for key in 'MVN':
                    e=page.locator(f'[data-testid=beam-action-{key}]'); v[key]=float(e.get_attribute('data-value')); v[key+'Text']=e.inner_text()
                v['cursors']=page.locator('svg.cursor-crosshair').evaluate_all('es=>es.map(e=>[...e.querySelectorAll(\'line[stroke="#38BDF8"]\')].map(l=>+l.getAttribute("x1")))')
                snapshots.append(v); return v
            def svg_pick(i,x):
                svg=page.locator('svg.cursor-crosshair').nth(i);svg.scroll_into_view_if_needed();r=svg.bounding_box()
                page.mouse.click(r['x']+r['width']*(50+454*x/6)/520,r['y']+r['height']/2);page.wait_for_timeout(250)
                return state(f'svg-{i}-{x}')
            for i in range(3):
                prior_svg=svg_pick(i,4.5)
                s=svg_pick(i,1.5)
                check(f'W4-SVG-{i}',prior_svg['x']==4.5 and prior_svg['stationId']!=s['stationId'] and s['x']==1.5 and abs(s['M']-33.75)<1e-4 and abs(s['V']-15)<1e-4 and s['N']==100,s)
            check('D5-STATION-CURSORS',all(len(a)==1 and abs(a[0]-163.5)<expected['svgTolerancePx'] for a in s['cursors']),s['cursors'])
            check('D5-STATION-UNITS','kN·m' in s['MText'] and 'kN' in s['VText'] and 'kN' in s['NText'],s)
            slot=page.locator('[data-testid=beam-viewport-slot]');slot.scroll_into_view_if_needed()
            activate=slot.get_by_role('button',name='啟動 3D · Activate 3D')
            if activate.count():activate.click()
            slot.locator('canvas').wait_for(state='visible');page.wait_for_timeout(1500)
            def scene():return json.loads(page.locator('[data-testid=beam-scene-telemetry]').get_attribute('data-scene'))
            sc=scene();dump(out/'scene-before.json',sc)
            check('D5-STATION-3D',sc['stationId']==s['stationId'] and sc['actualCutWorld']==[-1.5,0,0],sc)
            before=state('before-canvas')
            target=next(t for t in sc['targets'] if t['x']==4.5)
            page.mouse.click(*target['client']);page.wait_for_timeout(400)
            after=state('after-canvas');scafter=scene();dump(out/'scene-after.json',scafter)
            events=page.evaluate('window.__w4events')
            canvas_events=[e for e in events if e.get('source')=='canvas']
            check('D5-STATION-REVERSE',before['stationId']!=after['stationId'] and after['x']==4.5 and after['V']==-15 and all(a==[390.5] for a in after['cursors']) and bool(canvas_events) and canvas_events[-1]['hit']['object']=='beam-analytical-picking-envelope' and scafter['actualCutWorld']==[1.5,0,0],dict(before=before,after=after,events=canvas_events,scene=scafter))
            page.screenshot(path=str(out/'after-reverse.png'))
            start=target['client'];page.mouse.move(*start);page.mouse.down();page.mouse.move(start[0]+65,start[1]+25,steps=15);page.mouse.move(*start,steps=15);page.mouse.up();page.wait_for_timeout(400)
            drag=state('after-drag');events=page.evaluate('window.__w4events')
            check('W4-ORBIT-NO-SELECT',drag['stationId']==after['stationId'] and any(e.get('selected') is False and e.get('travel',0)>5 for e in events),dict(before=after,after=drag,events=events[-2:]))
            returned=svg_pick(1,1.5);check('W4-ROUNDTRIP',returned['x']==1.5 and returned['V']==15,returned)
            old=state('before-case')
            page.get_by_role('button',name='QA-HALF',exact=True).click();page.wait_for_timeout(300)
            half=state('half-case')
            check('W4-CASE-NEGATIVE',half['caseId']=='QA-HALF' and half['M']==16.875 and half['V']==7.5 and half['N']==-100 and half['stationId']!=old['stationId'],dict(before=old,after=half))
            page.get_by_role('button',name='QA-UDL',exact=True).click();page.wait_for_timeout(250)
            for x in [0,6]:
                s=svg_pick(2,x);exp=next(v for v in expected['stations'] if v['x']==x)
                check('W4-ENDPOINT-'+str(x),s['x']==x and all(abs(s[k]-exp[k])<1e-4 for k in 'MVN'),s)
            s=svg_pick(0,1.5)
            page.emulate_media(media='print');page.evaluate("window.dispatchEvent(new Event('beforeprint'))")
            printed=page.locator('[data-testid=beam-print-station]');printed.wait_for(state='visible')
            check('W4-A4-SAME-STATION',printed.get_attribute('data-station-id')==s['stationId'] and 'M=33.75 kN·m' in printed.inner_text() and 'V=15.00 kN' in printed.inner_text(),printed.inner_text())
            page.pdf(path=str(out/'same-station.pdf'),format='A4',print_background=True)
            pdftext=subprocess.check_output(['pdftotext','-layout',str(out/'same-station.pdf'),'-'],text=True);(out/'same-station.txt').write_text(pdftext)
            check('W4-PDF-SAME-STATION',all(v in pdftext for v in ['QA-UDL · #16 / sample · x=1.50 m','M=33.75 kN·m','V=15.00 kN','N=100.00 kN']),pdftext[:1700])
            page.emulate_media(media='screen');page.evaluate("window.dispatchEvent(new Event('afterprint'))")
            with page.expect_download() as info: page.get_by_role('button',name='匯出 Export',exact=True).click()
            saved=out/'saved.hkstruct.json';info.value.save_as(saved)
            saved_inputs=json.loads(saved.read_text())['inputs']
            fresh=ctx.new_page();fresh.goto(base,wait_until='networkidle');fresh.locator('input[type=file]').set_input_files(str(saved));fresh.wait_for_selector('svg.cursor-crosshair')
            old_page=page;page=fresh
            reopened=svg_pick(0,1.5)
            check('W4-SAVE-REOPEN',reopened['x']==1.5 and reopened['M']==33.75 and reopened['V']==15 and saved_inputs==json.loads((HERE/'station.hkstruct.json').read_text())['inputs'],reopened)
            fresh.close();page=old_page
            payload=json.loads(saved.read_text());payload['inputs'].update(spanM=3,spanLengthsM=[3]);path=out/'geometry3.hkstruct.json';dump(path,payload)
            prior=state('before-geometry')
            page.locator('input[type=file]').set_input_files(str(path));page.wait_for_timeout(350)
            check('W4-IMPORT-CLEAR',page.locator('[data-testid=beam-same-station]').count()==0,dict(previousStation=prior))
            # Pick quarter span with 3m geometry using actual SVG coordinate, not store.
            changed=svg_pick(0,1.5) # helper maps .25 of SVG; physical station now .75m
            check('W4-GEOMETRY-REVISION',changed['x']==.75 and changed['M']==8.4375 and changed['V']==7.5 and changed['stationId']!=prior['stationId'],dict(before=prior,after=changed))
            events=page.evaluate('window.__w4events');check('W4-CONSOLE',not errors,errors)
            dump(out/'browser.json',dict(version=browser.version,ownedPID=proc.pid,base=base))
            ctx.close();browser.close()
            rc=0 if all(r['status']=='PASS' for r in rows) else 1
    except Exception as e:
        errors.append(traceback.format_exc());print(traceback.format_exc(),flush=True)
    finally:
        os.killpg(proc.pid,signal.SIGTERM);proc.wait(timeout=15);log.close()
        dump(out/'results.json',dict(exitCode=rc,rows=rows,events=events,snapshots=snapshots,errors=errors))
        files={str(f.relative_to(out)):hashlib.sha256(f.read_bytes()).hexdigest() for f in out.rglob('*') if f.is_file()}
        dump(out/'evidence-sha256.json',files)
    return rc
if __name__=='__main__':raise SystemExit(main())
