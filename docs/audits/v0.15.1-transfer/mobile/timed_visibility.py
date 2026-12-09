from playwright.sync_api import sync_playwright
from pathlib import Path
import time,json,re,statistics
from mobile_audit import OUT,URL,measure
rs=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 for el in ['beam','slab']:
  for repeat in range(1,4):
   c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True);page=c.new_page();page.goto(URL,wait_until='domcontentloaded');page.get_by_role('button',name='v0.15.1',exact=True).wait_for()
   if el=='slab':page.get_by_role('button',name='樓板 Slab',exact=True).tap()
   preset=page.get_by_role('button',name=re.compile('HK Podium Transfer Beam' if el=='beam' else '香港高層平台轉換板'))
   start=time.monotonic();preset.tap();page.get_by_test_id('transfer-'+el+'-banner').wait_for(state='attached')
   if el=='beam':num=page.locator('aside section').filter(has_text='PROVIDED STEEL').first.locator('div.font-mono > div').first
   else:num=page.get_by_text(re.compile(r'n_ULS\s*=')).first
   num.wait_for(state='attached');dom_ms=(time.monotonic()-start)*1000
   page.evaluate('scrollTo(0,0)');page.wait_for_timeout(500)
   top=measure(num);steps=[]
   def fully_visible(v):return v['viewportY']>=v['headerBottom'] and v['viewportY']+v['height']<=844
   while not fully_visible(measure(num)) and len(steps)<15:
    page.evaluate('scrollBy(0,420)');page.wait_for_timeout(250);v=measure(num)
    steps.append({'elapsedMs':round((time.monotonic()-start)*1000,2),'scrollY':v['scrollY'],'fullyVisible':fully_visible(v),'viewportY':v['viewportY']})
   finish=(time.monotonic()-start)*1000;end=measure(num);name=f'final-timed-{el}-{repeat}.png';page.screenshot(path=str(OUT/name))
   rs.append({'element':el,'repeat':repeat,'start':'immediately before preset touchscreen tap (warm app already loaded)','engine':'Chromium','viewport':'390x844','protocol':'reset scroll top after preset; settle 500 ms; simulated scrollBy(0,420) every 250 ms until complete numerical row is below sticky header and above viewport bottom','domAttachedMs':round(dom_ms,2),'firstFullyVisibleMs':round(finish,2),'top':top,'end':end,'steps':steps,'screenshot':name,'humanTime':False})
   c.close()
 b.close()
summary={el:{'n':3,'medianDomAttachedMs':statistics.median(r['domAttachedMs'] for r in rs if r['element']==el),'medianArtificiallyPacedVisibleMs':statistics.median(r['firstFullyVisibleMs'] for r in rs if r['element']==el)} for el in ['beam','slab']}
(OUT/'final-timed-visibility.json').write_text(json.dumps({'runs':rs,'summary':summary},ensure_ascii=False,indent=2));print(json.dumps(summary,indent=2))
