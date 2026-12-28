import * as THREE from 'three';
import { yardPigeon } from './air-mail';
import type { Actor } from './actor';
import { batchSolids, box, cyl, mat } from './solids';
import { steamRibbon } from './steam';
import { yardPhone } from './yard';
import { swatch } from './wardrobe';

function openCoach() {
  const { panel, finish } = swatch('open-coach');
  const brass = '#c6874b', iron = '#23192a';
  // The vestibule covers the two bright panes and mail slot when the doors slide aside.
  panel(iron, 4.07, 3.78, 0.12, 0, 2.94, 0);
  panel('#463339', 3.65, 3.42, 0.12, 0, 2.94, 0.035);
  for (const side of [-1, 1]) {
    panel(brass, 0.081, 3.57, 0.1, side * 1.8, 2.96, 0.14);
    panel('#ffe0a0', 0.096, 3.4, 0.09, side * 1.65, 2.94, 0.16);
    for (const y of [1.59, 3.97]) panel(brass, 0.4, 0.087, 0.087, side * 1.72, y, 0.18);
  }
  for (let i = 0; i < 4; i++) {
    panel(iron, 3.73, 0.3, 0.44, 0, 1.02 - 0.29 * i, 0.2 + i * 0.4);
    panel(brass, 3.76, 0.07, 0.12, 0, 1.15 - 0.29 * i, 0.39 + i * 0.4);
  }
  const stairs = finish();
  stairs.position.set(20, 0, 4.37);
  return stairs;
}

function paper(name: string, width: number, depth: number, paint: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = c.height = 384;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffe7b3'; g.fillRect(0, 0, 384, 384);
  paint(g);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, toneMapped: false }));
  sheet.name = name;
  return sheet;
}

