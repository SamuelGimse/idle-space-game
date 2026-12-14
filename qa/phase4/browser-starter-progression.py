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
import_save = BASE['import_save']
until = BASE['until']


def control(page, name, exact=True):
    item = button(page, name) if exact else page.get_by_role('button', name=name, exact=False)
    expect(item).to_be_visible()
    return item


def export_save(page):
    button(page, 'Settings').click()
    control(page, 'Game').click()
    with page.expect_download() as download:
        control(page, 'Save file').click()
    snapshot = json.loads(Path(download.value.path()).read_text(encoding='utf-8'))
    close(page)
    return snapshot


def work_shift(page):
    button(page, 'Settings').click()
    control(page, 'Test controls').click()
    control(page, '07:00 Work').click()
    close(page)


def open_station(page, x, y, title):
    button(page, 'Fit ship').click()
    menu_close = page.get_by_role('button', name='Close menu', exact=True)
    if menu_close.is_visible():
        menu_close.click()
    page.clock.run_for(100)
    canvas = page.locator('canvas.deck')
    box = canvas.bounding_box()
    assert box is not None
    # Compact v5 includes the transverse passages, with origin 88,48.
    scale = min(box['width'] / 712, box['height'] / 544, 4)
    left = (box['width'] - 712 * scale) / 2
    top = (box['height'] - 544 * scale) / 2
    canvas.click(position={'x': left + (88 + x * 16) * scale,
                           'y': top + (48 + y * 16) * scale})
    expect(page.locator('.popover .heading strong')).to_have_text(title)


def open_target(page, title):
    button(page, 'Radar').click()
    target = button(page, 'Inspect ' + title)
    next_target = button(page, 'Next radar target')
    selected = page.get_by_role('complementary', name='Radar telemetry').get_by_role(
        'button', name='Inspect', exact=False,
    )
    # Advancing must change target even after the selected ID reorders the map.
    for _ in range(30):
        if target.is_visible() or not next_target.is_enabled():
            break
        previous = selected.get_attribute('aria-label')
        assert previous
        next_target.click()
        expect(selected).not_to_have_attribute('aria-label', previous)
    target.click()
    expect(page.locator('.popover .heading strong')).to_have_text(title)


def check_cost(action, material, quantity):
    badge = action.locator(f'.resource-cost[data-material="{material}"][data-quantity="{quantity}"]')
    expect(badge).to_be_visible()
    expect(badge.locator('b')).to_have_text(str(quantity))
    expect(badge.locator('img')).to_be_visible()
    assert badge.locator('img').evaluate('(image) => image.complete && image.naturalWidth > 0')


def place_build(page, category, action, material, quantity):
    category_button = control(page, category)
    expect(category_button).to_have_attribute('aria-expanded', 'false')
    category_button.click()
    expect(category_button).to_have_attribute('aria-expanded', 'true')
    blueprint = control(page, action)
    expect(blueprint.locator('.blueprint')).to_be_visible()
    check_cost(blueprint, material, quantity)
    blueprint.click()
    control(page, 'Place').click()
    confirm = control(page, 'Confirm blueprint')
    expect(confirm).to_be_enabled()
    confirm.click()


def finish_production(page):
    button(page, 'Work PC').click()
    belt = page.get_by_role('region', name='Work PC')
    belt.get_by_role('button', name='Production', exact=True).click()
    until(page, lambda: belt.get_by_text('No jobs in this queue', exact=True).is_visible(), seconds=240)
    close(page)


