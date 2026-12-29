import * as THREE from 'three';
import type { Line } from '../story/plover';
import { release } from './assets';
import { closeUp, e, frame, reachWith, type Performer } from './performance';
import { box, glow, mat, sign } from './solids';
import { steamRibbon } from './steam';
import { swatch } from './wardrobe';

const { smoothstep } = THREE.MathUtils;
const brass = '#edac4b', ink = '#262639', copper = '#aa5036';

interface Ride {
  group: THREE.Group;
  height: number;
  framing: ReturnType<typeof frame>;
  tick(t: number): void;
  push?(): void;
}

/** The cheeks of the bell frame the rider. */
function divingBell() {
  const { round, cord, oval, panel, finish } = swatch('brass-bell');
  const enamel = '#166478', lip = '#ffdd79';
  round(ink, 1.46, 1.54, 0.22, 0, -0.12, 0);
  round(brass, 1.47, 1.49, 0.09, 0, -0.03, 0);
  round(enamel, 1.41, 1.4, 0.3, 0, 0.13, 0);
  round(brass, 1.44, 1.44, 0.065, 0, 0.29, 0);
  for (let n = 0; n < 14; n++) {
    const a = n * Math.PI / 7;
    oval(lip, 0.066, 0.066, 0.066, Math.sin(a) * 1.405, 0.135, Math.cos(a) * 1.405);
  }
  for (const side of [-1, 1]) {
    const x = side * 1.27;
    round(enamel, 0.24, 0.27, 2.45, x, 1.43, -0.25);
    for (const y of [0.5, 2.39]) round(brass, 0.28, 0.28, 0.13, x, y, -0.25);
    cord(brass, 0.082, [[x, 0.3, 0.31], [x, 1.7, 0.31], [x * 0.89, 2.42, 0.21], [x * 0.5, 2.86, 0]]);
    panel(copper, 0.26, 0.46, 0.23, x, 1.33, 0.29);
  }
  round(enamel, 1.49, 1.49, 0.22, 0, 2.7, -0.51);
  round(brass, 1.5, 1.5, 0.09, 0, 2.57, -0.51);
  round(copper, 0.97, 1.45, 0.42, 0, 3.01, -0.51);
  round(brass, 0.32, 1, 0.21, 0, 3.31, -0.51);
  round(ink, 0.29, 0.35, 0.35, 0, 3.53, -0.51);
  cord(enamel, 0.125, [[0, 3.62, -0.51], [0, 4.12, -0.51], [0.83, 4.87, -0.67], [1.51, 7, -0.55]]);
  const group = finish();
  const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), glow('#b4faff', 0.82), 15);
  const transform = new THREE.Matrix4();
  group.add(bubbles);
  return { group, height: 0.33, framing: frame(5.8, 5.62),
    tick(t: number) {
      group.position.y = 2.16 * (1 - smoothstep(t, 0, 1.58)) + 0.12 + 0.075 * Math.sin(t * 2.8);
      for (let i = 0; i < bubbles.count; i++) {
        const age = (t * 0.57 + i * 0.127) % 1;
        const r = (0.046 + i % 3 * 0.025) * Math.sin(age * Math.PI);
        transform.makeScale(r, r, r).setPosition((i % 2 ? 1 : -1) * (1.56 + 0.18 * Math.sin(8 * age + i)), 2.7 * age, 0.42 + 0.33 * Math.cos(i));
        bubbles.setMatrixAt(i, transform);
      }
      bubbles.instanceMatrix.needsUpdate = true;
    },
  };
}

function walkingRoot() {
  const { cord, oval, finish } = swatch('walking-root');
  const bark = '#f5dea5', rind = '#be9057';
  cord(bark, 0.65, [[-9, -0.4, 0], [-6, 0.03, 0.31], [-2, 0.22, -0.14], [0, 0.24, 0], [1.7, 0.02, 0], [3.1, -0.75, 0]]);
  cord(rind, 0.073, [[-5, 0.42, 0.68], [-2.7, 0.15, 0.53], [-1.4, 0.46, 0.46], [0, 0.52, 0.56], [1.63, 0.22, 0.59], [2.72, -0.18, 0.31]]);
  for (const side of [-1, 1]) {
    const x = side * 1.63;
    cord(bark, 0.116, [[x / 2, 0, 0.11], [x, 0.53, -0.12], [x * 1.29, 1.66, -0.64], [x * 1.63, 2.14, -0.53]]);
    for (let i = 0; i < 6; i++) {
      oval(i % 2 ? '#639c43' : '#afe068', 0.42, 0.1, 0.2, x * (1.08 + i * 0.1) + (i % 2 ? -0.28 : 0.28), 0.78 + i * 0.27, -0.51).rotation.z = i % 2 ? -0.67 : 0.67;
    }
    oval('#fbbe38', 0.24, 0.26, 0.24, x * 1.45, 1.48, -0.26);
    oval('#ffe174', 0.151, 0.26, 0.15, x * 1.45, 1.68, -0.26);
  }
  const group = finish();
  const flowers = Array.from({ length: 7 }, (_, i) => {
    const bud = swatch('pear-blossom');
    for (let j = 0; j < 5; j++) {
      const a = j * Math.PI * 0.4;
      bud.oval('#ffeff4', 0.074, 0.085, 0.114, Math.cos(a) * 0.106, 0, Math.sin(a) * 0.106);
    }
    bud.oval('#f28d53', 0.08, 0.09, 0.08, 0, 0.025, 0);
    const flower = bud.finish();
    flower.position.set(-1.7 + i * 0.53, 0.61 - 0.046 * (i - 3) ** 2, 0.56);
    flower.rotation.x = 0.61;
    group.add(flower);
    return flower;
  });
  return { group, height: 0.87, framing: frame(7.2, 4.8),
    tick(t: number) {
      group.position.x = -1.57 + 2.41 * smoothstep(t, 0, 2.3);
      group.position.y = 0.1 + 0.1 * Math.sin(t * 3.3);
      flowers.forEach((f, i) => f.scale.setScalar(smoothstep(t, i * 0.22, i * 0.22 + 0.44)));
    },
  };
}

