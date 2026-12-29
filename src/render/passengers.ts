import * as THREE from 'three';
import { frame, type Performance } from './performance';
import { littleSteps } from './eleven';
import type { Actor } from './actor';
import { batchSolids, cyl, mat } from './solids';

type Passenger = { actor: Actor; ring: THREE.Mesh };
type Company = ReadonlyMap<string, Passenger>;

/** These are closing shots. Only the models move, so the party's saved
 * squares and equipment stay as they were during the conversation. */
function sit(who: Passenger, x: number, front: boolean, exhausted = false) {
  const { actor, ring } = who;
  ring.visible = false;
  const chair = new THREE.Group();
  chair.name = 'seated-rider';
  const scale = actor.look.scale, direction = front ? 1 : -1;
  actor.root.position.set(x, 0.77 - 0.5 * scale, (front ? 7 : 19) + 0.61 * scale * direction);
  actor.face(x, front ? 14 : 11, true);
  actor.sit(chair, exhausted);
}

function teaFlask() {
  const g = new THREE.Group();
  g.name = 'tea-flask';
  const green = mat('#23695d'), steel = mat('#e5d5be'), stripe = mat('#e5a646');
  cyl(g, 0.153, 0.16, 0.67, 0, -0.22, 0, green, 9);
  for (const y of [-0.22, 0.34]) cyl(g, 0.165, 0.165, 0.062, 0, y, 0, steel, 9);
  cyl(g, 0.126, 0.15, 0.16, 0, 0.41, 0, steel, 9);
  cyl(g, 0.156, 0.156, 0.073, 0, 0.25, 0, stripe, 9);
  return batchSolids(g, [green, steel, stripe]);
}

export function takeSeats(company: Company, lead: string, full: boolean) {
  const hero = company.get(lead);
  if (!hero) return;
  sit(hero, 11.12, true);
  const passengers = [...company].filter(([id]) => id.startsWith('extra-rider-')).map(([, u]) => u);
  if (full) {
    // Save the pair under the next window for Hessa and Wren.
    const family = [company.get('hessa'), company.get('wren')];
    for (const [front, benches] of [[true, [12, 24, 4, 32, 42]], [false, [8, 18, 28, 38]]] as const) {
      for (const x of benches) for (const dx of [-0.88, 0.88]) {
        if (x === 12 && dx < 0) continue;
        const rider = (x === 24 && family.shift()) || passengers.shift();
        if (rider) sit(rider, x + dx, front);
      }
    }
  } else {
    const keeper = passengers[0]?.actor;
    if (keeper) {
      keeper.root.position.set(8.85, 0, 7.78);
      keeper.face(11.12, 8.52, true);
      keeper.root.getObjectByName('handslotr')?.add(teaFlask());
    }
  }
}

export function relieveDriver(company: Company, next: string) {
  const driver = company.get('extra-driver'), operator = company.get(next);
  const cap = driver?.actor.root.getObjectByName('operator-cap');
  const head = operator?.actor.root.getObjectByName('head');
  if (!driver || !operator || !cap || !head) return;
  operator.actor.root.traverse(o => { if (/_(Hat|Helmet)$/.test(o.name)) o.visible = false; });
  head.add(cap);
  cap.rotation.x = -0.17;
  cap.position.set(0, 0.07, 0.1);
  if (operator.actor.look.body === 'Rogue_Hooded') cap.scale.setScalar(1.13);
  sit(driver, 11.12, true, true);
  operator.ring.visible = false;
  if (next === 'extra-dean') {
    operator.actor.root.position.set(17, 0, 11.76);
    operator.actor.face(19, 14, true);
    const sela = company.get('extra-sela')?.actor;
    if (sela) {
      sela.root.position.set(18.76, 0, 13.12);
      sela.face(17, 11.76, true);
    }
  } else {
    operator.actor.root.position.set(13.96, 0, 8.04);
    operator.actor.face(15, 12, true);
  }
}

/** Dim each pool of ceiling light in order without ever flashing the
 * frame or taking away the blue silhouette light on the passengers. */
