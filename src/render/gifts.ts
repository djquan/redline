import * as THREE from 'three';
import type { Mate } from '../story/world';
import { MORNING_MARK } from '../world/camp';
import type { Actor } from './actor';
import { release } from './assets';
import { swatch } from './wardrobe';

function handle() {
  const { round, panel, finish } = swatch('dead-mans-handle');
  const leather = '#833925', brass = '#ffbd56', iron = '#333345';
  round(iron, 0.08, 0.115, 0.54, -0.29, -0.285, 0);
  for (const y of [-0.46, -0.33, -0.2]) round(brass, 0.122, 0.122, 0.048, -0.29, y, 0);
  round(iron, 0.16, 0.16, 0.14, -0.29, -0.065, 0);
  round(leather, 0.087, 0.087, 1.17, 0.02, 0, 0).rotation.z = Math.PI / 2;
  for (const x of [-0.56, -0.24, 0.18, 0.59]) round(brass, 0.118, 0.118, 0.05, x, 0, 0).rotation.z = Math.PI / 2;
  for (const x of [-0.49, -0.42, -0.35, 0.27, 0.36, 0.45, 0.54]) round(iron, 0.094, 0.094, 0.025, x, 0, 0).rotation.z = Math.PI / 2;
  panel('#e82e37', 0.29, 0.079, 0.128, -0.39, 0.108, 0);
  return finish();
}

/** Fluorescent cloth over mail. The shoulder and waist stripes wrap round the back. */
export function safetyVest() {
  const { panel, round, finish } = swatch('safety-vest');
  const yellow = '#f8ec17', orange = '#ff7619', silver = '#fffde6';
  round(yellow, 0.51, 0.49, 0.65, 0, -0.05, 0);
  for (const d of [-1, 1]) {
    const x = d * 0.294;
    panel(yellow, 0.29, 0.19, 0.76, x, 0.24, 0);
    panel(orange, 0.18, 0.2, 0.78, x, 0.244, 0);
    panel(silver, 0.089, 0.21, 0.79, x, 0.25, 0);
    for (const z of [-0.4, 0.4]) {
      panel(yellow, 0.31, 0.61, 0.12, x, -0.013, z).rotation.y = Math.sign(z) * d * 0.51;
      panel(orange, 0.182, 0.605, 0.07, x, -0.009, z * 1.16).rotation.y = Math.sign(z) * d * 0.51;
      panel(silver, 0.084, 0.61, 0.055, x, -0.008, z * 1.2).rotation.y = Math.sign(z) * d * 0.51;
    }
  }
  round(orange, 0.57, 0.57, 0.164, 0, -0.227, 0);
  round(silver, 0.577, 0.577, 0.069, 0, -0.227, 0);
  panel('#353645', 0.054, 0.63, 0.038, 0, -0.062, 0.51);
  panel('#b42837', 0.19, 0.112, 0.051, 0.2, -0.061, 0.56);
  return finish();
}

function wire() {
  const { cord, panel, finish } = swatch('live-wire');
  const copper = '#f58a4b';
  for (let i = 0; i < 3; i++) {
    const turns: [number, number, number][] = [];
    for (let j = 0; j <= 14; j++) {
      const angle = j * Math.PI / 7;
      turns.push([(0.27 + 0.051 * i) * Math.cos(angle), (0.25 + 0.055 * i) * Math.sin(angle) - 0.32, i * 0.061 - 0.08]);
    }
    cord(['#294572', '#4ecaff', '#156eb8'][i]!, 0.04, turns);
  }
  for (const d of [-1, 1]) panel('#f6be31', 0.195, 0.12, 0.28, d * 0.32, -0.34, 0);
  cord('#21365c', 0.039, [[-0.26, -0.54, 0.04], [-0.37, -0.69, 0.12], [-0.3, -0.87, 0.085]]);
  cord(copper, 0.021, [[-0.3, -0.87, 0.085], [-0.26, -0.92, 0.086], [-0.195, -0.94, 0.086]]);
  cord('#16428c', 0.045, [[0.29, -0.5, 0.05], [0.46, -0.24, 0.05], [0.43, 0.07, 0.06]]);
  cord(copper, 0.027, [[0.43, 0.07, 0.06], [0.42, 0.16, 0.06], [0.37, 0.24, 0.06]]);
  const coil = finish();
  const spark = new THREE.Group();
  spark.name = 'blue-spark';
  spark.position.set(0.37, 0.24, 0.06);
  const light = new THREE.MeshBasicMaterial({ color: '#80faff', toneMapped: false });
  for (let j = 0; j < 3; j++) {
    const bolt = new THREE.Mesh(new THREE.OctahedronGeometry(0.17), light);
    bolt.scale.set(0.18, j ? 0.79 : 1.32, 0.23);
    bolt.rotation.z = j * 1.047 + 0.2;
    spark.add(bolt);
  }
  coil.add(spark);
  return coil;
}

