import * as THREE from 'three';
import { SeededRng } from '../rules/core';
import type { Actor } from './actor';
import { swatch } from './wardrobe';
import { batchSolids, box, cyl, glow, mat } from './solids';

function parkSign() {
  const g = new THREE.Group();
  g.name = 'leash-sign';
  const oak = mat('#755442'), border = mat('#e3d9b4');
  box(g, 0.16, 2.56, 0.16, 0, 0, 0, oak);
  box(g, 1.62, 1.76, 0.13, 0, 1.08, 0.08, border);
  const c = document.createElement('canvas');
  c.width = 304; c.height = 330;
  const b = c.getContext('2d')!;
  b.fillStyle = '#234f43'; b.fillRect(0, 0, 304, 330);
  b.fillStyle = b.strokeStyle = '#fff6d8'; b.lineCap = 'round';
  b.lineWidth = 16;
  b.beginPath(); b.moveTo(98, 114); b.lineTo(58, 76); b.lineTo(55, 58); b.stroke();
  b.fillRect(86, 108, 115, 53);
  for (const x of [87, 114, 159, 183]) b.fillRect(x, 156, 18, 43);
  b.beginPath(); b.moveTo(160, 110); b.lineTo(186, 48); b.lineTo(204, 73); b.lineTo(241, 79);
  b.lineTo(240, 106); b.lineTo(201, 106); b.lineTo(201, 138); b.fill();
  b.fillStyle = '#203f36'; b.beginPath(); b.arc(206, 85, 4, 0, 7); b.fill();
  b.lineWidth = 8; b.strokeStyle = '#f6ce79'; b.beginPath(); b.moveTo(67, 12);
  b.quadraticCurveTo(87, 83, 199, 117); b.stroke();
  b.fillStyle = '#fff6d8'; b.textAlign = 'center'; b.font = 'bold 39px sans-serif';
  b.fillText('DOGS ON', 152, 249); b.fillText('LEASH', 152, 296);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.65),
    new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.31 }));
  face.position.set(0, 1.96, 0.155); g.add(face);
  g.rotation.y = 0.64;
  g.position.set(12.18, 0, 24.3);
  return g;
}

