"""Exercise the compact release, Deep Space and Ellie's bunk over HTTP."""

import json
import math
import runpy
import subprocess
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
import_save = STARTER['import_save']
work_shift = STARTER['work_shift']


def recorded_intro(page):
    """Historical chart fixture: route/sample mechanics must keep recorded contacts usable."""
    code = """
      import { encounterSite, encounterCatalog } from './src/sim/spaceEncounters.ts';
      import { faunaSite, faunaCatalog } from './src/sim/spaceFauna.ts';
      const entries = ['encounter:ghostSignal:0:-1', 'encounter:beacon:-2:-1',
        'fauna:lanternSwarm:-1:-1'].map(id => {
        const fauna = id.startsWith('fauna:');
        const site = fauna ? faunaSite(id) : encounterSite(id);
        const profile = fauna ? faunaCatalog[site.type] : encounterCatalog[site.type];
        const method = fauna ? 'observe' : 'scan';
        return { id, name: profile.name, kind: fauna ? 'fauna' : 'encounter',
          position: site.anchor, findings: [{method, detail: profile.evidence[method]}] };
      });
      process.stdout.write(JSON.stringify(entries));
    """
    result = subprocess.run(['node', '--experimental-strip-types', '--input-type=module'],
                            input=code, text=True, capture_output=True, check=True, cwd=ROOT)
    saved = export_save(page)
    known = {entry['id'] for entry in saved['deepSpace']['entries']}
    saved['deepSpace']['entries'].extend(entry for entry in json.loads(result.stdout)
                                       if entry['id'] not in known)
    import_save(page, saved)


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


def check_exterior_lights(page):
    page.evaluate("""() => {
      const ctx = CanvasRenderingContext2D.prototype;
      const gradient = CanvasGradient.prototype;
      const {drawImage} = ctx;
      const {addColorStop} = gradient;
      window.exteriorPaint = {frames: 0, cones: 0};
      ctx.drawImage = function (...args) {
        if (this.canvas.matches?.('canvas.deck')) window.exteriorPaint.frames++;
        return drawImage.apply(this, args);
      };
      gradient.addColorStop = function (offset, color) {
        if (color === '#a7dfc24a') window.exteriorPaint.cones++;
        return addColorStop.call(this, offset, color);
      };
      window.restoreExteriorCanvas = () => {
        ctx.drawImage = drawImage;
        gradient.addColorStop = addColorStop;
      };
    }""")
    try:
        control(page, 'Zoom out').click()
        page.clock.run_for(240)
        result = page.evaluate('window.exteriorPaint')
        assert result['frames'] > 0 and result['cones'] == 0, result
    finally:
        page.evaluate('window.restoreExteriorCanvas()')
        control(page, 'Fit ship').click()


def check_wildlife_sample(page, screenshots):
    survey = open_survey(page)
    button(survey, 'Survey contacts').click()
    listing = survey.get_by_role('complementary', name='Nearby contacts and structures')
    listing.get_by_role('button', name='Lantern Swarms', exact=False).click()
    collect = button(survey, 'Collect sample by EVA')
    expect(collect).to_be_disabled()
    scan = button(survey, 'Scan contact')
    if scan.is_enabled():
        scan.click()
    expect(collect).to_be_disabled()
    button(survey, 'Approach contact').click()
    expect(survey.get_by_text('Autopilot course set.', exact=True)).to_be_visible()
    wait_for(page, lambda: collect.is_enabled(), seconds=68)
    collect.click()
    expect(survey.get_by_text('Callum is taking a syringe and securing the tether.', exact=True)).to_be_visible()
    wait_for(page, lambda: survey.get_by_text('Sampling EVA · outbound', exact=False).is_visible(), seconds=104)
    close_survey(survey)
    partial = export_save(page)
    mission = partial['eva']['mission']
    assert mission['plan']['work']['kind'] == 'sample'
    assert not any(entry['kind'] == 'sample' for entry in partial['deepSpace']['entries'])
    save_locally(page)
    page.reload()
    expect(page.get_by_text('Saved game resumed', exact=True)).to_be_visible()

    # See the actual syringe render during the exterior work phase, then the closed vial on return.
    page.evaluate("""() => {
      const ctx = CanvasRenderingContext2D.prototype;
      const rect = ctx.fillRect;
      window.samplePaint = {syringe: 0, vial: 0};
      ctx.fillRect = function (...args) {
        if (this.fillStyle === '#64bfab' && args[2] === 3 && args[3] === 2 && this.canvas.matches?.('canvas.deck')) {
          const point = new DOMPoint(args[0], args[1]).matrixTransform(this.getTransform());
          if (point.x > 48 && point.x < this.canvas.width - 48 &&
              point.y > 100 && point.y < this.canvas.height - 48) window.samplePaint.syringe++;
        }
        if (this.fillStyle === '#8be2b9' && args[2] === 4 && args[3] === 5) window.samplePaint.vial++;
        return rect.apply(this, args);
      };
      window.restoreSampleCanvas = () => { ctx.fillRect = rect; };
    }""")
    try:
        wait_for(page, lambda: page.evaluate('window.samplePaint.syringe > 0'), seconds=100)
        if screenshots:
            page.screenshot(path=screenshots / 'wildlife-syringe-eva.png')
        wait_for(page, lambda: page.evaluate('window.samplePaint.vial > 0'), seconds=30)
    finally:
        page.evaluate('window.restoreSampleCanvas()')
    survey = open_survey(page)
    wait_for(page, lambda: survey.get_by_text('Sampling EVA ·', exact=False).count() == 0, seconds=150)
    button(survey, 'Discovery archive').click()
    survey.get_by_role('combobox', name='Discovery type').select_option('sample')
    expect(survey.get_by_text('Lantern swarm glow fluid', exact=True)).to_be_visible()
    close_survey(survey)
    final = export_save(page)
    samples = [entry for entry in final['deepSpace']['entries'] if entry['kind'] == 'sample']
    assert len(samples) == 1 and samples[0]['findings'][0]['method'] == 'eva'
    assert final['eva']['mission'] is None
    work_shift(page)


