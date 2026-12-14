"""Quiet fresh start and the optional live queue in portrait/landscape touch layouts."""

import json
import subprocess
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / 'qa-output' / 'work-strip'


def button(page, name):
    return page.get_by_role('button', name=name, exact=True)


def settings(page):
    button(page, 'Menu').tap()
    button(page, 'Settings').tap()


def import_save(page, saved):
    page.locator('input[type=file]').set_input_files({
        'name': 'queue-layout-fixture.json', 'mimeType': 'application/json',
        'buffer': json.dumps(saved).encode(),
    })
    expect(page.get_by_text('Save file loaded', exact=True)).to_be_visible()


def export_save(page):
    settings(page)
    with page.expect_download() as download:
        button(page, 'Save file').tap()
    saved = json.loads(Path(download.value.path()).read_text())
    button(page, 'Close panel').tap()
    return saved


def fixture():
    code = """
      import { CrewSession } from './src/sim/session.ts';
      import { createStarterHome } from './src/content/home.ts';
      const session = new CrewSession(createStarterHome(false));
      const saved = session.snapshot(); saved.director.computerLevel = 5;
      session.restore(saved); session.director.setClock(540);
      for (let index = 0; index < 9; index++) session.director.enqueue('coffee');
      process.stdout.write(JSON.stringify(session.snapshot()));
    """
    result = subprocess.run(
        ['node', '--experimental-strip-types', '--input-type=module'],
        input=code, text=True, capture_output=True, check=True, cwd=ROOT,
    )
    return json.loads(result.stdout)


def inside(page, locator):
    expect(locator).to_be_visible()
    rect = locator.bounding_box()
    size = page.viewport_size
    assert rect and size
    assert rect['x'] >= 0 and rect['y'] >= 0, rect
    assert rect['x'] + rect['width'] <= size['width'] + 1, rect
    assert rect['y'] + rect['height'] <= size['height'] + 1, rect
    return rect


