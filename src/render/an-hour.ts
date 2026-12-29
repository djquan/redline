import * as THREE from 'three';
import type { HourShot } from '../story/director';
import { shutEyes, type Actor } from './actor';
import { release } from './assets';
import { splitLog } from './camp-acting';
import { travellingLute } from './companions';
import { campCup } from './partings';
import { closeUp, e, frame, reachWith, turn, type Performer } from './performance';
import { sign } from './solids';
import { steamRibbon } from './steam';
import { swatch } from './wardrobe';

const { smoothstep } = THREE.MathUtils;
const brass = '#f5bd54', red = '#d3203f', cream = '#fff3ca', iron = '#262039';

function pansy(name: string, shade: string) {
  const { oval, finish } = swatch(name);
  for (let i = 0; i < 5; i++) {
    const a = i * 2 * Math.PI / 5;
    oval(i === 0 ? cream : shade, 0.072, 0.036, 0.085, Math.sin(a) * 0.086, 0, Math.cos(a) * 0.086).rotation.y = a;
  }
  oval('#f99318', 0.048, 0.043, 0.048, 0, 0.037, 0);
  return finish();
}

function footprints(root: THREE.Group, answer?: string) {
  const patch = swatch('violet-leaves');
  const plucked = pansy('heartsease', '#9862e8');
  root.add(plucked);
  for (const side of [-1, 1]) for (let i = 0; i < 7; i++) {
    const x = side * (0.27 + i % 2 * 0.17), z = 0.39 + Math.floor(i / 2) * 0.235;
    const y = 0.16 + (i % 3) * 0.046;
    patch.round('#579537', 0.015, 0.022, y, x, y / 2, z);
    patch.oval('#38965a', 0.17, 0.055, 0.11, x, 0.067, z).rotation.y = side * i;
    const bud = i === 1 && side === -1 ? plucked : pansy('violet', ['#ffde43', '#945cd5', '#d67fe9'][i % 3]!);
    bud.position.set(x, y, z);
    bud.rotation.x = 0.34;
    root.add(bud);
  }
  root.add(patch.finish());
  if (answer === 'press') {
    const book = swatch('regulations');
    book.panel('#901b27', 1.21, 0.07, 0.79, 0, 0, 0);
    for (const side of [-1, 1]) book.panel(cream, 0.55, 0.096, 0.716, 0.29 * side, 0.078, 0, side * 0.1);
    for (let i = 0; i < 6; i++) book.panel('#71433b', i % 3 ? 0.378 : 0.28, 0.013, 0.023, -0.3, 0.138, i * 0.08 - 0.23);
    const pages = book.finish();
    pages.position.set(0, 0.84, 0.23);
    pages.rotation.x = 0.24;
    root.add(pages);
  }
  const seeds = swatch('heartsease-seed');
  if (answer === 'sow') for (const side of [-1, 1]) for (let i = 0; i < 10; i++) {
    seeds.oval(brass, 0.04, 0.028, 0.051, 1.08 + 0.234 * side + Math.sin(4 * i) * 0.096, 0, i * 0.079);
  }
  const grain = seeds.finish();
  root.add(grain);
  return (t: number) => {
    if (answer === 'press') {
      const a = smoothstep(t, 0.08, 1.6);
      plucked.position.set(-0.44 + 0.72 * a, 0.206 + 0.83 * a + Math.sin(a * Math.PI) * 0.66, 0.39 - 0.11 * a);
    }
    grain.position.y = 0.048 + 0.84 * (1 - smoothstep(t, 0, 1.1));
  };
}

