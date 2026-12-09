#!/usr/bin/env python3
"""Release acceptance, not a solver benchmark or FPS certification.

    python3 scripts/qa_transfer_performance.py --url https://host/hk-struct-viz/
    python3 scripts/qa_transfer_performance.py  # serves EXISTING dist read-only

Requires Python Playwright, Chromium and pdftotext (poppler-utils).
No build, product changes, deployment, or persistent browser profile. Exercises
real transfer presets at desktop/390px, typed updates, JSON roundtrip/reload,
print before mobile 3D activation, scroll activation, orbit, modes and hover.
Assertions use observable state/parity, not fixed engineering answers or FPS.
"""
import argparse
import json
import re
import shutil
import subprocess
import sys
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from time import monotonic, time_ns
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
VERSION = json.loads((ROOT / 'package.json').read_text())['version']
VERSION_BADGE = re.compile(r'v' + re.escape(VERSION) + r'\b')
CASES = {
    'beam': {
        'preset': re.compile(r'HK Podium Transfer Beam'),
        'field': re.compile(r'總深度 h|Overall Depth h|總梁深 h|Beam Depth h|截面高度 h'),
        'key': 'depthMm',
    },
    'slab': {
        'preset': re.compile(r'香港高層平台轉換板|HK.*Transfer Plate'),
        'field': re.compile(r'轉換板厚度 h|Transfer Plate Depth h'),
        'key': 'thicknessMm',
    },
}


@contextmanager
def target(url):
    if url:
        yield url
        return
    if not (ROOT / 'dist/index.html').is_file():
        raise RuntimeError('No existing dist/index.html; ask release owner to build first, or pass --url')

    class Quiet(SimpleHTTPRequestHandler):
        def log_message(self, *_):
            pass

    with TemporaryDirectory(prefix='hksv-qa-') as tmp:
        Path(tmp, 'hk-struct-viz').symlink_to(ROOT / 'dist', target_is_directory=True)
        with ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=tmp)) as srv:
            Thread(target=srv.serve_forever, daemon=True).start()
            try:
                yield f'http://127.0.0.1:{srv.server_port}/hk-struct-viz/'
            finally:
                srv.shutdown()


def clean_url(base):
    parts = urlsplit(base)
    # Do not let an example deep link override the real preset or reload state.
    query = [(k, v) for k, v in parse_qsl(parts.query) if k not in ('example', 'acceptance')]
    query.append(('acceptance', str(time_ns())))
    return urlunsplit((parts.scheme, parts.netloc, parts.path, urlencode(query), ''))


def export(page, element):
    with page.expect_download() as download:
        page.get_by_role('button', name=re.compile(r'匯出|Export')).first.click()
    payload = json.loads(Path(download.value.path()).read_text())
    assert payload['version'] == VERSION, ('export version', payload.get('version'), VERSION)
    assert payload['element'] == element, ('export element', payload.get('element'), element)
    assert isinstance(payload.get('inputs'), dict), 'Missing exported inputs'
    return payload


def sheet(page, element):
    return page.locator('section').filter(has=page.get_by_role(
        'heading', name=re.compile(r'Reinforced Concrete ' + element.title() + r' Design Calculation Sheet'),
        include_hidden=True)).first


def current_geometry(text, element, geometry):
    # A repeated geometry in a workings row must not mask a stale header.
    label = r'bw\s*=\s*\d+(?:\.\d+)?\s*×\s*h' if element == 'beam' else r'Panel:[^|]+\|\s*h'
    return re.search(label + r'\s*=\s*' + re.escape(str(geometry)) + r'(?=\s*mm)', text)


def print_snapshot(page, element):
    slot = page.get_by_test_id(element + '-viewport-slot')
    activated = slot.get_attribute('data-activated')
    page.emulate_media(media='print')
    try:
        calculation = sheet(page, element)
        expect(calculation).to_be_visible()
        expect(calculation).to_contain_text('Version: v' + VERSION)
        rows = calculation.locator('[data-print-step]')
        assert rows.count() > 0, 'Print has no calculation steps'
        text = calculation.inner_text()
        assert not re.search(r'\b(?:NaN|Infinity)\b', text), 'Non-finite print value'
        expect(slot).to_have_attribute('data-visible', 'false')
        expect(slot).to_have_attribute('data-activated', activated)
        if activated == 'false':
            expect(slot.locator('canvas')).to_have_count(0)
        return text
    finally:
        page.emulate_media(media='null')  # release emulation; PDF must select native print CSS
        expect(sheet(page, element)).to_have_count(0)


