import * as THREE from 'three';
import type { CookingShot, SupperShot } from '../story/director';
import type { Actor } from './actor';
import { release } from './assets';
import { closeUp, e, frame, turn, type Performance, type Performer } from './performance';
import { steamRibbon } from './steam';
import { closeup } from './closeup';
import { ridersHand } from './handwriting';
import { portion } from './plating';
import { swatch } from './wardrobe';

type Guest = 'MARCUS' | 'DENISE';

/** The last scrap of paper from the campfire travels with the bowl. */
function note(guest: Guest) {
  const c = document.createElement('canvas');
  c.width = 540; c.height = 290;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffeac0'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#bb916d'; g.fillRect(31, 155, 478, 3);
  g.strokeStyle = '#292542'; g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = 10;
  g.save();
  g.translate(64, 30); g.transform(1, -0.018, -0.07, 1, 0, 0);
  ridersHand(g, guest);
  g.restore();
  g.translate(51, 188); g.scale(0.64, 0.65);
  g.strokeStyle = '#9f2933';
  ridersHand(g, 'STILL WARM');
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 1.05), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  tag.name = 'supper-label';
  tag.position.set(0.10, 0.54, 0);
  tag.rotation.set(-Math.PI / 2, 0, -0.048);
  return tag;
}

export function packedBowl(guest: Guest) {
  const { panel, round, cord, finish } = swatch('supper-for-' + guest);
  const red = '#ab3444', cream = '#ffd8a2', fold = '#d84647';
  round(red, 1.48, 1.06, 0.75, 0, -0.06, 0).scale.z = 0.79;
  round(fold, 1.44, 1.51, 0.21, 0, 0.32, 0).scale.z = 0.79;
  for (const side of [-1, 1]) {
    for (const d of [0.76, 0.86]) panel(cream, 1.67, 0.021, 0.05, 0, 0.433, side * d);
    panel(red, 0.39, 0.08, 1.27, side * 1.09, 0.42, 0, -side * 0.16);
    cord(cream, 0.032, [[-1.38, 0.25, 0], [-1.49, 0.35, side * 0.14], [-1.29, 0.52, side * 0.26], [-1.15, 0.5, 0]]);
  }
  cord(cream, 0.032, [[-1.19, 0.46, -0.58], [-1.19, 0.5, 0], [-1.11, 0.53, 0.54], [-0.98, 0.29, 0.91]]);
  const parcel = finish();
  parcel.add(note(guest));
  return parcel;
}

export function readParcel(guest: Guest) {
  const parcel = packedBowl(guest);
  const view = closeup(parcel, true, (_, lift) => {
    parcel.rotation.set(1.13, -0.08, 0.05);
    parcel.position.y = -1.48 * (1 - lift);
  });
  return { view, page: undefined };
}

type Cast = ReadonlyMap<string, Performer>;
const { smoothstep } = THREE.MathUtils;

export function missedDinner(answer: boolean, at: THREE.Vector3, cast: Cast, player: Actor, set: THREE.Object3D): Performance | undefined {
  const denise = cast.get('extra-denise')?.actor;
  if (!denise) return;
  const left = player.takeMark(15.36, 21.65, 1.63, { 'head.quaternion': e(0.11, 0.38) });
  const right = denise.takeMark(16.64, 20.66, 0.14, {
    'upperarmr.quaternion': e(2.08, 0, 0.58), 'lowerarmr.quaternion': e(0.23, 0, -0.29),
    'upperarml.quaternion': e(2.04, 0, -0.42), 'lowerarml.quaternion': e(0.19, 0, 0.77),
  });
  const parcel = packedBowl('DENISE');
  parcel.scale.setScalar(0.32);
  parcel.rotation.set(0.42, 0.14, 0);
  parcel.position.set(16.63, 0.95, 21.34);
  set.add(parcel);
  const glance = turn(denise, 'head', e(0.52, -0.12), e(-0.07, 1.47, -0.12));
  const reply = turn(denise, 'head', e(-0.07, 1.47, -0.12), e(-0.1, -0.52, 0.1));
  at.set(16.02, 1.15, 21.18);
  let t = 0;
  return closeUp(cast, [player, denise], {
    nameSide: 'above', framing: frame(4.23, 3.62),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      if (answer) reply(smoothstep(t, 0, 0.65));
      else glance(smoothstep(t, 0.52, 1.26));
    },
    dispose() { parcel.removeFromParent(); release(parcel); left(); right(); },
  });
}

/** Keep the striped wrapper under the bowl. The last helping looks like
 * the dish the player picked, even if neither cook made it to the train. */
function dish(meal: SupperShot['meal']) {
  const { panel, round, finish } = swatch('last-helping-' + (meal ?? 'bowl'));
  panel('#aa233b', 0.86, 0.035, 0.74, 0, 0.02, 0);
  for (const d of [-1, 1]) {
    for (const z of [0.29, 0.33]) panel('#ffe8ae', 0.86, 0.012, 0.019, 0, 0.04, d * z);
  }
  round('#23526b', 0.35, 0.23, 0.18, 0, 0.12, 0);
  round('#feebcd', 0.36, 0.35, 0.032, 0, 0.22, 0);
  round('#ac4d1e', 0.32, 0.32, 0.018, 0, 0.23, 0);
  const bowl = finish();
  if (meal) {
    const serving = portion(meal);
    serving.position.y = 0.23;
    bowl.add(serving);
  }
  return bowl;
}

