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
            expect(page.locator('canvas.deck')).to_be_visible()
            page.get_by_role('button', name='Radar', exact=True).click()
            radar = page.get_by_role('region', name='Radar display')
            telemetry = page.get_by_role('complementary', name='Radar telemetry')
            expect(radar).to_be_visible()
            expect(telemetry).to_be_visible()
            deck = page.locator('canvas.deck').bounding_box()
            assert radar.bounding_box()['x'] < deck['x'] < telemetry.bounding_box()['x']
            radar.get_by_role('button', name='Cannons', exact=True).click()
            expect(page.get_by_role('button', name='Repair port cannon by EVA', exact=True)).to_be_enabled()
            page.get_by_role('button', name='Close panel', exact=True).click()
            page.get_by_role('button', name='Work PC', exact=True).click()
            expect(page.get_by_role('region', name='Work PC', exact=True)).to_be_visible()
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
            assert not errors, errors
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join()
    print('PASS compact starter: published boot, isolated save, Cargo repair and scrap recovery')


if __name__ == '__main__':
    main()
