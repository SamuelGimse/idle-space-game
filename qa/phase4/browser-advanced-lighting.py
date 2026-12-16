"""Verify the real renderer skips pixel readbacks when advanced lighting is disabled."""

import json
from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]
PROBE = """(() => {
  window.lightingProbe = { reads: 0, writes: 0, draws: 0, gpuDraws: 0, lightingDraws: 0 };
  for (const [method, counter] of [['getImageData', 'reads'], ['putImageData', 'writes'], ['drawImage', 'draws']]) {
    const original = CanvasRenderingContext2D.prototype[method];
    CanvasRenderingContext2D.prototype[method] = function(...args) {
      window.lightingProbe[counter]++;
      return original.apply(this, args);
    };
  }
  const shaders = new WeakSet(), programs = new WeakSet(), active = new WeakMap();
  const source = WebGL2RenderingContext.prototype.shaderSource;
  WebGL2RenderingContext.prototype.shaderSource = function(shader, text) {
    if (text.includes('uniform sampler2D steady')) shaders.add(shader);
    return source.call(this, shader, text);
  };
  const attach = WebGL2RenderingContext.prototype.attachShader;
  WebGL2RenderingContext.prototype.attachShader = function(program, shader) {
    if (shaders.has(shader)) programs.add(program);
    return attach.call(this, program, shader);
  };
  const use = WebGL2RenderingContext.prototype.useProgram;
  WebGL2RenderingContext.prototype.useProgram = function(program) {
    active.set(this, programs.has(program));
    return use.call(this, program);
  };
  const draw = WebGL2RenderingContext.prototype.drawArrays;
  WebGL2RenderingContext.prototype.drawArrays = function(...args) {
    if (this.canvas.matches('canvas.deck')) {
      window.lightingProbe.gpuDraws++;
      if (active.get(this)) window.lightingProbe.lightingDraws++;
    }
    return draw.apply(this, args);
  };
})();"""
SAMPLE = """() => new Promise(resolve => {
  window.lightingProbe = { reads: 0, writes: 0, draws: 0, gpuDraws: 0, lightingDraws: 0 };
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
    quick = page.get_by_role('navigation', name='Quick controls')
    if quick.is_visible():
        quick.get_by_role('button', name='Menu', exact=True).click()
    page.get_by_role('button', name='Settings', exact=True).click()
    display = page.get_by_role('button', name='Display', exact=True)
    if display.is_visible():
        display.click()
    else:
        page.get_by_text('Graphics', exact=True).click()


def ready(page):
    expect(page.locator('canvas.deck')).to_be_visible(timeout=30000)
    page.wait_for_function("""() => {
      const canvas = document.querySelector('canvas.deck');
      return canvas && canvas.width === canvas.clientWidth && canvas.height === canvas.clientHeight;
    }""")


def sample(page, enabled, gpu=False):
    stats = page.evaluate(SAMPLE)
    assert stats['draws'] + stats['gpuDraws'] > 0, 'Renderer stopped painting'
    if gpu:
        assert stats['gpuDraws'] > 0 and stats['reads'] == 0, stats
        assert (stats['lightingDraws'] > 0) if enabled else stats['lightingDraws'] == 0, stats
    else:
        assert (stats['reads'] > 0) if enabled else stats['reads'] == 0, stats
    return stats


def run(browser, origin, output, entry):
    errors, results = [], {}
    context = browser.new_context(viewport={'width': 1440, 'height': 900}, reduced_motion='no-preference')
    context.set_default_navigation_timeout(60000)
    context.add_init_script(PROBE)
    page = context.new_page()
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(origin + '/' + entry + '?starter=1&renderer=canvas2d')
    expect(page.locator('canvas.deck')).to_be_visible(timeout=30000)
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
    expect(page.locator('canvas.deck')).to_be_visible(timeout=30000)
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

    context = browser.new_context(viewport={'width': 1440, 'height': 900})
    context.set_default_navigation_timeout(60000)
    context.add_init_script(PROBE)
    page = context.new_page()
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(origin + '/' + entry + '?starter=1&renderer=webgl2')
    ready(page)
    expect(page.locator('canvas.deck')).to_have_attribute('data-renderer', 'webgl2')
    page.wait_for_function('window.lightingProbe.lightingDraws > 0')
    settings(page)
    results['webgl-on'] = sample(page, True, gpu=True)
    page.get_by_role('button', name='Advanced lighting: On', exact=True).click()
    results['webgl-off'] = sample(page, False, gpu=True)
    page.reload()
    ready(page)
    settings(page)
    expect(page.get_by_role('button', name='Advanced lighting: Off', exact=True)).to_be_visible()
    results['webgl-off-reload'] = sample(page, False, gpu=True)
    page.get_by_role('button', name='Advanced lighting: Off', exact=True).click()
    results['webgl-reenabled'] = sample(page, True, gpu=True)
    assert not errors, errors
    context.close()

    # Blocking only this preference must neither block startup nor the live switch.
    context = browser.new_context(viewport={'width': 1440, 'height': 900}, reduced_motion='no-preference')
    context.set_default_navigation_timeout(60000)
    context.add_init_script(PROBE)
    context.add_init_script(BLOCK_STORAGE)
    page = context.new_page()
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(origin + '/' + entry + '?starter=1&renderer=canvas2d')
    expect(page.locator('canvas.deck')).to_be_visible()
    ready(page)
    settings(page)
    page.get_by_role('button', name='Advanced lighting: On', exact=True).click()
    results['blocked-storage-off'] = sample(page, False)
    assert not errors, errors
    context.close()
    (output / 'advanced-lighting-results.json').write_text(json.dumps(results, indent=2), encoding='utf-8')
    print('PASS advanced lighting: Canvas pixel pass and WebGL lighting shader disabled independently, continued rendering, live reenable, saved preference, separate effects, standalone and mobile, blocked storage')


def main():
    parser = ArgumentParser()
    parser.add_argument('--entry', default='dist/index.html')
    parser.add_argument('--angle', choices=['swiftshader', 'd3d11'], default='swiftshader')
    args = parser.parse_args()
    output = ROOT / 'qa-output'
    output.mkdir(exist_ok=True)
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=ROOT))
    worker = Thread(target=server.serve_forever, daemon=True)
    worker.start()
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(args=['--use-angle=' + args.angle] +
                (['--enable-unsafe-swiftshader'] if args.angle == 'swiftshader' else []))
            try:
                run(browser, f'http://127.0.0.1:{server.server_port}', output, args.entry)
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join()


if __name__ == '__main__':
    main()
