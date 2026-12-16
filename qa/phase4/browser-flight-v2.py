"""Smoke the published V2 graphics switch with an isolated browser save."""

from pathlib import Path
from sys import argv

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]
URL = argv[1] if len(argv) > 1 else (ROOT / 'docs/flight-v2.html').as_uri()
OUTPUT = ROOT / 'qa-output'
OUTPUT.mkdir(exist_ok=True)
SAVE = 'idle-space-game.flight2.prototype.1'


def check(page):
    toggle = page.get_by_role('button', name='Pixel graphics')
    world = page.locator('main > canvas').first

    def expect_mode(pixel):
        expect(toggle).to_have_attribute('aria-pressed', str(pixel).lower())
        page.wait_for_function(
            """pixel => {
              const [world, hud] = document.querySelectorAll('main > canvas');
              return world && hud && hud.width > 0 &&
                (pixel ? world.width === hud.width / 2 : world.width === hud.width);
            }""", arg=pixel)

    def save():
        page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        return page.evaluate('key => JSON.parse(localStorage.getItem(key))', SAVE)

    page.goto(URL)
    expect_mode(False)
    before = save()
    page.keyboard.down('w')
    toggle.click()
    expect_mode(True)
    page.screenshot(path=OUTPUT / 'pixel-hull.png')
    page.keyboard.press('g')
    expect_mode(False)
    page.keyboard.up('w')
    after = save()
    assert before['position'] != after['position'] and after['time'] > before['time']
    assert after['design'] == before['design'] and after['zoom'] == before['zoom']
    page.keyboard.press('g')
    expect_mode(True)
    page.reload()
    expect_mode(True)
    assert save()['time'] >= after['time']
    for _ in range(5):
        page.get_by_role('button', name='Zoom in').click()
    expect(page.get_by_role('button', name='Toggle cutaway')).to_have_attribute('aria-pressed', 'true')
    page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))")
    page.screenshot(path=OUTPUT / 'pixel-cabin.png')
    page.get_by_role('button', name='Crew', exact=True).click()
    portrait = page.locator('.portrait canvas')
    page.wait_for_function("""() => {
      const c = document.querySelector('.portrait canvas');
      return c && c.getContext('2d')?.getImageData(0,0,c.width,c.height).data.some(x => x);
    }""")
    page.screenshot(path=OUTPUT / 'pixel-crew.png')
    page.keyboard.press('g')
    expect_mode(False)
    assert portrait.evaluate("c => !!c.getContext('webgl2')")
    page.keyboard.press('Escape')
    page.set_viewport_size({'width': 390, 'height': 844})
    toggle.tap()
    expect(toggle).to_have_attribute('aria-pressed', 'true')
    expect(world).to_have_css('image-rendering', 'pixelated')
    page.screenshot(path=OUTPUT / 'pixel-touch.png')
    toggle.tap()
    page.set_viewport_size({'width': 1360, 'height': 820})
    page.reload()
    expect_mode(False)
    assert save()['zoom'] > after['zoom']


with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 1360, 'height': 820}, has_touch=True)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    check(page)
    browser.close()
    assert not errors, errors
    print('PASS: graphics switching, in-flight steering, reload, cutaway, portrait, touch', URL)
