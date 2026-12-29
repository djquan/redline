import * as THREE from 'three';
import type { Actor } from './actor';
import { batchSolids, box, cyl, mat } from './solids';

export function stool() {
  const g = new THREE.Group(), oak = mat('#854321'), band = mat('#bb7138');
  for (const x of [-0.33, 0.33]) for (const z of [-0.34, 0.34]) {
    box(g, 0.095, 0.43, 0.095, x, 0, z - 0.67, oak);
  }
  cyl(g, 0.575, 0.54, 0.105, 0, 0.385, -0.67, oak, 10);
  cyl(g, 0.58, 0.58, 0.04, 0, 0.453, -0.67, band, 10);
  return batchSolids(g, [oak, band]);
}

function seatSoldier(actor: Actor) {
  const seat = stool();
  seat.name = 'soldiers-stool';
  actor.root.position.set(20.83, 0, 12.7);
  actor.face(19, 13.84, true);
  actor.sit(seat);
}

/** The spoon pivots at Tern's thumb. The two taps and scrape share the timing
 * of the existing knock cue, independently of dialogue speed. */
function supper(actor: Actor) {
  const seat = stool(), glaze = mat('#28605f'), soup = mat('#db7329'), gold = mat('#fac771');
  const bowl = new THREE.Group();
  bowl.name = 'tern-bowl';
  bowl.position.set(0, 0.62, 0.06);
  cyl(bowl, 0.445, 0.27, 0.215, 0, 0, 0, glaze);
  cyl(bowl, 0.455, 0.455, 0.053, 0, 0.205, 0, gold);
  cyl(bowl, 0.404, 0.404, 0.015, 0, 0.252, 0, soup);
  for (const [x, z] of [[0.17, 0.08], [-0.05, -0.19], [0.02, 0.11]] as const) box(bowl, 0.086, 0.045, 0.097, x, 0.244, z, gold);
  const peas = mat('#93cf36');
  const pea = new THREE.SphereGeometry(0.063, 8, 5);
  for (let i = 0; i < 5; i++) {
    const angle = i * 0.42 - 0.39;
    const bead = new THREE.Mesh(pea, peas);
    bead.position.set(0.33 * Math.sin(angle), 0.291, 0.33 * Math.cos(angle));
    bead.castShadow = bead.receiveShadow = true;
    bowl.add(bead);
  }
  seat.add(batchSolids(bowl, [glaze, gold, soup, peas]));
  const spoon = new THREE.Group(), tin = mat('#d2c3a4');
  spoon.name = 'tapping-spoon';
  box(spoon, 0.64, 0.044, 0.063, 0.133, 0, 0, tin);
  cyl(spoon, 0.104, 0.067, 0.057, 0.48, -0.017, 0, tin, 10).scale.x = 1.42;
  cyl(spoon, 0.082, 0.085, 0.009, 0.48, 0.039, 0, soup, 10).scale.x = 1.42;
  spoon.position.set(-0.48, 0.94, 0.08);
  seat.add(batchSolids(spoon, [tin, soup]));
  actor.root.position.set(4.97, 0, 13.13);
  actor.face(6.8, 12.77, true);
  actor.sit(seat);
  let elapsed = 0;
  let feeding: Actor | undefined;
  const hand = new THREE.Vector3();
  const tick = (dt: number, still: boolean) => {
    const grip = feeding?.grip('main');
    if (grip) {
      grip.getWorldPosition(hand);
      seat.worldToLocal(hand);
      spoon.position.copy(hand);
      const reach = Math.hypot(hand.x, hand.z - 0.11), lift = 1.32 - hand.y;
      spoon.rotation.set(0, Math.atan2(hand.z - 0.11, -hand.x), Math.atan2(lift, reach), 'YXZ');
      spoon.scale.x = THREE.MathUtils.clamp(Math.hypot(reach, lift) / 0.48, 0.92, 1.87);
      return;
    }
    if (elapsed === Infinity) return;
    elapsed = still ? Infinity : elapsed + dt;
    const t = elapsed;
    const dip = t < 0.38 ? Math.sin(t / 0.19 * Math.PI) ** 2 : 0;
    const drag = t > 0.5 && t < 0.94 ? Math.sin((t - 0.5) / 0.44 * Math.PI) : 0;
    spoon.rotation.z = -0.07 + dip * 0.59;
    spoon.rotation.y = 0.06 + drag * 0.55;
    if (t >= 0.94) elapsed = Infinity;
  };
  tick(0, true);
  return {
    tick, knock() { elapsed = 0; },
    feed(smith: Actor | undefined) {
      if (smith) {
        feeding = smith;
        smith.root.position.set(5.49, 0, 11.74);
        smith.face(4.95, 13, true);
        smith.gesture('reach');
      } else if (feeding) {
        feeding.root.position.set(5, 0, 11);
        feeding.rest();
        feeding = undefined;
        spoon.position.set(-0.48, 0.94, 0.08);
        spoon.scale.x = 1;
        elapsed = 0;
        tick(0, true);
      }
    },
  };
}

