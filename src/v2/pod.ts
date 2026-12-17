import {
  AdditiveBlending,
  ConeGeometry,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PointLight,
} from 'three';

import type {
  Game,
} from './game.ts';
import {
  actor,
} from './models.ts';
import {
  cargoCraft,
} from './odyssey.ts';
export const podPort = { x: -42, y: -54 };
const cone = new ConeGeometry(1, 1, 18).rotateZ(Math.PI / 2).translate(-0.5, 0, 0);
export function podPhase(trip: number, total: number) {
  const elapsed = total - trip;
  // Mirror a slow launch on approach. Compress only for pre-update flights
  // that already have a shorter round trip locked into their save.
  const stretch = total > 0 ? Math.max(1, 14 / total) : 1;
  const atDock = Math.max(0, Math.min(elapsed, trip)) * stretch;
  const travel = MathUtils.clamp((atDock - 0.85) / 5.5, 0, 1);
  const open =
    MathUtils.smoothstep(atDock, 0, 0.85) * (1 - MathUtils.smoothstep(travel, 0.27, 0.4));
  const thrust = MathUtils.smoothstep(atDock, 0.55, 1.15);
  return { open, travel, thrust };
}
export function dock(frame: Group) {
  const pod = new Group(),
    left = actor('gate'),
    right = actor('gate');
  frame.add(pod, left, right);
  pod.rotation.z = -Math.PI / 2;
  let installed = -1;
  const fire = new Group();
  const capsule = new Group();
  pod.add(capsule);
  pod.add(fire);
  fire.position.set(-28, 0, 1);
  const light = new PointLight(0xff9439, 0, 96, 1.6);
  // Three compiles a new shader variant for every lit material when the
  // visible light count changes. Keep the lamp in the scene even in transit.
  frame.add(light);
  for (const [size, length, color, opacity] of [
    [9, 60, 0xff5918, 0.48],
    [7, 43, 0xffa024, 0.78],
    [4.9, 28, 0xc3faff, 1],
  ] as const) {
    const plume = new Mesh(
      cone,
      new MeshBasicMaterial({
        color,
        blending: AdditiveBlending,
        transparent: true,
        opacity,
        depthWrite: false,
      }),
    );
    plume.scale.set(length, size, size);
    fire.add(plume);
  }
  return {
    pod,
    update(g: Game, external = false, visible = true) {
      left.visible = right.visible = visible;
      if (installed !== g.level.pod) {
        installed = g.level.pod;
        capsule.clear();
        capsule.add(cargoCraft(installed));
      }
      const { open, travel, thrust } = podPhase(g.trip, g.travelTime);
      left.position.set(-55.5 - 25 * open, external ? -95 : -86, 0);
      right.position.set(-28.5 + 25 * open, external ? -95 : -86, 0);
      pod.visible = visible && travel < 1;
      pod.position.set(
        podPort.x + travel ** 3 * 160,
        (external ? -67 : podPort.y) - travel ** 2 * 960,
        (external ? 29 : 16) + travel * 62,
      );
      const flicker = 0.91 + 0.09 * Math.sin(g.time * 58);
      fire.visible = thrust > 0;
      fire.scale.set(thrust * flicker, thrust, thrust);
      light.position.copy(pod.position);
      light.position.y += 28 + 8 * thrust * flicker;
      light.position.z += 1;
      light.intensity = pod.visible ? thrust * flicker * 1400 : 0;
    },
    dispose() {
      for (const child of fire.children) if (child instanceof Mesh) child.material.dispose();
    },
  };
}