export function rockCreek() {
  const g = new THREE.Group(), rng = new SeededRng(433);
  const gravel = mat('#777782'), slate = mat('#53566a'), flint = mat('#8d817e'), frost = mat('#c7d9e3');
  const reed = mat('#8e843f'), rush = mat('#676832'), tawny = mat('#b77132'), bark = mat('#614437');
  const wood = mat('#513632'), red = mat('#813929');
  const palette = [gravel, slate, flint, frost, reed, rush, tawny, bark, wood, red];
  // Staggered shallows keep the crossing legible across both walkable rows.
  for (const far of [true, false]) {
    const side = far ? -1 : 1;
    const bank = new THREE.Group();
    for (let i = 0; i < 72; i++) {
      const x = -2 + i * 0.73, z = 16 + side * (1.94 + Math.cos(i * 0.46) * 0.22 + rng.next() * 0.32);
      const r = 0.44 + rng.next() * 0.49, h = 0.33 + rng.next() * 0.19;
      const rock = cyl(bank, r * 0.65, r, h, x, -0.33, z, i % 2 ? slate : far ? gravel : flint, 7);
      rock.scale.z = 0.63 + rng.next() * 0.35;
      rock.rotation.y = i * 0.53;
      if (far && i % 3) {
        const cap = cyl(bank, r * 0.56, r * 0.69, 0.069, x, h - 0.34, z, frost, 7);
        cap.scale.z = rock.scale.z; cap.rotation.y = rock.rotation.y;
      }
      if (!far && i % 4 === 1) {
        for (let k = 0; k < 6; k++) {
          const h = 0.43 + rng.next() * 0.61;
          const blade = cyl(bank, 0.016, 0.06, h, x + rng.next() * 0.5, 0.02, z + rng.next() * 0.4, k % 3 ? rush : reed, 4);
          blade.rotation.z = -0.5 + rng.next(); blade.rotation.x = rng.next() * 0.62 - 0.31;
        }
        cyl(bank, 0.034, 0.046, 1.1, x, 0.05, z + 0.3, rush, 5);
        cyl(bank, 0.068, 0.059, 0.33, x, 0.95, z + 0.3, tawny, 6);
      }
    }
    g.add(batchSolids(bank, palette));
  }
  const eyes = glow('#ffbe5c', 1.42);
  for (const [x, z] of [[4.3, 4.6], [6.5, -1], [9.31, 3.4], [13.6, -2.8], [17.8, 0.95], [22.7, -1.13], [28, -2.1], [32.2, 2.63], [38, -1.3], [42, 6.64]] as const) {
    const h = 3.1 + rng.next() * 2.85;
    cyl(g, 0.18, 0.49, h, x, 0, z, bark, 7);
    for (let k = 0; k < 5; k++) {
      const side = k % 2 ? -1 : 1, len = 0.84 + rng.next() * 1.4;
      const bough = cyl(g, 0.064, 0.17, len, x + side * len * 0.28, h * (0.4 + 0.12 * k), z, wood, 5);
      bough.rotation.z = -side * 0.72;
      const fork = cyl(g, 0.012, 0.076, 1.02, x + side * len * 0.56, bough.position.y + len * 0.2, z + 0.21, bark, 5);
      fork.rotation.x = 0.43;
    }
    const muzzle = cyl(g, 0.34, 0.21, 0.49, x - 0.68, 0.52, z + 0.19, wood, 7);
    muzzle.scale.x = 1.2;
    for (const dx of [-0.14, 0.14]) {
      cyl(g, 0.017, 0.13, 0.28, x - 0.68 + dx * 1.32, 0.96, z + 0.15, wood, 4);
      const eye = box(g, 0.125, 0.056, 0.087, x - 0.63 + dx, 0.83, z + 0.47 - dx * 0.39, eyes);
      eye.rotation.y = 0.66;
    }
    for (let i = 0; i < 5; i++) {
      const r = 0.53 + rng.next() * 0.68;
      cyl(g, 0.3, r, 0.14 + rng.next() * 0.24, x + 1.36 - rng.next() * 2.72, -0.02, z + rng.next(), frost, 7);
    }
  }
  // The bench has a slatted back, visible between the sign and the path.
  for (const x of [12.23, 13.77]) box(g, 0.08, 1.09, 0.081, x, 0.26, 24.69, wood);
  for (let k = 0; k < 3; k++) box(g, 1.99, 0.16, 0.086, 13, 0.74 + 0.21 * k, 24.72, k === 1 ? red : bark);
  box(g, 0.43, 0.12, 0.026, 13, 1.18, 24.78, tawny);
  g.add(parkSign());
  return batchSolids(g, palette);
}

/** Vreka has shed the bearskin hood. A wool collar and splint distinguish
 * her from her sister at combat scale as well as across the river. */
export function winterWraps(bones: ReadonlyMap<string, THREE.Object3D>) {
  const collar = new THREE.Group(), splint = new THREE.Group();
  const wool = mat('#e6d1ac'), brown = mat('#663d32'), ash = mat('#92918e');
  collar.name = 'winter-collar'; splint.name = 'leg-splint';
  cyl(collar, 0.41, 0.54, 0.17, 0, 0.077, 0, ash, 11);
  for (let i = 0; i < 11; i++) {
    const a = i * Math.PI * 2 / 11;
    cyl(collar, 0.123, 0.1, 0.18 + i % 3 * 0.02, Math.cos(a) * 0.43, 0.057, Math.sin(a) * 0.43, i % 4 ? wool : ash, 7);
  }
  for (const x of [-0.116, 0.116]) box(splint, 0.06, 0.38, 0.105, x, -0.092, 0, brown);
  for (const y of [-0.07, 0.093, 0.196]) cyl(splint, 0.17, 0.172, 0.058, 0, y, 0, wool, 9);
  bones.get('chest')?.add(batchSolids(collar, [wool, ash]));
  bones.get('lowerlegl')?.add(batchSolids(splint, [brown, wool]));
}

function stoneSeat() {
  const seat = new THREE.Group();
  seat.name = 'river-stone';
  const rock = cyl(seat, 0.73, 0.92, 0.49, 0, 0, -0.61, mat('#665e63'), 7);
  rock.scale.z = 0.71;
  return seat;
}

