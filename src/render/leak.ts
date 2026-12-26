import * as THREE from 'three';
import type { Pt } from '../rules/grid';
import { UNIT } from './ground';
import { batchSolids, box, cyl, mat, sign } from './solids';

/** The October work order is still attached to the shutoff valve.
 * All of the hardware and the pail fit on the pylon's blocked square. */
function standpipe() {
  const g = new THREE.Group();
  const iron = mat('#37313b'), copper = mat('#b87549'), oxide = mat('#427e73'), red = mat('#bd2a21');
  const rim = mat('#ebc18b'), orange = mat('#f57c20'), paint = mat('#ffe7af'), water = mat('#78c1d3');
  const x = -0.31, z = 0.673;
  cyl(g, 0.14, 0.14, 3.62, x, 0.02, z, copper, 10);
  for (const [y, m] of [[0, iron], [0.37, oxide], [1.58, iron], [1.92, oxide], [3.33, iron]] as const) {
    cyl(g, 0.177, 0.177, 0.16, x, y, z, m, 10);
    cyl(g, 0.184, 0.184, 0.031, x, y + 0.04, z, rim, 10);
  }
  for (const y of [0.86, 2.19, 3.43]) {
    box(g, 0.34, 0.11, 0.35, x, y, 0.64, iron);
    box(g, 0.38, 0.075, 0.06, x, y + 0.02, 0.82, rim);
  }
  // Wheel and spokes turned towards the platform.
  const wheel = new THREE.Group();
  wheel.position.set(x, 1.83, 0.927);
  g.add(wheel);
  wheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.303, 0.052, 6, 16), red));
  for (let j = 0; j < 3; j++) box(wheel, 0.07, 0.58, 0.065, 0, -0.29, 0, red).rotation.z = j * Math.PI / 3;
  cyl(wheel, 0.102, 0.102, 0.29, 0, -0.145, -0.102, iron, 8).rotation.x = Math.PI / 2;
  cyl(wheel, 0.068, 0.068, 0.05, 0, -0.025, 0.055, rim, 6).rotation.x = Math.PI / 2;
  // Two elbows and an oxidised coupling with a gap in the underside.
  const bend = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.14, 10, 8, Math.PI / 2), copper);
  bend.rotation.z = Math.PI / 2;
  bend.position.set(x + 0.22, 3.64, z);
  g.add(bend);
  cyl(g, 0.14, 0.14, 0.82, 0.32, 3.45, z, copper, 10).rotation.z = Math.PI / 2;
  for (const [a, m] of [[0.41, oxide], [0.55, iron], [0.68, rim]] as const) {
    cyl(g, 0.197, 0.197, 0.12, a, 3.8, z, m, 10).rotation.z = Math.PI / 2;
  }
  box(g, 0.2, 0.2, 0.22, 0.72, 3.75, z, iron);
  cyl(g, 0.044, 0.018, 0.176, 0.49, 3.577, 0.705, water, 7);
  cyl(g, 0.122, 0.122, 0.715, 0.724, 3.5, 0.318, copper, 10).rotation.x = Math.PI / 2;
  cyl(g, 0.175, 0.175, 0.21, 0.72, 3.75, 0, oxide, 8);
  cyl(g, 0.117, 0.117, 1.91, 0.72, 1.87, 0, copper, 10);
  for (const y of [1.78, 2.82]) box(g, 0.4, 0.12, 0.314, 0.665, y, 0, iron);
  // Work tag on a hook below the wheel.
  box(g, 0.025, 0.395, 0.029, x, 1.205, 0.942, rim);
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.63, 0.68), sign([
    { text: 'OCT', size: 183, color: '#552023' }, { text: 'REPAIR', size: 105, color: '#823a24' },
  ], 0.63, 0.68, '#f9d580'));
  tag.name = 'october-repair';
  tag.rotation.set(-0.2, 0.33, -0.15);
  tag.position.set(-0.317, 0.899, 1.006);
  g.add(tag);
  // A high-vis bucket with a wire handle. Water only appears inside its rim.
  const bx = 0.592, bz = 0.692;
  cyl(g, 0.293, 0.224, 0.6, bx, 0.018, bz, orange, 12);
  cyl(g, 0.282, 0.265, 0.104, bx, 0.34, bz, paint, 12);
  cyl(g, 0.304, 0.304, 0.067, bx, 0.573, bz, iron, 12);
  cyl(g, 0.266, 0.266, 0.013, bx, 0.641, bz, water, 12);
  box(g, 0.149, 0.007, 0.027, bx + 0.057, 0.656, bz, paint).rotation.y = Math.PI / 4;
  box(g, 0.07, 0.007, 0.027, bx + 0.124, 0.656, bz + 0.039, paint).rotation.y = Math.PI / 4;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.287, 0.022, 5, 12, Math.PI), rim);
  handle.position.set(bx, 0.539, bz);
  handle.rotation.x = 2.45;
  g.add(handle);
  const pipe = batchSolids(g, [iron, copper, oxide, red, rim, orange, paint, water]);
  pipe.name = 'leaking-pipe';
  return pipe;
}