def native_print(page, element, geometry):
    """Native Ctrl-P lifecycle must create/remove the CURRENT sheet synchronously."""
    expect(sheet(page, element)).to_have_count(0)
    result = page.evaluate('''element => {
      const sheets = () => [...document.querySelectorAll('section')].filter(s =>
        s.querySelector('h1')?.textContent.includes('Concrete ' + element + ' Design Calculation Sheet'));
      window.dispatchEvent(new Event('beforeprint'));
      const found = sheets();
      const result = {count: found.length, text: found[0]?.textContent ?? '',
        steps: found[0]?.querySelectorAll('[data-print-step]').length ?? 0};
      window.dispatchEvent(new Event('afterprint'));
      result.remaining = sheets().length;
      return result;
    }''', element.title())
    assert result['count'] == 1 and result['steps'] > 0, ('beforeprint not synchronous', result)
    assert result['remaining'] == 0, 'afterprint did not synchronously remove A4 subtree'
    assert 'Version: v' + VERSION in result['text'], 'Native sheet has stale version'
    assert current_geometry(result['text'], element, geometry), 'Native sheet has stale geometry'


def native_pdf(page, element, geometry):
    """Call PDF from screen, never pre-activate 3D or pre-mount via print media."""
    expect(sheet(page, element)).to_have_count(0)
    slot = page.get_by_test_id(element + '-viewport-slot')
    activated = slot.get_attribute('data-activated')
    data = page.pdf(format='A4', print_background=True)
    assert data.startswith(b'%PDF-'), 'Chromium did not generate a PDF'
    with TemporaryDirectory(prefix='hksv-pdf-') as tmp:
        path = Path(tmp, 'calculation.pdf')
        path.write_bytes(data)
        # Physical two-column layout interleaves the version label and value
        # with the left header. Logical text order preserves label/value pairs.
        text = subprocess.run(['pdftotext', '-raw', str(path), '-'], check=True,
                              capture_output=True, text=True).stdout
    normalized = re.sub(r'\s+', ' ', text)
    assert f'Concrete {element.title()} Design Calculation Sheet' in normalized, 'Native PDF missing A4 heading'
    assert 'Version: v' + VERSION in normalized, 'Native PDF missing current version'
    assert current_geometry(normalized, element, geometry), 'Native PDF has stale geometry'
    assert 'Calculation Steps & Numerical Substitution' in normalized, 'Native PDF missing numerical workings'
    assert '2013' in normalized and re.search(r'6\.9\b', normalized), 'Native PDF missing CoP/transfer provenance'
    assert 'Disclaimer' in normalized, 'Native PDF clipped before the disclaimer footer'
    assert not re.search(r'\b(?:NaN|Infinity)\b', normalized), 'Non-finite PDF value'
    expect(sheet(page, element)).to_have_count(0)
    expect(slot).to_have_attribute('data-activated', activated)
    if activated == 'false':
        expect(slot.locator('canvas')).to_have_count(0)


def no_overflow(page):
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 2'), (
        'horizontal overflow', page.evaluate('document.documentElement.scrollWidth'),
        page.evaluate('innerWidth'))


def changelog(page):
    page.get_by_role('button', name=VERSION_BADGE).first.click()
    current = page.locator('article').filter(has=page.get_by_text('v' + VERSION, exact=True))
    expect(current).to_have_count(1)
    expect(current).to_contain_text('CURRENT')
    older = page.locator('article').filter(has_not_text='CURRENT').last
    assert older.count(), 'No older changelog entry'
    older.scroll_into_view_if_needed()
    expect(older).to_be_in_viewport()
    assert re.search(r'v\d+\.\d+\.\d+', older.inner_text()), 'Older version missing'
    assert older.locator('li').count(), 'Older changelog has no release details'
    no_overflow(page)
    page.get_by_role('button', name=re.compile(r'關閉|Close', re.I)).first.click()
    expect(current).to_have_count(0)


