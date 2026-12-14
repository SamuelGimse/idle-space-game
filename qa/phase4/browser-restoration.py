"""Exercise actual Vue restoration progression and a portable mid-order save."""

import re
import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]
ROOMS = {
    'storage': (6.5, 8.5, 'Cargo hold'),
    'smelter': (17.5, 7.5, 'Smelter'),
    'collection': (17.5, 18.5, 'Collection room'),
}
WORK_EFFECTS_PROBE = '''
    window.workEffects = { weld: 0, progress: 0 };
    const paintWorkRect = CanvasRenderingContext2D.prototype.fillRect;
    CanvasRenderingContext2D.prototype.fillRect = function (...rect) {
      if (this.fillStyle === '#d9f8ff') window.workEffects.weld++;
      if (this.fillStyle === '#634d46') window.workEffects.progress++;
      return paintWorkRect.apply(this, rect);
    };
'''


def button(page, name):
    # The compact edition keeps status, camera and shortcuts in its ship menu.
    quick = page.get_by_role('navigation', name='Quick controls')
    if quick.is_visible():
        if name == 'Radar':
            return quick.get_by_role('button', name=name, exact=True)
        if name in ('Settings', 'Work PC', 'Construction PC', 'Pip', 'Inventory',
                    'Navigation', 'Callum skills', 'Fit ship', 'Zoom in', 'Zoom out',
                    'Hide controls'):
            trigger = quick.get_by_role('button', name='Menu', exact=True)
            if trigger.get_attribute('aria-expanded') != 'true':
                trigger.click()
    return page.get_by_role('button', name=name, exact=True)


def close(page):
    button(page, 'Close panel').click()


def open_room(page, name):
    x, y, title = ROOMS[name]
    box = page.locator('canvas.deck').bounding_box()
    assert box is not None
    # Native starter projection: expandedSceneSize = 1240 x 480, origin = 88,48.
    scale = min(box['width'] / 1240, box['height'] / 480, 4)
    left = box['x'] + (box['width'] - 1240 * scale) / 2
    top = box['y'] + (box['height'] - 480 * scale) / 2
    page.mouse.click(left + (88 + x * 16) * scale, top + (48 + y * 16) * scale)
    expect(page.locator('.popover .heading strong')).to_have_text(title)


