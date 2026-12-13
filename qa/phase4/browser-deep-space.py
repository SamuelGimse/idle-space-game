"""Exercise the compact release through the Deep Space interface over HTTP."""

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
        assert 'deepSpace' not in original
        save_locally(page)
        page.unroute(origin + path)
        page.reload()
        expect(page.get_by_text('Saved game resumed', exact=True)).to_be_visible()
        migrated = export_save(page)
        assert migrated['bridgeRevision'] == original['bridgeRevision'] == 4
        assert migrated['production']['stock'] == original['production']['stock']
        assert migrated['exploration'] == original['exploration']
    else:
        restore_cargo(page)

    survey = open_survey(page)
    expect(survey.get_by_role('combobox', name='Map scale')).to_have_value('0')
    survey.get_by_role('combobox', name='Map scale').select_option('4')
    button(survey, 'Pan east').click()
    button(survey, 'Center on ship').click()
    survey.get_by_role('combobox', name='Map scale').select_option('0')
    button(survey, 'Exterior lights on').click()
    expect(button(survey, 'Exterior lights off')).to_be_visible()
    button(survey, 'Survey contacts').click()
    listing = survey.get_by_role('complementary', name='Nearby contacts and structures')
    listing.get_by_role('button', name='Ghost Signal', exact=False).click()
    button(survey, 'Scan contact').click()
    expect(survey.get_by_text('No new reading', exact=False)).to_have_count(0)
    expect(survey.get_by_text('held open', exact=False)).to_be_visible()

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
    print('PASS Deep Space: desktop and touch, mapped course, scan, tethered EVA, reload and archive')


if __name__ == '__main__':
    main()
