"""Real Vue 42d progression from restored Collection Room to Workshop and Pip.

No synthetic stock or actor state. The earlier restoration smoke supplies the
real starting progression; only existing UI actions and test clock are used.
"""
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
until = BASE['until']
export_save = BASE['export_save']
import_save = BASE['import_save']
operational = BASE['operational']


def click_tile(page, x, y):
    box = page.locator('canvas.deck').bounding_box()
    assert box is not None
    scale = min(box['width'] / 1240, box['height'] / 480, 4)
    left = box['x'] + (box['width'] - 1240 * scale) / 2
    top = box['y'] + (box['height'] - 480 * scale) / 2
    page.mouse.click(left + (88 + x * 16) * scale, top + (48 + y * 16) * scale)


def fit(page):
    button(page, 'Fit ship').click()
    page.clock.run_for(100)


def open_room(page, x, y, title):
    fit(page)
    click_tile(page, x, y)
    expect(page.locator('.popover .heading strong')).to_have_text(title)


def clock(page, label):
    button(page, 'Settings').click()
    button(page, 'Test controls').click()
    button(page, label).click()
    close(page)


def target(page, title):
    button(page, 'Radar').click()
    button(page, 'Inspect ' + title).click()
    expect(page.locator('.popover .heading strong')).to_have_text(title)
    expect(button(page, 'Set course')).to_be_visible()


def smelter(page):
    fit(page)
    click_tile(page, 16.5, 6.5)
    expect(page.locator('.popover .heading strong')).to_have_text('Smelter')
    expect(button(page, 'Smelt iron')).to_be_visible()


def stock(snapshot, key):
    return snapshot['production']['stock'].get(key, 0)


def restore_room(page, x, y, title):
    open_room(page, x, y, title)
    button(page, 'Restore Room').click()
    expect(button(page, 'Restoration queued')).to_be_disabled()
    until(page, lambda: operational(page), seconds=240, increment=4)
    close(page)


def only_order(snapshot, status):
    orders = [order for order in snapshot['production']['orders'] if order['status'] == status]
    assert len(orders) == 1, orders
    return orders[0]


