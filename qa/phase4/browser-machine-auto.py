"""Exercise available-material Auto through the real furnace and crafting controls."""

import json
import runpy
import subprocess
from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
BASE = runpy.run_path(str(Path(__file__).with_name('browser-starter-progression.py')))
INDUSTRY = runpy.run_path(str(Path(__file__).with_name('browser-industry.py')))
OUTPUT = ROOT / 'qa-output' / 'machine-auto'


def fixture(stock, workshop_methods=False):
    result = subprocess.run(
        ['node', '--input-type=module', '-e', """
          import { CrewSession } from './src/sim/session.ts';
          import { createStarterHome } from './src/content/home.ts';
          const session = new CrewSession(createStarterHome(false));
          const saved = session.snapshot(); saved.production.stock = JSON.parse(process.argv[1]);
          if (process.argv[2] === 'researched') saved.industry.technologies = ['T00', 'T01'];
          session.restore(saved); session.director.setClock(540);
          process.stdout.write(JSON.stringify(session.snapshot()));
        """, json.dumps(stock), 'researched' if workshop_methods else 'basic'], capture_output=True, text=True, check=True, cwd=ROOT,
    )
    return json.loads(result.stdout)


def run(browser, url, width, height):
    context = browser.new_context(
        viewport={'width': width, 'height': height}, has_touch=True,
        is_mobile=width < 1000, accept_downloads=True,
    )
    page = context.new_page()
    if url.startswith('https://'):
        context.set_default_navigation_timeout(60_000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install(time=0)
    page.clock.pause_at(0)
    parts = urlsplit(url)
    query = dict(parse_qsl(parts.query))
    query.update(starter='1', debug='1', renderer='canvas2d')
    page.goto(urlunsplit(parts._replace(query=urlencode(query))))
    expect(page.locator('canvas.deck')).to_be_visible()
    legacy = fixture({'ironOre': 0, 'ironBar': 0, 'copperOre': 1})
    legacy['machinePriority'] = 'normal'
    BASE['import_save'](page, legacy)
    BASE['open_station'](page, 15.5, 23, 'Smelter')
    product = page.get_by_role('combobox', name='Automatic furnace product', exact=True)
    expect(product).to_have_value('R06')
    BASE['button'](page, 'Automatic smelting').click()
    page.clock.run_for(100)
    expect(product).to_be_hidden()
    BASE['button'](page, 'Automatic smelting').click()
    page.clock.run_for(100)
    expect(product).to_have_value('available')
    expect(product.locator('option:checked')).to_have_text('Available')
    product.select_option('R07')
    page.clock.run_for(100)
    expect(product).to_have_value('R07')
    product.select_option('available')
    page.clock.run_for(100)
    page.screenshot(path=OUTPUT / f'furnace-{width}x{height}.png')
    BASE['close'](page)
    saved = BASE['export_save'](page)
    assert next(m for m in saved['industry']['machines'] if m['id'] == 'furnace')['autoRecipeId'] == 'available'
    BASE['import_save'](page, saved)
    for _ in range(50):
        page.clock.fast_forward(4000)
    completed = BASE['export_save'](page)
    assert completed['production']['stock'].get('copperBar', 0) == 1, completed['production']
    assert completed['production']['stock'].get('copperOre', 0) == 0

    BASE['import_save'](page, fixture({'ironOre': 0, 'ironBar': 0, 'copperBar': 2, 'glass': 1}, workshop_methods=True))
    panel = INDUSTRY['industry'](page, 'machines')
    panel.get_by_role('button', name='Inspect Workbench craftBench', exact=True).click()
    automatic = panel.get_by_role('combobox', name='Automatic product', exact=True)
    automatic.select_option('available')
    page.clock.run_for(100)
    expect(automatic).to_have_value('available')
    expect(automatic.locator('option:checked')).to_have_text('Available')
    close = BASE['button'](page, 'Close panel')
    bounds = close.bounding_box()
    assert bounds and bounds['y'] >= 0 and bounds['y'] + bounds['height'] <= height, bounds
    assert bounds['x'] >= 0 and bounds['x'] + bounds['width'] <= width, bounds
    page.screenshot(path=OUTPUT / f'crafting-{width}x{height}.png')
    BASE['close'](page)
    for _ in range(50):
        page.clock.fast_forward(4000)
    crafted = BASE['export_save'](page)
    assert crafted['production']['stock'].get('circuit', 0) == 2, crafted['production']
    assert crafted['production']['stock'].get('copperBar', 0) == 1
    assert crafted['production']['stock'].get('frame', 0) == 0
    panel = INDUSTRY['industry'](page, 'machines')
    panel.get_by_role('button', name='Inspect Workbench craftBench', exact=True).click()
    automatic = panel.get_by_role('combobox', name='Automatic product', exact=True)
    expect(automatic).to_have_value('available')
    automatic.select_option('')
    page.clock.run_for(100)
    expect(automatic).to_have_value('')
    legacy_pin = fixture({'ironOre': 0, 'ironBar': 0})
    next(m for m in legacy_pin['industry']['machines'] if m['id'] == 'furnace')['autoRecipeId'] = 'smeltCopper'
    BASE['import_save'](page, legacy_pin)
    BASE['open_station'](page, 15.5, 23, 'Smelter')
    expect(page.get_by_role('combobox', name='Automatic furnace product', exact=True)).to_have_value('smeltCopper')
    assert not errors, errors
    context.close()
    print(f'PASS {width}x{height}: available furnace/crafting Auto, physical output, save/load and Off', flush=True)


def main():
    global OUTPUT
    parser = ArgumentParser()
    target = parser.add_mutually_exclusive_group()
    target.add_argument('--artifact', type=Path)
    target.add_argument('--url')
    parser.add_argument('--output', type=Path, default=OUTPUT)
    args = parser.parse_args()
    OUTPUT = args.output
    OUTPUT.mkdir(parents=True, exist_ok=True)
    server = None
    if args.url:
        url = args.url
    else:
        directory = args.artifact.resolve().parent if args.artifact else ROOT / 'dist'
        entry = '/' + args.artifact.name if args.artifact else '/'
        server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=directory))
        worker = Thread(target=server.serve_forever, daemon=True)
        worker.start()
        url = f'http://127.0.0.1:{server.server_port}' + entry
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(headless=True)
            for width, height in [(320, 568), (390, 844), (844, 390), (1440, 900)]:
                run(browser, url, width, height)
            browser.close()
    finally:
        if server:
            server.shutdown()
            server.server_close()
            worker.join()


if __name__ == '__main__':
    main()