function underTable(actor: Actor) {
  const g = new THREE.Group(), hide = mat('#722534'), tie = mat('#e4ab49'), plum = mat('#482031');
  g.name = 'under-table';
  const purse = new THREE.Group();
  purse.name = 'borrowed-purse';
  purse.position.set(0, 0.56, -0.02);
  cyl(purse, 0.33, 0.207, 0.21, 0, 0, 0, hide, 8);
  cyl(purse, 0.135, 0.33, 0.24, 0, 0.21, 0, hide, 8);
  cyl(purse, 0.19, 0.19, 0.052, 0, 0.41, 0, tie, 8);
  cyl(purse, 0.24, 0.144, 0.092, 0, 0.462, 0, plum, 8);
  cyl(purse, 0.168, 0.168, 0.042, 0.07, 0.53, 0.017, tie, 10).rotation.z = 0.32;
  for (const x of [-0.05, 0.05]) box(purse, 0.032, 0.193, 0.03, x, 0.26, 0.239, tie).rotation.x = -0.65;
  g.add(batchSolids(purse, [hide, tie, plum]));
  actor.root.position.set(20.19, -0.2, 22.57);
  actor.face(20.71, 24.12, true);
  actor.sit(g);
}

function telltaleBoots() {
  const boots = new THREE.Group(), heel = mat('#381d19'), leather = mat('#9e4a27'), buckle = mat('#e6b957');
  boots.name = 'peeking-boots';
  boots.position.set(19.41, 0, 22.01);
  for (const side of [-1, 1]) {
    const foot = new THREE.Group();
    foot.position.x = side * 0.177;
    foot.rotation.y = side * 0.32 + 0.23;
    boots.add(foot);
    box(foot, 0.26, 0.053, 0.47, 0, 0, 0.14, heel);
    box(foot, 0.252, 0.147, 0.45, 0, 0.052, 0.14, leather);
    box(foot, 0.087, 0.024, 0.063, 0, 0.196, 0.191, buckle);
  }
  return batchSolids(boots, [heel, leather, buckle]);
}

/** A gold-threaded cloth over the short end of the card table. */
export function cardCloth() {
  const cloth = new THREE.Group(), felt = mat('#205650'), braid = mat('#d9a954'), dark = mat('#153b39');
  cloth.name = 'card-cloth';
  cloth.position.set(19, 1.018, 22.025);
  for (let i = 0; i < 12; i++) {
    const x = (i - 5.5) * 0.166;
    const y = -0.79 + 0.06 * Math.sin(i);
    const z = i % 2 ? 0.04 : 0;
    box(cloth, 0.171, -y, 0.057, x, y, z, i % 2 ? felt : dark);
    box(cloth, 0.171, 0.073, 0.061, x, y + 0.09, z, braid);
    box(cloth, 0.04, 0.085, 0.042, x, y - 0.08, z, braid);
  }
  return batchSolids(cloth, [felt, braid, dark]);
}

