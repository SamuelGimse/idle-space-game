"""Exercise the published starter edition and its isolated browser save."""

import json
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
SUFFIX = ':42e-meals:phase5-mining:eva:starter-deck-v4'
JOURNAL = 'idle-space-game:home-checkpoint-v1' + SUFFIX


def save(page):
    page.get_by_role('button', name='Settings', exact=True).click()
    page.get_by_role('button', name='Game', exact=True).click()
    page.get_by_role('button', name='Save', exact=True).click()
    expect(page.get_by_text('Game saved locally', exact=True)).to_be_visible()
    return page.evaluate('(key) => JSON.parse(localStorage.getItem(key))', JOURNAL)


def range_circles(canvas):
    """Read the range outlines stroked on the live scene during one frame."""
    return canvas.evaluate("""async (canvas) => {
        const context = canvas.getContext('2d');
        const { arc, stroke } = context;
        context.save();
        context.strokeStyle = '#f0c991c0';
        const rangeStroke = context.strokeStyle;
        context.restore();

        const circles = [];
        let circle;
        context.arc = function (x, y, radius, start, end, ...options) {
            circle = start === 0 && end === 2 * Math.PI ? { x, y, radius } : undefined;
            return arc.call(this, x, y, radius, start, end, ...options);
        };
        context.stroke = function (...args) {
            if (circle && this.strokeStyle === rangeStroke) circles.push(circle);
            return stroke.apply(this, args);
        };
        try {
            await new Promise(resolve => requestAnimationFrame(resolve));
            return circles;
        } finally {
            context.arc = arc;
            context.stroke = stroke;
        }
    }""")


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else '/?starter=1'
    server = ThreadingHTTPServer(
        ('127.0.0.1', 0),
        partial(SimpleHTTPRequestHandler, directory=ROOT / 'dist'),
    )
    worker = Thread(target=server.serve_forever, daemon=True)
    worker.start()
    origin = f'http://127.0.0.1:{server.server_port}'
    errors = []
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch()
            page = browser.new_page(viewport={'width': 1440, 'height': 900})
            page.clock.install()
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.goto(origin + path)
            canvas = page.locator('canvas.deck')
            expect(canvas).to_be_visible()
            deck = canvas.bounding_box()
            fit = page.get_by_role('button', name='Fit ship', exact=True)
            expect(fit).to_have_text('Fit')
            page.get_by_role('button', name='Radar', exact=True).click()
            radar = page.get_by_role('region', name='Radar display')
            telemetry = page.get_by_role('complementary', name='Radar telemetry')
            expect(radar).to_be_visible()
            expect(telemetry).to_be_visible()
            assert canvas.bounding_box() == deck
            assert radar.bounding_box()['x'] < deck['width'] / 2 < telemetry.bounding_box()['x']
            expect(fit).to_have_text('Fit')
            assert range_circles(canvas) == []
            radar.get_by_role('button', name='Cannons', exact=True).click()
            guns = page.get_by_role('complementary', name='Bow cannons', exact=True)
            port = guns.get_by_role('button', name='Port cannon', exact=True)
            starboard = guns.get_by_role('button', name='Starboard cannon', exact=True)
            port_repair = guns.get_by_role('button', name='Repair port cannon by EVA', exact=True)
            expect(port).to_have_attribute('aria-expanded', 'false')
            expect(starboard).to_have_attribute('aria-expanded', 'false')
            expect(page.locator('.popover')).to_have_count(0)
            expect(radar).to_have_count(0)
            assert canvas.bounding_box() == deck
            circles = range_circles(canvas)
            assert len(circles) == 2, circles
            port_circle, starboard_circle = sorted(circles, key=lambda circle: circle['y'])
            assert port_circle['y'] < starboard_circle['y']
            assert port_circle['radius'] == starboard_circle['radius'] > 0
            port.click()
            expect(port_repair).to_be_enabled()
            assert range_circles(canvas) == [port_circle]
            starboard.click()
            expect(port_repair).to_have_count(0)
            expect(guns.get_by_role('button', name='Repair starboard cannon by EVA')).to_be_enabled()
            assert range_circles(canvas) == [starboard_circle]
            guns.get_by_role('button', name='Move forward', exact=True).click()
            expect(starboard.get_by_text('Damaged · Fore', exact=True)).to_be_visible()
            moved, = range_circles(canvas)
            assert moved['x'] > starboard_circle['x']
            assert moved['radius'] == starboard_circle['radius']
            starboard.click()
            expect(starboard).to_have_attribute('aria-expanded', 'false')
            expect(page.locator('.popover')).to_have_count(0)
            circles = range_circles(canvas)
            assert len(circles) == 2 and port_circle in circles and moved in circles
            guns.get_by_role('button', name='Close panel', exact=True).click()
            assert range_circles(canvas) == []
            page.get_by_role('button', name='Work PC', exact=True).click()
            belt = page.get_by_role('region', name='Work PC', exact=True)
            expect(belt).to_be_visible()
            assert canvas.bounding_box() == deck
            assert abs(belt.bounding_box()['width'] - deck['width']) < 2
            expect(page.get_by_role('button', name='Restore Cargo Hold', exact=True)).to_be_visible()
            page.get_by_role('button', name='Close panel', exact=True).click()
            page.get_by_role('button', name='Construction PC', exact=True).click()
            expect(page.get_by_text('Construction PC is offline.', exact=False)).to_be_visible()
            page.get_by_role('button', name='Close panel', exact=True).click()
            record = save(page)
            current = record['current']
            assert current['bridgeRevision'] == 4, current
            assert current['layout'] == 'home-v4'
            assert set(current['restoration']['locked']) == {
                'storage', 'collection', 'smelter', 'sheetPress', 'rodMachine',
                'makerLab', 'researchLab', 'probeBay',
            }
            assert current['eva']['mission'] is None and current['mining']['cannon']
            assert page.evaluate(
                """() => localStorage.getItem(
                    'idle-space-game:home-checkpoint-v1:modular:bridge-v2'
                )"""
            ) is None
            with page.expect_download() as download:
                page.get_by_role('button', name='Save file', exact=True).click()
            exported = json.loads(Path(download.value.path()).read_text(encoding='utf-8'))
            assert exported['bridgeRevision'] == 4
            page.reload()
            expect(page.get_by_text('Saved game resumed', exact=True)).to_be_visible()
            assert save(page)['revision'] > record['revision']
            page.get_by_role('button', name='Test controls', exact=True).click()
            page.get_by_role('button', name='07:00 Work', exact=True).click()
            page.get_by_role('button', name='Close panel', exact=True).click()
            page.get_by_role('button', name='Inventory', exact=True).click()
            page.get_by_role('button', name='Restore Room', exact=True).click()
            recover = page.get_by_role('button', name='Recover scrap from cargo', exact=True)
            for _ in range(60):
                if recover.is_visible():
                    break
                page.clock.fast_forward(4000)
            expect(recover).to_be_visible()
            recover.click()
            expect(page.get_by_role('region', name='Storage inventory')).to_be_visible()
            expect(page.get_by_role('button', name='Use scrap to restore Smelter', exact=True)).to_be_visible()
            page.get_by_role('button', name='Work PC', exact=True).click()
            expect(page.get_by_role('region', name='Queued jobs')).to_be_visible()
            page.get_by_role('button', name='Inventory', exact=True).click()
            (ROOT / 'qa-output').mkdir(exist_ok=True)
            page.screenshot(path=ROOT / 'qa-output' / 'starter-deck.png')
            page.get_by_role('button', name='Close panel', exact=True).click()
            page.get_by_role('button', name='Navigation', exact=True).click()
            cruise = page.get_by_role('form', name='Cruise control', exact=True)
            expect(cruise).to_be_visible()
            cruise.get_by_label('Heading (°)', exact=True).fill('270')
            cruise.get_by_label('Speed (px/s)', exact=True).fill('30')
            cruise.get_by_role('combobox', name='Obstacles', exact=True).select_option('stop')
            cruise.get_by_role('button', name='Engage cruise', exact=True).click()
            expect(cruise.get_by_role('button', name='Update cruise course', exact=True)).to_be_visible()
            page.clock.fast_forward(1000)
            expect(page.locator('.flight-hud').get_by_role(
                'img', name='Heading 270°', exact=True,
            )).to_be_visible()
            page.get_by_role('button', name='Brake / stop (Space)', exact=True).click()
            expect(cruise.get_by_role('button', name='Engage cruise', exact=True)).to_be_visible()
            page.get_by_role('button', name='Close panel', exact=True).click()
            page.mouse.move(700, 400)
            page.mouse.wheel(0, 85)
            page.clock.run_for(160)
            expect(fit).not_to_have_text('Fit')
            fit.click()
            expect(fit).to_have_text('Fit')
            for _ in range(4):
                page.get_by_role('button', name='Zoom out', exact=True).click()
            expect(fit).to_have_text('12.5% Fit')
            page.mouse.move(710, 405)
            page.mouse.down(button='right')
            page.mouse.move(560, 455, steps=4)
            page.mouse.up(button='right')
            # The initial asteroid is rendered at the projected position even after panning.
            scale = min(deck['width'] / 656, deck['height'] / 544, 4) / 8
            x = deck['width'] / 2 + (332 + 1900 - 328) * scale - 150
            y = deck['height'] / 2 + (336 + 700 - 272) * scale + 50
            page.mouse.move(x, y)
            expect(canvas).to_have_class('deck active')
            page.mouse.click(x, y)
            expect(page.locator('.popover .heading strong')).to_have_text('Iron asteroid')
            page.get_by_role('button', name='Set course', exact=True).click()
            expect(telemetry.get_by_text('Autopilot', exact=True)).to_be_visible()
            assert canvas.bounding_box() == deck
            assert not errors, errors
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join()
    print('PASS compact starter: published boot, isolated save, Cargo repair and scrap recovery')


if __name__ == '__main__':
    main()