function secondCup(table: THREE.Group, you: Actor) {
  const { oval, cord, round, finish } = swatch('little-kettle');
  oval('#237a76', 0.268, 0.234, 0.266, 0, 0, 0);
  round(brass, 0.142, 0.189, 0.062, 0, 0.208, 0);
  oval(iron, 0.06, 0.061, 0.06, 0, 0.28, 0);
  cord('#2c9491', 0.064, [[0.16, 0, 0], [0.38, 0.043, 0.05], [0.512, 0.207, 0.161]]);
  cord(brass, 0.041, [[-0.175, 0.134, 0], [-0.35, 0.157, 0], [-0.396, -0.061, 0], [-0.193, -0.097, 0]]);
  const pot = finish(), pour = swatch('second-pouring');
  pour.round('#d17c23', 0.03, 0.022, 1, 0, -0.5, 0);
  const stream = pour.finish();
  stream.scale.y = 0;
  table.add(pot, stream);
  const grip = reachWith(you, 'l', new THREE.Vector3(0.1, -1, -0.91));
  const point = new THREE.Vector3(), handle = new THREE.Vector3(), rim = new THREE.Vector3(0.39, 0.832, 0);
  const fingers = you.root.getObjectByName('handslotl')!;
  const down = new THREE.Vector3(0, -1, 0);
  return (t: number) => {
    const tip = smoothstep(t, 0.31, 1.05) - smoothstep(t, 2.22, 2.96);
    pot.rotation.z = -0.758 * tip;
    pot.position.set(-0.182 + 0.078 * tip, 1.01 + 0.352 * tip, -0.37 + 0.209 * tip);
    // A shorter arm sets the reach. Keep the handle in the actual pouring hand.
    handle.set(-0.354, -0.084, 0).applyQuaternion(pot.quaternion);
    grip(table.localToWorld(point.copy(handle).add(pot.position)));
    pot.position.copy(table.worldToLocal(fingers.getWorldPosition(point))).sub(handle);
    stream.position.copy(table.worldToLocal(pot.localToWorld(point.set(0.512, 0.207, 0.161))));
    point.subVectors(rim, stream.position);
    stream.scale.y = point.length() * (smoothstep(t, 0.92, 1.24) - smoothstep(t, 2.14, 2.35));
    stream.quaternion.setFromUnitVectors(down, point.normalize());
  };
}

function tea(root: THREE.Group, answer: string | undefined, you: Actor) {
  const { panel, round, finish } = swatch('tea-table');
  round('#7d3724', 0.68, 0.75, 0.35, 0, 0.19, 0).scale.z = 0.65;
  panel('#df8d45', 1.78, 0.13, 0.91, 0, 0.4, 0);
  panel('#922541', 1.63, 0.023, 0.79, 0, 0.47, 0);
  const table = finish();
  table.position.z = 0.936;
  root.add(table);
  const yours = campCup(true, true), his = campCup(false, true);
  yours.position.set(-0.39, 0.49, 0);
  yours.rotation.y = Math.PI;
  his.position.set(0.39, 0.49, 0);
  table.add(yours, his);
  const wisps = [yours, his].map(cup => {
    const curl = steamRibbon(cup, 'tea-steam', 0, 0.44, 0);
    const mist = cup.getObjectByName('tea-steam')!;
    mist.scale.setScalar(0.34);
    return { curl, mist };
  });
  const pour = answer === 'refill' ? secondCup(table, you) : undefined;
  const spoon = swatch('tea-leaf');
  spoon.oval('#58811d', 0.09, 0.015, 0.043, 0, 0, 0).rotation.y = 0.7;
  const leaf = spoon.finish();
  his.add(leaf);
  return (t: number) => {
    const cold = answer === 'cold' ? smoothstep(t, 0.2, 2) : 0;
    for (const { curl, mist } of wisps) { curl(t); mist.scale.setScalar(0.34 * (1 - cold)); }
    leaf.position.set(0.058 * Math.sin(t), 0.37 - 0.11 * cold, 0.032 * Math.cos(t));
    pour?.(t);
  };
}

