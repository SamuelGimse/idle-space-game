import {
  AdditiveBlending,
  CylinderGeometry,
  Group,
  Mesh,
  ShaderMaterial,
} from 'three';

import type {
  Game,
} from './game.ts';
import {
  aftLength,
} from './layout.ts';
import {
  engineMounts,
} from './models.ts';
import {
  exhaustX,
} from './odyssey.ts';
// Local +X points toward the bow. The hot end starts behind the lip of the bell.
export function exhaust() {
  const group = new Group();
  const geometry = new CylinderGeometry(1, 0.06, 1, 32, 12)
    .rotateZ(-Math.PI / 2)
    .translate(-0.5, 0, 0);
  const clock = { value: 0 };
  const material = new ShaderMaterial({
    uniforms: { clock },
    transparent: true,
    blending: AdditiveBlending,
    depthTest: true,
    depthWrite: false,
    vertexShader: `
    varying float along;
    varying float radial;
    uniform float clock;
    void main(){
      along=-position.x;
      vec3 p=position;
      p.yz*=1.+along*(.085*sin(35.*along-clock*24.)+.04*sin(53.*along-clock*41.));
      vec4 eye=modelViewMatrix*vec4(p,1.);
      radial=abs(dot(normalize(normalMatrix*normal),normalize(-eye.xyz)));
      gl_Position=projectionMatrix*eye;
    }`,
    fragmentShader: `
    varying float along;
    varying float radial;
    uniform float clock;
    void main(){
      float edge=smoothstep(0.,.95,radial);
      float heat=(1.-smoothstep(.12,1.,along))*(.15+.85*edge);
      float ripple=.91+.09*sin(34.*along-25.*clock);
      vec3 tint=mix(vec3(.04,.19,.95),vec3(.12,.75,1.),heat);
      tint=mix(tint,vec3(.87,.95,1.),smoothstep(.66,.91,heat));
      gl_FragColor=vec4(tint,ripple*heat*.86);
    }`,
  });
  const jets = [new Mesh(geometry, material), new Mesh(geometry, material)];
  group.add(...jets);
  return {
    group,
    update(g: Game) {
      const mounts = engineMounts(g.level.engine);
      group.visible = g.thrust > 0;
      if (!group.visible) return;
      clock.value = g.time;
      for (const [i, jet] of jets.entries()) {
        const y = mounts[i];
        jet.visible = y !== undefined;
        if (y === undefined) continue;
        const radius = (g.design ? 13 : mounts.length === 1 ? 17 : 13) * Math.sqrt(g.thrust);
        const inset = g.design ? 3 : 17;
        jet.position.set(
          (g.design ? -218 : exhaustX) - aftLength(g.bays) + inset,
          y,
          g.design ? -4 : 0,
        );
        jet.scale.set(
          inset + g.thrust * (56 + 3 * Math.sin(g.time * 34 + i) + 4 * Math.sin(g.time * 47)),
          radius,
          radius,
        );
      }
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