function winterSack() {
  const { oval, cord, round, finish } = swatch('winter-sack');
  const wool = '#b91e35', seam = '#ec6047', bone = '#ffedc5', string = '#ffce6a';
  oval(wool, 0.63, 0.42, 0.42, 0, 0, 0);
  oval(wool, 0.48, 0.35, 0.37, -0.31, 0.02, 0);
  for (let i = -1; i <= 1; i++) {
    const y = 0.03 + 0.14 * i;
    oval(i ? seam : wool, 0.14, 0.147, 0.22, -0.72, y, 0);
  }
  for (const x of [-0.59, -0.54]) {
    round(string, 0.305, 0.305, 0.046, x, 0.022, 0).rotation.z = Math.PI / 2;
  }
  round(bone, 0.088, 0.09, 0.36, -0.91, 0.085, 0).rotation.z = 1.36;
  for (const z of [-0.063, 0.063]) oval(bone, 0.108, 0.108, 0.101, -1.07, 0.12, z);
  for (const x of [0.18, 0.26]) {
    cord(x === 0.18 ? string : seam, 0.027, [[x, -0.29, 0.25], [x, 0, 0.4], [x, 0.39, 0.14], [x, 0.37, -0.16], [x, 0, -0.4]]);
  }
  cord(string, 0.033, [[-0.55, 0.16, 0.23], [-0.76, 0.47, 0.19], [-0.47, 0.62, 0.13], [-0.56, 0.19, -0.22]]);
  return finish();
}

/** The guest stays seated throughout the throw. Only wolves already on
 * the bank run for the sack. Reinforcements belong to the fight. */
function diversion(set: THREE.Group, vreka: Actor, wolves: Actor[]) {
  const ham = winterSack();
  set.add(ham);
  const start = new THREE.Vector3(15.98, 0.4, 11.62), end = new THREE.Vector3(18.96, 0.4, 5.94);
  ham.position.copy(start);
  ham.rotation.y = -0.16;
  const pack = wolves.map((actor, i) => {
    const spawn = actor.root.position.clone();
    // Keep both muzzles over the tracks even on a seed that starts the
    // fight far upstream. Return to the rolled positions before initiative.
    const from = new THREE.Vector3(i ? 22.48 : 20.58, 0, i ? 9.19 : 8.53);
    actor.root.position.copy(from);
    actor.face(start.x, start.z, true);
    const meal = end.clone().add(new THREE.Vector3(i ? 1.41 : -1.03, -0.4, i ? 0.58 : 1.11));
    let chasing = false;
    return (t: number, fed: boolean) => {
      const to = fed ? meal : spawn;
      const s = fed ? THREE.MathUtils.smoothstep(t, 0.31 + i * 0.075, 0.94 + i * 0.06) : t;
      const running = s > 0 && s < 1 && from.distanceToSquared(to) > 0.5;
      if (running !== chasing) {
        chasing = running;
        if (running) actor.walk();
        else actor.rest();
      }
      actor.root.position.lerpVectors(from, to, s);
      if (running) actor.face(to.x, to.z);
      else actor.face(ham.position.x, ham.position.z, true);
    };
  });
  const arm = vreka.root.getObjectByName('upperarml')!;
  const elbow = vreka.root.getObjectByName('lowerarml')!;
  let time = 0;
  return {
    throw(t: number) {
      time = t;
      const flight = THREE.MathUtils.clamp((t - 0.17) / 0.56, 0, 1);
      const roll = THREE.MathUtils.smoothstep(t, 0.73, 0.94);
      ham.position.lerpVectors(start, end, 0.86 * flight + 0.14 * roll);
      ham.position.y += 0.33 * Math.sin(Math.PI * Math.min(1, t / 0.34)) + 8.6 * flight * (1 - flight) + 0.18 * Math.sin(roll * Math.PI);
      ham.rotation.set(0, -0.16 + 3.37 * flight, -0.18 * Math.sin(flight * Math.PI) + 6.28 * (0.91 * flight + 0.09 * roll));
      for (const move of pack) move(t, true);
      if (t === 1) for (const hand of ['main', 'off'] as const) {
        for (const item of vreka.grip(hand)?.children ?? []) if (item.userData.gear) item.visible = false;
      }
    },
    tick() {
      if (!time || time >= 0.65) return;
      const reach = Math.sin(Math.PI * Math.min(1, time / 0.65));
      arm.rotation.set(2.15 - reach * 1.21, 0, -0.63 - reach * 0.85);
      elbow.rotation.set(-0.23, 0, 0.1);
    },
    get fed() { return time === 1; },
    crossing(t: number) {
      if (time === 0) for (const move of pack) move(t, false);
      if (t === 1) ham.visible = false;
    },
  };
}

/** A staged crossing ends at the precise positions already selected by the
 * encounter. These snapshots are never written to the combatants or save. */