def run(browser, origin, width, height, saved):
    context = browser.new_context(
        viewport={'width': width, 'height': height}, has_touch=True,
        is_mobile=True, device_scale_factor=2, accept_downloads=True,
    )
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install()
    page.goto(origin + '/?starter=1')
    canvas = page.locator('canvas.deck')
    expect(canvas).to_be_visible()
    page.clock.run_for(50)
    deck = canvas.bounding_box()
    assert deck and abs(deck['width'] - width) <= 1 and abs(deck['height'] - height) <= 1, deck
    assert canvas.evaluate('(el) => el.width === el.clientWidth && el.height === el.clientHeight')
    assert 'viewport-fit=cover' in page.locator('meta[name=viewport]').get_attribute('content')
    strip = page.get_by_role('complementary', name='Persistent work queue')
    expect(strip).to_have_count(0)
    fresh = export_save(page)
    assert fresh['exploration']['coffinFound'] and fresh['exploration']['starterCoffin']
    assert not fresh['exploration']['wreckSalvaged']
    assert fresh['systems']['universe']['quietStart']
    assert 'wreck' not in dict(fresh['systems']['universe']['extracted'])
    button(page, 'Radar').tap()
    button(page, 'Deep Space').tap()
    button(page, 'Survey contacts').tap()
    expect(page.get_by_text('No contacts in range.', exact=False)).to_be_visible()
    button(page, 'Close Deep Space Exploration').tap()
    button(page, 'Close panel').tap()
    page.screenshot(path=OUTPUT / f'quiet-{width}x{height}.png')

    settings(page)
    button(page, 'Work queue: Off').tap()
    expect(button(page, 'Work queue: On')).to_have_attribute('aria-pressed', 'true')
    button(page, 'Close panel').tap()
    inside(page, strip)
    expect(strip).to_contain_text('No queued jobs')
    assert canvas.bounding_box() == deck
    # Early restoration remains visible even before the Work PC is repaired.
    button(page, 'Menu').tap()
    button(page, 'Inventory').tap()
    button(page, 'Restore Room').tap()
    expect(strip.locator('li')).to_have_count(1)
    button(page, 'Close panel').tap()
    assert strip.locator('progress').count() == 1

    # Explicitly synthetic expanded queue, imported through the actual save UI.
    import_save(page, saved)
    expect(strip.locator('li')).to_have_count(9)
    queue = strip.get_by_role('list', name='Queued jobs')
    original = strip.locator('li button').first.get_attribute('aria-label')
    for _ in range(20):
        if strip.locator('li button').first.get_attribute('aria-label') != original:
            break
        page.clock.fast_forward(4000)
    expect(strip.locator('li button').first).not_to_have_attribute('aria-label', original)
    page.screenshot(path=OUTPUT / f'queue-{width}x{height}.png')
    fit_before = page.get_by_role('button', name='Fit ship', include_hidden=True).inner_text()
    queue.hover()
    page.mouse.wheel(400 if width < height else 0, 0 if width < height else 400)
    assert page.get_by_role('button', name='Fit ship', include_hidden=True).inner_text() == fit_before
    assert queue.evaluate('(el) => el.scrollWidth > el.clientWidth') if width < height else queue.evaluate('(el) => el.scrollHeight > el.clientHeight')
    button(page, 'Open work queue').tap()
    expect(page.get_by_role('region', name='Work PC')).to_be_visible()
    inside(page, strip)
    button(page, 'Close panel').tap()

    page.get_by_role('navigation', name='Quick controls').get_by_role('button', name='Radar').tap()
    radar = page.get_by_role('region', name='Radar display')
    radar_box = inside(page, radar)
    strip_box = inside(page, strip)
    assert (radar_box['x'] + radar_box['width'] <= strip_box['x'] or
            radar_box['y'] >= strip_box['y'] + strip_box['height']), (radar_box, strip_box)
    button(page, 'Close panel').tap()

    button(page, 'Menu').tap()
    button(page, 'Navigation').tap()
    button(page, 'Enter manual mode').tap()
    controls = page.get_by_role('region', name='Touch flight controls')
    controls_box = inside(page, controls)
    strip_box = inside(page, strip)
    assert (controls_box['x'] + controls_box['width'] <= strip_box['x'] or
            controls_box['y'] >= strip_box['y'] + strip_box['height']), (controls_box, strip_box)
    button(page, 'Exit manual mode').tap()
    if button(page, 'Close panel').is_visible():
        button(page, 'Close panel').tap()

    portrait = width < height
    rect = inside(page, strip)
    if portrait:
        assert rect['height'] <= 46 and rect['width'] > width * 0.8, rect
    else:
        assert rect['width'] <= 185 and rect['height'] > height * 0.5, rect
    page.set_viewport_size({'width': height, 'height': width})
    page.clock.run_for(100)
    rotated_deck = canvas.bounding_box()
    assert rotated_deck and abs(rotated_deck['width'] - height) <= 1 and abs(rotated_deck['height'] - width) <= 1, rotated_deck
    assert canvas.evaluate('(el) => el.width === el.clientWidth && el.height === el.clientHeight')
    rotated = inside(page, strip)
    assert (rotated['width'] < rotated['height']) == portrait
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
    page.reload()
    expect(canvas).to_be_visible()
    inside(page, strip)
    settings(page)
    button(page, 'Work queue: On').tap()
    button(page, 'Close panel').tap()
    expect(strip).to_have_count(0)
    page.reload()
    expect(canvas).to_be_visible()
    expect(strip).to_have_count(0)
    assert not errors, errors
    context.close()
    print(f'PASS quiet start and live work strip {width}x{height}', flush=True)


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    saved = fixture()
    server = ThreadingHTTPServer(
        ('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=ROOT / 'dist'),
    )
    worker = Thread(target=server.serve_forever, daemon=True)
    worker.start()
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch()
            try:
                for width, height in [(320, 568), (390, 844), (844, 390)]:
                    run(browser, f'http://127.0.0.1:{server.server_port}', width, height, saved)
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join()


if __name__ == '__main__':
    main()