/** The first bit of the city anyone in Tollgate has ever held. */
function transitCard() {
  const card = new THREE.Group();
  card.name = 'hob-card';
  card.position.set(17.36, 1.245, 5.03);
  card.rotation.order = 'YXZ';
  card.rotation.y = 0.67;
  for (const back of [false, true]) {
    const paper = document.createElement('canvas');
    paper.width = 576; paper.height = 340;
    const g = paper.getContext('2d')!;
    g.beginPath(); g.roundRect(0, 0, 576, 340, 30); g.clip();
    g.fillStyle = back ? '#eae2c5' : '#152e4c';
    g.fillRect(0, 0, 576, 340);
    if (back) {
      g.fillStyle = '#293135'; g.fillRect(0, 30, 576, 72);
      g.strokeStyle = '#cb1c3f'; g.lineWidth = 20;
      g.beginPath(); g.moveTo(0, 235); g.lineTo(149, 235); g.lineTo(226, 158);
      g.lineTo(412, 158); g.lineTo(487, 233); g.lineTo(576, 233); g.stroke();
      for (const [x, y] of [[49, 235], [148, 235], [226, 158], [318, 158], [412, 158], [489, 233]] as const) {
        g.fillStyle = '#192e42'; g.beginPath(); g.arc(x, y, 19, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#fffaf2'; g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = '#172334'; g.font = 'bold 46px monospace'; g.fillText('08 47  •  00219', 46, 309);
    } else {
      g.fillStyle = '#c82139'; g.fillRect(0, 219, 576, 68);
      g.fillStyle = '#fff1ce'; g.font = '900 81px sans-serif'; g.fillText('TRANSIT', 31, 125);
      g.fillRect(31, 168, 359, 13);
      g.beginPath(); g.roundRect(416, 61, 126, 133, 24); g.fill();
      g.fillStyle = '#152e4c'; g.fillRect(428, 81, 102, 59);
      for (const x of [440, 518]) { g.beginPath(); g.arc(x, 166, 9, 0, Math.PI * 2); g.fill(); }
    }
    const map = new THREE.CanvasTexture(paper);
    map.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.53, 0.91),
      new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, toneMapped: false }));
    face.rotation.x = -Math.PI / 2;
    if (back) face.rotation.y = Math.PI;
    card.add(face);
  }
  return card;
}

/** All of Vane's business fits on the head of a cask inside her square. */
function watchPay() {
  const root = new THREE.Group(), supplies = new THREE.Group(), lost = new THREE.Group(), tally = new THREE.Group();
  root.name = 'wardens-table';
  root.position.set(30.46, 0, 11.34);
  root.rotation.y = Math.PI / 4;
  const oak = mat('#803f20'), top = mat('#bf7840'), iron = mat('#443334'), brass = mat('#da9846');
  const cream = mat('#ffdf9b'), ale = mat('#6b3016'), leather = mat('#532923');
  cyl(root, 0.85, 0.71, 0.56, 0, 0, 0, oak, 12);
  cyl(root, 0.71, 0.85, 0.56, 0, 0.56, 0, oak, 12);
  for (const [r, y] of [[0.765, 0.11], [0.869, 0.52], [0.76, 0.96]] as const) cyl(root, r, r, 0.096, 0, y, 0, iron, 12);
  cyl(root, 0.924, 0.924, 0.073, 0, 1.1, 0, brass, 16);
  cyl(root, 0.922, 0.922, 0.082, 0, 1.173, 0, top, 16);
  for (const z of [-0.5, -0.18, 0.18, 0.5]) box(root, Math.abs(z) === 0.5 ? 1.49 : 1.77, 0.006, 0.009, 0, 1.255, z, oak);
  cyl(root, 0.668, 0.665, 0.009, 0, 1.263, 0.223, ale, 15).scale.z = 0.53;
  for (const [x, z, r] of [[0.51, 0.35, 0.14], [-0.31, 0.54, 0.135], [0.17, 0.647, 0.05], [-0.655, 0.08, 0.077]] as const) {
    cyl(root, r, r, 0.006, x, 1.264, z, ale, 9);
  }
  // The pewter cup stays after the silver and the stoppered flasks are gone.
  cyl(root, 0.178, 0.198, 0.377, 0.56, 1.255, -0.347, iron, 10);
  cyl(root, 0.191, 0.191, 0.039, 0.56, 1.607, -0.347, brass, 10);
  cyl(root, 0.155, 0.155, 0.024, 0.56, 1.631, -0.347, cream, 10);
  const silver = mat('#cbe5eb'), ruby = mat('#c61f34');
  supplies.name = 'wardens-pay';
  for (const x of [-0.27, -0.03, 0.21, 0.45]) {
    cyl(supplies, 0.091, 0.1, 0.159, x, 1.258, -0.24, ruby, 9);
    cyl(supplies, 0.063, 0.089, 0.064, x, 1.417, -0.24, ruby, 9);
    cyl(supplies, 0.065, 0.065, 0.052, x, 1.48, -0.24, brass, 9);
    cyl(supplies, 0.042, 0.042, 0.058, x, 1.53, -0.24, oak, 9);
    box(supplies, 0.036, 0.073, 0.011, x - 0.034, 1.317, -0.151, cream);
  }
  for (let i = 0; i < 8; i++) cyl(supplies, 0.117, 0.12, 0.04, -0.61 + 0.021 * Math.sin(i), 1.26 + 0.041 * i, -0.205, silver, 12);
  for (let i = 0; i < 3; i++) cyl(supplies, 0.12, 0.12, 0.034, -0.48, 1.26 + 0.035 * i, 0, silver, 12);
  cyl(supplies, 0.214, 0.179, 0.227, -0.34, 1.26, -0.527, leather, 9);
  cyl(supplies, 0.1, 0.21, 0.145, -0.34, 1.48, -0.527, leather, 9);
  cyl(supplies, 0.128, 0.113, 0.044, -0.34, 1.61, -0.527, brass, 9);
  cyl(supplies, 0.167, 0.102, 0.076, -0.34, 1.65, -0.527, leather, 9);
  tally.name = 'watch-tally';
  tally.visible = false;
  lost.name = 'lost-wardens';
  lost.visible = false;
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 0.173;
    const mark = box(i < 2 ? tally : lost, 0.056, 0.012, 0.31 + 0.054 * Math.sin(i), x, 1.274, 0.244, cream);
    mark.rotation.y = 0.144 + 0.072 * Math.sin(3 * i);
  }
  tally.add(batchSolids(lost, [cream]));
  root.add(tally, batchSolids(supplies, [ruby, silver, leather, cream, oak, brass]));
  return { root: batchSolids(root, [oak, top, brass, iron, ale, cream]), tally, lost };
}