export function atTheFord(vreka: Actor, grukka: Actor, wolves: Actor[], set: THREE.Group) {
  const far = new THREE.Vector3(14.6, 0, 11.86), stream = new THREE.Vector3(16.28, -0.52, 16.71);
  const safe = vreka.root.position.clone(), bank = grukka.root.position.clone();
  const ford = new THREE.Vector3(15.3, -0.53, 16.14);
  vreka.root.position.copy(far);
  vreka.face(18, 15, true);
  vreka.sit(stoneSeat());
  const sack = diversion(set, vreka, wolves);
  return {
    feed: sack.throw, tick: sack.tick,
    wait() {
      grukka.root.position.set(17.6, 0, 19.4);
      grukka.face(18, 26, true);
      grukka.sit(stoneSeat());
    },
    approach() {
      grukka.walk();
      grukka.face(far.x, far.z, true);
      return (t: number) => {
        grukka.root.position.lerpVectors(bank, stream, t);
        if (t === 1) grukka.rest();
      };
    },
    escort() {
      if (sack.fed) {
        safe.set(15, 0, 19);
        bank.set(17, 0, 19);
      }
      vreka.rise();
      vreka.walk();
      vreka.face(ford.x, ford.z, true);
      let together = false;
      return (t: number) => {
        sack.crossing(t);
        if (t < 0.43) vreka.root.position.lerpVectors(far, ford, t / 0.43);
        else {
          if (!together) {
            grukka.face(bank.x, bank.z, true);
            vreka.face(safe.x, safe.z, true);
            grukka.walk();
            together = true;
          }
          vreka.root.position.lerpVectors(ford, safe, (t - 0.43) / 0.57);
          grukka.root.position.lerpVectors(stream, bank, (t - 0.43) / 0.57);
        }
        if (t === 1) { grukka.rest(); vreka.rest(); }
      };
    },
  };
}

// Trees of the same size share the painted geometry, just as they do in autumn.
const frosted = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();

/** Snow settles on upward-facing boughs. Leave the shared autumn model untouched. */
function snowCover(source: THREE.BufferGeometry) {
  const cached = frosted.get(source);
  if (cached) return cached;
  const bark = new THREE.Color('#443433'), fir = new THREE.Color('#204b4b');
  const snow = new THREE.Color('#e3effc'), paint = new THREE.Color();
  const geometry = source.clone();
  const points = geometry.getAttribute('position'), normals = geometry.getAttribute('normal');
  const colors = new Float32Array(points.count * 3);
  for (let i = 0; i < points.count; i++) {
    const h = points.getY(i), slope = normals.getY(i);
    const cover = THREE.MathUtils.smoothstep(slope + h * 0.044, 0.62, 0.98);
    paint.copy(h < 0.97 ? bark : fir).lerp(snow, cover).toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  frosted.set(source, geometry);
  return geometry;
}

export function frostPine(tree: THREE.Object3D) {
  tree.traverse(part => {
    if (!(part instanceof THREE.Mesh)) return;
    part.geometry = snowCover(part.geometry);
    part.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94 });
    part.name = 'winter-pine';
  });
}

/** Wild berries on the park side of the creek, in place of the city planters. */
export function holly(seed: number) {
  const shrub = new THREE.Group();
  shrub.name = 'park-holly';
  const deep = mat('#1c4435'), green = mat('#3c6737'), sage = mat('#6c853c'), berry = mat('#dc4634');
  const r = new SeededRng(seed + 114);
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4 + seed, reach = i < 2 ? 0.14 : 0.61;
    const x = reach * Math.cos(a), z = reach * Math.sin(a);
    const y = (i < 2 ? 0.82 : 0.37) + r.next() * 0.23;
    const leaves = new THREE.Mesh(new THREE.SphereGeometry(0.4 + 0.12 * r.next(), 6, 4), i % 3 === 1 ? sage : i % 2 ? deep : green);
    leaves.position.set(x, y, z);
    leaves.rotation.set(a, 0, a * 2);
    leaves.castShadow = leaves.receiveShadow = true;
    shrub.add(leaves);
    for (let j = 0; j < 3; j++) cyl(shrub, 0.06, 0.076, 0.128, x + j * 0.12, y + 0.31 - 0.075 * (j % 2), z + 0.29, berry, 5);
  }
  return batchSolids(shrub, [deep, green, sage, berry]);
}
