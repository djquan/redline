import * as THREE from 'three';
import { CAMERA_OFFSET } from './projection';

const paint = (color: string) => {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, depthWrite: false, toneMapped: false });
  m.forceSinglePass = true;
  return m;
};

const BELL = 3.8, DIAL = 1.55, CENTER = 1.12, TICKET = 2.2;

export function signCenters(id: string, from: THREE.Vector3, targets: THREE.Vector3[], point?: THREE.Vector3) {
  if (id === 'fold-the-map' && point) return [from.clone().setY(3.6), point.clone().setY(1.45)];
  if (id === 'promised-return') return targets.map(t => t.clone().setY(t.y + TICKET));
  if (id === 'whistle-stop') return [from.clone().setY(from.y + 1.4), ...targets];
  if (id === 'dawn-bell') return [from.clone().setY(from.y + BELL)];
  if (id === 'miss-a-beat') return targets.map(t => t.clone().setY(t.y + DIAL));
  if (id === 'gravity-well' && point) return [point.clone().setY(CENTER)];
  return [];
}

export class CastSign extends THREE.Group {
  readonly center = new THREE.Vector3();
  /** Half-size in world units for paper signs that briefly cover a rider. */
  mask?: { w: number; h: number };

  constructor(name: string, at: THREE.Vector3) {
    super();
    this.name = name;
    this.position.copy(at);
    this.center.copy(at);
  }
}

function sign(name: string, at: THREE.Vector3, still: boolean, color: string) {
  const root = new CastSign(name, at);
  const light = paint('#fff8cf'), ink = paint('#321635'), trim = paint(color);
  const phase = (k: number) => {
    const fade = Math.min(1, 8 * k, 4 * (1 - k));
    light.opacity = trim.opacity = fade;
    ink.opacity = 0.9 * fade;
    return still ? 0.45 : k;
  };
  return { root, light, ink, trim, phase };
}

/** Debris starts at the edge of the burst, picks up speed and vanishes into the core. */
export function gravityWell(at: THREE.Vector3, still: boolean, color: string) {
  const { root, light, ink, trim, phase } = sign('gravity-well', at, still, color);
  root.center.y = root.position.y = CENTER;
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.76, 1), ink);
  const orbit = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.064, 6, 42), trim);
  const crossing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.038, 6, 42), light);
  const dust = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.16), trim, 21);
  const pose = new THREE.Object3D();
  root.add(core, orbit, crossing, dust);
  dust.frustumCulled = false;
  return { root, life: 1.18, tick(k: number) {
    const t = phase(k);
    const pulse = Math.min(1, t * 4, 5 * (1 - t));
    core.scale.setScalar(pulse);
    orbit.rotation.set(1.4, t * 5.4, 0.24);
    crossing.rotation.set(-0.7, -t * 3.2, 0);
    orbit.scale.setScalar(pulse + 2.4 * (1 - t) ** 3);
    crossing.scale.setScalar(1.24 * pulse);
    for (let i = 0; i < dust.count; i++) {
      const u = Math.min(1, t * 1.32 - (i % 7) / 21);
      const a = i * 2.4 + 6 * u * u, radius = (1 - u) * 4;
      pose.position.set(Math.cos(a) * radius, 0.84 * Math.sin(i + 3 * t), Math.sin(a) * radius);
      pose.rotation.set(i, a, u * 8);
      pose.scale.setScalar(Math.max(0, Math.min(1, u * 8, 7 * (1 - u))));
      pose.updateMatrix();
      dust.setMatrixAt(i, pose.matrix);
    }
    dust.instanceMatrix.needsUpdate = true;
  } };
}

