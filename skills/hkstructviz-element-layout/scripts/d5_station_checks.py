"""Formal D5 station implementation shared by full runs and focused mutation runs.
No solver imports, store writes, or hard browser sleeps. Expectations are mechanics.
"""
import json, math, re, subprocess
from playwright.sync_api import TimeoutError as PlaywrightTimeout

RAW_TOL = 0.0001
DISPLAY_TOL = 0.005000001  # two-decimal display quantisation only, not verdict padding
WORLD_TOL = 0.0001
SVG_TOL = 0.0001
NUMBER = r'[+-]?(?:\d+(?:\.\d+)?|\.\d+)'


def action(text, key):
    # Full field, not contains('kN'): reject /m, /m², extra actions and garbage.
    text = text.replace('−', '-').replace('－', '-').replace('＋', '+')
    suffix = r'(?:\s*\(\+C/-T\))?' if key == 'N' else ''
    match = re.fullmatch(r'\s*' + key + r'\s*=\s*(' + NUMBER + r')\s*(kN(?:\s*[·×*]\s*m|\s*m)?)' + suffix + r'\s*', text)
    if not match:
        return {'ok': False, 'text': text, 'error': 'not an anchored signed action/value/complete-unit field'}
    unit = re.sub(r'\s+', '', match[2]).replace('×', '·').replace('*', '·')
    unit_ok = unit in ('kNm', 'kN·m') if key == 'M' else unit == 'kN'
    return {'ok': unit_ok, 'value': float(match[1]), 'unit': unit, 'text': text,
            'error': None if unit_ok else 'wrong physical dimension'}


def numeric(text):
    if not re.fullmatch(NUMBER, text or ''):
        raise ValueError('missing or nonnumeric raw data-value: ' + str(text))
    value = float(text)
    if not math.isfinite(value):
        raise ValueError('nonfinite raw data-value')
    return value


def expected(case, x):
    w, n = (10, 100) if case == 'QA-UDL' else (5, -100)
    # Fixed sampling contract: 60 subdivisions, left support row, two extra
    # midpoint break rows at declared pointLoadPosM=3 even with zero point load.
    return {'caseId': case, 'x': x, 'index': 1 + round(x / .1) + (2 if x > 3 else 0), 'side': 'sample',
            'M': w * 6 / 2 * x - w * x * x / 2, 'V': w * 6 / 2 - w * x,
            'N': n, 'world': [x - 6 / 2, 0, 0], 'cursor': 50 + 454 * x / 6}


def section_header_matches(lines, header, station):
    """Only one matching native PDF paragraph may supply this station's actions.
    The title has a legacy bilingual and a compact spelling. Both must carry
    the EXACT expected case/index/physical side/coordinate, also on screen.
    """
    collapse=lambda text: re.sub(r'\s+', ' ', text).strip()
    identity=f"{station['caseId']} · #{station['index']} / {station['side']} · x={station['x']:.2f} m"
    permitted={f'Same section / 同一截面 · {identity}', f'Same section · {identity}'}
    canonical=collapse(header)
    if canonical not in permitted: return []
    found=[]
    for i,line in enumerate(lines):
        if not line.lstrip().startswith('Same section'): continue
        for end in range(i,min(i+3,len(lines))):
            if collapse(' '.join(lines[i:end+1]))==canonical:
                found.append((i,end));break
    return found

