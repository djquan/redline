import * as THREE from 'three';
import type { Actor } from './actor';
import { release } from './assets';
import { closeUp, e, frame, turn, type Performance, type Performer } from './performance';
import { swatch } from './wardrobe';

type Shot = 'names-at-the-wall' | 'notebook' | 'in-ink' | 'signature' | 'apology' | 'thesis';
const { smoothstep } = THREE.MathUtils;

/** The flyleaf opens about the spine. Keep the calculations on the left,
 * so his signature goes on the page she can send to Linnet. */
export function notebook(signed: boolean) {
  const cover = '#392564', grain = '#6e4987', gold = '#f5b047', paper = '#fff2c9';
  const block = swatch('ilyrene-notebook');
  block.panel(cover, 0.6, 0.045, 0.8, 0.3, -0.068, 0);
  block.panel(paper, 0.56, 0.086, 0.74, 0.29, 0, 0);
  block.panel('#c18d65', 0.565, 0.01, 0.745, 0.29, -0.01, 0);
  block.panel('#ca284c', 0.052, 0.012, 0.32, 0.45, 0.015, 0.355);
  block.round(cover, 0.078, 0.078, 0.8, 0, 0, 0).rotation.x = Math.PI / 2;
  if (signed) {
    for (const [i, w] of [0.44, 0.39, 0.28].entries()) {
      block.panel('#483d58', w, 0.009, 0.022, 0.073 + w / 2, 0.046, -0.27 + i * 0.077);
    }
  }
  const book = block.finish();
  const front = swatch('notebook-cover');
  front.panel(cover, 0.60, 0.042, 0.8, 0.30, 0.075, 0);
  front.panel(grain, 0.49, 0.014, 0.69, 0.3, 0.1, 0);
  front.panel(cover, 0.44, 0.013, 0.63, 0.3, 0.11, 0);
  for (const z of [-0.34, 0.34]) {
    front.panel(gold, 0.1, 0.058, 0.12, 0.56, 0.077, z);
    front.round(gold, 0.084, 0.084, 0.038, 0, 0, z).rotation.x = Math.PI / 2;
  }
  for (const theta of [0, Math.PI / 4]) front.panel(gold, 0.215, 0.011, 0.215, 0.3, 0.124, 0).rotation.y = theta;
  front.round('#317e89', 0.064, 0.087, 0.028, 0.3, 0.14, 0);
  front.panel(paper, 0.549, 0.016, 0.736, 0.29, 0.044, 0);
  for (const [i, w] of [0.4, 0.32, 0.39, 0.22, 0.41, 0.33].entries()) {
    front.panel('#927354', w, 0.007, 0.018, 0.5 - w / 2, 0.031, -0.26 + i * 0.085);
  }
  const hinge = front.finish();
  book.add(hinge);
  const line = new THREE.CatmullRomCurve3(([
    [0.08, 0], [0.18, -0.09], [0.14, 0.048], [0.22, -0.038], [0.26, 0.061],
    [0.4, -0.114], [0.33, 0.027], [0.409, -0.01], [0.43, 0.03], [0.52, -0.04],
  ] as const).map(([x, z]) => new THREE.Vector3(x, 0.055, z + 0.1)));
  const ink = new THREE.Mesh(new THREE.TubeGeometry(line, 72, 0.014, 5), new THREE.MeshBasicMaterial({ color: '#28224a' }));
  ink.name = 'vell-signature';
  ink.visible = signed;
  book.add(ink);
  return { book, hinge, line, ink };
}

function fountainPen() {
  const { round, finish } = swatch('vell-pen');
  round('#e49d35', 0.045, 0.006, 0.12, 0, 0.06, 0);
  round('#37182b', 0.046, 0.046, 0.54, 0, 0.39, 0);
  for (const y of [0.15, 0.53, 0.65]) round('#ffc35d', 0.05, 0.05, 0.036, 0, y, 0);
  return finish();
}

