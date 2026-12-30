"""Direct station entry, visible costs/actions, real queues and readable phone layouts."""
import json
import subprocess
from argparse import ArgumentParser
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright, expect
ROOT = Path(__file__).resolve().parents[2]
KEY = 'idle-space-game:home-checkpoint-v1:42e-meals:phase5-mining:eva:starter-deck-v4'
OUT = ROOT / 'qa-output/station-work'

def fixture(stock):
    code = """import {CrewSession} from './src/sim/session.ts';import{createStarterHome}from'./src/content/home.ts';import{materialIds}from'./src/content/materials.ts';import{technologies}from'./src/content/industryCatalog.ts';const world=createStarterHome(false),s=new CrewSession(world);const v=s.snapshot();v.production.stock=Object.fromEntries(materialIds.map(id=>[id,STOCK]));const ids=new Set();function add(id){if(ids.has(id))return;ids.add(id);technologies.find(t=>t.id===id)?.requires.forEach(add)}technologies.find(t=>t.id==='T03').requires.forEach(add);v.industry.technologies=[...ids];s.restore(v);s.director.setClock(420);console.log(JSON.stringify({journal:{version:1,revision:1,current:s.snapshot(),previous:null},tech:technologies.find(t=>t.id==='T03').name,fixtures:world.fixtures.filter(f=>['craftBench','makerBench','labBench'].includes(f.id)).map(f=>({id:f.id,x:f.x+f.width/2,y:f.y+f.height/2}))}));""".replace('STOCK', str(stock))
    return json.loads(subprocess.run(['node','--experimental-strip-types','--input-type=module','-e',code],cwd=ROOT,check=True,text=True,capture_output=True).stdout)

def button(page,name): return page.get_by_role('button',name=name,exact=True)

def open_station(page,point,expect_work=True):
    button(page,'Menu').click();button(page,'Fit ship').click()
    if button(page,'Close menu').is_visible():button(page,'Close menu').click()
    page.clock.run_for(100)
    canvas=page.locator('canvas.deck');box=canvas.bounding_box();scale=min(box['width']/712,box['height']/544,4)
    canvas.click(position={'x':(box['width']-712*scale)/2+(88+point['x']*16)*scale,'y':(box['height']-544*scale)/2+(48+point['y']*16)*scale})
    expect(page.locator('.station-work' if expect_work else '.workshop-stations')).to_be_visible()

# Pause before navigation, leaving time for the driver to send the second clock command.
def pause_clock(page):
    page.clock.install(time=0)
    page.clock.pause_at(60000)

def main():
    parser=ArgumentParser();parser.add_argument('--artifact',default='dist/index.html');args=parser.parse_args();OUT.mkdir(parents=True,exist_ok=True)
    data=fixture(100);empty=fixture(0)
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=ROOT));Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as p:
        browser=p.chromium.launch()
        for width,height in [(320,568),(390,844),(844,390),(1440,900)]:
            for station in ['craftBench','makerBench','labBench']:
                context=browser.new_context(viewport={'width':width,'height':height},has_touch=width<1000)
                context.add_init_script('localStorage.setItem('+json.dumps(KEY)+','+json.dumps(json.dumps(data['journal']))+');')
                page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));pause_clock(page)
                page.goto(f'http://127.0.0.1:{server.server_port}/{args.artifact}?starter=1&renderer=canvas2d');expect(page.locator('canvas.deck')).to_be_visible()
                open_station(page,next(point for point in data['fixtures'] if point['id']==station))
                page.screenshot(path=OUT/f'initial-{station}-{width}.png');
                action=page.locator('.start-task');expect(action).to_be_visible();assert action.bounding_box()['y']+action.bounding_box()['height']<=height,action.bounding_box()
                expect(page.get_by_role('list',name='Materials required',exact=True)).to_be_visible();assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                if station=='labBench':expect(page.get_by_role('list',name='Technology benefits',exact=True)).to_be_visible()
                assert page.locator('.station-work').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
                assert page.locator('.start-task').bounding_box()['height']>=44
                if station=='craftBench' and width==390:
                    expect(button(page,'Upgrade workshop')).to_be_visible()
                    views = page.get_by_role('navigation', name='Station views')
                    button(views,'Settings').click()
                    expect(page.get_by_role('region',name='Station settings')).to_be_visible()
                    button(views,'Crafting').click()
                if station=='labBench':
                    page.locator('.task-list button').filter(has_text=data['tech']).first.click()
                    expect(page.locator('.selected-task')).to_contain_text('Unlocks')
                else:
                    page.locator('.task-list button').filter(has_text='Craft mechanical part' if station=='makerBench' else 'Craft metal plate').click()
                    expect(page.locator('.selected-task')).to_contain_text('Cargo Hold')
                page.screenshot(path=OUT/f'{station}-{width}x{height}.png')
                action.click();page.clock.run_for(100)
                expect(page.get_by_role('region',name='Station orders')).to_be_visible()
                if station=='labBench': expect(action).to_be_disabled();expect(action).to_have_text('Research queued')
                if station=='craftBench' and width==390:
                    button(views,'Settings').click()
                    auto=page.get_by_role('combobox',name='Automatic product',exact=True);auto.select_option('available');page.clock.run_for(100);expect(auto).to_have_value('available')
                assert not errors,errors
                context.close();print('PASS direct station, action, inputs and real queue',station,width,height,flush=True)
        # A resource-poor old save must explain exactly why the primary action is blocked.
        context=browser.new_context(viewport={'width':390,'height':844});context.add_init_script('localStorage.setItem('+json.dumps(KEY)+','+json.dumps(json.dumps(empty['journal']))+');')
        page=context.new_page();pause_clock(page);page.goto(f'http://127.0.0.1:{server.server_port}/{args.artifact}?starter=1&renderer=canvas2d')
        open_station(page,next(point for point in empty['fixtures'] if point['id']=='craftBench'));page.locator('.task-list button').filter(has_text='Craft metal plate').click();expect(page.locator('.start-task')).to_be_disabled();expect(page.locator('.blocker')).to_have_text('Need 1 Iron bar');expect(page.get_by_role('list',name='Materials required',exact=True)).to_contain_text('0 / 1');button(page,'Close panel').click();open_station(page,{'x':27.5,'y':24.5},False);expect(page.locator('.workshop-stations button')).to_have_count(3);button(page,'Workbench · Make metal plates').click();expect(page.locator('.station-work')).to_be_visible();context.close();browser.close();print('PASS explicit shortage and disabled action',flush=True)
    server.shutdown()
if __name__=='__main__':main()
