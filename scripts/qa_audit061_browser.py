"""Browser acceptance for the four fixed audits. Python 3 + playwright + Chromium.
Usage: python scripts/qa_audit061_browser.py [https://.../hk-struct-viz/]
Without a URL, serves the existing dist/ locally at the production base path.
"""
import json
import re
import shutil
import sys
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from time import time_ns
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
APP_VERSION = json.loads((ROOT / 'package.json').read_text())['version']
VERSION_BADGE = re.compile(r'v' + re.escape(APP_VERSION) + r'\b')


@contextmanager
def target():
    if len(sys.argv) > 1:
        yield sys.argv[1].rstrip('/') + '/'
        return
    if not (ROOT / 'dist/index.html').is_file():
        raise RuntimeError('Build dist/ with npm run build first')
    class Quiet(SimpleHTTPRequestHandler):
        def log_message(self, *_):
            pass
    with TemporaryDirectory() as tmp:
        Path(tmp, 'hk-struct-viz').symlink_to(ROOT / 'dist', target_is_directory=True)
        with ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=tmp)) as srv:
            Thread(target=srv.serve_forever, daemon=True).start()
            try:
                yield f'http://127.0.0.1:{srv.server_port}/hk-struct-viz/'
            finally:
                srv.shutdown()


def test(base):
    anchors = {'beam': ('beam.shear.concrete', '0.8150'), 'slab': ('slab.linear.shear', '0.55756'), 'column': ('col.shear', '592.431'), 'wall': (None, '45')}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True, executable_path=shutil.which('chromium'), args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        ctx = browser.new_context(viewport={'width': 1380, 'height': 900}, permissions=['clipboard-read', 'clipboard-write'])
        page = ctx.new_page(); page.set_default_timeout(20000)
        errors = []; page.on('pageerror', lambda e: errors.append(str(e)))
        for element, (step, prefix) in anchors.items():
            fixture = json.loads((ROOT / f'src/data/audit061/{element}.json').read_text())
            page.set_viewport_size({'width': 1380, 'height': 900})
            page.goto(f'{base}?example=audit-{element}&acceptance={time_ns()}', wait_until='domcontentloaded')
            version = page.get_by_role('button', name=VERSION_BADGE); version.wait_for()
            expect(page.get_by_test_id('audit-open')).to_have_attribute('href', f'?example=audit-{element}')
            expect(page.get_by_test_id('audit-report')).to_have_attribute('href', re.compile(r'/v0\.6\.1/docs/audits/v0\.6\.1/'+element+r'\.md$'))
            if step:
                card = page.locator('[data-step="'+step+'"]')
                expect(card.locator('button').first).to_have_attribute('aria-expanded', 'true')
                assert prefix in card.text_content(), (element, card.inner_text()[:2000])
            else:
                expect(page.get_by_test_id('wall-candidate-INTERIOR_V_ZERO')).to_have_attribute('data-governing', 'true')
                expect(page.get_by_test_id('wall-action-M')).to_have_text('−45')
            with page.expect_download() as dl:
                page.get_by_role('button', name=re.compile('匯出|Export')).first.click()
            payload = json.loads(Path(dl.value.path()).read_text()); assert payload['version'] == APP_VERSION
            for k, v in fixture.items():
                assert payload[k] == v, (element, k)
            page.emulate_media(media='print')
            assert not page.get_by_test_id('audit-open').is_visible()
            sheet = page.locator('section.print\\:block:visible') if step else page.get_by_test_id('wall-governing-summary')
            assert prefix in sheet.first.text_content(), ('print', element)
            pdf = page.pdf(format='A4', print_background=True); assert pdf.startswith(b'%PDF-') and len(pdf)>5000
            page.emulate_media(media='screen')
            for width in [390, 360]:
                page.set_viewport_size({'width': width, 'height': 844})
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2'), ('overflow',element,width,page.evaluate('document.documentElement.scrollWidth'))
            if element == 'slab':
                cb = page.get_by_test_id('slab-shear-anchorage-confirmed'); expect(cb).to_be_checked(); cb.uncheck()
                expect(page.locator('[data-step="slab.linear.shear"]')).to_contain_text('WARN')
            if element == 'wall':
                station = page.get_by_test_id('wall-station-number'); station.fill('0'); station.press('Tab')
                expect(page.get_by_test_id('wall-action-M')).to_have_text('0'); expect(page.get_by_test_id('wall-governing-summary')).to_contain_text('45')
                page.get_by_role('button', name=re.compile('分享|Share')).first.click(); url = page.evaluate('navigator.clipboard.readText()'); assert '#state=' in url
                page.goto(url, wait_until='domcontentloaded'); expect(page.get_by_test_id('wall-station-number')).to_have_value('0'); expect(page.get_by_test_id('wall-governing-summary')).to_contain_text('45')
                page.get_by_role('button', name=VERSION_BADGE).click(); expect(page.get_by_text(re.compile('Four reproducible audits')).first).to_be_visible()
            print(f'PASS {element}: complete fixture, calculated screen/print, PDF and 390/360 px', flush=True)
        assert not errors, errors
        browser.close()


if __name__ == '__main__':
    with target() as url:
        print('Testing', url, flush=True)
        test(url)
