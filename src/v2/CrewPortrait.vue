<script setup lang="ts">
import {
  AmbientLight,
  DirectionalLight,
  HemisphereLight,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three';
import {
  onMounted,
  onUnmounted,
  ref,
} from 'vue';

import {
  createCrew,
  type CrewId,
} from './crew.ts';
import {
  paintSprite,
  spritesReady,
} from './pixelCrew.ts';
import {
  frameClock,
  mobileDisplay,
} from './renderBudget.ts';
import {
  renderLifetime,
} from './renderLifetime.ts';
const props = defineProps<{ pixel: boolean }>();
const canvas = ref<HTMLCanvasElement>();
const names: CrewId[] = ['Callum', 'Ellie', 'Pip'];
const selected = ref<CrewId>('Callum');
let dispose = () => {};
let yaw = -0.32;
let drag: number | null = null;
function start(e: InstanceType<typeof window.PointerEvent>) {
  canvas.value?.setPointerCapture(e.pointerId);
  drag = e.clientX;
}
function move(e: InstanceType<typeof window.PointerEvent>) {
  if (drag === null) return;
  yaw += (e.clientX - drag) * 0.019;
  drag = e.clientX;
}
onMounted(() => {
  const element = canvas.value;
  if (!element) return;
  const mobile = mobileDisplay();
  const clock = frameClock();
  if (props.pixel) {
    const c = element.getContext('2d');
    if (!c) return;
    let raf = 0;
    function drawPixel(now: number) {
      if (c && clock.ready(now, 12) && spritesReady()) {
        const surface = c.canvas;
        if (surface.width !== surface.clientWidth) surface.width = surface.clientWidth;
        if (surface.height !== surface.clientHeight) surface.height = surface.clientHeight;
        c.clearRect(0, 0, surface.width, surface.height);
        const id = selected.value;
        paintSprite(
          c,
          id,
          { x: surface.width / 2, y: surface.height * 0.91 },
          surface.height / (id === 'Callum' ? 38 : id === 'Ellie' ? 22 : 18),
          yaw,
          now / 1000,
        );
      }
      raf = window.requestAnimationFrame(drawPixel);
    }
    raf = window.requestAnimationFrame(drawPixel);
    dispose = () => window.cancelAnimationFrame(raf);
    return;
  }
  const renderer = new WebGLRenderer({
    canvas: element,
    alpha: true,
    antialias: !mobile,
    powerPreference: mobile ? 'low-power' : 'default',
  });
  renderer.setPixelRatio(Math.min(mobile ? 1.25 : 2, window.devicePixelRatio));
  const scene = new Scene(),
    camera = new PerspectiveCamera(33, 1, 1, 250);
  camera.up.set(0, 0, 1);
  const key = new DirectionalLight(0xffebcc, 2.65);
  key.position.set(-44, -55, 70);
  const rim = new DirectionalLight(0x96daff, 3.4);
  rim.position.set(55, 46, 60);
  scene.add(
    key,
    rim,
    new HemisphereLight(0xd6e8ff, 0xfa9966, 1.18),
    new AmbientLight(0xffffff, 0.34),
  );
  const figures = names.map(createCrew);
  for (const figure of figures) scene.add(figure.model);
  let raf = 0;
  function draw(now: number) {
    const w = canvas.value?.clientWidth ?? 0,
      h = canvas.value?.clientHeight ?? 0;
    if (w && h && clock.ready(now, mobile ? 15 : 30)) {
      if (camera.aspect !== w / h) {
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
      const t = now / 1000;
      const height = selected.value === 'Callum' ? 42 : selected.value === 'Ellie' ? 27 : 25;
      camera.position.set(0, -height * 2.01, height * 0.89);
      camera.lookAt(0, 0, height * 0.5);
      for (const { model, animate } of figures) {
        model.visible = model.name === selected.value;
        if (model.visible) {
          model.rotation.z = yaw + 0.18 * Math.sin(t * 0.82);
          animate(t, 0);
        }
      }
      renderer.render(scene, camera);
    }
    raf = window.requestAnimationFrame(draw);
  }
  raf = window.requestAnimationFrame(draw);
  dispose = () => {
    window.cancelAnimationFrame(raf);
    const lifetime = renderLifetime();
    lifetime.rememberTree(scene);
    lifetime.finish(renderer);
  };
});
onUnmounted(() => dispose());
</script>
<template>
  <div
    class="portrait"
  >
    <canvas
      ref="canvas"
      :aria-label="selected + ' · Drag to rotate'"
      @pointerdown="start"
      @pointermove="move"
      @pointerup="drag = null"
      @pointercancel="drag = null"
    />
    <div>
      <button
        v-for="name in names"
        :key="name"
        :aria-pressed="selected === name"
        @click="
          selected = name;
          yaw = -0.32;
        "
      >
        {{ name }}
      </button>
    </div>
  </div>
</template>
<style scoped>
.portrait {
  background: radial-gradient(ellipse at 50% 40%, #25333b, #070b0e 70%);
  border-radius: 1px;
  overflow: hidden;
}
canvas {
  display: block;
  width: 100%;
  height: clamp(146px, 28vh, 275px);
  cursor: grab;
  touch-action: none;
}
.portrait div {
  display: flex;
}
button {
  flex: 1;
  cursor: pointer;
  border: none;
  color: #d1dbe8;
  background: #ffffff07;
  padding: 10px 0;
  font: inherit;
}
button[aria-pressed='true'] {
  color: #89eef1;
  background: #348b9333;
}
</style>
