"""Reproduce the v0.15.0 CDP lab profiles. Requires Python Playwright and Chromium.

python scripts/benchmark_transfer_ui.py --out /tmp/hkstruct-lab --runs 3
Raw JSON is kept outside the deployed application. Run without other heavy browser jobs.
"""
import argparse
import json
import re
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
VERSION = json.loads((ROOT/'package.json').read_text())['version']
LOAD_JS = r'''(() => {
 const m=window.__p={kpi:null,draw:null,context:null,lcp:[],shifts:[],long:[]}; performance.setResourceTimingBufferSize(600);
 for(const [kind,key] of [['largest-contentful-paint','lcp'],['layout-shift','shifts'],['longtask','long']]) new PerformanceObserver(list=>{for(const x of list.getEntries()){if(kind==='largest-contentful-paint')m[key].push([x.startTime,x.element?.tagName,(x.element?.innerText||'').slice(0,90)]);else if(kind==='layout-shift'&&!x.hadRecentInput)m[key].push([x.startTime,x.value,(x.sources||[]).map(s=>s.node?.tagName||'')]);else if(kind==='longtask')m[key].push([x.startTime,x.duration]);}}).observe({type:kind,buffered:true});
 const mo=new MutationObserver(()=>{if(document.querySelector('nav[aria-label*="Beam calculation"]')){m.kpi=performance.now();mo.disconnect()}});mo.observe(document,{subtree:true,childList:true});
 const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){const gl=get.call(this,type,...args);if(gl && /webgl/i.test(type) && m.context===null)m.context=performance.now();return gl;};
 const proto=WebGL2RenderingContext.prototype,orig={};for(const n of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){orig[n]=proto[n];proto[n]=function(...a){if(m.draw===null){m.draw=performance.now();for(const k in orig)proto[k]=orig[k]}return orig[n].apply(this,a)}}
})()'''
SNAP_JS = r'''()=>{const n=performance.getEntriesByType('navigation')[0],r=performance.getEntriesByType('resource');return {p:window.__p,nav:n.toJSON(),res:r.map(x=>[x.name.replace(location.origin+location.pathname,''),x.transferSize,x.encodedBodySize,x.decodedBodySize,x.startTime,x.responseEnd,x.initiatorType,x.responseStatus]),paints:performance.getEntriesByType('paint').map(e=>[e.name,e.startTime]),canvasY:document.querySelector('canvas')?.getBoundingClientRect().top,slotY:document.querySelector('[data-testid="beam-viewport-slot"]')?.getBoundingClientRect().top,canvasCount:document.querySelectorAll('canvas').length,stop:performance.now()}}'''
INTERACT_JS = r'''(()=>{const d=window.__i={calls:0,events:[],input:[]};const pr=WebGL2RenderingContext.prototype;
 for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const fn=pr[k];pr[k]=function(...a){d.calls++;if(this.canvas.dataset.labDrawn!=='1')this.canvas.dataset.labDrawn='1';return fn.apply(this,a)}}
 new PerformanceObserver(list=>{for(const e of list.getEntries())if(e.interactionId)d.events.push({name:e.name,id:e.interactionId,start:e.startTime,duration:e.duration,processing:e.processingEnd-e.processingStart,delay:e.processingStart-e.startTime})}).observe({type:'event',buffered:true,durationThreshold:16});
 document.addEventListener('keydown',e=>{if(!e.key.startsWith('Arrow')||e.target.type!=='range')return;const tm=e.timeStamp,b=document.querySelector('[data-testid="transfer-beam-banner"],[data-testid="transfer-slab-banner"]'),before=b?.innerText,row={key:e.key,t:tm,from:e.target.value};d.input.push(row);const o=new MutationObserver(()=>{if(b?.innerText!==before){row.dom=performance.now()-tm;row.to=e.target.value;o.disconnect();requestAnimationFrame(()=>requestAnimationFrame(()=>row.paintProxy=performance.now()-tm));}});if(b)o.observe(b,{subtree:true,childList:true,characterData:true});},true);
})()'''
IDLE_JS = '''()=>new Promise(resolve=>{let last=performance.now(),first=last,lastDraw=window.__i.calls,rows=[];const cb=t=>{let calls=window.__i.calls;rows.push([+(t-last).toFixed(2),calls-lastDraw]);last=t;lastDraw=calls;if(t-first<2100||rows.length<10)requestAnimationFrame(cb);else resolve(rows.slice(1))};requestAnimationFrame(cb)})'''


