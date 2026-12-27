import * as THREE from 'three';
import { release } from './assets';
import { closeUp, e, frame, turn, type Performer } from './performance';
import { swatch } from './wardrobe';

type RiverShot = 'dry-bank' | 'spotted-fish' | 'room-for-two' | 'bank-supper' | 'bench-supper';

function halfSupper(name: string) {
  const { panel, oval, finish } = swatch(name);
  panel('#f5cb92', 0.94, 0.04, 0.68, 0, 0, 0);
  for (const d of [-1, 1]) {
    panel('#dc994f', 0.18, 0.04, 0.68, 0.47 * d, 0.05, 0, d * 0.48);
    panel('#ffe4ad', 0.94, 0.04, 0.16, 0, 0.04, 0.32 * d).rotation.x = -d * 0.62;
  }
  oval('#ad4827', 0.26, 0.12, 0.17, -0.17, 0.1, -0.12);
  oval('#d37335', 0.13, 0.068, 0.12, 0.019, 0.096, -0.13);
  oval('#fff1cd', 0.16, 0.042, 0.043, 0.19, 0.11, -0.13);
  for (const z of [-0.15, -0.11]) oval('#fff1cd', 0.051, 0.062, 0.048, 0.32, 0.11, z);
  return finish();
}

function littleOnion() {
  const { oval, round, finish } = swatch('little-onion');
  oval('#fff3bc', 0.102, 0.092, 0.102, 0, 0, 0);
  round('#9cb146', 0.018, 0.055, 0.112, 0, 0.11, 0).rotation.z = 0.32;
  return finish();
}

/** On either route the sisters finish the crossing on the warm bank.
 * Only the city choice seats them on the park bench. */
export function twoRivers(shot: RiverShot, at: THREE.Vector3, cast: ReadonlyMap<string, Performer>) {
  const g = cast.get('grukka')?.actor, v = cast.get('extra-vreka')?.actor;
  if (!g || !v) return;
  const bench = shot === 'room-for-two' || shot === 'bench-supper';
  const dinner = shot === 'bank-supper' || shot === 'bench-supper';
  const laugh = shot === 'spotted-fish';
  const idle = bench ? 'Sit_Chair_Idle' : 'Idle';
  const left = v.takeMark(bench ? 12.38 : 14.89, bench ? 25.55 : 20.74, bench ? 0.34 : 1.74, {
    ...(bench && { 'lowerlegl.quaternion': e(0) }),
    ...(dinner && { 'upperarml.quaternion': e(2.03, 0, -0.52), 'lowerarml.quaternion': e(-0.3, 0, 0.3) }),
  }, idle);
  const right = g.takeMark(bench ? 13.65 : 16.42, bench ? 25.55 : 19.26, bench ? -0.2 : -0.25, dinner ? {
    'upperarml.quaternion': e(2.06, 0, -0.38), 'lowerarml.quaternion': e(-0.29, 0, 0.21),
  } : {}, idle);
  const chin = turn(g, 'head', e(-0.05, -0.43), e(0.39, -0.11, 0.08));
  const glance = turn(v, 'head', e(-0.06, 0.39), e(0.39, 0.21));
  const reach = turn(g, 'upperarmr', e(2.74, 0, 0.5), e(1.75, 0, 0.76));
  const shoulder = turn(g, 'spine', e(0), e(0.21, 0, 0.14));
  const paper = dinner ? halfSupper('halved-rabbit') : null;
  const share = dinner ? halfSupper('grukkas-share') : null;
  const palm = new THREE.Vector3();
  const onions = dinner ? [littleOnion(), littleOnion(), littleOnion()] : [];
  const hand = g.grip('main')!;
  if (paper && share) {
    g.root.add(share);
    share.scale.setScalar(0.84);
    share.position.set(bench ? 0.23 : 0.1, bench ? 0.95 : 1.02, bench ? 0.49 : 0.64);
    share.rotation.y = 0.54;
    v.root.add(paper);
    paper.position.set(bench ? 0.37 : 0.64, bench ? 0.98 : 1.04, bench ? 0.43 : -0.05);
    paper.rotation.y = Math.PI / 4;
    paper.add(...onions);
  }
  at.set(bench ? 13.06 : 15.68, bench ? 1.12 : 1.31, bench ? 25.65 : 20);
  let time = 0;
  const { smoothstep } = THREE.MathUtils;
  return closeUp(cast, [v, g], {
    nameSide: 'above',
    framing: frame(bench ? 4.49 : 5.1, bench ? 3.49 : 3.9),
    tick(dt, still) {
      time = still ? 4 : time + dt;
      if (laugh) {
        const shake = Math.sin(time * 18) * Math.max(0, 1 - time / 1.7);
        const fold = smoothstep(time, 0.35, 1.71);
        shoulder(0.19 + 0.27 * shake + 0.68 * fold);
        chin(-0.44 + 0.27 * shake + 1.4 * fold);
        glance(0.63 * fold);
      } else if (paper && share) {
        const part = Math.min(3, time / 0.76);
        const give = Math.sin((part % 1) * Math.PI);
        chin(1); glance(0.81); reach(give); shoulder(0.53 * give);
        paper.worldToLocal(hand.getWorldPosition(palm));
        onions.forEach((onion, i) => {
          const lift = smoothstep(part - i, 0, 0.31), drop = smoothstep(part - i, 0.43, 0.75);
          const x = -0.23 + i * 0.242, z = 0.108 + (i % 2) * 0.04;
          const p = onion.position.set(x, 0.125, z);
          if (drop === 1) return;
          paper.worldToLocal(share.localToWorld(p)).lerp(palm, lift);
          p.x += (x - p.x) * drop;
          p.z += (z - p.z) * drop;
          p.y += (0.125 - p.y) * drop + Math.sin(drop * Math.PI) * 0.13;
        });
      } else {
        chin(0); glance(0);
      }
    },
    dispose() {
      for (const meal of [paper, share]) if (meal) { meal.removeFromParent(); release(meal); }
      left(); right();
    },
  });
}
