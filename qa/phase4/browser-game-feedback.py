"""Exercise the real opt-in reward UI, all 30 auditions, audio, old saves and mobile."""

import json
import re
import subprocess
import time
from argparse import ArgumentParser
from functools import partial
from html import escape
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
JOURNAL = 'idle-space-game-feedback-test:home-checkpoint-v1:42e-meals:phase5-mining:eva:starter-deck-v4'
FORBIDDEN_JOURNAL = JOURNAL.replace('idle-space-game-feedback-test:', 'idle-space-game:')
MAJOR = {5, 6, 7, 8, 9, 10, 11, 13, 14, 15, 17, 20, 22, 23, 24, 25}
MODAL_ICONS = {
    5: 'level', 6: 'level', 7: 'upgrade', 8: 'evolution', 9: 'room',
    10: 'computer', 11: 'material', 13: 'installation', 14: 'installation',
    15: 'research', 17: 'robot', 20: 'expedition', 22: 'salvage',
    23: 'history', 24: 'sample', 25: 'analysis',
}
AUDIO_PROBE = """(() => {
  window.feedbackAudioProbe = { starts: 0, live: 0, maximum: 0 };
  const create = AudioContext.prototype.createOscillator;
  AudioContext.prototype.createOscillator = function(...args) {
    const node = create.apply(this, args);
    const start = node.start;
    node.start = function(...values) {
      const probe = window.feedbackAudioProbe;
      probe.starts++; probe.live++; probe.maximum = Math.max(probe.maximum, probe.live);
      node.addEventListener('ended', () => probe.live--, {once: true});
      return start.apply(this, values);
    };
    return node;
  };
})();"""


def fixture():
    code = """
      import { createStarterHome } from './src/content/home.ts';
      import { CrewSession } from './src/sim/session.ts';
      const session = new CrewSession(createStarterHome());
      session.director.setClock(420);
      session.requestRestoration('storage');
      for (let step = 0; step < 3000 && (session.restorationWeld?.progress ?? 0) < 0.9; step++) session.tick(1 / 30);
      const current = session.snapshot();
      current.crewXp.mechanics = 119.5;
      console.log(JSON.stringify({version: 1, revision: 1, current, previous: null}));
    """
    result = subprocess.run(['node', '--experimental-strip-types', '--input-type=module', '-e', code],
                            cwd=ROOT, check=True, capture_output=True, text=True)
    return json.loads(result.stdout)


def dismiss(page):
    for _ in range(12):
        dialog = page.get_by_role('dialog')
        if not dialog.is_visible():
            return
        dialog.get_by_role('button', name='Continue', exact=True).click()
    raise AssertionError('Reward queue did not drain')


def preview(page, number):
    dismiss(page)
    summary = page.locator('.feedback-showcase > summary')
    if not summary.is_visible():
        page.get_by_role('button', name='Menu', exact=True).click()
    action = page.get_by_role('button', name=re.compile(f'^F{number:02} '))
    if number in (5, 7, 22):
        summary.click()
        action.click()
    else:
        summary.evaluate('(element) => element.click()')
        action.evaluate('(element) => element.click()')


def save(page):
    dismiss(page)
    if not page.get_by_role('button', name='Settings', exact=True).is_visible():
        page.get_by_role('button', name='Menu', exact=True).click()
    page.get_by_role('button', name='Settings', exact=True).click()
    if page.get_by_role('button', name='Game', exact=True).is_visible():
        page.get_by_role('button', name='Game', exact=True).click()
    else:
        page.locator('summary').filter(has_text='Local saves').click()
    page.get_by_role('button', name='Save', exact=True).click()
    expect(page.get_by_text('Game saved locally', exact=True)).to_be_visible()
    record = page.evaluate('(key) => JSON.parse(localStorage.getItem(key))', JOURNAL)
    page.get_by_role('button', name='Close panel', exact=True).click()
    return record


def check_icon(page, number):
    dialog = page.get_by_role('dialog')
    icon = dialog.locator('.emblem > svg.feedback-icon')
    expect(icon).to_have_class(re.compile(r'\bdesign-' + MODAL_ICONS[number] + r'\b'))
    expect(icon).to_have_attribute('aria-hidden', 'true')
    expect(icon.locator('path')).not_to_have_count(0)
    assert not icon.locator('text, image').count()
    rect = icon.bounding_box()
    size = page.viewport_size
    # Compact horizontal headers retain the pixel artwork at 48px or larger.
    assert rect and rect['width'] >= 48 and rect['height'] >= 48, rect
    assert rect['y'] >= 0 and rect['y'] + rect['height'] <= size['height'], rect
    assert rect['x'] >= 0 and rect['x'] + rect['width'] <= size['width'], rect
    expect(dialog.get_by_role('button', name='Continue', exact=True)).to_be_visible()
    expect(dialog.locator('.result-heading > svg.feedback-icon')).not_to_have_count(0)


