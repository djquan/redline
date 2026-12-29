import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const mat = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
export const glow = (color: string, power = 1) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: power, roughness: 0.6 });

export function box(g: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y + h / 2, z);
  mesh.castShadow = mesh.receiveShadow = true;
  g.add(mesh);
  return mesh;
}
export function cyl(g: THREE.Object3D, r0: number, r1: number, h: number, x: number, y: number, z: number, m: THREE.Material, seg = 14): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m);
  mesh.position.set(x, y + h / 2, z);
  mesh.castShadow = mesh.receiveShadow = true;
  g.add(mesh);
  return mesh;
}

export function sign(lines: { text: string; size: number; color?: string; weight?: number }[], w: number, h: number, bg: string, dots: string[] = [], inset = 0.12): THREE.MeshStandardMaterial {
  const c = document.createElement('canvas');
  c.width = 512; c.height = Math.round((512 * h) / w);
  const g = c.getContext('2d')!;
  g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
  let y = c.height * inset;
  for (const l of lines) { g.fillStyle = l.color ?? '#f4f1ea'; g.font = `${l.weight ?? 700} ${l.size}px Overpass, sans-serif`; g.textBaseline = 'top'; g.fillText(l.text, 34, y, c.width - 68 - (dots.length ? dots.length * 70 : 0)); y += l.size * 1.2; }
  dots.forEach((d, i) => { g.fillStyle = d; g.beginPath(); g.arc(c.width - 60 - i * 70, c.height - 50, 26, 0, 7); g.fill(); });
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.55, roughness: 0.6 });
}

/** A palette lets plain, identically finished solids share a draw call across colors.
 * Named parts and transparent layers stay independent. */
export function batchSolids(root: THREE.Group, palette: readonly THREE.MeshStandardMaterial[] = []) {
  const parts = new Map<string, THREE.Mesh[]>();
  const paint = new Map<THREE.Material, THREE.Color>(palette.map(m => [m, m.color]));
  root.updateMatrixWorld(true);
  const collect = (o: THREE.Object3D) => {
    if (o.name || !o.visible) return;
    if (o instanceof THREE.Mesh && !Array.isArray(o.material) && !o.material.transparent &&
        (o.geometry instanceof THREE.BoxGeometry || o.geometry instanceof THREE.CylinderGeometry ||
          (paint.has(o.material) && (o.geometry instanceof THREE.TubeGeometry || o.geometry instanceof THREE.TorusGeometry ||
            o.geometry instanceof THREE.CapsuleGeometry || o.geometry instanceof THREE.SphereGeometry ||
            o.geometry instanceof THREE.DodecahedronGeometry)))) {
      // Flat tree crowns have no index. Keep them separate from indexed branches.
      const id = `${paint.has(o.material) ? 'paint' : o.material.id}:${!!o.geometry.index}:${o.castShadow}:${o.receiveShadow}`;
      const group = parts.get(id);
      if (group) group.push(o);
      else parts.set(id, [o]);
    }
    o.children.forEach(collect);
  };
  root.children.forEach(collect);
  const inverse = root.matrixWorld.clone().invert();
  // Keep some spatial culling for big sets, such as the station's vaulted roof.
  const limit = 56;
  for (const group of parts.values()) for (let i = 0; i + 2 < group.length; i += limit) {
    const pieces = group.slice(i, i + limit), first = pieces[0]!;
    const geometry = mergeGeometries(pieces.map(p => {
      const shape = p.geometry.clone().applyMatrix4(inverse.clone().multiply(p.matrixWorld));
      const color = Array.isArray(p.material) ? undefined : paint.get(p.material);
      if (color) {
        const rgb = new Float32Array(shape.getAttribute('position').count * 3);
        for (let offset = 0; offset < rgb.length; offset += 3) color.toArray(rgb, offset);
        shape.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
      }
      return shape;
    }));
    if (!geometry) continue;
    let material = first.material;
    if (material instanceof THREE.MeshStandardMaterial && paint.has(material)) {
      const tint = material.clone();
      tint.color.setScalar(1);
      tint.vertexColors = true;
      material = tint;
    }
    const fused = new THREE.Mesh(geometry, material);
    fused.castShadow = first.castShadow;
    fused.receiveShadow = first.receiveShadow;
    for (const part of pieces) part.removeFromParent();
    root.add(fused);
  }
  return root;
}
