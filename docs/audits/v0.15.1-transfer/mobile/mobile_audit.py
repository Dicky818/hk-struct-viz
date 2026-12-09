#!/usr/bin/env python3
"""Read-only public v0.15.1 audit. All output stays beside this script.
Run: python3 mobile_audit.py. Python Playwright + /usr/bin/chromium + installed WebKit.
Chromium gestures use browser CDP touch, not DOM-dispatched touch events.
WebKit continuous gestures are real mouse input; touch tap is supported, touch drag is not.
Mobile WebKit wheel is unsupported: scroll geometry uses explicitly simulated scrollBy.
"""
import json,re,time,subprocess,hashlib,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright
OUT=Path(__file__).resolve().parent
URL='https://dicky818.github.io/hk-struct-viz/'

def measure(loc):
 return loc.evaluate('''e=>{const r=e.getBoundingClientRect(), h=document.querySelector('header')?.getBoundingClientRect().bottom||0; const st=getComputedStyle(e);return {text:e.innerText,y:r.top+scrollY,viewportY:r.top,height:r.height,width:r.width,scrollY,headerBottom:h,visiblePixels:Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,h)),display:st.display}}''')
def state(page,el):
 return page.get_by_test_id(el+'-viewport-slot').evaluate('e=>({activated:e.dataset.activated,visible:e.dataset.visible,canvas:e.querySelectorAll("canvas").length,y:e.getBoundingClientRect().top+scrollY})')
def shot(page,name):
 page.screenshot(path=str(OUT/(name+'.png')))
 return name+'.png'
def scroll_step(page,engine,delta=420):
 if engine=='chromium':
  page.mouse.move(page.evaluate('innerWidth')-15,700);page.mouse.wheel(0,delta)
 else:page.evaluate('(d)=>scrollBy(0,d)',delta)
def gesture(page,engine,x,y,dx,dy,steps=20):
 if engine=='chromium':
  c=page.context.new_cdp_session(page)
  c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
  for i in range(1,steps+1):
   c.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+dx*i/steps,'y':y+dy*i/steps}]});page.wait_for_timeout(20)
  c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});c.detach()
 else:
  page.mouse.move(x,y);page.mouse.down()
  for i in range(1,steps+1): page.mouse.move(x+dx*i/steps,y+dy*i/steps);page.wait_for_timeout(20)
  page.mouse.up()