def run(page, origin, output):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install()
    page.goto(origin + '/?starter=1&debug=1')
    expect(page.locator('canvas.deck')).to_be_visible()
    initial = export_save(page)
    assert initial['bridgeRevision'] == 5
    assert not initial['exploration']['coffinFound'] and not initial['restoration']['pipCommissioned']
    assert all(initial['production']['stock'].get(key, 0) == 0
               for key in ('scrap', 'ironOre', 'ironBar', 'metalPlate'))
    work_shift(page)

    button(page, 'Inventory').click()
    control(page, 'Restore Room').click()
    recover = page.get_by_role('button', name='Recover scrap from cargo', include_hidden=True)
    until(page, lambda: bool(recover.count()))
    control(page, 'Recover scrap from cargo').click()
    close(page)
    work_shift(page)

    open_station(page, 16.5, 23.5, 'Smelter')
    control(page, 'Restore Room').click()
    until(page, lambda: BASE['operational'](page))
    check_cost(control(page, 'Upgrade smelter'), 'ironBar', 1)
    close(page)

    button(page, 'Radar').click()
    button(page, 'Cannons').click()
    port = button(page, 'Port cannon')
    port.click()
    repair = control(page, 'Repair port cannon by EVA')
    until(page, repair.is_enabled)
    repair.click()
    until(page, lambda: port.get_by_text('Ready · Aft', exact=True).is_visible())
    close(page)

    open_target(page, 'Svale wreck')
    control(page, 'Set course').click()
    until(page, lambda: page.get_by_text('wreck · In range', exact=True).is_visible(), seconds=300)
    close(page)
    work_shift(page)
    open_target(page, 'Svale wreck')
    salvage = control(page, 'Order EVA salvage')
    until(page, salvage.is_enabled)
    salvage.click()
    until(page, lambda: page.locator('.activity-status').text_content() == 'EVA · inbound')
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
    control(page, 'Set course').click()
    close(page)
    button(page, 'Radar').click()
    button(page, 'Collector').click()
    debris = page.get_by_role('button', name='Return to Iron asteroid ·', include_hidden=True)
    until(page, lambda: bool(debris.count()), seconds=1080)
    control(page, 'Return to Iron asteroid ·', exact=False).click()
    delivered = page.locator('.popover .readout').get_by_text('Delivered', exact=True)
    delivered = delivered.locator('xpath=following-sibling::strong[1]')
    until(page, lambda: int(delivered.inner_text()) >= 8, seconds=1080, increment=4)
    close(page)

    # Two bars restore the Workshop, three repair Pip, one builds a
    # corridor, and three become hull plates. Reclaim the spare scrap for the ninth bar.
    mined = export_save(page)
    assert mined['production']['stock']['ironOre'] >= 8
    work_shift(page)
    open_station(page, 16.5, 23.5, 'Smelter')
    oven = page.get_by_role('region', name='Furnace chamber')
    load = oven.get_by_role('form', name='Load furnace')
    feed = load.get_by_role('combobox', name='Furnace material')
    expect(load.get_by_role('button')).to_have_count(1)
    expect(feed.locator('option[value="smeltCopper"]')).to_be_disabled()
    feed.select_option('reclaimScrap')
    expect(load.get_by_role('img', name='2 Scrap to 1 Iron bar', exact=True)).to_be_visible()
    expect(load.get_by_role('button', name='Reclaim scrap', exact=True)).to_be_visible()
    feed.select_option('R06')
    expect(oven.get_by_role('combobox', name='Automatic machine priority')).to_be_hidden()
    for index in range(8):
        if index:
            open_station(page, 16.5, 23.5, 'Smelter')
        control(page, 'Smelt iron').click()
        finish_production(page)
    open_station(page, 16.5, 23.5, 'Smelter')
    feed.select_option('reclaimScrap')
    control(page, 'Reclaim scrap').click()
    finish_production(page)
    assert export_save(page)['production']['stock']['ironBar'] == 9

    work_shift(page)
    open_station(page, 24.5, 21.5, 'Workshop')
    control(page, 'Restore Room').click()
    until(page, lambda: BASE['operational'](page))
    check_cost(control(page, 'Upgrade workshop'), 'ironBar', 1)
    close(page)
    workshop = export_save(page)
    assert 'makerLab' not in workshop['restoration']['locked']
    assert workshop['production']['stock']['ironBar'] == 7

    button(page, 'Pip').click()
    repair = control(page, 'Repair Pip')
    check_cost(repair, 'ironBar', 3)
    repair.click()
    until(page, lambda: page.get_by_text('Default transport worker', exact=False).is_visible())
    close(page)
    commissioned = export_save(page)
    assert commissioned['restoration']['pipCommissioned'] and commissioned['pip']['enabled']
    assert commissioned['production']['stock']['ironBar'] == 4

    work_shift(page)
    open_station(page, 24.5, 21.5, 'Workshop')
    for _ in range(3):
        craft = control(page, 'Craft metal plate')
        check_cost(craft, 'ironBar', 1)
        craft.click()
    finish_production(page)
    plated = export_save(page)
    assert plated['production']['stock']['metalPlate'] == 3
    assert plated['production']['stock']['ironBar'] == 1

    work_shift(page)
    button(page, 'Construction PC').click()
    expect(button(page, 'Upgrade workshop')).to_have_count(0)
    control(page, 'Equipment').click()
    overview = page.get_by_role('region', name='Equipment levels')
    workshop_card = button(overview, 'Open Workshop')
    expect(workshop_card.locator('.equipment-level')).to_contain_text('L1')
    expect(button(page, 'Upgrade workshop')).to_have_count(0)
    workshop_card.click()
    check_cost(control(page, 'Upgrade workshop'), 'ironBar', 1)
    close(page)
    button(page, 'Construction PC').click()
    place_build(page, 'Corridors', 'Queue Straight corridor', 'ironBar', 1)
    until(page, lambda: page.get_by_text('No build orders', exact=True).is_visible())
    place_build(page, 'Rooms', 'Build hull room', 'metalPlate', 3)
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
    print('PASS compact v5: Svale EVA save/load, physical mining, smelting, Workshop, Pip and hull room')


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
