"""Actual Vue mobile HUD and menus at narrow and landscape CSS viewports.

The legacy large-stock/queue fixture is synthetic and imported through the existing save UI.
"""

import argparse
import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import Error as PlaywrightError, expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]
VIEWPORTS = [(320, 568, 2), (390, 844, 3), (844, 390, 2)]


def button(page, name):
    return page.get_by_role('button', name=name, exact=True)


def box(locator):
    expect(locator).to_be_visible()
    rect = locator.bounding_box()
    assert rect is not None
    return rect


def inside(page, locator, label):
    rect = box(locator)
    viewport = page.viewport_size
    assert viewport is not None
    assert rect['x'] >= -1 and rect['y'] >= -1, (label, rect)
    assert rect['x'] + rect['width'] <= viewport['width'] + 1, (label, rect, viewport)
    assert rect['y'] + rect['height'] <= viewport['height'] + 1, (label, rect, viewport)
    return rect


def document_fits(page):
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')


def panel_fits(page, label):
    panel = page.locator('.popover')
    inside(page, panel, label)
    assert panel.evaluate('(el) => el.scrollWidth <= el.clientWidth + 1'), label
    close = button(page, 'Close panel')
    rect = inside(page, close, 'close panel')
    assert rect['width'] >= 44 and rect['height'] >= 44, ('small close target', rect)
    document_fits(page)


def hud_fits(page):
    panels = [page.locator('.crew'), page.locator('.camera-controls'), page.locator('.current')]
    rectangles = [inside(page, panel, 'HUD') for panel in panels if panel.is_visible()]
    for index, first in enumerate(rectangles):
        for second in rectangles[index + 1:]:
            overlap = (
                first['x'] < second['x'] + second['width'] - 1
                and second['x'] < first['x'] + first['width'] - 1
                and first['y'] < second['y'] + second['height'] - 1
                and second['y'] < first['y'] + first['height'] - 1
            )
            assert not overlap, ('HUD overlap', first, second)
    for item in page.get_by_role('navigation', name='Ship controls').get_by_role('button').all():
        inside(page, item, 'toolbar button')
    document_fits(page)


def open_cargo(page):
    button(page, 'Fit ship').tap()
    canvas = box(page.locator('canvas.deck'))
    scale = min(canvas['width'] / 1240, canvas['height'] / 480, 4)
    # In short landscape the current-task HUD covers the Cargo centre. Tap a
    # visible interior tile so this room test never taps through an overlay.
    for column, row in [(9.5, 7.5), (12, 7.5), (9.5, 10), (7, 10), (7, 5)]:
        x = canvas['x'] + (canvas['width'] - 1240 * scale) / 2 + (88 + column * 16) * scale
        y = canvas['y'] + (canvas['height'] - 480 * scale) / 2 + (48 + row * 16) * scale
        if page.evaluate('(point) => document.elementFromPoint(point.x, point.y)?.matches("canvas.deck")', {'x': x, 'y': y}):
            page.touchscreen.tap(x, y)
            break
    else:
        raise AssertionError('No visible Cargo interior tile at this viewport')
    expect(page.locator('.popover .heading strong')).to_have_text('Cargo hold')


def export_fixture(page):
    button(page, 'Settings').tap()
    button(page, 'Game').tap()
    with page.expect_download() as download:
        button(page, 'Save file').tap()
    saved = json.loads(Path(download.value.path()).read_text(encoding='utf-8'))
    button(page, 'Close panel').tap()
    assert saved['layout'] == 'home-v3'
    assert saved['exploration']['coffinFound']
    saved['production']['stock'] = {'ironOre': 3200, 'ironBar': 200}
    director = saved['director']
    first = max(100, director['nextId'])
    director['computerLevel'] = 5
    director['orders'] = [
        {'id': first + i, 'stationId': 'coffee', 'priority': 'normal', 'progressSeconds': 0}
        for i in range(9)
    ]
    director['nextId'] = first + 9
    page.locator('input[type=file]').set_input_files({
        'name': 'synthetic-mobile-layout.json',
        'mimeType': 'application/json',
        'buffer': json.dumps(saved).encode(),
    })


