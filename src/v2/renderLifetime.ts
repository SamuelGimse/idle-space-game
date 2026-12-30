import {
  type Material,
  Mesh,
  type Object3D,
  type WebGLRenderer,
} from 'three';

// A cached ship or crew material can outlive many canvases. Three registers
// a renderer-specific dispose listener on it the first time it is drawn.
// Retain just the reusable materials, never the old models or sector objects.
export function renderLifetime() {
  const materials = new Set<Material>();
  function remember(mesh: Mesh) {
    if (Array.isArray(mesh.material)) {
      for (const material of mesh.material) materials.add(material);
    } else materials.add(mesh.material);
  }
  function rememberTree(root: Object3D) {
    root.traverse((o) => {
      if (o instanceof Mesh) remember(o);
    });
  }
  function finish(renderer: Pick<WebGLRenderer, 'dispose' | 'forceContextLoss'>) {
    for (const material of materials) material.dispose();
    materials.clear();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return { remember, rememberTree, finish };
}
