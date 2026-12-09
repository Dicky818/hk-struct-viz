#!/usr/bin/env python3
"""Read-only public/local browser QA. No Git, store injection, server or deploy operations.
python3 /tmp/d5-jumpe2e/run_jump_e2e.py --base URL --out EMPTY_DIR
Exit 0 all PASS; 1 observed assertion failure; 2 unavailable/infrastructure evidence.
"""
import argparse, copy, hashlib, json, re, subprocess, traceback
from pathlib import Path
from playwright.sync_api import sync_playwright
HERE=Path(__file__).resolve().parent
W4=Path('/home/ubuntu/hksv-jump-fix/docs/audits/remediation-w4/station.hkstruct.json')
def dump(p,v): p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
def near(a,b,t=1e-4): return a is not None and abs(a-b)<=t

def fixtures():
    dst=HERE/'fixtures'; dst.mkdir(exist_ok=True)
    original=dst/'w4.hkstruct.json'
    if not original.exists(): original.write_bytes(W4.read_bytes())
    w4=json.loads(original.read_text()); point=copy.deepcopy(w4); cont=copy.deepcopy(w4)
    point['inputs']['pointLoadGk']=60
    point['inputs']['loadCases'][0]['id']='QA-JUMP'
    point['inputs']['activeLoadCaseId']='QA-JUMP'
    # The point load is characteristic G, therefore HALF scales both UDL and point by 0.5.
    cont['inputs'].update(supportType='continuous',spanCount=2,spanM=6,spanMode='equal',spanLengthsM=[6,6],leftSupport='pinned',rightSupport='roller',pointLoadGk=0,pointLoadQk=0,redistributionPct=0)
    cont['inputs']['loadCases'][0]['id']='QA-SUPPORT'; cont['inputs']['activeLoadCaseId']='QA-SUPPORT'
    dump(dst/'point.hkstruct.json',point); dump(dst/'continuous.hkstruct.json',cont)
    L=6.; w=10.; P=60.; rp=(w*L+P)/2; Mp=rp*L/2-w*(L/2)**2/2
    # Three-moment equation for equal EI and both exterior end moments zero:
    # 4 L M_B = -w L^3/2 => M_B=-w L^2/8. Span equilibrium R_A=wL/2+M_B/L.
    Mb=-w*L*L/8; Ra=w*L/2+Mb/L; Rb=2*(w*L-Ra)
    expected={'method':'Unfactored linear elastic statics; constant EI, ext rotations free, vertical support translations restrained; zero moment redistribution. No design-code constants used.',
      'point':dict(case='QA-JUMP',L=L,x=L/2,M=Mp,Vleft=rp-w*L/2,Vright=rp-w*L/2-P,N=100,reactions=[rp,rp],jump=-P),
      'continuous':dict(case='QA-SUPPORT',L=2*L,x=L,M=Mb,Vleft=Ra-w*L,Vright=Rb+Ra-w*L,N=100,reactions=[Ra,Rb,Ra],jump=Rb),
      'checks':{'point_force_balance':2*rp==w*L+P,'continuous_force_balance':2*Ra+Rb==2*w*L,'continuous_inner_moment':near(Ra*L-w*L*L/2,Mb),'continuous_shear_jump':near((Rb+Ra-w*L)-(Ra-w*L),Rb)},'raw_tolerance':1e-4,'display_tolerance':0.0051,'world_tolerance_m':1e-5}
    dump(dst/'independent-expected.json',expected); return expected

