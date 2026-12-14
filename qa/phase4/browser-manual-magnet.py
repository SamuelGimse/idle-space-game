"""Resume a real moving manual flight and collect asteroid fragments across a reload."""
import json
import subprocess
from argparse import ArgumentParser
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
      import {MiningCannon} from './src/sim/miningCannon.ts';
      import {Inventory} from './src/sim/inventory.ts';
      import {miningMounts} from './src/sim/shipGeometry.ts';
      const world=createStarterHome(false);world.lockedRooms.delete('storage');
      const session=new CrewSession(world,undefined,0,true,true,true);
      session.director.setClock(420);session.toggleManualFlight();
      for(let i=0;i<1000&&!session.manualFlightReady;i++)session.tick(1/30);
      if(!session.manualFlightReady)throw Error('Pilot not ready');
      const cannon=new MiningCannon(session.systems.universe,new Inventory({ironOre:0,ironBar:0}));
      for(let i=0;i<3600;i++)cannon.tick(1/30,{muzzle:{x:1754,y:700},operational:true,grantedWatts:30});
      cannon.setAutomatic(false);
      const mounts=miningMounts(world),position={x:10000,y:10000},saved=cannon.snapshot();
      const fragments=saved.fragments.map((f,i)=>({...f,position:{x:position.x+mounts.collector.x-60-i,y:position.y+mounts.collector.y},velocity:{x:0,y:0}}));
      session.mining.restore({...session.mining.snapshot(),cannon:{...saved,fragments}});
      session.systems.restore({...session.systems.snapshot(),position,velocity:{x:192,y:0}});
      for(let i=0;i<20;i++)session.tick(1/30);
      if(!session.turnShip(1))throw Error('Could not turn');
      session.tick(1/30);
      const current=session.snapshot();
      if(!current.mining.cannon.fragments.some(f=>f.captureAnchor))throw Error('Not mid-pull');
      console.log(JSON.stringify({record:{version:1,revision:1,current,previous:null},ids:fragments.map(f=>f.id)}));
    """
    return json.loads(subprocess.check_output(
        ['node', '--input-type=module', '-e', code], cwd=ROOT, text=True,
    ))


def run(browser, url, width, height):
    seeded = fixture()
    context = browser.new_context(viewport={'width': width, 'height': height}, has_touch=width < 1000)
    context.add_init_script(
        f'if(!localStorage.getItem({json.dumps(JOURNAL)}))'
        f'localStorage.setItem({json.dumps(JOURNAL)},{json.dumps(json.dumps(seeded["record"]))});'
    )
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install(time=0)
    page.clock.pause_at(0)
    page.goto(url)
    expect(page.locator('canvas.deck')).to_be_visible()
    expect(page.get_by_role('button', name='Exit manual mode', exact=True)).to_be_visible()
    page.clock.run_for(12000)
    record = page.evaluate('(key)=>JSON.parse(localStorage.getItem(key))', JOURNAL)
    current = record['current']
    expected = set(seeded['ids'])
    mining = current['mining']
    assert expected.issubset(set(mining['buffer'])), mining['buffer']
    assert not expected.intersection(f['id'] for f in mining['cannon']['fragments'])
    assert len(mining['cannon']['collected']) == len(set(mining['cannon']['collected']))
    assert current['systems']['manualRequested']
    assert current['systems']['position']['x'] > seeded['record']['current']['systems']['position']['x'] + 500
    page.reload()
    expect(page.locator('canvas.deck')).to_be_visible()
    page.clock.run_for(5500)
    restored = page.evaluate('(key)=>JSON.parse(localStorage.getItem(key))', JOURNAL)['current']['mining']
    assert expected.issubset(set(restored['buffer']))
    assert len([entry for entry in restored['buffer'] if entry in expected]) == len(expected)
    assert not expected.intersection(f['id'] for f in restored['cannon']['fragments'])
    assert not errors, errors
    context.close()
    print(f'PASS manual magnet: {len(expected)} fragments collected, reload preserved custody at {width}x{height}', flush=True)


def main():
    parser = ArgumentParser()
    parser.add_argument('--url')
    args = parser.parse_args()
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=ROOT))
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch()
            for width, height in [(390, 844), (1440, 900)]:
                run(browser, args.url or f'http://127.0.0.1:{server.server_port}/dist/?starter=1&renderer=canvas', width, height)
            browser.close()
    finally:
        server.shutdown()


if __name__ == '__main__':
    main()