function printed(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = 384; c.height = Math.round(c.width * h / w);
  draw(c.getContext('2d')!);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false, side: THREE.DoubleSide }));
}

function guide() {
  const { panel, finish } = swatch('sharp-elbows');
  for (const d of [-1, 1]) {
    panel('#105969', 0.62, 0.81, 0.066, d * 0.305, 0, -0.061);
    panel('#ecce94', 0.549, 0.74, 0.085, d * 0.281, 0, 0.01);
  }
  panel('#bb3923', 0.072, 0.51, 0.025, 0.4, -0.3, 0);
  panel('#f5af2f', 0.048, 0.53, 0.048, 0.594, 0, 0.055);
  panel('#f5e1a6', 0.04, 0.08, 0.04, 0.594, 0.303, 0.055);
  panel('#27394c', 0.019, 0.034, 0.019, 0.594, 0.348, 0.055);
  const book = finish();
  const map = printed(1.11, 0.714, g => {
    g.fillStyle = '#fff0c8'; g.fillRect(0, 0, 384, 250);
    g.fillStyle = '#aa352f'; g.font = 'bold 48px Georgia,serif';
    g.fillText('Sharp', 18, 61); g.fillText('Elbows', 14, 115);
    g.fillStyle = '#d8b37c'; g.fillRect(188, 0, 8, 250);
    g.strokeStyle = '#615548'; g.lineWidth = 7;
    for (let i = 0; i < 4; i++) {
      g.beginPath(); g.moveTo(21, 152 + 21 * i); g.lineTo(162, 152 + 21 * i); g.stroke();
      g.beginPath(); g.moveTo(222, 32 + 45 * i); g.lineTo(270, 32 + 45 * i); g.lineTo(320, 79 + 45 * i); g.lineTo(368, 79 + 45 * i); g.stroke();
    }
    g.lineWidth = 11; g.strokeStyle = '#dc3623';
    g.beginPath(); g.moveTo(212, 210); g.lineTo(266, 151); g.lineTo(243, 95); g.lineTo(344, 45);
    g.moveTo(316, 35); g.lineTo(351, 43); g.lineTo(336, 77); g.stroke();
  });
  map.position.z = 0.06;
  book.add(map);
  return book;
}

function token() {
  const { panel, round, finish } = swatch('lucky-token');
  round('#f29b2d', 0.36, 0.36, 0.115, 0, 0, 0).rotation.x = Math.PI / 2;
  for (const d of [-1, 1]) {
    round('#844228', 0.305, 0.305, 0.018, 0, 0, d * 0.06).rotation.x = Math.PI / 2;
    // Both sides have his good profile, right down to the pointed ear.
    const gold = '#ffdb65';
    round(gold, 0.155, 0.155, 0.045, 0, 0.033, d * 0.073).rotation.x = Math.PI / 2;
    const ear = round(gold, 0, 0.078, 0.202, -0.148 * d, 0.073, d * 0.081);
    ear.rotation.z = 1.16 * d;
    round('#67341b', 0.032, 0.032, 0.021, 0.086 * d, 0.065, d * 0.103).rotation.x = Math.PI / 2;
    for (const x of [-0.09, -0.04, 0.01]) panel(gold, 0.063, 0.087, 0.038, x * d, 0.168, d * 0.083, 0.4 * d);
    panel(gold, 0.114, 0.077, 0.05, 0.15 * d, 0.016, d * 0.078, -0.41 * d);
    panel(gold, 0.215, 0.097, 0.05, -0.025 * d, -0.148, d * 0.08);
  }
  return finish();
}

