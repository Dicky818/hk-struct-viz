#!/usr/bin/env python3
"""Replay a synthetic valid → invalid → restored geometry sequence against a local build.
Arguments: --base URL --fixtures PATH (D1 browser fixtures) --out NEW_DIRECTORY.
Evidence is specific to the preview and its version. Does not change application state via JS.
"""
import argparse, hashlib, json, re, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

def digest(data): return hashlib.sha256(data).hexdigest()
def pdftext(page, target):
    page.emulate_media(media='print'); page.evaluate("window.dispatchEvent(new Event('beforeprint'))")
    page.pdf(path=str(target),format='A4',print_background=True)
    page.emulate_media(media='screen'); page.evaluate("window.dispatchEvent(new Event('afterprint'))")
    text=subprocess.check_output(['pdftotext','-layout',str(target),'-'],text=True)
    target.with_suffix('.txt').write_text(text); return text

def main():
    ap=argparse.ArgumentParser(); ap.add_argument('--base',required=True); ap.add_argument('--fixtures',required=True,type=Path); ap.add_argument('--out',required=True,type=Path); a=ap.parse_args()
    a.out.mkdir(parents=True,exist_ok=False); records=[]; errors=[]
    def row(id,passed,**detail):
        records.append(dict(id=id,ok=bool(passed),**detail)); print(('PASS ' if passed else 'FAIL ')+id,flush=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader']); version=browser.version
        for el,case,field in [('beam','TB-ENV-AB','depthMm'),('slab','TP-M800','thicknessMm')]:
            ctx=browser.new_context(viewport={'width':1440,'height':900},accept_downloads=True)
            ctx.add_init_script("Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async s=>{window.__captureShare=s}}})")
            p=ctx.new_page(); p.set_default_timeout(7000)
            def watch(page):
                page.on('pageerror',lambda ex: errors.append(str(ex)))
                page.on('dialog',lambda d: d.dismiss())
            watch(p); badge=f'[data-testid="transfer-{el}-verdict-badge"]'; stale='canvas,svg.cursor-crosshair,'+badge+', [data-print-step]';
            def load(payload):
                p.locator('input[type="file"]').set_input_files({'name':el+'.hkstruct.json','mimeType':'application/json','buffer':json.dumps(payload).encode()});p.wait_for_timeout(380)
            def state(page):
                al=page.get_by_role('alert').all_inner_texts(); n=page.locator(stale).count(); return {'alerts':al,'stale':n,'blocked':bool(re.search('BLOCKED',' '.join(al),re.I)) and n==0}
            try:
                p.goto(a.base,wait_until='networkidle'); base=json.loads((a.fixtures/(case+'.hkstruct.json')).read_text()); load(base); p.locator(badge).wait_for(); original=p.locator(badge).inner_text()
                row(el+'-valid',bool(original),badge=original,inputHash=digest(json.dumps(base,sort_keys=True).encode()));
                zero=json.loads(json.dumps(base)); zero['inputs'][field]=0; load(zero)
                # The native file reader and lazy workspace may not have rendered the new input yet.
                # Still require the expected alert, and independently count every stale result DOM node.
                try:p.locator(f'[data-testid="{el}-geometry-blocked"]').wait_for(state='visible',timeout=3000)
                except Exception:pass
                st=state(p);row('D5-INVALID-'+el+'-screen',st['blocked'],**st);p.screenshot(path=str(a.out/(el+'-zero.png')))
                text=pdftext(p,a.out/(el+'-zero.pdf')); compact=' '.join(text.split());ok='BLOCKED' in compact and not re.search(r'\bStatus\s*:\s*(?:PASS|WARN|FAIL|NOT ASSESSED)',compact,re.I) and 'Global Verdict:' not in compact
                row('D5-INVALID-'+el+'-print',ok,header=compact[:650],sha256=digest((a.out/(el+'-zero.pdf')).read_bytes()))
                with p.expect_download() as dl: p.get_by_role('button',name='匯出 Export',exact=True).click()
                dl.value.save_as(str(a.out/(el+'-saved.json'))); saved=json.loads((a.out/(el+'-saved.json')).read_text());load(saved);st=state(p);row(el+'-zero-export-reopen',st['blocked'] and saved['inputs'].get(field)==0,stored=saved['inputs'].get(field),**st)
                p.get_by_role('button',name=re.compile('分享|Share')).first.click(); p.wait_for_function('!!window.__captureShare'); link=p.evaluate('window.__captureShare'); fresh=ctx.new_page();watch(fresh);fresh.goto(link,wait_until='networkidle');fresh.wait_for_timeout(350);st=state(fresh);row(el+'-zero-fresh-share',st['blocked'] and '#state=' in link,**st);fresh.close()
                for label,v in [('omitted',None),('null',None),('negative',-10),('string','0')]:
                    obj=json.loads(json.dumps(base));
                    if label=='omitted':obj['inputs'].pop(field)
                    else:obj['inputs'][field]=v
                    load(obj);st=state(p);row(el+'-'+label,st['blocked'],**st)
                load(base);p.locator(badge).wait_for();restored=p.locator(badge).inner_text(); text=pdftext(p,a.out/(el+'-restored.pdf'));row(el+'-restore',restored==original and not p.get_by_role('alert').count() and re.search(r'Status\s*:\s*(FAIL|NOT ASSESSED|PASS|WARN)',' '.join(text.split())),badge=restored,sha256=digest((a.out/(el+'-restored.pdf')).read_bytes()))
            except Exception as ex:row(el+'-instrumentation',False,error=str(ex))
            finally:ctx.close()
        browser.close()
    row('page-errors',not errors,errors=errors)
    (a.out/'results.json').write_text(json.dumps(dict(browser=version,base=a.base,scriptSHA256=digest(Path(__file__).read_bytes()),passed=sum(r['ok'] for r in records),executed=len(records),results=records),ensure_ascii=False,indent=2)+'\n'); return int(not all(r['ok'] for r in records))
if __name__=='__main__':raise SystemExit(main())