function locomotive(root: THREE.Group, answer?: string) {
  const { panel, round, finish } = swatch('clockwork-train');
  panel(iron, 1.17, 0.12, 0.46, 0, 0.2, 0);
  round(red, 0.2, 0.2, 0.7, -0.211, 0.398, 0).rotation.z = Math.PI / 2;
  round(brass, 0.17, 0.17, 0.05, -0.568, 0.398, 0).rotation.z = Math.PI / 2;
  round(iron, 0.126, 0.067, 0.23, -0.399, 0.68, 0);
  panel('#176766', 0.427, 0.53, 0.42, 0.341, 0.52, 0);
  panel('#ffcc78', 0.25, 0.186, 0.438, 0.351, 0.609, 0);
  panel(red, 0.55, 0.083, 0.54, 0.315, 0.814, 0);
  for (const x of [-0.42, -0.12, 0.34]) {
    round(iron, 0.16, 0.16, 0.53, x, 0.16, 0).rotation.x = Math.PI / 2;
    round(brass, 0.115, 0.115, 0.03, x, 0.16, 0.27).rotation.x = Math.PI / 2;
  }
  const train = finish();
  const spring = swatch('winding-key');
  spring.panel(brass, 0.038, 0.26, 0.055, 0, 0.12, 0);
  for (const side of [-1, 1]) spring.oval(brass, 0.096, 0.103, 0.026, side * 0.082, 0.267, 0);
  const key = spring.finish();
  key.position.set(-0.044, 0.57, 0);
  train.add(key);
  const track = swatch('track');
  for (const side of [-1, 1]) track.panel('#73666b', 2.28, 0.065, 0.08, 0, 0.064, 1.08 + side * 0.185);
  for (let i = -4; i <= 4; i++) track.panel('#8d5035', 0.164, 0.042, 0.72, 0.256 * i, 0.028, 1.08);
  if (answer === 'keep') {
    track.panel(cream, 0.68, 0.025, 0.92, -0.84, 0.13, 1.12);
    for (let i = 0; i < 6; i++) track.panel(i === 0 ? red : iron, 0.45 - i % 3 * 0.06, 0.012, 0.04, -0.86, 0.15, 0.8 + i * 0.116);
  }
  root.add(track.finish(), train);
  return (t: number) => {
    const run = answer === 'wind' ? smoothstep(t, 0.29, 1.7) : 0;
    key.rotation.y = run * Math.PI * 4;
    train.position.set(0.418 - 0.875 * run, 0.092, 1.08);
  };
}

function riverbank(root: THREE.Group, answer?: string) {
  const { oval, round, finish } = swatch('pool');
  oval('#347f91', 2.5, 0.064, 1, 0, 0.026, 1.88);
  for (const side of [-1, 1]) for (let i = 0; i < 7; i++) {
    const x = side * (1.54 + i * 0.12), z = 1.94 - 0.42 * Math.sin(i * 2), h = 0.5 + (i % 3) * 0.21;
    round('#799048', 0.024, 0.034, h, x, h / 2, z);
    round('#ab6230', 0.065, 0.064, 0.28, x, h, z);
    oval('#5ca14d', 0.062, 0.36, 0.061, x, 0.29, z).rotation.z = 0.5 * Math.sin(i * 3);
  }
  root.add(finish());
  const pups = Array.from({ length: answer ? 5 : 3 }, (_, i) => {
    const head = swatch('otter-' + i);
    const fur = i % 2 ? '#a8673b' : '#864625';
    head.oval(fur, 0.235, 0.199, 0.207, 0, 0, 0);
    for (const side of [-1, 1]) {
      head.oval(fur, 0.074, 0.084, 0.058, side * 0.18, 0.115, 0);
      head.oval('#f7d293', 0.102, 0.071, 0.056, side * 0.069, -0.012, 0.185);
      head.oval('#1c1224', 0.03, 0.036, 0.025, side * 0.11, 0.072, 0.172);
    }
    head.oval('#2d1a23', 0.061, 0.044, 0.044, 0, 0.04, 0.23);
    const pup = head.finish();
    const x = [0, 0.54, -0.54, 1.087, -1.087][i]!, z = 1.65 + i % 2 * 0.37;
    pup.position.set(x, 0.2, z);
    pup.rotation.x = -0.43;
    const wake = swatch('ripples');
    wake.oval('#8bc8ca', 0.32, 0.016, 0.208, x, 0.103, z);
    wake.oval('#306c7f', 0.29, 0.018, 0.188, x, 0.11, z);
    root.add(pup, wake.finish());
    return pup;
  });
  return (t: number) => {
    pups.forEach((pup, i) => {
      const start = answer === 'sneeze' ? 0.34 : 0.25 * i;
      const up = answer && (answer === 'sneeze' || i > 2) ? smoothstep(t, start, start + 0.37) : 1;
      pup.position.y = -0.21 + 0.418 * up + Math.sin(t * 3.1 + 4 * i) * 0.036;
      pup.rotation.y = 0.38 * Math.sin(t * 1.68 + i);
    });
  };
}

