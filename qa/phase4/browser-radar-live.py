"""Verify the actual Vue and generated offline radar panels over HTTP."""

import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]


def button(page, name):
    return page.get_by_role('button', name=name, exact=True)


def run(browser, origin, output, vue):
    context = browser.new_context(
        viewport={'width': 390, 'height': 844} if vue else {'width': 1440, 'height': 900},
        has_touch=vue,
        is_mobile=vue,
        device_scale_factor=2 if vue else 1,
    )
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    # Use the existing test clock without changing game state.
    page.clock.install()
    page.goto(origin + ('/dist/index.html' if vue else '/Idle-Space-Game-Steg-42c.html'))
    canvas = page.locator('canvas.deck' if vue else '#deck')
    expect(canvas).to_be_visible()
    if not vue:
        expect(page.locator('#callum-status')).not_to_have_text('Loading', timeout=20000)
    radar = button(page, 'Radar')
    expect(radar).to_be_visible()
    radar.click()
    region = page.get_by_role('region', name='Navigation map')
    expect(region).to_be_visible()
    expect(region).to_contain_text('Range 1800 px')
    expect(region).to_contain_text('Outside radar range')
    expect(region.get_by_text('Current course', exact=False)).to_have_count(0)
    expect(region.get_by_role('button', name='Inspect Svale wreck')).to_be_visible()
    expect(region.get_by_role('button', name='Inspect Iron asteroid')).to_be_visible()
    assert region.get_by_role('button', name='Inspect', exact=False).count() == 2

    # Native keyboard inspection and returning to the map cannot start a course.
    inspect = region.get_by_role('button', name='Inspect Svale wreck', exact=True)
    if not vue:
        inspect_node = inspect.element_handle()
        close_node = button(page, 'Close').element_handle()
        course_node = region.get_by_role('button', name='Course to Svale wreck', exact=True).element_handle()
        page.clock.run_for(1000)
        assert inspect_node.evaluate('(node) => node.isConnected'), 'Live refresh replaced the Inspect button'
        assert course_node.evaluate('(node) => node.isConnected'), 'Live refresh replaced the Course button'
        assert close_node.evaluate('(node) => node.isConnected'), 'Live refresh replaced the Close button'
    inspect.focus()
    page.keyboard.press('Enter')
    expect(button(page, 'Set course')).to_be_enabled()
    button(page, 'Back to radar').click()
    expect(region).to_be_visible()
    expect(inspect).to_have_attribute('aria-pressed', 'true')
    expect(region.get_by_text('Current course', exact=False)).to_have_count(0)

    # Pointer/touch on the plotted marker opens the same target detail.
    marker = region.locator('g.marker' if vue else 'g.radar-marker').first
    if vue:
        marker.tap()
    else:
        marker.click()
    expect(button(page, 'Set course')).to_be_enabled()
    button(page, 'Back to radar').click()
    expect(region.get_by_text('Current course', exact=False)).to_have_count(0)

    expect(button(page, 'Upgrade radar')).to_be_disabled()
    button(page, 'Close panel' if vue else 'Close').click()
    button(page, 'Construction PC').click()
    expect(page.get_by_text('Construction PC is offline.', exact=False)).to_be_visible()
    expect(button(page, 'Upgrade radar')).to_have_count(0)
    button(page, 'Close panel' if vue else 'Close').click()
    radar.click()
    expect(region).to_contain_text('Range 1800 px')
    expect(region.get_by_role('button', name='Inspect Iron asteroid')).to_be_visible()
    expect(region).to_contain_text('Outside radar range')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
    page.screenshot(path=str(output / ('radar-live-vue.png' if vue else 'radar-live-offline.png')))

    # The distinct command, not inspection, starts autopilot.
    region.get_by_role('button', name='Course to Svale wreck', exact=True).click()
    expect(region.get_by_text('Current course', exact=False).first).to_be_visible()
    assert not errors, errors
    context.close()
    print('PASS live radar:', 'Vue' if vue else 'generated offline',
          'known objects, keyboard, marker inspection, return, locked Build PC, explicit course')


def main():
    parser = argparse.ArgumentParser()
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--vue', action='store_true')
    mode.add_argument('--offline', action='store_true')
    args = parser.parse_args()
    output = ROOT / 'qa-output'
    output.mkdir(exist_ok=True)
    server = ThreadingHTTPServer(
        ('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=ROOT),
    )
    worker = Thread(target=server.serve_forever, daemon=True)
    worker.start()
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch()
            run(browser, f'http://127.0.0.1:{server.server_port}', output, args.vue)
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join()


if __name__ == '__main__':
    main()
