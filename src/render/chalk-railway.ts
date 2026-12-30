import * as THREE from 'three';
import type { ActingShot } from '../story/director';
import { release } from './assets';
import { closeup, printedFace } from './closeup';
import { sneaker } from './last-car';
import { closeUp, e, frame, reachWith, turn, type Performer } from './performance';
import { stride } from './recess';
import { pocketProof } from './proof';
import { envelope } from './postage';
import { snailTransfer } from './snail-transfer';
import { looseFind } from './worn';
import { swatch } from './wardrobe';

/** The perforations and missing corner match the insert. When she
 * hands over the transfer the stubs match the one you keep. */
export function yardPaper(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D,
  shot: Extract<ActingShot, { yardPaper: string }>) {
  const child = cast.get('extra-mila')?.actor;
  if (!child) return;
  const ticket = shot.yardPaper === 'ticket';
  const image = ticket ? snailTransfer(shot.red, shot.express, false) : envelope(shot.yardPaper);
  const width = ticket ? 1.18 : 1.03, ratio = image.height / image.width;
  const page = printedFace(ticket ? 'mila-transfer' : 'mila-envelope', new THREE.PlaneGeometry(width, width * ratio),
    256, Math.round(256 * ratio), g => g.drawImage(image, 0, 0, 256, g.canvas.height));
  page.material.alphaTest = 0.5;
  set.add(page);
  const x = ticket ? 9 : 23, z = ticket ? 21 : 19;
  const reset = child.takeMark(x, z, Math.PI / 4, { 'head.quaternion': e(ticket ? -0.32 : 0.04) });
  const left = reachWith(child, 'l', new THREE.Vector3(1, -1, 0));
  const right = reachWith(child, 'r', new THREE.Vector3(0, -1, 1));
  const point = new THREE.Vector3();
  at.set(x + 0.33, 0.79, z + 0.33);
  let elapsed = 0;
  return closeUp(cast, [child], {
    framing: frame(3.24, 3.24), nameSide: 'above',
    tick(dt, still) {
      elapsed += dt;
      const t = still ? 1 : THREE.MathUtils.smoothstep(elapsed, 0.07, 0.71);
      const reach = 0.32 + (ticket ? 0.29 : 0.1) * t;
      page.position.set(x + reach, 0.74 + (ticket ? 0.16 : -0.06) * t, z + reach);
      page.rotation.set(-1.16 + (ticket ? 0.39 : 0.14) * t, Math.PI / 4, 0.08 - 0.14 * t, 'YXZ');
      left(page.localToWorld(point.set(width * 0.39, -0.067, 0.016)));
      right(page.localToWorld(point.set(-width * 0.39, -0.067, 0.016)));
    },
    dispose() { reset(); page.removeFromParent(); release(page); },
  });
}

/** The same left toe and three bars Grukka found at the lift. */
export function followPrints(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, shot: 'chalk-trail' | 'chalk-toes' | 'chalk-tracker') {
  const mila = shot === 'chalk-trail' ? undefined : cast.get('extra-mila')?.actor;
  const guide = shot === 'chalk-tracker' ? cast.get('grukka')?.actor : undefined;
  const step = stride(4);
  const x = step.x * 2, z = step.z * 2;
  const stand = mila?.takeMark(x + 1.41, z - 1.24, 0.08, { 'head.quaternion': e(-0.1, -0.18) });
  const lift = mila && turn(mila, 'upperlegl', e(3.08), e(2.22, 0, -0.17));
  const reset = guide?.takeMark(x - 0.92, z - 1.06, 0.99, {
    'head.quaternion': e(-0.16), 'spine.quaternion': e(0.22),
  });
  const point = guide && reachWith(guide, 'l', new THREE.Vector3(-0.62, 0.04, 0.1));
  const target = new THREE.Vector3();
  const actors = [...(mila ? [mila] : []), ...(guide ? [guide] : [])];
  at.set(x + 0.27, mila ? 0.51 : 0.05, z - 0.23);
  let elapsed = 0;
  return closeUp(cast, actors, {
    nameSide: 'above', framing: frame(mila ? 5.62 : 7.56, mila ? 4.47 : 3.88),
    tick(dt, still) {
      elapsed += dt;
      const t = still ? 1 : THREE.MathUtils.smoothstep(elapsed, 0.1, 0.62);
      if (!guide) lift?.(t);
      point?.(target.set(x - 0.13 + 1.08 * t, 0.1, z - 0.29 + 0.52 * t));
    },
    dispose() { stand?.(); reset?.(); },
  });
}