function cushion(root: THREE.Group, answer?: string) {
  const { oval, panel, finish } = swatch('shared-cushion');
  oval('#b31b43', 1.54, 0.19, 0.714, 0, 0, 0);
  oval('#ffb541', 1.55, 0.028, 0.72, 0, -0.012, 0);
  for (const side of [-1, 1]) {
    panel('#da911f', 0.088, 0.205, 0.11, side * 1.44, -0.11, 0.23, side * 0.32);
    oval('#ffe59e', 0.07, 0.07, 0.07, side * 1.42, 0, 0.22);
  }
  const seat = finish(), lute = travellingLute();
  seat.position.set(0, 0.585, -0.35);
  seat.scale.z = 0.53;
  lute.position.set(1.59, 0.414, 0.717);
  root.add(seat, lute);
  return (t: number) => {
    const applause = answer === 'rest' ? Math.abs(Math.sin(11 * t)) * (1 - smoothstep(t, 1.1, 1.91)) : 0;
    lute.position.y = 0.414 + applause * 0.23;
    lute.rotation.set(-0.18, Math.PI, 0.22 + applause * 0.17, 'YXZ');
  };
}

function weather(root: THREE.Group, answer?: string) {
  const { oval, finish } = swatch('raincloud');
  for (let i = 0; i < 7; i++) {
    const h = [0.134, 0.248, 0.3, 0.394, 0.28, 0.22, 0.106][i]!;
    oval(i % 2 ? '#dbdef5' : '#a7b8dc', 0.331, h, h, 0.245 * (i - 3), h * 0.58, 0);
  }
  const cloud = finish();
  cloud.position.set(0, 2.85, -0.29);
  root.add(cloud);
  const drops = Array.from({ length: answer === 'weather' ? 15 : 1 }, (_, i) => {
    const rain = swatch('raindrop-' + i);
    rain.oval('#6ce1ff', 0.037, 0.093, 0.037, 0, 0, 0);
    const drop = rain.finish();
    root.add(drop);
    return drop;
  });
  return (t: number) => {
    cloud.position.x = Math.sin(t * 1.39) * 0.16;
    drops.forEach((drop, i) => {
      const rising = answer === 'weather';
      drop.position.set(rising ? 0.975 * Math.sin(2.04 * i) : -0.35, rising
        ? 0.29 + ((t * 0.61 + i * 0.284) % 1) * 2.46 : 2.74 - smoothstep(t, 0.05, 0.98) * 1.04, 0.168 + (i % 4) * 0.059);
      drop.visible = rising || (answer === 'kiss' && t < 1.02);
    });
  };
}

const dressing = { maren: footprints, brannoch: tea, grukka: riverbank, pip: locomotive, fizzwick: cushion, ilyrene: weather };