def desktop(browser, origin, path, previous, screenshots):
    page = browser.new_page(viewport={'width': 1440, 'height': 900}, reduced_motion='reduce')
    # The live previous release can show queued restoration/discovery rewards
    # between actions. Dismiss them through the real control, like a player.
    page.add_locator_handler(
        page.get_by_role('button', name='Close reward', exact=True),
        lambda close_reward: close_reward.click(),
    )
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
        assert original['bridgeRevision'] in (4, 5), original['bridgeRevision']
        assert migrated['bridgeRevision'] == original['bridgeRevision']
        assert migrated['production']['stock'] == original['production']['stock']
        assert migrated['exploration'] == original['exploration']
        if 'deepSpace' in original:
            assert migrated['deepSpace']['entries'] == original['deepSpace']['entries']
    else:
        restore_cargo(page)

    recorded_intro(page)
    check_ellie_sleep(page, screenshots)
    check_exterior_lights(page)
    control(page, 'Radar').click()
    control(page, 'Cannons').click()
    expect(page.get_by_text('3 s cooldown', exact=True)).to_be_visible()
    close(page)
    check_wildlife_sample(page, screenshots)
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
    survey.locator('.coordinates summary').click()
    survey.get_by_role('spinbutton', name='Sector X').fill('0')
    survey.get_by_role('spinbutton', name='Sector Y').fill('-2')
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


def manual_flight(browser, origin, path):
    page = browser.new_page(viewport={'width': 1440, 'height': 900}, reduced_motion='reduce')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install()
    page.goto(origin + path)
    expect(page.locator('canvas.deck')).to_be_visible()
    saved = export_save(page)
    if 'wreck' not in saved['systems']['universe']['discovered']:
        saved['systems']['universe']['discovered'].append('wreck')
    import_save(page, saved)

    def start():
        work_shift(page)
        control(page, 'Navigation').click()
        control(page, 'Start manual flight').click()
        close(page)
        control(page, 'Radar').click()
        hud = page.locator('.flight-hud')
        wait_for(page, lambda: hud.get_by_text('Manual', exact=True).is_visible(), seconds=64)
        page.keyboard.down('d')
        page.clock.run_for(400)
        assert float(hud.get_by_role('img', name='Speed', exact=False).get_attribute('aria-label').split()[1]) > 0
        return hud

    hud = start()
    for _ in range(30):
        if button(page, 'Inspect Svale wreck').is_visible():
            break
        button(page, 'Next radar target').click()
    button(page, 'Inspect Svale wreck').click()
    control(page, 'Set course').click()
    page.keyboard.up('w')
    expect(hud.get_by_text('Autopilot', exact=True)).to_be_visible()
    assert button(hud, 'Exit manual mode').count() == 0

    # Use a known outer giant just outside its orbit for the manual capture.
    snapshot = export_save(page)
    planet = 'sector:-12:-4:outerPlanet'
    systems = snapshot['systems']
    systems.update(position={'x': -60646, 'y': -13360}, velocity={'x': 0, 'y': 0},
                   autoTarget=None, autoRoute=[], braking=False)
    systems['universe']['discovered'].append(planet)
    import_save(page, snapshot)
    hud = start()
    expect(button(page, 'Inspect Giant planet -12:-4')).to_be_visible()
    control(page, 'Enter orbit').click()
    page.keyboard.up('w')
    expect(hud.get_by_text('Orbit mode', exact=True)).to_be_visible()
    expect(button(page, 'Exit orbit')).to_be_visible()
    end = export_save(page)
    assert end['systems']['orbitTarget'] == planet and not end['systems']['manualRequested']
    assert not errors, errors
    page.close()