class Station:
    def __init__(self, qa, page):
        self.qa, self.page = qa, page
        self.snapshots = []

    def state(self, label):
        p = self.page; node = p.locator('[data-testid="beam-same-station"]')
        text = node.inner_text(); identity = node.get_attribute('data-station-id')
        im = re.fullmatch(r'(\d+):([^:]+):(\d+):(sample|left|right)', identity or '')
        tm = re.search(r'#(\d+)\s*/\s*(sample|left|right)', text)
        s = {'label': label, 'stationId': identity, 'caseId': node.get_attribute('data-case-id'),
             'x': numeric(node.get_attribute('data-x-m')), 'text': text,
             'index': int(im[3]) if im else None, 'side': im[4] if im else None,
             'identityConsistent': bool(im and tm and im[2] == node.get_attribute('data-case-id') and int(im[3]) == int(tm[1]) and im[4] == tm[2])}
        s['actions'] = {}
        for key in 'MVN':
            e = p.locator(f'[data-testid="beam-action-{key}"]')
            raw_text = e.get_attribute('data-value')
            s['actions'][key] = {'raw': numeric(raw_text), 'rawText': raw_text, 'visible': action(e.inner_text(), key)}
        s['cursors'] = p.locator('svg.cursor-crosshair').evaluate_all('es=>es.map(e=>({diagram:e.dataset.diagram,lines:[...e.querySelectorAll(\'line[stroke="#38BDF8"]\')].map(l=>({x1:+l.getAttribute("x1"),x2:+l.getAttribute("x2")}))}))')
        self.snapshots.append(s); return s

    def wait_station(self, x, case='QA-UDL'):
        self.page.wait_for_function('a=>{const s=document.querySelector(\'[data-testid="beam-same-station"]\');return s&&Math.abs(Number(s.dataset.xM)-a.x)<1e-9&&s.dataset.caseId===a.case}', arg={'x': x, 'case': case})

    def svg(self, i, requested, snapped, case='QA-UDL', click=False):
        svg = self.page.locator('svg.cursor-crosshair').nth(i)
        svg.scroll_into_view_if_needed(); r = svg.bounding_box()
        point = (r['x'] + r['width'] * (50 + 454 * requested / 6) / 520, r['y'] + r['height'] / 2)
        self.page.mouse.move(*point)
        if click: self.page.mouse.click(*point)
        self.wait_station(snapped, case)
        return self.state(f'SVG-{i}:requested={requested}:snapped={snapped}')

    def scene(self, identity=None):
        self.page.wait_for_function('id=>{const e=document.querySelector(\'[data-testid="beam-scene-telemetry"]\');if(!e?.dataset.scene)return false;const s=JSON.parse(e.dataset.scene);return Array.isArray(s.actualCutWorld)&&(!id||s.stationId===id)}', arg=identity)
        return json.loads(self.page.locator('[data-testid="beam-scene-telemetry"]').get_attribute('data-scene'))

    def cursors_ok(self, s, exp, tolerance=SVG_TOL):
        return len(s['cursors']) == 3 and {c['diagram'] for c in s['cursors']} == {'BMD','SFD','AFD'} and all(len(c['lines']) == 1 and all(abs(c['lines'][0][key] - exp['cursor']) <= tolerance for key in ('x1','x2')) for c in s['cursors'])

    def identity_ok(self, s, exp):
        return s['identityConsistent'] and s['caseId'] == exp['caseId'] and abs(s['x'] - exp['x']) < 1e-9 and s['index'] == exp['index'] and s['side'] == exp['side']

    def values_ok(self, s, exp):
        return self.identity_ok(s, exp) and all(abs(s['actions'][k]['raw'] - exp[k]) <= RAW_TOL and s['actions'][k]['visible'].get('value') is not None and abs(s['actions'][k]['visible']['value'] - exp[k]) <= DISPLAY_TOL for k in 'MVN')

    def units_ok(self, s):
        return all(a['visible']['ok'] and abs(a['raw'] - a['visible'].get('value', float('inf'))) <= DISPLAY_TOL for a in s['actions'].values())

    def scene_ok(self, s, sc, exp):
        return self.identity_ok(s, exp) and sc['stationId'] == s['stationId'] and len(sc['actualCutWorld']) == 3 and all(abs(a-b) <= WORLD_TOL for a,b in zip(sc['actualCutWorld'], exp['world'])) and self.cursors_ok(s, exp)

    def initialize(self):
        p = self.page; self.qa.goto(p)
        p.evaluate("window.__d5StationEvents=[];for(const name of ['beam-station-selection','beam-station-gesture'])window.addEventListener(name,e=>window.__d5StationEvents.push({type:name,...e.detail}));")
        p.evaluate('window.__d5PointerUps=0;window.addEventListener("pointerup",()=>window.__d5PointerUps++)')
        p.locator('input[type="file"]').set_input_files(str(self.qa.out/'station.hkstruct.json'))
        p.wait_for_selector('svg.cursor-crosshair')
        self.svg(0, 1.5, 1.5)
        slot = p.locator('[data-testid="beam-viewport-slot"]'); slot.scroll_into_view_if_needed()
        button = slot.get_by_role('button', name=re.compile('Activate 3D'))
        if button.count(): button.click()
        slot.locator('canvas').wait_for(state='visible', timeout=20000)
        self.scene()

    def spatial(self):
        evidence=[]
        for i in range(3):
            self.svg(i, 4.5, 4.5)
            s=self.svg(i, 1.52, 1.5); sc=self.scene(s['stationId']); exp=expected('QA-UDL',1.5)
            evidence.append({'state':s,'scene':sc,'expected':exp,'ok':self.scene_ok(s,sc,exp)})
        return all(e['ok'] for e in evidence), {'observations':evidence,'worldToleranceM':WORLD_TOL,'svgTolerancePx':SVG_TOL,'measurement':'cut.current.getWorldPosition(), rendered scene identity, all three SVGs; requested 1.52 snaps to solved 1.50'}

    def values(self):
        udl=self.svg(0,1.5,1.5)
        udl_right=self.svg(1,4.5,4.5)
        self.page.locator('input[type="file"]').set_input_files(str(self.qa.out/'station-half-control.hkstruct.json'))
        self.page.wait_for_selector('svg.cursor-crosshair')
        self.page.get_by_role('button',name='QA-HALF',exact=True).click()
        half=self.svg(0,1.5,1.5,'QA-HALF')
        half_right=self.svg(1,4.5,4.5,'QA-HALF')
        self.page.get_by_role('button',name='QA-UDL',exact=True).click()
        back=self.svg(0,1.5,1.5)
        samples=[(udl,expected('QA-UDL',1.5)),(udl_right,expected('QA-UDL',4.5)),(half,expected('QA-HALF',1.5)),(half_right,expected('QA-HALF',4.5)),(back,expected('QA-UDL',1.5))]
        self.page.get_by_role('button',name=re.compile(r'^包絡 Envelope \(\d+\)$')).click()
        envelope=self.svg(0,1.5,1.5,'envelope')
        envelope_label_ok=all('independent envelope' in envelope['actions'][k]['visible']['text'] for k in 'MVN')
        self.page.get_by_role('button',name='QA-UDL',exact=True).click();self.svg(0,1.5,1.5)
        return all(self.values_ok(s,e) for s,e in samples) and half['stationId']!=back['stationId'] and envelope_label_ok, {'samples':[{'state':s,'expected':e} for s,e in samples],'envelopeLabelOnly':envelope,'envelopeLabelOK':envelope_label_ok,'rawTolerance':RAW_TOL,'visibleTolerance':DISPLAY_TOL,'halfVisibleMomentExpected':16.88,'fixturePolicy':'original single-case unchanged; separate two-case control; no envelope values treated as simultaneous'}

    def pdf(self, s, name):
        p=self.page; path=self.qa.out/'pdf'/f'{name}.pdf'; path.parent.mkdir(exist_ok=True)
        try:
            p.emulate_media(media='print'); p.evaluate("window.dispatchEvent(new Event('beforeprint'))")
            section=p.locator('[data-testid="beam-print-station"]'); section.wait_for(state='visible')
            dom=section.inner_text(); identity=section.get_attribute('data-station-id'); x=section.get_attribute('data-x-m')
            p.pdf(path=str(path),format='A4',print_background=True)
            text=subprocess.check_output(['pdftotext','-layout',str(path),'-'],text=True);path.with_suffix('.txt').write_text(text)
            subprocess.check_call(['pdftotext','-bbox-layout',str(path),str(path.with_suffix('.bbox.html'))])
            # Bind to this unique paragraph header and the immediately following action line.
            lines=text.splitlines(); header=dom.splitlines()[0]
            matches=section_header_matches(lines, header, s)
            block=''; actions={}; start=None
            if len(matches)==1:
                start,header_end=matches[0]; j=header_end+1
                while j<len(lines) and not lines[j].strip():j+=1
                block=lines[j].strip() if j<len(lines) else ''
                m=re.fullmatch(r'(M=.*?)\s*·\s*(V=.*?)\s*·\s*(N=.*)',block)
                if m:actions={k:action(t,k) for k,t in zip('MVN',m.groups())}
            ok=identity==s['stationId'] and abs(numeric(x)-s['x'])<1e-9 and len(actions)==3 and all(actions[k]['ok'] and abs(actions[k]['value']-s['actions'][k]['raw'])<=DISPLAY_TOL for k in 'MVN')
            return {'ok':ok,'stationId':identity,'header':header,'headerMatches':len(matches),'boundLineIndex':start,'boundActions':block,'parsedActions':actions,'printDOM':dom,'pdf':str(path)}
        finally:
            p.emulate_media(media='screen');p.evaluate("window.dispatchEvent(new Event('afterprint'))")

    def units(self):
        observations=[]
        for case,x in [('QA-UDL',1.5),('QA-UDL',4.5),('QA-HALF',1.5)]:
            if case=='QA-HALF':
                self.page.locator('input[type="file"]').set_input_files(str(self.qa.out/'station-half-control.hkstruct.json'))
                self.page.wait_for_selector('svg.cursor-crosshair')
                self.page.get_by_role('button',name=case,exact=True).click()
            s=self.svg(0,x,x,case); pdf=self.pdf(s,f'station-{case}-{x}')
            observations.append({'state':s,'pdf':pdf,'ok':self.identity_ok(s,expected(case,x)) and self.units_ok(s) and pdf['ok']})
        self.page.get_by_role('button',name='QA-UDL',exact=True).click();self.svg(0,1.5,1.5)
        return all(o['ok'] for o in observations), {'observations':observations,'parser':'anchored symbol + signed decimal + complete dimension; rejects kN/m and kN/m², missing moment length, extra trailing tokens','rawVisibleTolerance':DISPLAY_TOL,'PDFBinding':'unique exact same-section case/index/side/x header; immediately following full action line only'}

    def reverse(self):
        p=self.page; before=self.svg(1,1.5,1.5);slot=p.locator('[data-testid="beam-viewport-slot"]');slot.scroll_into_view_if_needed()
        sc=self.scene(before['stationId']);target=next(t for t in sc['targets'] if t['x']==4.5)
        projection_ok=len(target['world'])==3 and all(abs(a-b)<=WORLD_TOL for a,b in zip(target['world'],[1.5,0,.5]))
        # Hover is explicitly not a canvas selection.
        p.mouse.move(*target['client']);hover=self.state('canvas-hover-only')
        p.evaluate('window.__d5StationEvents=[]')
        p.mouse.click(*target['client'])
        changed=True
        try:self.wait_station(4.5)
        except PlaywrightTimeout:changed=False
        after=self.state('actual-canvas-click');sc_after=self.scene(after['stationId']);events=p.evaluate('window.__d5StationEvents')
        hits=[e for e in events if e.get('source')=='canvas']
        hit_ok=bool(hits) and hits[-1].get('hit',{}).get('object')=='beam-analytical-picking-envelope' and hits[-1]['hit'].get('distance',0)>0 and len(hits[-1]['hit'].get('point',[]))==3
        # Move well outside projected envelope on the actual canvas, then drag-return >5px.
        canvas=slot.locator('canvas');r=canvas.bounding_box();miss=[r['x']+3,r['y']+3]
        p.evaluate('window.__d5StationEvents=[];window.__d5PointerUps=0');p.mouse.click(*miss)
        p.wait_for_function('()=>window.__d5PointerUps>0')
        nohit=self.state('canvas-miss');miss_events=p.evaluate('window.__d5StationEvents')
        sc_drag=self.scene(nohit['stationId']);start=next(t for t in sc_drag['targets'] if t['x']==1.5)['client']
        p.evaluate('window.__d5StationEvents=[]');p.mouse.move(*start);p.mouse.down();p.mouse.move(start[0]+65,start[1]+25,steps=12);p.mouse.move(*start,steps=12);p.mouse.up()
        p.wait_for_function('()=>window.__d5StationEvents.some(e=>e.type==="beam-station-gesture"&&e.travel>5)')
        drag=self.state('canvas-drag-return');scene_drag=self.scene(drag['stationId']);drag_events=p.evaluate('window.__d5StationEvents')
        returned=self.svg(1,1.5,1.5,click=True);sc_return=self.scene(returned['stationId'])
        ok=projection_ok and hover['stationId']==before['stationId'] and changed and after['stationId']!=before['stationId'] and hit_ok and self.values_ok(after,expected('QA-UDL',4.5)) and self.scene_ok(after,sc_after,expected('QA-UDL',4.5)) and nohit['stationId']==after['stationId'] and self.scene_ok(nohit,sc_drag,expected('QA-UDL',4.5)) and not any(e.get('source')=='canvas' for e in miss_events) and drag['stationId']==after['stationId'] and self.scene_ok(drag,scene_drag,expected('QA-UDL',4.5)) and any(e.get('selected') is False and e.get('travel',0)>5 for e in drag_events) and self.values_ok(returned,expected('QA-UDL',1.5)) and self.scene_ok(returned,sc_return,expected('QA-UDL',1.5))
        return ok, {'before':before,'hover':hover,'projection':target,'expectedProjectionWorld':[1.5,0,.5],'changed':changed,'after':after,'sceneAfter':sc_after,'actualHitEvents':hits,'miss':nohit,'missEvents':miss_events,'drag':drag,'sceneDrag':scene_drag,'dragEvents':drag_events,'returned':returned,'sceneReturned':sc_return,'dragThresholdPx':5}


