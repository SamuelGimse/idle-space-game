from pathlib import Path
import os

from playwright.sync_api import expect, sync_playwright

project = Path(__file__).resolve().parents[1]
html = (project / 'Idle-Space-Game-Steg-23c.html').read_text()
# Instrument real HTMLAudioElements without replacing playback or decoding.
probe = '''<script>
const NativeAudio = window.Audio;
window.observedAudio = [];
window.Audio = function (src) {
  const audio = new NativeAudio(src);
  window.observedAudio.push(audio);
  return audio;
};
</script>'''
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'),
        headless=True,
        args=['--no-sandbox'],
    )
    page = browser.new_page(viewport={'width': 1280, 'height': 800}, offline=True)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.set_content(html.replace('<body>', '<body>' + probe), wait_until='load')
    expect(page.locator('#callum-status')).not_to_have_text('Loading', timeout=15000)
    expect(page.locator('#error')).to_be_hidden()
    assert page.evaluate('observedAudio.length') == 0, 'Audio created before consent'
    page.locator('#sound').click()
    expect(page.locator('#sound')).to_have_text('Sound: On')
    # Center the camera over the engine room with a deep zoom and pan.
    for _ in range(5):
        page.locator('#zoom-in').click()
    page.mouse.move(650, 360)
    page.mouse.down(button='right')
    page.mouse.move(1250, 360, steps=10)
    page.mouse.move(1250, 360)
    page.mouse.up(button='right')
    for _ in range(3):
        page.mouse.move(100, 360)
        page.mouse.down(button='right')
        page.mouse.move(1200, 360, steps=10)
        page.mouse.up(button='right')
    page.wait_for_function('observedAudio.some(a => a.loop && !a.paused && a.readyState >= 2 && a.volume > 0.1 && a.currentTime > 0)', timeout=12000)
    # Sound is an actual playing OGG, not a simulated play() promise.
    assert page.evaluate('observedAudio.filter(a => a.loop && !a.paused).length') <= 3
    page.locator('#fit').click()
    page.locator('#zoom-out').click()
    page.wait_for_function('observedAudio.every(a => a.paused)', timeout=5000)
    for _ in range(5):
        page.locator('#zoom-out').click()
    expect(page.locator('#fit')).to_have_text('3.1% Fit')
    assert page.evaluate('observedAudio.every(a => a.paused)')
    page.locator('#sound').click()
    expect(page.locator('#sound')).to_have_text('Sound: Off')
    page.locator('#fit').click()
    assert page.evaluate('observedAudio.every(a => a.paused)')
    page.locator('#effects').click()
    expect(page.locator('#effects')).to_have_text('Light effects: Off')
    assert not errors, errors
    page.screenshot(path=str(project.parent / '23c-overview.png'))
    print('Real OGG playback after user click, bounded loops, exterior silence and sound off passed.')
    browser.close()