/** Hold the two cooks and their work in one shot, even when the listener is downstage. */
export function cooking({ cooks, speaking }: CookingShot, at: THREE.Vector3, cast: Cast): Performance | undefined {
  const a = cast.get(cooks[0])?.actor, b = cast.get(cooks[1])?.actor;
  if (!a || !b) return;
  at.lerpVectors(a.root.position, b.root.position, 0.5).setY(1.34);
  const [speaker, listener] = speaking === cooks[0] ? [a, b] : [b, a];
  const glance = turn(listener, 'head', e(0.22), e(-0.04));
  const nod = turn(speaker, 'head', e(0), e(0.12));
  let time = 0;
  return closeUp(cast, [a, b], {
    nameSide: 'above', framing: frame(6.6, 3.68),
    tick(dt, still) {
      time += dt;
      glance(still ? 1 : smoothstep(time, 0.15, 0.78));
      nod(still ? 0 : Math.sin(Math.min(1, time / 0.73) * Math.PI));
    },
    dispose() {},
  });
}

export function supperForTwo(meal: NonNullable<SupperShot['meal']>, at: THREE.Vector3, cast: Cast, set: THREE.Object3D) {
  const bar = set.getObjectByName('kettle-counter');
  if (!bar) return;
  const bowl = dish(meal);
  bowl.position.set(-1.04, 1.21, 0.19);
  const { oval, panel, finish } = swatch('two-spoons');
  for (const d of [-1, 1]) {
    oval('#e2c58d', 0.084, 0.026, 0.115, d * 0.496, 0.045, -0.17);
    panel('#a76936', 0.054, 0.034, 0.41, d * 0.496, 0.043, 0.094);
  }
  bowl.add(finish());
  bar.add(bowl);
  bowl.localToWorld(at.set(0, 0.1, 0));
  const steam = steamRibbon(bowl, 'kettle-steam', 0, 0.31, 0);
  let t = 0;
  return closeUp(cast, [], {
    featured: bar, framing: frame(2.38, 1.78),
    tick(dt, still) { if (!still) t += dt; steam(t); },
    dispose() { bowl.removeFromParent(); release(bowl); },
  });
}

export function atSupper(shot: SupperShot, at: THREE.Vector3, cast: Cast, player: Actor, set: THREE.Object3D): Performance | undefined {
  const platform = shot.moment === 'gate';
  const guest = cast.get(platform ? 'extra-denise' : 'extra-marcus')?.actor;
  if (!guest) return;
  const nurse = platform ? cast.get('extra-nurse')?.actor : undefined;
  const question = nurse && nurse.takeMark(11.43, 22.71, 1.77, { 'upperarml.quaternion': e(1.51, 0, -0.46) });
  const left = platform ? player.takeMark(12.78, 21.22, -0.3, {})
    : player.takeMark(25.03, 7.96, 0.03, { 'head.quaternion': e(0.02, -0.49) }, 'Sit_Chair_Idle');
  if (!platform) player.root.position.y = 0.77 - player.look.scale * 0.44;
  const right = guest.takeMark(platform ? 15.37 : 23.07, platform ? 17.77 : 7.89, 0.18, {}, 'Sit_Chair_Idle');
  guest.root.position.y = (platform ? 0.92 : 0.77) - guest.look.scale * 0.44;
  const meal = dish(shot.meal);
  if (platform) meal.position.set(16.29, 0.92, 17.2);
  else meal.position.set(23.79, 0.77, 7.42);
  set.add(meal);
  const steam = new THREE.Group();
  steam.scale.set(1.1, 0.64, 0.21);
  steam.rotation.y = Math.PI;
  if (!platform) {
    const lamp = new THREE.PointLight('#ffdaaa', 4.9, 3.38, 1.69);
    lamp.position.set(0.11, 2.04, 1.53);
    meal.add(lamp);
  }
  steam.position.y = shot.meal === 'bread' ? 0.42 : 0.24;
  meal.add(steam);
  const curl = steamRibbon(steam, 'last-helping-steam', 0, 0, 0);
  const reach = turn(guest, 'upperarml', e(2.43, 0, -0.66), e(1.49, 0, -1.26));
  const hand = turn(guest, 'lowerarml', e(0.1, 0, 0.46), e(0.18, 0, 0.11));
  const ask = turn(guest, 'head', e(0.04, 0.62), e(-0.24, 1.11, -0.09));
  if (platform) at.set(13.73, 1.13, 19.81);
  else at.set(24, 1.56, 7.6);
  let t = 0, line = 1;
  return closeUp(cast, nurse ? [player, guest, nurse] : [player, guest], {
    nameSide: 'above', framing: platform ? frame(9.86, 3.67) : frame(4.45, 3.99),
    page(n) { line = n; t = 0; },
    tick(dt, still) {
      t = still ? 2 : t + dt;
      const lift = shot.moment === 'stay' ? (line === 1 ? 1 - smoothstep(t, 0.49, 1.41) : 0) : smoothstep(t, 0.12, 1.24);
      reach(lift); hand(lift);
      ask(line === 2 ? smoothstep(t, 0, 0.74) : 0);
      curl(t);
    },
    dispose() { meal.removeFromParent(); release(meal); left(); right(); question?.(); },
  });
}
