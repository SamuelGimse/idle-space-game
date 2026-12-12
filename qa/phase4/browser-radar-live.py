"""Verify actual Vue and standalone radar panels, not an isolated component."""

import json
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]


def button(page, name):
    return page.get_by_role('button', name=name, exact=True)


def save(page, offline):
    button(page, 'Settings').click()
    button(page, 'Game').click()
    with page.expect_download() as download:
        button(page, 'Save file').click()
    value = json.loads(Path(download.value.path()).read_text(encoding='utf-8'))
    button(page, 'Close' if offline else 'Close panel').click()
    return value


def run(context, url, output, offline):
    page = context.new_page()
    page.clock.install()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(url, wait_until='load')
    expect(page.locator('#deck' if offline else 'canvas.deck')).to_be_visible()
    before = save(page, offline)
    button(page, 'Radar').click()
    region = page.get_by_role('region', name='Navigation map')
    expect(region).to_be_visible()
    expect(region.locator('svg .marker')).to_have_count(2)
    wreck = region.get_by_role('button', name='Inspect Svale wreck', exact=True)
    wreck.focus()
    page.keyboard.press('Enter')
    expect(button(page, 'Set course')).to_be_visible()
    expect(button(page, 'Back to radar')).to_be_visible()
    button(page, 'Back to radar').click()
    expect(wreck).to_have_attribute('aria-pressed', 'true')
    button(page, 'Close' if offline else 'Close panel').click()
    after = save(page, offline)
    assert before['systems']['autoTarget'] is None and after['systems']['autoTarget'] is None
    assert before['systems']['universe']['discovered'] == after['systems']['universe']['discovered']
    button(page, 'Radar').click()
    button(page, 'Upgrade radar').click()
    expect(region).to_contain_text('Range 3600 px')
    page.screenshot(path=str(output / ('offline-radar.png' if offline else 'vue-radar.png')))
    button(page, 'Course to Svale wreck').click()
    expect(region).to_contain_text('Current course')
    button(page, 'Close' if offline else 'Close panel').click()
    assert save(page, offline)['systems']['autoTarget'] == 'wreck'
    assert not errors, errors
    page.close()
    print('PASS ' + ('offline' if offline else 'Vue') + ': live radar, inspect without course, selection, explicit course and radar upgrade')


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
                has_touch=True,
            )
            context.tracing.start(screenshots=True, snapshots=True, sources=True)
            try:
                run(context, url, output, offline)
            finally:
                context.tracing.stop(path=str(output / ('offline-radar-trace.zip' if offline else 'vue-radar-trace.zip')))
                context.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join()


if __name__ == '__main__':
    main()