export function cutPower(set: THREE.Group, lights: { light: THREE.PointLight; base: number }[]) {
  const lamps = lights.map(lamp => ({ lamp, start: lamp.base }));
  const halos = set.children.filter(o => o instanceof THREE.Sprite);
  const sky = set.children.find(o => o instanceof THREE.HemisphereLight);
  const sun = set.children.find(o => o instanceof THREE.DirectionalLight);
  const materials = new Set<THREE.MeshStandardMaterial>();
  set.traverse(o => {
    if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial &&
        ['car-ceiling', 'car-sill', 'car-route', 'car-slip'].includes(o.material.name)) materials.add(o.material);
  });
  const bulbs = [...materials].map(material => ({ material, color: material.color.clone(), intensity: material.emissiveIntensity }));
  const city = set.getObjectByName('city-lights');
  return (t: number) => {
    lamps.forEach(({ lamp, start }, i) => { lamp.base = start * (1 - THREE.MathUtils.smoothstep(t * lamps.length - i, 0, 1)); });
    for (const { material, color, intensity } of bulbs) {
      material.emissiveIntensity = intensity * (1 - t);
      material.color.copy(color).multiplyScalar(1 - 0.92 * t);
    }
    halos.forEach((halo, i) => { halo.material.opacity = 0.16 * (1 - THREE.MathUtils.smoothstep(t * lamps.length - i, 0, 1)); });
    if (sky) sky.intensity = 1.8 - 1.29 * t;
    if (sun) sun.intensity = 1.3 - 1.01 * t;
    if (city instanceof THREE.Mesh && city.material instanceof THREE.MeshBasicMaterial) city.material.color.setScalar(1 - 0.97 * t);
  };
}

/** Two lines pull the door leaves apart. Leave a path between them for
 * the passengers, with Carol holding on behind Hob wherever he stands. */
export function braceDoors(company: Company, ids: string[]) {
  const queue = ids.filter(id => company.has(id));
  const hob = queue.indexOf('extra-hob');
  if (hob >= 0 && company.has('extra-carol')) queue.splice(hob + 2, 0, 'extra-carol');
  // Companions who refused to pull still watch from clear of both lines.
  let bystander = 0;
  for (const [id, { actor }] of company) {
    const { x, z } = actor.root.position;
    if (queue.includes(id) || x < 4 || x > 12 || z > 16) continue;
    actor.root.position.set(2.9, 0, 9 + bystander++ * 1.85);
    actor.face(8, 6, true);
  }
  const cast = queue.map((id, i) => {
    const { actor, ring } = company.get(id)!;
    ring.visible = false;
    actor.gesture('reach');
    // If Hob was last, splice appended Carol only one slot later.
    const slot = id === 'extra-carol' ? hob + 2 : i;
    return { actor, side: slot % 2 ? 1 : -1, row: Math.floor(slot / 2) };
  });
  return (t: number) => {
    for (const { actor, side, row } of cast) {
      const x = 8 + side * (0.7 + Math.min(1.85, row * 0.72) + 0.77 * t);
      const z = 7.13 + row * 1.44 + 0.42 * t;
      actor.root.position.set(x, 0, z);
      actor.face(8 + side * 1.6 * t, 6, true);
    }
  };
}

/** Frame the actual hands at the door. Each new helper plants a foot
 * before the pressure reaches the next person in line. */
export function takeHold(at: THREE.Vector3, cast: Company, ids: string[]): Performance | undefined {
  const bounds = new THREE.Box3();
  const people = ids.flatMap(id => {
    const actor = cast.get(id)?.actor;
    if (!actor) return [];
    const mark = actor.root.position.clone();
    bounds.expandByPoint(mark);
    return [{ actor, mark, step: littleSteps(actor) }];
  });
  if (!people.length) return;
  bounds.getCenter(at).y = 1.02;
  const size = bounds.getSize(new THREE.Vector3()), span = (size.x + size.z) * Math.SQRT1_2;
  let time = 0;
  return {
    framing: frame(3.6 + span, 4.2 + span * 0.62),
    tick(dt, still) {
      time += dt;
      people.forEach(({ actor, mark, step }, i) => {
        const t = still ? 1 : THREE.MathUtils.smoothstep(time, i * 0.14, i * 0.14 + 0.38);
        actor.root.position.z = mark.z + 0.4 * (1 - t);
        step(0.6 * Math.sin(Math.PI * t));
      });
    },
    dispose() {
      for (const { actor, mark, step } of people) {
        actor.root.position.copy(mark);
        step(0);
      }
    },
  };
}