export function lastVerse(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>) {
  const bard = cast.get('fizzwick')?.actor, singer = cast.get('extra-sylvie')?.actor;
  if (!bard || !singer) return;
  const left = singer.takeMark(19.72, 18.28, 1.64, { 'head.quaternion': e(0.13, 0.13, -0.11) });
  const right = bard.takeMark(21.14, 16.86, 0.04, { 'head.quaternion': e(-0.41, -0.23, 0.12) });
  const beat = turn(bard, 'upperarmr', e(2.73, 0, 0.4), e(1.29, 0, 0.96));
  const laugh = turn(singer, 'head', e(0.13, 0.13, -0.11), e(-0.38, 0.13, -0.22));
  let elapsed = 0;
  at.set(20.43, 1.11, 17.57);
  return closeUp(cast, [singer, bard], {
    nameSide: 'above', framing: frame(4.61, 3.77),
    tick(dt, still) {
      elapsed += dt;
      beat(still ? 1 : 0.5 - 0.5 * Math.cos(11 * Math.min(elapsed, Math.PI * 5 / 11)));
      laugh(still ? 1 : THREE.MathUtils.smoothstep(elapsed, 0.67, 1.31));
    },
    dispose() { left(); right(); },
  });
}

export function lastStop(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>) {
  const girl = cast.get('extra-driver')?.actor;
  if (!girl) return;
  const restore = girl.takeMark(24.43, 17.83, 1.38, { 'head.quaternion': e(-0.09, 0.08) });
  const show = turn(girl, 'upperarml', e(2.92, 0, -0.27), e(2, 0, -0.47));
  let elapsed = 0;
  at.set(26.09, 0.46, 17.09);
  return closeUp(cast, [girl], {
    nameSide: 'above', framing: frame(6.84, 4.98),
    tick(dt, still) { elapsed += dt; show(still ? 1 : THREE.MathUtils.smoothstep(elapsed, 0, 0.44)); },
    dispose: restore,
  });
}

export function inkAndShoe(child: Performer['actor']) {
  const shoe = sneaker('nico-right', '#cd5328');
  shoe.rotation.x = -2.374;
  child.root.getObjectByName('footr')!.add(shoe);
  const stain = swatch('printers-ink');
  stain.oval('#261c3e', 0.139, 0.2, 0.148, 0, 0.13, 0);
  stain.oval('#392446', 0.095, 0.09, 0.083, -0.068, 0, 0.049);
  const ink = stain.finish();
  child.root.getObjectByName('lowerarmr')!.add(ink);
  return () => {
    for (const prop of [ink, shoe]) { prop.removeFromParent(); release(prop); }
  };
}

/** The bare left foot made the white prints. He gets the right shoe
 * back before taking the party through the loading bay. */
export function catchShoe(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>) {
  const boy = cast.get('extra-nico')?.actor;
  if (!boy) return;
  const stand = boy.takeMark(27.72, 3.23, 0.43, {
    'head.quaternion': e(0.22), 'spine.quaternion': e(0.39),
    'upperlegr.quaternion': e(1.67, 0, 0.23), 'lowerlegr.quaternion': e(1.04),
  });
  const clean = inkAndShoe(boy);
  const foot = boy.root.getObjectByName('nico-right')!;
  const tug = reachWith(boy, 'r', new THREE.Vector3(-1, -0.16, 0.37));
  const balance = turn(boy, 'upperarml', e(2.24, 0, -0.81), e(1.89, 0, -1.35));
  const hand = new THREE.Vector3();
  let elapsed = 0;
  at.set(27.72, 0.89, 3.23);
  return closeUp(cast, [boy], {
    framing: frame(3.77, 3.07),
    tick(dt, still) {
      elapsed = still ? 1 : Math.min(1, elapsed + dt);
      const hop = Math.abs(Math.sin(elapsed * Math.PI * 2)) * (1 - elapsed * 0.51);
      boy.root.position.y = hop * 0.18;
      balance(hop);
      tug(foot.localToWorld(hand.set(0, 0.17 + hop * 0.16, 0.14)));
    },
    dispose() { stand(); clean(); },
  });
}

