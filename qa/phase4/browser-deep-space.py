"""Exercise the compact release, Deep Space and Ellie's bunk over HTTP."""

import json
import runpy
from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]
STARTER = runpy.run_path(str(Path(__file__).with_name('browser-starter-progression.py')))
button = STARTER['button']
control = STARTER['control']
close = STARTER['close']
export_save = STARTER['export_save']
work_shift = STARTER['work_shift']


def wait_for(page, predicate, seconds=200):
    for _ in range(seconds // 4):
        if predicate():
            return
        page.clock.fast_forward(4000)
    assert predicate(), page.locator('body').inner_text()[-2400:]


def open_survey(page):
    control(page, 'Radar').click()
    button(page, 'Deep Space').click()
    survey = page.get_by_role('dialog', name='Deep Space Exploration')
    expect(survey).to_be_visible()
    return survey


def close_survey(survey):
    button(survey, 'Close Deep Space Exploration').click()


def save_locally(page):
    control(page, 'Settings').click()
    control(page, 'Game').click()
    control(page, 'Save').click()
    expect(page.get_by_text('Game saved locally', exact=True)).to_be_visible()
    close(page)


def restore_cargo(page):
    work_shift(page)
    control(page, 'Inventory').click()
    control(page, 'Restore Room').click()
    recover = page.get_by_role('button', name='Recover scrap from cargo', include_hidden=True)
    wait_for(page, lambda: bool(recover.count()))
    control(page, 'Recover scrap from cargo').click()
    close(page)


def check_ellie_sleep(page, screenshots):
    control(page, 'Settings').click()
    control(page, 'Test controls').click()
    control(page, '00:00 Sleep').click()
    close(page)
    status = page.locator('.person.ellie small')
    wait_for(page, lambda: status.text_content() == 'Sleeping until 07:00', seconds=96)

    # Observe the real canvas drawing calls at the bunk in either motion setting.
    page.evaluate("""() => {
        const ctx = CanvasRenderingContext2D.prototype;
        const {drawImage, fillRect} = ctx;
        window.bunkFrames = {heads: [], letters: []};
        ctx.drawImage = function (...args) {
            if (args.length === 9 && args[1] === 29 && args[2] === 12 && args[3] === 14 && args[4] === 17) {
                const {a, b, c, d} = this.getTransform();
                window.bunkFrames.heads.push([a, b, c, d]);
            }
            return drawImage.apply(this, args);
        };
        ctx.fillRect = function (x, y, w, h) {
            if (this.fillStyle === '#d8f0eb' && w >= 3 && h === 1)
                window.bunkFrames.letters.push([x, y, w]);
            return fillRect.call(this, x, y, w, h);
        };
        window.restoreBunkCanvas = () => {
            ctx.drawImage = drawImage;
            ctx.fillRect = fillRect;
        };
    }""")
    try:
        page.clock.run_for(320)
        still = page.evaluate('window.bunkFrames')
        assert still['heads'] and still['letters'], still
        assert all(abs(a) < 1e-6 and abs(b + 1) < 1e-6 and abs(c - 1) < 1e-6 and abs(d) < 1e-6
                   for a, b, c, d in still['heads']), still['heads']
        assert len({(x, y) for x, y, _ in still['letters']}) == 6, still['letters']

        control(page, 'Settings').click()
        control(page, 'Display').click()
        control(page, 'Light effects: Off').click()
        close(page)
        page.evaluate('window.bunkFrames.letters.length = 0')
        page.clock.run_for(780)
        rising = page.evaluate('window.bunkFrames.letters')
        assert len({(x, y) for x, y, _ in rising}) > 9, rising
        assert max(y for _, y, _ in rising) - min(y for _, y, _ in rising) >= 12, rising
        if screenshots:
            screenshots.mkdir(parents=True, exist_ok=True)
            box = page.locator('canvas.deck').bounding_box()
            assert box
            scale = min(box['width'] / 656, box['height'] / 544, 4)
            left = box['x'] + (box['width'] - 656 * scale) / 2
            top = box['y'] + (box['height'] - 544 * scale) / 2
            page.screenshot(path=screenshots / 'ellie-asleep.png', clip={
                'x': left + 358 * scale,
                'y': top + 233 * scale,
                'width': 94 * scale,
                'height': 102 * scale,
            })
    finally:
        page.evaluate('window.restoreBunkCanvas()')
    work_shift(page)


def scan_ghost(survey):
    button(survey, 'Survey contacts').click()
    listing = survey.get_by_role('complementary', name='Nearby contacts and structures')
    listing.get_by_role('button', name='Ghost Signal', exact=False).click()
    scan = button(survey, 'Scan contact')
    if scan.is_enabled():
        scan.click()
    expect(survey.get_by_text('held open', exact=False)).to_be_visible()
    return listing


def desktop(browser, origin, path, previous, screenshots):
    page = browser.new_page(viewport={'width': 1440, 'height': 900}, reduced_motion='reduce')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install()
    if previous:
        page.route(origin + path, lambda route: route.fulfill(path=previous, content_type='text/html'))
    page.goto(origin + path)
    expect(page.locator('canvas.deck')).to_be_visible()
    if previous:
        restore_cargo(page)
        original = export_save(page)
        if 'deepSpace' in original:
            old_survey = open_survey(page)
            scan_ghost(old_survey)
            close_survey(old_survey)
            original = export_save(page)
        save_locally(page)
        page.unroute(origin + path)
        page.reload()
        expect(page.get_by_text('Saved game resumed', exact=True)).to_be_visible()
        migrated = export_save(page)
        assert migrated['bridgeRevision'] == original['bridgeRevision'] == 4
        assert migrated['production']['stock'] == original['production']['stock']
        assert migrated['exploration'] == original['exploration']
        if 'deepSpace' in original:
            assert migrated['deepSpace']['entries'] == original['deepSpace']['entries']
    else:
        restore_cargo(page)

    check_ellie_sleep(page, screenshots)
    survey = open_survey(page)
    expect(survey.get_by_role('combobox', name='Map scale')).to_have_value('0')
    survey.get_by_role('combobox', name='Map scale').select_option('4')
    button(survey, 'Pan east').click()
    button(survey, 'Center on ship').click()
    survey.get_by_role('combobox', name='Map scale').select_option('0')
    button(survey, 'Exterior lights on').click()
    expect(button(survey, 'Exterior lights off')).to_be_visible()
    listing = scan_ghost(survey)

    button(survey, 'Galactic map').click()
    survey.get_by_role('spinbutton', name='Sector X').fill('0')
    survey.get_by_role('spinbutton', name='Sector Y').fill('-1')
    button(survey, 'Plot sector course').click()
    expect(survey.get_by_text('Autopilot course set.', exact=True)).to_be_visible()
    close_survey(survey)
    expect(page.get_by_text('Survey course', exact=True)).to_be_visible()
    wait_for(page, lambda: page.get_by_text('Survey course', exact=True).count() == 0, seconds=104)
    work_shift(page)
    survey = open_survey(page)
    button(survey, 'Survey contacts').click()
    listing.get_by_role('button', name='Stellar Cathedral · Svale Annex', exact=False).click()
    button(survey, 'Scan structure').click()
    mooring = survey.locator('.mooring').filter(has_text='Vestibule mooring')
    button(mooring, 'Approach dock').click()
    expect(survey.get_by_text('Autopilot course set.', exact=True)).to_be_visible()
    wait_for(page, lambda: mooring.get_by_text('Docking position held', exact=True).is_visible(), seconds=84)
    first = mooring.get_by_role('listitem').first
    button(first, 'Explore by EVA').click()
    expect(survey.get_by_text('Callum is preparing for survey EVA.', exact=True)).to_be_visible()
    wait_for(page, lambda: survey.get_by_text('EVA · outbound', exact=False).is_visible(), seconds=92)
    close_survey(survey)
    snapshot = export_save(page)
    assert snapshot['eva']['mission']['plan']['work']['kind'] == 'survey'
    save_locally(page)
    page.reload()
    expect(page.get_by_text('Saved game resumed', exact=True)).to_be_visible()
    survey = open_survey(page)
    wait_for(page, lambda: survey.get_by_text('EVA ·', exact=False).count() == 0, seconds=180)
    button(survey, 'Discovery archive').click()
    survey.get_by_role('searchbox', name='Search discoveries').fill('witness')
    records = survey.locator('details')
    assert records.count() >= 1
    assert not errors, errors
    if screenshots:
        screenshots.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=screenshots / 'deep-space-archive.png')
        button(survey, 'Galactic map').click()
        page.screenshot(path=screenshots / 'deep-space-chart.png')
    close_survey(survey)
    final = export_save(page)
    archive = final['deepSpace']['entries']
    assert any(item['kind'] == 'artifact' for item in archive), archive
    assert any(item['name'] == 'Ghost Signal' for item in archive)
    assert any(row[0] == -1 for row in final['deepSpace']['charted'])
    assert final['surveyLights'] is False
    assert final['eva']['mission'] is None
    page.close()


