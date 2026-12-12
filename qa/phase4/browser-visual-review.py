"""Capture actual built Vue; human visual review, not cross-platform pixel goldens."""

import hashlib
import json
import math
import runpy
import shutil
import subprocess
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]
BASE = runpy.run_path(str(Path(__file__).with_name('browser-restoration.py')))
button = BASE['button']
close = BASE['close']
export_save = BASE['export_save']
import_save = BASE['import_save']
WORLD = (1240, 480)
ORIGIN = (88, 48)
TILE = 16
# QA-only gate: suppress the real 33 ms simulation interval, not renderer RAF.
# Fresh and imported scenes then have fixed actors and model time. The full
# portable snapshot before/after the render-only sequence verifies the gate.
FREEZE = """(() => {
  const original = window.setInterval.bind(window);
  window.__visualReview = { suppressed: 0 };
  window.setInterval = (callback, delay, ...args) => original(
    typeof callback === 'function' && Number(delay) === 33
      ? (...values) => { window.__visualReview.suppressed++; }
      : callback,
    delay,
    ...args
  );
})()"""
PROFILES = (
    ('desktop-dpr1', {'viewport': {'width': 900, 'height': 900}, 'device_scale_factor': 1}),
    ('desktop-dpr2', {'viewport': {'width': 900, 'height': 900}, 'device_scale_factor': 2}),
    ('mobile-dpr2', {
        'viewport': {'width': 390, 'height': 844},
        'device_scale_factor': 2, 'is_mobile': True, 'has_touch': True,
    }),
)


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def box(page):
    result = page.locator('canvas.deck').bounding_box()
    assert result is not None and result['width'] > 0 and result['height'] > 0
    return result


def pixel_round(value):
    return math.floor(value + 0.5)


def projection(page, scale=None):
    bounds = box(page)
    width, height = bounds['width'], bounds['height']
    actual = scale if scale is not None else min(width / WORLD[0], height / WORLD[1], 4)
    left = (width - WORLD[0] * actual) / 2
    top = (height - WORLD[1] * actual) / 2
    if actual == int(actual):
        left, top = pixel_round(left), pixel_round(top)
    return bounds, actual, left, top


def at_tile(page, x, y, scale=None):
    bounds, actual, left, top = projection(page, scale)
    return (
        bounds['x'] + left + (ORIGIN[0] + x * TILE) * actual,
        bounds['y'] + top + (ORIGIN[1] + y * TILE) * actual,
    )


def click_tile(page, x, y, scale=None, mobile=False):
    px, py = at_tile(page, x, y, scale)
    bounds = box(page)
    assert bounds['x'] <= px < bounds['x'] + bounds['width']
    assert bounds['y'] <= py < bounds['y'] + bounds['height']
    # Assert browser hit ownership, rather than dispatch through overlaying HUD.
    assert page.evaluate(
        '([x,y]) => document.elementFromPoint(x,y)?.matches("canvas.deck")', [px, py],
    ), (px, py, scale)
    if mobile:
        page.touchscreen.tap(px, py)
    else:
        page.mouse.click(px, py)


def assert_workshop_pick(page, scale=None, mobile=False):
    # Actual locked Workshop (makerLab) center, independent of artist draft.
    click_tile(page, 28.5, 7.5, scale, mobile)
    expect(page.locator('.popover .heading strong')).to_have_text('Workshop')
    expect(page.get_by_role('button', name='Restore Room', exact=True)).to_be_disabled()
    close(page)


def capture(page, output, name, metadata, **details):
    page.wait_for_timeout(350)
    path = output / (name + '.png')
    # Capture HUD as well as real canvas; use reduced motion to stabilize light effects.
    page.screenshot(path=str(path), animations='disabled')
    canvas = page.locator('canvas.deck')
    stats = canvas.evaluate("""element => {
      const ctx = element.getContext('2d');
      const pixels = ctx.getImageData(0, 0, element.width, element.height).data;
      let count = 0;
      for (let i = 0; i < pixels.length; i += 4)
        if (pixels[i] || pixels[i+1] || pixels[i+2]) count++;
      return { width: element.width, height: element.height, nonBlack: count,
        smoothing: ctx.imageSmoothingEnabled, dpr: devicePixelRatio };
    }""")
    assert stats['nonBlack'] > 100, stats
    assert stats['smoothing'] is False, stats
    metadata.append({'name': name, 'image': path.name, 'sha256': sha256(path),
                     'canvas': stats, **details})