def transfer_parity(page, element):
    """Compare displayed numerical substitution TeX with its own printed row.

    This verifies presentation provenance only: it deliberately does not compute
    expected engineering values using the product's solver.
    """
    cards = page.locator(f'[data-step^="{element}.transfer"]')
    assert cards.count(), ('Missing transfer calculation cards', element)
    captured = {}
    for card in cards.all():
        step_id = card.get_attribute('data-step')
        toggle = card.locator('button').first
        if toggle.get_attribute('aria-expanded') != 'true':
            toggle.click()
        expect(toggle).to_have_attribute('aria-expanded', 'true')
        screen_tex = card.locator('annotation[encoding="application/x-tex"]').all_text_contents()
        assert screen_tex, ('No readable transfer formulas', step_id)
        captured[step_id] = screen_tex
    page.emulate_media(media='print')
    try:
        calculation = sheet(page, element)
        expect(calculation).to_be_visible()
        # Detailed working groups can have their own following print rows.
        print_tex = calculation.locator('annotation[encoding="application/x-tex"]').all_text_contents()
        for step_id, screen_tex in captured.items():
            expect(calculation.locator(f'[data-print-step="{step_id}"]')).to_have_count(1)
            assert all(tex in print_tex for tex in screen_tex), ('screen/print formula mismatch', step_id)
    finally:
        page.emulate_media(media='null')  # release emulation; PDF must select native print CSS
        expect(sheet(page, element)).to_have_count(0)


def orbit(page, slot, mobile):
    canvas = slot.locator('canvas')
    expect(canvas).to_be_visible()
    before = canvas.screenshot()
    box = canvas.bounding_box()
    assert box and box['width'] > 0 and box['height'] > 0, 'Empty 3D canvas'
    x, y = box['x'] + box['width'] * .45, box['y'] + box['height'] * .55
    if mobile:
        cdp = page.context.new_cdp_session(page)
        try:
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
            for offset in (15, 30, 45, 60):
                cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x + offset, 'y': y + 15}]})
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        finally:
            cdp.detach()
    else:
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x + 70, y + 20, steps=8)
        page.mouse.up()
    # A bounded condition check, not a frame-rate/timing acceptance threshold.
    deadline = monotonic() + 10
    while canvas.screenshot() == before:
        if monotonic() >= deadline:
            raise AssertionError('Orbit gesture caused no observable canvas change')
    expect(slot).to_have_attribute('data-visible', 'true')


def modes_and_hover(page, element, slot):
    for pattern in (r'變形|Deformed', r'雲圖|Heatmap', r'Rebar'):
        button = page.get_by_role('button', name=re.compile(pattern, re.I)).first
        button.click()
        slot.scroll_into_view_if_needed()
        expect(slot.locator('canvas')).to_be_visible()
    # Only charts with a real implemented mouse-move contract, not all SVGs.
    workspace = page.get_by_test_id(element + '-workspace')
    chart = workspace.locator('svg.cursor-crosshair').first
    expect(chart).to_be_visible()
    chart.scroll_into_view_if_needed()
    chart.hover(position={'x': 80, 'y': 45})
    expect(workspace).to_contain_text(re.compile(r'x\s*=\s*\d+(?:\.\d+)?\s*m', re.I))
    page.mouse.move(0, 0)