def run(page, origin, output):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    BASE['run'](page, origin, output)
    close(page)
    clock(page, '07:00 Work')

    button(page, 'Construction PC').click()
    expect(page.get_by_text('Construction PC is offline.', exact=False)).to_be_visible()
    close(page)
    button(page, 'Pip').click()
    expect(button(page, 'Commission Pip')).to_be_disabled()
    close(page)
    initial = export_save(page)
    assert not initial['exploration']['coffinFound']
    assert not initial['restoration']['pipCommissioned']
    assert stock(initial, 'ironOre') == stock(initial, 'ironBar') == 0

    target(page, 'Svale wreck')
    button(page, 'Set course').click()
    salvage = button(page, 'Salvage wreck')
    until(page, lambda: salvage.is_enabled(), seconds=240, increment=4)
    salvage.click()
    expect(salvage).to_be_disabled()
    close(page)
    recovered = export_save(page)
    assert recovered['exploration']['coffinFound']
    assert recovered['exploration']['wreckSalvaged']
    assert dict(recovered['systems']['universe']['extracted'])['wreck'] == 1
    assert stock(recovered, 'ironOre') == 0

    target(page, 'Iron asteroid')
    button(page, 'Set course').click()
    mine = button(page, 'Mine iron ore')
    until(page, lambda: mine.is_enabled(), seconds=240, increment=4)
    for _ in range(6):
        mine.click()
        expect(mine).to_be_disabled()
        until(page, lambda: mine.is_enabled(), seconds=60, increment=1)
    close(page)
    mined = export_save(page)
    assert mined['exploration']['asteroidOre'] == 2
    assert stock(mined, 'ironOre') == 6
    assert stock(mined, 'ironBar') == 0
    assert dict(mined['systems']['universe']['extracted'])['wreck'] == 1

    # Priority and ordering use real mined ore, with Callum asleep so no pickup
    # can race the controls. Reload the edited queue, then cancel both orders.
    clock(page, '00:00 Sleep')
    smelter(page)
    button(page, 'Smelt iron').click()
    button(page, 'Smelt iron').click()
    close(page)
    queued = export_save(page)
    first, second = [entry['id'] for entry in queued['production']['orders']
                     if entry['status'] == 'reserved']
    smelter(page)
    button(page, 'Move ' + second + ' up within priority').click()
    expect(button(page, 'Move ' + second + ' up within priority')).to_be_disabled()
    button(page, 'Priority of ' + first).click()
    expect(button(page, 'Priority of ' + first)).to_have_text('high')
    close(page)
    reordered = export_save(page)
    active = [entry for entry in reordered['production']['orders']
              if entry['status'] == 'reserved']
    assert [entry['id'] for entry in active] == [second, first]
    assert active[1]['priority'] == 'high'
    assert stock(reordered, 'ironOre') == 6
    import_save(page, reordered)
    smelter(page)
    expect(button(page, 'Priority of ' + first)).to_have_text('high')
    button(page, 'Cancel ' + first).click()
    button(page, 'Cancel ' + second).click()
    close(page)

    # Observe a real reservation and a physical load. Sleep interrupts the
    # transport, but neither cancellation nor another actor can take its ore.
    clock(page, '07:00 Work')
    smelter(page)
    button(page, 'Smelt iron').click()
    expect(page.locator('.production-panel')).to_contain_text('Reserved')
    close(page)
    reserved = export_save(page)
    order = only_order(reserved, 'reserved')
    assert stock(reserved, 'ironOre') == 6
    smelter(page)
    panel = page.locator('.production-panel')
    until(page, lambda: panel.get_by_text('Carrying iron ore to furnace', exact=False).is_visible(),
          seconds=180, increment=1)
    expect(button(page, 'Cancel ' + order['id'])).to_be_disabled()
    expect(page.get_by_role('combobox', name='Assign ' + order['id'])).to_be_disabled()
    close(page)
    clock(page, '00:00 Sleep')
    mid = export_save(page)
    assert only_order(mid, 'carrying-ore')['id'] == order['id']
    assert stock(mid, 'ironOre') == 5 and stock(mid, 'ironBar') == 0
    assert not mid['pip']['enabled']
    page.clock.fast_forward(5000)
    sleeping = export_save(page)
    assert only_order(sleeping, 'carrying-ore')['id'] == order['id']
    assert sleeping['production']['stock'] == mid['production']['stock']
    import_save(page, mid)
    reloaded = export_save(page)
    assert only_order(reloaded, 'carrying-ore')['id'] == order['id']
    assert reloaded['production']['stock'] == mid['production']['stock']
    clock(page, '07:00 Work')
    smelter(page)
    until(page, lambda: panel.get_by_text('No production orders', exact=True).is_visible(),
          seconds=240, increment=4)
    close(page)
    delivered = export_save(page)
    assert only_order(delivered, 'completed')['id'] == order['id']
    assert stock(delivered, 'ironBar') == 1 and stock(delivered, 'ironOre') == 5

    # One physical production order at a time; check the ledger after each.
    for amount in range(2, 7):
        clock(page, '07:00 Work')
        smelter(page)
        button(page, 'Smelt iron').click()
        until(page, lambda: panel.get_by_text('No production orders', exact=True).is_visible(),
              seconds=240, increment=4)
        close(page)
        delivered = export_save(page)
        assert stock(delivered, 'ironBar') == amount, delivered['production']
        assert stock(delivered, 'ironOre') == 6 - amount
        assert len([o for o in delivered['production']['orders'] if o['status'] == 'completed']) == amount

    clock(page, '07:00 Work')
    restore_room(page, 28.5, 7.5, 'Workshop')
    after_workshop = export_save(page)
    assert 'makerLab' not in after_workshop['restoration']['locked']
    assert stock(after_workshop, 'ironBar') == 4
    button(page, 'Construction PC').click()
    expect(button(page, 'Queue workshop module')).to_be_enabled()
    expect(button(page, 'Queue storage module')).to_be_enabled()
    expect(button(page, 'Upgrade radar')).to_have_count(0)
    expect(button(page, 'Upgrade Work PC')).to_have_count(0)
    close(page)
    restore_room(page, 9.5, 18.5, 'Robot bay')
    after_bay = export_save(page)
    assert 'robotBay' not in after_bay['restoration']['locked']
    assert not after_bay['restoration']['pipCommissioned']
    assert stock(after_bay, 'ironBar') == 2
    button(page, 'Pip').click()
    button(page, 'Commission Pip').click()
    expect(button(page, 'Commissioning queued')).to_be_disabled()
    until(page, lambda: page.get_by_text('Default transport worker', exact=False).is_visible(),
          seconds=240, increment=4)
    close(page)
    commissioned = export_save(page)
    assert commissioned['restoration']['pipCommissioned']
    assert stock(commissioned, 'ironBar') == 1

    button(page, 'Construction PC').click()
    button(page, 'Queue storage module').click()
    expect(page.get_by_role('region', name='Construction orders')).to_contain_text('Storage module')
    button(page, 'Place').click()
    expect(button(page, 'Confirm blueprint')).to_be_enabled()
    button(page, 'Confirm blueprint').click()
    expect(page.get_by_text('Construction site placed', exact=True)).to_be_visible()
    until(page, lambda: page.get_by_text('No build orders', exact=True).is_visible(),
          seconds=300, increment=4)
    close(page)
    final = export_save(page)
    assert final['construction']['orders'] == []
    assert len(final['construction'].get('completed', [])) == 1
    assert final['construction']['completed'][0]['kind'] == 'storage'
    assert stock(final, 'ironBar') == stock(final, 'ironOre') == 0
    assert dict(final['systems']['universe']['extracted'])['wreck'] == 1
    assert dict(final['systems']['universe']['extracted'])['asteroid'] == 6
    assert final['restoration']['pipCommissioned']
    # Craft the two remaining asteroid units after the original progression assertions.
    for label, material in [('Craft metal plate', 'metalPlate'),
                            ('Craft mechanical part', 'mechanicalPart')]:
        clock(page, '07:00 Work')
        target(page, 'Iron asteroid')
        mine = button(page, 'Mine iron ore')
        until(page, lambda: mine.is_enabled(), seconds=240, increment=4)
        mine.click()
        page.clock.run_for(60000)
        close(page)
        smelter(page)
        button(page, 'Smelt iron').click()
        until(page, lambda: panel.get_by_text('No production orders', exact=True).is_visible(),
              seconds=240, increment=4)
        close(page)
        open_room(page, 28.5, 7.5, 'Workshop')
        expect(button(page, label)).to_be_enabled()
        button(page, label).click()
        expect(button(page, label)).to_be_disabled()
        close(page)
        smelter(page)
        until(page, lambda: panel.get_by_text('No production orders', exact=True).is_visible(),
              seconds=240, increment=4)
        close(page)
        crafted = export_save(page)
        assert stock(crafted, material) == 1
        assert stock(crafted, 'ironBar') == 0

    clock(page, '07:00 Work')
    button(page, 'Radar').click()
    expect(button(page, 'Upgrade radar')).to_be_enabled()
    button(page, 'Upgrade radar').click()
    expect(button(page, 'Upgrade radar')).to_be_disabled()
    close(page)
    button(page, 'Work PC').click()
    button(page, 'Upgrade').click()
    expect(button(page, 'Upgrade Work PC')).to_be_enabled()
    button(page, 'Upgrade Work PC').click()
    expect(button(page, 'Upgrade Work PC')).to_be_disabled()
    close(page)
    queued = export_save(page)
    assert queued['systems']['universe']['radarLevel'] == 1
    assert queued['director']['computerLevel'] == 1
    installation_ids = {'installRadar', 'installComputer'}
    assert {order['recipeId'] for order in queued['production']['orders']
            if order['status'] not in ('completed', 'cancelled')} == installation_ids
    smelter(page)
    until(page, lambda: panel.get_by_text('No production orders', exact=True).is_visible(),
          seconds=360, increment=4)
    close(page)
    button(page, 'Radar').click()
    expect(page.get_by_role('region', name='Navigation map')).to_contain_text('Range 3600 px')
    expect(button(page, 'Upgrade radar')).to_be_disabled()
    close(page)
    button(page, 'Work PC').click()
    expect(page.locator('.popover')).to_contain_text('Work PC · Level 2')
    expect(page.locator('.popover')).to_contain_text('/5 slots')
    close(page)
    upgraded = export_save(page)
    assert upgraded['systems']['universe']['radarLevel'] == 2
    assert upgraded['director']['computerLevel'] == 2
    assert stock(upgraded, 'metalPlate') == stock(upgraded, 'mechanicalPart') == 0
    installed = [order for order in upgraded['production']['orders']
                 if order['recipeId'] in installation_ids]
    assert len(installed) == 2 and all(order['status'] == 'completed' for order in installed)
    assert not errors, errors
    (output / 'vue-progression-ledger.json').write_text(json.dumps(upgraded, indent=2), encoding='utf-8')
    page.screenshot(path=str(output / 'vue-progression.png'))
    print('PASS Vue 42d: Svale, smelting with interruption/reload, Workshop, Pip, construction, crafting and paid installations from Radar and Work PC')


def main():
    output = ROOT / 'qa-output'
    output.mkdir(exist_ok=True)
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=ROOT / 'dist'))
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
                context.tracing.stop(path=str(output / 'vue-progression-trace.zip'))
                context.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join()


if __name__ == '__main__':
    main()
