"""Staircase acceptance against independent v0.7.0 values, not JS outputs.
Build with npm run build. Run python3 scripts/qa_stair070_browser.py [Pages URL].
Dependencies: Python playwright, Chromium, Poppler pdftotext.
"""
import json
import math
import re
import shutil
import subprocess
import tempfile
from pathlib import Path
from time import time_ns
from playwright.sync_api import expect, sync_playwright
from qa_audit061_browser import APP_VERSION, ROOT, VERSION_BADGE, target

FIXTURE = json.loads((ROOT / 'src/data/stair070.json').read_text())
REFERENCE = json.loads((ROOT / 'docs/audits/v0.7.0/stair_reference_expected.json').read_text())


def near(value, expected, atol=1e-7):
    assert math.isclose(float(value), expected, rel_tol=1e-8, abs_tol=atol), (value, expected)


def verify(base):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True, executable_path=shutil.which('chromium'),
            args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        ctx = browser.new_context(viewport={'width': 1360, 'height': 900}, permissions=['clipboard-read', 'clipboard-write'])
        page = ctx.new_page(); page.set_default_timeout(20000)
        failures = []; page.on('pageerror', lambda e: failures.append(str(e)))
        page.on('console', lambda msg: failures.append(msg.text) if msg.type=='error' and re.search(r'(TypeError|ReferenceError|RangeError|THREE\.WebGLRenderer: Error)',msg.text) else None)
        tid = page.get_by_test_id
        nav = page.get_by_role('navigation', name=re.compile('Elements'))
        def exported():
            with page.expect_download() as d:
                page.get_by_role('button', name=re.compile('匯出|Export')).first.click()
            return json.loads(Path(d.value.path()).read_text())
        def upload(payload):
            page.locator('input[type=file]').set_input_files({'name':'flight.hkstruct.json', 'mimeType':'application/json','buffer':json.dumps(payload).encode()})
        def check_station(case='fixed', ratio='0.25'):
            sample=REFERENCE[case]['stations'][ratio]
            for symbol, field in [('M','mKNm'),('V','vKN'),('N','nKN')]:
                near(tid('stair-action-'+symbol).get_attribute('data-value'), sample[field]); near(tid('stair-diagram-'+field).get_attribute('data-x-m'), sample['xM'])
            near(tid('stair-same-station').get_attribute('data-x-m'),sample['xM'])
            near(tid('stair-schematic-cut').get_attribute('data-world-x-m'), REFERENCE[case]['offsetM']+sample['xM'])
        def edit(field, value):
            control=tid('stair-input-'+field); control.fill(value); control.press('Tab')
        def range_input(testid, value):
            tid(testid).evaluate("(el,v)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,String(v));el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));}",value)
        page.goto(f'{base}?example=stair-flight&acceptance={time_ns()}',wait_until='domcontentloaded')
        expect(page.get_by_role('button',name=VERSION_BADGE)).to_be_visible()
        expect(tid('audit-report')).to_have_attribute('href',re.compile(r'/v0\.7\.0/docs/audits/v0\.7\.0/staircase\.md$'))
        expect(nav.locator('[aria-current=page]')).to_contain_text(re.compile('Stair|樓梯',re.I))
        expect(tid('stair-viewport')).to_have_attribute('data-renderer','webgl'); expect(tid('stair-viewport').locator('canvas')).to_be_visible()
        expect(tid('stair-workings')).to_contain_text('6.6.1'); expect(tid('stair-workings')).to_contain_text('Table 3.9')
        payload = exported(); assert payload['version']==APP_VERSION
        for key, value in FIXTURE.items(): assert payload[key]==value, key
        check_station(); expect(tid('stair-viewport').locator('canvas')).to_be_visible(); print('PASS fixed project, WebGL canvas, independent simultaneous M/V/N and primary references', flush=True)
        for r in ['0','0.5','0.75','1','0.25']:
            range_input('stair-station-slider',r); check_station(ratio=r)
        tid('stair-diagram-nKN').press('End'); check_station(ratio='1'); tid('stair-diagram-mKNm').press('Home'); check_station(ratio='0')
        # Switch explicitly to the vector view: the same verified physical cut is used for print.
        tid('stair-toggle-schematic').click(); expect(tid('stair-schematic')).to_be_visible(); expect(tid('stair-viewport')).to_have_attribute('data-renderer','svg')
        range_input('stair-station-slider',.25); check_station()
        edit('widthM','2.40'); expect(tid('stair-input-widthM')).to_have_value('2.40'); check_station('widthOnly')
        expect(tid('stair-value-reactions')).to_contain_text(f"{REFERENCE['widthOnly']['wholeReactionKN']:.4f}")
        edit('widthM','1.20'); tid('stair-self-weight').uncheck(); check_station('selfWeightOff'); expect(tid('stair-global-summary')).to_contain_text(f"{REFERENCE['selfWeightOff']['maxMoment']:.3f}")
        tid('stair-self-weight').check(); edit('supportLeftMm','300'); edit('supportRightMm','300'); check_station('clearPlusDepth')
        upload(FIXTURE); expect(tid('stair-input-supportRightMm')).to_have_value('150.00'); edit('goingMm','150.01'); expect(tid('stair-workspace')).to_have_attribute('data-analysis-valid','true'); expect(tid('stair-diagram-vKN')).to_be_visible()
        upload(FIXTURE); expect(tid('stair-input-goingMm')).to_have_value('300.00'); check_station()
        print('PASS synchronised five stations, keyboard-controlled diagrams, SVG, width/self-weight/bearing/decimal changes',flush=True)
        edit_station=tid('stair-station-input'); edit_station.fill('2.70'); edit_station.press('Tab'); check_station(ratio='0.75'); before_share=exported()
        page.get_by_role('button',name=re.compile('分享|Share')).first.click(); link=page.evaluate('navigator.clipboard.readText()'); assert '#state=' in link
        page.goto(base+'?example=audit-beam'+link[link.index('#state='):],wait_until='domcontentloaded'); check_station(ratio='0.75')
        page.set_viewport_size({'width':390,'height':844}); saved_hash=page.evaluate('location.hash')
        page.get_by_role('navigation',name=re.compile('Stair workspace navigation')).get_by_role('link',name=re.compile('Model')).click()
        assert page.evaluate('location.hash') == saved_hash; page.reload(wait_until='domcontentloaded'); check_station(ratio='0.75')
        round_trip=exported(); near(round_trip['stationRatio'],.75); assert round_trip['stationRatio']==before_share['stationRatio'] and round_trip['inputs']==before_share['inputs']==FIXTURE['inputs'], (before_share,round_trip)
        for width in [360,390,768,1360]:
            page.set_viewport_size({'width':width,'height':844}); assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2'), (width,page.evaluate('document.documentElement.scrollWidth'))
            expect(nav.locator('[aria-current=page]')).to_be_visible()
        page.emulate_media(media='print'); expect(tid('stair-print-inputs')).to_be_visible(); expect(tid('stair-schematic')).to_be_visible(); expect(tid('stair-actions')).to_be_visible(); expect(tid('stair-inputs')).to_be_hidden()
        with tempfile.TemporaryDirectory() as tmp:
            pdfpath=Path(tmp,'flight.pdf'); page.pdf(path=str(pdfpath),format='A4',print_background=True)
            printed=subprocess.check_output(['pdftotext','-layout',str(pdfpath),'-'],text=True)
            for evidence in ['2.700','21.921','14.524','7.262','Table 3.9','NOT ASSESSED']:
                assert evidence in printed, ('print',evidence)
            assert 'HKStructViz' in printed and pdfpath.stat().st_size>5000
        page.emulate_media(media='screen'); print('PASS shared hash survives mobile jumps/reload, hash precedence, saved station, four viewports, actual A4 PDF and scope',flush=True)
        broken={**FIXTURE,'inputs':{k:v for k,v in FIXTURE['inputs'].items() if k!='waistMm'}}; upload(broken)
        expect(tid('stair-blocked')).to_be_visible(); expect(tid('stair-actions')).to_have_count(0); expect(tid('stair-visuals')).to_have_count(0)
        expect(page.get_by_role('button',name=re.compile('匯出|Export')).first).to_be_disabled()
        page.emulate_media(media='print'); expect(tid('stair-blocked')).to_be_visible(); expect(tid('stair-workings')).to_have_count(0); page.emulate_media(media='screen')
        upload(FIXTURE); check_station()
        for element in ['beam','column','slab','wall','staircase']:
            tgt=nav.get_by_role('button',name=re.compile(element,re.I)); tgt.click(); expect(tgt).to_have_attribute('aria-current','page')
        check_station(); assert not failures,failures
        print('PASS invalid import/print fail closed, recovery and all five tabs; no uncaught browser errors',flush=True)
        browser.close()

if __name__=='__main__':
    with target() as url:
        print('Testing',url,flush=True); verify(url)
