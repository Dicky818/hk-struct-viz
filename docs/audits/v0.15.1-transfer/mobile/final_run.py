from playwright.sync_api import sync_playwright
from pathlib import Path
import json,re
from mobile_audit import run,OUT,URL
allresults=[];hits=[]
with sync_playwright() as p:
 for engine in ['chromium','webkit']:
  browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader']) if engine=='chromium' else p.webkit.launch(headless=True)
  ctx=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
  page=ctx.new_page();page.goto(URL,wait_until='domcontentloaded');tab=page.get_by_role('button',name='樓板 Slab',exact=True);tab.wait_for()
  hit=tab.evaluate('''e=>{const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,h=document.elementFromPoint(x,y);return {box:{x:r.x,y:r.y,width:r.width,height:r.height},hitTag:h.tagName,hitText:h.innerText,insideButton:e.contains(h),isMobile:matchMedia('(max-width:1023px)').matches}}''')
  page.screenshot(path=str(OUT/f'final-{engine}-tab-before.png'));tab.tap();page.get_by_test_id('slab-workspace').wait_for()
  hit.update({'engine':engine,'actualTouchTap':'Playwright touchscreen.tap via Locator.tap','slabWorkspaceAttached':page.get_by_test_id('slab-workspace').count()==1,'presetButtonMatchedCN':page.get_by_role('button',name=re.compile('香港高層平台轉換板')).count(),'originalFailedRegexMatched':page.get_by_role('button',name=re.compile('HK.*Transfer Plate')).count()})
  page.screenshot(path=str(OUT/f'final-{engine}-tab-after.png'));hits.append(hit);ctx.close()
  for width in [390,360]:
   for el in ['beam','slab']:
    print('FINAL',engine,el,width,flush=True);r=run(browser,engine,el,width)
    r['scrollMethod']='first swipe: CDP touch; later wheel / destination JS clearly stated' if engine=='chromium' else 'simulated scrollBy / scrollTo; mobile WebKit wheel unsupported'
    (OUT/('final-'+r['id']+'.json')).write_text(json.dumps(r,ensure_ascii=False,indent=2));allresults.append(r);print('DONE',r.get('fatal','ok'),flush=True)
  browser.close()
(OUT/'final-raw.json').write_text(json.dumps(allresults,ensure_ascii=False,indent=2))
(OUT/'final-hit-tests.json').write_text(json.dumps(hits,ensure_ascii=False,indent=2))