function slip() {
  const paper = new THREE.Group();
  paper.name = 'transfer-slip';
  paper.add(printed(0.83, 0.47, g => {
    g.fillStyle = '#ffdca4'; g.fillRect(0, 0, 384, 218);
    g.fillStyle = '#b82239'; g.fillRect(0, 0, 384, 54);
    g.fillStyle = '#fff7e3'; g.font = 'bold 41px sans-serif'; g.fillText('TRANSFER', 25, 42);
    g.fillStyle = '#502633'; g.font = 'bold 84px monospace'; g.fillText('8:47', 30, 154);
    g.fillRect(25, 178, 226, 9);
    g.setLineDash([6, 10]); g.strokeStyle = '#9e4a36'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(290, 0); g.lineTo(290, 218); g.stroke();
    g.fillStyle = '#b82239'; g.beginPath(); g.arc(335, 132, 34, 0, 2 * Math.PI); g.fill();
    g.fillStyle = '#fff1bf'; g.font = 'bold 46px sans-serif'; g.fillText('R', 317, 148);
  }));
  return paper;
}

const items = { maren: handle, brannoch: safetyVest, grukka: wire, pip: guide, fizzwick: token, ilyrene: slip };

/** Face the object to the light before attaching it to the grip. It then
 * follows the same skeleton as the hand through the rest of the shot. */
