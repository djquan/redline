import * as THREE from 'three';
import { swatch } from './wardrobe';

export type Wear = 'dented' | 'broken' | 'shattered';

/** Wear sits on the clone. A second bearer can still have a pristine shield. */
export function scar(shield: THREE.Object3D, wear: Wear, steel: boolean) {
  if (wear === 'shattered') {
    const { panel, finish } = swatch('shattered-shield');
    shield.children.forEach(part => { part.visible = false; });
    // The arm straps and one torn corner are all that survive the blow.
    panel('#553225', 0.27, 0.34, 0.082, 0, 0, -0.04, -0.25);
    panel('#bd824b', 0.06, 0.42, 0.095, 0.06, 0, -0.04, -0.25);
    panel('#54362d', 0.24, 0.063, 0.064, -0.16, -0.08, -0.055, 0.54);
    shield.add(finish());
    return;
  }
  // Trace the face once, before the model is attached to the wrist. A
  // flat decal would float above the rim and vanish under the round boss.
  const positions: number[] = [], colors: number[] = [];
  shield.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  ray.ray.direction.set(0, 0, -1);
  const face = (x: number, y: number) => {
    ray.ray.origin.set(x * shield.scale.x, y * shield.scale.y, 1);
    const hit = ray.intersectObject(shield)[0];
    if (hit) return shield.worldToLocal(hit.point).add(new THREE.Vector3(0, 0, 0.009));
  };
  const dark = new THREE.Color('#291519'), edge = new THREE.Color(steel ? '#fff2cb' : '#ffc17c');
  const crack = (width: number, path: [number, number][]) => {
    let last: THREE.Vector3[] | undefined;
    for (let i = 1; i < path.length; i++) {
      const [x, y] = path[i - 1]!, [endX, endY] = path[i]!;
      const count = Math.ceil(Math.hypot(endX - x, endY - y) * 42);
      for (let n = i === 1 ? 0 : 1; n <= count; n++) {
        const fx = x + (endX - x) * n / count, fy = y + (endY - y) * n / count;
        const row = [-0.5, 0.5, 0.83].map(t => face(fx + t * width, fy));
        if (!row.every(p => !!p)) { last = undefined; continue; }
        if (last) for (const k of [0, 1]) {
          const points = [last[k]!, row[k]!, row[k + 1]!, last[k]!, row[k + 1]!, last[k + 1]!];
          for (const p of points) { positions.push(p.x, p.y, p.z); colors.push(...(k ? edge : dark).toArray()); }
        }
        last = row;
      }
    }
  };
  crack(0.043, [[-0.12, 0.33], [-0.24, 0.17], [-0.31, 0.03]]);
  crack(0.021, [[-0.23, 0.28], [-0.32, 0.13]]);
  if (wear === 'broken') {
    crack(0.064, [[0.2, 0.46], [0.04, 0.09], [0.17, -0.05], [0.03, -0.19], [0.06, -0.23], [-0.063, -0.46]]);
    crack(0.046, [[0.17, -0.05], [0.22, -0.14], [0.38, -0.18]]);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const mark = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  mark.name = wear + '-shield';
  shield.add(mark);
}

// Deliberately unlit. A guard needs to read in a dark tunnel and through a
// pillar, just like the active rider's ring. One draw per pair of riders.
export function enamel(g: THREE.Group, through = false) {
  g.traverse(part => {
    if (!(part instanceof THREE.Mesh)) return;
    part.material.dispose();
    part.material = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, depthTest: !through });
    part.castShadow = part.receiveShadow = false;
    part.renderOrder = 6;
  });
  return g;
}

export function guardLink() {
  const { panel, finish } = swatch('guard-link');
  for (const x of [-0.09, 0.09]) panel('#ffda7c', 0.052, 0.021, 1.06, x, 0, 0);
  panel('#ffda7c', 0.51, 0.036, 0.51, 0, 0.01, 0).rotation.y = Math.PI / 4;
  panel('#1a233d', 0.38, 0.044, 0.38, 0, 0.021, 0).rotation.y = Math.PI / 4;
  panel('#fff2be', 0.145, 0.054, 0.145, 0, 0.034, 0).rotation.y = Math.PI / 4;
  return enamel(finish(), true);
}

export function glassWard() {
  const { panel, finish } = swatch('glass-ward');
  for (const side of [-1, 1]) {
    panel('#7dcaff', 0.056, 0.56, 0.051, 0.37 * side, 0.125, 0, -0.12 * side);
    panel('#d3ffff', 0.06, 0.495, 0.051, 0.17 * side, -0.329, 0, -0.755 * side);
    panel('#c1faff', 0.06, 0.447, 0.051, 0.204 * side, 0.464, 0, 1.27 * side);
    panel('#77adff', 0.106, 0.106, 0.051, 0.241 * side, 0.12, 0, Math.PI / 4);
  }
  panel('#e3ffff', 0.2, 0.2, 0.067, 0, 0.12, 0, Math.PI / 4);
  panel('#7ddaff', 0.039, 0.65, 0.043, 0, 0.06, 0);
  const ward = enamel(finish());
  ward.position.set(0.76, 1.26, 0.98);
  ward.rotation.set(-0.19, 0.34, 0);
  return ward;
}

/** Short chips of brass or blue glass radiate in the plane of contact. */
export function impact(magic: boolean, still: boolean) {
  const vertices: number[] = [], colors: number[] = [];
  const white = new THREE.Color('#fffbea'), tint = new THREE.Color(magic ? '#66caff' : '#ffa438');
  // Asymmetric, pointed splinters. Keep the middle clear enough to see
  // whether the block landed on the front or the rim.
  for (const [i, length] of [0.75, 0.49, 0.89, 0.57, 0.47, 0.68, 0.51, 0.95, 0.54, 0.73, 0.44].entries()) {
    const a = i * 2 * Math.PI / 11 + (i % 3) * 0.08, x = Math.cos(a), y = Math.sin(a);
    const base = length * 0.35, width = length * 0.074;
    vertices.push(x * base - y * width, y * base + x * width, 0, x * base + y * width, y * base - x * width, 0, x * length, y * length, 0);
    colors.push(...white.toArray(), ...white.toArray(), ...tint.toArray());
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const burst = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthTest: false, depthWrite: false }));
  burst.name = 'shield-impact';
  burst.renderOrder = 6;
  const move = (t: number) => {
    burst.scale.setScalar(still ? 0.92 : 0.58 + 1.18 * (1 - (1 - t) ** 3));
    burst.material.opacity = 1 - t * t;
  };
  move(0);
  return { burst, move };
}
