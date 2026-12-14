"""Roof preference, automatic cutaway, browser storage and both scene backends."""
import json
import runpy
from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / 'qa-output/ship-roof'
button = runpy.run_path(str(Path(__file__).with_name('browser-restoration.py')))['button']


def roof_button(page):
    menu = page.get_by_role('button', name='Menu', exact=True)
    if menu.is_visible() and menu.get_attribute('aria-expanded') != 'true':
        menu.click()
    return page.get_by_role('button', name='Ship roof', exact=True)


def close_menu(page):
    close = page.get_by_role('button', name='Close menu', exact=True)
    if close.is_visible():
        close.click()


def run(browser, origin):
    report = []
    for edition in ['starter=1', 'modular=1']:
        for renderer in ['webgl2', 'canvas2d']:
            for width, height in [(1440, 900), (390, 844)]:
                context = browser.new_context(viewport={'width': width, 'height': height}, is_mobile=width == 390, has_touch=width == 390)
                page = context.new_page()
                errors = []
                fallbacks = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.on('console', lambda message: fallbacks.append(message.text) if 'WebGL scene switched' in message.text else None)
                url = origin + '/?' + edition + '&renderer=' + renderer
                page.goto(url)
                canvas = page.locator('canvas.deck')
                expect(canvas).to_have_attribute('data-renderer', renderer)
                expect(canvas).to_have_attribute('data-roof', 'off')
                expect(roof_button(page)).to_have_attribute('aria-pressed', 'true')
                expect(roof_button(page)).to_have_text('Roof · Auto')
                button(page, 'Zoom out').click()
                expect(canvas).to_have_attribute('data-roof', 'on')
                expect(roof_button(page)).to_have_text('Roof · On')
                label = edition.split('=')[0] + '-' + renderer + '-' + str(width)
                roof_bounds = roof_button(page).bounding_box()
                assert roof_bounds and roof_bounds['x'] >= 0 and roof_bounds['x'] + roof_bounds['width'] <= width, roof_bounds
                page.screenshot(path=str(OUTPUT / (label + '-controls.png')))
                close_menu(page)
                page.screenshot(path=str(OUTPUT / (label + '-roof.png')))
                if label == 'starter-webgl2-1440':
                    page.screenshot(path=str(OUTPUT / 'roof-preview.png'), clip={'x': 270, 'y': 335, 'width': 890, 'height': 425})
                if edition == 'starter=1':
                    # Covered room controls must not open through an opaque roof.
                    scale = min(width / 712, height / 544, 4) * 0.75
                    canvas.click(position={'x': (width - 712 * scale) / 2 + 352 * scale,
                                           'y': (height - 544 * scale) / 2 + 424 * scale})
                    expect(page.locator('.popover')).not_to_be_visible()
                roof_button(page).click()
                expect(canvas).to_have_attribute('data-roof', 'off')
                expect(roof_button(page)).to_have_attribute('aria-pressed', 'false')
                close_menu(page)
                page.screenshot(path=str(OUTPUT / (label + '-cutaway.png')))
                if label == 'starter-webgl2-1440':
                    page.screenshot(path=str(OUTPUT / 'interior-preview.png'), clip={'x': 270, 'y': 335, 'width': 890, 'height': 425})
                if edition == 'starter=1':
                    canvas.click(position={'x': (width - 712 * scale) / 2 + 352 * scale,
                                           'y': (height - 544 * scale) / 2 + 424 * scale})
                    expect(page.locator('.popover .heading strong')).to_have_text('Smelter')
                    page.get_by_role('button', name='Close panel', exact=True).click()
                page.reload()
                expect(roof_button(page)).to_have_attribute('aria-pressed', 'false')
                button(page, 'Zoom out').click()
                expect(canvas).to_have_attribute('data-roof', 'off')
                roof_button(page).click()
                expect(canvas).to_have_attribute('data-roof', 'on')
                button(page, 'Fit ship').click()
                expect(canvas).to_have_attribute('data-roof', 'off')
                expect(roof_button(page)).to_have_text('Roof · Auto')
                button(page, 'Zoom in').click()
                expect(canvas).to_have_attribute('data-roof', 'off')
                # Preference changes at close zoom must never cover the deck.
                roof_button(page).click()
                roof_button(page).click()
                expect(canvas).to_have_attribute('data-roof', 'off')
                button(page, 'Fit ship').click()
                button(page, 'Zoom out').click()
                page.set_viewport_size({'width': height, 'height': width})
                expect(canvas).to_have_attribute('data-roof', 'on')
                if label == 'starter-webgl2-1440':
                    page.evaluate("document.querySelector('canvas.deck').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
                    expect(canvas).to_have_attribute('data-renderer', 'canvas2d')
                    expect(canvas).to_have_attribute('data-roof', 'on')
                    button(page, 'Fit ship').click()
                    expect(canvas).to_have_attribute('data-roof', 'off')
                assert not errors, errors
                assert not fallbacks, fallbacks
                report.append(label)
                print('PASS ' + label, flush=True)
                context.close()
    # Blocked local storage still permits a usable session preference.
    context = browser.new_context()
    context.add_init_script("Object.defineProperty(Storage.prototype, 'getItem', {value(){throw new Error('blocked')}}); Object.defineProperty(Storage.prototype, 'setItem', {value(){throw new Error('blocked')}});")
    page = context.new_page()
    page.goto(origin + '/?starter=1&renderer=canvas2d')
    expect(roof_button(page)).to_have_attribute('aria-pressed', 'true')
    roof_button(page).click()
    button(page, 'Zoom out').click()
    expect(page.locator('canvas.deck')).to_have_attribute('data-roof', 'off')
    context.close()
    report.append('blocked storage session preference')
    (OUTPUT / 'report.json').write_text(json.dumps(report, indent=2))


def main():
    parser = ArgumentParser()
    parser.add_argument('--angle', choices=['d3d11', 'swiftshader'], default='swiftshader')
    args = parser.parse_args()
    OUTPUT.mkdir(parents=True, exist_ok=True)
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=ROOT / 'dist'))
    worker = Thread(target=server.serve_forever, daemon=True)
    worker.start()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(args=['--use-angle=' + args.angle] + (['--enable-unsafe-swiftshader'] if args.angle == 'swiftshader' else []))
            try:
                run(browser, f'http://127.0.0.1:{server.server_port}')
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join()


if __name__ == '__main__':
    main()
