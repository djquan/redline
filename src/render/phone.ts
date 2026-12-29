import * as THREE from 'three';
import type { Look } from '../rules/look';
import type { Actor } from './actor';
import { release } from './assets';
import { closeUp, e, frame, handOver, reachWith, turn, type Performer } from './performance';
import { closeup } from './closeup';
import { swatch } from './wardrobe';

function image(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = Math.round(512 * h / w);
  draw(canvas.getContext('2d')!);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false, alphaTest: 0.5 }));
}

/** An evening train crosses the river on the lock screen. No sender
 * appears on the notification. Only Denise knows who sent it. */
function face(g: CanvasRenderingContext2D) {
  const sky = g.createLinearGradient(0, 0, 0, 944);
  for (const [stop, color] of [[0, '#093150'], [0.44, '#1e859e'], [0.75, '#ffbd85'], [0.79, '#548b98'], [1, '#072943']] as const) sky.addColorStop(stop, color);
  g.fillStyle = sky;
  g.fillRect(0, 0, 512, 946);
  g.fillStyle = '#fff5b8';
  g.beginPath(); g.arc(360, 667, 73, 0, Math.PI * 2); g.fill();
  for (let i = 0; i < 40; i++) {
    g.fillStyle = i % 3 ? '#c9e3d8' : '#ffdeb4';
    g.fillRect((i * 127 + 77) % 512, 38 + i * 53 % 519, i % 3 + 1, i % 3 + 1);
  }
  g.fillStyle = '#12263d';
  g.fillRect(0, 716, 512, 20);
  for (let i = 0; i < 4; i++) {
    const x = i * 167 - 132;
    g.fillRect(x, 665, 161, 51);
    g.fillRect(x + 33, 656, 71, 10);
    g.fillRect(x + 90, 736, 16, 103);
    for (let j = 0; j < 8; j++) {
      g.fillStyle = (i * 7 + j) % 5 ? '#ffe8a3' : '#903b36';
      g.fillRect(x + 5 + 19 * j, 677, 14, 18);
    }
    g.fillStyle = '#12263d';
  }
  for (let i = 0; i < 21; i++) {
    g.fillStyle = i % 3 ? '#ffcf86' : '#afddca';
    g.fillRect(293 + i * 101 % 105, 751 + i * 37 % 133, 14 + i * 17 % 38, 3);
  }
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.font = '700 162px Overpass, sans-serif';
  g.fillText('8:47', 256, 237);
  g.font = '700 44px Overpass, sans-serif';
  g.fillText('NO SERVICE', 256, 307);
  g.fillRect(427, 27, 51, 23);
  g.fillRect(479, 34, 6, 10);
  g.fillStyle = '#123c51';
  g.fillRect(442, 31, 32, 15);
  g.fillStyle = '#f2fbff';
  g.fillRect(187, 900, 138, 7);
  // Three hairline cracks share an origin at the chip under the thumb.
  g.strokeStyle = '#cff5ff9c'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(512, 592); g.lineTo(469, 640); g.lineTo(461, 676);
  g.moveTo(512, 592); g.lineTo(479, 583); g.lineTo(452, 558);
  g.moveTo(512, 592); g.lineTo(488, 614); g.lineTo(437, 628); g.stroke();
}

type PhoneShot = 'glass' | 'chip' | 'call-back' | 'returned-phone' | 'voice-note';

function handset(shot: PhoneShot) {
  const { panel, round, finish } = swatch('black-glass');
  const dark = '#0d1322', steel = '#68728a';
  panel(steel, 1.81, 3.21, 0.19, 0, 0, 0);
  panel(dark, 1.782, 3.183, 0.196, 0, 0, 0.015);
  panel(steel, 0.31, 0.032, 0.025, 0, 1.526, 0.111);
  round('#26476a', 0.043, 0.043, 0.025, -0.286, 1.526, 0.109).rotation.x = Math.PI / 2;
  for (const y of [0.72, 0.34]) panel(steel, 0.057, 0.274, 0.124, -0.914, y, -0.008);
  panel(dark, 0.113, 0.096, 0.032, 0.858, -0.382, 0.116, 0.48);
  panel('#dae1e6', 0.068, 0.048, 0.034, 0.856, -0.35, 0.127, -0.63);
  const phone = finish();
  const screen = image(1.608, 2.95, face);
  screen.position.set(0, -0.038, 0.118);
  const message = image(1.508, 0.622, g => {
    g.fillStyle = '#e8f6fc';
    g.beginPath(); g.roundRect(0, 0, 512, 210, 27); g.fill();
    g.fillStyle = '#0b2435';
    g.font = '700 54px Overpass, sans-serif';
    g.fillText(shot === 'call-back' || shot === 'voice-note' ? 'Marcus Okafor' : 'Train’s being weird.', 23, 84, 466);
    if (shot === 'voice-note') {
      g.fillStyle = '#176992';
      for (let i = 0; i < 46; i++) {
        const h = 9 + 66 * Math.abs(Math.sin(i * 1.37) * Math.cos(i * 0.31));
        g.fillRect(28 + i * 10, 143 - h / 2, 6, h);
      }
    } else g.fillText(shot === 'call-back' ? 'Incoming call' : 'Save me a plate.', 23, 158, 466);
  });
  message.name = shot === 'call-back' ? 'marcus-calling' : shot === 'voice-note' ? 'marcus-recording' : 'save-me-a-plate';
  message.position.set(0, 0.038, 0.129);
  phone.add(screen, message);
  return { phone, message };
}

