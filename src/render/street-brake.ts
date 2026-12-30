import * as THREE from 'three';
import { SEAT_COUNT_SECONDS, SEAT_TAPS } from '../audio/knocks';
import type { PloverMove } from '../story/director';
import { closeUp, e, frame, reachWith, turn, type Performer } from './performance';
import { batchSolids, box, cyl, glow, mat } from './solids';

const { smoothstep } = THREE.MathUtils;

export function streetBrake(set: THREE.Group, lamps: { base: number }[]) {
  const street = new THREE.Group(), lever = new THREE.Group(), lid = new THREE.Group(), below = new THREE.Group();
  street.position.set(19, 0, 5);
  street.name = 'street-works';
  lever.name = 'street-brake';
  lid.name = 'plover-hatch';
  below.name = 'ring-hand';
  street.add(lever, lid, below);
  set.add(street);

  const iron = mat('#233047'), enamel = mat('#d23124'), brass = mat('#ffae40'), steel = mat('#718395');
  const white = mat('#ffeeb4'), night = mat('#0c1120'), light = glow('#ffbb60', 1.3);
  box(street, 0.68, 1.12, 0.61, -1.28, 0, -0.55, enamel);
  for (const y of [0.12, 0.91]) box(street, 0.73, 0.1, 0.69, -1.28, y, -0.55, white);
  cyl(street, 0.27, 0.27, 0.55, -1.28, 0.77, -0.55, iron).rotation.x = Math.PI / 2;
  lever.position.set(-1.28, 1.05, -0.17);
  lever.rotation.z = 0.68;
  box(lever, 0.1, 0.87, 0.12, 0, 0, 0, steel);
  cyl(lever, 0.14, 0.14, 0.58, 0, 0.56, 0, enamel);
  cyl(lever, 0.15, 0.15, 0.11, 0, 1.08, 0, white);

  box(street, 1.94, 0.1, 1.93, 0, 0.015, 0, iron);
  box(street, 1.65, 0.04, 1.65, 0, 0.1, 0, night);
  for (const x of [-0.92, 0.92]) {
    box(street, 0.08, 0.05, 1.9, x, 0.11, 0, brass);
    for (let j = -2; j <= 2; j++) box(street, 0.13, 0.035, 0.13, x, 0.16, j * 0.38, steel);
    box(street, 0.13, 0.034, 1.48, x * 0.76, 0.14, 0, light);
  }
  lid.position.set(0, 0.18, -0.81);
  box(lid, 1.69, 0.08, 1.67, 0, 0, 0.82, steel);
  for (let j = 0; j < 6; j++) box(lid, 1.42, 0.05, 0.13, 0, 0.08, 0.22 + j * 0.23, iron);
  box(lid, 0.58, 0.09, 0.12, 0, 0.11, 1.4, brass);
  batchSolids(lid, [iron, brass, steel]);
  batchSolids(street, [iron, brass, steel, white, enamel]);

  // May identifies herself by the worn ring when she signs up to drive.
  const skin = mat('#653924'), gold = glow('#ffb92b', 0.72), cuff = mat('#1e676c');
  cyl(below, 0.22, 0.26, 0.44, 0, 0, 0, cuff);
  cyl(below, 0.235, 0.25, 0.09, 0, 0.38, 0, white);
  box(below, 0.46, 0.33, 0.28, 0, 0.47, 0, skin);
  for (let i = 0; i < 4; i++) {
    const x = -0.19 + 0.128 * i;
    box(below, 0.103, [0.2, 0.31, 0.35, 0.3][i]!, 0.17, x, 0.79, 0.04, skin);
    if (i === 1) box(below, 0.133, 0.09, 0.2, x, 0.824, 0.04, gold);
  }
  box(below, 0.17, 0.32, 0.15, 0.26, 0.54, 0.09, skin).rotation.z = -0.55;
  const keys = new THREE.Group();
  keys.name = 'cab-keys';
  below.add(keys);
  keys.position.set(0.28, 0.87, 0.23);
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.176, 0.032, 6, 16), gold);
  keys.add(loop);
  for (const angle of [0.44, -0.25]) {
    const key = new THREE.Group();
    key.rotation.z = angle;
    keys.add(key);
    box(key, 0.086, 0.38, 0.075, 0, -0.54, 0, gold);
    box(key, 0.16, 0.1, 0.077, 0.04, -0.51, 0, gold);
  }
  below.position.set(0.14, 0.14, 0.16);
  below.rotation.y = 0.38;
  below.visible = false;

  const ring = new THREE.RingGeometry(0.93, 1, 36);
  const taps = SEAT_TAPS.map((delay, i) => {
    const ink = new THREE.MeshBasicMaterial({ color: '#ffde88', depthWrite: false, transparent: true });
    const wave = new THREE.Mesh(ring, ink);
    wave.name = 'seat-tap';
    wave.rotation.x = -Math.PI / 2;
    wave.position.y = 0.42;
    wave.visible = false;
    street.add(wave);
    return { delay, i, ink, wave };
  });
  const bulbs = new Set<THREE.MeshStandardMaterial>();
  set.traverse(o => {
    if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial && o.material.name === 'house-window') bulbs.add(o.material);
  });
  const halos = set.children.filter(o => o instanceof THREE.Sprite);
  const powers = lamps.map(l => l.base);
  const dark = new THREE.Color('#263551'), lit = new THREE.Color('#ffbf72');

  function move(name: PloverMove, t: number) {
    if (name === 'street-stop') {
      lever.rotation.z = THREE.MathUtils.lerp(0.68, -0.95, smoothstep(t, 0, 0.24));
      const off = smoothstep(t, 0.19, 0.57);
      for (const pane of bulbs) {
        pane.emissiveIntensity = 0.82 * (1 - off);
        pane.color.lerpColors(lit, dark, off);
      }
      for (const [i, lamp] of lamps.entries()) {
        const on = 1 - smoothstep(t - i * 0.085, 0.18, 0.58);
        lamp.base = powers[i]! * on;
        const halo = halos[i];
        if (halo) halo.material.opacity = 0.16 * on;
      }
      lid.position.y = 0.18 + Math.abs(Math.sin(t * 31)) * (1 - t) * 0.085;
    } else if (name === 'street-air') {
      lid.rotation.x = -1.96 * smoothstep(t, 0, 0.55);
      below.scale.y = smoothstep(t, 0.41, 1);
      below.visible = below.scale.y > 0;
    } else if (name === 'street-tap' || name === 'street-answer') {
      const answering = name === 'street-answer';
      for (const { wave, delay, i, ink } of taps) {
        const u = answering ? smoothstep(t - i * 0.23, 0, 0.54) : smoothstep(t * SEAT_COUNT_SECONDS - delay, 0, 0.39);
        wave.visible = u > 0 && u < 1 && (!answering || i < 3);
        if (!wave.visible) continue;
        wave.position.x = answering ? 0 : i < 4 ? -0.38 : 0.38;
        ink.color.set(answering ? '#9efaff' : '#ffde88');
        ink.opacity = 1 - u;
        wave.scale.setScalar(0.25 + 2.27 * u);
      }
    }
  }
  return { move };
}

