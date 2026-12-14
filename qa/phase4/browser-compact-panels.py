"""Check compact radar stacking, panel density and exploration disclosures."""

from argparse import ArgumentParser
import json
import subprocess
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]
VIEWPORTS = [(320, 568), (390, 650), (390, 844), (844, 390), (768, 1024), (1440, 900)]


def button(page, name):
    return page.get_by_role('button', name=name, exact=True)


def inside(page, item, touch=False):
    expect(item).to_be_visible()
    box = item.bounding_box()
    size = page.viewport_size
    assert box and size
    assert box['x'] >= -1 and box['y'] >= -1, box
    assert box['x'] + box['width'] <= size['width'] + 1, box
    assert box['y'] + box['height'] <= size['height'] + 1, box
    if touch:
        assert box['width'] >= 44 and box['height'] >= 44, box
    return box


def charted_fixture():
    # Navigation needs two known contacts. Quiet starts intentionally chart only
    # iron; add an observed wreck to this UI fixture without granting resources.
    code = """
      import {CrewSession} from './src/sim/session.ts';
      import {createStarterHome} from './src/content/home.ts';
      const session = new CrewSession(createStarterHome());
      session.systems.universe.observe('wreck');
      process.stdout.write(JSON.stringify(session.snapshot()));
    """
    result = subprocess.run(['node', '--experimental-strip-types', '--input-type=module'],
                            input=code, text=True, capture_output=True, check=True, cwd=ROOT)
    return json.loads(result.stdout)


def run(browser, url, width, height, output, saved):
    context = browser.new_context(
        viewport={'width': width, 'height': height}, has_touch=True, is_mobile=width < 1000,
    )
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install(time=0)
    page.clock.pause_at(0)
    page.goto(url)
    expect(page.locator('canvas.deck')).to_be_visible()
    page.clock.run_for(100)
    button(page, 'Menu').click()
    button(page, 'Settings').click()
    page.locator('input[type=file]').set_input_files({
        'name': 'charted-radar-ui.json', 'mimeType': 'application/json',
        'buffer': json.dumps(saved).encode(),
    })
    expect(page.get_by_text('Save file loaded', exact=True)).to_be_visible()
    if button(page, 'Close panel').is_visible():
        button(page, 'Close panel').click()
    button(page, 'Radar').click()
    radar = page.get_by_role('region', name='Radar display')
    telemetry = page.get_by_role('complementary', name='Radar telemetry')
    map_box, contact_box = inside(page, radar), inside(page, telemetry)
    assert abs(map_box['x'] - contact_box['x']) < 1
    assert abs(map_box['width'] - contact_box['width']) < 1
    assert contact_box['y'] >= map_box['y'] + map_box['height']
    for action in telemetry.get_by_role('button').all():
        inside(page, action, touch=True)
    name = telemetry.locator('.target-controls strong')
    previous = name.inner_text()
    button(page, 'Next radar target').click()
    expect(name).not_to_have_text(previous)
    assert name.evaluate('(el) => el.scrollWidth <= el.clientWidth + 1')
    page.screenshot(path=output / f'radar-{width}x{height}.png')

    telemetry.get_by_role('button', name='Inspect', exact=False).click()
    panel = page.locator('.popover')
    inside(page, panel)
    assert panel.bounding_box()['width'] <= 420
    for action in panel.get_by_role('button').all():
        action.scroll_into_view_if_needed()
        inside(page, action, touch=True)
        assert action.evaluate('(el) => parseFloat(getComputedStyle(el).fontSize)') <= 14
    button(page, 'Close panel').click()
    button(page, 'Menu').click()
    button(page, 'Settings').click()
    inside(page, panel)
    page.screenshot(path=output / f'settings-{width}x{height}.png')
    panel.locator('summary').filter(has_text='Graphics').click()
    inside(page, button(page, 'Advanced lighting: On'), touch=True)
    button(page, 'Close panel').click()

    button(page, 'Radar').click()
    button(page, 'Deep Space').click()
    survey = page.get_by_role('dialog', name='Deep Space Exploration')
    inside(page, survey)
    assert survey.locator('nav button').count() == 3
    for action in survey.locator('nav button').all():
        inside(page, action, touch=True)
    coordinates = survey.locator('.coordinates')
    details = survey.locator('.map-details')
    assert not coordinates.evaluate('(el) => el.open')
    assert not details.evaluate('(el) => el.open')
    expect(survey.get_by_label('Sector X')).to_be_hidden()
    assert survey.locator('.survey-body').evaluate('(el) => el.scrollWidth <= el.clientWidth + 1')
    page.screenshot(path=output / f'map-{width}x{height}.png')
    button(survey, 'Plot sector course').scroll_into_view_if_needed()
    inside(page, button(survey, 'Plot sector course'), touch=True)
    coordinates.locator('summary').click()
    survey.get_by_label('Sector X').fill('-1')
    survey.get_by_label('Sector Y').fill('0')
    expect(survey.locator('.selection')).to_contain_text('Sector -1, 0')
    coordinates.locator('summary').click()
    button(survey, 'Center on ship').click()
    button(survey, 'Survey contacts').click()
    expect(survey.get_by_role('complementary', name='Nearby contacts and structures')).to_be_visible()
    if survey.locator('.contact-list button').count():
        survey.locator('.contact-list button').first.click()
        expect(survey.locator('.contact-detail')).to_be_visible()
    page.screenshot(path=output / f'contacts-{width}x{height}.png')
    button(survey, 'Discovery archive').click()
    expect(survey.get_by_label('Search discoveries')).to_be_visible()
    page.keyboard.press('Escape')
    expect(survey).to_have_count(0)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors, errors
    context.close()
    print(f'PASS compact panels: radar stack, targets, Settings, map/coordinates/contacts/archive {width}x{height}', flush=True)


def main():
    parser = ArgumentParser()
    parser.add_argument('--artifact', default='dist/index.html')
    parser.add_argument('--output', default='qa-output/compact-panels')
    args = parser.parse_args()
    saved = charted_fixture()
    output = ROOT / args.output
    output.mkdir(parents=True, exist_ok=True)
    server = ThreadingHTTPServer(
        ('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=ROOT),
    )
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch()
            url = f'http://127.0.0.1:{server.server_port}/{args.artifact}?starter=1&renderer=canvas2d'
            for width, height in VIEWPORTS:
                run(browser, url, width, height, output, saved)
            browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == '__main__':
    main()