# Host DOM -> closest React component result props. Read only, never invoke callbacks or mutate state.
REACT_RESULT="""el=>{let f=el[Object.keys(el).find(k=>k.startsWith('__reactFiber$'))];for(;f;f=f.return){const p=f.memoizedProps;if(p?.result?.stations&&p.result.supportPositionsM){const r=p.result;const active=r.loadCaseResults.find(c=>c.id===r.activeLoadCaseId);return {leftSupport:r.leftSupport,rightSupport:r.rightSupport,spanLengthsM:r.spanLengthsM,supportPositionsM:r.supportPositionsM,globalDesignWd:r.wd_kNm,globalDesignPd:r.Pd_kN,loads:active?.ulsTrace?.spans?.map(s=>({totalUdl:s.totalUdl_kNm,point:s.point_kN,selfWeight:s.appliedSelfWeight_kNm,gammaG:s.gammaG,gammaQ:s.gammaQ})),Nd:r.Nd_kN,reactions:r.reactions_kN,case:r.activeLoadCaseId,stations:r.stations.map((s,index)=>({index,x:s.x,M:s.M,V:s.V,N:s.N}))};}}throw Error('React result props unavailable');}"""

def main():
    ap=argparse.ArgumentParser();ap.add_argument('--base',required=True);ap.add_argument('--out',required=True,type=Path);a=ap.parse_args()
    out=a.out.resolve()
    if not out.is_relative_to(HERE): raise SystemExit('--out must be under /tmp/d5-jumpe2e/')
    out.mkdir(parents=True,exist_ok=True)
    if any(out.iterdir()): raise SystemExit('Use a new empty output directory; old evidence is immutable.')
    exp=fixtures();rows=[];snapshots=[];errors=[];browsermeta={}; scope='replacement-four'
    def check(id,ok,detail):
        row=dict(group=scope,id=id,status='PASS' if ok else 'FAIL',detail=detail);rows.append(row);print(row['status'],id,flush=True)
    def unavailable(id,detail):
        rows.append(dict(group=scope,id=id,status='UNAVAILABLE',detail=detail));print('UNAVAILABLE',id,flush=True)
    try:
      with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader'])
        ctx=browser.new_context(viewport=dict(width=1440,height=1000));page=ctx.new_page();page.set_default_timeout(20000)
        page.on('pageerror',lambda e:errors.append(str(e)))
        ctx.add_init_script("window.__jumpEvents=[];for(const n of ['beam-station-selection','beam-station-gesture'])window.addEventListener(n,e=>window.__jumpEvents.push({type:n,...e.detail}));")
        page.goto(a.base,wait_until='networkidle');browsermeta=dict(base=a.base,version=browser.version,title=page.title(),bodyVersion=re.findall(r'v0\.\d+\.\d+',page.locator('body').inner_text())[:5])
        def load(name):
            page.emulate_media(media='screen');page.locator('input[type=file]').set_input_files(str(HERE/'fixtures'/f'{name}.hkstruct.json'));page.wait_for_selector('svg[data-diagram=BMD]');page.wait_for_timeout(500)
        def observe(label):
            s=page.get_by_test_id('beam-same-station');s.wait_for(state='visible')
            text=s.inner_text();m=re.search(r'#(\d+)\s*/\s*(\w+)',text)
            if not m: raise RuntimeError('Station index/side not exposed in selected-station text')
            v=dict(label=label,x=float(s.get_attribute('data-x-m')),stationId=s.get_attribute('data-station-id'),caseId=s.get_attribute('data-case-id'),index=int(m[1]),side=m[2],text=text)
            for k in 'MVN':
                e=page.get_by_test_id('beam-action-'+k);v[k]=float(e.get_attribute('data-value'));v[k+'Text']=e.inner_text()
            v['cursors']=page.locator('svg[data-diagram]').evaluate_all('es=>es.map(e=>({diagram:e.dataset.diagram,viewBox:e.getAttribute("viewBox"),lines:[...e.querySelectorAll(\'line[stroke="#38BDF8"]\')].map(l=>+l.getAttribute("x1"))}))')
            snapshots.append(v);return v
        def pick(x):
            inp=page.get_by_role('spinbutton',name='Station x (m)',exact=True);inp.fill(str(x));page.wait_for_timeout(350);return observe('pick-'+str(x))
        def button(which):
            controls=page.get_by_test_id('beam-station-controls')
            semantic=controls.locator('[data-testid="beam-station-'+which+'"]')
            if semantic.count(): semantic.click()
            else:
                # Scoped host order: coordinate presets precede the two navigation buttons. Bilingual independent.
                buttons=controls.get_by_role('button');buttons.nth(buttons.count()-(2 if which=='previous' else 1)).click()
            page.wait_for_timeout(350);return observe(which)
        def activate():
            slot=page.get_by_test_id('beam-viewport-slot');slot.scroll_into_view_if_needed()
            b=slot.get_by_role('button',name=re.compile('Activate 3D'))
            if b.count(): b.click()
            slot.locator('canvas').wait_for(state='visible');page.wait_for_timeout(1200)
        def scene():
            raw=page.get_by_test_id('beam-scene-telemetry').get_attribute('data-scene')
            if not raw: raise RuntimeError('Actual Three.js world-position measurement unavailable')
            return json.loads(raw)
        def forces(v,M,V,N):return all(near(v[k],e) for k,e in zip('MVN',[M,V,N]))
        def visible(v,M,V,N):
            for k,e in zip('MVN',[M,V,N]):
                # Entire dimensional unit parsed: kN/m must not match kN; Unicode minus normalized.
                txt=v[k+'Text'].replace('−','-').replace('×','·').replace('⋅','·')
                m=re.fullmatch(k+r'\s*=\s*([+-]?\d+(?:\.\d+)?)\s*(kN\s*·\s*m|kN)(?:\s*\(\+C/[-−]T\))?',txt)
                if not m or not near(float(m[1]),e,.0051) or re.sub(r'\s','',m[2])!=('kN·m' if k=='M' else 'kN'):return False
            return True
        def sync(v,L):
            sc=scene();ok=sc.get('stationId')==v['stationId'] and isinstance(sc.get('actualCutWorld'),list) and all(near(t,e,1e-5) for t,e in zip(sc['actualCutWorld'],[v['x']-L/2,0,0]))
            cur=all(len(c['lines'])==1 and near(c['lines'][0],50+454*v['x']/L,.051) for c in v['cursors']) and len(v['cursors'])==3
            return ok and cur,dict(state=v,scene=sc)
        def pdf(name,v,expected_side=None,expected_index=None,expected=None):
            page.emulate_media(media='print');page.evaluate("window.dispatchEvent(new Event('beforeprint'))")
            el=page.get_by_test_id('beam-print-station');el.wait_for(state='visible');dom=el.inner_text();sid=el.get_attribute('data-station-id')
            path=out/(name+'.pdf');page.pdf(path=str(path),format='A4',print_background=True)
            text=subprocess.check_output(['pdftotext','-layout',str(path),'-'],text=True);(out/(name+'.txt')).write_text(text)
            # Match only selected-section header + immediately following M/V/N action line, never global text.
            matches=list(re.finditer(r'Same section[^\n]*(?:\n(?!\s*M\s*=)[^\n]*){0,2}\n\s*M\s*=.*?N\s*=.*?(?:\n|$)',text))
            bound=matches[0][0] if len(matches)==1 else '';(out/(name+'.bound.txt')).write_text(bound+'\n')
            page.emulate_media(media='screen');page.evaluate("window.dispatchEvent(new Event('afterprint'))")
            side=expected_side or v['side'];index=v['index'] if expected_index is None else expected_index
            vals=expected or [v[k] for k in 'MVN']
            header=bool(re.search(re.escape(v['caseId'])+r'\s*·\s*#'+str(index)+r'\s*/\s*'+re.escape(side)+r'\s*·\s*x\s*=\s*'+re.escape(f"{v['x']:.2f}")+r'\s*m',bound))
            parsed={}
            for k in 'MVN':
                mm=re.search(k+r'\s*=\s*([+\-−]?\d+(?:\.\d+)?)\s*(kN(?:\s*·\s*m)?)(?![/\w])',bound)
                if mm:parsed[k]=dict(value=float(mm[1].replace('−','-')),unit=re.sub(r'\s','',mm[2]))
            ok=len(matches)==1 and sid==v['stationId'] and header and all(k in parsed and near(parsed[k]['value'],e,.0051) and parsed[k]['unit']==('kN·m' if k=='M' else 'kN') for k,e in zip('MVN',vals))
            return ok,dict(stationId=sid,dom=dom,bound=bound,parsed=parsed,expectedSide=side,expectedIndex=index,pdf=path.name)
        load('w4');old=pick(1.5);activate();ok,detail=sync(old,6)
        check('D5-STATION-3D',ok,detail)
        check('D5-STATION-VALUES',old['caseId']=='QA-UDL' and forces(old,33.75,15,100),old)
        ok,detail=pdf('w4-ordinary',old)
        check('D5-STATION-UNITS',visible(old,33.75,15,100) and ok,detail)
        sc=scene();target=next(t for t in sc['targets'] if near(t['x'],4.5));page.mouse.click(*target['client']);page.wait_for_timeout(450);rev=observe('canvas-right');ok,detail=sync(rev,6)
        events=page.evaluate('window.__jumpEvents');hits=[e for e in events if e.get('source')=='canvas']
        check('D5-STATION-REVERSE',ok and rev['stationId']!=old['stationId'] and rev['caseId']==old['caseId'] and near(rev['x'],4.5) and forces(rev,33.75,-15,100) and bool(hits) and hits[-1].get('hit',{}).get('object')=='beam-analytical-picking-envelope',dict(**detail,events=hits))
        scope='ordinary-regressions';old=pick(1.5);page.get_by_role('button',name='QA-HALF',exact=True).click();page.wait_for_timeout(350);half=observe('w4-half')
        check('W4-ACTIVE-CASE',half['caseId']=='QA-HALF' and half['stationId']!=old['stationId'] and forces(half,16.875,7.5,-100) and visible(half,16.875,7.5,-100),half)
        check('W4-HALF-3D',*sync(half,6));page.get_by_role('button',name='QA-UDL',exact=True).click();page.wait_for_timeout(300)
        before=pick(1.5);nxt=button('next');prev=button('previous')
        check('W4-ORDINARY-NAV',nxt['index']==before['index']+1 and nxt['x']>before['x'] and prev['index']==before['index'] and prev['stationId']==before['stationId'] and forces(prev,33.75,15,100),dict(before=before,next=nxt,previous=prev))
        for name in ['point','continuous']:
            scope='new-jump';e=exp[name];case=e['case'];load(name);right=pick(e['x']);activate()
            result=page.locator('svg[data-diagram=BMD]').evaluate(REACT_RESULT);same=[s for s in result['stations'] if near(s['x'],e['x'],1e-8)];dump(out/(name+'-solver-observation.json'),result | {'stations':same})
            loads=result.get('loads')
            if loads is None: unavailable(name+'-SUPPORT-LOAD-SETTINGS','Selected-case applied-load trace unavailable; global design fields are not accepted instead.')
            else: check(name+'-SUPPORT-LOAD-SETTINGS',result['leftSupport']=='pinned' and result['rightSupport']=='roller' and result['spanLengthsM']==([6] if name=='point' else [6,6]) and result['supportPositionsM']==([0,6] if name=='point' else [0,6,12]) and result['case']==case and len(loads)==(1 if name=='point' else 2) and all(near(s['totalUdl'],10) and near(s['selfWeight'],0) and near(s['gammaG'],1) and near(s['gammaQ'],0) for s in loads) and near(sum(s['point'] for s in loads),60 if name=='point' else 0),result | {'stations':same})
            check(name+'-REACTIONS',len(result['reactions'])==len(e['reactions']) and all(near(v,w) for v,w in zip(result['reactions'],e['reactions'])),dict(actual=result['reactions'],expected=e['reactions']))
            leftrow=next((s for s in same if near(s['V'],e['Vleft']) and near(s['M'],e['M'])),None);rightrow=next((s for s in reversed(same) if near(s['V'],e['Vright']) and near(s['M'],e['M'])),None)
            check(name+'-SOLVED-LIMITS',leftrow is not None and rightrow is not None and leftrow['index']!=rightrow['index'],dict(rows=same,independent=e))
            ri=rightrow['index'] if rightrow else -1;li=leftrow['index'] if leftrow else -1
            check(name+'-RIGHT-VALUES',right['caseId']==case and right['side']=='right' and right['index']==ri and forces(right,e['M'],e['Vright'],e['N']) and visible(right,e['M'],e['Vright'],e['N']),right)
            check(name+'-RIGHT-3D',*sync(right,e['L']))
            check(name+'-RIGHT-PDF',*pdf(name+'-right',right,'right',ri,[e['M'],e['Vright'],e['N']]))
            left=button('previous')
            leftok=left['caseId']==case and near(left['x'],e['x']) and left['side']=='left' and left['index']==li and left['stationId']!=right['stationId']
            check(name+'-PREVIOUS-LEFT',leftok,dict(before=right,after=left,expectedIndex=li))
            check(name+'-LEFT-VALUES',leftok and forces(left,e['M'],e['Vleft'],e['N']) and visible(left,e['M'],e['Vleft'],e['N']),left)
            ok,detail=sync(left,e['L']);check(name+'-LEFT-3D',leftok and ok,detail)
            check(name+'-LEFT-PDF',*pdf(name+'-left',left,'left',li,[e['M'],e['Vleft'],e['N']]))
            returned=button('next');roundok=returned['caseId']==case and returned['side']=='right' and returned['index']==ri and near(returned['x'],e['x']) and returned['stationId']==right['stationId']
            check(name+'-NEXT-RIGHT',roundok and forces(returned,e['M'],e['Vright'],e['N']),dict(before=left,after=returned))
            check(name+'-JUMP-CONTINUITY',leftok and roundok and near(returned['V']-left['V'],e['jump']) and near(returned['M'],left['M']),dict(left=left,right=returned,expectedJump=e['jump']))
            # Change active case while left-side identity is selected, check same physical side retained.
            left=button('previous');page.get_by_role('button',name='QA-HALF',exact=True).click();page.wait_for_timeout(350);half=observe(name+'-half-left')
            halfok=half['caseId']=='QA-HALF' and half['side']=='left' and near(half['x'],e['x']) and half['stationId']!=left['stationId'] and forces(half,e['M']/2,e['Vleft']/2,-100) and visible(half,e['M']/2,e['Vleft']/2,-100)
            check(name+'-CASE-LEFT-IDENTITY',halfok,dict(before=left,after=half))
            ok,detail=sync(half,e['L']);check(name+'-CASE-LEFT-3D',halfok and ok,detail)
        scope='runtime';check('PAGEERRORS',not errors,errors);ctx.close();browser.close()
    except Exception:
        unavailable('HARNESS-OR-EVIDENCE',traceback.format_exc())
    rc=2 if any(r['status']=='UNAVAILABLE' for r in rows) else (1 if any(r['status']=='FAIL' for r in rows) else 0)
    totals={g:{'pass':sum(r['status']=='PASS' for r in rows if r['group']==g),'fail':sum(r['status']=='FAIL' for r in rows if r['group']==g),'unavailable':sum(r['status']=='UNAVAILABLE' for r in rows if r['group']==g),'executed':sum(r['status']!='UNAVAILABLE' for r in rows if r['group']==g),'rows':sum(r['group']==g for r in rows)} for g in ['replacement-four','ordinary-regressions','new-jump','runtime']}
    report=dict(exitCode=rc,browser=browsermeta,totals=totals,formalOldMatrix={'original44':{'executed':0,'denominator':44},'additionalAutomatic116':{'executed':0,'denominator':116},'additionalAll117':{'executed':0,'denominator':117},'note':'This isolated focused run does not rerun or change formal D5 totals. Four replacement IDs above are independent observations only.'},plannedFocused={'replacement-four':4,'ordinary-regressions':3,'new-jump':28,'runtime':1},rows=rows,snapshots=snapshots,pageerrors=errors,runnerSHA256=hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),fixtureSHA256={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in (HERE/'fixtures').iterdir() if p.is_file()})
    dump(out/'evidence.json',report);dump(out/'sha256.json',{p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in out.iterdir() if p.is_file()});print(json.dumps(totals),flush=True);return rc
if __name__=='__main__':raise SystemExit(main())