/** Keep the ring on the passenger's hand while the keyring changes hands. */
export function takeCabKeys(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D, player: Performer) {
  const hand = set.getObjectByName('ring-hand'), keys = hand?.getObjectByName('cab-keys');
  const hero = player.actor, grip = hero.grip('main');
  if (!hand || !keys || !grip) return;
  const start = keys.position.clone(), target = keys.getWorldPosition(new THREE.Vector3());
  const short = Math.max(0, 1 - hero.look.scale);
  const reset = hero.takeMark(20.47 - short * 0.66, 5.11, -0.62, { 'head.quaternion': e(-0.01, -0.46) });
  const reach = reachWith(hero, 'r', new THREE.Vector3(-0.25, -1, 1));
  const bend = turn(hero, 'spine', e(0.21, -0.19), e(-0.12, 0.26));
  const point = new THREE.Vector3(), local = new THREE.Vector3();
  at.set(19.63, 1.02, 5.24);
  let time = 0;
  return closeUp(cast, [hero], {
    featured: hand, framing: frame(4.07, 3.59),
    tick(dt, still) {
      time = still ? 2 : time + dt;
      const lift = smoothstep(time, 0.61, 1.27);
      const approach = 1 - smoothstep(time, 0.01, 0.54);
      bend(lift);
      reach(point.copy(target).add(local.set(0.39 * approach + 0.61 * lift, 0.16 * lift - 0.22 * approach, 0.53 * lift + 0.18 * approach)));
      keys.position.lerpVectors(start, hand.worldToLocal(grip.getWorldPosition(local)), smoothstep(time, 0.43, 0.65));
      keys.rotation.z = Math.sin(lift * Math.PI) * 0.39;
    },
    dispose() { keys.position.copy(start); keys.rotation.z = 0; reset(); },
  });
}