def run(browser,engine,el,width):
 name=f'{engine}-{el}-{width}'
 ctx=browser.new_context(viewport={'width':width,'height':844 if width==390 else 800},is_mobile=True,has_touch=True,device_scale_factor=1,accept_downloads=True)
 page=ctx.new_page();page.set_default_timeout(25000)
 errors=[];requests=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('request',lambda r:requests.append({'url':r.url,'ms':round(time.monotonic()*1000)}))
 result={'id':name,'engine':engine,'browserVersion':browser.version,'element':el,'viewport':{'width':width,'height':844 if width==390 else 800},'url':URL,'startedUTC':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime()),'gestureMethod':'CDP browser touch' if engine=='chromium' else 'Playwright mouse drag / wheel; browser touch tap','screenshots':[]}
 try:
  response=page.goto(URL,wait_until='domcontentloaded',timeout=60000)
  page.get_by_role('button',name='v0.15.1',exact=True).wait_for()
  result['httpStatus']=response.status
  if el=='slab':page.get_by_role('button',name='樓板 Slab',exact=True).tap()
  preset=page.get_by_role('button',name=re.compile('HK Podium Transfer Beam' if el=='beam' else '香港高層平台轉換板|HK.*Transfer Plate'))
  preset.tap();page.get_by_test_id('transfer-'+el+'-banner').wait_for(state='attached')
  page.evaluate('scrollTo(0,0)');page.wait_for_timeout(700)
  main=page.get_by_test_id(el+'-workspace')
  kpi=main.locator(':scope > section > div.grid').first
  if el=='beam':
   early=main.locator('aside section').filter(has_text='PROVIDED STEEL').first
   numerical=early.locator('div.font-mono').first
  else:
   early=main.get_by_text(re.compile(r'n_ULS\s*=')).first
   numerical=early
  banner=page.get_by_test_id('transfer-'+el+'-banner')
  nav=main.locator('nav')
  result['targetsAtTop']={'firstComputedOrDecision':measure(early),'firstNumerical':measure(numerical),'kpi':measure(kpi),'transferBanner':measure(banner)}
  result['navs']=nav.evaluate_all('els=>els.map(e=>({text:e.innerText,y:e.getBoundingClientRect().top+scrollY,links:[...e.querySelectorAll("button,a")].map(a=>({text:a.innerText,height:a.getBoundingClientRect().height,width:a.getBoundingClientRect().width}))}))')
  result['top']={'scrollY':page.evaluate('scrollY'),'scrollWidth':page.evaluate('document.documentElement.scrollWidth'),'innerWidth':page.evaluate('innerWidth'),'slot':state(page,el),'threeRequests':[r for r in requests if re.search(r'Three|three-vendor|Viewport3D',r['url'])]}
  result['screenshots'].append(shot(page,name+'-top'))
  # One user scroll: touch swipe for Chromium, real browser wheel for WebKit.
  if engine=='chromium':gesture(page,engine,width-15,700,0,-420)
  else:scroll_step(page,engine)
  page.wait_for_timeout(500)
  result['firstScroll']={'scrollY':page.evaluate('scrollY'),'early':measure(early),'kpi':measure(kpi),'slot':state(page,el)}
  result['screenshots'].append(shot(page,name+'-first-scroll'))
  # Measured destination excludes the sticky header and keeps full target visible.
  steps=[]
  while measure(numerical)['visiblePixels']<min(measure(numerical)['height'],30) and len(steps)<20:
   scroll_step(page,engine);page.wait_for_timeout(180)
   steps.append(page.evaluate('scrollY'))
  result['firstValueReached']={'additionalWheelSteps':len(steps),'scrollPositions':steps,'target':measure(numerical),'slot':state(page,el)}
  result['screenshots'].append(shot(page,name+'-first-value'))
  if width==360:return result
  # Continuous geometry slider drag, before visiting 3D.
  field=page.get_by_role('textbox',name=re.compile(r'Overall Depth h' if el=='beam' else '轉換板厚度 h|Transfer Plate Depth h')).first
  slider=field.locator('xpath=ancestor::div[input[@type="range"]][1]').locator('input[type=range]')
  page.evaluate('(y)=>scrollTo(0,y)',measure(slider)['y']-350);page.wait_for_timeout(200)
  before=field.input_value();before_banner=banner.inner_text()
  slider.evaluate('e=>{window.__drag=[];e.addEventListener("input",evt=>window.__drag.push({value:e.value,t:performance.now(),trusted:evt.isTrusted}));}')
  box=slider.bounding_box();minimum=float(slider.get_attribute('min'));maximum=float(slider.get_attribute('max'));val=float(before)
  x=box['x']+8+(box['width']-16)*(val-minimum)/(maximum-minimum);y=box['y']+box['height']/2
  gesture(page,engine,x,y,min(55,box['x']+box['width']-9-x),0)
  page.wait_for_timeout(300)
  result['drag']={'before':before,'after':field.input_value(),'inputEvents':page.evaluate('window.__drag'),'bannerChanged':before_banner!=banner.inner_text(),'slotAfter':state(page,el)}
  # Actual Chromium PDF from screen before 3D. WebKit native API unsupported, separate simulated hook.
  page.evaluate('''()=>{window.__printEvents=[];for(const n of ['beforeprint','afterprint'])addEventListener(n,e=>window.__printEvents.push({type:n,trusted:e.isTrusted,t:performance.now()}));}''')
  result['print']={'beforeSlot':state(page,el)}
  if engine=='chromium':
   path=OUT/(name+'.pdf');page.pdf(path=str(path),format='A4',print_background=True)
   text=subprocess.check_output(['pdftotext','-raw',str(path),'-'],text=True)
   (OUT/(name+'-pdf.txt')).write_text(text)
   result['print'].update({'status':'actual Chromium PDF generated','pdf':path.name,'bytes':path.stat().st_size,'events':page.evaluate('window.__printEvents'),'hasVersion':'v0.15.1' in text,'hasCurrentGeometry':bool(re.search(r'h\s*=\s*'+re.escape(str(int(float(field.input_value())))),text)),'hasCalculationSteps':'Calculation Steps' in text,'pages':subprocess.check_output(['pdfinfo',str(path)],text=True),'afterSlot':state(page,el)})
  else:
   try:page.pdf(path=str(OUT/(name+'.pdf')));result['print']['nativeApi']='unexpected supported'
   except Exception as e:result['print']['nativeApi']=str(e)
   page.evaluate('window.print()');page.wait_for_timeout(150)
   result['print']['windowPrintEvents']=page.evaluate('window.__printEvents')
   result['print']['simulation']=page.evaluate('''()=>{dispatchEvent(new Event('beforeprint'));const rows=document.querySelectorAll('[data-print-step]').length;const text=document.body.innerText;dispatchEvent(new Event('afterprint'));return {rows,hasVersion:text.includes('v0.15.1'),remaining:document.querySelectorAll('[data-print-step]').length}}''')
   result['print']['status']='Linux WebKit hooks only; no native PDF / iOS AirPrint verified'
  # Center KPI / navigation destination and live touch orbit.
  page.evaluate('(y)=>scrollTo(0,y)',measure(kpi)['y']-280);page.wait_for_timeout(200)
  result['kpiDestination']={'kpi':measure(kpi),'slot':state(page,el)}
  result['screenshots'].append(shot(page,name+'-kpi'))
  slot=page.get_by_test_id(el+'-viewport-slot')
  page.evaluate('(y)=>scrollTo(0,y)',measure(slot)['y']-280)
  slot.locator('canvas').wait_for();page.wait_for_timeout(1000)
  result['activation']={'slot':state(page,el),'threeRequests':[r for r in requests if re.search(r'Three|three-vendor|Viewport3D',r['url'])]}
  canvas=slot.locator('canvas');a=canvas.screenshot();(OUT/(name+'-orbit-before.png')).write_bytes(a)
  box=canvas.bounding_box();startscroll=page.evaluate('scrollY')
  gesture(page,engine,box['x']+box['width']*.4,box['y']+box['height']*.5,65,20)
  page.wait_for_timeout(500);bb=canvas.screenshot();(OUT/(name+'-orbit-after.png')).write_bytes(bb)
  result['orbit']={'imageChanged':a!=bb,'beforeHash':hashlib.sha256(a).hexdigest(),'afterHash':hashlib.sha256(bb).hexdigest(),'scrollDelta':page.evaluate('scrollY')-startscroll,'method':result['gestureMethod']}
  # Working links are downstream, not a top result quick jump.
  if el=='beam':
   button=nav.get_by_role('button',name=re.compile('有效深度')).first
   button.tap();page.wait_for_timeout(350)
   result['workingsTap']={'scrollY':page.evaluate('scrollY'),'focused':page.evaluate('document.activeElement?.textContent'),'target':measure(page.locator('[id="trace-beam.geometry.depth"]')),'hash':page.evaluate('location.hash')}
   result['screenshots'].append(shot(page,name+'-workings'))
  return result
 except Exception as e:
  result['fatal']=str(e);result['traceback']=traceback.format_exc();shot(page,name+'-failure');return result
 finally:
  result['runtimeErrors']=errors
  (OUT/(name+'.json')).write_text(json.dumps(result,ensure_ascii=False,indent=2))
  ctx.close()

if __name__=='__main__':
 allresults=[]
 with sync_playwright() as p:
  for engine in ['chromium','webkit']:
   browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader']) if engine=='chromium' else p.webkit.launch(headless=True)
   for width in [390,360]:
    for el in ['beam','slab']:
     print('RUN',engine,el,width,flush=True);r=run(browser,engine,el,width);allresults.append(r);print('DONE',r.get('fatal','ok'),flush=True)
   browser.close()
 (OUT/'raw.json').write_text(json.dumps(allresults,ensure_ascii=False,indent=2))