/** A brass station bell rocks against its clapper. Two pulses run down to the platform. */
export function dawnBell(at: THREE.Vector3, still: boolean, color: string) {
  const { root, light, ink, trim, phase } = sign('dawn-bell', at, still, color);
  // A nested Group resets the render order and lets the transparent floor paint over the bell.
  const bell = new THREE.Object3D();
  bell.position.y = BELL;
  root.center.y += BELL;
  bell.rotation.y = Math.PI / 4;
  const profile = [[0.01, 0.1], [0.32, 0.02], [0.5, -0.18], [0.57, -0.78], [0.78, -1.05], [0.78, -1.14]];
  const brass = new THREE.Mesh(new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 20), trim);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.77, 0.065, 6, 24), light);
  lip.rotation.x = Math.PI / 2;
  lip.position.y = -1.12;
  const hinge = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.06, 6, 14), light);
  hinge.position.y = 0.18;
  const clapper = new THREE.Mesh(new THREE.IcosahedronGeometry(0.19, 1), ink);
  clapper.position.y = -1.24;
  bell.add(brass, lip, hinge, clapper);
  const waves = [light, trim].map(m => new THREE.Mesh(new THREE.RingGeometry(0.966, 1, 48), m));
  root.add(bell, ...waves);
  return { root, life: 1.32, tick(k: number) {
    const t = phase(k);
    const swing = Math.sin(t * 12) * (1 - t);
    bell.rotation.z = swing * 0.74;
    clapper.position.x = -swing * 0.41;
    bell.scale.setScalar(Math.min(1, t * 6, (1 - t) * 5));
    waves.forEach((wave, i) => {
      const u = Math.max(0, t - i * 0.23);
      wave.scale.setScalar(6 * Math.sin(Math.PI * u / 2));
      wave.position.y = 2.64 * (1 - u) ** 4 - at.y + 0.13;
      wave.rotation.x = -Math.PI / 2;
    });
  } };
}

/** A clock with a missing beat. The hand sticks just before the gap and jumps past it. */
export function missedBeat(at: THREE.Vector3, still: boolean, color: string) {
  const { root, light, ink, trim, phase } = sign('miss-a-beat', at, still, color);
  root.position.y += DIAL;
  root.center.copy(root.position);
  root.lookAt(root.position.clone().add(CAMERA_OFFSET));
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.82, 32), ink);
  const rim = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.83, 32, 1, 0.32, 2 * Math.PI - 0.64), trim);
  const marks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.058, 0.14, 0.03), light, 11);
  for (let i = 0; i < marks.count; i++) {
    const a = (i + 1) * Math.PI / 6;
    marks.setMatrixAt(i, new THREE.Matrix4().makeRotationZ(a - Math.PI / 2).setPosition(0.61 * Math.cos(a), 0.61 * Math.sin(a), 0.01));
  }
  const hand = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.083, 0.04).translate(0.26, 0, 0.04), light);
  const pin = new THREE.Mesh(new THREE.CircleGeometry(0.12, 12), trim);
  pin.position.z = 0.08;
  root.add(dial, rim, marks, hand, pin);
  return { root, life: 1.08, tick(k: number) {
    const t = phase(k);
    root.scale.setScalar(Math.min(1, t * 7, (1 - t) * 5));
    hand.rotation.z = t < 0.4 ? 2.6 - t * 5.5 : t < 0.6 ? 0.4 : -0.4 - (t - 0.6) * 6;
    rim.scale.setScalar(1 + Math.max(0, t - 0.55) * 0.7);
  } };
}

/** Three pressure waves fan out from the whistle. Stop each ray at the edge of the spell's actual footprint. */
export function whistleStop(from: THREE.Vector3, point: THREE.Vector3, cells: THREE.Vector3[], unit: number, still: boolean, color: string) {
  const { root, light, trim, phase } = sign('whistle-stop', from, still, color);
  const bearing = Math.atan2(point.x - from.x, point.z - from.z);
  const facing = Math.round(bearing / (Math.PI / 4)) * Math.PI / 4;
  const count = 32, step = Math.PI / (count * 2);
  const rays = Array.from({ length: count }, (_, i) => {
    const angle = facing + (i - count / 2 + 0.5) * step;
    const x = Math.sin(angle), z = Math.cos(angle);
    let limit = unit * 0.5;
    for (const cell of cells) {
      const dx = cell.x - from.x, dz = cell.z - from.z;
      if (Math.abs(dx * z - dz * x) <= unit * 0.6) limit = Math.max(limit, dx * x + dz * z + 0.42);
    }
    return { x, z, angle, limit };
  });
  const main = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.18, 0.32), trim, count * 3);
  const rim = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.09, 0.09), light, count * 3);
  main.frustumCulled = rim.frustumCulled = false;
  root.add(main, rim);
  const pose = new THREE.Object3D();
  const span = Math.max(...rays.map(r => r.limit));
  return { root, life: 0.88, tick(k: number) {
    const t = phase(k);
    for (let i = 0; i < 3; i++) {
      const d = span * (1.42 * t - i * 0.18);
      for (const [j, ray] of rays.entries()) {
        const fade = Math.max(0, Math.min(1, d - 0.35, ray.limit - d));
        pose.rotation.y = ray.angle;
        pose.position.set(ray.x * d, 0.3 + 0.18 * i, ray.z * d);
        pose.scale.set(Math.max(0, d * step * 1.04), fade, fade);
        pose.updateMatrix();
        main.setMatrixAt(i * count + j, pose.matrix);
        pose.translateZ(-0.27);
        pose.updateMatrix();
        rim.setMatrixAt(i * count + j, pose.matrix);
      }
    }
    main.instanceMatrix.needsUpdate = rim.instanceMatrix.needsUpdate = true;
  } };
}

