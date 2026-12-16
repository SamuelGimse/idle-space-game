"""Real compact UI: uncluttered startup, menu access, touch targets and flight stop."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / 'qa-output' / 'minimal-hud'
VIEWPORTS = [(320, 568), (390, 844), (844, 390), (1440, 900)]


def button(page, name):
    return page.get_by_role('button', name=name, exact=True)


def inside(page, item, touch=False):
    expect(item).to_be_visible()
    rect = item.bounding_box()
    if rect:
        rect['label'] = item.get_attribute('aria-label') or item.inner_text()[:80]
    size = page.viewport_size
    assert rect and size
    assert rect['x'] >= 0 and rect['y'] >= 0, rect
    assert rect['x'] + rect['width'] <= size['width'] + 1, rect
    assert rect['y'] + rect['height'] <= size['height'] + 1, rect
    if touch:
        assert rect['width'] >= 44 and rect['height'] >= 44, rect
    return rect


def run(browser, origin, width, height):
    context = browser.new_context(
        viewport={'width': width, 'height': height},
        device_scale_factor=2,
        has_touch=True,
        is_mobile=width < 1000,
        accept_downloads=True,
    )
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install()
    page.goto(origin + '/dist/?starter=1')
    canvas = page.locator('canvas.deck')
    expect(canvas).to_be_visible()
    deck = canvas.bounding_box()
    menu = page.get_by_role('region', name='Ship menu')
    trigger = button(page, 'Menu')
    expect(menu).to_be_hidden()
    expect(page.locator('button:visible')).to_have_count(5)
    dock = page.get_by_role('navigation', name='Quick controls')
    expect(dock.get_by_role('button')).to_have_count(5)
    for name in ['Radar', 'Upgrades', 'Research', 'Skills', 'Menu']:
        inside(page, dock.get_by_role('button', name=name, exact=True), touch=True)
    page.screenshot(path=OUTPUT / f'quiet-{width}x{height}.png')

    trigger.tap()
    expect(trigger).to_have_attribute('aria-expanded', 'true')
    inside(page, menu)
    expect(menu.locator(':focus')).to_have_count(1)
    expect(menu.get_by_role('button', name='Callum skills', exact=True)).to_be_visible()
    expect(menu.locator('.person.ellie')).to_be_visible()
    expect(menu.locator('.ship-clock')).to_be_visible()
    page.screenshot(path=OUTPUT / f'menu-{width}x{height}.png')
    for item in menu.get_by_role('button').all():
        item.scroll_into_view_if_needed()
        inside(page, item, touch=True)
    assert canvas.bounding_box() == deck
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    fit = button(page, 'Fit ship')
    zoom = fit.inner_text()
    menu.hover()
    page.mouse.wheel(0, 400)
    expect(fit).to_have_text(zoom)
    menu.evaluate('(el) => el.scrollTop = 0')
    page.screenshot(path=OUTPUT / f'menu-{width}x{height}.png')
    page.keyboard.press('Escape')
    expect(menu).to_be_hidden()
    expect(trigger).to_be_focused()

    trigger.tap()
    button(page, 'Dismiss ship menu').tap(position={'x': 3, 'y': 3})
    expect(menu).to_be_hidden()
    expect(page.locator('.popover')).to_have_count(0)

    for shortcut in ['Settings', 'Callum skills', 'Inventory', 'Work PC',
                     'Construction PC', 'Pip', 'Navigation']:
        trigger.tap()
        button(page, shortcut).tap()
        expect(menu).to_be_hidden()
        if shortcut != 'Navigation':
            close = button(page, 'Close panel')
            inside(page, close, touch=width < 1000)
        assert canvas.bounding_box() == deck
        if shortcut == 'Settings':
            with page.expect_download() as download:
                button(page, 'Save file').tap()
            assert Path(download.value.path()).stat().st_size > 1000
        if shortcut == 'Navigation':
            manual = button(page, 'Enter manual mode')
            inside(page, manual, touch=True)
            manual.tap()
            exit_manual = button(page, 'Exit manual mode')
            inside(page, exit_manual, touch=True)
            exit_manual.tap()
            trigger.tap()
            button(page, 'Close menu').tap()
        else:
            close.tap()

    # Idle leaves the canvas clear after leaving the flight controls.
    expect(page.get_by_role('region', name='Radar display')).to_be_hidden()
    status = page.get_by_role('complementary', name='Active ship status')
    expect(status).to_be_hidden()

    button(page, 'Radar').tap()
    expect(page.get_by_role('region', name='Radar display')).to_be_visible()
    button(page, 'Close panel').tap()
    expect(page.get_by_role('region', name='Radar display')).to_be_hidden()

    trigger.tap()
    page.set_viewport_size({'width': height, 'height': width})
    inside(page, menu)
    inside(page, button(page, 'Close menu'), touch=True)
    button(page, 'Close menu').tap()
    expect(trigger).to_be_focused()
    page.reload()
    expect(canvas).to_be_visible()
    expect(menu).to_be_hidden()
    assert not errors, errors
    context.close()
    print(f'PASS minimal HUD {width}x{height}', flush=True)


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    server = ThreadingHTTPServer(
        ('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=ROOT),
    )
    worker = Thread(target=server.serve_forever, daemon=True)
    worker.start()
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch()
            try:
                origin = f'http://127.0.0.1:{server.server_port}'
                for width, height in VIEWPORTS:
                    run(browser, origin, width, height)
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join()


if __name__ == '__main__':
    main()