function present(actor: Actor, who: Mate, side: number) {
  const vest = who === 'brannoch', reading = who === 'pip', transfer = who === 'ilyrene';
  const e = (x: number, y = 0, z = 0) => new THREE.Euler(x, y, z);
  const joints: Record<string, THREE.Euler> = {
    'head.quaternion': vest ? e(-0.25, 0.11, -0.08) : transfer ? e(-0.38, 0.28) : e(reading ? 0.33 : 0.12, -0.16, -0.07),
  };
  if (vest) {
    joints['upperarmr.quaternion'] = e(2.31, 0, 0.89);
    joints['upperarml.quaternion'] = e(2.36, 0, -0.89);
    joints['lowerarmr.quaternion'] = e(-0.94, 0, -0.54);
    joints['lowerarml.quaternion'] = e(-0.94, 0, 0.54);
  } else if (who === 'fizzwick') {
    joints['head.quaternion'] = e(0.03, -0.46, 0.13);
    joints['upperarmr.quaternion'] = e(1.52, 0, 1.37);
    joints['lowerarmr.quaternion'] = e(0.22, 0, -0.21);
  } else if (transfer) {
    joints['upperarml.quaternion'] = e(0.85, 0, -1.04);
    joints['lowerarml.quaternion'] = e(-0.13, 0, 0.22);
  } else {
    joints['upperarmr.quaternion'] = e(reading ? 1.91 : 1.62, 0, reading ? 0.66 : 0.9);
    joints['lowerarmr.quaternion'] = e(0.14, 0, reading ? -0.5 : -0.08);
    if (reading) {
      joints['upperarml.quaternion'] = e(1.91, 0, -0.66);
      joints['lowerarml.quaternion'] = e(0.14, 0, 0.5);
    }
  }
  const reset = actor.takeMark(MORNING_MARK.x * 2 + side * 0.79, MORNING_MARK.y * 2 - side * 0.79, Math.PI / 4 - side * 0.2, joints);
  const gift = items[who]();
  gift.userData.presenting = true;
  if (vest) actor.root.getObjectByName('chest')!.add(gift);
  else {
    const hand = actor.grip(transfer ? 'off' : 'main')!;
    const grip = hand.getWorldPosition(new THREE.Vector3());
    if (reading) grip.lerp(actor.grip('off')!.getWorldPosition(new THREE.Vector3()), 0.5);
    const pivot = new THREE.Group();
    actor.root.add(pivot);
    pivot.position.copy(actor.root.worldToLocal(grip));
    pivot.rotation.set(0, Math.PI / 4, 0, 'YXZ');
    pivot.scale.setScalar(actor.look.scale);
    gift.rotation.set(reading ? -1.14 : -0.44, 0, transfer ? 0.14 : -0.06);
    if (who === 'maren') gift.position.x = 0.16;
    if (reading) gift.position.set(0, 0.035, 0.20);
    if (transfer) gift.position.set(0.29, 0.18, 0);
    pivot.add(gift);
    hand.attach(pivot);
  }
  // Start from a believable grip. Move the bones, so the held object
  // follows the wrist as the actor raises it into the light.
  const movements: Array<(progress: number) => void> = [];
  function lift(bone: string, from: THREE.Euler) {
    const joint = actor.root.getObjectByName(bone)!;
    const start = new THREE.Quaternion().setFromEuler(from), end = joint.quaternion.clone();
    movements.push(progress => joint.quaternion.slerpQuaternions(start, end, progress));
  }
  if (vest) {
    lift('upperarmr', e(2.19, 0, 0.82));
    lift('upperarml', e(2.24, 0, -0.82));
    lift('lowerarmr', e(0.21, 0, -0.16));
    lift('lowerarml', e(0.21, 0, 0.16));
    lift('head', e(0.33));
  } else if (transfer) {
    lift('upperarml', e(1.79, 0, -0.99));
    lift('head', e(0.07, 0.23));
  } else if (reading) {
    lift('upperarmr', e(2.21, 0, 0.66));
    lift('upperarml', e(2.21, 0, -0.66));
    lift('head', e(0.08, 0.26));
  } else if (who === 'grukka') {
    lift('upperarmr', e(2.13, 0, 0.98));
    lift('head', e(0.36, -0.29));
  } else if (who === 'maren') {
    lift('upperarmr', e(1.97, 0, 0.62));
    lift('head', e(0.27, 0.12));
  }
  const spark = gift.getObjectByName('blue-spark');
  let settled = false;
  return {
    tick(t: number, still: boolean) {
      if (!settled) {
        const delay = side > 0 ? 0.65 : 0.35;
        const up = still ? 1 : THREE.MathUtils.smoothstep(t, delay, delay + 0.73);
        for (const move of movements) move(up);
        // Maren slides her hand over to leave space for a second grip.
        if (who === 'maren') gift.position.x = -0.14 + up * 0.3;
        if (who === 'fizzwick') {
          const hop = still ? 1 : THREE.MathUtils.clamp((t - 0.43) / 0.97, 0, 1);
          gift.position.y = 0.31 + 3.6 * hop * (1 - hop);
          gift.rotation.y = 2 * Math.PI * hop;
          settled = hop === 1;
        } else settled = up === 1;
      }
      if (spark) {
        spark.rotation.z = still ? 0 : t * 2.3;
        spark.scale.setScalar(still ? 1 : 1 + 0.21 * Math.sin(t * 10));
      }
    },
    dispose() {
      if (vest) gift.removeFromParent();
      else gift.parent!.removeFromParent();
      release(gift);
      reset();
    },
  };
}

export function morningGifts(mates: readonly Mate[], actorOf: (id: Mate) => Actor | undefined) {
  const subjects = mates.flatMap((id, i) => {
    const actor = actorOf(id);
    return actor ? [present(actor, id, mates.length === 1 ? 0 : i ? 1 : -1)] : [];
  });
  let elapsed = 0;
  return {
    // Leave room for a raised transfer and for the tallest point of the hat.
    framing(width: number, height: number) {
      const w = mates.length === 1 ? 3.2 : 5.32;
      const h = mates.includes('ilyrene') ? 2.95 : 2.49;
      return Math.max(1, Math.min(width / w, height / h, 166));
    },
    tick(dt: number, still: boolean) {
      elapsed += dt;
      for (const subject of subjects) subject.tick(elapsed, still);
    },
    dispose() { for (const subject of subjects) subject.dispose(); },
  };
}
