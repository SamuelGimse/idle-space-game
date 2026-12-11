from pathlib import Path
import os

from playwright.sync_api import expect, sync_playwright

project = Path(__file__).resolve().parents[1]
html = (project / 'Idle-Space-Game-Steg-23c.html').read_text()
origin = 'http://idle-space.test/'

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'),
        headless=True,
        args=['--no-sandbox'],
    )
    context = browser.new_context(viewport={'width': 1280, 'height': 800})
    errors = []

    def route_local(route):
        if route.request.url == origin:
            route.fulfill(status=200, content_type='text/html; charset=utf-8', body=html)
        else:
            route.abort()

    # An intercepted HTTP origin supplies storage permissions without contacting a server.
    context.route('**/*', route_local)
    page = context.new_page()
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install()
    page.goto(origin, wait_until='load', timeout=10000)
    expect(page.locator('#callum-status')).not_to_have_text('Loading', timeout=10000)
    expect(page.locator('#error')).to_be_hidden()
    page.locator('#pc').click()
    details = page.locator('#details')
    details.get_by_role('button', name='Queue workshop module').click()
    expect(details.locator('.build-order')).to_have_count(1)
    page.locator('#save').click()
    expect(page.locator('#note')).to_contain_text('Saved', ignore_case=True, timeout=6000)
    page.reload(wait_until='load')
    expect(page.locator('#callum-status')).not_to_have_text('Loading', timeout=10000)
    page.locator('#load').click()
    expect(page.locator('#note')).to_contain_text('Loaded', ignore_case=True, timeout=6000)
    page.locator('#pc').click()
    expect(details.locator('.build-order')).to_have_count(1)
    expect(details.locator('.build-order')).to_contain_text('Workshop module')
    assert not errors, errors
    print('IndexedDB: saved a queued build, reloaded page and restored it on intercepted origin.')
    browser.close()