/** Denise feels for the same chip you saw at Thornwood. */
export function phoneInHand(look: Look, shot: PhoneShot) {
  const denise = shot === 'chip' || shot === 'returned-phone' || shot === 'voice-note';
  const { phone, message } = handset(shot);
  const { panel, round, oval, finish } = swatch(denise ? 'denise-hand' : 'rider-hand');
  const skin = denise ? '#' + new THREE.Color(look.skin).multiplyScalar(1.55).getHexString() : '#ac5c35', seam = denise ? '#1a2b43' : '#713628';
  const sleeve = denise ? '#ed5a21' : look.cloth, tape = denise ? '#fff7e7' : look.accent;
  round(sleeve, 0.69, 1.12, 5.1, 0.34, -3.86, -0.98).rotation.z = 0.105;
  round(seam, 0.766, 0.75, 0.36, 0.081, -1.603, -0.98);
  for (const y of [-1.471, -1.721]) round(tape, 0.771, 0.771, 0.071, 0.081, y, -0.98);
  oval(skin, 1.184, 1.245, 0.41, 0.014, -0.473, -0.555);
  oval(skin, 0.549, 0.688, 0.44, 0.766, -0.913, -0.48).rotation.z = -0.49;
  for (const [i, y] of [0.66, 0.204, -0.251, -0.692].entries()) {
    const x = -0.981 + (i === 3 ? 0.071 : 0);
    oval(skin, 0.21, 0.218, 0.391, x, y, -0.174).rotation.y = -0.151;
    oval(skin, 0.211, 0.194, 0.192, x + 0.036, y, 0.122).rotation.z = 0.19;
    if (!denise) panel('#ffd494', 0.093, 0.018, 0.027, x + 0.038, y, 0.311, 0.127);
  }
  const hand = finish();
  const grip = swatch('glass-thumb');
  grip.oval(skin, 0.322, 0.632, 0.295, -0.042, -0.264, -0.177).rotation.x = 0.76;
  grip.oval(skin, 0.231, 0.405, 0.236, 0, 0.085, 0.181).rotation.x = 0.31;
  if (denise) grip.oval('#aa7661', 0.145, 0.166, 0.058, 0.003, 0.252, 0.406).rotation.x = -0.1;
  else for (let i = -1; i <= 1; i++) grip.panel('#ffbc73', 0.063, 0.018, 0.024, i * 0.088, 0.155, 0.429 - i * i * 0.021);
  const thumb = grip.finish();
  hand.add(phone, thumb);
  message.visible = shot !== 'glass';
  const view = closeup(hand, true, (t, lift) => {
    const touch = denise ? THREE.MathUtils.smoothstep(t, 0.35, 0.92) : 0;
    thumb.rotation.z = 0.212 + 0.36 * touch;
    thumb.position.set(1.085 - touch * 0.06, -0.954 + 0.244 * touch, 0.09);
    hand.position.set(-0.05, -0.009 - 1.78 * (1 - lift), 0);
    hand.rotation.set(-0.04 + 0.83 * (1 - lift), -0.118 + 0.21 * touch, denise ? -0.07 : 0.063);
  });
  return { view, page(line: number) { message.visible = shot !== 'glass' || line > 1; } };
}

