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

def fixture(legacy_steering=False):
    code = """
      import {createStarterHome} from './src/content/home.ts';
      import {CrewSession} from './src/sim/session.ts';
      const s=new CrewSession(createStarterHome());s.director.setClock(420);s.toggleManualFlight();
      for(let n=0;n<3000&&!s.manualFlightReady;n++)s.tick(1/30);
      if(!s.manualFlightReady)throw Error('Pilot never arrived');
      const v=s.snapshot();v.systems.position={x:10000,y:10000};
      console.log(JSON.stringify({version:1,revision:1,current:v,previous:null}));
    """
    saved=json.loads(subprocess.check_output(['node','--input-type=module','-e',code],cwd=ROOT,text=True))
    if legacy_steering:
        saved['current']['systems']['heading']=0.375
        saved['current']['systems']['steering']={'velocity':0.45,'target':1.75}
    return saved

def run(browser, url, width, height):
    c=browser.new_context(viewport={'width':width,'height':height},has_touch=True,is_mobile=True)
    c.set_default_navigation_timeout(60000)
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
    heading=record['current']['systems'].get('heading',0)
    assert heading==1,heading
    assert record['current']['systems']['velocity']['y']<0
    assert abs(record['current']['systems']['velocity']['x'])<0.01
    # Holding a curved arrow issues one immediate quarter turn, without repeat.
    left=point('Turn ship left',1)
    touch('touchStart',[left]);page.clock.run_for(800);touch('touchEnd',[])
    page.clock.run_for(6000)
    record=page.evaluate('(key)=>JSON.parse(localStorage.getItem(key))',JOURNAL)
    changed=record['current']['systems'].get('heading',0)
    assert changed==0,(heading,changed)
    assert 'steering' not in record['current']['systems']
    page.reload();expect(pad).to_be_visible();page.clock.run_for(6000)
    resumed=page.evaluate('(key)=>JSON.parse(localStorage.getItem(key))',JOURNAL)
    assert resumed['current']['systems'].get('heading',0)==changed
    page.get_by_role('button',name='Exit manual mode',exact=True).click();expect(pad).to_have_count(0)
    assert not errors,errors
    out=ROOT/'qa-output'/'touch-flight';out.mkdir(parents=True,exist_ok=True)
    page.screenshot(path=out/f'flight-{width}x{height}.png');c.close();print('Touch flight passed',width,height,flush=True)

def run_keyboard(browser,url):
    context=browser.new_context(viewport={'width':1440,'height':900})
    context.set_default_navigation_timeout(60000)
    played=fixture(legacy_steering=True)
    context.add_init_script(f'localStorage.setItem({json.dumps(JOURNAL)},{json.dumps(json.dumps(played))})')
    page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.clock.install(time=0);page.clock.pause_at(0);page.goto(url)
    expect(page.get_by_role('button',name='Exit manual mode',exact=True)).to_be_visible()
    page.clock.run_for(100)
    page.keyboard.down('w');page.clock.run_for(1000)
    page.keyboard.down('d');page.clock.run_for(1200)
    page.keyboard.up('d');page.keyboard.up('w');page.clock.run_for(6000)
    def snapshot():
        page.get_by_role('button',name='Menu',exact=True).click()
        page.get_by_role('button',name='Settings',exact=True).click()
        with page.expect_download() as download:
            page.get_by_role('button',name='Save file',exact=True).click()
        state=json.loads(Path(download.value.path()).read_text(encoding='utf-8'))['systems']
        page.get_by_role('button',name='Close panel',exact=True).click()
        return state
    saved=snapshot()
    assert saved['heading']==0.375,saved['heading']
    assert saved['velocity']['x']>0 and saved['velocity']['y']<0,{'velocity':saved['velocity'],'position':saved['position'],'damage':saved['damage'],'heading':saved['heading']}
    assert 'steering' not in saved
    page.keyboard.press('e');page.clock.run_for(100)
    turned=snapshot()
    assert turned['heading']==1.375,turned['heading']
    assert turned['velocity']==saved['velocity'],(turned['velocity'],saved['velocity'])
    page.keyboard.press('Space');page.clock.run_for(6000)
    stopped=snapshot()
    assert stopped['velocity']=={'x':0,'y':0},stopped['velocity']
    assert stopped['heading']==turned['heading']
    assert not errors,errors
    context.close();print('Classic keyboard flight and continuous-save compatibility passed',flush=True)


def main():
    parser=ArgumentParser();parser.add_argument('--url');args=parser.parse_args()
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=ROOT))
    Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as p:
            b=p.chromium.launch()
            for w,h in [(320,568),(390,844),(844,390),(768,1024)]:
                run(b,args.url or f'http://127.0.0.1:{server.server_port}/dist/?starter=1',w,h)
            run_keyboard(b,args.url or f'http://127.0.0.1:{server.server_port}/dist/?starter=1')
            b.close()
    finally:server.shutdown()
if __name__=='__main__':main()
