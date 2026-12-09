from playwright.sync_api import sync_playwright
from mobile_audit import OUT,URL,measure
import json,re
rs=[]
with sync_playwright() as p:
 for engine in ['chromium','webkit']:
  b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader']) if engine=='chromium' else p.webkit.launch(headless=True)
  for el in ['beam','slab']:
   c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
   page=c.new_page();req=[];page.on('request',lambda r:req.append(r.url));page.goto(URL,wait_until='domcontentloaded')
   page.get_by_role('button',name='v0.15.1',exact=True).wait_for()
   if el=='slab':page.get_by_role('button',name='樓板 Slab',exact=True).tap()
   page.get_by_role('button',name=re.compile('HK Podium Transfer Beam' if el=='beam' else '香港高層平台轉換板')).tap()
   page.get_by_test_id('transfer-'+el+'-banner').wait_for(state='attached');page.evaluate('scrollTo(0,0)');page.wait_for_timeout(800)
   if el=='beam':
    sec=page.locator('aside section').filter(has_text='PROVIDED STEEL').first
    num=sec.locator('div.font-mono > div').first
    decision=sec.locator('span').filter(has_text='足夠 PASS').first
   else:num=page.get_by_text(re.compile('n_ULS\\s*=')).first;decision=page.get_by_test_id('transfer-slab-banner')
   rs.append({'engine':engine,'element':el,'allRequestsAtTop':list(req),'threeRequestsAtTop':[u for u in req if re.search('vendor-three|vendor-r3f|Viewport3D',u)],'exactFirstNumericalRow':measure(num),'decisionBadgeOrBanner':measure(decision)})
   c.close()
  b.close()
(OUT/'final-network-rows.json').write_text(json.dumps(rs,ensure_ascii=False,indent=2))
