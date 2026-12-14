"""Exercise Ellie's free-time games in the built compact deck and capture the real canvas."""

import runpy
from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from playwright.sync_api import expect, sync_playwright


HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
VUE = runpy.run_path(str(HERE / 'browser-vue.py'))
STARTER = runpy.run_path(str(HERE / 'browser-starter-progression.py'))
MEALS = runpy.run_path(str(HERE / 'browser-meals.py'))
GAMES = {
    'Kicking a football': 'football',
    'Drawing with crayons': 'draw',
    'Singing a little song': 'sing',
    'Dancing': 'dance',
    'Running in circles': 'run-circle',
    'Flying a paper plane': 'paper-plane',
    'Jumping on her bunk': 'jump-bunk',
    'Pretending to fly': 'fly',
    'Blowing bubbles': 'bubbles',
    'Having tea with her teddy': 'teddy-tea',
    'Playing hopscotch': 'hopscotch',
}


def capture(page, output, name, anchor):
    box = page.locator('canvas.deck').bounding_box()
    assert box is not None
    scale = min(box['width'] / 656, box['height'] / 544, 4)
    left = box['x'] + (box['width'] - 656 * scale) / 2
    top = box['y'] + (box['height'] - 544 * scale) / 2
    page.clock.run_for(100)
    page.screenshot(path=str(output / f'{name}.png'), clip={
        'x': left + (88 + anchor['x'] * 16 - 25) * scale,
        'y': top + (48 + anchor['y'] * 16 - 29) * scale,
        'width': 86 * scale,
        'height': 83 * scale,
    }, animations='disabled')


def run(context, origin, output):
    errors = []
    VUE['pause_clock'](context, VUE['DAY_ONE'])
    page = VUE['open_game'](context, origin, errors, '/?starter=1&debug=1')
    page.clock.run_for(100)
    VUE['button'](page, 'Fit ship').click()
    first = STARTER['export_save'](page)
    assert 'play' not in first['ellie']
    status = page.locator('.person.ellie small')
    seen = set()
    for _ in range(390):
        label = status.inner_text()
        name = GAMES.get(label)
        if name and name not in seen:
            baseline = STARTER['export_save'](page)
            play = baseline['ellie']['play']
            assert play['id'] == name and play['elapsed'] is not None, (label, play)
            anchor = play['origin']
            # A midpoint frame shows the pitch, notes and visible lift at normal zoom.
            page.clock.run_for(350)
            capture(page, output, name, anchor)
            if name == 'fly':
                MEALS['import_save'](page, baseline)
                page.clock.run_for(100)
                expect(status).to_have_text(label)
                after = STARTER['export_save'](page)['ellie']['play']
                assert after['id'] == name and after['elapsed'] >= play['elapsed'], after
            seen.add(name)
            if len(seen) == len(GAMES):
                break
        page.clock.fast_forward(1600)
    assert seen == set(GAMES.values()), set(GAMES.values()) - seen

    VUE['button'](page, 'Settings').click()
    STARTER['control'](page, 'Test controls').click()
    STARTER['control'](page, '00:00 Sleep').click()
    STARTER['close'](page)
    MEALS['advance_until'](page, lambda: status.inner_text() == 'Sleeping until 07:00')
    sleeping = STARTER['export_save'](page)
    assert sleeping['ellie']['goalId'] == 'bunk' and 'play' not in sleeping['ellie']
    assert sleeping['food']['meals']['consumed']['ellie'] > 0
    capture(page, output, 'asleep', sleeping['ellie']['travel']['position'])
    assert not errors, errors
    print('PASS compact Vue: 11 autonomous canvas activities, mid-flight save/load, meals and bedtime')


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=ROOT / 'qa-output' / 'ellie-play')
    output = parser.parse_args().output.resolve()
    output.mkdir(parents=True, exist_ok=True)
    handler = partial(SimpleHTTPRequestHandler, directory=ROOT / 'dist')
    server = ThreadingHTTPServer(('127.0.0.1', 0), handler)
    worker = Thread(target=server.serve_forever, daemon=True)
    worker.start()
    try:
        with TemporaryDirectory() as profile, sync_playwright() as playwright:
            context = playwright.chromium.launch_persistent_context(
                profile, headless=True, accept_downloads=True, viewport={'width': 1920, 'height': 1200},
            )
            try:
                run(context, f'http://127.0.0.1:{server.server_port}', output)
            finally:
                context.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join()


if __name__ == '__main__':
    main()
