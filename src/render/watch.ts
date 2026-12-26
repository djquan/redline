import * as THREE from 'three';
import type { Look } from '../rules/look';
import type { Insets } from './stage';
import { batchSolids, box, cyl, mat } from './solids';

/** The brothers stamped the barrel from opposite ends. */
function nameplate() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 104;
  const ctx = canvas.getContext('2d')!;
  const gold = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gold.addColorStop(0, '#ffedac');
  gold.addColorStop(0.43, '#efb754');
  gold.addColorStop(1, '#ad6025');
  ctx.fillStyle = gold;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.font = 'bold 67px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.translate(256, 52);
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = '#ffdf8d';
    ctx.fillText('COYLE', -127, 26, 222);
    ctx.fillStyle = '#471f13';
    ctx.fillText('COYLE', -127, 22, 222);
    ctx.rotate(Math.PI);
  }
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-7, -7, 14, 14);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 0.32), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  plate.name = 'watch-stamps';
  plate.position.z = 0.28;
  return plate;
}

function whistle() {
  const g = new THREE.Group(), gold = mat('#ffc251'), light = mat('#ffe297'), aged = mat('#a35425'), dark = mat('#3e1820'), red = mat('#dc2836');
  const tube = (x: number, w: number, a: number, b: number, m: THREE.Material) => {
    cyl(g, b, a, w, x, -w / 2, 0, m, 16).rotation.z = -Math.PI / 2;
  };
  tube(0, 1.87, 0.275, 0.275, gold);
  tube(-1.06, 0.35, 0.13, 0.268, gold);
  tube(-1.27, 0.13, 0.12, 0.12, light);
  box(g, 0.139, 0.1, 0.026, -1.014, -0.039, 0.224, dark).rotation.y = -0.38;
  for (const side of [-1, 1]) {
    tube(side * 0.82, 0.044, 0.283, 0.283, aged);
    tube(side * 0.89, 0.094, 0.309, 0.309, light);
  }
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.048, 6, 16), gold);
  loop.position.x = 1.068;
  g.add(loop);
  const cord = new THREE.CatmullRomCurve3([
    [1.17, 0.02, -0.1], [1.17, -0.09, 0.1], [1.37, -0.19, 0.15], [1.57, -0.69, 0.09],
    [1.55, -1.22, 0.02], [1.28, -1.35, -0.18], [1.06, -0.84, -0.4], [0.91, -0.25, -0.64],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(cord, 32, 0.047, 7), red));
  cyl(g, 0.072, 0.072, 0.16, 1.36, -0.27, 0.15, aged, 8).rotation.z = 0.84;
  g.add(nameplate());
  return batchSolids(g, [gold, light, aged, dark, red]);
}