function throughTheWindow(root: THREE.Group, at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, you: Actor, friend: Actor, lost: boolean) {
  const { panel, round, finish } = swatch('birthday-window');
  for (const side of [-1, 1]) {
    panel('#203347', 0.17, 2.86, 0.14, side * 1.84, 1.43, -0.84);
    panel(brass, 0.027, 2.78, 0.04, side * 1.79, 1.41, -0.75);
    for (const y of [0.28, 2.44]) round(brass, 0.051, 0.051, 0.08, side * 1.86, y, -0.765).rotation.x = Math.PI / 2;
  }
  for (const y of [0.2, 2.82]) panel('#1f3444', 3.92, 0.144, 0.22, 0, y, -0.84);
  panel('#9f1a37', 3.94, 0.155, 0.23, 0, 2.66, -0.84);
  const latch = swatch('window-latch');
  latch.panel(brass, 0.36, 0.136, 0.14, 0, 0, 0);
  latch.panel(iron, 0.27, 0.044, 0.052, 0, 0, 0.081);
  const catchPlate = latch.finish();
  catchPlate.position.set(0, 2.62, -0.711);
  root.add(finish(), catchPlate);
  const mark = (a: Actor, side: number) => {
    const span = lost ? 1.1 : 0.615 * a.look.scale;
    const pos = root.localToWorld(new THREE.Vector3(span * side, 0, 0));
    return a.takeMark(pos.x, pos.z, Math.PI / 4 - side * (lost ? 1.08 : 1.51), {});
  };
  const left = mark(you, -1), right = mark(friend, 1);
  const card = lost ? new THREE.Mesh(new THREE.PlaneGeometry(1.79, 0.846), sign([
    { text: 'HELP WANTED', size: 73, color: '#300c12' }, { text: 'Just you.', size: 62, color: '#a82434' },
  ], 1.79, 0.846, cream)) : undefined;
  if (card) {
    card.name = 'just-you';
    card.material.color.setScalar(0.15);
    card.material.emissiveIntensity = 0.86;
    card.material.roughness = 1;
    card.rotation.x = -0.5;
    root.add(card);
  }
  const front = new THREE.Vector3(0.81, -1, 0.81);
  const hand = reachWith(friend, 'l', front), take = reachWith(you, 'r', front);
  const target = new THREE.Vector3();
  const height = 0.54 * (you.look.scale + friend.look.scale);
  const near = 0.315 * Math.min(you.look.scale, friend.look.scale);
  at.copy(root.localToWorld(new THREE.Vector3(0, 1.36, -0.2)));
  let t = 0;
  return closeUp(cast, [you, friend], {
    nameSide: 'above', framing: frame(4.65, 3.63),
    tick(dt, still) {
      t = still ? 1.5 : t + dt;
      const lift = smoothstep(t, 0.05, 0.81);
      if (card) {
        card.position.set(0, height - 0.18 + lift * 0.15, 0.55);
        hand(card.localToWorld(target.set(0.865, -0.146, 0)));
        take(card.localToWorld(target.set(-0.865, -0.146, 0)));
      } else {
        hand(root.localToWorld(target.set(0.286 - 0.249 * lift, height, near)));
        take(root.localToWorld(target.set(-0.417 + 0.38 * lift, height * (0.67 + 0.33 * lift), near)));
      }
    },
    dispose() {
      left(); right();
      root.removeFromParent();
      release(root);
    },
  });
}

