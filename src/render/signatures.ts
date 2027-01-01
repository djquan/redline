import * as THREE from 'three';
import type { SignatureMove } from '../rules/encounter';
import type { Actor } from './actor';
import { release } from './assets';
import type { Effects } from './fx';
import { campCup } from './partings';
import { CAMERA_OFFSET } from './projection';
import { enamel } from './shields';
import { swatch } from './wardrobe';

const gold = '#ffcc67', ivory = '#fff4c9', navy = '#212b4d';
const front = CAMERA_OFFSET.clone().normalize();
const right = new THREE.Vector3(1, 0, -1).normalize();

export const lastingMoves = ['gate', 'cornered', 'encore', 'foretold', 'bellwire', 'promised-return', 'paper-shadow', 'snapshot', 'asleep', 'hidden'] as const satisfies readonly (SignatureMove | 'bellwire' | 'promised-return' | 'paper-shadow' | 'snapshot' | 'asleep' | 'hidden')[];
export type LastingMove = typeof lastingMoves[number];

/** Small enamel pins on the near rim of the base, one per active effect. */
export function pin(move: LastingMove) {
  const { round, panel, finish } = swatch('mark-' + move);
  const colors = { hidden: '#124c53', asleep: '#39316d', snapshot: '#286677', 'paper-shadow': '#423075', gate: '#245685', cornered: '#75162c', encore: navy, foretold: '#593089', bellwire: '#135455', 'promised-return': '#943351' };
  round(gold, 0.32, 0.32, 0.04, 0, 0, 0).rotation.x = Math.PI / 2;
  round(colors[move], 0.277, 0.277, 0.04, 0, 0, 0.03).rotation.x = Math.PI / 2;
  switch (move) {
    case 'hidden': {
      const eye = round(ivory, 0.22, 0.22, 0.02, 0, 0, 0.07);
      eye.rotation.x = Math.PI / 2;
      eye.scale.z = 0.58;
      round(navy, 0.087, 0.087, 0.02, 0, 0, 0.096).rotation.x = Math.PI / 2;
      panel(colors.hidden, 0.5, 0.094, 0.02, 0, 0, 0.12, -0.78);
      panel(gold, 0.49, 0.048, 0.02, 0, 0, 0.145, -0.78);
      break;
    }
    case 'asleep':
      round(ivory, 0.196, 0.196, 0.02, -0.02, -0.01, 0.07).rotation.x = Math.PI / 2;
      round(colors.asleep, 0.16, 0.16, 0.02, 0.067, 0.065, 0.096).rotation.x = Math.PI / 2;
      panel(gold, 0.067, 0.067, 0.02, 0.11, 0.093, 0.12, Math.PI / 4);
      break;
    case 'snapshot':
      panel(ivory, 0.376, 0.231, 0.028, 0, -0.018, 0.067);
      panel(gold, 0.125, 0.056, 0.035, -0.085, 0.123, 0.076);
      round(navy, 0.088, 0.088, 0.05, 0, -0.014, 0.11).rotation.x = Math.PI / 2;
      break;
    case 'paper-shadow':
      panel(gold, 0.285, 0.298, 0.026, 0.049, 0.028, 0.073);
      panel(navy, 0.288, 0.284, 0.018, -0.044, -0.026, 0.098);
      panel(ivory, 0.249, 0.253, 0.024, -0.044, -0.026, 0.117);
      break;
    case 'gate':
      panel(ivory, 0.35, 0.19, 0.02, 0, -0.038, 0.066);
      for (const i of [-1, 0, 1]) panel(ivory, 0.077, 0.115, 0.02, i * 0.136, 0.098, 0.066);
      panel(navy, 0.095, 0.124, 0.02, 0, -0.078, 0.091);
      break;
    case 'promised-return':
      panel(ivory, 0.38, 0.115, 0.02, 0, 0, 0.07);
      panel(ivory, 0.115, 0.38, 0.02, 0, 0, 0.075);
      break;
    case 'bellwire':
      round(gold, 0.09, 0.17, 0.22, 0, 0.035, 0.076);
      panel(ivory, 0.39, 0.05, 0.035, 0, -0.08, 0.085);
      panel(gold, 0.085, 0.068, 0.035, 0, -0.145, 0.085);
      break;
    case 'cornered':
      for (const i of [-1, 0, 1]) panel(ivory, 0.067, i ? 0.26 : 0.38, 0.02, i * 0.137, 0, 0.07, -0.33);
      break;
    case 'encore':
      panel(gold, 0.303, 0.303, 0.02, 0, 0, 0.07, Math.PI / 4);
      break;
    case 'foretold':
      for (const d of [-1, 1]) panel(ivory, 0.15, 0.255, 0.02, d * 0.109, 0, 0.07, d * 0.11);
      break;
  }
  const badge = enamel(finish(), true);
  badge.lookAt(CAMERA_OFFSET);
  return badge;
}