def review_context(browser, origin, output, profile_name, options, state, fixture, metadata):
    context = browser.new_context(**options, accept_downloads=True, reduced_motion='reduce')
    try:
        context.add_init_script(FREEZE)
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.set_default_timeout(8000)
        page.goto(origin, wait_until='load')
        expect(page.locator('canvas.deck')).to_be_visible()
        expect(button(page, 'Settings')).to_be_visible()
        page.wait_for_function('window.__visualReview.suppressed > 2')
        if fixture is not None:
            import_save(page, fixture)
        before = export_save(page)
        assert before['layout'] == 'home-v4'
        assert len(before['restoration']['locked']) == (9 if fixture is None else 6)
        prefix = profile_name + '-' + state
        mobile = options.get('has_touch', False)
        fit = button(page, 'Fit ship')
        fit.click()
        expect(fit).to_have_text('Fit')
        capture(page, output, prefix + '-fit', metadata, state=state, zoom='Fit',
                profile=profile_name, fixture='fresh' if fixture is None else 'real restoration')
        assert_workshop_pick(page, mobile=mobile)

        if not mobile:
            # 900x900 desktop fit is below 1x, with centered projection.
            for scale in (1, 2, 3, 4):
                button(page, 'Zoom in').click()
                expect(fit).to_have_text(str(scale) + '×')
                if scale == 3:
                    continue
                capture(page, output, prefix + '-' + str(scale) + 'x', metadata,
                        state=state, zoom=scale, profile=profile_name)
                assert_workshop_pick(page, scale)
            fit.click()
            expect(fit).to_have_text('Fit')

        # Lighting, grid, hit picking, pan/zoom and screenshots must not change
        # the complete portable simulation snapshot while the interval is frozen.
        page.keyboard.press('t')
        page.keyboard.press('p')
        capture(page, output, prefix + '-dark', metadata, state=state,
                zoom='Fit', profile=profile_name, light='ceiling and torch off')
        page.keyboard.press('g')
        capture(page, output, prefix + '-grid', metadata, state=state,
                zoom='Fit', profile=profile_name, grid=True)
        page.keyboard.press('g')
        page.keyboard.press('p')
        page.keyboard.press('t')

        if not mobile:
            # Expansion ports are actual selectable areas, not draft pixels.
            click_tile(page, 41.5, 3.5)
            expect(page.locator('.popover .heading strong')).to_contain_text('Expansion')
            close(page)

        after = export_save(page)
        differences = [key for key in before if before[key] != after.get(key)]
        assert after == before, ('Renderer/UI-only review changed the frozen snapshot', differences)
        # Work PC opening deliberately requests a computer visit in CrewDirector.
        if not mobile:
            button(page, 'Work PC').click()
            expect(page.locator('.popover .heading strong')).to_have_text('Work PC')
            capture(page, output, prefix + '-work-pc', metadata, state=state,
                    zoom='Fit', profile=profile_name, intentionalMutation='computer visit')
            close(page)
        # Deliberate door operation is separate from the immutability check.
        if not mobile and state == 'restored':
            page.keyboard.press('o')
            cabin = page.locator('.choices.doors button').filter(has_text='Cabin')
            assert cabin.count() == 1
            was_open = cabin.get_attribute('aria-pressed')
            cabin.click()
            expect(cabin).to_have_attribute('aria-pressed', 'false' if was_open == 'true' else 'true')
            close(page)
            capture(page, output, prefix + '-door-toggled', metadata, state=state,
                    zoom='Fit', profile=profile_name, intentionalMutation='cabin door')
            page.keyboard.press('o')
            cabin.click()
            expect(cabin).to_have_attribute('aria-pressed', was_open)
            close(page)
        assert not errors, errors
        print('PASS visual review', prefix, 'frozen full snapshot, real canvas pick and captures')
        # The optional cockpit probe is terminal: if the fixture triggers a Vue
        # render error, keep that evidence rather than using the broken page
        # for subsequent assertions. It never counts as a passed check.
        if not mobile and state == 'restored':
            click_tile(page, 67.5, 13.5)
            page.wait_for_timeout(350)
            heading = page.locator('.popover .heading strong')
            observed = heading.inner_text() if heading.count() else 'No panel opened'
            matched = observed == 'Ellie’s observation seat' and not errors
            path = output / (prefix + '-child-seat-probe.png')
            page.screenshot(path=str(path), animations='disabled')
            metadata.append({
                'name': prefix + '-child-seat-probe', 'image': path.name,
                'sha256': sha256(path), 'profile': profile_name, 'state': state, 'zoom': 'Fit',
                'reviewFinding': {'expected': 'Ellie’s observation seat', 'observed': observed,
                                  'pageErrors': list(errors), 'passed': matched},
            })
            print('CHILD SEAT PROBE', profile_name, observed, 'PASS' if matched else 'REVIEW',
                  'page errors:', errors)

    finally:
        context.close()


