"""Exercise the isolated RadarMap Vue component without changing game adapters."""

import re
import socket
import subprocess
import time
import urllib.request
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[2]
HARNESS = """
import { createApp, h, ref } from 'vue';
import RadarMap from '/src/ui/RadarMap.vue';
import { ShipSystems } from '/src/sim/flight.ts';
import { readRadarMap } from '/src/sim/radarMap.ts';

createApp({
  setup() {
    const systems = new ShipSystems();
    const map = ref(readRadarMap(systems));
    const selected = ref(null);
    function inspect(id) {
      selected.value = id;
      map.value = readRadarMap(systems, id);
    }
    function upgrade() {
      systems.universe.upgradeRadar(systems.position);
      map.value = readRadarMap(systems, selected.value);
    }
    return () => h('main', [
      h('button', { type: 'button', onClick: upgrade }, 'Upgrade test radar'),
      h('output', { id: 'course' }, systems.autoTarget ?? 'No course'),
      h(RadarMap, { map: map.value, onInspect: inspect }),
    ]);
  },
}).mount('#app');
"""


def run(page, url, output):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(url)
    panel = page.get_by_role('region', name='Navigation map')
    expect(panel).to_be_visible()
    expect(panel.get_by_role('button')).to_have_count(2)
    expect(panel).to_contain_text('Outside radar range')
    wreck = panel.get_by_role('button', name=re.compile('Svale wreck'))
    wreck.focus()
    page.keyboard.press('Enter')
    expect(wreck).to_have_attribute('aria-pressed', 'true')
    expect(page.locator('#course')).to_have_text('No course')
    page.set_viewport_size({'width': 320, 'height': 568})
    asteroid = panel.get_by_role('button', name=re.compile('Iron asteroid'))
    asteroid.tap()
    expect(asteroid).to_have_attribute('aria-pressed', 'true')
    expect(wreck).to_have_attribute('aria-pressed', 'false')
    expect(page.locator('#course')).to_have_text('No course')
    page.get_by_role('button', name='Upgrade test radar').tap()
    expect(panel).to_contain_text('Range 3600 px')
    expect(asteroid).to_contain_text('Within radar range')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
    assert panel.evaluate('(el) => el.scrollWidth <= el.clientWidth + 1')
    page.screenshot(path=str(output / 'radar-map-mobile.png'), full_page=True)
    page.set_viewport_size({'width': 844, 'height': 390})
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
    assert not errors, errors
    print('PASS isolated Vue radar: known targets, keyboard/touch, no course mutation, upgrade and resize')


def main():
    output = ROOT / 'qa-output'
    output.mkdir(exist_ok=True)
    with TemporaryDirectory(prefix='radar-review-', dir=ROOT) as folder:
        fixture = Path(folder)
        (fixture / 'index.html').write_text(
            '<!doctype html><html><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width, initial-scale=1">'
            '<title>Radar component QA</title></head>'
            '<body>'
            '<div id="app"></div><script type="module" src="./fixture.js"></script></body></html>',
            encoding='utf-8',
        )
        (fixture / 'fixture.js').write_text(HARNESS, encoding='utf-8')
        with socket.socket() as sock:
            sock.bind(('127.0.0.1', 0))
            port = sock.getsockname()[1]
        url = f'http://127.0.0.1:{port}/{fixture.name}/'
        with (output / 'radar-vite.log').open('w') as log:
            server = subprocess.Popen(
                ['npm', 'run', 'dev', '--', '--host', '127.0.0.1', '--port', str(port), '--strictPort'],
                cwd=ROOT, stdout=log, stderr=subprocess.STDOUT,
            )
            try:
                for _ in range(100):
                    try:
                        with urllib.request.urlopen(url, timeout=1):
                            break
                    except OSError:
                        if server.poll() is not None:
                            raise RuntimeError('Vite stopped')
                        time.sleep(0.1)
                else:
                    raise RuntimeError('Vite did not start')
                with sync_playwright() as playwright:
                    browser = playwright.chromium.launch()
                    page = browser.new_page(
                        viewport={'width': 600, 'height': 700}, has_touch=True,
                        is_mobile=True, device_scale_factor=2,
                    )
                    run(page, url, output)
                    browser.close()
            finally:
                server.terminate()
                server.wait(timeout=10)


if __name__ == '__main__':
    main()
