"""Roof preference, automatic cutaway, browser storage and both scene backends."""
import json
import runpy
from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / 'qa-output/ship-roof'
button = runpy.run_path(str(Path(__file__).with_name('browser-restoration.py')))['button']


def roof_button(page):
    menu = page.get_by_role('button', name='Menu', exact=True)
    # A reload can return before the illustrated atlases finish decoding and Vue mounts.
    expect(menu).to_be_visible(timeout=30000)
    if menu.get_attribute('aria-expanded') != 'true':
        menu.click()
    return page.get_by_role('button', name='Ship roof', exact=True)


def close_menu(page):
    close = page.get_by_role('button', name='Close menu', exact=True)
    if close.is_visible():
        close.click()


def query_url(url, query):
    parts = urlsplit(url)
    values = dict(parse_qsl(parts.query))
    values.update(parse_qsl(query))
    return urlunsplit(parts._replace(query=urlencode(values)))


def run(browser, url, compact_only=False, source=None):
    report = []
    editions = ['starter=1'] if compact_only else ['starter=1', 'modular=1']
    for edition in editions:
        for renderer in ['webgl2', 'canvas2d']:
            for width, height in [(1440, 900), (390, 844)]:
                context = browser.new_context(viewport={'width': width, 'height': height}, is_mobile=width == 390, has_touch=width == 390)
                if url.startswith('https://'):
                    # The single-file publication downloads its embedded assets over the network.
                    context.set_default_navigation_timeout(60_000)
                page = context.new_page()
                errors = []
                fallbacks = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.on('console', lambda message: fallbacks.append(message.text) if 'WebGL scene switched' in message.text else None)
                page.goto(query_url(url, edition + '&renderer=' + renderer))
                canvas = page.locator('canvas.deck')
                page.wait_for_function("document.querySelector('canvas.deck')?.dataset.renderer")
                if source:
                    expect(page.locator('meta[name="ship-roof-source"]')).to_have_attribute('content', source)
                    assert page.locator('html').get_attribute('data-feedback-build') == 'live'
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
                    assert not fallbacks, fallbacks
                    page.evaluate("document.querySelector('canvas.deck').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
                    expect(canvas).to_have_attribute('data-renderer', 'canvas2d')
                    expect(canvas).to_have_attribute('data-roof', 'on')
                    button(page, 'Fit ship').click()
                    expect(canvas).to_have_attribute('data-roof', 'off')
                    # Context loss may reach the recovery guard before its browser event.
                    expected_loss = {'WebGL scene switched to Canvas. Incomplete GPU scene layer',
                                     'WebGL scene switched to Canvas. WebGL scene context lost'}
                    assert all(message in expected_loss for message in fallbacks), fallbacks
                else:
                    assert not fallbacks, fallbacks
                assert not errors, errors
                report.append(label)
                print('PASS ' + label, flush=True)
                context.close()
    # Blocked local storage still permits a usable session preference.
    context = browser.new_context()
    if url.startswith('https://'):
        context.set_default_navigation_timeout(60_000)
    context.add_init_script("Object.defineProperty(Storage.prototype, 'getItem', {value(){throw new Error('blocked')}}); Object.defineProperty(Storage.prototype, 'setItem', {value(){throw new Error('blocked')}});")
    page = context.new_page()
    page.goto(query_url(url, 'starter=1&renderer=canvas2d'))
    expect(roof_button(page)).to_have_attribute('aria-pressed', 'true')
    roof_button(page).click()
    button(page, 'Zoom out').click()
    expect(page.locator('canvas.deck')).to_have_attribute('data-roof', 'off')
    context.close()
    report.append('blocked storage session preference')
    (OUTPUT / 'report.json').write_text(json.dumps(report, indent=2))


def main():
    global OUTPUT
    parser = ArgumentParser()
    parser.add_argument('--angle', choices=['d3d11', 'swiftshader'], default='swiftshader')
    target = parser.add_mutually_exclusive_group()
    target.add_argument('--artifact', type=Path)
    target.add_argument('--url')
    parser.add_argument('--source')
    parser.add_argument('--output', type=Path, default=OUTPUT)
    args = parser.parse_args()
    OUTPUT = args.output
    OUTPUT.mkdir(parents=True, exist_ok=True)
    server = None
    if args.url:
        url = args.url
    else:
        directory = args.artifact.resolve().parent if args.artifact else ROOT / 'dist'
        entry = '/' + args.artifact.name if args.artifact else '/'
        server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=directory))
        worker = Thread(target=server.serve_forever, daemon=True)
        worker.start()
        url = f'http://127.0.0.1:{server.server_port}' + entry
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(args=['--use-angle=' + args.angle] + (['--enable-unsafe-swiftshader'] if args.angle == 'swiftshader' else []))
            try:
                run(browser, url, bool(args.artifact or args.url), args.source)
            finally:
                browser.close()
    finally:
        if server:
            server.shutdown()
            server.server_close()
            worker.join()


if __name__ == '__main__':
    main()
