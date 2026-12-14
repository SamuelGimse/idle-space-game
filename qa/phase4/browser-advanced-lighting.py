"""Verify the real renderer skips pixel readbacks when advanced lighting is disabled."""

import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]
PROBE = """(() => {
  window.lightingProbe = { reads: 0, writes: 0, draws: 0 };
  for (const [method, counter] of [['getImageData', 'reads'], ['putImageData', 'writes'], ['drawImage', 'draws']]) {
    const original = CanvasRenderingContext2D.prototype[method];
    CanvasRenderingContext2D.prototype[method] = function(...args) {
      window.lightingProbe[counter]++;
      return original.apply(this, args);
    };
  }
})();"""
SAMPLE = """() => new Promise(resolve => {
  window.lightingProbe = { reads: 0, writes: 0, draws: 0 };
  let frames = 0;
  function frame() {
    if (++frames < 45) requestAnimationFrame(frame);
    else resolve({...window.lightingProbe});
  }
  requestAnimationFrame(frame);
})"""
BLOCK_STORAGE = """(() => {
  for (const method of ['getItem', 'setItem']) {
    const original = Storage.prototype[method];
    Storage.prototype[method] = function(key, ...args) {
      if (key === 'idle-space-game:advanced-lighting') throw new Error('Storage unavailable');
      return original.call(this, key, ...args);
    };
  }
})();"""


def settings(page):
    page.get_by_role('button', name='Settings', exact=True).click()
    page.get_by_role('button', name='Display', exact=True).click()


def ready(page):
    page.wait_for_function("""() => {
      const canvas = document.querySelector('canvas.deck');
      return canvas && canvas.width === canvas.clientWidth && canvas.height === canvas.clientHeight;
    }""")


def sample(page, enabled):
    stats = page.evaluate(SAMPLE)
    assert stats['draws'] > 0, 'Renderer stopped painting'
    assert (stats['reads'] > 0) if enabled else stats['reads'] == 0, stats
    return stats


def run(browser, origin, output):
    errors, results = [], {}
    context = browser.new_context(viewport={'width': 1440, 'height': 900}, reduced_motion='no-preference')
    context.add_init_script(PROBE)
    page = context.new_page()
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(origin + '/dist/index.html?starter=1')
    expect(page.locator('canvas.deck')).to_be_visible()
    ready(page)
    settings(page)
    on = page.get_by_role('button', name='Advanced lighting: On', exact=True)
    expect(on).to_have_attribute('aria-pressed', 'true')
    results['vue-on'] = sample(page, True)
    page.screenshot(path=output / 'advanced-lighting-on.png')
    effects = page.get_by_role('button', name='Light effects: On', exact=True)
    expect(effects).to_have_attribute('aria-pressed', 'true')
    on.click()
    off = page.get_by_role('button', name='Advanced lighting: Off', exact=True)
    expect(off).to_have_attribute('aria-pressed', 'false')
    expect(effects).to_have_attribute('aria-pressed', 'true')
    results['vue-off'] = sample(page, False)
    page.screenshot(path=output / 'advanced-lighting-off.png')
    # A full reload must use the preference from its first rendered frame.
    page.reload()
    expect(page.locator('canvas.deck')).to_be_visible()
    ready(page)
    settings(page)
    expect(off).to_be_visible()
    results['vue-off-reload'] = sample(page, False)
    page.set_viewport_size({'width': 390, 'height': 844})
    bounds = off.bounding_box()
    assert bounds and bounds['x'] >= 0 and bounds['x'] + bounds['width'] <= 390, bounds
    page.screenshot(path=output / 'advanced-lighting-mobile.png')
    off.click()
    expect(on).to_be_visible()
    results['vue-reenabled'] = sample(page, True)
    on.click()
    # The standalone adapter shares both preference and renderer.
    page.set_viewport_size({'width': 1440, 'height': 900})
    page.goto(origin + '/Idle-Space-Game-Steg-42c.html?starter=1')
    expect(page.locator('#callum-status')).not_to_have_text('Loading', timeout=30000)
    expect(page.locator('#error')).to_be_hidden()
    settings(page)
    expect(page.get_by_role('button', name='Advanced lighting: Off', exact=True)).to_be_visible()
    results['standalone-off'] = sample(page, False)
    page.get_by_role('button', name='Advanced lighting: Off', exact=True).click()
    results['standalone-on'] = sample(page, True)
    page.reload()
    expect(page.locator('#callum-status')).not_to_have_text('Loading', timeout=30000)
    settings(page)
    expect(page.get_by_role('button', name='Advanced lighting: On', exact=True)).to_be_visible()
    assert not errors, errors
    context.close()

    # Blocking only this preference must neither block startup nor the live switch.
    context = browser.new_context(viewport={'width': 1440, 'height': 900}, reduced_motion='no-preference')
    context.add_init_script(PROBE)
    context.add_init_script(BLOCK_STORAGE)
    page = context.new_page()
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(origin + '/dist/index.html?starter=1')
    expect(page.locator('canvas.deck')).to_be_visible()
    ready(page)
    settings(page)
    page.get_by_role('button', name='Advanced lighting: On', exact=True).click()
    results['blocked-storage-off'] = sample(page, False)
    assert not errors, errors
    context.close()
    (output / 'advanced-lighting-results.json').write_text(json.dumps(results, indent=2), encoding='utf-8')
    print('PASS advanced lighting: zero disabled readbacks, continued rendering, live reenable, saved preference, separate effects, standalone and mobile, blocked storage')


def main():
    output = ROOT / 'qa-output'
    output.mkdir(exist_ok=True)
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=ROOT))
    worker = Thread(target=server.serve_forever, daemon=True)
    worker.start()
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch()
            try:
                run(browser, f'http://127.0.0.1:{server.server_port}', output)
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join()


if __name__ == '__main__':
    main()