export function kettlePatrons(room: THREE.Group, guest: (id: string) => Actor | undefined) {
  const tern = guest('tern'), maren = guest('maren'), pip = guest('pip'), vane = guest('vane');
  const bowl = tern && supper(tern);
  const boots = pip && telltaleBoots();
  if (boots) room.add(boots);
  const desk = watchPay();
  room.add(desk.root);
  if (vane) vane.root.position.set(31.45, 0, 10.61);
  if (maren) seatSoldier(maren);
  if (pip) {
    underTable(pip);
    pip.root.getObjectByName('actor-body')!.visible = false;
  }
  let elapsed = Infinity;
  return {
    knock() { bowl?.knock(); },
    show(name: string, visible: boolean) {
      if (name === 'watch-tally') {
        if (visible) vane?.gesture('reach');
        else vane?.rest();
        desk.tally.visible = true;
        elapsed = visible ? 0 : Infinity;
        desk.lost.visible = visible;
      } else if (name === 'feed-tern') {
        bowl?.feed(visible ? guest('brannoch') : undefined);
      } else if (name === 'borrowed-purse') {
        const purse = guest('pip')?.root.getObjectByName(name);
        if (purse) purse.visible = visible;
      } else if (name === 'lift-cloth') {
        const cloth = room.getObjectByName('card-cloth');
        if (cloth) cloth.rotation.x = visible ? -3.47 : 0;
        if (boots) boots.visible = false;
        const body = guest('pip')?.root.getObjectByName('actor-body');
        if (body) body.visible = visible;
      } else if (name === 'hob-card' && visible) {
        room.add(transitCard());
      } else if (name === 'card-back') {
        const card = room.getObjectByName('hob-card');
        if (card) card.rotation.z = Math.PI;
      } else return false;
      return true;
    },
    tick(dt: number, still: boolean) {
      bowl?.tick(dt, still);
      if (!desk.lost.visible) return;
      elapsed = still ? Infinity : elapsed + dt;
      const t = THREE.MathUtils.smoothstep(elapsed, 1.27, 1.95);
      desk.lost.scale.z = 1 - t;
      desk.lost.visible = t < 1;
    },
  };
}
