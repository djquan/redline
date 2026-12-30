import * as THREE from 'three';
import { closeup, printedFace } from './closeup';
import { bellSurname } from './permission';
import { closeUp, e, frame, turn, type Performer } from './performance';
import { swatch } from './wardrobe';

const ink = '#173357', purple = '#6a2563', red = '#ad3928', cream = '#ffefc3';

/** The switchboard voices finally meet at eye level. */
export function meetAtLift(shot: 'meet-luz' | 'meet-may' | 'may-list', at: THREE.Vector3, cast: ReadonlyMap<string, Performer>) {
  const luz = cast.get('extra-luz')?.actor, may = cast.get('extra-may')?.actor;
  if (!luz || !may) return;
  const left = luz.takeMark(19.31, 18.48, Math.PI * 0.75, {});
  const right = may.takeMark(20.99, 16.8, -Math.PI * 0.25, {});
  const answer = shot === 'meet-may', serious = shot === 'may-list';
  const ask = turn(may, 'head', e(-0.16, 0.42), serious ? e(0.08, 0.6) : e(-0.33, 0.45, -0.22));
  const reply = turn(luz, 'head', e(-0.24, -0.44), serious ? e(-0.18, -0.29) : e(-0.56, -0.52, 0.17));
  at.set(20.15, 1.17, 17.64);
  let time = 0;
  return closeUp(cast, [luz, may], {
    nameSide: 'above', framing: frame(4.97, 4.03),
    tick(dt, still) {
      time = still ? 2 : time + dt;
      ask(answer ? 1 : THREE.MathUtils.smoothstep(time, 0.19, 0.78));
      reply(answer || serious ? THREE.MathUtils.smoothstep(time, 0.12, 0.59) : 0);
    },
    dispose() { left(); right(); },
  }, luz);
}

/** Keep the original bag in the same hand, including when resuming mid-speech. */
export function receiveBag(id: 'may' | 'luz' | 'sylvie', at: THREE.Vector3, cast: ReadonlyMap<string, Performer>) {
  const keeper = cast.get('extra-' + id)?.actor;
  if (!keeper) return;
  const { x, z } = keeper.root.position;
  const reset = keeper.takeMark(x, z, 0.55, {
    'upperarml.quaternion': e(1.6, 0.04, -0.94),
    'lowerarml.quaternion': e(0.12, -0.12, 0.52),
    'upperarmr.quaternion': e(2.8, 0, 0.34),
  });
  const glance = turn(keeper, 'head', e(0.16, 0.43, 0.08), e(-0.34, -0.06, -0.08));
  at.set(x + 0.38, 1, z + 0.08);
  let time = 0;
  return closeUp(cast, [keeper], {
    nameSide: 'above', framing: frame(3.32, 3.21),
    tick(dt, still) {
      time = still ? 2 : time + dt;
      glance(THREE.MathUtils.smoothstep(time, 0.29, 1.28));
    },
    dispose: reset,
  });
}

function tin() {
  const { panel, round, finish } = swatch('tooth-tin');
  const green = '#268574', gold = '#ffc05c';
  const top = swatch('tin-lid');
  panel(ink, 1.25, 0.44, 0.74, 0, -0.09, 0);
  panel(green, 1.24, 0.44, 0.74, 0, -0.12, 0);
  panel(gold, 1.26, 0.04, 0.75, 0, 0.109, 0);
  panel(ink, 1.16, 0.025, 0.65, 0, 0.13, 0);
  top.panel('#43b09b', 1.29, 0.21, 0.76, 0, 0.105, 0.38);
  top.panel('#14525b', 1.18, 0.02, 0.66, 0, 0, 0.38);
  for (const s of [-1, 1]) {
    panel(gold, 0.093, 0.44, 0.78, s * 0.49, -0.1, 0);
    top.panel(gold, 0.093, 0.22, 0.78, s * 0.49, 0.105, 0.38);
    panel(gold, 0.17, 0.11, 0.06, s * 0.49, -0.26, 0.39);
  }
  panel(gold, 0.66, 0.34, 0.13, 0, 0, 0.395);
  for (let i = -1; i <= 1; i++) {
    round(ink, 0.102, 0.102, 0.14, i * 0.18, 0, 0.46).rotation.z = Math.PI / 2;
    panel(cream, 0.055, 0.027, 0.02, i * 0.18, i * 0.031, 0.56);
  }
  const g = finish();
  const lid = top.finish();
  lid.position.set(0, 0.145, -0.38);
  g.add(lid);
  g.rotation.set(0.37, -0.28, -0.07);
  return g;
}

