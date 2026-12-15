"""Five-button mobile dock, immediate paid upgrades and real research locks."""
import json
import subprocess
from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
KEY = 'idle-space-game:home-checkpoint-v1:42e-meals:phase5-mining:eva:starter-deck-v4'
OUT = ROOT / 'qa-output/upgrade-dock'


def fixture():
    code = """
      import {CrewSession} from './src/sim/session.ts';
      import {createStarterHome} from './src/content/home.ts';
      import {materialIds} from './src/content/materials.ts';
      import {technologies} from './src/content/industryCatalog.ts';
      const world=createStarterHome(false),s=new CrewSession(world),v=s.snapshot();
      v.production.stock=Object.fromEntries(materialIds.map(id=>[id,100]));
      s.restore(v);s.director.setClock(420);
      console.log(JSON.stringify({journal:{version:1,revision:1,current:s.snapshot(),previous:null},
        bench:world.fixtures.find(f=>f.id==='craftBench'),researchSeconds:technologies.find(t=>t.id==='T01').seconds}));
    """
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', code], cwd=ROOT, text=True))


def button(page, name):
    return page.get_by_role('button', name=name, exact=True)


def rewards(page):
    for _ in range(12):
        modal=page.locator('dialog.reward-modal[open]')
        if not modal.count():return
        modal.get_by_role('button',name='Continue',exact=True).click()
    expect(page.locator('dialog.reward-modal[open]')).to_have_count(0)


def export(page):
    rewards(page)
    button(page, 'Menu').click();button(page, 'Settings').click()
    with page.expect_download() as download:
        button(page, 'Save file').click()
    saved = json.loads(Path(download.value.path()).read_text(encoding='utf-8'))
    button(page, 'Close panel').click()
    return saved


def bench(page, data):
    button(page, 'Menu').click();button(page, 'Fit ship').click();button(page, 'Close menu').click()
    page.clock.run_for(100)
    rewards(page)
    box = page.locator('canvas.deck').bounding_box();scale = min(box['width']/712, box['height']/544, 4)
    point = data['bench']
    page.locator('canvas.deck').click(position={
        'x': (box['width']-712*scale)/2+(88+(point['x']+point['width']/2)*16)*scale,
        'y': (box['height']-544*scale)/2+(48+(point['y']+point['height']/2)*16)*scale,
    })
    expect(page.locator('.station-work')).to_be_visible()
    page.locator('.task-list button').filter(has_text='Frame').first.click()


def run(browser, url, width, height, data):
    context = browser.new_context(viewport={'width': width, 'height': height}, has_touch=True, is_mobile=width < 1000)
    context.set_default_navigation_timeout(60000)
    context.add_init_script(f'if(!localStorage.getItem({json.dumps(KEY)}))localStorage.setItem({json.dumps(KEY)},{json.dumps(json.dumps(data["journal"]))})')
    page = context.new_page();errors=[];page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install(time=0);page.clock.pause_at(0);page.goto(url)
    dock = page.get_by_role('navigation', name='Quick controls')
    expect(dock.get_by_role('button')).to_have_count(5)
    names = [item.get_attribute('aria-label') or item.inner_text().strip() for item in dock.get_by_role('button').all()]
    assert names == ['Radar', 'Upgrades', 'Research', 'Skills', 'Menu'], names
    boxes = []
    for item in dock.get_by_role('button').all():
        box=item.bounding_box();assert box and box['width']>=44 and box['height']>=44,box
        assert 0<=box['x'] and box['x']+box['width']<=width and 0<=box['y'] and box['y']+box['height']<=height,box
        assert item.evaluate('e=>e.scrollWidth<=e.clientWidth+1'), item.inner_text()
        boxes.append(box)
    assert len({box['y'] for box in boxes})==1,boxes
    if width==568:
        button(page,'Menu').click();button(page,'Settings').click();button(page,'Work queue: Off').click();button(page,'Close panel').click()
        strip=page.get_by_role('complementary',name='Persistent work queue')
        expect(strip).to_be_visible()
        gutter=strip.bounding_box()
        assert dock.bounding_box()['x']+dock.bounding_box()['width']<=gutter['x']
    button(page,'Upgrades').click()
    hub=page.get_by_role('region',name='All upgrades')
    expect(hub).to_be_visible();expect(page.get_by_role('region',name='Robots upgrades')).to_be_visible()
    smelter=hub.get_by_role('article',name='Smelter',exact=True)
    expect(smelter.locator('header')).to_contain_text('L1/')
    smelter.get_by_role('button').click()
    expect(smelter.locator('header')).to_contain_text('L2/')
    expect(hub.get_by_role('status')).to_have_text('Smelter upgraded')
    page.screenshot(path=OUT/f'upgrades-{width}x{height}.png')
    upgraded=export(page)
    original=data['journal']['current']
    assert upgraded['equipmentLevels']['smelter']==2
    assert upgraded['systems']['universe']['elapsed']==original['systems']['universe']['elapsed']
    assert upgraded['callum']==original['callum']
    history=[order for order in upgraded['production']['orders'] if order['recipeId']=='upgradeSmelter']
    assert len(history)==1 and history[0]['status']=='completed',history
    assert upgraded['production']['stock']['ironBar']==99
    button(page,'Skills').click();expect(page.locator('.skills')).to_be_visible()
    expect(page.locator('.skill-overview .skill-card')).to_have_count(11)
    button(page,'Research').click()
    expect(page.get_by_role('group',name='Technology catalogue')).to_be_visible()
    expect(button(page,'Research Workshop Methods')).to_be_enabled()
    page.screenshot(path=OUT/f'research-{width}x{height}.png')
    if width==390:
        bench(page,data);expect(page.locator('.start-task')).to_be_disabled()
        expect(page.locator('.blocker')).to_have_text('Research Workshop Methods')
        button(page,'Research').click();button(page,'Research Workshop Methods').click()
        expect(button(page,'Research Workshop Methods')).to_be_disabled()
        queued=export(page);assert 'T01' not in queued['industry']['technologies']
        button(page,'Research').click()
        for _ in range(data['researchSeconds']+90):
            page.clock.run_for(1000)
            if page.get_by_role('article',name='Selected technology').locator('.requirement').inner_text()=='Researched':break
        learned=export(page);assert 'T01' in learned['industry']['technologies']
        bench(page,data);expect(page.locator('.start-task')).to_be_enabled();page.locator('.start-task').click()
        page.clock.run_for(5100);page.reload()
        button(page,'Upgrades').click();expect(page.get_by_role('article',name='Smelter',exact=True).locator('header')).to_contain_text('L2/')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not errors,errors
    context.close();print('PASS five-button dock, instant upgrade and research gate',width,height,flush=True)


def main():
    parser=ArgumentParser();parser.add_argument('--artifact',default='dist/index.html');parser.add_argument('--url');args=parser.parse_args()
    OUT.mkdir(parents=True,exist_ok=True);data=fixture()
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=ROOT));Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch()
            for width,height in [(320,568),(390,844),(568,320),(844,390),(1440,900)]:
                run(browser,args.url or f'http://127.0.0.1:{server.server_port}/{args.artifact}?starter=1&renderer=canvas2d',width,height,data)
            browser.close()
    finally:server.shutdown()


if __name__=='__main__':main()
