"""Verify compact publication save continuity and fivefold Pip endurance through public files."""
import json
import runpy
import subprocess
from argparse import ArgumentParser
from datetime import datetime, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
HELPERS = runpy.run_path(str(Path(__file__).with_name('browser-restoration.py')))
EXPORT = HELPERS['export_save']
IMPORT = HELPERS['import_save']
BUTTON = HELPERS['button']
CLOSE = HELPERS['close']


def battery_fixture():
    code = """
      import {CrewSession} from './src/sim/session.ts';
      import {createStarterHome} from './src/content/home.ts';
      const session = new CrewSession(createStarterHome(false));
      const snapshot = session.snapshot();
      snapshot.restoration.pipCommissioned = true;
      snapshot.pip.batteryCharge = 100;
      session.restore(snapshot);
      session.director.setClock(420);
      const start = {...session.bot.travel.position};
      const end = {...start, x:start.x+10};
      session.bot.travel.go({id:'pip-inspect',tiles:[end],facing:'east'});
      process.stdout.write(JSON.stringify({snapshot:session.snapshot(),start,end}));
    """
    result = subprocess.run(['node', '--experimental-strip-types', '--input-type=module'],
                            cwd=ROOT, input=code, text=True, capture_output=True, check=True)
    return json.loads(result.stdout)


def run(browser, url, previous, output):
    fixture = battery_fixture()
    context = browser.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    moment = datetime(2026, 12, 14, 12, tzinfo=timezone.utc)
    page.clock.install(time=moment)
    page.clock.pause_at(moment)
    if previous:
        page.route(url, lambda route: route.fulfill(path=previous, content_type='text/html'))
    page.goto(url)
    expect(page.locator('canvas.deck')).to_be_visible()
    IMPORT(page, fixture['snapshot'])
    initial = EXPORT(page)
    assert initial['pip']['batteryCharge'] == 100
    if previous:
        BUTTON(page, 'Settings').click()
        BUTTON(page, 'Game').click()
        BUTTON(page, 'Save').click()
        expect(page.get_by_text('Game saved locally', exact=True)).to_be_visible()
        CLOSE(page)
        page.unroute(url)
        page.reload()
        expect(page.get_by_text('Saved game resumed', exact=True)).to_be_visible()
        resumed = EXPORT(page)
        assert resumed == initial, 'Old compact save changed during renderer/battery upgrade'
    expect(page.locator('canvas.deck')).to_have_attribute('data-renderer', 'webgl2')
    for _ in range(60):
        page.clock.fast_forward(100)
        saved = EXPORT(page)
        if saved['pip']['travel']['position'] == fixture['end']:
            break
    else:
        raise AssertionError('Pip did not complete the ten-tile route')
    assert abs(saved['pip']['batteryCharge'] - 98) < 1e-6, saved['pip']
    assert saved['production']['stock'] == initial['production']['stock']
    IMPORT(page, saved)
    assert EXPORT(page) == saved, 'Pip charge/save did not round trip exactly'
    assert not errors, errors
    output.mkdir(parents=True, exist_ok=True)
    (output / 'publication-save-battery.json').write_text(json.dumps({
        'previousSaveIdentical': bool(previous), 'walkedTiles': 10,
        'chargeBefore': 100, 'chargeAfter': saved['pip']['batteryCharge'],
        'expectedOldConsumption': 10, 'actualConsumption': 2, 'saveRoundTrip': True,
    }, indent=2))
    page.screenshot(path=str(output / 'publication-pip.png'))
    context.close()
    print('PASS exact full-WebGL publication: previous save identical; Pip walks ten tiles using two charge; save round trip', flush=True)


def main():
    parser = ArgumentParser()
    parser.add_argument('--root', type=Path, default=ROOT / 'dist')
    parser.add_argument('--url')
    parser.add_argument('--previous', type=Path)
    parser.add_argument('--output', type=Path, default=ROOT / 'qa-output/publication-save')
    parser.add_argument('--angle', choices=['swiftshader', 'd3d11'], default='swiftshader')
    args = parser.parse_args()
    server = None
    if args.url:
        url = args.url
    else:
        server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=args.root))
        worker = Thread(target=server.serve_forever, daemon=True)
        worker.start()
        url = f'http://127.0.0.1:{server.server_port}/'
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(args=['--use-angle=' + args.angle] +
                (['--enable-unsafe-swiftshader'] if args.angle == 'swiftshader' else []))
            try:
                run(browser, url, args.previous, args.output)
            finally:
                browser.close()
    finally:
        if server:
            server.shutdown()
            server.server_close()
            worker.join()


if __name__ == '__main__':
    main()
