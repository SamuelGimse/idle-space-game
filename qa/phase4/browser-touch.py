"""Exercise native Chromium touch input against the built Vue camera."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]


def run(context, origin, output):
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(origin, wait_until='load')
    canvas = page.locator('canvas.deck')
    fit = page.get_by_role('button', name='Fit ship', exact=True)
    expect(canvas).to_be_visible()
    expect(fit).to_have_text('Fit')
    # Persistence opens asynchronously after Vue inserts the canvas. Its default
    # 300x150 buffer can be visible before startScene installs the input handlers.
    page.wait_for_function("""() => {
        const canvas = document.querySelector('canvas.deck');
        return canvas && canvas.width === canvas.clientWidth && canvas.height === canvas.clientHeight;
    }""")
    box = canvas.bounding_box()
    assert box is not None
    x = box['x'] + box['width'] / 2
    y = box['y'] + box['height'] / 2
    cdp = context.new_cdp_session(page)

    def fingers(event, points):
        cdp.send('Input.dispatchTouchEvent', {
            'type': event,
            'touchPoints': [
                {'x': px, 'y': py, 'id': identifier}
                for identifier, px, py in points
            ],
        })

    fingers('touchStart', [(1, x - 50, y)])
    fingers('touchStart', [(1, x - 50, y), (2, x + 50, y)])
    fingers('touchMove', [(1, x - 90, y), (2, x + 90, y)])
    fingers('touchEnd', [])
    expect(fit).not_to_have_text('Fit')
    expect(page.locator('.popover')).to_have_count(0)
    page.screenshot(path=str(output / 'vue-touch-zoom.png'))

    fingers('touchStart', [(1, x - 90, y)])
    fingers('touchStart', [(1, x - 90, y), (2, x + 90, y)])
    fingers('touchMove', [(1, x - 40, y), (2, x + 40, y)])
    fingers('touchEnd', [])
    expect(fit).to_have_text('Fit')

    # Verify that ordinary touch selection still works after a pinch.
    fit.tap()
    box = canvas.bounding_box()
    assert box is not None
    scale = min(box['width'] / 1240, box['height'] / 480, 4)
    left = box['x'] + (box['width'] - 1240 * scale) / 2
    top = box['y'] + (box['height'] - 480 * scale) / 2
    page.touchscreen.tap(left + (88 + 9.5 * 16) * scale, top + (48 + 7.5 * 16) * scale)
    expect(page.locator('.popover .heading strong')).to_have_text('Cargo hold')
    expect(page.get_by_role('button', name='Restore Room', exact=True)).to_be_enabled()
    assert not errors, errors
    print('PASS Vue: native two-finger pinch zoom, no accidental selection, subsequent tap works')


def main():
    output = ROOT / 'qa-output'
    output.mkdir(exist_ok=True)
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=ROOT / 'dist'))
    worker = Thread(target=server.serve_forever, daemon=True)
    worker.start()
    try:
        with TemporaryDirectory() as profile, sync_playwright() as playwright:
            context = playwright.chromium.launch_persistent_context(
                profile, headless=True, has_touch=True, is_mobile=True,
                viewport={'width': 900, 'height': 650}, device_scale_factor=1,
            )
            context.tracing.start(screenshots=True, snapshots=True, sources=True)
            try:
                run(context, f'http://127.0.0.1:{server.server_port}', output)
            finally:
                context.tracing.stop(path=str(output / 'vue-touch-trace.zip'))
                context.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join()


if __name__ == '__main__':
    main()