/** The same little combination lock was in the luggage cars at Union Market. */
export function toothReceipt() {
  const subject = new THREE.Group(), box = tin(), lid = box.getObjectByName('tin-lid')!;
  const ticket = printedFace('tooth-receipt', new THREE.PlaneGeometry(3.28, 1.85), 984, 555, g => {
    g.fillStyle = cream; g.fillRect(0, 0, 984, 555);
    g.lineWidth = 5; g.strokeStyle = ink; g.strokeRect(19, 19, 946, 517);
    g.fillStyle = ink; g.fillRect(20, 19, 945, 104);
    g.fillStyle = cream; g.font = 'bold 60px Overpass, sans-serif';
    g.fillText('RECEIVED FROM', 54, 96);
    g.font = 'italic bold 80px Alegreya, serif';
    g.fillText('Birdie Bell', 586, 97, 334);
    g.fillStyle = ink; g.fillText('One tooth, bottom left', 58, 243, 861);
    g.setLineDash([13, 9]); g.lineWidth = 3;
    g.beginPath(); g.moveTo(50, 282); g.lineTo(921, 282); g.stroke();
    g.font = 'bold 70px Overpass, sans-serif'; g.fillText('Two silver', 57, 393);
    g.save(); g.setLineDash([]);
    pupil(g, 'Niles', 399, 308, 0.89);
    g.restore();
    g.translate(726, 354); g.rotate(-0.16); g.setLineDash([]);
    g.lineWidth = 8; g.strokeStyle = g.fillStyle = red;
    g.strokeRect(-139, -61, 278, 106);
    g.textAlign = 'center'; g.font = 'bold 86px monospace'; g.fillText('PAID', 0, 21);
  });
  box.rotation.set(0.43, -0.12, 0);
  box.scale.setScalar(1.64);
  subject.add(box, ticket);
  return closeup(subject, true, (t, lift) => {
    const open = THREE.MathUtils.smoothstep(t, 0.12, 0.53);
    const unfold = THREE.MathUtils.smoothstep(t, 0.36, 0.92);
    box.position.y = -0.68 - 0.17 * unfold - (1 - lift);
    lid.rotation.x = -1.86 * open;
    ticket.scale.setScalar(0.32 + 0.68 * unfold);
    ticket.position.set(0.51 * (1 - unfold), 1.51 - 0.98 * unfold, 1.17);
    ticket.rotation.set(0.39 * (1 - unfold), -0.35 * (1 - unfold), 0.19 - 0.22 * unfold);
  });
}

function lunch() {
  const { panel, round, cord, finish } = swatch('wrapped-biscuit');
  round('#c58236', 0.45, 0.49, 0.22, 0, 0, 0);
  round('#ecb764', 0.416, 0.442, 0.025, 0, 0.12, 0);
  for (let i = -1; i <= 1; i++) round('#975024', 0.031, 0.033, 0.015, 0.252, 0.14, i * 0.155);
  panel(cream, 0.57, 0.31, 0.94, -0.13, 0, 0);
  for (const s of [-1, 1]) panel('#fff9dd', 0.5, 0.025, 0.55, -0.15, 0.159, s * 0.19).rotation.y = s * 0.31;
  cord(red, 0.02, [[-0.09, 0, -0.56], [-0.11, 0.18, -0.47], [-0.14, 0.2, 0.02], [-0.13, 0.18, 0.44], [-0.13, 0, 0.56]]);
  const g = finish();
  g.rotation.set(1.15, 0.23, -0.24);
  return g;
}

function glue() {
  const { round, panel, finish } = swatch('glue-pot');
  round('#ede1b9', 0.29, 0.37, 0.62, 0, 0, 0);
  round(red, 0.23, 0.23, 0.12, 0, 0.36, 0);
  round(red, 0.06, 0.119, 0.19, 0, 0.51, 0);
  panel('#22528a', 0.46, 0.3, 0.08, 0, 0, 0.32);
  const g = finish();
  const label = printedFace('glue-label', new THREE.PlaneGeometry(0.44, 0.25), 256, 144, ctx => {
    ctx.fillStyle = '#22528a'; ctx.fillRect(0, 0, 256, 144);
    ctx.fillStyle = cream; ctx.font = 'bold 76px Overpass, sans-serif'; ctx.fillText('GLUE', 21, 101, 218);
  });
  label.position.z = 0.368;
  g.add(label);
  g.rotation.set(0.18, 0.2, 0.13);
  return g;
}

// The front gives away the ink blot. Nico still has the only proof of who signed.
function pupil(g: CanvasRenderingContext2D, name: string, x: number, y: number, scale: number) {
  g.save();
  g.translate(x, y); g.scale(scale, scale);
  g.font = 'italic 78px Alegreya, serif'; g.textAlign = 'right'; g.fillStyle = '#38293c';
  g.fillText(name, 434, 204, 190);
  g.textAlign = 'left'; bellSurname(g); g.restore();
}

