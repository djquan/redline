import * as THREE from 'three';
import { release } from './assets';
import { closeup, printedFace } from './closeup';
import { sneaker } from './last-car';
import { closeUp, e, frame, turn, type Performer } from './performance';
import { looseFind } from './worn';
import { swatch } from './wardrobe';

export function inkAndShoe(child: Performer['actor']) {
  const shoe = sneaker('nico-left', '#cd5328');
  shoe.rotation.x = -2.374;
  child.root.getObjectByName('footl')!.add(shoe);
  const stain = swatch('printers-ink');
  stain.oval('#261c3e', 0.139, 0.2, 0.148, 0, 0.13, 0);
  stain.oval('#392446', 0.095, 0.09, 0.083, -0.068, 0, 0.049);
  const ink = stain.finish();
  child.root.getObjectByName('lowerarmr')!.add(ink);
  return () => {
    for (const prop of [ink, shoe]) { prop.removeFromParent(); release(prop); }
  };
}

/** Carry the three figures from the gap to the far side of the fence. */
export function schoolyard(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, shot: 'chalk-pair' | 'chalk-song' | 'chalk-gap' | 'ink-warning') {
  const bay = shot === 'ink-warning', nico = bay || shot === 'chalk-gap', singing = shot === 'chalk-song';
  const child = cast.get(nico ? 'extra-nico' : 'extra-mila')?.actor;
  const girl = cast.get('extra-driver')?.actor;
  const mother = shot === 'chalk-pair' ? undefined : cast.get('extra-sylvie')?.actor;
  if (!child || !girl) return;
  const [x, z] = bay ? [12.3, 14.89] : nico ? [26.4, 5.3] : [21, 17];
  const gap = mother ? 1.28 : 0.67;
  const left = mother?.takeMark(x - gap, z + gap, 1.54, { 'head.quaternion': e(-0.17, 0.025) });
  const middle = girl.takeMark(x + (mother ? 0.31 : -gap), z + (mother ? 0.31 : gap), 1.35, {
    'head.quaternion': e(-0.38, 0.07),
  });
  const right = child.takeMark(x + gap, z - gap, 0.21, { 'head.quaternion': e(-0.3, -0.09) });
  const removeInk = nico ? inkAndShoe(child) : undefined;
  const glance = turn(girl, 'head', e(-0.38, 0.07), e(-0.57, -1.21));
  const reply = turn(child, 'head', e(-0.3, -0.09), e(-0.51, -0.37));
  at.set(x + (bay ? 0.57 : 0), mother ? 1.07 : 0.88, z);
  let elapsed = 0;
  return closeUp(cast, mother ? [mother, girl, child] : [girl, child], {
    nameSide: 'above', framing: bay ? frame(7.4, 4.5) : frame(mother ? 6.2 : 4, mother ? 3.9 : 3.25),
    tick(dt, still) {
      if (!singing) return;
      elapsed += dt;
      glance(still ? 1 : THREE.MathUtils.smoothstep(elapsed, 0.13, 0.5));
      reply(still ? 1 : THREE.MathUtils.smoothstep(elapsed, 0.34, 0.79));
    },
    dispose() {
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