export function hourTogether({ appointment: mate, answer, greeting }: HourShot, at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D) {
  const you = cast.get('extra-you')?.actor, friend = cast.get('extra-early')?.actor;
  if (!you || !friend) return;
  const bank = mate === 'grukka', sky = mate === 'ilyrene', duet = mate === 'fizzwick';
  const teaTime = mate === 'brannoch', raining = answer === 'weather';
  const sit = bank || duet || teaTime || raining;
  const root = new THREE.Group();
  root.name = 'birthday-hour';
  root.rotation.y = Math.PI / 4;
  root.position.lerpVectors(you.root.position, friend.root.position, 0.5);
  if (bank) root.position.set(6.23, 0, 23.27);
  if (mate === 'pip') root.position.z -= 0.86;
  set.add(root);
  if (greeting) return throughTheWindow(root, at, cast, you, friend, greeting === 'sign');
  if (sit) {
    const log = splitLog();
    log.position.set(0, 0, -0.338);
    log.rotation.y = 0;
    root.add(log);
  }
  const kiss = answer === 'kiss', together = duet || bank || kiss;
  const half = duet ? 0.56 : together ? 0.66 : sit ? 0.78 : 1.01;
  const inward = kiss ? 1.56 : bank || raining || duet ? 0.16 : sit ? 0.399 : 1.07;
  function place(actor: Actor, side: number) {
    const pos = root.localToWorld(new THREE.Vector3(side * half, 0, 0));
    const reset = actor.takeMark(pos.x, pos.z, Math.PI / 4 - side * inward, {}, sit ? 'Sit_Chair_Idle' : 'Idle');
    if (sit) actor.root.position.y = (duet ? 0.163 : 0) + 0.56 * (1 - actor.look.scale);
    return reset;
  }
  const left = place(you, -1), right = place(friend, 1);
  const props = dressing[mate](root, answer, you);
  const packed = duet && friend.root.getObjectByName('travelling-lute');
  const show = !!packed && packed.visible;
  if (packed) packed.visible = false;
  const hold = answer === 'press' ? reachWith(friend, 'l', new THREE.Vector3(1, -1, 1)) : undefined;
  const offer = answer === 'press' ? reachWith(you, 'r', new THREE.Vector3(1, -1, 1)) : undefined;
  const touch = new THREE.Vector3();
  const close = kiss || answer === 'rest' ? shutEyes(you) : undefined;
  const blink = kiss ? shutEyes(friend) : undefined;
  const lookUp = sky && !kiss;
  const glance = turn(you, 'head', e(sky ? -0.24 : 0.14, 0.11), e(lookUp ? -0.52 : teaTime || kiss ? 0 : 0.29, teaTime ? 0.84 : 0.16, -0.16));
  const nod = turn(friend, 'head', e(0.06, -0.14), e(lookUp ? -0.44 : teaTime || kiss ? -0.12 : 0.12, teaTime ? -0.84 : -0.14, 0.16));
  const lean = turn(you, 'spine', e(0), e(answer === 'refill' ? 0.36 : kiss ? 0.22 : raining ? -0.38 : 0.14, 0, kiss || teaTime ? -0.04 : -0.274));
  const nudge = turn(friend, 'spine', e(0), e(kiss ? 0.242 : raining ? -0.4 : 0.089, 0.05, kiss ? 0.041 : 0.218));
  at.copy(root.localToWorld(new THREE.Vector3(0, sky ? 1.52 : 1.05, bank ? 0.88 : 0.38)));
  let t = 0;
  return closeUp(cast, [you, friend], {
    nameSide: 'above',
    framing: frame(4.89, sky ? 4.11 : bank ? 4.14 : 3.64),
    tick(dt, still) {
      t = still ? 2.03 : t + dt;
      const a = smoothstep(t, 0.06, 0.98);
      glance(a);
      nod(smoothstep(t, 0.4, 1.16));
      lean(answer === 'play' ? Math.sin(t * 4.2) ** 8 : answer === 'refill' || (together && answer) ? a : 0.22 * a);
      nudge(answer === 'play' ? Math.cos(t * 4.2) ** 8 : together && answer ? a * 0.6 : 0);
      props(t);
      hold?.(root.localToWorld(touch.set(0.516, 0.86, 0.48)));
      offer?.(root.localToWorld(touch.set(-0.51, 0.86, 0.48)));
    },
    dispose() {
      close?.(); blink?.();
      if (packed) packed.visible = show;
      left(); right();
      root.removeFromParent();
      release(root);
    },
  });
}