def until(page, predicate, seconds=180, increment=4):
    for _ in range(seconds // increment):
        if predicate():
            return
        page.clock.fast_forward(increment * 1000)
    assert predicate(), page.locator('.popover').inner_text()


def export_save(page):
    button(page, 'Settings').click()
    button(page, 'Game').click()
    with page.expect_download() as download:
        button(page, 'Save file').click()
    snapshot = json.loads(Path(download.value.path()).read_text(encoding='utf-8'))
    close(page)
    return snapshot


def import_save(page, snapshot):
    page.locator('input[type=file]').set_input_files({
        'name': 'restoration.json',
        'mimeType': 'application/json',
        'buffer': json.dumps(snapshot).encode(),
    })
    expect(page.get_by_text('Save file loaded', exact=True)).to_be_visible()


def operational(page):
    return page.locator('.popover').get_by_text('Operational', exact=True).is_visible()


def run(page, origin, output):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install()
    page.add_init_script(WORK_EFFECTS_PROBE)
    page.goto(origin, wait_until='load')
    expect(page.locator('canvas.deck')).to_be_visible()
    expect(button(page, 'Settings')).to_be_visible()
    page.wait_for_function("""() => {
        const canvas = document.querySelector('canvas.deck');
        return canvas && canvas.width === canvas.clientWidth && canvas.height === canvas.clientHeight &&
          canvas.getContext('2d').getImageData(0, 0, 1, 1).data[3] > 0;
      }""", timeout=10000)

    initial = export_save(page)
    assert initial['layout'] == 'home-v4' and initial['bridgeRevision'] == 2
    assert len(initial['restoration']['locked']) == 9
    assert initial['restoration']['orders'] == []
    assert not initial['restoration']['recoveredScrap']
    assert not initial['restoration']['pipCommissioned']
    assert not initial['pip']['enabled']
    assert all(initial['production']['stock'].get(key, 0) == 0 for key in ('scrap', 'ironOre', 'ironBar'))
    cargo_hatch = next(door['id'] for door in initial['doors'] if 'storage' in json.loads(door['id']))
    assert not next(door['open'] for door in initial['doors'] if door['id'] == cargo_hatch)

    button(page, 'Settings').click()
    button(page, 'Test controls').click()
    button(page, '07:00 Work').click()
    close(page)
    button(page, 'Fit ship').click()
    page.clock.run_for(100)

    # Actual physical terminals in the full-width cockpit, not HUD shortcuts.
    for x, y, title, status in [
        (64.5, 6.5, 'Work PC', 'Work PC is offline'),
        (64.5, 18.5, 'Construction PC', 'Construction PC is offline'),
    ]:
        canvas = page.locator('canvas.deck')
        box = canvas.bounding_box()
        assert box is not None
        scale = min(box['width'] / 1240, box['height'] / 480, 4)
        left = (box['width'] - 1240 * scale) / 2
        top = (box['height'] - 480 * scale) / 2
        canvas.click(position={'x': left + (88 + x * 16) * scale,
                               'y': top + (48 + y * 16) * scale})
        expect(page.locator('.popover .heading strong')).to_have_text(title)
        expect(page.locator('.popover')).to_contain_text(status)
        close(page)
    page.screenshot(path=str(output / 'full-width-bridge-start.png'))

    open_room(page, 'smelter')
    cost = button(page, 'Restore Room').locator('.resource-cost[data-material="scrap"][data-quantity="3"]')
    expect(cost).to_be_visible()
    expect(cost).to_have_class(re.compile(r'\bmissing\b'))
    expect(cost.locator('img')).to_be_visible()
    expect(cost.locator('b')).to_have_text('3')
    expect(button(page, 'Restore Room')).to_be_disabled()
    close(page)
    open_room(page, 'storage')
    expect(button(page, 'Restore Room').locator('.resource-cost[data-quantity="0"]')).to_have_text('Free')
    button(page, 'Restore Room').click()
    assert page.evaluate('window.workEffects.weld') == 0
    close(page)
    button(page, 'Work PC').click()
    expect(page.locator('.popover')).to_contain_text('Work PC is offline')
    close(page)

    open_room(page, 'storage')
    gauge = page.get_by_role('progressbar', name='Restoration')
    until(page, lambda: gauge.is_visible() and float(gauge.get_attribute('value') or 0) > 0.05,
          seconds=180, increment=1)
    assert page.evaluate('window.workEffects.weld > 0 && window.workEffects.progress > 0')
    close(page)
    mid = export_save(page)
    order = next(order for order in mid['restoration']['orders'] if order['roomId'] == 'storage')
    assert 0 < order['progress'] < 10, order
    assert order['collected']
    assert 'storage' in mid['restoration']['locked']
    assert next(door['open'] for door in mid['doors'] if door['id'] == cargo_hatch)
    callum = mid['callum']['position']
    assert 6 <= callum['x'] < 13 and 4 <= callum['y'] < 11, callum

    open_room(page, 'storage')
    until(page, lambda: operational(page))
    close(page)
    import_save(page, mid)
    open_room(page, 'storage')
    expect(button(page, 'Restoration queued')).to_be_disabled()
    restored = float(page.get_by_role('progressbar', name='Restoration').get_attribute('value') or 0)
    assert restored + 1e-8 >= order['progress'] / 10
    until(page, lambda: operational(page))
    button(page, 'Recover scrap from cargo').click()
    expect(button(page, 'Recover scrap from cargo')).to_have_count(0)
    expect(page.get_by_role('region', name='Storage inventory')).to_contain_text('Temporary storage')
    close(page)
    recovered = export_save(page)
    assert recovered['restoration']['recoveredScrap']
    assert recovered['production']['stock']['scrap'] == 5

    open_room(page, 'smelter')
    button(page, 'Restore Room').click()
    expect(button(page, 'Restoration queued')).to_be_disabled()
    close(page)
    open_room(page, 'collection')
    expect(button(page, 'Restore Room').locator('.resource-cost[data-material="scrap"] b')).to_have_text('2')
    button(page, 'Restore Room').click()
    expect(button(page, 'Restoration queued')).to_be_disabled()
    close(page)
    button(page, 'Work PC').click()
    expect(page.locator('.popover')).to_contain_text('Restore Smelter')
    expect(page.locator('.popover')).to_contain_text('Restore Collection room')
    until(page, lambda: not page.locator('.popover').get_by_text('Restore Collection room', exact=True).count(),
          seconds=240)
    close(page)
    completed = export_save(page)
    assert len(completed['restoration']['locked']) == 6
    assert all(room not in completed['restoration']['locked'] for room in ROOMS)
    assert completed['restoration']['orders'] == []
    assert completed['restoration']['recoveredScrap']
    assert completed['production']['stock'].get('scrap', 0) == 0
    open_room(page, 'storage')
    expect(button(page, 'Recover scrap from cargo')).to_have_count(0)
    page.screenshot(path=str(output / 'vue-restored.png'))
    assert not errors, errors
    print('PASS Vue 42d: initial locks, material gates, physical work, mid-order save/load, one-time scrap and conservation')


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
                context.tracing.stop(path=str(output / 'vue-restoration-trace.zip'))
                context.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join()


if __name__ == '__main__':
    main()