/** The clerk calls from the near side. The blue payphone belongs to the reflection. */
export function nightClerk(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>) {
  const clerk = cast.get('extra-night-clerk')?.actor;
  const hand = clerk?.grip('main');
  if (!clerk || !hand) return;
  at.copy(clerk.root.position).setY(1.28);
  const leave = clerk.takeMark(at.x, at.z, 0.94, {
    'upperarmr.quaternion': e(1.96, 0, 0.72), 'lowerarmr.quaternion': e(-0.82, 0, 0.42),
  });
  const cell = swatch('station-mobile');
  cell.panel('#1d3046', 0.26, 0.52, 0.078, 0, 0.26, 0);
  cell.panel('#d44b38', 0.24, 0.49, 0.025, 0, 0.245, -0.05);
  cell.panel('#192535', 0.1, 0.064, 0.026, 0.04, 0.22, -0.071);
  const phone = cell.finish();
  const lift = reachWith(clerk, 'r', new THREE.Vector3(-1, -1, 0.1));
  const cheek = new THREE.Vector3(at.x - 0.08, 1.36, at.z + 0.55);
  phone.rotation.set(0.32, -0.92, 0.18, 'YXZ');
  clerk.root.add(phone);
  const look = turn(clerk, 'head', e(-0.08, -0.19, -0.14), e(-0.26, 0.23, -0.08));
  let t = 0;
  return closeUp(cast, [clerk], {
    nameSide: 'above', framing: frame(3.42, 3.27),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      look(THREE.MathUtils.smoothstep(t, 0.1, 0.94));
      lift(cheek);
      clerk.root.worldToLocal(hand.getWorldPosition(phone.position));
      phone.position.y += 0.16;
    },
    dispose() { phone.removeFromParent(); release(phone); leave(); },
  });
}

/** Frame the pair the same way at the gate and when Denise finally places you. */
export function rememberYou(shot: 'at-the-gate' | 'plate-message' | 'lend-phone' | 'empty-cup' | 'listen-again' | 'gray-coat',
  at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, player: Actor, set: THREE.Object3D) {
  const gate = shot !== 'listen-again' && shot !== 'gray-coat';
  const denise = cast.get(gate ? 'foe-1' : 'extra-denise')?.actor;
  const hand = denise?.grip('main');
  if (!denise || !hand) return;
  const x = gate ? 10.56 : 16.02, z = gate ? 23.04 : 21.18;
  if (shot === 'lend-phone') {
    const { phone } = handset('chip');
    phone.scale.setScalar(0.15);
    return handOver(at, cast, set, denise, player, phone, x, z);
  }
  const listen = shot === 'listen-again' || shot === 'plate-message';
  const left = player.takeMark(x - 0.66, z + 0.47, 1.63, { 'head.quaternion': e(0.11, 0.38) });
  const right = denise.takeMark(x + 0.62, z - 0.52, 0.14, listen ? {
    'upperarmr.quaternion': e(1.67, 0, 0.55), 'lowerarmr.quaternion': e(-0.17, 0, -0.64),
  } : {});
  const phone = listen ? handset(gate ? 'chip' : 'voice-note').phone : undefined;
  if (phone) {
    phone.name = gate ? 'denise-reading' : 'denise-listening';
    phone.position.copy(hand.getWorldPosition(new THREE.Vector3()));
    phone.rotation.set(-0.38, 0.26, -0.12, 'YXZ');
    phone.scale.setScalar(0.15);
    phone.translateY(0.13);
    hand.attach(phone);
  }
  const glance = turn(denise, 'head', shot === 'at-the-gate' ? e(0.06, -0.28) : e(0.55, -0.19), e(-0.11, -0.56, 0.09));
  const nod = turn(player, 'head', e(0.11, 0.38), e(0.46, 0.13));
  const lift = shot === 'empty-cup' && reachWith(player, 'r', new THREE.Vector3(0.4, -1, 1));
  const cup = new THREE.Vector3();
  at.set(x, 1.15, z);
  let t = 0, coffee = false;
  return closeUp(cast, [player, denise], {
    nameSide: 'above', framing: frame(4.23, 3.62),
    page(line) { coffee = line > 1; t = 0; },
    tick(dt, still) {
      t += dt;
      const shift = still ? 1 : THREE.MathUtils.smoothstep(t, 0.42, 1.31);
      if (lift) {
        const sip = still ? 1 : THREE.MathUtils.smoothstep(t, 0, 0.79);
        cup.set(0.62, 0.86 + 0.37 * sip, 0.06).multiplyScalar(player.look.scale).add(player.root.position);
        lift(cup);
        nod(sip * 0.61);
        glance(shift);
      } else {
        glance(coffee ? 1 - shift : shift);
        nod(coffee ? shift : 0);
      }
    },
    dispose() {
      if (phone) { phone.removeFromParent(); release(phone); }
      left(); right();
    },
  });
}
