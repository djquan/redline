import * as THREE from 'three';
import { cyl, mat } from './solids';
import { release } from './assets';
import { closeUp, e, frame, reachWith, turn, type Performer } from './performance';
import { swatch } from './wardrobe';

export function windowAnswer(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, radio: boolean) {
  const em = cast.get('extra-em')?.actor;
  const scarf = em?.root.getObjectByName('red-scarf');
  if (!em || !scarf) return;
  const spot = swatch('wet-scarf');
  if (!radio) {
    spot.oval('#821131', 0.109, 0.096, 0.029, 0.217, 0.23, 0.463);
    spot.oval('#94132e', 0.069, 0.081, 0.029, 0.158, 0.173, 0.466);
    spot.oval('#94132e', 0.027, 0.039, 0.027, 0.267, 0.092, 0.473);
  }
  const wet = radio ? undefined : spot.finish();
  if (wet) scarf.add(wet);
  const reset = em.takeMark(5.12, 13.48, radio ? 0.93 : 0.31, {});
  const left = reachWith(em, 'l', new THREE.Vector3(1, -0.93, -1));
  const right = reachWith(em, 'r', new THREE.Vector3(-1, -0.93, 1));
  const point = new THREE.Vector3();
  const nod = turn(em, 'head', e(-0.42, -0.32, -0.09), e(0.12, 0.09, 0.12));
  at.set(5.12, em.height * 0.63, 13.48);
  let t = 0;
  return closeUp(cast, [em], {
    framing: radio ? frame(3.99, 3.67) : frame(3.4, 2.94),
    tick(dt, still) {
      t += dt;
      const rise = still ? 1 : THREE.MathUtils.smoothstep(t, 0.41, 0.83);
      if (radio) {
        const shake = still ? 0 : Math.sin(t * 18) * Math.max(0, Math.min(0.16, 1.91 - t));
        nod(0.32 + rise * (0.55 + shake));
        const y = (0.78 + 0.56 * rise) * em.look.scale;
        const reach = 0.32 + 0.15 * rise, span = 0.44 - rise * 0.35;
        left(point.set(5.12 + reach + span, y, 13.48 + reach - span));
        right(point.set(5.12 + reach - span, y, 13.48 + reach + span));
      } else {
        nod(1 - 0.44 * rise);
      }
    },
    dispose() {
      if (wet) { wet.removeFromParent(); release(wet); }
      reset();
    },
  });
}

/** A reflection first puts out the opposite hand. Trading boots decides
 * which of the two breaks the symmetry for the handshake. */
export function handshake(shot: 'say-goodbye' | 'mirror-hands' | 'em-changes' | 'you-change', at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, hero: string) {
  const rider = cast.get(hero)?.actor, em = cast.get('extra-em')?.actor;
  if (!rider || !em) return;
  const scale = rider.look.scale, span = 0.52 * scale;
  const x = 8.71, z = 14.98;
  const youBack = rider.takeMark(x - span, z + span, 2.34, { 'spine.quaternion': e(0.028) });
  const emBack = em.takeMark(x + span, z - span, -0.76, { 'spine.quaternion': e(0.028) });
  if (shot === 'say-goodbye') {
    at.set(x, 1.18 * scale, z);
    return closeUp(cast, [rider, em], {
      nameSide: 'above', framing: frame(5.24 * scale, 3.97 * scale),
      tick() {}, dispose() { youBack(); emBack(); },
    });
  }
  const youLook = turn(rider, 'head', e(-0.08, -0.13), e(0.1, -0.22, -0.11));
  const emLooks = turn(em, 'head', e(-0.08, 0.13), e(0.1, 0.22, 0.14));
  const near = new THREE.Vector3(0.64, -1, 0.64), far = new THREE.Vector3(-0.64, -1, -0.64);
  const yourRight = reachWith(rider, 'r', near), yourLeft = reachWith(rider, 'l', far);
  const theirLeft = reachWith(em, 'l', near), theirRight = reachWith(em, 'r', far);
  const point = new THREE.Vector3();
  const reach = (side: number, depth: number, height: number) =>
    point.set(x + (depth + side) * scale, height * scale, z + (depth - side) * scale);
  const { smoothstep } = THREE.MathUtils;
  const first = shot === 'mirror-hands', trade = shot === 'em-changes';
  let t = 0;
  at.set(x, 1.17 * scale, z);
  return closeUp(cast, [rider, em], {
    nameSide: 'above', framing: frame(4.15 * scale, 3.31 * scale),
    tick(dt, still) {
      t = still ? 3 : t + dt;
      const offer = first ? smoothstep(t, 0.38, 1) : 1;
      const withdraw = first ? 0 : smoothstep(t, 0.16, 0.62);
      const clasp = first ? 0 : smoothstep(t, 0.43, 0.96);
      const look = offer - (first ? 0 : smoothstep(t, 0.91, 1.51));
      const shake = still || first ? 0 : Math.sin((t - 0.96) * 13) * 0.084 * (clasp - smoothstep(t, 1.27, 1.88));
      youLook(look); emLooks(look);
      const y = 0.99 + shake;
      const out = (side: number, amount: number) => reach(side * (0.46 - 0.406 * amount),
        0.31 - 0.26 * clasp * amount, 0.6 + (y - 0.6) * amount);
      const back = (side: number, amount: number) => reach(side * (0.47 - 0.416 * amount),
        -0.33 + 0.38 * amount, 0.61 + (y - 0.61) * amount);
      yourRight(out(-1, offer - (trade ? 0 : withdraw)));
      theirLeft(out(1, offer - (trade ? withdraw : 0)));
      yourLeft(back(-1, trade ? 0 : clasp));
      theirRight(back(1, trade ? clasp : 0));
    },
    dispose() { youBack(); emBack(); },
  });
}