/** Match the shot on M Street, down to which name Coyle puts his thumb over. */
export function watchInHand(look: Look, returning: boolean, animate: boolean) {
  const group = new THREE.Group(), hand = new THREE.Group(), thumb = new THREE.Group();
  const leather = mat(returning ? '#633938' : '#894527'), palm = mat(returning ? '#915347' : '#b6683f');
  const trim = mat(look.accent), cloth = mat(look.cloth), seam = mat('#5a2d29'), thread = mat('#ffc882');
  const pad = (parent: THREE.Group, x: number, y: number, z: number, w: number, h: number, d: number, m: THREE.Material) => {
    const part = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 9), m);
    part.scale.set(w, h, d);
    part.position.set(x, y, z);
    parent.add(part);
    return part;
  };

  pad(hand, 0, -0.34, -0.36, 1.14, 1.01, 0.39, leather);
  pad(hand, -0.06, -0.27, -0.28, 1.01, 0.85, 0.37, palm);
  for (let i = -5; i < 5; i++) {
    const angle = i * 0.175;
    const stitch = box(hand, 0.083, 0.023, 0.022, -0.06 + Math.sin(angle) * 0.92, -0.27 - Math.cos(angle) * 0.73, -0.047, thread);
    stitch.rotation.z = angle;
  }
  // The barrel sits in a dark fold of the glove.
  pad(hand, -0.04, 0.016, 0.076, 0.96, 0.306, 0.037, seam).rotation.z = 0.135;
  for (const [i, height] of [0.87, 1.18, 1.32, 1.11].entries()) {
    const x = (i - 1.5) * 0.51;
    const finger = new THREE.Group();
    finger.position.set(x, 0.11, -0.34);
    finger.rotation.z = -x * 0.2;
    hand.add(finger);
    cyl(finger, 0.244, 0.27, height - 0.17, 0, -0.14, 0, leather, 10);
    pad(finger, 0, height - 0.31, 0.09, 0.25, 0.32, 0.26, palm).rotation.x = 0.27;
    for (let j = -1; j <= 1; j++) box(finger, 0.064, 0.021, 0.021, j * 0.096, height - 0.43, 0.331 - Math.abs(j) * 0.024, thread);
  }
  const sleeve = new THREE.Group();
  sleeve.position.set(0, -1, -0.36);
  sleeve.rotation.z = -0.23;
  hand.add(sleeve);
  cyl(sleeve, 0.69, 1.05, 7, 0, -7, 0, cloth, 12);
  cyl(sleeve, 0.81, 0.85, 0.35, 0, -0.35, 0, seam, 12);
  for (const y of [-0.38, -0.08]) cyl(sleeve, 0.86, 0.86, 0.068, 0, y, 0, trim, 12);
  for (let i = -4; i <= 4; i++) {
    const angle = i * 0.23;
    box(sleeve, 0.084, 0.024, 0.024, Math.sin(angle) * 0.837, -0.193, Math.cos(angle) * 0.837, thread).rotation.y = angle;
  }
  const barrel = whistle();
  barrel.position.set(-0.05, 0.09, 0.394);
  barrel.rotation.z = 0.135;
  const materials = [leather, palm, cloth, seam, thread, trim];
  batchSolids(hand, materials);
  thumb.name = 'watch-thumb';
  pad(thumb, 0, 0, 0, 0.41, 0.53, 0.34, leather);
  pad(thumb, 0, 0.5, 0.15, 0.363, 0.55, 0.3, palm);
  for (let i = -2; i <= 2; i++) box(thumb, 0.069, 0.022, 0.022, 0.099 * i, 0.33, 0.445 - i * i * 0.013, thread);
  hand.add(barrel, batchSolids(thumb, materials));
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial({
    color: '#100e18', transparent: true, depthWrite: false, toneMapped: false,
  }));
  veil.renderOrder = 5;
  veil.position.z = -1.4;
  group.add(veil, hand);
  group.traverse(o => { o.castShadow = o.receiveShadow = false; });
  let elapsed = animate ? 0 : 1;
  return {
    group,
    tick(camera: THREE.OrthographicCamera, w: number, h: number, inset: Insets, dt: number, still: boolean) {
      elapsed = still ? 1 : Math.min(1, elapsed + dt);
      const lift = 1 - (1 - Math.min(1, elapsed / 0.42)) ** 3;
      const grip = returning ? THREE.MathUtils.smoothstep(elapsed, 0.33, 0.89) : 0;
      thumb.position.set(1.02 - 0.265 * grip, -0.49 + 0.34 * grip, 0.03 + 0.78 * grip);
      thumb.rotation.z = -0.42 + 1.26 * grip;
      hand.position.y = -1.4 * (1 - lift);
      hand.rotation.z = (1 - lift) * 0.18;
      veil.material.opacity = 0.6 * lift;

      // Stay inside the dialogue-safe rectangle even as the underlying camera pans.
      const unit = (camera.top - camera.bottom) / h;
      const size = Math.max(1, Math.min((w - inset.left - inset.right) / 4.25, (h - inset.top - inset.bottom) / 3.52, 160));
      group.scale.setScalar(unit * size);
      group.quaternion.copy(camera.quaternion);
      group.position.set(
        (camera.left + camera.right + (inset.left - inset.right) * unit) / 2,
        (camera.top + camera.bottom + (inset.bottom - inset.top) * unit) / 2, -20,
      ).applyMatrix4(camera.matrixWorld);
      veil.scale.set(2 * w / size, 2 * h / size, 1);
    },
  };
}