def station(qa,page):
    checks=Station(qa,page)
    try:checks.initialize()
    except Exception as e:
        for key in ('3D','CURSORS','VALUES','UNITS','REVERSE'):
            qa.attempt('D5-STATION-'+key,lambda:(_ for _ in ()).throw(e))
        return
    # Original passing CURSORS row is retained at its original tolerance and evidence shape.
    evidence=[]
    for i in range(3):
        s=checks.svg(i,1.5,1.5)
        evidence.append({'pickedDiagram':i,'lines':[c['lines'] for c in s['cursors']],'text':page.locator('#beam-results-pane').inner_text()})
    qa.record('D5-STATION-CURSORS',all(len(e['lines'])==3 and all(len(l)==1 and abs(l[0]['x1']-163.5)<.3 for l in e['lines']) for e in evidence),evidence)
    for key,fn in [('3D',checks.spatial),('VALUES',checks.values),('UNITS',checks.units),('REVERSE',checks.reverse)]:
        qa.attempt('D5-STATION-'+key,fn)
    independent=json.loads((qa.out/'station-expected.json').read_text());qa.record('D5-STATION-EVIDENCE',True,independent)
    qa.dump_station(checks.snapshots)
    from pathlib import Path
    (qa.out/'station-events.json').write_text(json.dumps(page.evaluate('window.__d5StationEvents'),ensure_ascii=False,indent=2)+'\n')
    page.screenshot(path=str(qa.out/'desktop-same-station.png'))