function woollyHat() {
  const hat = new THREE.Group(), yarn = mat('#b72a49'), trim = mat('#ffcd8c');
  hat.name = 'woolly-hat';
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10, 0, 2 * Math.PI, 0, Math.PI / 2), yarn);
  hat.add(cap);
  cyl(hat, 0.35, 0.355, 0.115, 0, -0.045, 0, yarn);
  cyl(hat, 0.356, 0.356, 0.038, 0, -0.008, 0, trim);
  const bobble = new THREE.Mesh(new THREE.IcosahedronGeometry(0.116, 1), trim);
  hat.add(bobble);
  bobble.position.y = 0.336;
  hat.rotation.set(-0.55, 0, -2.56);
  hat.position.set(-0.12, -0.39, 0.54);
  return hat;
}

export function scratchEars(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, hero: string) {
  const dog = cast.get('extra-yellow')?.actor, rider = cast.get(hero)?.actor;
  const head = dog?.root.getObjectByName('animal-head');
  if (!rider || !dog || !head) return;
  const scale = rider.look.scale;
  const x = 27.36, z = 12.82;
  const leave = rider.takeMark(x, z, 1.29, {});
  const sit = dog.takeMark(x + 0.2 + 0.69 * scale, z - 0.68, -0.25, {});
  const look = turn(rider, 'head', e(-0.04), e(-0.23, 0.27, 0.05));
  const right = reachWith(rider, 'r', new THREE.Vector3(1, -1, 1));
  const left = reachWith(rider, 'l', new THREE.Vector3(-1, -1, -1));
  const point = new THREE.Vector3(), from = new THREE.Vector3();
  at.set(x + 0.55, scale * 0.53 + 0.54, z - 0.24);
  let t = 0;
  return closeUp(cast, [rider, dog], {
    framing: frame(4.31, 3.52),
    tick(dt, still) {
      t += dt;
      const reach = still ? 1 : THREE.MathUtils.smoothstep(t, 0.16, 0.66);
      const stroke = still ? 0 : Math.sin(t * 16) * 0.084;
      look(reach);
      right(from.set(x + 0.32, 0.71 * scale, z + 0.21).lerp(head.localToWorld(point.set(-0.11, 0.24, stroke)), reach));
      left(from.set(x - 0.16, 0.71 * scale, z - 0.32).lerp(head.localToWorld(point.set(-0.31, 0.11, -stroke)), reach));
    },
    dispose() { leave(); sit(); },
  });
}

export function firstArrival(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D,
  shot: 'read-hand' | 'off-the-glass' | 'one-more' | 'woolly-hat') {
  const checking = shot === 'read-hand';
  const visitor = cast.get('extra-traveller')?.actor;
  const bag = set.getObjectByName('arrival-case');
  if (!visitor || !bag) return;
  const position = bag.position.clone(), rotation = bag.rotation.clone(), scale = bag.scale.clone();
  // Stand clear of the high rail at the end of the mail cart.
  const companion = shot === 'one-more' || shot === 'woolly-hat' ? cast.get('extra-yellow')?.actor : undefined;
  const x = companion ? 28.19 : 26.84, z = companion ? 11.37 : 10.04;
  const sit = companion?.takeMark(x - 1.36, z + 1.23, 1.57, {});
  const hat = shot === 'woolly-hat' && companion ? woollyHat() : undefined;
  if (hat) companion?.root.getObjectByName('animal-head')?.add(hat);
  const reset = visitor.takeMark(x, z, 0.65, {});
  const handle = reachWith(visitor, 'l', new THREE.Vector3(1, -1, -0.18));
  const palm = reachWith(visitor, 'r', new THREE.Vector3(-1, -1, 0.32));
  const look = turn(visitor, 'head', e(0.41, -0.34, 0.16), e(-0.11, 0.18, -0.13));
  const target = new THREE.Vector3();
  bag.scale.setScalar(0.61);
  bag.position.set(x + 0.79, 0, z - 0.06);
  bag.rotation.y = 0.69;
  at.set(x + 0.27, 1.15, z + 0.08);
  if (companion) at.set(x - 0.37, 1.1, z + 0.34);
  let time = 0;
  return closeUp(cast, companion ? [visitor, companion] : [visitor], {
    featured: bag, nameSide: 'above', framing: companion ? frame(5.18, 4.35) : frame(4.19, 3.84),
    tick(dt, still) {
      time += dt;
      const putDown = !checking || still ? 1 : THREE.MathUtils.smoothstep(time, 0, 0.52);
      bag.rotation.x = -0.23 * (1 - putDown);
      handle(bag.localToWorld(target.set(0, 2.165, -0.22)));
      const up = checking ? 0 : still ? 1 : THREE.MathUtils.smoothstep(time, 0, 0.59);
      look(companion ? 0.14 : up);
      palm(target.set(x + 0.2 - 0.29 * up, 1.27 - 0.62 * up, z + 0.65 - 0.22 * up));
    },
    dispose() {
      if (hat) { hat.removeFromParent(); release(hat); }
      sit?.();
      bag.position.copy(position);
      bag.rotation.copy(rotation);
      bag.scale.copy(scale);
      reset();
    },
  });
}
