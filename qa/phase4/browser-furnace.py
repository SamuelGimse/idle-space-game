"""Seeded browser regression: canonical iron and real powered furnace emission."""
import json
import re
import runpy
import subprocess
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
BASE = runpy.run_path(str(Path(__file__).with_name('browser-starter-progression.py')))
INDUSTRY = runpy.run_path(str(Path(__file__).with_name('browser-industry.py')))

def fixtures():
    code = """
      import { CrewSession } from './src/sim/session.ts';
      import { createStarterHome } from './src/content/home.ts';
      const make = () => {
        const session = new CrewSession(createStarterHome(false)); const saved = session.snapshot();
        saved.production.stock = { ironOre: 8, ironBar: 30, copperBar: 20 };
        session.restore(saved); session.director.setClock(420); return session;
      };
      const until = (s,done) => { for(let step=0;step<6000&&!done();step++)s.tick(0.1); if(!done())throw Error(s.status); };
      const s = make(); s.requestSmelting('R06'); until(s,()=>s.furnaceWorking);
      const nativeHot=s.snapshot(); const nativeJob=nativeHot.production.orders.find(o=>o.recipeId==='R06');
      s.setProductionPaused(nativeJob.id,true); const nativeCold=s.snapshot();
      s.setProductionPaused(nativeJob.id,false); s.systems.restore({...s.systems.snapshot(),solarEnabled:false,batteryCharge:0}); const noPower=s.snapshot();
      const extra=make(); if(!extra.shipRooms.some(room=>extra.requestIndustryRecipe('R02',room.id)))throw Error('No furnace site');
      const unit=extra.industry.snapshot().machines.find(m=>m.id.startsWith('machine:'));
      until(extra,()=>extra.industry.machine(unit.id).installed);
      extra.requestIndustryRecipe('R06',unit.roomId,unit.id); until(extra,()=>extra.workingFurnaces.includes(unit.id));
      const extraHot=extra.snapshot(); const extraJob=extraHot.production.orders.find(o=>o.stationId===unit.id&&o.recipeId==='R06');
      extra.setProductionPaused(extraJob.id,true); const extraCold=extra.snapshot();
      process.stdout.write(JSON.stringify({nativeHot,nativeCold,noPower,extraHot,extraCold,unit:extra.industry.machine(unit.id)}));
    """
    result = subprocess.run(['node','--experimental-strip-types','--input-type=module'],input=code,text=True,capture_output=True,cwd=ROOT)
    if result.returncode:raise RuntimeError(result.stderr)
    return json.loads(result.stdout)

def sample(page, unit):
    return page.locator('canvas.deck').evaluate("""(canvas,unit) => {
      const scale=Math.min(canvas.width/712,canvas.height/544,4);
      const x=(canvas.width-712*scale)/2+(88+unit.point.x*16)*scale;
      const y=(canvas.height-544*scale)/2+(48+unit.point.y*16)*scale;
      const pixels=canvas.getContext('2d').getImageData(Math.round(x),Math.round(y),Math.floor(unit.width*16*scale),Math.floor(unit.height*16*scale)).data;
      let warm=0;for(let i=0;i<pixels.length;i+=4)warm+=Math.max(0,pixels[i]-pixels[i+2]);
      return warm/(pixels.length/4);
    }""",unit)

def run(origin, output):
    data=fixtures(); readings={}
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True)
        context=browser.new_context(viewport={'width':1440,'height':900},accept_downloads=True)
        page=context.new_page();errors=[];page.on('pageerror',lambda error: errors.append(str(error)))
        page.clock.install();page.goto(origin+'/?starter=1&debug=1');expect(page.locator('canvas.deck')).to_be_visible()
        native={'point':{'x':15,'y':22},'width':3,'height':3}
        for label in ['nativeCold','nativeHot','noPower']:
            BASE['import_save'](page,data[label]);BASE['button'](page,'Fit ship').click();BASE['button'](page,'Close menu').click();page.clock.run_for(100)
            readings[label]=sample(page,native)
            page.screenshot(path=output/(label+'.png'))
        assert readings['nativeHot']>readings['nativeCold']+2,readings
        assert readings['noPower']<readings['nativeHot']-2,readings
        BASE['import_save'](page,data['nativeHot'])
        BASE['open_station'](page,15.5,23,'Smelter')
        expect(page.locator('.furnace-console')).to_have_class(re.compile(r'\bhot\b'))
        expect(page.locator('.furnace-console .emission')).to_be_visible()
        expect(page.get_by_role('combobox',name='Furnace material').locator('option[value="R06"]')).to_have_count(1)
        expect(page.get_by_role('combobox',name='Furnace material').locator('option[value="smeltIron"]')).to_have_count(0)
        BASE['button'](page,'Automatic smelting').click()
        options=page.get_by_role('combobox',name='Automatic furnace product')
        expect(options.locator('option[value="R06"]')).to_have_count(1)
        expect(options.locator('option[value="smeltIron"]')).to_have_count(0)
        page.screenshot(path=output/'native-console-hot.png');BASE['close'](page)
        for tier,kind in [(1,'Furnace'),(2,'Furnace II'),(3,'Furnace III')]:
            for hot in [False,True]:
                state=json.loads(json.dumps(data['extraHot' if hot else 'extraCold']))
                unit=next(m for m in state['industry']['machines'] if m['id']==data['unit']['id'])
                unit['kind']=kind;unit['level']=tier
                BASE['import_save'](page,state);BASE['button'](page,'Fit ship').click();BASE['button'](page,'Close menu').click();page.clock.run_for(100)
                readings[f'extra{tier}-{hot}']=sample(page,unit)
                page.screenshot(path=output/f'extra{tier}-{hot}.png')
                if tier==2:
                    panel=INDUSTRY['industry'](page,'machines')
                    panel.get_by_role('button',name=re.compile('Furnace II')).first.click()
                    stage=panel.locator('.machine-stage')
                    if hot:expect(stage).to_have_class(re.compile('furnace-working'))
                    else:expect(stage).not_to_have_class(re.compile('furnace-working'))
                    BASE['close'](page)
            assert readings[f'extra{tier}-True']>readings[f'extra{tier}-False']+2,readings
        assert not errors,errors
        (output/'readings.json').write_text(json.dumps(readings,indent=2),encoding='utf8')
        print('PASS powered native and three independent furnace tiers glow; paused/unpowered ovens stay cold; manual/Auto iron has one recipe',flush=True)
        context.close();browser.close()

def main():
    output=ROOT/'qa-output/furnace-browser';output.mkdir(parents=True,exist_ok=True)
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=ROOT/'dist'))
    worker=Thread(target=server.serve_forever,daemon=True);worker.start()
    try:run(f'http://127.0.0.1:{server.server_port}',output)
    finally:server.shutdown();server.server_close();worker.join()

if __name__=='__main__':main()