def mobile(browser, origin, path):
    page = browser.new_page(viewport={'width': 393, 'height': 852}, is_mobile=True,
                            has_touch=True, device_scale_factor=2)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install()
    page.goto(origin + path)
    expect(page.locator('canvas.deck')).to_be_visible()
    survey = open_survey(page)
    panel = survey.bounding_box()
    assert panel and panel['width'] <= 393 and panel['height'] <= 852
    button(survey, 'Survey contacts').tap()
    expect(survey.get_by_role('complementary', name='Nearby contacts and structures')).to_be_visible()
    close_survey(survey)
    expect(survey).to_have_count(0)
    assert not errors, errors
    page.close()


def main():
    parser = ArgumentParser()
    parser.add_argument('--root', type=Path, default=ROOT / 'dist')
    parser.add_argument('--page', default='/?starter=1')
    parser.add_argument('--previous', type=Path)
    parser.add_argument('--screenshots', type=Path)
    args = parser.parse_args()
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=args.root))
    host = f'http://127.0.0.1:{server.server_port}'
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch()
            desktop(browser, host, args.page, args.previous, args.screenshots)
            mobile(browser, host, args.page)
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
        thread.join()
    print('PASS compact starter: Deep Space desktop and touch, tethered EVA, reload and Ellie’s bunk')


if __name__ == '__main__':
    main()