function envelope() {
  return paper('nells-letter', 1.38, 0.95, g => {
    g.fillStyle = '#fff4cd'; g.fillRect(7, 8, 370, 369);
    g.strokeStyle = '#a55834'; g.lineWidth = 8;
    g.beginPath(); g.moveTo(4, 0); g.lineTo(192, 224); g.lineTo(380, 0); g.stroke();
    g.fillStyle = '#bd2038'; g.beginPath(); g.ellipse(192, 209, 34, 48, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1c7181'; g.fillRect(287, 26, 69, 117);
    g.fillStyle = '#fce6b4'; g.font = 'bold 64px serif';
    g.translate(345, 106); g.rotate(Math.PI); g.fillText('7', 0, 45);
  });
}

/** A board folded into quarters and the move somebody has pencilled in. */
function chessboard() {
  return paper('folded-chessboard', 1.57, 1.57, g => {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      g.fillStyle = (x + y) % 2 ? '#644348' : '#fff3cb';
      g.fillRect(16 + x * 44, 16 + y * 44, 44, 44);
    }
    for (let i = 0; i < 2; i++) {
      g.fillStyle = '#57331855'; g.fillRect(185, 0, 7, 384);
      g.fillStyle = '#fff8df75'; g.fillRect(192, 0, 6, 384);
      g.translate(384, 0); g.rotate(Math.PI / 2);
    }
    g.strokeStyle = '#7822af'; g.lineWidth = 14; g.lineCap = 'round';
    g.beginPath(); g.moveTo(81, 82); g.lineTo(84, 171); g.lineTo(125, 169); g.stroke();
    g.beginPath(); g.arc(127, 169, 17, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(216, 254); g.lineTo(302, 257); g.lineTo(300, 300); g.stroke();
  });
}

function sketch() {
  return paper('five-legs', 1.42, 1.13, g => {
    g.strokeStyle = '#803684'; g.lineWidth = 12; g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(24, 224); g.quadraticCurveTo(53, 126, 108, 163);
    g.lineTo(232, 156); g.lineTo(273, 49); g.lineTo(290, 84); g.lineTo(322, 45);
    g.lineTo(317, 90); g.lineTo(358, 158); g.lineTo(330, 171); g.lineTo(289, 142);
    g.lineTo(266, 233); g.lineTo(92, 239); g.quadraticCurveTo(55, 188, 108, 163);
    for (const [x, dx, y] of [[102, -32, 312], [125, 17, 334], [179, -17, 300], [229, -5, 329], [249, 47, 302]] as const) {
      g.moveTo(x, 238); g.lineTo(x + dx, y); g.lineTo(x + dx + 17, y);
    }
    g.moveTo(302, 110); g.lineTo(305, 110); g.stroke();
  });
}

export function chessKnight(finish: 'brass' | 'white') {
  const g = new THREE.Group(), body = mat(finish === 'brass' ? '#f5ac43' : '#fff4d8'), edge = mat('#fff2a3'), black = mat('#37251c');
  g.name = finish + '-knight';
  cyl(g, 0.18, 0.21, 0.075, 0, 0, 0, body);
  cyl(g, 0.105, 0.171, 0.25, 0, 0.064, 0, body);
  box(g, 0.18, 0.29, 0.17, 0.02, 0.21, 0, body).rotation.z = 0.21;
  box(g, 0.275, 0.164, 0.16, -0.085, 0.366, 0, body).rotation.z = 0.47;
  box(g, 0.06, 0.135, 0.1, 0.078, 0.466, 0, edge).rotation.z = -0.21;
  box(g, 0.046, 0.046, 0.178, -0.069, 0.448, 0, black);
  return batchSolids(g, [body, edge, black]);
}

function fourHoles() {
  const g = new THREE.Group(), blue = mat('#1d77a7'), hole = mat('#102542');
  g.name = 'four-hole-button';
  cyl(g, 0.18, 0.18, 0.06, 0, 0, 0, blue);
  for (const x of [-0.05, 0.05]) for (const z of [-0.05, 0.05]) cyl(g, 0.028, 0.028, 0.012, x, 0.06, z, hole, 8);
  return batchSolids(g, [blue, hole]);
}

type Player = { actor: Actor; ring: THREE.Mesh };

/** The slot is in the left coach door. The writing surface is a parcel
 * cart just across the line. No scene choreography changes a saved tile. */
export function nightPost() {
  const root = new THREE.Group();
  root.name = 'night-post';
  const { cabinet, hammer } = yardPhone();
  root.add(cabinet);
  let call = Infinity;
  let pigeon: ReturnType<typeof yardPigeon> | undefined;
  const vents = [-9.62, -2.38, 2.38, 9.62].map(x => {
    const joint = new THREE.Group();
    joint.position.set(20 + x, 0.67, 3.98);
    joint.scale.setScalar(Math.abs(x) < 3 ? 1.24 : 1.91);
    joint.rotation.y = Math.sign(x) * 0.74 + Math.PI;
    root.add(joint);
    return steamRibbon(joint, 'coach-steam', 0, 0, 0);
  });
  const letter = envelope(), board = chessboard(), knight = chessKnight('brass'), button = fourHoles();
  const horse = sketch();
  horse.rotation.y = 0.22;
  horse.position.set(15.11, 1.64, 6.98);
  horse.visible = false;
  root.add(letter, board, knight, button, horse);
  letter.visible = board.visible = button.visible = false;
  knight.position.set(17.47, 1.59, 7.53);
  board.position.set(16.57, 1.61, 7);
  button.position.set(16.83, 1.63, 7.18);
  const slot = (out: number) => {
    letter.position.set(19, 2.66 - out * 0.19, 3.64 + out * 1.12);
    letter.rotation.set(0.38 * out, 0, 0);
  };
  const cart = () => {
    letter.position.set(16.67, 1.62, 7.01);
    letter.rotation.set(0, -0.14, 0);
  };
  let packed = false;
  let phase: 'quiet' | 'rejected' | 'tapping' | 'posted' = 'quiet', elapsed = 0;
  let restore: (() => void) | undefined;

  function show(name: string, visible: boolean, hero: Player | undefined, rita: Actor | undefined, animate: boolean) {
    switch (name) {
      case 'bird-cart':
      case 'bird-near':
      case 'bird-far':
        if (visible) {
          if (!pigeon) {
            pigeon = yardPigeon();
            root.add(pigeon.bird);
          }
          pigeon.land(name === 'bird-cart' ? 0 : name === 'bird-near' ? 1 : 2, animate);
        } else if (pigeon) pigeon.bird.visible = false;
        break;
      case 'open-coach':
        if (visible && !root.getObjectByName('open-coach')) root.add(openCoach());
        break;
      case 'return-letter':
        letter.visible = true;
        if (visible) {
          phase = 'rejected';
          slot(1);
          rita?.gesture('reach');
        } else {
          phase = 'quiet';
          cart();
          // Bring Rita beside the cart when she turns to address the party.
          rita?.root.position.set(19.56, 0, 8.87);
          rita?.rest();
        }
        break;
      case 'cart-seat':
        if (visible && hero && !restore) {
          const { actor, ring } = hero, scale = actor.look.scale;
          const start = actor.root.position.clone(), marked = ring.visible;
          const seat = new THREE.Group();
          seat.name = 'cart-seat';
          ring.visible = false;
          const tools = [actor.grip('main'), actor.grip('off')].flatMap(hand => hand?.children.filter(o => o.visible && o.userData.gear) ?? []);
          for (const item of tools) item.visible = false;
          actor.root.position.set(15.39, 1.58 - 0.5 * scale, 7.73 + 0.59 * scale);
          actor.face(16.1, 10, true);
          actor.sit(seat);
          restore = () => {
            actor.rise();
            actor.root.position.copy(start);
            ring.visible = marked;
            for (const item of tools) item.visible = true;
          };
        } else if (!visible) {
          restore?.();
          restore = undefined;
        }
        break;
      case 'tap-letter':
        phase = 'tapping';
        break;
      case 'yard-call':
        call = visible ? 0 : Infinity;
        hammer.rotation.z = 0;
        break;
      case 'chess-letter':
        board.visible = true;
        letter.position.set(15.11, 1.62, 6.98);
        letter.rotation.y = 0.22;
        break;
      case 'five-legs':
        horse.visible = true;
        break;
      case 'brass-knight':
        knight.visible = visible;
        if (!visible) break;
        packed = true;
        knight.position.set(16.83, 1.63, 7.18);
        break;
      case 'four-hole-button':
        button.visible = true;
        // Leave the folded paper clear of Rita's name while she speaks.
        rita?.root.position.set(21, 0, 7.42);
        break;
      case 'posted-letter':
        elapsed = 0;
        phase = 'posted';
        slot(1);
        board.visible = button.visible = horse.visible = false;
        if (packed) knight.visible = false;
        rita?.root.position.set(20.12, 0, 5.64);
        rita?.face(19, 4, true);
        rita?.gesture('reach');
        break;
    }
  }
  function tick(time: number, dt: number, still: boolean) {
    pigeon?.tick(dt, still);
    if (!still) for (let i = 0; i < vents.length; i++) vents[i]!(time * 0.78 + i * 2.8);
    if (call < 1.15) {
      call += dt;
      const note = call - (call < 0.76 ? 0.14 : 0.76);
      hammer.rotation.z = !still && note > 0 && note < 0.39 ? 0.25 * Math.sin(note * 64) : 0;
    }
    if (phase === 'quiet') return;
    elapsed += dt;
    if (phase === 'rejected') {
      const t = elapsed % 3.4;
      slot(still ? 1 : 1 - THREE.MathUtils.smoothstep(t, 1.4, 2.38) + THREE.MathUtils.smoothstep(t, 2.46, 2.74));
    } else if (phase === 'tapping') {
      const lift = still ? 0 : Math.sin(Math.min(1, (elapsed % 1.48) / 0.61) * Math.PI * 2) ** 2;
      letter.rotation.x = lift * 0.36;
      letter.position.y = 1.62 + lift * 0.19;
    } else {
      const t = still ? 1 : THREE.MathUtils.smoothstep(elapsed, 0.33, 1.37);
      slot(1 - t);
      if (t === 1) { letter.visible = false; phase = 'quiet'; }
    }
  }
  return { root, show, tick };
}
