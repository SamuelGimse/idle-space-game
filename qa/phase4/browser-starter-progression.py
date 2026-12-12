"""Exercise the fresh compact starter through Svale, Pip and a complete hull room."""

import json
import runpy
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]
BASE = runpy.run_path(str(Path(__file__).with_name('browser-restoration.py')))
button = BASE['button']
close = BASE['close']
export_save = BASE['export_save']
import_save = BASE['import_save']
until = BASE['until']


def work_shift(page):
    button(page, 'Settings').click()
    button(page, 'Test controls').click()
    button(page, '07:00 Work').click()
    close(page)


def open_station(page, x, y, title):
    button(page, 'Fit ship').click()
    page.clock.run_for(100)
    canvas = page.locator('canvas.deck')
    box = canvas.bounding_box()
    assert box is not None
    # Compact v4 starts with a native 656 × 544 projection and origin 88,48.
    scale = min(box['width'] / 656, box['height'] / 544, 4)
    left = (box['width'] - 656 * scale) / 2
    top = (box['height'] - 544 * scale) / 2
    canvas.click(position={'x': left + (88 + x * 16) * scale,
                           'y': top + (48 + y * 16) * scale})
    expect(page.locator('.popover .heading strong')).to_have_text(title)


def open_target(page, title):
    button(page, 'Radar').click()
    button(page, 'Inspect ' + title).click()
    expect(page.locator('.popover .heading strong')).to_have_text(title)


def place_build(page, action):
    button(page, action).click()
    button(page, 'Place').click()
    confirm = button(page, 'Confirm blueprint')
    expect(confirm).to_be_enabled()
    confirm.click()