/** One drop and impact ring per 2×2 spill, plus the one in the bucket.
 * The encounter decides where it's wet, even on a resumed turn. */
export function platformLeak(post: THREE.Object3D) {
  post.add(standpipe());
  const group = new THREE.Group();
  const drops = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial({
    color: '#ccf8ff', transparent: true, opacity: 0.87, depthWrite: false,
  }), 7);
  drops.name = 'ceiling-drips';
  const rings = new THREE.InstancedMesh(new THREE.RingGeometry(0.88, 1, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({
    color: '#d1f8ff', transparent: true, opacity: 0.81, depthWrite: false,
  }), 7);
  rings.name = 'splash-rings';
  for (const mesh of [drops, rings]) {
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.renderOrder = 2;
    group.add(mesh);
  }
  const bucket = { x: post.position.x + 0.49, z: post.position.z + 0.705, y: 0.66, fall: 3.02, phase: 0 };
  const sources = [bucket], matrix = new THREE.Matrix4();
  let frozen = false;
  function wet(cells: readonly Pt[]) {
    sources.length = 1;
    // A single even-even cell in each patch, independent of cell ordering.
    for (const p of cells) {
      if (p.x % 2 || p.y % 2 || sources.length === drops.instanceMatrix.count) continue;
      const phase = Math.abs(Math.sin(p.x * 17.8 + p.y * 3.2));
      sources.push({ x: (p.x + 0.32 + 0.34 * phase) * UNIT, y: 0.046, z: (p.y + 0.56) * UNIT, fall: 5.35, phase });
    }
    frozen = false;
  }
  function tick(t: number, still: boolean) {
    if (still && frozen) return;
    frozen = still;
    let falling = 0, splashing = 0;
    for (const source of sources) {
      const { x, y, z, fall, phase } = source;
      const age = still ? (source === bucket ? 0.4 : 0.84) : (t * (0.85 + phase * 0.38) + phase) % 1;
      if (age < 0.56) {
        const f = age / 0.56;
        matrix.makeScale(0.044, 0.064 + f * 0.139, 0.044).setPosition(x, y + fall * (1 - f * f), z);
        drops.setMatrixAt(falling++, matrix);
      } else {
        const radius = (source === bucket ? 0.13 : 0.53) * (age - 0.56) / 0.44;
        matrix.makeScale(radius, 1, radius).setPosition(x, y, z);
        rings.setMatrixAt(splashing++, matrix);
      }
    }
    drops.count = falling; rings.count = splashing;
    drops.instanceMatrix.needsUpdate = rings.instanceMatrix.needsUpdate = true;
  }
  return { group, wet, tick };
}
