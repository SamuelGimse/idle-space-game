"""Verify native OGG playback and consent in the actual built Vue game."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]
OBSERVE = """() => {
  const nativeAudio = window.Audio;
  window.observedShipAudio = [];
  window.Audio = new Proxy(nativeAudio, {
    construct(target, args, newTarget) {
      const audio = Reflect.construct(target, args, newTarget);
      window.observedShipAudio.push(audio);
      return audio;
    },
    apply(target, receiver, args) {
      const audio = Reflect.apply(target, receiver, args);
      window.observedShipAudio.push(audio);
      return audio;
    },
  });
}"""
PLAYING = """() => observedShipAudio.some(audio =>
  audio instanceof HTMLAudioElement && audio.loop && !audio.paused &&
  audio.readyState >= 2 && Number.isFinite(audio.duration) && audio.duration > 0 &&
  audio.currentTime > 0.05 && audio.volume > 0.1)"""
PAUSED = '() => observedShipAudio.every(audio => audio.paused)'
LOOPS = '() => observedShipAudio.filter(audio => audio.loop && !audio.paused).length'


def button(page, name):
    return page.get_by_role('button', name=name, exact=True)


def settings(page):
    button(page, 'Settings').click()
    button(page, 'Display').click()


def close(page):
    button(page, 'Close panel').click()


def center_engine(page):
    button(page, 'Fit ship').click()
    for _ in range(6):
        if button(page, 'Zoom in').is_enabled():
            button(page, 'Zoom in').click()
    # At maximum interior zoom, pan to the stern using the real camera input.
    # Canvas midpoint then lies inside Engine Bay at native x ~= 90, y = 240.
    for _ in range(9):
        page.mouse.move(150, 450)
        page.mouse.down(button='right')
        page.mouse.move(1280, 450, steps=4)
        page.mouse.up(button='right')
    page.wait_for_function(PLAYING, timeout=20000)


def run(page, origin, output):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.add_init_script(f'({OBSERVE})()')
    page.goto(origin, wait_until='load')
    expect(page.locator('canvas.deck')).to_be_visible()
    expect(button(page, 'Settings')).to_be_visible()
    assert page.evaluate('observedShipAudio.length') == 0, 'Audio created before consent'

    settings(page)
    expect(button(page, 'Sound: Off')).to_be_visible()
    button(page, 'Sound: Off').click()
    expect(button(page, 'Sound: On')).to_be_visible()
    close(page)
    center_engine(page)
    assert page.evaluate(LOOPS) == 1
    first = page.evaluate('() => observedShipAudio.filter(audio => audio.loop).length')
    # Await real playback progression, not fake media events.
    page.wait_for_function('() => observedShipAudio.some(a => a.loop && !a.paused && a.currentTime > 0.5)')
    assert page.evaluate(LOOPS) == 1
    assert page.evaluate('() => observedShipAudio.filter(audio => audio.loop).length') == first
    page.screenshot(path=str(output / 'vue-audio-engine.png'))

    button(page, 'Fit ship').click()
    button(page, 'Zoom out').click()
    page.wait_for_function(PAUSED, timeout=5000)
    for _ in range(5):
        if button(page, 'Zoom out').is_enabled():
            button(page, 'Zoom out').click()
    expect(button(page, 'Fit ship')).to_have_text('3.1% Fit')
    assert page.evaluate(PAUSED)
    exterior_count = page.evaluate('observedShipAudio.length')
    page.wait_for_timeout(500)
    assert page.evaluate('observedShipAudio.length') == exterior_count

    center_engine(page)
    assert page.evaluate(LOOPS) == 1
    settings(page)
    button(page, 'Sound: On').click()
    expect(button(page, 'Sound: Off')).to_be_visible()
    page.wait_for_function(PAUSED, timeout=5000)
    close(page)
    muted_count = page.evaluate('observedShipAudio.length')
    button(page, 'Fit ship').click()
    button(page, 'Zoom out').click()
    button(page, 'Fit ship').click()
    page.wait_for_timeout(500)
    assert page.evaluate(PAUSED)
    assert page.evaluate('observedShipAudio.length') == muted_count
    assert not errors, errors
    print('PASS Vue: native decoded OGG advances after consent, one stable ambient loop, exterior silence, return and mute')


def main():
    output = ROOT / 'qa-output'
    output.mkdir(exist_ok=True)
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=ROOT / 'dist'))
    worker = Thread(target=server.serve_forever, daemon=True)
    worker.start()
    try:
        with TemporaryDirectory() as profile, sync_playwright() as playwright:
            context = playwright.chromium.launch_persistent_context(
                profile, headless=True, viewport={'width': 1440, 'height': 900},
            )
            context.tracing.start(screenshots=True, snapshots=True, sources=True)
            try:
                run(context.new_page(), f'http://127.0.0.1:{server.server_port}', output)
            finally:
                context.tracing.stop(path=str(output / 'vue-audio-trace.zip'))
                context.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join()


if __name__ == '__main__':
    main()