def run(page, origin, output):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install()
    page.goto(origin + '/?starter=1')
    expect(page.locator('canvas.deck')).to_be_visible()
    initial = export_save(page)
    assert initial['bridgeRevision'] == 4
    assert not initial['exploration']['coffinFound'] and not initial['restoration']['pipCommissioned']
    assert all(initial['production']['stock'].get(key, 0) == 0
               for key in ('scrap', 'ironOre', 'ironBar', 'metalPlate'))
    work_shift(page)

    button(page, 'Inventory').click()
    button(page, 'Restore Room').click()
    recover = button(page, 'Recover scrap from cargo')
    until(page, recover.is_visible)
    recover.click()
    close(page)
    work_shift(page)

    open_station(page, 13.5, 23.5, 'Smelter')
    button(page, 'Restore Room').click()
    until(page, lambda: BASE['operational'](page))
    close(page)

    button(page, 'Radar').click()
    button(page, 'Open Mining Cannon').click()
    repair = button(page, 'Repair port cannon by EVA')
    until(page, repair.is_enabled)
    repair.click()
    until(page, lambda: page.get_by_text('Port cannon · Ready', exact=True).is_visible())
    close(page)

    open_target(page, 'Svale wreck')
    button(page, 'Set course').click()
    until(page, lambda: page.get_by_text('wreck · In range', exact=True).is_visible(), seconds=300)
    close(page)
    work_shift(page)
    open_target(page, 'Svale wreck')
    salvage = button(page, 'Order EVA salvage')
    until(page, salvage.is_enabled)
    salvage.click()
    until(page, lambda: page.get_by_text('Cargo secured · deliver to storage', exact=True).is_visible())
    close(page)
    carried = export_save(page)
    assert not carried['exploration']['coffinFound'] and carried['eva']['mission'] is not None
    import_save(page, carried)
    open_target(page, 'Svale wreck')
    until(page, lambda: page.get_by_text('wreck · Exhausted', exact=True).is_visible(), seconds=300)
    close(page)
    recovered = export_save(page)
    assert recovered['exploration']['coffinFound'] and recovered['eva']['mission'] is None
    assert dict(recovered['systems']['universe']['extracted'])['wreck'] == 1

    work_shift(page)
    open_target(page, 'Iron asteroid')
    button(page, 'Set course').click()
    close(page)
    button(page, 'Radar').click()
    button(page, 'Open collector').click()
    debris = page.get_by_role('button', name='Return to Iron asteroid ·', exact=False)
    until(page, debris.is_visible, seconds=1080)
    debris.click()
    delivered = page.locator('.popover .readout').get_by_text('Delivered', exact=True)
    delivered = delivered.locator('xpath=following-sibling::strong[1]')
    until(page, lambda: int(delivered.inner_text()) >= 7, seconds=1080, increment=4)
    close(page)

    # Two bars restore the workshop, one commissions Pip, one builds a
    # corridor, and three become the plates placed in the first hull room.
    mined = export_save(page)
    assert mined['production']['stock']['ironOre'] >= 7
    work_shift(page)
    open_station(page, 13.5, 23.5, 'Smelter')
    production = page.get_by_role('region', name='Materials and production')
    for _ in range(7):
        button(page, 'Smelt iron').click()
        until(page, lambda: production.get_by_text('No production orders', exact=True).is_visible(),
              seconds=240)
    close(page)
    assert export_save(page)['production']['stock']['ironBar'] == 7

    work_shift(page)
    open_station(page, 18.5, 21.5, 'Workshop')
    button(page, 'Restore Room').click()
    until(page, lambda: BASE['operational'](page))
    close(page)
    workshop = export_save(page)
    assert 'makerLab' not in workshop['restoration']['locked']
    assert workshop['production']['stock']['ironBar'] == 5

    button(page, 'Pip').click()
    button(page, 'Commission Pip').click()
    until(page, lambda: page.get_by_text('Default transport worker', exact=False).is_visible())
    close(page)
    commissioned = export_save(page)
    assert commissioned['restoration']['pipCommissioned'] and commissioned['pip']['enabled']
    assert commissioned['production']['stock']['ironBar'] == 4

    work_shift(page)
    open_station(page, 18.5, 21.5, 'Workshop')
    craft = button(page, 'Craft metal plate')
    for _ in range(3):
        craft.click()
    close(page)
    open_station(page, 13.5, 23.5, 'Smelter')
    until(page, lambda: production.get_by_text('No production orders', exact=True).is_visible())
    close(page)
    plated = export_save(page)
    assert plated['production']['stock']['metalPlate'] == 3
    assert plated['production']['stock']['ironBar'] == 1

    work_shift(page)
    button(page, 'Construction PC').click()
    place_build(page, 'Queue Straight corridor')
    until(page, lambda: page.get_by_text('No build orders', exact=True).is_visible())
    place_build(page, 'Build hull room')
    until(page, lambda: page.get_by_text('No build orders', exact=True).is_visible(), seconds=420)
    close(page)
    final = export_save(page)
    assert [order['kind'] for order in final['construction']['completed']] == [
        'corridor-straight', 'hullRoom',
    ]
    assert final['production']['stock'].get('ironBar', 0) == 0
    assert final['production']['stock'].get('metalPlate', 0) == 0
    assert final['construction']['orders'] == []
    assert final['restoration']['pipCommissioned']
    assert not errors, errors
    (output / 'compact-progression-ledger.json').write_text(json.dumps(final, indent=2), encoding='utf-8')
    page.screenshot(path=output / 'compact-progression.png')
    print('PASS compact v4: Svale EVA save/load, physical mining, smelting, Workshop, Pip and hull room')


def main():
    output = ROOT / 'qa-output'
    output.mkdir(exist_ok=True)
    server = ThreadingHTTPServer(
        ('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=ROOT / 'dist'),
    )
    worker = Thread(target=server.serve_forever, daemon=True)
    worker.start()
    try:
        with TemporaryDirectory() as profile, sync_playwright() as playwright:
            context = playwright.chromium.launch_persistent_context(
                profile, headless=True, accept_downloads=True, viewport={'width': 1440, 'height': 900},
            )
            context.tracing.start(screenshots=True, snapshots=True, sources=True)
            try:
                run(context.new_page(), f'http://127.0.0.1:{server.server_port}', output)
            finally:
                context.tracing.stop(path=str(output / 'compact-progression-trace.zip'))
                context.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join()


if __name__ == '__main__':
    main()
