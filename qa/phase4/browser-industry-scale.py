"""Measure actual rendering of the declared, seeded 48-room factory fixture."""

import json
import runpy
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from time import perf_counter

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]
BASE = runpy.run_path(str(Path(__file__).with_name('browser-restoration.py')))
button, close = BASE['button'], BASE['close']
import_save, export_save = BASE['import_save'], BASE['export_save']


def frames(page):
    return page.evaluate("""() => new Promise(resolve => {
      const samples = []; let previous; let warmup = 30;
      function frame(now) {
        if (previous !== undefined && warmup-- <= 0) samples.push(now - previous);
        previous = now;
        if (samples.length < 180) requestAnimationFrame(frame);
        else {
          samples.sort((a,b) => a-b);
          resolve({ frames: samples.length, p50Ms: samples[90], p95Ms: samples[171], maxMs: samples[179] });
        }
      }
      requestAnimationFrame(frame);
    })""")


def run(context, origin, output):
    page = context.new_page()
    errors = []
    def error_seen(error):
        errors.append(str(error))
        print('PAGE ERROR: ' + str(error), flush=True)
    page.on('pageerror', error_seen)
    started = perf_counter()
    page.goto(origin + '/?starter=1&debug=1', wait_until='load')
    expect(page.locator('canvas.deck')).to_be_visible()
    report = {'coldLoadMs': round((perf_counter() - started) * 1000)}
    print('Loaded browser', flush=True)
    fixture = json.loads((output / 'industry-scale-fixture.json').read_text())
    started = perf_counter()
    import_save(page, fixture)
    button(page, 'Fit ship').click()
    button(page, 'Close menu').click()
    report['importMs'] = round((perf_counter() - started) * 1000)
    print('Imported factory', flush=True)
    report['desktopFit'] = frames(page)
    print('Desktop fit: ' + json.dumps(report['desktopFit']), flush=True)
    page.screenshot(path=output / 'industry-scale-desktop.png')
    for _ in range(3):
        button(page, 'Zoom in').click()
    button(page, 'Close menu').click()
    report['desktopDetail'] = frames(page)
    print('Desktop detail: ' + json.dumps(report['desktopDetail']), flush=True)
    page.screenshot(path=output / 'industry-scale-detail.png')
    saved = export_save(page)
    assert len(saved['industryRobots']) == 5
    assert len(saved['industry']['machines']) >= 50
    import_save(page, saved)
    page.set_viewport_size({'width': 390, 'height': 844})
    button(page, 'Fit ship').click()
    button(page, 'Close menu').click()
    report['mobileFit'] = frames(page)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    button(page, 'Work PC').tap()
    button(page, 'Industry').tap()
    button(page, 'Machines').tap()
    panel = page.get_by_role('region', name='Industry and research')
    expect(panel).to_be_visible()
    report['mobileCatalogue'] = frames(page)
    bounds = panel.bounding_box()
    assert bounds and bounds['x'] >= 0 and bounds['x'] + bounds['width'] <= 391, bounds
    page.screenshot(path=output / 'industry-scale-mobile.png')
    assert not errors, errors
    report['fixture'] = {'rooms': 48, 'robots': 5, 'machines': len(saved['industry']['machines'])}
    report['scope'] = 'Headless Chromium on this host; synthetic factory, not physical mobile hardware or fresh balance'
    (output / 'industry-render-report.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
    print(json.dumps(report, indent=2))


def main():
    output = ROOT / 'qa-output'
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=ROOT / 'dist'))
    worker = Thread(target=server.serve_forever, daemon=True)
    worker.start()
    try:
        with TemporaryDirectory() as profile, sync_playwright() as playwright:
            context = playwright.chromium.launch_persistent_context(
                profile, headless=True, has_touch=True, accept_downloads=True,
                viewport={'width': 1440, 'height': 900},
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
