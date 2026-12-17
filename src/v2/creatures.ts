import {
  Group,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  SRGBColorSpace,
  TextureLoader,
} from 'three';

import {
  type EnemyType,
  type Faction,
  roles,
  roster,
} from './factions.ts';
import {
  type Enemy,
  isBoss,
  warningTime,
} from './survival.ts';
import {
  artwork,
} from './swarmArt.ts';

// The three original sheets have a black matte. Key it in linear colour
// space after mip filtering so tiny sprites keep their soft outer edges.
function spriteMaterial(faction: Faction) {
  const texture =
    typeof window === 'undefined' ? null : new TextureLoader().load(artwork[faction].sheet);
  if (texture) texture.colorSpace = SRGBColorSpace;
  const material = new ShaderMaterial({
    uniforms: { atlas: { value: texture } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 tex;
      void main(){
        tex=uv;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: `
      uniform sampler2D atlas;
      varying vec2 tex;
      void main(){
        vec3 rgb=texture2D(atlas,tex).rgb;
        float alpha=smoothstep(0.001,0.009,max(rgb.r,max(rgb.g,rgb.b)));
        gl_FragColor=vec4(rgb,alpha);
        #include <colorspace_fragment>
      }
    `,
  });
  return { material, texture };
}

// Each view owns exactly one faction atlas. Boss satellites are decorative
// parts of the same body and never consume an enemy slot.
export function swarmArt(faction: Faction) {
  const { material, texture } = spriteMaterial(faction);
  const shapes = artwork[faction].crops.map(([x, y, w, h]) => {
    const size = Math.max(w, h);
    const geometry = new PlaneGeometry(w / size, h / size);
    const uv = geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (x + w * uv.getX(i)) / 1536, 1 - (y + h * (1 - uv.getY(i))) / 1024);
    }
    return geometry;
  });
  function body(index: number) {
    const geometry = shapes[index];
    if (!geometry) throw Error('Unknown enemy sprite');
    const mesh = new Mesh(geometry, material);
    mesh.name = roster[faction][index] ?? '';
    return mesh;
  }
  function model(kind: EnemyType) {
    const group = new Group();
    const ship = faction === 'Vael';
    if (kind === 'warden' || kind === 'brood') {
      const index = kind === 'warden' ? (faction === 'Orra' ? 2 : 3) : faction === 'Kaar' ? 1 : 5;
      const core = body(index);
      core.scale.setScalar(0.86);
      group.add(core);
      const count = ship && kind === 'warden' ? 2 : 3;
      for (let i = 0; i < count; i++) {
        const satellite = body(kind === 'brood' && !ship ? 3 : 0);
        satellite.scale.setScalar(ship ? 0.32 : 0.24);
        group.add(satellite);
      }
    } else {
      group.add(body(roles.indexOf(kind)));
    }
    return group;
  }
  return {
    faction,
    model,
    dispose() {
      for (const shape of shapes) shape.dispose();
      texture?.dispose();
      material.dispose();
    },
  };
}

export function animateAlien(model: Group, e: Enemy, time: number, faction: Faction) {
  const phase = time * 1.25 + e.id * 2.4;
  const ship = faction === 'Vael';
  const boss = isBoss(e.kind);
  const charging = e.kind === 'warden' && e.cool > 0 && e.cool <= warningTime;
  const size = e.radius * (boss ? 2.12 : ship ? 2.44 : 2.04);
  model.scale.setScalar(size);
  // The fighters point up in the source sheet. Living stones tumble, while
  // the spores rock independently of their direction of travel.
  let yaw = -e.heading - Math.PI / 2;
  if (!ship) {
    if (faction === 'Kaar' && (e.kind === 'scout' || e.kind === 'pattern' || e.kind === 'wander'))
      yaw = e.id + time * (e.kind === 'pattern' ? -0.45 : 0.38);
    else if (faction === 'Orra' && e.kind === 'ray') yaw = e.id + time * 0.68;
    else yaw = 0.22 * Math.sin(phase) + 0.16 * Math.cos(e.heading);
  } else if (e.kind === 'wander') yaw += time * 0.52;
  model.rotation.set(0.11 * Math.sin(phase), 0.13 * Math.cos(phase * 0.65), yaw, 'ZXY');
  if (!boss) return;
  const count = model.children.length - 1;
  for (let i = 0; i < count; i++) {
    const part = model.children[i + 1];
    if (!part) continue;
    const a = count === 2 ? Math.PI * i : time * 0.75 + (2 * Math.PI * i) / count;
    const d = charging ? 0.6 : 0.46;
    part.position.set(d * Math.cos(a), d * Math.sin(a) + (count === 2 ? -0.12 : 0), 0.06);
    part.rotation.z = ship && count === 2 ? 0 : a - Math.PI / 2;
  }
}
