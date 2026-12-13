"""Exercise real WebGL2 drawing, resize, deterministic sky parity and loss handling."""

import json
import socket
import subprocess
import time
import urllib.request
from pathlib import Path

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[2]

CHECK = """async () => {
  const { GpuSky } = await import('/src/render/gpuSky.ts');
  const { drawStarfield } = await import('/src/render/space.ts');
  const { biomeAt } = await import('/src/sim/spaceBiomes.ts');
  const makeSurface = (width, height) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas.getContext('2d', { willReadFrequently: true });
  };
  const assert = (condition, message) => {
    if (!condition) throw new Error(message);
  };
  assert(!GpuSky.create(''), 'Canvas 2D must remain default');
  assert(!GpuSky.create('?renderer=canvas2d'), 'Explicit Canvas choice must work');
  let gl;
  const original = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, options) {
    const context = original.call(this, kind, options);
    if (kind === 'webgl2') gl = context;
    return context;
  };
  let gpu;
  try {
    gpu = GpuSky.create('?renderer=webgl2');
  } finally {
    HTMLCanvasElement.prototype.getContext = original;
  }
  assert(gpu && gl, 'WebGL2 must initialize for this GPU smoke test');
  const actual = makeSurface(32, 32);
  const texture = makeSurface(2, 2);
  texture.fillStyle = '#ff0000';
  texture.fillRect(0, 0, 2, 1);
  texture.fillStyle = '#0000ff';
  texture.fillRect(0, 1, 2, 1);
  assert(gpu.paint(actual, (c) => {
    c.fillStyle = '#102030';
    c.fillRect(0, 0, 32, 32);
    c.drawImage(texture.canvas, 8, 8, 8, 8);
    c.save();
    c.globalAlpha = 0.5;
    c.fillStyle = '#ff0000';
    c.fillRect(0, 0, 4, 4);
    c.restore();
  }), 'GPU draw failed');
  const pixel = (x, y) => Array.from(actual.getImageData(x, y, 1, 1).data);
  assert(pixel(9, 9).join() === '255,0,0,255', 'Top texture row incorrect');
  assert(pixel(9, 14).join() === '0,0,255,255', 'Bottom texture row incorrect');
  assert(pixel(25, 25).join() === '16,32,48,255', 'Background incorrect');
  assert(Math.abs(pixel(1, 1)[0] - 136) <= 1, 'Alpha blending incorrect');
  const reports = [];
  for (const [width, height, position, cold, deep] of [
    [640, 480, { x: 0, y: 0 }, false, false],
    [900, 500, { x: -1824.25, y: 734.75 }, true, false],
    [800, 600, { x: 90000, y: -80000 }, true, true],
    [480, 360, { x: -250000, y: 120000 }, true, true],
  ]) {
    actual.canvas.width = width;
    actual.canvas.height = height;
    const expected = makeSurface(width, height);
    const sky = deep ? { biome: biomeAt(position), time: 10, reduced: false } : undefined;
    const paint = (c) => drawStarfield(c, width, height, position, cold, sky);
    paint(expected);
    assert(gpu.paint(actual, paint), 'GPU sky frame failed');
    const a = actual.getImageData(0, 0, width, height).data;
    const b = expected.getImageData(0, 0, width, height).data;
    let difference = 0;
    let opaque = 0;
    let lit = 0;
    for (let i = 0; i < a.length; i += 4) {
      difference += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) +
        Math.abs(a[i + 2] - b[i + 2]);
      opaque += Number(a[i + 3] === 255);
      lit += Number(a[i] + a[i + 1] + a[i + 2] > 0);
    }
    const mean = difference / (width * height * 3);
    assert(opaque === width * height && lit > 0, 'Blank or transparent GPU frame');
    assert(mean < 3, 'Sky color difference exceeds tolerance: ' + mean);
    reports.push({ width, height, deep, mean });
  }
  const loss = gl.getExtension('WEBGL_lose_context');
  assert(loss, 'Context loss extension required');
  loss.loseContext();
  assert(!gpu.paint(actual, () => {}), 'Lost context did not report fallback');
  gpu.dispose();
  gpu.dispose();
  return reports;
}"""


def main():
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        port = sock.getsockname()[1]
    url = f'http://127.0.0.1:{port}'
    server = subprocess.Popen(
        ['node', 'node_modules/vite/bin/vite.js', '--host', '127.0.0.1',
         '--port', str(port), '--strictPort', '--bypass-lock'],
        cwd=ROOT,
    )
    try:
        for _ in range(100):
            if server.poll() is not None:
                raise RuntimeError('Vite exited before browser smoke')
            try:
                with urllib.request.urlopen(url, timeout=1):
                    break
            except OSError:
                time.sleep(0.1)
        else:
            raise RuntimeError('Vite did not start')
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(args=[
                '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
            ])
            try:
                page = browser.new_page()
                page.goto(url, wait_until='domcontentloaded')
                print(json.dumps(page.evaluate(CHECK), indent=2))
            finally:
                browser.close()
    finally:
        server.terminate()
        server.wait(timeout=10)


if __name__ == '__main__':
    main()
