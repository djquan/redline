import * as THREE from 'three';
import type { BagLocation } from '../story/director';
import type { Actor } from './actor';
import { closeup } from './closeup';
import { backwardFive, marks } from './height-marks';
import { highCoach } from './high-road';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';

type Company = ReadonlyMap<string, { actor: Actor }>;
const { smoothstep } = THREE.MathUtils;

export function marketLift(set: THREE.Group, cast: Company) {
  // The porters cleared the south platform for the passengers.
  for (const item of set.getObjectsByProperty('name', 'clear-for-lift')) item.visible = false;
  const lift = new THREE.Group(), coach = highCoach(true);
  coach.name = 'market-coach';
  lift.name = 'market-lift';
  lift.position.set(21, 0, 14.04);
  const iron = mat('#283145'), brass = mat('#d78937'), red = mat('#8b2235'), trim = mat('#f4deae');
  const doorLight = glow('#ffdf91', 0.91), pit = mat('#110e1e'), floor = mat('#526076');
  const rails = new THREE.Group();
  lift.add(coach, rails);
  box(rails, 17.94, 0.06, 4.19, 0, 0.007, 0, pit);
  for (const z of [-2.07, 2.07]) {
    box(rails, 17.9, 0.069, 0.153, 0, 0.06, z, brass);
    for (let n = -8; n <= 8; n++) box(rails, 0.4, 0.022, 0.166, n, 0.124, z, iron);
  }
  for (const x of [-8.92, 8.92]) box(rails, 0.13, 0.107, 4.24, x, 0.049, 0, trim);
  batchSolids(rails, [brass, iron, trim]);
  box(coach, 2.46, 3.68, 0.1, 0, 0.92, 1.85, brass);
  box(coach, 2.28, 3.51, 0.12, 0, 0.97, 1.91, pit);
  box(coach, 2.04, 0.13, 0.05, 0, 4.25, 1.99, doorLight);
  box(coach, 2.17, 0.26, 0.04, 0, 1.22, 1.99, floor);
  const doors = [-1, 1].map(side => {
    const leaf = new THREE.Group();
    leaf.name = side > 0 ? 'coach-door-right' : 'coach-door-left';
    leaf.position.z = 2.02;
    box(leaf, 1.14, 3.54, 0.079, 0, 0.95, 0, red);
    box(leaf, 0.91, 1.7, 0.072, 0, 2.55, 0.058, trim);
    box(leaf, 0.74, 1.52, 0.059, 0, 2.65, 0.098, doorLight);
    box(leaf, 0.089, 0.46, 0.1, -0.42 * side, 1.96, 0.13, brass);
    box(leaf, 1.14, 0.11, 0.06, 0, 1.38, 0.08, trim);
    coach.add(batchSolids(leaf, [red, brass, trim]));
    return leaf;
  });
  box(coach, 2.37, 0.55, 0.085, 0, 4.58, 1.91, sign([{ text: 'CAR  3', size: 84 }], 2.37, 0.55, '#173f45'));
  set.add(lift);

  // The far doors empty into the fruit stalls. The last people through the near door
  // have to turn aside to make space for May.
  const riders = ['rider-1', 'rider-3', 'rider-2', 'rider-4', 'may'].map((id, i) => {
    const actor = cast.get('extra-' + id)?.actor;
    if (!actor) return;
    const dest = actor.root.position.clone(), dx = dest.x - 21;
    let walking = false;
    return (t: number) => {
      const a = 0.47 + i * 0.108, b = a + (dx ? 0.25 : 0.086);
      const u = smoothstep(t, a, b);
      actor.root.visible = u > 0;
      if (!actor.root.visible) return;
      actor.root.position.set(21 + dx * u, (1 - u) * 0.22, 16.14 + (dest.z - 16.14) * u);
      if (u < 1 && !walking) {
        walking = true;
        actor.stroll();
        actor.face(dest.x, dest.z, true);
      }
      if (u === 1) {
        actor.root.position.copy(dest);
        if (walking) { actor.rest(); walking = false; }
        actor.face(id === 'may' ? 23 : 21, id === 'may' ? 21 : 16, true);
      }
    };
  });
  return (t: number) => {
    coach.position.y = -5.72 + smoothstep(t, 0, 0.39) * 4.54;
    const open = smoothstep(t, 0.37, 0.5);
    for (const [i, leaf] of doors.entries()) leaf.position.x = (i ? 1 : -1) * (0.57 + open * 1.15);
    for (const ride of riders) ride?.(t);
  };
}