/** A clipped return ticket. A cross stamps the middle as the ward takes hold. */
export function promisedReturn(at: THREE.Vector3, still: boolean, color: string) {
  const { root, light, ink, trim, phase } = sign('promised-return', at, still, color);
  root.position.y += TICKET;
  root.center.copy(root.position);
  root.lookAt(root.position.clone().add(CAMERA_OFFSET));
  const outline = new THREE.Shape();
  outline.moveTo(-1, -0.62);
  outline.lineTo(1, -0.62);
  outline.lineTo(1, -0.19);
  outline.absarc(1, 0, 0.19, -Math.PI / 2, Math.PI / 2, true);
  outline.lineTo(1, 0.62);
  outline.lineTo(-1, 0.62);
  outline.lineTo(-1, 0.19);
  outline.absarc(-1, 0, 0.19, Math.PI / 2, -Math.PI / 2, true);
  outline.closePath();
  const face = new THREE.Mesh(new THREE.ShapeGeometry(outline, 6), trim);
  const back = new THREE.Mesh(face.geometry, ink);
  back.scale.set(1.08, 1.13, 1);
  back.position.z = -0.06;
  const medallion = new THREE.Mesh(new THREE.CircleGeometry(0.49, 24), ink);
  medallion.position.z = 0.04;
  const cross = new THREE.Object3D();
  cross.add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.72, 0.03), light),
    new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.22, 0.03), light));
  cross.position.z = 0.08;
  root.add(back, face, medallion, cross);
  return { root, life: 1.03, tick(k: number) {
    const t = phase(k);
    root.scale.setScalar(Math.min(1, 6 * t, 4 * (1 - t)));
    root.rotation.z = -0.18 + 0.42 * (1 - t) ** 3;
    cross.visible = t > 0.22;
    cross.scale.setScalar(1 + 2 * Math.max(0, 1 - 6 * (t - 0.22)));
  } };
}

/** The violet route joins the two edges on alternating mountain and valley folds. */
export function foldMap(at: THREE.Vector3, arriving: boolean, still: boolean, color: string) {
  const { root, light, ink, trim, phase } = sign('fold-the-map', at, still, color);
  root.mask = { w: 1.6, h: 1 };
  // The map passes in front of the staff and anything the rider is carrying.
  light.depthTest = ink.depthTest = trim.depthTest = false;
  trim.color.set('#ae40de');
  root.position.y = 1.45;
  root.center.copy(root.position);
  root.lookAt(root.position.clone().add(CAMERA_OFFSET));
  root.translateZ(1.16);
  const panels = Array.from({ length: 4 }, (_, i) => {
    const leaf = new THREE.Object3D(), slope = i === 1 ? 1 : i === 2 ? -1 : 0;
    const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 1.88), ink);
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 1.79), light);
    paper.position.z = 0.016;
    const line = new THREE.Mesh(new THREE.PlaneGeometry(slope ? 1.055 : 0.75, 0.14), trim);
    edge.renderOrder = 1;
    paper.renderOrder = 2;
    line.renderOrder = 3;
    line.rotation.z = slope * Math.PI / 4;
    line.position.set(0, slope ? 0 : -0.373, 0.033);
    leaf.add(edge, paper, line);
    if (!slope) {
      const dot = new THREE.Mesh(new THREE.CircleGeometry(0.195, 16), ink);
      dot.renderOrder = 4;
      dot.position.set(0, -0.373, 0.05);
      leaf.add(dot);
    }
    root.add(leaf);
    return leaf;
  });
  return { root, life: 1.12, tick(k: number) {
    const t = phase(k);
    const open = still ? 1 : Math.max(0, Math.min(1, (t - (arriving ? 0.26 : 0)) * 4.8, ((arriving ? 1 : 0.72) - t) * 5));
    root.visible = open > 0.01;
    const turn = 1.48 - 1.14 * open;
    for (const [i, leaf] of panels.entries()) {
      leaf.rotation.y = i % 2 ? turn : -turn;
      leaf.position.x = (i - 1.5) * 0.75 * Math.cos(turn);
    }
    root.scale.setScalar(0.55 + open * 0.45);
  } };
}
