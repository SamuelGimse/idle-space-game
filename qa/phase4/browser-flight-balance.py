"""Verify starter speed and full-checkpoint migration from the 24 m/s release."""

from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import json
import subprocess

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]
JOURNAL = 'idle-space-game:home-checkpoint-v1:42e-meals:phase5-mining:eva:starter-deck-v4'


def fixture(mode):
    code = """
      import {createStarterHome} from './src/content/home.ts';
      import {CrewSession} from './src/sim/session.ts';
      const mode=MODE;
      const s=new CrewSession(createStarterHome());
      s.director.setClock(420);s.toggleManualFlight();
      for(let n=0;n<3000&&!s.manualFlightReady;n++)s.tick(1/30);
      if(!s.manualFlightReady)throw Error('Pilot never arrived');
      if(mode==='previous-course'&&!s.setCruise({heading:0,speed:192,obstacles:'avoid'}))
        throw Error('Course rejected');
      const v=s.snapshot();v.systems.position={x:10000,y:10000};
      if(mode!=='fresh'){
        delete v.systems.flightTuning;
        v.systems.velocity={x:0,y:-384};
        if(v.systems.cruiseCourse)v.systems.cruiseCourse.speed=384;
      }
      console.log(JSON.stringify({version:1,revision:1,current:v,previous:null}));
    """.replace('MODE', json.dumps(mode))
    return json.loads(subprocess.check_output(
        ['node', '--input-type=module', '-e', code], cwd=ROOT, text=True,
    ))


def run(browser, url, width, height, mode):
    seed = fixture(mode)
    context = browser.new_context(viewport={'width': width, 'height': height})
    context.add_init_script(
        'localStorage.setItem(' + json.dumps(JOURNAL) + ','
        + json.dumps(json.dumps(seed)) + ')'
    )
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install(time=0)
    page.clock.pause_at(0)
    page.goto(url)
    expect(page.locator('canvas.deck')).to_be_visible()
    page.clock.run_for(100)

    def speed():
        return float(page.locator('.flight-instrument.compact .speed strong').inner_text())

    if mode == 'fresh':
        page.keyboard.down('w')
        page.clock.run_for(4100)
        assert speed() == 12, speed()
        page.keyboard.up('w')
        page.clock.run_for(1000)
        assert speed() == 12, speed()
    else:
        assert speed() == 12, speed()
        page.clock.run_for(6100)

    saved = page.evaluate('(key)=>JSON.parse(localStorage.getItem(key)).current', JOURNAL)
    assert saved['systems']['flightTuning'] == 2
    assert saved['production']['stock'] == seed['current']['production']['stock']
    assert abs(saved['systems']['velocity']['y']) <= 192
    if mode == 'previous-course':
        assert saved['systems']['cruiseCourse']['speed'] == 192

    page.keyboard.press('Space')
    page.clock.run_for(2100)
    assert speed() == 0, speed()
    assert not errors, errors
    context.close()
    print(f'PASS starter 12 m/s, coast/brake/save: {mode} {width}x{height}', flush=True)


def main():
    parser = ArgumentParser()
    parser.add_argument('--artifact', default='dist/index.html')
    args = parser.parse_args()
    server = ThreadingHTTPServer(
        ('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=ROOT),
    )
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch()
            url = (
                f'http://127.0.0.1:{server.server_port}/{args.artifact}'
                '?starter=1&renderer=canvas2d'
            )
            for width, height in [(390, 844), (1440, 900)]:
                for mode in ['fresh', 'previous-manual', 'previous-course']:
                    run(browser, url, width, height, mode)
            browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == '__main__':
    main()