/** A waist-high section of wall around every protected square. */
function gate() {
  const { panel, finish } = swatch('tollgate');
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    const part = (color: string, w: number, h: number, d: number, y: number, r = 0.94) => {
      panel(color, w, h, d, r * Math.sin(a), y, r * Math.cos(a)).rotation.y = a;
    };
    part(navy, 0.51, 0.24, 0.045, 0.18);
    part('#4a8bb2', 0.46, 0.12, 0.058, 0.18);
    part(gold, 0.51, 0.045, 0.071, 0.29);
    part(navy, 0.26, 0.19, 0.065, 0.39);
    part(ivory, 0.27, 0.048, 0.084, 0.49);
    part(gold, 0.06, 0.34, 0.079, 0.27);
  }
  return finish();
}

/** Four sets of claw marks converge on the quarry. */
function trap() {
  const { round, finish } = swatch('claws');
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    for (const j of [-1, 0, 1]) {
      const x = j * 0.205, z = 1 + Math.abs(j) * 0.12;
      const at = new THREE.Vector3(x, 0, z).applyAxisAngle(new THREE.Vector3(0, 1, 0), a);
      const cut = (color: string, w: number, y: number) => {
        const claw = round(color, 0.006, w, j ? 0.49 : 0.7, at.x, y, at.z);
        claw.rotation.set(-Math.PI / 2, a + j * 0.14, 0, 'YXZ');
        claw.scale.z = 0.18;
      };
      cut('#651524', 0.129, 0.09);
      cut('#ff8e45', 0.088, 0.115);
      cut(ivory, 0.034, 0.135);
    }
  }
  return finish();
}

function prediction() {
  const { panel, finish } = swatch('prophecy');
  for (const d of [-1, 1]) {
    panel('#623a98', 0.68, 0.95, 0.086, d * 0.34, 0, -0.08);
    panel(gold, 0.62, 0.88, 0.064, d * 0.33, 0, -0.02);
    panel(ivory, 0.58, 0.84, 0.048, d * 0.32, 0, 0.03);
    for (let i = 0; i < 4; i++) panel('#674b74', i === 3 ? 0.25 : 0.39, 0.038, 0.018, d * 0.315, 0.28 - 0.17 * i, 0.068);
  }
  panel('#dc385b', 0.086, 0.43, 0.03, -0.13, -0.352, 0.074);
  const book = finish();
  const page = swatch('turning-page');
  page.panel('#ffe4a9', 0.596, 0.822, 0.03, 0.301, 0, 0.013);
  for (const side of [-1, 1]) {
    page.panel('#623a98', 0.267, 0.267, 0.015, 0.308, 0.02, side * 0.04, Math.PI / 4);
    page.panel(ivory, 0.133, 0.133, 0.015, 0.308, 0.02, side * 0.057, Math.PI / 4);
  }
  const leaf = page.finish();
  leaf.position.z = 0.1;
  book.add(leaf);
  return { book, leaf };
}

function encore() {
  const { panel, oval, cord, finish } = swatch('fourth-action');
  for (let i = 0; i < 3; i++) {
    const h = -0.46 + i * 0.12;
    cord('#ffbe64', 0.026, [[-0.98, h, 0], [-0.37, h - 0.08, 0], [0.4, h + 0.09, 0], [0.95, h + 0.1, 0]]);
  }
  for (let i = 0; i < 3; i++) {
    const x = -0.75 + i * 0.43, y = -0.21 + i * 0.124;
    oval(ivory, 0.154, 0.099, 0.046, x, y, 0.044).rotation.z = 0.29;
    panel(ivory, 0.05, 0.47, 0.042, x + 0.126, y + 0.238, 0.05);
  }
  panel(ivory, 0.91, 0.128, 0.062, -0.19, 0.55, 0.045, 0.28);
  panel(navy, 0.559, 0.559, 0.059, 0.64, 0.3, 0.055, Math.PI / 4);
  panel(gold, 0.45, 0.45, 0.062, 0.64, 0.3, 0.09, Math.PI / 4);
  panel(ivory, 0.261, 0.261, 0.065, 0.64, 0.3, 0.13, Math.PI / 4);
  return finish();
}