export function credit(shot: Shot, at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, player: Actor, set: THREE.Object3D): Performance | undefined {
  const follow = shot === 'thesis' || shot === 'apology', first = shot === 'names-at-the-wall';
  const left = first ? player : cast.get('ilyrene')?.actor;
  const right = follow ? player : cast.get('vell')?.actor;
  if (!left || !right) return;
  const writing = shot === 'signature';
  const x = follow ? 33 : 35, z = follow ? 11 : 23;
  const back = left.takeMark(x - 0.63, z + 0.63, 1.35, {});
  const step = right.takeMark(x + 0.63, z - 0.63, 0.06, {});
  const listen = turn(left, 'head', e(-0.02, 0.54), e(0.11, 0.24));
  const eyes = turn(right, 'head', e(-0.05, -0.49), e(0.08, -0.21));
  const hold = turn(left, 'upperarmr', e(1.88, 0, 0.48), e(1.74, 0, 0.58));
  const crook = turn(left, 'lowerarmr', e(0.08, 0, -0.78), e(0.16, 0, -0.32));
  const other = turn(left, 'upperarml', e(1.88, 0, -0.48), e(1.79, 0, -0.48));
  const fold = turn(left, 'lowerarml', e(0.08, 0, 0.78), e(0.06, 0, 0.71));
  const reach = turn(right, 'upperarmr', e(1.11, 0, 0.65), e(0.76, 0, 0.97));
  const bend = turn(right, 'lowerarmr', e(0.04, 0, -0.15), e(-0.05, 0, -0.35));
  const lean = turn(right, 'spine', e(0), e(0.06));
  const props = new THREE.Group();
  const lamp = new THREE.PointLight('#ffcf9f', 5.7, 5.8, 1.7);
  lamp.position.set(x + 1.53, 2.37, z + 1.54);
  props.add(lamp);
  set.add(props);
  const journal = !first && notebook(writing || shot === 'apology');
  const pen = writing && fountainPen();
  if (journal) props.add(journal.book);
  if (pen) props.add(pen);
  const near = left.root.getObjectByName('handr')!, far = left.root.getObjectByName('handl')!;
  const writer = right.root.getObjectByName('handr')!;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  at.set(x + 0.11, 1.16, z + 0.11);
  let t = 0;
  return closeUp(cast, [left, right], {
    nameSide: 'above', framing: frame(4.22, 3.53),
    tick(dt, still) {
      t = still ? 3 : t + dt;
      const offer = shot === 'in-ink' ? smoothstep(t, 0.17, 1.01) : Number(writing || follow);
      const glance = follow || first ? 1 - smoothstep(t, 0.32, 1.14) : offer;
      listen(glance); eyes(glance);
      if (!journal) return;
      hold(offer); crook(offer); other(offer); fold(offer);
      if (!follow) {
        right.root.position.set(x + 0.63 + 0.138 * offer, 0, z - 0.63 + 0.14 * offer);
        lean(offer);
      }
      const { book, hinge, ink, line } = journal;
      near.getWorldPosition(a); far.getWorldPosition(b);
      book.position.lerpVectors(a, b, 0.5);
      book.rotation.set(1.04 - offer * 0.92, 1.28 - offer * 0.11, 0, 'YXZ');
      book.translateX(-0.3 + 0.61 * offer);
      book.position.y += 0.07;
      hinge.rotation.z = (Math.PI - 0.16) * offer;
      if (pen) {
        const stroke = smoothstep(t, 0.15, 1.38), lift = smoothstep(t, 1.43, 2.04);
        reach(0.58 * stroke + 0.42 * lift); bend(stroke);
        ink.geometry.setDrawRange(0, Math.floor(stroke * ink.geometry.index!.count / 6) * 6);
        line.getPointAt(stroke, pen.position);
        book.localToWorld(pen.position);
        writer.getWorldPosition(a);
        // Lift the nib away from the wet ink so the signature remains visible.
        b.copy(a);
        b.x += 0.11; b.y -= 0.28; b.z += 0.09;
        pen.position.lerp(b, lift);
        pen.quaternion.setFromUnitVectors(up, a.sub(pen.position).normalize());
      }
    },
    dispose() {
      props.removeFromParent(); release(props);
      back(); step();
    },
  });
}

/** Let the player take her hand first. The hat only comes off if they stay. */
export function fiveFingers(accepted: boolean, at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, player: Actor, elf: Actor, set: THREE.Object3D) {
  const reach = 1.88 + (1 - player.look.scale) * 1.56;
  const scholar = elf.takeMark(32.4, 11.6, 1.41, {
    'upperarml.quaternion': e(reach, 0, -0.95),
    'lowerarml.quaternion': e(0.18, 0, 0.25),
  });
  const hero = player.takeMark(33.6, 10.4, 0.07, {
    'upperarmr.quaternion': e(1.93 - (1 - player.look.scale) * 1.12, 0, 0.96),
    'lowerarmr.quaternion': e(0.16, 0, -0.32),
    'head.quaternion': e(0.08, -0.52),
  });
  const hers = elf.root.getObjectByName('handl')!.getWorldPosition(new THREE.Vector3());
  const yours = player.root.getObjectByName('handr')!.getWorldPosition(new THREE.Vector3());
  player.root.position.add(hers.sub(yours).setY(0)).add(new THREE.Vector3(0.07, 0, -0.07));
  const glance = turn(elf, 'head', e(0.16, 0.38), e(-0.07, 0.52, 0.17));
  const lamp = new THREE.PointLight('#ffcf9f', 4.6, 5.8, 1.7);
  lamp.position.set(34.52, 2.3, 12.56);
  set.add(lamp);
  const replace = accepted ? putHatDown(elf, set) : undefined;
  at.lerpVectors(elf.root.position, player.root.position, 0.5);
  at.y = accepted ? 0.88 : 1.11;
  if (accepted) at.z += 0.32;
  let time = 0;
  return closeUp(cast, [elf, player], {
    framing: accepted ? frame(5.1, 4.04) : frame(4.04, 3.44),
    tick(dt, still) {
      time = still ? 2 : time + dt;
      glance(accepted ? smoothstep(time, 0.13, 1.14) : 0);
    },
    dispose() { replace?.(); lamp.removeFromParent(); hero(); scholar(); },
  });
}

export function putHatDown(elf: Actor, set: THREE.Object3D) {
  const hat = elf.root.getObjectByName('scholar_Hat');
  if (hat && hat.parent) {
    const owner = hat.parent, position = hat.position.clone(), rotation = hat.quaternion.clone(), size = hat.scale.clone();
    set.attach(hat);
    hat.rotation.set(0, 0.61, 0);
    hat.position.set(32.48, -0.8 * hat.scale.y, 12.92);
    return () => {
      owner.add(hat);
      hat.position.copy(position); hat.quaternion.copy(rotation); hat.scale.copy(size);
    };
  }
}
