"""Repeatable Vite-only renderer probe; seeded stress scenes are not gameplay/balance evidence.

Start npm run dev -- --host 127.0.0.1 --port 5178, then run this file.
Uses an isolated browser context and validated mining snapshots, never a player's saves.
"""

import json
from argparse import ArgumentParser
from pathlib import Path

from playwright.sync_api import sync_playwright


SEED = """async ({mode, count}) => {
    const vm = document.querySelector('canvas.deck').__vueParentComponent.setupState;
    const session = vm.surveySession;
    window.perfSession = session;
    if (mode === 'flight')
        session.systems.setCruise({heading: 0, speed: 96, obstacles: 'stop'});
    if (count) {
        const {MiningCannon} = await import('/src/sim/miningCannon.ts');
        const {generateSector} = await import('/src/sim/universe.ts');
        const universe = session.systems.universe;
        const saved = session.mining.cannon.snapshot();
        const emitted = [], fragments = [];
        for (let y = -32; y < 32 && fragments.length < count; y++) {
            for (let x = -32; x < 32 && fragments.length < count; x++) {
                for (const target of generateSector(x, y, true)) {
                    if (target.kind !== 'asteroid' || fragments.length >= count) continue;
                    const quantity = Math.min(target.stock, count - fragments.length);
                    while (universe.remaining(target.id)) universe.consume(target.id);
                    emitted.push([target.id, quantity]);
                    for (let ordinal = 0; ordinal < quantity; ordinal++) {
                        const i = fragments.length;
                        fragments.push({id: `fragment:${target.id}:${ordinal}`,
                            parentId: target.id, ordinal, quantity: 1,
                            position: mode === 'offscreen'
                                ? {x: 100000 + i, y: 100000}
                                : {x: 170 + (i % 32) * 2, y: -50 + Math.floor(i / 32) * 2},
                            velocity: {x: 0, y: 0}});
                    }
                }
            }
        }
        if (fragments.length !== count) throw new Error('Insufficient seeded fragments');
        session.mining.cannon = MiningCannon.fromSnapshot(universe, session.inventory,
            {...saved, automatic: false, emitted, fragments}, true);
        session.world.lockedRooms.delete('storage');
        if (mode === 'magnet') vm.show('collector');
    }
}"""

INSTRUMENT = """() => {
    const proto = CanvasRenderingContext2D.prototype;
    window.renderCounts = {readbacks: 0, pixels: 0, gradients: 0, images: 0};
    const get = proto.getImageData, gradient = proto.createRadialGradient, draw = proto.drawImage;
    proto.getImageData = function(...args) {
        window.renderCounts.readbacks++;
        window.renderCounts.pixels += args[2] * args[3];
        return get.apply(this, args);
    };
    proto.createRadialGradient = function(...args) {
        if (this.canvas.matches('canvas.deck')) window.renderCounts.gradients++;
        return gradient.apply(this, args);
    };
    proto.drawImage = function(...args) {
        if (this.canvas.matches('canvas.deck')) window.renderCounts.images++;
        return draw.apply(this, args);
    };
    window.frameCpuMs = [];
    const request = window.requestAnimationFrame;
    window.requestAnimationFrame = (callback) => request.call(window, (now) => {
        const start = performance.now(); callback(now);
        if (callback.name === 'frame') window.frameCpuMs.push(performance.now() - start);
    });
    window.frameTimes = []; let previous = performance.now();
    function monitor(now) {
        window.frameTimes.push(now - previous); previous = now;
        window.perfRaf = requestAnimationFrame(monitor);
    }
    window.perfRaf = requestAnimationFrame(monitor);
}"""

