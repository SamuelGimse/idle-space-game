"""Exercise real multi-touch flight through Chromium's touch input pipeline."""
import json
from argparse import ArgumentParser
import subprocess
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
JOURNAL = 'idle-space-game:home-checkpoint-v1:42e-meals:phase5-mining:eva:starter-deck-v4'

def fixture():
    code = """
      import {createStarterHome} from './src/content/home.ts';
      import {CrewSession} from './src/sim/session.ts';
      const s=new CrewSession(createStarterHome());s.director.setClock(420);s.toggleManualFlight();
      for(let n=0;n<3000&&!s.manualFlightReady;n++)s.tick(1/30);
      if(!s.manualFlightReady)throw Error('Pilot never arrived');
      const v=s.snapshot();v.systems.position={x:10000,y:10000};
      console.log(JSON.stringify({version:1,revision:1,current:v,previous:null}));
    """
    return json.loads(subprocess.check_output(['node','--input-type=module','-e',code],cwd=ROOT,text=True))

def run(browser, url, width, height):
    c=browser.new_context(viewport={'width':width,'height':height},has_touch=True,is_mobile=True)
    c.add_init_script(f'localStorage.setItem({json.dumps(JOURNAL)},{json.dumps(json.dumps(fixture()))})')
    page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.clock.install(time=0);page.clock.pause_at(0);page.goto(url)
    pad=page.get_by_role('region',name='Touch flight controls')
    expect(pad).to_be_visible();page.clock.run_for(100)
    for button in pad.get_by_role('button').all():
        box=button.bounding_box();assert box and box['width']>=44 and box['height']>=44
        assert box['x']>=0 and box['y']>=0 and box['x']+box['width']<=width and box['y']+box['height']<=height,box
    out=ROOT/'qa-output'/'touch-flight';out.mkdir(parents=True,exist_ok=True)
    page.screenshot(path=out/f'controls-{width}x{height}.png')
    client=c.new_cdp_session(page)
    def point(name, ident):
        box=pad.get_by_role('button',name=name,exact=True).bounding_box()
        return {'id':ident,'x':box['x']+box['width']/2,'y':box['y']+box['height']/2}
    def touch(kind, points):client.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':points})
    def speed():return float(page.locator('.flight-instrument.compact .speed strong').inner_text())
    def stop():
        pad.get_by_role('button',name='Brake ship').tap();page.clock.run_for(4000);assert speed()==0,speed()
    forward=point('Thrust up',1);right=point('Thrust right',2)
    touch('touchStart',[forward,right]);page.clock.run_for(1200);assert speed()>0
    touch('touchEnd',[right]);touch('touchEnd',[])
    coast=speed();page.clock.run_for(900);assert abs(speed()-coast)<0.2,(speed(),coast)
    stop()
    touch('touchStart',[forward]);page.clock.run_for(300)
    brake_point=point('Brake ship',2)
    touch('touchStart',[forward,brake_point]);touch('touchEnd',[forward])
    page.clock.run_for(4000);assert speed()==0
    touch('touchEnd',[]);page.clock.run_for(500);assert speed()==0
    # Capture survives dragging off the pad; cancellation releases thrust.
    touch('touchStart',[forward]);page.clock.run_for(300)
    touch('touchMove',[dict(forward,x=width-8,y=8)]);page.clock.run_for(300)
    touch('touchCancel',[]);coast=speed();page.clock.run_for(800);assert abs(speed()-coast)<0.2
    stop()
    # A hidden tab, loss of focus and removal of the controls all release held inputs.
    for lifecycle in ['hidden','blur','menu']:
        touch('touchStart',[forward]);page.clock.run_for(300)
        if lifecycle=='hidden':
            page.evaluate("Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'))")
            page.evaluate("Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'))")
        elif lifecycle=='blur':page.evaluate("window.dispatchEvent(new Event('blur'))")
        else:
            page.get_by_role('button',name='Menu',exact=True).click();expect(pad).to_have_count(0)
            page.get_by_role('button',name='Dismiss ship menu').click(position={'x':3,'y':3})
            expect(pad).to_be_visible()
        touch('touchEnd',[]);coast=speed();page.clock.run_for(800);assert abs(speed()-coast)<0.2,(lifecycle,speed(),coast)
        stop()
    touch('touchStart',[forward]);page.clock.run_for(100)
    turn=point('Turn ship right',2)
    touch('touchStart',[forward,turn]);page.clock.run_for(500)
    touch('touchEnd',[forward]);touch('touchEnd',[]);page.clock.run_for(6000)
    record=page.evaluate('(key)=>JSON.parse(localStorage.getItem(key))',JOURNAL)
    assert record['current']['systems'].get('heading',0)==1,record['current']['systems'].get('heading')
    pad.get_by_role('button',name='Turn ship left').tap();page.clock.run_for(6000)
    record=page.evaluate('(key)=>JSON.parse(localStorage.getItem(key))',JOURNAL)
    assert record['current']['systems'].get('heading',0)==0
    page.get_by_role('button',name='Exit manual mode',exact=True).click();expect(pad).to_have_count(0)
    assert not errors,errors
    out=ROOT/'qa-output'/'touch-flight';out.mkdir(parents=True,exist_ok=True)
    page.screenshot(path=out/f'flight-{width}x{height}.png');c.close();print('Touch flight passed',width,height,flush=True)

def main():
    parser=ArgumentParser();parser.add_argument('--url');args=parser.parse_args()
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=ROOT))
    Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as p:
            b=p.chromium.launch()
            for w,h in [(320,568),(390,844),(844,390),(768,1024)]:
                run(b,args.url or f'http://127.0.0.1:{server.server_port}/dist/?starter=1',w,h)
            b.close()
    finally:server.shutdown()
if __name__=='__main__':main()
