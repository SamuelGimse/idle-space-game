"""Real Vue 42d food QA; a separately labelled near-full fridge fixture.

The normal flow changes state only through real UI commands. The capacity
boundary fixture changes only tomato stock in an exported valid save.
"""
import copy
import json
import re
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


def advance_until(page, predicate, seconds=180, step_ms=1000):
    for _ in range(seconds * 1000 // step_ms):
        if predicate():
            return
        page.clock.fast_forward(step_ms)
    assert predicate(), page.locator('.dock').inner_text()


def click_native(page, x, y):
    button(page, 'Fit ship').click()
    page.clock.run_for(100)
    box = page.locator('canvas.deck').bounding_box()
    assert box is not None
    scale = min(box['width'] / 1240, box['height'] / 480, 4)
    left = box['x'] + (box['width'] - 1240 * scale) / 2
    top = box['y'] + (box['height'] - 480 * scale) / 2
    page.mouse.click(left + x * scale, top + y * scale)


def station(page, x, y, name):
    click_native(page, 88 + x * 16, 48 + y * 16)
    expect(page.locator('.selection .detail')).to_contain_text(name)


def fridge(page):
    station(page, 58.5, 15.5, 'Refrigerator')
    return page.get_by_role('progressbar', name='Refrigerator')


def cultivator(page):
    station(page, 52.5, 20.5, 'Cultured Food Machine')
    return page.get_by_role('progressbar', name='Culture tray')


def garden(page):
    station(page, 53.5, 17.5, 'Tomato garden')


def solar(page):
    click_native(page, 220, 430)
    expect(page.locator('.popover .heading strong')).to_have_text('Solar array')


def close_selection(page):
    button(page, 'Close selection').click()


def clock(page, label):
    button(page, 'Settings').click()
    button(page, 'Test controls').click()
    button(page, label).click()
    close(page)


def gauge_value(gauge):
    return float(gauge.get_attribute('value') or 0)


def set_galley_door(page, opened):
    page.keyboard.press('o')
    expect(page.locator('.popover .heading strong')).to_have_text('Doors')
    previous = 'Shut' if opened else 'Open'
    target = page.get_by_role('button', name=re.compile(r'^Galley\s*' + previous + r'$'))
    expect(target).to_be_visible()
    target.click()
    updated = 'Open' if opened else 'Shut'
    expect(page.get_by_role('button', name=re.compile(r'^Galley\s*' + updated + r'$'))).to_be_visible()
    close(page)


def assert_no_industrial_child(snapshot):
    assert not snapshot['pip']['enabled']
    assert snapshot['director']['activeTransport'] is None
    assert snapshot['ellie']['goalId'] not in ('furnace', 'coffin', 'food-delivery', 'robotDock')
    assert not snapshot['production']['orders']


def run(page, origin, output):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install()
    page.goto(origin, wait_until='load')
    expect(page.locator('canvas.deck')).to_be_visible()
    expect(button(page, 'Settings')).to_be_visible()
    initial = export_save(page)
    assert initial['layout'] == 'home-v4'
    assert initial['food']['tomatoes'] == 0 and not initial['food']['carrying']
    assert initial['food']['cultured'] == 2

    # Read capacity from real model-backed progress controls. Test power off
    # before the tray fills; no hidden time or state writes.
    solar(page)
    button(page, 'Solar: On').click()
    expect(button(page, 'Solar: Off')).to_be_visible()
    expect(page.get_by_role('progressbar', name='Generation')).to_have_attribute('value', '0')
    close(page)
    tray = cultivator(page)
    culture_capacity = int(tray.get_attribute('max'))
    expect(page.locator('.selection')).to_contain_text('Waiting for power')
    close_selection(page)
    paused = export_save(page)
    page.clock.fast_forward(12000)
    still_paused = export_save(page)
    assert still_paused['food'] == paused['food'], (paused['food'], still_paused['food'])
    assert not still_paused['systems']['solarEnabled']

    solar(page)
    button(page, 'Solar: Off').click()
    close(page)
    tray = cultivator(page)
    advance_until(page, lambda: gauge_value(tray) == culture_capacity, seconds=80)
    expect(page.locator('.selection')).to_contain_text('Tray full')
    expect(page.locator('.selection')).to_contain_text('0 W demand')
    button(page, 'Turn off').click()
    expect(button(page, 'Turn on')).to_be_visible()
    close_selection(page)
    full_tray = export_save(page)
    assert not full_tray['food']['enabled']
    assert full_tray['food']['cultured'] == culture_capacity
    assert full_tray['food']['progress'] == 0
    page.clock.fast_forward(20000)
    assert export_save(page)['food'] == full_tray['food']
    tray = cultivator(page)
    button(page, 'Turn on').click()
    expect(page.locator('.selection')).to_contain_text('Tray full')
    close_selection(page)

    # Normal physical harvest: garden -> held tomato -> refrigerator.
    clock(page, '07:00 Work')
    gauge = fridge(page)
    fridge_capacity = int(gauge.get_attribute('max'))
    expect(gauge).to_have_attribute('value', '0')
    expect(page.locator('[aria-label="Refrigerator slots"] .food-slot')).to_have_count(fridge_capacity)
    close_selection(page)
    garden(page)
    expect(page.locator('.selection')).to_contain_text('Ready to harvest')
    button(page, 'Queue Harvest tomato').click()
    gauge = fridge(page)
    held = page.get_by_text('A harvested tomato is reserved for delivery.', exact=True)
    advance_until(page, lambda: held.is_visible(), seconds=180, step_ms=250)
    expect(gauge).to_have_attribute('value', '0')
    close_selection(page)
    clock(page, '00:00 Sleep')
    carrying = export_save(page)
    assert carrying['food']['carrying'] and carrying['food']['tomatoes'] == 0
    assert carrying['director']['gatheredHerbs'] == 1
    assert_no_industrial_child(carrying)

    # Save/export/import during real custody and sleep. The original
    # snapshot is unmodified, and no tomato is available before delivery.
    import_save(page, carrying)
    restored = export_save(page)
    assert restored['food'] == carrying['food']
    assert restored['director']['gatheredHerbs'] == 1
    page.clock.fast_forward(30000)
    asleep = export_save(page)
    assert asleep['food']['carrying'] and asleep['food']['tomatoes'] == 0
    assert asleep['director']['lastPhase'] == 'sleep'
    assert not 52 <= asleep['callum']['position']['x'] <= 58, asleep['callum']

    # Block the actual return route to the galley while Callum is outside
    # it, then resume work. The held portion cannot teleport to storage.
    set_galley_door(page, False)
    clock(page, '07:00 Work')
    page.clock.fast_forward(12000)
    blocked = export_save(page)
    assert blocked['food']['carrying'] and blocked['food']['tomatoes'] == 0
    galley_door = next(d for d in blocked['doors'] if 'kitchen' in d['id'])
    assert not galley_door['open']
    set_galley_door(page, True)

    # A scheduled family interruption and normal work must preserve the
    # same portion. Once work resumes, the original food delivery wins.
    clock(page, '12:30 Play')
    page.clock.fast_forward(3000)
    family = export_save(page)
    assert family['director']['lastPhase'] == 'play-break'
    assert family['food']['carrying'] and family['food']['tomatoes'] == 0
    clock(page, '07:00 Work')
    gauge = fridge(page)
    advance_until(page, lambda: gauge_value(gauge) == 1)
    expect(held).to_have_count(0)
    expect(page.locator('[aria-label="Tomato portion"]')).to_have_count(1)
    close_selection(page)
    delivered = export_save(page)
    assert delivered['food']['tomatoes'] == 1 and not delivered['food']['carrying']
    assert delivered['director']['gatheredHerbs'] == 1
    assert_no_industrial_child(delivered)
    assert delivered['production']['stock'] == initial['production']['stock']

    # Explicit synthetic capacity boundary: derive from a real, valid
    # snapshot after actual regrowth; change only tomato count. Keep the
    # unmodified normal-flow save as separate evidence.
    (output / 'vue-food-normal.json').write_text(json.dumps(delivered, indent=2), encoding='utf-8')
    garden(page)
    advance_until(page, lambda: 'Ready to harvest' in page.locator('.selection').inner_text(),
                  seconds=180, step_ms=4000)
    close_selection(page)
    seed = export_save(page)
    assert seed['director']['gardenReady'] and not seed['food']['carrying']
    boundary = copy.deepcopy(seed)
    boundary['food']['tomatoes'] = fridge_capacity - 1
    import_save(page, boundary)
    garden(page)
    button(page, 'Queue Harvest tomato').click()
    gauge = fridge(page)
    advance_until(page, lambda: gauge_value(gauge) == fridge_capacity)
    expect(held).to_have_count(0)
    expect(page.locator('[aria-label="Tomato portion"]')).to_have_count(fridge_capacity)
    close_selection(page)
    full_fridge = export_save(page)
    assert full_fridge['food']['tomatoes'] == fridge_capacity
    assert not full_fridge['food']['carrying']

    # Bridge v2: inspect the existing queued work only after the labor-only
    # Cargo Hold restoration unlocks Work PC. Do not inject stock or change food.
    clock(page, '07:00 Work')
    button(page, 'Fit ship').click()
    page.clock.run_for(100)
    BASE['open_room'](page, 'storage')
    button(page, 'Restore Room').click()
    BASE['until'](page, lambda: BASE['operational'](page), seconds=240)
    close(page)
    assert 'storage' not in export_save(page)['restoration']['locked']

    garden(page)
    advance_until(page, lambda: 'Waiting for refrigerator space or delivery' in page.locator('.selection').inner_text(),
                  seconds=180, step_ms=4000)
    button(page, 'Auto Harvest OFF').click()
    button(page, 'Queue Harvest tomato').click()
    button(page, 'Work PC').click()
    expect(page.locator('.popover')).to_contain_text('Waiting for food storage or cargo delivery')
    page.clock.fast_forward(10000)
    close(page)
    final = export_save(page)
    assert final['food']['tomatoes'] == fridge_capacity and not final['food']['carrying']
    assert final['director']['gatheredHerbs'] == full_fridge['director']['gatheredHerbs']
    assert final['director']['autoHarvest']
    assert final['food']['cultured'] == culture_capacity
    assert_no_industrial_child(final)
    assert not errors, errors
    (output / 'vue-food-capacity-fixture.json').write_text(json.dumps(final, indent=2), encoding='utf-8')
    page.screenshot(path=str(output / 'vue-food.png'))
    print('PASS Vue 42d food: power/tray capacity, physical harvest, sleep/save/blocked route/family, one delivery and labelled full-fridge fixture')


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
                context.tracing.stop(path=str(output / 'vue-food-trace.zip'))
                context.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join()


if __name__ == '__main__':
    main()