CHECK_FIELD = """async () => {
    const {paintMagneticField} = await import('/src/render/magneticField.ts');
    let worst = 0;
    for (const full of [false, true]) for (const inspecting of [false, true]) {
        for (const radius of [60, 500]) {
            const surfaces = [0, 1].map(() => {
                const canvas = document.createElement('canvas');
                canvas.width = canvas.height = 1024;
                const c = canvas.getContext('2d');
                c.fillStyle = '#050810'; c.fillRect(0, 0, 1024, 1024);
                return c;
            });
            const [reference, actual] = surfaces;
            const gradient = reference.createRadialGradient(512, 512, 0, 512, 512, radius);
            const color = inspecting ? '#6dc1ab40' : '#6dc1ab24';
            gradient.addColorStop(0, color); gradient.addColorStop(.75, color);
            gradient.addColorStop(1, '#6dc1ab00'); reference.fillStyle = gradient;
            reference.beginPath(); reference.arc(512, 512, radius, 0, full ? 2 * Math.PI : Math.PI);
            reference.fill();
            paintMagneticField(actual, {x: 512, y: 512}, radius, full, inspecting);
            const a = reference.getImageData(0, 0, 1024, 1024).data;
            const b = actual.getImageData(0, 0, 1024, 1024).data;
            for (let i = 0; i < a.length; i++) worst = Math.max(worst, Math.abs(a[i] - b[i]));
        }
    }
    if (worst > 3) throw new Error('Magnetic field visual difference: ' + worst);
    return worst;
}"""


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--origin', default='http://127.0.0.1:5178')
    parser.add_argument('--label', default='flight-performance')
    parser.add_argument('--seconds', type=float, default=6)
    parser.add_argument('--check-field', action='store_true')
    parser.add_argument('--renderer', choices=['canvas2d', 'webgl2'], default='canvas2d')
    parser.add_argument('--modes', nargs='+', choices=['idle', 'flight', 'magnet', 'offscreen'], default=['idle', 'flight', 'magnet', 'offscreen'])
    parser.add_argument('--fragments', type=int, default=512)
    parser.add_argument('--angle', choices=['swiftshader', 'd3d11'], default='swiftshader')
    args = parser.parse_args()
    if not 1 <= args.fragments <= 4096:
        parser.error('--fragments must respect the game save limit of 1–4096')
    output = Path(__file__).resolve().parents[2] / 'qa-output'
    output.mkdir(exist_ok=True)
    results = {}
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True, args=['--use-angle=' + args.angle] + (['--enable-unsafe-swiftshader'] if args.angle == 'swiftshader' else []))
        for mode, count in [('idle', 0), ('flight', 0), ('magnet', args.fragments), ('offscreen', 4096)]:
            if mode not in args.modes:
                continue
            context = browser.new_context(viewport={'width': 1920, 'height': 1080})
            page = context.new_page()
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.goto(args.origin + '/?starter=1&renderer=' + args.renderer)
            page.wait_for_selector('canvas.deck')
            page.wait_for_timeout(2500)
            page.evaluate(SEED, {'mode': mode, 'count': count})
            page.wait_for_timeout(500)
            assert page.locator('canvas.deck').get_attribute('data-renderer') == args.renderer
            page.evaluate(INSTRUMENT)
            page.wait_for_timeout(args.seconds * 1000)
            result = page.evaluate("""() => {
                cancelAnimationFrame(window.perfRaf);
                const times = window.frameTimes.slice(2).sort((a, b) => a - b);
                const readout = window.perfSession.mining.readout;
                const cpu = window.frameCpuMs.slice(2).sort((a,b)=>a-b);
                return {cpuMedianMs: cpu[Math.floor(cpu.length * .5)],
                    cpuP95Ms: cpu[Math.floor(cpu.length * .95)],
                    cpuMeanMs: cpu.reduce((a,b)=>a+b,0) / cpu.length,
                    frames: times.length, fps: times.length * 1000 / times.reduce((a,b)=>a+b,0),
                    medianMs: times[Math.floor(times.length * .5)],
                    p95Ms: times[Math.floor(times.length * .95)], maxMs: times.at(-1),
                    ...window.renderCounts, incoming: readout.incoming, buffered: readout.buffered};
            }""")
            assert not errors, errors
            result['renderer'] = args.renderer
            results[mode] = result
            print(mode + ': ' + json.dumps(result), flush=True)
            (output / (args.label + '.json')).write_text(json.dumps(results, indent=2))
            if args.check_field and mode == 'idle':
                print('field max RGB difference: ' + str(page.evaluate(CHECK_FIELD)), flush=True)
            if mode == 'magnet':
                page.screenshot(path=output / (args.label + '-magnet.png'))
                page.set_viewport_size({'width': 390, 'height': 844})
                page.wait_for_function("""() => {
                    const c = document.querySelector('canvas.deck');
                    return c.width === c.clientWidth && c.height === c.clientHeight;
                }""")
                assert not errors, errors
            context.close()
        browser.close()
    (output / (args.label + '.json')).write_text(json.dumps(results, indent=2))


if __name__ == '__main__':
    main()