function satchel() {
  const g = new THREE.Group();
  g.name = 'school-bag';
  const blue = mat('#2275aa'), flap = mat('#5bbdea'), trim = mat('#142e62'), buckle = mat('#ffca6c'), tape = mat('#fdead3');
  box(g, 0.99, 0.64, 0.38, 0, -0.79, 0, blue);
  box(g, 1.019, 0.09, 0.42, 0, -0.797, 0, trim);
  box(g, 1.026, 0.31, 0.46, 0, -0.44, 0, flap);
  box(g, 0.49, 0.135, 0.099, 0, -0.065, 0, trim);
  box(g, 0.36, 0.12, 0.116, 0, -0.06, 0, tape);
  const five = backwardFive();
  five.scale.setScalar(0.41);
  five.position.set(-0.057, 0, 0.065);
  g.add(five);
  for (const s of [-1, 1]) {
    box(g, 0.08, 0.18, 0.102, s * 0.22, -0.18, 0, trim);
    box(g, 0.109, 0.54, 0.033, s * 0.342, -0.689, 0.24, trim);
    box(g, 0.148, 0.133, 0.05, s * 0.342, -0.51, 0.271, buckle);
  }
  box(g, 0.46, 0.201, 0.06, 0, -0.4, 0.25, tape);
  box(g, 0.44, 0.18, 0.045, 0, -0.39, 0.278, sign([{ text: 'S. B.', size: 171, color: '#6a2563' }], 0.44, 0.18, '#ffedcd'));
  cyl(g, 0.064, 0.064, 0.1, 0.23, -0.14, 0, buckle, 8);
  g.rotation.y = 0.68;
  return batchSolids(g, [blue, flap, trim, tape, buckle]);
}

export function matchingFives() {
  const detail = new THREE.Group(), bag = satchel(), sheet = marks('height-rubbing');
  detail.name = 'matching-fives';
  detail.add(bag, sheet);
  bag.position.set(0.44, 1.07, 0);
  bag.rotation.set(0.12, -0.11, 0.04);
  bag.scale.setScalar(2.92);
  sheet.scale.set(1.38, 1.13, 1);
  return closeup(detail, true, (_, lift) => {
    sheet.position.set(-1.72 + 0.18 * lift, -2.3 + 0.41 * lift, 0.87);
    sheet.rotation.z = -0.06 - 0.19 * (1 - lift);
    detail.rotation.x = -0.53 * (1 - lift);
  });
}

export function schoolBag(set: THREE.Group, cast: Company) {
  const bag = satchel(), from = new THREE.Vector3(), to = new THREE.Vector3();
  set.add(bag);
  let hand: string | undefined;
  let carried = false;
  function tick() {
    if (!carried || !hand) return;
    const owner = cast.get(hand)?.actor;
    bag.visible = !!owner?.root.visible;
    if (bag.visible) owner?.grip('off')?.getWorldPosition(bag.position);
  }
  return {
    tick,
    place(location: BagLocation, visible: boolean) {
      const atCart = location === 'schoolbag-cart';
      const previous = hand;
      hand = atCart ? undefined : 'extra-' + location.slice('schoolbag-'.length);
      carried = false;
      bag.visible = visible;
      if (!visible) return;
      if (atCart) {
        bag.position.set(24.04, 1.472, 12.13);
        bag.rotation.y = 0.09;
        bag.scale.setScalar(1.19);
        return;
      }
      const target = hand && cast.get(hand)?.actor.grip('off');
      if (!target) return;
      if (!previous) { carried = true; tick(); return; }
      from.copy(bag.position);
      return (t: number) => {
        target.getWorldPosition(to);
        bag.position.lerpVectors(from, to, t);
        bag.position.y += Math.sin(t * Math.PI) * 0.7;
        carried = t === 1;
      };
    },
  };
}