def save(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')


def open_lab(pw, profile, init):
    mobile = profile == 'mobile'
    b = pw.chromium.launch(headless=True, executable_path=shutil.which('chromium'), args=['--no-sandbox','--enable-unsafe-swiftshader'])
    ctx = b.new_context(viewport={'width':390 if mobile else 1440, 'height':844 if mobile else 900}, device_scale_factor=2 if mobile else 1, is_mobile=mobile, has_touch=mobile)
    ctx.add_init_script(script=init)
    pg = ctx.new_page(); cdp = ctx.new_cdp_session(pg); cdp.send('Network.enable')
    if mobile:
        cdp.send('Network.emulateNetworkConditions', dict(offline=False, latency=150, downloadThroughput=1600000/8, uploadThroughput=750000/8, connectionType='cellular4g'))
        cdp.send('Emulation.setCPUThrottlingRate', {'rate':4})
    return b, ctx, pg, cdp


def navigate(pg, url):
    response = pg.goto(url, wait_until='domcontentloaded', timeout=90000)
    assert response and response.ok, url
    pg.get_by_role('button', name=re.compile(r'^v'+re.escape(VERSION)+r'\b')).wait_for()


def no_mobile_model(d):
    return not (d['p']['context'] or d['p']['draw'] or d['canvasCount'] or any(re.search(r'vendor-(three|r3f)|BeamViewport3D', r[0], re.I) for r in d['res']))


def load_pair(pw, args, i, profile):
    b,ctx,pg,c = open_lab(pw, profile, LOAD_JS); errors=[]; pg.on('pageerror',lambda e:errors.append(str(e)))
    c.send('Network.clearBrowserCache')
    for cache in ['cold','warm']:
        if cache == 'warm': pg.goto('about:blank')
        navigate(pg,args.url); pg.wait_for_function('window.__p.kpi',timeout=90000)
        if profile == 'desktop': pg.wait_for_function('window.__p.draw',timeout=90000)
        pg.evaluate('document.fonts.ready.then(()=>true)'); pg.wait_for_timeout(1600)
        d=pg.evaluate(SNAP_JS); d.update(scenario=profile, cache=cache,run=i,version=VERSION,browser=b.version,errors=errors[:],entry=pg.locator('script[type="module"][src]').first.get_attribute('src'))
        save(args.out/f'load-{profile}-{cache}-{i}.json',d)
        assert not errors and (profile!='mobile' or no_mobile_model(d)), (profile,'unexpected mobile model / JS error',errors)
        print(profile,i,cache,'KPI',round(d['p']['kpi']),'draw',d['p']['draw'],'bytes',d['nav']['transferSize']+sum(x[1] for x in d['res']),flush=True)
    # No 3D assets were touched by either mobile navigation so far. Fresh first activation in this cache.
    if profile == 'mobile':
        mark=pg.get_by_test_id('beam-viewport-slot').evaluate("s=>{let t=performance.now();s.scrollIntoView({block:'center',behavior:'instant'});return t}")
        pg.wait_for_function('window.__p.draw',timeout=90000); d=pg.evaluate(SNAP_JS)
        assert d['p']['context']>=mark and d['p']['draw']>=mark and not errors
        save(args.out/f'activate-mobile-{i}.json',dict(run=i,trigger=mark,elapsed=d['p']['draw']-mark,fromNavigation=d['p']['draw'],resources=d['res'],errors=errors))
        print('mobile first activation',round(d['p']['draw']-mark),'ms',flush=True)
    ctx.close(); b.close()


def interact(pw,args,profile):
    b,ctx,pg,_=open_lab(pw,profile,INTERACT_JS); errors=[]; pg.on('pageerror',lambda e:errors.append(str(e))); navigate(pg,args.url); pg.wait_for_load_state('networkidle')
    for el,preset,field in [('beam','HK Podium Transfer Beam','梁總深 Overall Depth h'),('slab','香港高層平台轉換板','轉換板厚度 h (1000–3500)')]:
        if el=='slab': pg.get_by_role('button',name='樓板 Slab',exact=True).click()
        pg.get_by_role('button',name=re.compile(preset)).first.click(); banner=pg.get_by_test_id('transfer-'+el+'-banner'); banner.wait_for();pg.wait_for_timeout(700)
        slot=pg.get_by_test_id(el+'-viewport-slot');slot.evaluate("s=>s.scrollIntoView({block:'center',behavior:'instant'})")
        canvas=slot.locator('canvas'); canvas.wait_for();box=canvas.bounding_box();assert box and box['y']<pg.viewport_size['height'] and box['y']+box['height']>0
        # Verify a real draw on this canvas before calling it idle, not a detached/unmounted scene.
        pg.wait_for_function("id=>document.querySelector('[data-testid='+id+'] canvas')?.dataset.labDrawn==='1'",arg=el+'-viewport-slot'); pg.wait_for_timeout(1200); idle=pg.evaluate(IDLE_JS)
        canv=canvas.evaluate('c=>{let gl=c.getContext("webgl2"),db=gl.getExtension("WEBGL_debug_renderer_info");return [c.width,c.height,db?gl.getParameter(db.UNMASKED_RENDERER_WEBGL):null]}')
        sl=pg.get_by_text(field,exact=True).first.locator('xpath=../..').locator('input[type=range]').first
        sl.scroll_into_view_if_needed();sl.focus();pg.wait_for_timeout(350); pg.evaluate('window.__i.events=[];window.__i.input=[]'); before=banner.inner_text()
        for key in ['ArrowRight','ArrowLeft']*5: pg.keyboard.press(key); pg.wait_for_timeout(300)
        pg.wait_for_timeout(850); d=pg.evaluate('()=>({events:window.__i.events,input:window.__i.input})'); restored=before==banner.inner_text()
        save(args.out/f'interact-{profile}-{el}.json',dict(profile=profile,element=el,canvas=canv,idle=idle,resultRestored=restored,errors=errors[:],eventThresholdMs=16,**d))
        assert restored and len(d['input'])==10 and all('dom' in x and x['to']!=x['from'] for x in d['input']) and not errors,(el,d,errors)
        print(profile,el,'keydowns',[x['duration'] for x in d['events'] if x['name']=='keydown'],'DOM',[round(x['dom']) for x in d['input']], 'idle calls',sum(x[1] for x in idle),flush=True)
    ctx.close(); b.close()


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__); p.add_argument('--url',default='https://dicky818.github.io/hk-struct-viz/');p.add_argument('--out',type=Path,required=True);p.add_argument('--runs',type=int,default=3);p.add_argument('--mode',choices=['all','load','interact'],default='all');p.add_argument('--profiles',nargs='+',choices=['mobile','desktop'],default=['desktop','mobile']);args=p.parse_args();args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        if args.mode!='interact':
            for i in range(1,args.runs+1):
                for profile in args.profiles:load_pair(pw,args,i,profile)
        if args.mode!='load':
            for profile in args.profiles:interact(pw,args,profile)
