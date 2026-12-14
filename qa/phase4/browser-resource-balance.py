"""Check starter scrap costs and comet mining guidance through the real compact UI."""

import json
import subprocess
from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / 'qa-output' / 'resource-balance'


def button(page, name):
    return page.get_by_role('button', name=name, exact=True)


def fixture():
    code = """
      import {CrewSession} from './src/sim/session.ts';
      import {createStarterHome} from './src/content/home.ts';
      const session = new CrewSession(createStarterHome(false), undefined, 0);
      const id = 'sector:-4:-2:biomeComet';
      const comet = session.systems.target(id);
      const saved = session.snapshot();
      saved.production.stock = {ironOre:0, ironBar:0, scrap:4};
      saved.systems.position = {x:comet.position.x, y:comet.position.y-1200};
      saved.systems.universe.discovered = [id];
      session.restore(saved); session.director.setClock(540);
      process.stdout.write(JSON.stringify({snapshot:session.snapshot(),name:comet.name}));
    """
    result = subprocess.run(
        ['node', '--experimental-strip-types', '--input-type=module'],
        input=code, text=True, capture_output=True, check=True, cwd=ROOT,
    )
    return json.loads(result.stdout)


def run(browser, origin, width, height, data, artifact):
    context = browser.new_context(
        viewport={'width': width, 'height': height}, has_touch=True,
        is_mobile=width < 600, accept_downloads=True,
    )
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install()
    page.goto(origin + '/' + artifact + '?starter=1')
    expect(page.locator('canvas.deck')).to_be_visible()
    button(page, 'Menu').click()
    button(page, 'Settings').click()
    page.locator('input[type=file]').set_input_files({
        'name': 'resource-balance-fixture.json', 'mimeType': 'application/json',
        'buffer': json.dumps(data['snapshot']).encode(),
    })
    expect(page.get_by_text('Save file loaded', exact=True)).to_be_visible()
    if button(page, 'Close panel').is_visible():
        button(page, 'Close panel').click()

    button(page, 'Menu').click()
    button(page, 'Pip').click()
    repair = page.get_by_role('button', name='Repair Pip', exact=False)
    expect(repair).to_be_enabled()
    expect(repair.locator('[data-material="scrap"][data-quantity="3"]')).to_be_visible()
    button(page, 'Close panel').click()

    # The imported comet is the only charted radar contact.
    button(page, 'Radar').click()
    button(page, 'Inspect ' + data['name']).click()
    expect(page.get_by_text('Water ice · Mine with cannons and collect with the magnet.')).to_be_visible()
    expect(button(page, 'Set course')).to_be_enabled()
    expect(button(page, 'Search comet')).to_have_count(0)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
    page.screenshot(path=OUTPUT / f'comet-{width}x{height}.png')
    button(page, 'Set course').click()
    if button(page, 'Close panel').is_visible():
        button(page, 'Close panel').click()
    button(page, 'Menu').click()
    button(page, 'Settings').click()
    with page.expect_download() as download:
        button(page, 'Save file').click()
    saved = json.loads(Path(download.value.path()).read_text())
    assert saved['systems']['autoTarget'] == 'sector:-4:-2:biomeComet', saved['systems']
    assert not errors, errors
    context.close()
    print(f'PASS scrap repair cost and comet mining UI {width}x{height}', flush=True)


def main():
    parser = ArgumentParser()
    parser.add_argument('--artifact', default='dist/index.html')
    args = parser.parse_args()
    OUTPUT.mkdir(parents=True, exist_ok=True)
    data = fixture()
    server = ThreadingHTTPServer(
        ('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=ROOT),
    )
    worker = Thread(target=server.serve_forever, daemon=True)
    worker.start()
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch()
            try:
                for width, height in [(1440, 900), (390, 844)]:
                    run(browser, f'http://127.0.0.1:{server.server_port}', width, height, data, args.artifact)
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join()


if __name__ == '__main__':
    main()
