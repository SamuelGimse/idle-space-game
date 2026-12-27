import {
  type Camera,
  NearestFilter,
  type Scene,
  ShaderMaterial,
  SRGBColorSpace,
  type WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import {
  FullScreenQuad,
} from 'three/addons/postprocessing/Pass.js';

// Keep the camera, picking and HUD in CSS pixels. Only the world gets a coarser grid.
export function pixelRatio(width: number, height: number) {
  const step = Math.max(1, Math.round(Math.min(width / 590, height / 360)));
  return 1 / step;
}

// An sRGB resolve keeps the dim hull plates separate. Sample coverage before
// reducing the palette so that thin wires and panels survive slow turns.
export function pixelView(mobile = false) {
  const target = new WebGLRenderTarget(1, 1, {
    colorSpace: SRGBColorSpace,
    minFilter: NearestFilter,
    magFilter: NearestFilter,
    samples: mobile ? 0 : 4,
  });
  const material = new ShaderMaterial({
    uniforms: { picture: { value: target.texture } },
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      varying vec2 tex;
      void main() {
        tex = uv;
        gl_Position = vec4(position.xy, 0., 1.);
      }`,
    fragmentShader: `
      varying vec2 tex;
      uniform sampler2D picture;
      vec4 readAt(vec2 uv) {
        return sRGBTransferOETF(texture2D(picture, uv));
      }
      float light(vec3 rgb) {
        return dot(rgb, vec3(.27, .58, .15));
      }
      vec3 ramp(float v, vec3 low, vec3 mid, vec3 high) {
        return mix(mix(low, mid, min(1., v * 2.)), high, max(0., v * 2. - 1.)) / 255.;
      }
      void main() {
        vec4 sampleColor = readAt(tex);
        if (sampleColor.a < .05) { gl_FragColor = sampleColor; return; }
        vec3 rgb = sampleColor.rgb;
        vec2 px = 1. / vec2(textureSize(picture, 0));
        float v = light(rgb);
        float left = light(readAt(tex - vec2(px.x, 0.)).rgb);
        float top = light(readAt(tex + vec2(0.,px.y)).rgb);
        float right = light(readAt(tex + vec2(px.x,0.)).rgb);
        float bottom = light(readAt(tex - vec2(0.,px.y)).rgb);
        // Ink on the darker side of seams, a single lit edge on top/left.
        float edge = max(max(left, top), max(right, bottom)) - v;
        float rim = v - min(left, top);
        float dither = mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.) - .5;
        float l = clamp(v * 1.18 - .025 + .044 * dither
          + .085 * smoothstep(.12,.32,rim) - .18 * smoothstep(.09,.27,edge), 0., 1.);
        l = floor(l * 11. + .5) / 11.;
        vec3 ink = vec3(10,11,24);
        vec3 steel = ramp(l,ink,vec3(84,103,128),vec3(223,237,242));
        vec3 copper = ramp(l,ink,vec3(160,83,57),vec3(255,224,163));
        vec3 gold = ramp(l,ink,vec3(204,116,49),vec3(255,245,192));
        vec3 ice = ramp(l,ink,vec3(32,137,171),vec3(185,255,251));
        vec3 green = ramp(l,ink,vec3(67,139,101),vec3(221,247,161));
        vec3 color = steel;
        if (rgb.r - rgb.b > .035) {
          color = (rgb.g - rgb.b > .09 && rgb.r - rgb.b > .21) ? gold : copper;
          if (rgb.g > rgb.r) color = green;
        } else if (rgb.g - rgb.r > .045) {
          color = rgb.g > rgb.b + .015 ? green : ice;
        } else if (rgb.b - rgb.r > .09) color = ice;
        if (rgb.r - rgb.g > .25 && rgb.g < .4) color = vec3(.98,.30,.15);
        gl_FragColor = vec4(color * sampleColor.a, sampleColor.a);
      }`,
  });
  const quad = new FullScreenQuad(material);
  return {
    draw(renderer: WebGLRenderer, scene: Scene, camera: Camera) {
      target.setSize(renderer.domElement.width, renderer.domElement.height);
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      quad.render(renderer);
    },
    dispose() {
      target.dispose();
      material.dispose();
      quad.dispose();
    },
  };
}