/** Leave faces, health bars and damage numbers clear. The same two cups
 * appear again on the napkin at the Siding, with the same coloured glaze. */
export function signature(fx: Effects, move: SignatureMove, source: Actor, target: Actor, still: boolean) {
  const root = new THREE.Group(), materials = new Set<THREE.Material>();
  root.name = 'signature-' + move;
  root.position.copy(target.root.position);
  const friend = source !== target;
  let animate: (t: number) => void;
  let stowed: THREE.Object3D | undefined;
  switch (move) {
    case 'gate': {
      const wall = gate();
      root.add(wall);
      animate = t => { wall.scale.y = 0.12 + 0.99 * THREE.MathUtils.smoothstep(t, 0, 0.31); };
      break;
    }
    case 'cornered': {
      const claws = trap();
      root.add(claws);
      root.scale.setScalar(target.large ? 1.77 : 1);
      animate = t => { claws.scale.setScalar(1.52 - 0.52 * THREE.MathUtils.smoothstep(t, 0, 0.45)); };
      break;
    }
    case 'cups': {
      const cup = campCup(friend, true);
      const steam = swatch('steam');
      for (const x of [-0.082, 0.061]) steam.cord(ivory, 0.018, [[x, 0.43, 0], [x + 0.05, 0.52, 0], [x - 0.014, 0.65, 0], [x + 0.02, 0.76, 0]]);
      const wisps = steam.finish();
      cup.add(wisps);
      root.add(cup);
      const hand = !friend && source.grip('main');
      if (hand) {
        stowed = hand.children.find(o => o.userData.gear && o.visible);
        if (stowed) stowed.visible = false;
        root.scale.setScalar(source.look.scale);
        cup.position.set(0.36, -0.22, 0);
        cup.rotation.y = Math.PI;
        animate = t => {
          hand.getWorldPosition(root.position);
          hand.getWorldQuaternion(root.quaternion);
          wisps.position.y = 0.105 * t;
        };
      } else {
        cup.rotation.y = Math.PI * 1.25;
        root.position.y = 0.48;
        root.position.addScaledVector(right, -0.86).addScaledVector(front, 0.74);
        root.scale.setScalar(1.31);
        animate = t => {
          cup.position.y = 0.23 * Math.sin(Math.PI * t);
          cup.rotation.z = 0.17 * Math.sin(Math.PI * t);
          wisps.position.y = 0.12 * t;
        };
      }
      break;
    }
    case 'foretold': {
      const { book, leaf } = prediction();
      root.add(book);
      root.position.y = target.height * 0.35;
      root.position.addScaledVector(front, 1.03).addScaledVector(right, -0.93);
      root.lookAt(root.position.clone().add(front));
      root.rotateZ(-0.14);
      root.scale.setScalar(0.89);
      animate = t => { leaf.rotation.y = -Math.PI * THREE.MathUtils.smoothstep(t, 0.06, 0.69); };
      break;
    }
    case 'encore': {
      const music = encore();
      root.add(music);
      root.position.y = target.height * 0.14;
      root.position.addScaledVector(front, 2.15).addScaledVector(right, -0.32);
      root.scale.setScalar(0.8);
      root.lookAt(root.position.clone().add(front));
      animate = t => { music.position.y = 0.28 * t; };
      break;
    }
  }
  root.traverse(o => {
    if (!(o instanceof THREE.Mesh)) return;
    o.castShadow = o.receiveShadow = false;
    const m = o.material as THREE.MeshStandardMaterial;
    if (m.vertexColors) {
      o.material = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, toneMapped: false });
      m.dispose();
    } else {
      m.transparent = true;
      m.emissive.copy(m.color);
      m.emissiveIntensity = 0.26;
    }
    materials.add(o.material);
  });
  const tick = (t: number) => {
    const alpha = THREE.MathUtils.smoothstep(t, 0, 0.16) * (1 - THREE.MathUtils.smoothstep(t, 0.64, 1));
    for (const m of materials) m.opacity = alpha;
    animate(still ? 0.6 : t);
  };
  tick(0);
  const life = move === 'cups' ? (friend ? 0.69 : 0.45) : 0.92;
  fx.track(root, life, tick, 0, () => {
    if (stowed) stowed.visible = true;
    release(root);
  });
}