def icon_gallery(browser, page, output):
    styles = page.locator('style').all_text_contents()
    entries = page.locator('.preview-list button').evaluate_all("""buttons => buttons.map(button => ({
        label: button.textContent.trim(),
        design: [...button.querySelector('svg').classList].find(value => value.startsWith('design-')),
        svg: button.querySelector('svg').outerHTML,
    }))""")
    distinct = {item['design']: item for item in entries}
    assert len(distinct) == 28, distinct.keys()
    cards = ''.join('<article>' + item['svg'] + '<p>' + escape(item['label']) + '</p></article>'
                    for item in distinct.values())
    gallery = browser.new_page(viewport={'width': 1180, 'height': 880}, device_scale_factor=1)
    gallery.set_content('<html><head><style>' + '\n'.join(styles) + """
        body {margin: 28px; background: #0e171e; color: #dce8e2; font: 13px monospace;}
        h1 {margin: 0 0 8px; font: 22px monospace; color: #f1d49b;}
        .intro {color: #9cbbb9; margin-bottom: 24px;}
        .sheet {display: grid; grid-template-columns: repeat(7, 1fr); gap: 12px;}
        .sheet article {display: grid; justify-items: center; align-content: start; gap: 8px;
            padding: 14px 7px 10px; border: 1px solid #344953; border-radius: 6px; background: #17252c;}
        .sheet svg.feedback-icon {width: 96px; height: 96px;}
        .sheet p {margin: 0; min-height: 34px; text-align: center; font-size: 11px; line-height: 1.5;}
        </style></head><body><h1>EXPEDITION EMBLEMS</h1>
        <p class="intro">28 original icons · levels, salvage, research and life aboard</p>
        <main class="sheet">""" + cards + '</main></body></html>')
    gallery.screenshot(path=output / 'icon-sheet.png', full_page=True)
    gallery.close()


def icon_mobile_checks(browser, url, output):
    for width, height in [(320, 568), (390, 844), (844, 390)]:
        context = browser.new_context(viewport={'width': width, 'height': height},
                                      has_touch=True, reduced_motion='reduce')
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.clock.install(time=0)
        page.clock.pause_at(0)
        page.goto(url)
        expect(page.locator('canvas.deck')).to_be_visible()
        for number in sorted(MAJOR):
            preview(page, number)
            check_icon(page, number)
            dialog = page.get_by_role('dialog')
            assert dialog.evaluate('(element) => element.scrollWidth <= element.clientWidth')
            if number in (5, 8, 22):
                page.screenshot(path=output / f'icon-F{number:02}-{width}x{height}.png')
            page.keyboard.press('Escape')
            expect(dialog).not_to_be_visible()
        assert not errors, errors
        context.close()
        print(f'PASS reward icons {width}x{height}', flush=True)