def run(browser, origin, output, width, height, dpr, baseline=False):
    context = browser.new_context(
        viewport={'width': width, 'height': height},
        device_scale_factor=dpr,
        is_mobile=True,
        has_touch=True,
        accept_downloads=True,
    )
    name = f'{width}x{height}'
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.set_default_timeout(7000)
    page.clock.install()
    try:
        page.goto(origin)
        expect(page.locator('canvas.deck')).to_be_visible()
        page.clock.run_for(1000)
        if baseline:
            page.screenshot(path=str(output / f'baseline-hud-{name}.png'))
            issues = []
            try:
                hud_fits(page)
            except (AssertionError, PlaywrightError) as error:
                issues.append(str(error))
            try:
                button(page, 'Settings').tap()
                page.screenshot(path=str(output / f'baseline-settings-{name}.png'))
                panel_fits(page, 'settings')
            except (AssertionError, PlaywrightError) as error:
                issues.append(str(error))
            print(f'BASELINE {name}: {issues}')
            return bool(issues)
        hud_fits(page)
        button(page, 'Settings').tap()
        panel_fits(page, 'settings')
        button(page, 'Display').tap()
        button(page, 'Grid / hitbox').tap()
        expect(button(page, 'Grid / hitbox')).to_have_attribute('aria-pressed', 'true')
        panel_fits(page, 'display')
        button(page, 'Test controls').tap()
        panel_fits(page, 'test controls')
        page.screenshot(path=str(output / f'mobile-settings-{name}.png'))
        page.keyboard.press('Escape')
        expect(page.locator('.popover')).to_have_count(0)
        open_cargo(page)
        panel_fits(page, 'room')
        expect(button(page, 'Restore Room')).to_be_enabled()
        button(page, 'Close panel').tap()
        expect(page.locator('.popover')).to_have_count(0)

        legacy = context.new_page()
        legacy.on('pageerror', lambda error: errors.append(str(error)))
        legacy.set_default_timeout(7000)
        legacy.goto(origin + '/#legacy')
        expect(legacy.locator('canvas.deck')).to_be_visible()
        export_fixture(legacy)
        expect(legacy.get_by_text('Save file loaded', exact=True)).to_be_visible()
        button(legacy, 'Inventory').tap()
        panel_fits(legacy, 'large inventory')
        expect(legacy.get_by_role('region', name='Storage inventory')).to_be_visible()
        button(legacy, 'Next').tap()
        expect(legacy.get_by_text('Page 2 /', exact=False)).to_be_visible()
        panel_fits(legacy, 'inventory page 2')
        legacy.screenshot(path=str(output / f'mobile-inventory-{name}.png'))
        button(legacy, 'Close panel').tap()
        button(legacy, 'Work PC').tap()
        panel_fits(legacy, 'large queue')
        queue = legacy.locator('.work-queue .queue-list')
        assert queue.locator('.order').count() >= 5
        assert queue.evaluate('(el) => el.scrollHeight > el.clientHeight')
        zoom = button(legacy, 'Fit ship').inner_text()
        queue.scroll_into_view_if_needed()
        rect = box(queue)
        panel = box(legacy.locator('.popover'))
        visible_top = max(rect['y'], panel['y'] + 50)
        visible_bottom = min(rect['y'] + rect['height'], panel['y'] + panel['height'])
        assert visible_top < visible_bottom
        legacy.mouse.move(rect['x'] + rect['width'] / 2, (visible_top + visible_bottom) / 2)
        legacy.mouse.wheel(0, 500)
        for _ in range(10):
            if queue.evaluate('(el) => el.scrollTop') > 0:
                break
            legacy.wait_for_timeout(50)
        assert queue.evaluate('(el) => el.scrollTop') > 0
        assert button(legacy, 'Fit ship').inner_text() == zoom
        panel_fits(legacy, 'scrolled queue')
        legacy.screenshot(path=str(output / f'mobile-queue-{name}.png'))
        legacy.set_viewport_size({'width': height, 'height': width})
        panel_fits(legacy, 'resized queue')
        button(legacy, 'Close panel').tap()
        expect(legacy.locator('.popover')).to_have_count(0)
        assert not errors, errors
        print(f'PASS mobile {name} DPR {dpr}: HUD, settings, room, inventory, queue, scroll, resize')
        return True
    finally:
        context.close()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--baseline', action='store_true')
    args = parser.parse_args()
    output = ROOT / 'qa-output'
    output.mkdir(exist_ok=True)
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=ROOT / 'dist'))
    worker = Thread(target=server.serve_forever, daemon=True)
    worker.start()
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch()
            origin = f'http://127.0.0.1:{server.server_port}'
            results = [run(browser, origin, output, *viewport, args.baseline) for viewport in VIEWPORTS]
            if args.baseline:
                assert any(results), 'Baseline did not reproduce a layout issue'
            else:
                assert all(results)
                desktop = browser.new_page(viewport={'width': 1440, 'height': 900})
                desktop.goto(origin)
                expect(desktop.locator('canvas.deck')).to_be_visible()
                hud_fits(desktop)
                button(desktop, 'Settings').click()
                inside(desktop, desktop.locator('.popover'), 'desktop settings')
                button(desktop, 'Close panel').click()
                expect(desktop.locator('.popover')).to_have_count(0)
                desktop.close()
                print('PASS desktop HUD and Settings')
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join()


if __name__ == '__main__':
    main()