/** Carry the three figures from the gap to the far side of the fence. */
export function schoolyard(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D,
  shot: 'chalk-pair' | 'chalk-song' | 'chalk-gap' | 'chalk-front' | 'chalk-back' | 'ink-warning') {
  const reading = shot === 'chalk-front' || shot === 'chalk-back';
  const bay = shot === 'ink-warning', nico = bay || reading || shot === 'chalk-gap', singing = shot === 'chalk-song';
  const child = cast.get(nico ? 'extra-nico' : 'extra-mila')?.actor;
  const girl = cast.get('extra-driver')?.actor;
  const mother = shot === 'chalk-pair' ? undefined : cast.get('extra-sylvie')?.actor;
  if (!child || !girl) return;
  const [x, z] = bay ? [12.3, 14.89] : nico ? [26.48, 4.56] : [21, 17];
  const gap = mother ? 1.28 : 0.67;
  const left = mother?.takeMark(x - gap, z + gap, reading ? 1.31 : 1.54, { 'head.quaternion': e(reading ? 0.19 : -0.17, 0.025) });
  const middle = girl.takeMark(x + (mother ? 0.31 : -gap), z + (mother ? 0.31 : gap), reading ? -0.48 : 1.35, {
    'head.quaternion': reading ? e(-0.12, -0.19) : e(-0.38, 0.07),
  });
  const right = child.takeMark(x + gap, z - gap, 0.21, { 'head.quaternion': e(-0.3, -0.09) });
  const removeInk = nico ? inkAndShoe(child) : undefined;
  const paper = reading && mother ? pocketProof(shot === 'chalk-back') : undefined;
  const hand = new THREE.Vector3();
  const hold = mother && paper && reachWith(mother, 'r', new THREE.Vector3(-0.36, -1, 0.87));
  if (paper) {
    paper.position.set(x - 0.41, 1.14, z + 1.46);
    paper.rotation.set(-0.91, 0.98, 0.08, 'YXZ');
    set.add(paper);
  }
  const glance = turn(girl, 'head', e(-0.38, 0.07), e(-0.57, -1.21));
  const reply = turn(child, 'head', e(-0.3, -0.09), e(-0.51, -0.37));
  at.set(x + (bay ? 0.57 : 0), mother ? 1.07 : 0.88, z);
  let elapsed = 0;
  return closeUp(cast, mother ? [mother, girl, child] : [girl, child], {
    nameSide: 'above', framing: bay ? frame(7.4, 4.5) : frame(mother ? 6.2 : 4, mother ? 3.9 : 3.25),
    tick(dt, still) {
      if (paper && hold) hold(paper.localToWorld(hand.set(-0.46, -0.19, 0)));
      if (!singing) return;
      elapsed += dt;
      glance(still ? 1 : THREE.MathUtils.smoothstep(elapsed, 0.13, 0.5));
      reply(still ? 1 : THREE.MathUtils.smoothstep(elapsed, 0.34, 0.79));
    },
    dispose() {
      if (paper) { paper.removeFromParent(); release(paper); }
      removeInk?.();
      left?.(); middle(); right();
    },
  });
}

/** Use the wearable itself both at the last stop and at the press gate. */
export function driversPin() {
  const badge = looseFind('skipper')!;
  badge.name = 'tram-pass';
  badge.scale.setScalar(8.2);
  return closeup(badge, true, (_, lift) => {
    badge.rotation.set(0.16, 0.62 * (1 - lift) - 0.19, 0.1);
    badge.position.y = -0.74 * (1 - lift);
  });
}

/** Nico set the type backwards. Only the impression reads left to right. */
export function shoePrint(clay: boolean) {
  const detail = new THREE.Group();
  const sole = printedFace(clay ? 'clay-impression' : 'backwards-type', new THREE.PlaneGeometry(1.35, 2.4), 360, 640, g => {
    if (!clay) { g.translate(360, 0); g.scale(-1, 1); }
    const shape = new Path2D('M182 12 C315 9 372 135 332 264 C284 412 340 431 302 556 C277 655 73 646 55 548 C30 412 86 382 32 245 C-21 113 68 13 182 12Z');
    g.fillStyle = clay ? '#ae6240' : '#e9b069'; g.fill(shape);
    g.strokeStyle = clay ? '#ebae74' : '#fbe6ae'; g.lineWidth = 13; g.stroke(shape);
    g.clip(shape);
    g.fillStyle = g.strokeStyle = clay ? '#45212a' : '#66333a';
    for (const y of [54, 87, 550, 583]) g.fillRect(0, y, 360, 11);
    g.textAlign = 'center'; g.font = 'bold 92px Overpass, sans-serif';
    for (const [i, word] of ['READ', 'THE', 'BACK'].entries()) g.fillText(word, 180, 196 + 93 * i, 232);
    g.lineWidth = 18; g.lineJoin = 'round';
    g.stroke(new Path2D('M180 414 L180 512 M124 458 L180 513 L236 458'));
    g.fillStyle = '#ffdb9e60';
    for (let i = 0; i < 310; i++) g.fillRect((i * 83.11) % 360, (i * 37.73) % 640, 4, 3);
  });
  sole.material.alphaTest = 0.5;
  detail.add(sole);
  if (!clay) {
    const shoe = sneaker('nico-shoe', '#cd5328');
    shoe.scale.setScalar(3.45);
    shoe.rotation.x = -Math.PI / 2;
    shoe.position.set(0, -0.36, -0.595);
    detail.add(shoe);
    const { panel, cord, finish } = swatch('loose-lace');
    panel('#4b5360', 3.18, 0.18, 0.16, 0, 1.47, -1.14);
    for (const x of [-1.31, 0, 1.31]) panel('#31343e', 0.085, 3, 0.08, x, 0, -1.22);
    cord('#fff5d3', 0.037, [[0, 0.27, -1.12], [-0.17, 1.48, -1.28], [0, 1.58, -1.14], [0.21, 1.36, -1], [0.81, 0.36, -0.94], [0.97, 0.15, -0.89]]);
    detail.add(finish());
  }
  return closeup(detail, true, (_, lift) => {
    detail.position.y = -0.48 * (1 - lift);
    detail.rotation.set(0.14 * (1 - lift), clay ? 0 : -0.72 + 0.18 * lift, clay ? 0.04 : -0.09);
    detail.scale.setScalar(clay ? 1.22 : 0.97);
  });
}