/** Vera has wired a sideways stop into the old service lift. */
function sidewaysLift(rider: Performer['actor']) {
  const { panel, round, finish } = swatch('sideways-lift');
  const orange = '#fa742e', cream = '#ffe083';
  panel(ink, 3.6, 0.29, 2.43, 0, 0, 0);
  panel(copper, 3.4, 0.11, 2.34, 0, 0.17, 0);
  for (let i = -5; i <= 5; i++) panel(cream, 0.16, 0.27, 0.04, i * 0.32, 0, 1.23, -0.35);
  for (const side of [-1, 1]) {
    const x = side * 1.53;
    panel(orange, 0.25, 3.36, 0.26, x, 1.68, -0.91);
    panel(ink, 0.34, 0.43, 0.39, x, 2.68, -0.91);
    for (const z of [-0.51, 0.89]) round(ink, 0.054, 0.054, 1.09, x, 0.76, z);
    for (const y of [0.86, 1.27]) panel(brass, 0.1, 0.12, 2, x, y, 0);
    round(copper, 0.16, 0.22, 1.54, x * 1.19, 0.91, -0.73);
  }
  panel(orange, 3.58, 0.72, 0.27, 0, 3.17, -0.91);
  panel(ink, 2.28, 0.083, 0.17, 0, 1.03, -0.96);
  const group = finish();
  box(group, 3.21, 0.51, 0.05, 0, 2.92, -0.73, sign([{ text: 'LONG DISTANCE', size: 48 }], 3.21, 0.51, '#302437'));
  const lever = new THREE.Group();
  group.add(lever);
  const size = rider.look.scale;
  lever.position.set(0.59 * size, 0.32, 0.23 * size);
  lever.scale.setScalar(size);
  box(group, 0.36, 0.16, 0.31, lever.position.x, 0.22, lever.position.z, mat(ink));
  box(lever, 0.069, 0.87, 0.069, 0, 0, 0, mat(ink));
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), glow('#f23521', 0.7));
  knob.position.y = 0.87;
  knob.name = 'red-lever';
  const shove = reachWith(rider, 'l', new THREE.Vector3(0.8, -1, 0.8));
  const handle = new THREE.Vector3();
  lever.add(knob);
  const steam = [-1, 1].map(s => steamRibbon(group, 'exhaust', s * 1.82, 1.64, -0.73));
  return { group, push: () => shove(knob.getWorldPosition(handle)), height: 0.225, framing: frame(7, 5.5),
    tick(t: number) {
      group.position.y = 0.65 + 0.08 * Math.sin(8 * t) * (1 - smoothstep(t, 0.46, 1.4));
      group.position.x = -1.45 + 2.6 * smoothstep(t, 0.85, 1.68);
      lever.rotation.z = 0.19 - 0.39 * smoothstep(t, 0.43, 0.81);
      steam.forEach(s => s(t));
    },
  };
}

export function rideOtherLine(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, hero: string, set: THREE.Object3D, line: Exclude<Line, 'silver'>) {
  const rider = cast.get(hero)?.actor;
  if (!rider) return;
  const ride: Ride = line === 'blue' ? divingBell() : line === 'orange' ? sidewaysLift(rider) : walkingRoot();
  const track = new THREE.Group();
  track.add(ride.group);
  set.add(track);
  track.position.set(21, 0, 6.4);
  track.rotation.y = Math.PI / 4;
  const leave = rider.takeMark(21, 6.4, line === 'green' ? 1.89 : 0.94, { 'head.quaternion': e(0.15, -0.06, -0.04) });
  at.set(21, line === 'green' ? 1.47 : 1.94, 6.4);
  let t = 0;
  return closeUp(cast, [rider], {
    framing: ride.framing,
    tick(dt, still) {
      t = still ? 2.5 : t + dt;
      ride.tick(t);
      ride.group.localToWorld(rider.root.position.set(0, ride.height, line === 'blue' ? 0.68 : 0));
      ride.push?.();
    },
    dispose() { leave(); track.removeFromParent(); release(track); },
  });
}
