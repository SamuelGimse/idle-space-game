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
  const atDock = Math.max(0, Math.min(elapsed, trip));
  const open =
    MathUtils.smoothstep(atDock, 0, 0.48) * (1 - MathUtils.smoothstep(atDock, 1.08, 1.55));
  const travel = Math.min(1, Math.max(0, atDock - 0.48) / 1.5);
  const thrust = MathUtils.smoothstep(atDock, 0.32, 0.67);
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
  fire.add(light);
  light.position.x = -8;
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
    update(g: Game, external = false) {
      if (installed !== g.level.pod) {
        installed = g.level.pod;
        capsule.clear();
        capsule.add(cargoCraft(installed));
      }
      const { open, travel, thrust } = podPhase(g.trip, g.travelTime);
      left.position.set(-55.5 - 25 * open, external ? -95 : -86, 0);
      right.position.set(-28.5 + 25 * open, external ? -95 : -86, 0);
      pod.visible = travel < 1;
      pod.position.set(
        podPort.x + travel ** 3 * 160,
        (external ? -67 : podPort.y) - travel ** 2 * 960,
        (external ? 29 : 16) + travel * 62,
      );
      const flicker = 0.91 + 0.09 * Math.sin(g.time * 58);
      fire.visible = thrust > 0;
      fire.scale.set(thrust * flicker, thrust, thrust);
      light.intensity = pod.visible ? thrust * flicker * 1400 : 0;
    },
    dispose() {
      for (const child of fire.children) if (child instanceof Mesh) child.material.dispose();
    },
  };
}