def acceptance(browser, base, element, width):
    mobile = width == 390
    ctx = browser.new_context(viewport={'width': width, 'height': 844 if mobile else 900},
                              has_touch=mobile, is_mobile=mobile, accept_downloads=True)
    page = ctx.new_page()
    page.set_default_timeout(20000)
    errors = []
    page.on('pageerror', lambda error: errors.append('pageerror: ' + str(error)))
    page.on('console', lambda message: errors.append('console: ' + message.text) if message.type == 'error' else None)
    page.on('dialog', lambda dialog: (errors.append('unexpected dialog: ' + dialog.message), dialog.dismiss()))
    try:
        response = page.goto(clean_url(base), wait_until='domcontentloaded', timeout=60000)
        assert response and response.ok, ('HTTP', response.status if response else None)
        expect(page.get_by_role('button', name=VERSION_BADGE).first).to_be_visible()
        if element == 'slab':
            page.get_by_role('button', name=re.compile(r'樓板 Slab|^Slab$')).first.click()
        case = CASES[element]
        # Presets update a SPA hash; assert rendered state below rather than
        # awaiting a browser navigation that never loads a new document.
        page.get_by_role('button', name=case['preset']).first.click(no_wait_after=True)
        banner = page.get_by_test_id('transfer-' + element + '-banner')
        expect(banner).to_be_attached()  # must not scroll/activate the offscreen slot
        slot = page.get_by_test_id(element + '-viewport-slot')
        expect(slot).to_be_attached()
        if mobile:
            expect(slot).not_to_be_in_viewport()
            expect(slot).to_have_attribute('data-activated', 'false')
            expect(slot.locator('canvas')).to_have_count(0)
        field = page.get_by_role('textbox', name=case['field']).first
        expect(field).to_have_count(1)
        # Number editors synchronize preset drafts in a React effect. The
        # banner can commit one render earlier; wait for the real state value.
        original = export(page, element)
        original_value = original['inputs'][case['key']]
        expect(field).to_have_value(re.compile(r'^' + re.escape(str(original_value)) + r'(?:\.0+)?$'))
        original_display = field.input_value()
        initial_geometry = int(float(original_display))
        # First native PDF is from ordinary screen, before any print emulation.
        native_pdf(page, element, initial_geometry)
        native_print(page, element, initial_geometry)
        baseline = print_snapshot(page, element)
        if mobile:
            expect(slot).to_have_attribute('data-activated', 'false')
            expect(slot.locator('canvas')).to_have_count(0)
        # One supported slider step, derived from this actual UI control.
        slider = field.locator('xpath=../../..').locator('input[type="range"]')
        step = float(slider.get_attribute('step'))
        maximum = float(slider.get_attribute('max'))
        changed_value = original_value + step if original_value + step <= maximum else original_value - step
        changed_value = int(changed_value)
        old_banner = banner.text_content()
        field.fill(str(changed_value))
        # Assert before blur: a valid direct edit must update current state now.
        expect(banner).not_to_have_text(old_banner)
        expect(field).to_be_focused()
        native_print(page, element, changed_value)
        native_pdf(page, element, changed_value)
        updated = print_snapshot(page, element)
        assert updated != baseline, 'Print retained stale preset results after edit'
        assert str(changed_value) in updated, 'Edited geometry absent from print'
        field.press('Tab')
        edited = export(page, element)
        assert edited['inputs'][case['key']] == changed_value, 'Edit absent from exported state'
        page.locator('input[type="file"]').set_input_files({
            'name': f'{element}.hkstruct.json', 'mimeType': 'application/json',
            'buffer': json.dumps(original).encode(),
        })
        expect(field).to_have_value(original_display)
        assert export(page, element)['inputs'] == original['inputs'], 'Imported inputs differ'
        assert print_snapshot(page, element) == baseline, 'Imported print differs from original'
        page.reload(wait_until='domcontentloaded')
        expect(page.get_by_role('button', name=VERSION_BADGE).first).to_be_visible()
        expect(field).to_have_value(original_display)
        assert export(page, element)['inputs'] == original['inputs'], 'Reloaded inputs differ'
        assert print_snapshot(page, element) == baseline, 'Reloaded print differs from original'
        if mobile:
            expect(slot).to_have_attribute('data-activated', 'false')
        slot.scroll_into_view_if_needed()
        expect(slot).to_have_attribute('data-activated', 'true')
        expect(slot).to_have_attribute('data-visible', 'true')
        expect(slot.locator('canvas')).to_be_visible()
        orbit(page, slot, mobile)
        modes_and_hover(page, element, slot)
        transfer_parity(page, element)
        assert print_snapshot(page, element) == baseline, 'View interactions changed calculation print'
        changelog(page)
        no_overflow(page)
        assert not errors, errors
        print(f'PASS {element} {width}px: preset; immediate edit; export/import/reload/print parity; '
              f'{"pre-activation print; touch" if mobile else "mouse"} orbit; modes; hover; transfer formulas; changelog; no runtime errors/overflow', flush=True)
    finally:
        ctx.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--url', help='Local static/preview or live URL; otherwise serve existing dist read-only')
    args = parser.parse_args()
    if not shutil.which('pdftotext'):
        raise RuntimeError('pdftotext is required for native PDF content acceptance (install poppler-utils)')
    with target(args.url) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True, executable_path=shutil.which('chromium') or None,
                                     args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        try:
            print(f'Acceptance target: {base}; required package version: v{VERSION}; Chromium', flush=True)
            failures = []
            for width in (1440, 390):
                for element in CASES:
                    print(f'RUN {element} {width}px', flush=True)
                    try:
                        acceptance(browser, base, element, width)
                    except Exception as error:
                        failures.append(f'{element} {width}px: {type(error).__name__}: {error}')
                        print('CASE FAIL ' + failures[-1], file=sys.stderr, flush=True)
            if failures:
                raise AssertionError(f'{len(failures)}/4 browser cases failed: ' + '; '.join(failures))
            print('PASS 4/4 browser cases. This is UI acceptance, not independent engineering or FPS certification.', flush=True)
        finally:
            browser.close()


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        print(f'FAIL: {type(error).__name__}: {error}', file=sys.stderr, flush=True)
        raise