def anomaly_course(browser, origin, path):
    page = browser.new_page(viewport={'width': 1440, 'height': 900}, reduced_motion='reduce')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install()
    page.goto(origin + path)
    canvas = page.locator('canvas.deck')
    expect(canvas).to_be_visible()
    assert page.evaluate("""async () => {
      await document.fonts.ready;
      return getComputedStyle(document.querySelector('main')).fontFamily.includes('Fira Code') &&
        [...document.fonts].some(font => font.family.includes('Fira Code') && font.status === 'loaded');
    }""")

    recorded_intro(page)
    survey = open_survey(page)
    chart = survey.locator('.map-display canvas').bounding_box()
    assert chart
    ghost_x, ghost_y = 840, -920
    page.mouse.click(
        chart['x'] + chart['width'] * (5.5 + (ghost_x - 2048) / 4096) / 11,
        chart['y'] + chart['height'] * (3.5 + (ghost_y - 2048) / 4096) / 7,
    )
    expect(survey.get_by_role('heading', name='Ghost Signal', exact=True)).to_be_visible()
    scan = button(survey, 'Scan contact')
    if scan.is_enabled():
        scan.click()
    button(survey, 'Set course').click()
    expect(survey.get_by_text('Autopilot course set.', exact=True)).to_be_visible()
    close_survey(survey)
    snapshot = export_save(page)
    waypoint = snapshot['systems']['cruiseCourse']['waypoint']
    assert math.isclose(math.hypot(waypoint['x'] - ghost_x, waypoint['y'] - ghost_y), 320)

    ship = snapshot['systems']
    ship.update(position={'x': -6330, 'y': -3180}, velocity={'x': 0, 'y': 0},
                autoTarget=None, autoRoute=[], braking=False)
    ship.pop('cruiseCourse')
    ship.pop('cruiseStop', None)
    import_save(page, snapshot)

    survey = open_survey(page)
    button(survey, 'Discovery archive').click()
    survey.get_by_text('Ghost Signal', exact=True).click()
    recorded = survey.locator('details').filter(has_text='Ghost Signal')
    button(recorded, 'Set course').click()
    expect(survey.get_by_text('Autopilot course set.', exact=True)).to_be_visible()
    close_survey(survey)
    course = export_save(page)['systems']['cruiseCourse']['waypoint']
    assert math.isclose(math.hypot(course['x'] - ghost_x, course['y'] - ghost_y), 320)

    import_save(page, snapshot)
    control(page, 'Fit ship').click()
    control(page, 'Zoom out').click()
    control(page, 'Zoom out').click()
    menu_close = page.get_by_role('button', name='Close menu', exact=True)
    if menu_close.is_visible():
        menu_close.click()
    deck = canvas.bounding_box()
    assert deck
    zoom = min(deck['width'] / 656, deck['height'] / 544, 4) / 2
    page.mouse.click(
        deck['x'] + deck['width'] / 2 + (332 - 6900 + 6330 - 328) * zoom,
        deck['y'] + deck['height'] / 2 + (336 - 272) * zoom,
    )
    survey = page.get_by_role('dialog', name='Deep Space Exploration')
    expect(survey.get_by_role('heading', name='The Beacon', exact=True)).to_be_visible()
    button(survey, 'Set course').click()
    expect(survey.get_by_text('Autopilot course set.', exact=True)).to_be_visible()
    close_survey(survey)
    waypoint = export_save(page)['systems']['cruiseCourse']['waypoint']
    assert math.isclose(math.hypot(waypoint['x'] + 6900, waypoint['y'] + 3180), 442)
    assert not errors, errors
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
    parser.add_argument('--page', default='/?starter=1&debug=1')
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
            anomaly_course(browser, host, args.page)
            desktop(browser, host, args.page, args.previous, args.screenshots)
            manual_flight(browser, host, args.page)
            mobile(browser, host, args.page)
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
        thread.join()
    print('PASS compact starter: Deep Space desktop and touch, anomaly and orbit courses, Fira Code, ruin and sampling EVA, save migration and Ellie’s bunk')


if __name__ == '__main__':
    main()
