"""A real in-flight shot sheds ore from a living asteroid, including file round-trip."""
import json
import math
import runpy
import subprocess
from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
HELPERS = runpy.run_path(str(Path(__file__).with_name('browser-upgrade-dock.py')))
KEY = HELPERS['KEY']
OUT = ROOT / 'qa-output/asteroid-health-drops'


def fixture():
    code = """
      import {strict as assert} from 'node:assert';
      import {createStarterHome} from './src/content/home.ts';
      import {CrewSession} from './src/sim/session.ts';
      import {miningMounts} from './src/sim/shipGeometry.ts';
      const world=createStarterHome(false),s=new CrewSession(world);
      const target=s.systems.target('asteroid'),port=miningMounts(world).bow[0];
      s.director.setClock(420);
      s.systems.restore({...s.systems.snapshot(),position:{
        x:target.position.x-port.muzzle.x-target.radius-110,
        y:target.position.y-port.muzzle.y}});
      assert(s.mining.repairCannon(port.id));
      s.mining.collectorEnabled=false;
      for(let step=0;step<300&&!s.mining.cannon.projectiles.length;step++)s.tick(1/30);
      assert.equal(s.mining.cannon.projectiles.length,1);
      assert.equal(s.mining.cannon.health('asteroid'),4);
      s.mining.cannon.setAutomatic(false);
      console.log(JSON.stringify({target,journal:{version:1,revision:1,current:s.snapshot(),previous:null}}));
    """
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', code], cwd=ROOT, text=True))


def run(browser, url, data, width, height, renderer):
    context = browser.new_context(viewport={'width': width, 'height': height}, has_touch=True, is_mobile=True)
    context.set_default_navigation_timeout(60000)
    context.add_init_script(f'if(!localStorage.getItem({json.dumps(KEY)}))localStorage.setItem({json.dumps(KEY)},{json.dumps(json.dumps(data["journal"]))})')
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install(time=0)
    page.clock.pause_at(0)
    page.goto(url + ('&' if '?' in url else '?') + 'starter=1&renderer=' + renderer)
    expect(page.locator('canvas.deck')).to_have_attribute('data-renderer', renderer)
    page.clock.run_for(1500)
    saved = HELPERS['export'](page)
    cannon = saved['mining']['cannon']
    assert dict(cannon['damage'])['asteroid'] == 3, cannon['damage']
    assert dict(cannon['emitted'])['asteroid'] == 2, cannon['emitted']
    assert dict(saved['systems']['universe']['extracted'])['asteroid'] == 2
    assert len(cannon['fragments']) == 2
    assert saved['production']['stock']['ironOre'] == data['journal']['current']['production']['stock']['ironOre']
    target = data['target']
    for fragment in cannon['fragments']:
        point = fragment['position']
        assert math.hypot(point['x'] - target['position']['x'], point['y'] - target['position']['y']) > target['radius']
    HELPERS['button'](page, 'Menu').click()
    for _ in range(3):
        HELPERS['button'](page, 'Zoom out').click()
        page.clock.run_for(200)
    HELPERS['button'](page, 'Close menu').click()
    page.clock.run_for(200)
    page.screenshot(path=OUT / f'living-asteroid-{renderer}-{width}x{height}.png')
    save_path = OUT / f'partial-{renderer}-{width}.json'
    save_path.write_text(json.dumps(saved), encoding='utf-8')
    HELPERS['button'](page, 'Menu').click()
    HELPERS['button'](page, 'Settings').click()
    with page.expect_file_chooser() as chooser:
        HELPERS['button'](page, 'Load file').click()
    chooser.value.set_files(save_path)
    expect(page.locator('.settings')).not_to_be_visible()
    restored = HELPERS['export'](page)
    assert restored['mining'] == saved['mining']
    assert restored['systems']['universe']['extracted'] == saved['systems']['universe']['extracted']
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors, errors
    context.close()
    print('PASS live projectile, partial health/ore, surface drops and save-file roundtrip', renderer, width, height, flush=True)


def main():
    parser = ArgumentParser()
    parser.add_argument('--artifact', default='dist/index.html')
    parser.add_argument('--url')
    args = parser.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    data = fixture()
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=ROOT))
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
            for renderer in ['canvas2d', 'webgl2']:
                for width, height in [(390, 844), (844, 390)]:
                    run(browser, args.url or f'http://127.0.0.1:{server.server_port}/{args.artifact}', data, width, height, renderer)
            browser.close()
    finally:
        server.shutdown()


if __name__ == '__main__':
    main()
