"""Verify the exact compact publication's automatic WebGL2 selection and Canvas fallback."""

import json
from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]
PROBE = """(() => {
    const probe = window.gpuReleaseProbe = {
        requests: 0, draws: 0, composites: 0, canvasSkies: 0, readbacks: 0, context: null,
    };
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(kind, ...args) {
        if (kind === 'webgl2') {
            probe.requests++;
            if (UNSUPPORTED) return null;
        }
        const context = original.call(this, kind, ...args);
        if (kind === 'webgl2' && context) probe.context = context;
        return context;
    };
    const draw = WebGL2RenderingContext.prototype.drawArrays;
    WebGL2RenderingContext.prototype.drawArrays = function(...args) {
        probe.draws++;
        return draw.apply(this, args);
    };
    const image = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function(...args) {
        if (this.canvas.matches('canvas.deck') && args[0] === probe.context?.canvas)
            probe.composites++;
        return image.apply(this, args);
    };
    const fill = CanvasRenderingContext2D.prototype.fillRect;
    CanvasRenderingContext2D.prototype.fillRect = function(x, y, width, height) {
        if (this.canvas.matches('canvas.deck, canvas.gpu-fallback') && x === 0 && y === 0 &&
            width === this.canvas.width && height === this.canvas.height) probe.canvasSkies++;
        return fill.call(this, x, y, width, height);
    };
    const read = CanvasRenderingContext2D.prototype.getImageData;
    CanvasRenderingContext2D.prototype.getImageData = function(...args) {
        probe.readbacks++;
        return read.apply(this, args);
    };
})();"""


def run(browser, url, output, scope='sky'):
    output.mkdir(parents=True, exist_ok=True)
    report = {}
    for mode in ['auto', 'canvas', 'unavailable']:
        context = browser.new_context(viewport={'width': 1440, 'height': 900})
        context.add_init_script(PROBE.replace('UNSUPPORTED', 'true' if mode == 'unavailable' else 'false'))
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        parts = urlsplit(url)
        query = dict(parse_qsl(parts.query))
        query['release-probe'] = mode
        if mode == 'canvas':
            query['renderer'] = 'canvas2d'
        else:
            query.pop('renderer', None)
        page.goto(urlunsplit(parts._replace(query=urlencode(query), fragment='gpu-release-probe')))
        expect(page.locator('canvas.deck')).to_be_visible()
        if mode == 'auto':
            if scope == 'scene':
                page.wait_for_function('window.gpuReleaseProbe.draws > 0 && window.gpuReleaseProbe.context?.canvas.matches("canvas.deck")')
                expect(page.locator('canvas.deck')).to_have_attribute('data-renderer', 'webgl2')
                page.wait_for_timeout(400)
            else:
                page.wait_for_function('window.gpuReleaseProbe.draws > 0 && window.gpuReleaseProbe.composites > 0')
        else:
            page.wait_for_function('window.gpuReleaseProbe.canvasSkies > 0')
        selected = page.evaluate("new URL(location.href).searchParams.get('renderer')")
        assert selected == ('canvas2d' if mode == 'canvas' else 'auto'), page.url
        assert page.evaluate('location.hash') == '#gpu-release-probe'
        state = page.evaluate("""() => {
            const {requests, draws, composites, canvasSkies, readbacks, context} = window.gpuReleaseProbe;
            return {requests, draws, composites, canvasSkies, readbacks, directScene: context?.canvas.matches('canvas.deck') ?? false};
        }""")
        if mode == 'auto':
            assert state['draws'] > 0, state
            if scope == 'scene':
                assert state['directScene'] and state['composites'] == state['readbacks'] == 0, state
            else:
                assert state['composites'] > 0, state
            page.set_viewport_size({'width': 390, 'height': 844})
            page.wait_for_function("""() => {
                const c = document.querySelector('canvas.deck');
                return c.width === c.clientWidth && c.height === c.clientHeight;
            }""")
            page.wait_for_function('(before) => window.gpuReleaseProbe.draws > before', arg=state['draws'])
            page.evaluate("window.gpuReleaseProbe.context.getExtension('WEBGL_lose_context').loseContext()")
            page.wait_for_function('window.gpuReleaseProbe.canvasSkies > 0')
            before = page.evaluate('window.gpuReleaseProbe.draws')
            painted = page.evaluate('window.gpuReleaseProbe.canvasSkies')
            page.wait_for_function('(before) => window.gpuReleaseProbe.canvasSkies > before + 2', arg=painted)
            assert page.evaluate('window.gpuReleaseProbe.draws') == before
            state['contextLossFallback'] = True
        else:
            assert state['draws'] == state['composites'] == 0, state
            assert state['canvasSkies'] > 0, state
            assert state['requests'] == (0 if mode == 'canvas' else 1), state
        page.screenshot(path=str(output / ('gpu-release-' + mode + '.png')))
        assert not errors, errors
        report[mode] = state
        context.close()
    (output / 'gpu-release-report.json').write_text(json.dumps(report, indent=2))
    print(json.dumps(report, indent=2), flush=True)
    print('PASS exact compact GPU release: automatic selection, drawing, resize, explicit Canvas, unavailable WebGL and context loss', flush=True)


def main():
    parser = ArgumentParser()
    parser.add_argument('--root', type=Path, default=ROOT / 'dist')
    parser.add_argument('--url')
    parser.add_argument('--output', type=Path, default=ROOT / 'qa-output/gpu-release')
    parser.add_argument('--scope', choices=['sky', 'scene'], default='sky')
    parser.add_argument('--angle', choices=['swiftshader', 'd3d11'], default='swiftshader')
    args = parser.parse_args()
    server = None
    if args.url:
        url = args.url
    else:
        server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=args.root))
        worker = Thread(target=server.serve_forever, daemon=True)
        worker.start()
        url = f'http://127.0.0.1:{server.server_port}/'
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(args=['--use-angle=' + args.angle] + (['--enable-unsafe-swiftshader'] if args.angle == 'swiftshader' else []))
            try:
                run(browser, url, args.output, args.scope)
            finally:
                browser.close()
    finally:
        if server:
            server.shutdown()
            server.server_close()
            worker.join()


if __name__ == '__main__':
    main()
