"""Click room repair and ready-output symbols, then inspect the compact magnet."""

import json
import subprocess
from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / 'qa-output' / 'deck-signals'


def button(page, name):
    return page.get_by_role('button', name=name, exact=True)


def markers(page):
    page.evaluate('window.signalMarkers = []; window.signalLabels = []')
    page.clock.run_for(100)
    assert page.evaluate('window.signalLabels.length') == 0, 'Symbols have captions'
    return page.evaluate('window.signalMarkers')


def run(browser, origin, width, height, ready, artifact):
    context = browser.new_context(viewport={'width': width, 'height': height},
                                  has_touch=True, is_mobile=width < 1000)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install(time=0)
    page.clock.pause_at(0)
    page.add_init_script("""(() => {
        window.signalLabels = [];
        window.signalMarkers = [];
        const arc = CanvasRenderingContext2D.prototype.arc;
        CanvasRenderingContext2D.prototype.arc = function (x, y, radius, start, end, ...args) {
            const colors = ['#93d9ef', '#f1bf78', '#83f7b4'];
            if (this.canvas.matches('canvas.deck') && radius === 13 && start === 0 &&
                end === Math.PI * 2 && colors.includes(this.strokeStyle)) {
                const point = new DOMPoint(x, y).matrixTransform(this.getTransform());
                if (!window.signalMarkers.some(p => p.x === point.x && p.y === point.y))
                    window.signalMarkers.push({x: point.x, y: point.y,
                        ready: this.strokeStyle === '#83f7b4'});
            }
            return arc.call(this, x, y, radius, start, end, ...args);
        };
        const original = CanvasRenderingContext2D.prototype.fillText;
        CanvasRenderingContext2D.prototype.fillText = function (text, x, y, ...args) {
            if (this.canvas.matches('canvas.deck') && /^(Restore|Ready|[0-9]+%)$/.test(text)) {
                const point = new DOMPoint(x, y).matrixTransform(this.getTransform());
                if (!window.signalLabels.some(p => p.x === point.x && p.y === point.y))
                    window.signalLabels.push({text, x: point.x, y: point.y});
            }
            return original.call(this, text, x, y, ...args);
        };
    })();""")
    page.goto(origin + '/' + artifact + '?starter=1&renderer=canvas2d')
    canvas = page.locator('canvas.deck')
    expect(canvas).to_be_visible()
    repair = markers(page)
    assert len(repair) == 3, repair
    assert not any(item['ready'] for item in repair)
    storage = min(repair, key=lambda item: item['x'])
    south = sorted([item for item in repair if item != storage], key=lambda item: item['x'])
    scale = (south[1]['x'] - south[0]['x']) / (9 * 16)
    page.screenshot(path=OUTPUT / f'restore-{width}x{height}.png')
    for item, name in zip([storage] + south, ['Cargo + Collection', 'Smelter', 'Workshop']):
        point = {'x': item['x'], 'y': item['y']}
        canvas.hover(position=point)
        expect(canvas).to_have_attribute('title', 'Restore ' + name)
        canvas.tap(position=point)
        expect(page.locator('.popover .heading')).to_contain_text(name)
        expect(button(page, 'Restore Room')).to_be_visible()
        if item == storage:
            expect(button(page, 'Restore Room')).to_be_enabled()
            button(page, 'Restore Room').tap()
            expect(button(page, 'Restoration queued')).to_be_disabled()
        else:
            expect(button(page, 'Restore Room')).to_be_disabled()
        button(page, 'Close panel').tap()
    assert len(markers(page)) == 3
    canvas.hover(position={'x': storage['x'], 'y': storage['y']})
    expect(canvas).to_have_attribute('title', 'Restoring Cargo + Collection')

    page.locator('input[type=file]').set_input_files({
        'name': 'ready-output.json', 'mimeType': 'application/json',
        'buffer': json.dumps(ready).encode(),
    })
    expect(page.get_by_text('Save file loaded', exact=True)).to_be_visible()
    output = markers(page)
    assert len(output) == 1 and output[0]['ready'], output
    point = {'x': output[0]['x'], 'y': output[0]['y']}
    canvas.hover(position=point)
    expect(canvas).to_have_attribute('title', 'Smelter: output ready')
    page.screenshot(path=OUTPUT / f'ready-{width}x{height}.png')
    canvas.tap(position=point)
    expect(page.locator('[aria-label="Furnace output 1 bars"]')).to_be_visible()
    button(page, 'Close panel').tap()

    intake = {'x': storage['x'] + 1.5 * 16 * scale,
              'y': storage['y'] - 2 * 16 * scale}
    canvas.tap(position=intake)
    magnet = page.get_by_role('region', name='Magnet controls')
    expect(magnet).to_be_visible()
    expect(magnet.get_by_role('button')).to_have_count(2)
    expect(button(page, 'Upgrade collector')).to_be_visible()
    expect(button(page, 'Transfer to storage')).to_be_disabled()
    for action in magnet.get_by_role('button').all():
        rect = action.bounding_box()
        assert rect and rect['width'] >= 44 and rect['height'] >= 44, rect
        assert rect['y'] >= 0 and rect['y'] + rect['height'] <= height, rect
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.screenshot(path=OUTPUT / f'magnet-{width}x{height}.png')
    assert not errors, errors
    context.close()
    print(f'PASS deck signals and magnet {width}x{height}', flush=True)


def main():
    parser = ArgumentParser()
    parser.add_argument('--artifact', default='dist/index.html')
    args = parser.parse_args()
    OUTPUT.mkdir(parents=True, exist_ok=True)
    seed = subprocess.run(
        ['node', '--experimental-strip-types', '--input-type=module'], cwd=ROOT,
        input="""
import { createStarterHome } from './src/content/home.ts';
import { CrewSession } from './src/sim/session.ts';
const session = new CrewSession(createStarterHome(false), undefined, 20, true, true, true);
session.director.setClock(420);
session.setMachinePriority('off');
if (!session.requestSmeltIron()) throw new Error(session.smeltIronRequirement);
for (let i = 0; i < 10000 && !session.outputReadyOrders.length; i++) session.tick(1 / 30);
if (!session.outputReadyOrders.length) throw new Error('No finished output');
for (const order of session.outputReadyOrders) session.setProductionPaused(order.id, true);
console.log(JSON.stringify(session.snapshot()));
""", text=True, capture_output=True, check=True,
    )
    ready = json.loads(seed.stdout)
    server = ThreadingHTTPServer(
        ('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=ROOT),
    )
    worker = Thread(target=server.serve_forever, daemon=True)
    worker.start()
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch()
            try:
                origin = f'http://127.0.0.1:{server.server_port}'
                for width, height in [(320, 568), (390, 844), (844, 390), (1440, 900)]:
                    run(browser, origin, width, height, ready, args.artifact)
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join()


if __name__ == '__main__':
    main()