export function schoolThings() {
  const group = new THREE.Group(), bottle = glue(), biscuit = lunch(), box = tin();
  const slip = printedFace('sylvie-trip', new THREE.PlaneGeometry(3.52, 1.73), 1000, 490, g => {
    g.fillStyle = '#f6e9cb'; g.fillRect(0, 0, 1000, 490);
    g.strokeStyle = ink; g.lineWidth = 5; g.strokeRect(24, 20, 952, 450);
    g.fillStyle = ink; g.fillRect(24, 20, 952, 94);
    g.font = 'bold 54px Overpass, sans-serif'; g.fillStyle = cream; g.fillText('SCHOOL TRIP', 60, 88);
    g.fillText('ROOM NINE', 640, 88, 301);
    g.font = 'bold 106px Alegreya, serif'; g.fillStyle = ink; g.fillText('First Station', 66, 229, 523);
    pupil(g, 'Sylvie', -201, 132, 1.2);
    g.fillRect(62, 411, 470, 3);
    g.save(); g.translate(756, 315); g.rotate(-0.12);
    g.fillStyle = g.strokeStyle = red; g.lineWidth = 7; g.strokeRect(-166, -94, 332, 184);
    g.font = 'bold 57px Overpass, sans-serif'; g.fillText('FRIDAY', -119, -20, 235);
    g.font = 'bold 95px Alegreya, serif'; g.fillText('10:10', -111, 61);
    g.restore();
  });
  group.add(slip, bottle, biscuit, box);
  slip.rotation.z = 0.042;
  return closeup(group, true, (_, lift) => {
    bottle.position.set(-1.38, 0.85 * lift, 0);
    biscuit.position.set(-0.37, lift, 0);
    box.position.set(1.05, 1.01 * lift, 0);
    slip.position.set(0, -1.37 + 0.73 * lift, 0.8);
  });
}

/** Put both names on the same axis so the player can check the family resemblance. */
export function compareForms() {
  const group = new THREE.Group();
  const pages = ['Sylvie', 'Ada'].map((name, i) => {
    const sheet = printedFace(name.toLowerCase() + '-form', new THREE.PlaneGeometry(3.45, 1.51), 1000, 438, g => {
      g.fillStyle = i ? '#fffdf1' : '#f6e9cb'; g.fillRect(0, 0, 1000, 438);
      g.strokeStyle = g.fillStyle = ink; g.lineWidth = 5; g.strokeRect(24, 20, 952, 398);
      g.fillRect(24, 20, 952, 94);
      g.font = 'bold 54px Overpass, sans-serif'; g.fillStyle = cream;
      g.fillText('FIRST STATION', 60, 88); g.fillText('ROOM NINE', 640, 88, 301);
      pupil(g, name, -329, -55, 1.85);
      g.fillStyle = ink; g.fillRect(82, 366, 836, 4);
    });
    group.add(sheet);
    return sheet;
  });
  return closeup(group, true, (_, lift) => {
    pages[0]!.position.set(-0.28 * (1 - lift), 0.81, 0);
    pages[1]!.position.set(0.64 * (1 - lift), -1.51 + 0.7 * lift, 0.11);
  });
}

export function underFlap(signed: boolean) {
  const { panel, round, finish } = swatch('satchel-lining');
  panel('#185981', 3.62, 2.32, 0.21, 0, -0.12, -0.19);
  panel('#3496c8', 3.56, 2.18, 0.14, 0, -0.12, -0.051);
  for (const side of [-1, 1]) {
    panel(ink, 0.24, 0.61, 0.18, side * 1.12, -1.03, 0.12);
    panel('#ffca6c', 0.36, 0.24, 0.19, side * 1.12, -1.03, 0.19);
    round('#fbbe55', 0.073, 0.073, 0.081, side * 1.6, 0.72, 0.09).rotation.x = Math.PI / 2;
  }
  const body = finish();
  const label = printedFace(signed ? 'sylvie-receipt' : 'sylv-label', new THREE.PlaneGeometry(2.92, 1.4), 900, 432, g => {
    g.fillStyle = '#f9edca'; g.fillRect(0, 0, 900, 432);
    g.strokeStyle = '#b18050'; g.setLineDash([18, 10]); g.lineWidth = 4; g.strokeRect(12, 12, 876, 408);
    g.fillStyle = purple; g.font = 'bold 117px Alegreya, serif';
    for (const [i, c] of [...'SYLV'].entries()) {
      g.save(); g.translate(78 + i * 96, 172 + i % 3 * 8); g.rotate(i ? i * 0.035 : 0.21);
      g.fillText(c, 0, 0); g.restore();
    }
    if (!signed) return;
    g.font = 'bold 44px Overpass, sans-serif'; g.fillStyle = ink; g.fillText('RECEIVED', 67, 342);
    g.translate(342, 347); g.transform(1, -0.05, 0.19, 1, 0, 0);
    g.font = '120px Alegreya, serif'; g.fillText('Sylvie Bell', 0, 0, 492);
    g.fillRect(-28, 22, 551, 3);
  });
  label.position.set(0, 0, 0.05);
  const cover = swatch('loose-flap');
  cover.panel('#5bbdea', 3.64, 1.59, 0.17, 0, -0.795, 0);
  cover.panel(ink, 3.67, 0.086, 0.21, 0, -1.56, 0);
  const flap = cover.finish();
  flap.position.set(0, 0.99, 0.15);
  body.add(label, flap);
  body.rotation.z = -0.052;
  return closeup(body, true, (_, lift) => {
    flap.rotation.x = -(signed ? 1.86 : 1.48) * lift;
    body.position.y = -0.22 + 0.11 * lift;
  });
}