def run(browser, url, output, icons_only=False):
    report = {}
    context = browser.new_context(viewport={'width': 1440, 'height': 900})
    context.add_init_script(AUDIO_PROBE)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install(time=0)
    page.clock.pause_at(0)
    page.goto(url)
    expect(page.locator('canvas.deck')).to_be_visible()
    expect(page.locator('.feedback-showcase')).to_have_count(1)
    expect(page.locator('canvas.deck')).to_have_attribute('data-renderer', re.compile('canvas2d|webgl2'))
    page.clock.run_for(500)
    initial = save(page)['current']
    for number in range(1, 31):
        preview(page, number)
        dialog = page.get_by_role('dialog')
        if number in MAJOR:
            expect(dialog).to_be_visible()
            expect(dialog).to_contain_text('Preview only')
            if number in (7, 8):
                expect(dialog.locator('.confetti i')).to_have_count(32 if number == 8 else 16)
            expect(dialog.get_by_role('button', name='Continue', exact=True)).to_be_focused()
            if number == 22:
                expect(dialog.locator('.find-details')).to_have_count(0)
                dialog.get_by_role('button', name='Reveal recovered find').click()
                expect(dialog.locator('.find-details')).to_be_visible()
                dialog.get_by_role('button', name='Continue', exact=True).focus()
            if icons_only:
                # Finish the existing entry animation without advancing the simulation.
                dialog.locator('.emblem').evaluate('(element) => element.getAnimations().forEach(animation => animation.finish())')
                check_icon(page, number)
            if number in (5, 7, 22):
                page.keyboard.press('Tab')
                assert dialog.evaluate('(element) => element.contains(document.activeElement)')
            if number in (5, 7, 22):
                page.screenshot(path=output / f'desktop-F{number:02}.png')
            if number in (5, 7, 22):
                page.keyboard.press('Escape')
            else:
                dialog.get_by_role('button', name='Continue', exact=True).evaluate('(element) => element.click()')
            expect(dialog).not_to_be_visible()
        else:
            expect(dialog).not_to_be_visible()
    after = save(page)['current']
    assert after == initial, 'Auditions changed a saved game'
    print('all 30 auditions passed', flush=True)
    report['allThirtyAuditions'] = 'passed; no changes to saved state'

    if icons_only:
        icon_gallery(browser, page, output)
        assert not errors, errors
        context.close()
        icon_mobile_checks(browser, url, output)
        print('PASS all 28 icon designs, every modal, focus/Escape and read-only previews', flush=True)
        return

    if not page.get_by_role('button', name='Settings', exact=True).is_visible():
        page.get_by_role('button', name='Menu', exact=True).click()
    page.get_by_role('button', name='Settings', exact=True).click()
    if page.get_by_role('button', name='Display', exact=True).is_visible():
        page.get_by_role('button', name='Display', exact=True).click()
    page.get_by_role('button', name='Sound: Off', exact=True).click()
    page.get_by_role('button', name='Close panel', exact=True).click()
    page.clock.run_for(100)
    for number in (1, 2, 3, 5, 7, 22):
        before = page.evaluate('feedbackAudioProbe.starts')
        preview(page, number)
        page.clock.run_for(650)
        assert page.evaluate('feedbackAudioProbe.starts') > before, f'No synthesized cue for F{number:02}'
        if number == 22:
            page.evaluate("Object.defineProperty(document, 'hidden', {configurable: true, value: true}); document.dispatchEvent(new Event('visibilitychange'));")
            page.clock.run_for(100)
            expect(page.get_by_role('dialog')).to_be_visible()
            page.evaluate("Object.defineProperty(document, 'hidden', {configurable: true, value: false}); document.dispatchEvent(new Event('visibilitychange'));")
            page.clock.run_for(100)
            expect(page.get_by_role('dialog')).to_be_visible()
        dismiss(page)
        time.sleep(0.65)
    if not page.get_by_role('button', name='Settings', exact=True).is_visible():
        page.get_by_role('button', name='Menu', exact=True).click()
    page.get_by_role('button', name='Settings', exact=True).click()
    if page.get_by_role('button', name='Display', exact=True).is_visible():
        page.get_by_role('button', name='Display', exact=True).click()
    page.get_by_role('button', name='Sound: On', exact=True).click()
    page.get_by_role('button', name='Close panel', exact=True).click()
    page.clock.run_for(500)
    before = page.evaluate('feedbackAudioProbe.starts')
    preview(page, 1)
    page.clock.run_for(500)
    assert page.evaluate('feedbackAudioProbe.starts') == before
    assert page.evaluate('feedbackAudioProbe.live') == 0
    report['audio'] = page.evaluate('feedbackAudioProbe')

    assert not errors, errors
    context.close()
    context = browser.new_context(viewport={'width': 390, 'height': 844}, reduced_motion='reduce')
    page = context.new_page()
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install(time=0)
    page.clock.pause_at(0)
    page.goto(url)
    expect(page.locator('canvas.deck')).to_have_attribute('data-renderer', re.compile('canvas2d|webgl2'))
    page.clock.run_for(500)
    preview(page, 22)
    dialog = page.get_by_role('dialog')
    expect(dialog).to_be_visible()
    bounds = dialog.bounding_box()
    assert bounds['x'] >= 0 and bounds['x'] + bounds['width'] <= 391
    assert dialog.evaluate('(element) => element.scrollWidth <= element.clientWidth')
    expect(dialog.locator('.confetti')).to_have_count(0)
    page.screenshot(path=output / 'mobile-salvage.png')
    dismiss(page)
    preview(page, 5)
    expect(page.get_by_role('dialog').locator('.confetti')).to_have_count(0)
    page.screenshot(path=output / 'mobile-level.png')
    dismiss(page)
    print('audio and mobile passed', flush=True)
    report['mobileReducedMotion'] = 'passed'
    assert not errors, errors
    context.close()

    context = browser.new_context(viewport={'width': 1280, 'height': 900})
    seeded = fixture()
    context.add_init_script(f'if (!localStorage.getItem({json.dumps(JOURNAL)})) localStorage.setItem({json.dumps(JOURNAL)}, {json.dumps(json.dumps(seeded))});')
    page = context.new_page()
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.clock.install(time=0)
    page.clock.pause_at(0)
    page.goto(url)
    expect(page.locator('canvas.deck')).to_be_visible()
    expect(page.locator('canvas.deck')).to_have_attribute('data-renderer', re.compile('canvas2d|webgl2'))
    page.clock.run_for(50)
    expect(page.get_by_role('dialog')).not_to_be_visible()
    titles = []
    completed = False
    for _ in range(8):
        page.clock.run_for(1000)
        dialog = page.get_by_role('dialog')
        if dialog.is_visible():
            titles.extend(dialog.locator('h2, h3').all_text_contents())
            dismiss(page)
        record = page.evaluate('(key) => JSON.parse(localStorage.getItem(key))', JOURNAL)
        if record and 'storage' not in record['current']['restoration']['locked']:
            completed = True
            break
        time.sleep(0.01)
    assert completed, 'Cargo restoration did not physically finish'
    assert 'Level up!' in titles, titles
    assert 'Room restored' in titles, titles
    final = save(page)
    assert final['current']['crewXp']['mechanics'] >= 120
    assert not page.evaluate('(key) => localStorage.getItem(key)', FORBIDDEN_JOURNAL)
    context.clear_cookies()
    print('physical progression complete', flush=True)
    page.reload()
    expect(page.locator('canvas.deck')).to_be_visible()
    expect(page.get_by_role('dialog')).not_to_be_visible()
    restored = save(page)
    assert restored['current']['crewXp']['mechanics'] >= 120
    assert 'storage' not in restored['current']['restoration']['locked']
    report['physicalProgressAndOldSave'] = {'titles': titles, 'mechanicsXP': final['current']['crewXp']['mechanics']}
    assert not errors, errors
    context.close()
    context = browser.new_context(viewport={'width': 1280, 'height': 900})
    context.add_init_script(f'localStorage.setItem({json.dumps(JOURNAL)}, {json.dumps(json.dumps(seeded))});')
    page = context.new_page()
    page.clock.install(time=0)
    page.clock.pause_at(0)
    page.goto(url)
    expect(page.locator('canvas.deck')).to_have_attribute('data-renderer', re.compile('canvas2d|webgl2'))
    expect(page.get_by_role('dialog')).not_to_be_visible()
    page.clock.fast_forward(10000)
    page.clock.run_for(150)
    expect(page.get_by_role('dialog')).not_to_be_visible()
    caught_up = save(page)
    assert 'storage' not in caught_up['current']['restoration']['locked']
    assert caught_up['current']['crewXp']['mechanics'] >= 120
    context.close()
    report['catchup'] = 'progress preserved without old one-shot modals'
    (output / 'report.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps(report))


def main():
    global JOURNAL, FORBIDDEN_JOURNAL
    parser = ArgumentParser()
    parser.add_argument('--url')
    parser.add_argument('--live-saves', action='store_true')
    parser.add_argument('--artifact', default='dist/index.html')
    parser.add_argument('--output', default='qa-output/game-feedback')
    parser.add_argument('--icons-only', action='store_true')
    parser.add_argument('--renderer', choices=['auto', 'canvas2d'])
    args = parser.parse_args()
    if args.live_saves:
        JOURNAL, FORBIDDEN_JOURNAL = FORBIDDEN_JOURNAL, JOURNAL
    output = ROOT / args.output
    output.mkdir(parents=True, exist_ok=True)
    server = None
    url = args.url
    if not url:
        server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=ROOT))
        Thread(target=server.serve_forever, daemon=True).start()
        preview_query = '' if args.live_saves else '&feedbackPreview=1'
        renderer = args.renderer or ('canvas2d' if args.icons_only else 'auto')
        url = f'http://127.0.0.1:{server.server_port}/{args.artifact}?starter=1{preview_query}&renderer={renderer}'
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch()
            run(browser, url, output, args.icons_only)
            browser.close()
    finally:
        if server:
            server.shutdown()


if __name__ == '__main__':
    main()
