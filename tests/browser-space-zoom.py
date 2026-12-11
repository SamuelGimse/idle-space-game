from pathlib import Path
import os

from playwright.sync_api import expect, sync_playwright

project = Path(__file__).resolve().parents[1]
html = (project / 'Idle-Space-Game-Steg-23c.html').read_text()

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'),
        headless=True,
        args=['--no-sandbox'],
    )
    page = browser.new_page(viewport={'width': 1920, 'height': 1080}, offline=True)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.set_content(html, wait_until='load')
    expect(page.locator('#callum-status')).not_to_have_text('Loading', timeout=10000)
    expect(page.locator('#error')).to_be_hidden()
    fit = page.get_by_role('button', name='Fit ship')
    zoom_out = page.get_by_role('button', name='Zoom out')
    zoom_in = page.get_by_role('button', name='Zoom in')
    expect(fit).to_have_text('Fit')
    page.mouse.move(960, 540)
    page.mouse.wheel(0, 120)
    expect(fit).to_have_text('75% Fit')
    for label in ['50% Fit', '25% Fit', '12.5% Fit', '6.3% Fit', '3.1% Fit']:
        zoom_out.click()
        expect(fit).to_have_text(label)
    expect(zoom_out).to_be_disabled()
    page.wait_for_timeout(120)
    # Check actual raster bounds on transparent ship layer, not just the label.
    bounds = page.locator('#deck').evaluate('''canvas => {
        const { width, height } = canvas;
        const data = canvas.getContext('2d').getImageData(0, 0, width, height).data;
        let left = width, right = -1, top = height, bottom = -1;
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                if (!data[(y * width + x) * 4 + 3]) continue;
                left = Math.min(left, x); right = Math.max(right, x);
                top = Math.min(top, y); bottom = Math.max(bottom, y);
            }
        }
        return { left, right, top, bottom, width: right - left + 1 };
    }''')
    assert 5 < bounds['width'] <= 61, bounds
    assert abs((bounds['left'] + bounds['right']) / 2 - 960) < 15, bounds
    page.screenshot(path=str(project.parent / 'space-view-23.png'))
    page.set_viewport_size({'width': 390, 'height': 844})
    expect(fit).to_have_text('3.1% Fit')
    expect(zoom_out).to_be_disabled()
    for _ in range(6):
        zoom_in.click()
    expect(fit).to_have_text('Fit')
    for _ in range(3):
        zoom_in.click()
    fit.click()
    expect(fit).to_have_text('Fit')
    page.set_viewport_size({'width': 1280, 'height': 800})
    page.wait_for_timeout(150)
    scale = 1280 / 656
    page.mouse.click(224 * scale, (800 - 288 * scale) / 2 + 152 * scale)
    expect(page.locator('#details .heading strong')).to_have_text('Smelter')
    assert not errors, errors
    print('Space zoom passed:', bounds, '; wheel, six overview levels, resize, Fit, picking and no page errors.')
    browser.close()