def copy_draft_references(output):
    paths = {
        'draft-hull-start.png': 'docs/ship-design/graphics-issue-3/start.png',
        'draft-hull-restored.png': 'docs/ship-design/graphics-issue-3/restored.png',
        'draft-family-01.png': 'docs/characters/assets/family-native-draft-01/preview.png',
        'draft-family-02.png': 'docs/characters/assets/family-native-draft-02/preview-2x.png',
    }
    references = []
    for name, relative in paths.items():
        source = ROOT / relative
        shutil.copyfile(source, output / name)
        references.append({'image': name, 'source': relative, 'sha256': sha256(source),
                           'status': 'draft, not runtime or golden baseline'})
    return references


def main():
    output = ROOT / 'qa-output' / 'visual-review'
    output.mkdir(parents=True, exist_ok=True)
    server = ThreadingHTTPServer(('127.0.0.1', 0),
                                 partial(SimpleHTTPRequestHandler, directory=ROOT / 'dist'))
    worker = Thread(target=server.serve_forever, daemon=True)
    worker.start()
    origin = f'http://127.0.0.1:{server.server_port}'
    metadata = []
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(headless=True)
            # Reuse the existing real restoration acceptance path; no injected stock/actors.
            source = browser.new_context(viewport={'width': 1440, 'height': 900},
                                         accept_downloads=True)
            page = source.new_page()
            BASE['run'](page, origin, output)
            close(page)
            restored = export_save(page)
            source.close()
            fixture = output / 'real-restoration-save.json'
            fixture.write_text(json.dumps(restored, indent=2), encoding='utf-8')
            for profile_name, options in PROFILES:
                review_context(browser, origin, output, profile_name, options, 'fresh', None, metadata)
                review_context(browser, origin, output, profile_name, options, 'restored', restored, metadata)
            references = copy_draft_references(output)
            summary = {
                'sourceCommit': subprocess.check_output(
                    ['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip(),
                'chromium': browser.version,
                'fixture': {'image': fixture.name, 'sha256': sha256(fixture),
                            'provenance': 'real Vue restoration UI, existing acceptance path'},
                'captures': metadata,
                'draftReferences': references,
                'manualReview': [
                    'Check Callum/Ellie feet and depth order near furniture and at each zoom.',
                    'Check cabin door and furniture occlusion, blocked room darkness and restored lighting.',
                    'Check cockpit adult/child seat separation, sealed hatches and workstation art.',
                    'Compare actual renderer against separate draft references; do not approve automatically.',
                    'Check mobile legibility and clipping; no cross-GPU screenshot equality assertion.',
                ],
                'limitations': 'QA freezes simulation interval; visual motion/timing and art remain manual review.',
            }
            (output / 'manifest.json').write_text(json.dumps(summary, indent=2), encoding='utf-8')
            browser.close()
            print('PASS visual review:', len(metadata), 'captures and four separate draft references')
    finally:
        server.shutdown()
        server.server_close()
        worker.join()


if __name__ == '__main__':
    main()
