"""Native EVA sprite rendering with physical startup, salvage and exterior repair."""

import runpy
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]
MINING = runpy.run_path(str(Path(__file__).with_name('browser-mining.py')))
button = MINING['button']
close = MINING['close']
clock = MINING['clock']
export = MINING['export']
import_save = MINING['import_save']
until = MINING['until']
MINING['ROOMS']['airlock'] = (28.5, 16.5, 'Airlock')


def panel(page, offline):
    return page.locator('#details' if offline else '.popover')


def click_native(page, offline, x, y):
    button(page, 'Fit ship').click()
    page.clock.run_for(100)
    box = page.locator('#deck' if offline else 'canvas.deck').bounding_box()
    assert box is not None
    scale = min(box['width'] / 1240, box['height'] / 480, 4)
    left = box['x'] + (box['width'] - 1240 * scale) / 2
    top = box['y'] + (box['height'] - 480 * scale) / 2
    page.mouse.click(left + x * scale, top + y * scale)


def open_target(page, name):
    button(page, 'Radar').click()
    button(page, 'Inspect ' + name).click()


def capture(page, output, offline, label):
    page.clock.run_for(120)
    canvas = page.locator('#deck' if offline else 'canvas.deck')
    canvas.screenshot(path=str(output / ('eva-' + ('offline-' if offline else 'vue-') + label + '.png')))


def run(context, url, output, offline):
    errors = []
    page = MINING['open_game'](context, url + '?eva=1', errors, offline)
    canvas_selector = '#deck' if offline else 'canvas.deck'
    page.wait_for_function(
        """selector => {
          const canvas = document.querySelector(selector);
          return canvas && canvas.width > 0 &&
            canvas.getContext('2d').getImageData(0, 0, 1, 1).data[3] > 0;
        }""", arg=canvas_selector, timeout=20000,
    )
    initial = export(page, offline)
    assert initial['bridgeRevision'] == 2 and initial['eva']['mission'] is None
    assert not initial['exploration']['coffinFound']
    assert initial['production']['stock'].get('ironBar', 0) == 0
    capture(page, output, offline, 'locked')
    for name in ('storage', 'smelter', 'collection'):
        MINING['restore_room'](page, name, offline)
    clock(page, offline)
    open_target(page, 'Iron asteroid')
    button(page, 'Set course').click()
    close(page, offline)
    MINING['collector'](page)
    until(page, lambda: MINING['delivered'](page, offline) >= 1, seconds=1080)
    button(page, 'Magnet: On').click()
    close(page, offline)
    MINING['cannon'](page)
    button(page, 'Automatic: On').click()
    close(page, offline)

    clock(page, offline)
    click_native(page, offline, 88 + 16.5 * 16, 48 + 6.5 * 16)
    expect(button(page, 'Smelt iron')).to_be_visible()
    button(page, 'Smelt iron').click()
    until(page, lambda: panel(page, offline).get_by_text('No production orders', exact=True).is_visible(),
          seconds=300)
    close(page, offline)
    MINING['restore_room'](page, 'airlock', offline)
    ready = export(page, offline)
    assert 'airlock' not in ready['restoration']['locked']
    assert not ready['exploration']['coffinFound']
    capture(page, output, offline, 'restored')

    clock(page, offline)
    open_target(page, 'Svale wreck')
    button(page, 'Set course').click()
    salvage = button(page, 'Order EVA salvage')
    # Arrive at the actual target before choosing the work shift, as the
    # simulation regression does. The travel time must not make this test
    # accidentally request an EVA just as the crew starts another routine.
    until(page, lambda: panel(page, offline).get_by_text('wreck · In range', exact=True).is_visible(),
          seconds=240)
    close(page, offline)
    clock(page, offline)
    open_target(page, 'Svale wreck')
    until(page, salvage.is_enabled, seconds=240, increment=1)
    salvage.click()
    try:
        expect(button(page, 'Set course')).to_be_disabled()
    except AssertionError:
        print('EVA order rejected:', panel(page, offline).inner_text(), page.locator('body').inner_text()[-3000:])
        close(page, offline)
        rejected = export(page, offline)
        print('EVA rejection checkpoint:', rejected)
        raise
    active = panel(page, offline)
    until(page, lambda: active.get_by_text('EVA · outbound', exact=True).is_visible(),
          seconds=240, increment=1)
    capture(page, output, offline, 'outbound')
    until(page, lambda: active.get_by_text('EVA · work', exact=True).is_visible(),
          seconds=240, increment=1)
    capture(page, output, offline, 'cutting')
    until(page, lambda: active.get_by_text('Cargo secured · deliver to storage', exact=True).is_visible(),
          seconds=240, increment=1)
    capture(page, output, offline, 'cargo')
    close(page, offline)
    held = export(page, offline)
    assert not held['exploration']['coffinFound']
    mission = held['eva']['mission']
    assert mission is not None and mission['excursion']['progress'] == mission['plan']['workSeconds']
    import_save(page, held)
    open_target(page, 'Svale wreck')
    until(page, lambda: active.get_by_text('Exhausted', exact=False).is_visible(),
          seconds=300, increment=2)
    close(page, offline)
    recovered = export(page, offline)
    assert recovered['exploration']['coffinFound']
    assert recovered['eva']['completed'] == 1 and recovered['eva']['mission'] is None
    capture(page, output, offline, 'delivered')

    clock(page, offline)
    click_native(page, offline, 220, 430)
    fault = button(page, 'Test solar fault (EVA)')
    until(page, fault.is_enabled, seconds=120)
    fault.click()
    expect(active.get_by_text('Solar array damaged', exact=True)).to_be_visible()
    capture(page, output, offline, 'damaged-solar')
    button(page, 'Order exterior repair').click()
    until(page, lambda: active.get_by_text('EVA · work', exact=True).is_visible(),
          seconds=240, increment=1)
    capture(page, output, offline, 'repair')
    until(page, lambda: active.get_by_text('Solar array operational', exact=True).is_visible(),
          seconds=240, increment=1)
    close(page, offline)
    repaired = export(page, offline)
    assert repaired['eva']['completed'] == 2 and not repaired['eva']['solarDamaged']
    assert repaired['eva']['mission'] is None
    assert not errors, errors
    print('PASS EVA native graphics:', 'standalone' if offline else 'Vue',
          'restoration, real suit/tether/salvage, mid-cargo import, solar damage and repair')


def main():
    offline = '--offline' in sys.argv
    output = ROOT / 'qa-output'
    output.mkdir(exist_ok=True)
    directory = ROOT if offline else ROOT / 'dist'
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=directory))
    worker = Thread(target=server.serve_forever, daemon=True)
    worker.start()
    url = f'http://127.0.0.1:{server.server_port}/'
    if offline:
        url += 'Idle-Space-Game-Steg-42c.html'
    try:
        with TemporaryDirectory() as profile, sync_playwright() as playwright:
            context = playwright.chromium.launch_persistent_context(
                profile, headless=True, accept_downloads=True, viewport={'width': 1440, 'height': 900},
            )
            context.tracing.start(screenshots=True, snapshots=True, sources=True)
            try:
                run(context, url, output, offline)
            finally:
                context.tracing.stop(path=str(output / ('eva-offline-trace.zip' if offline else 'eva-vue-trace.zip')))
                context.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join()


if __name__ == '__main__':
    main()
