import * as THREE from 'three';
import type { Mate } from '../story/companions';
import { release } from './assets';
import { closeUp, e, frame, turn, type Performer } from './performance';
import { swatch } from './wardrobe';

/** The camera sees the card's back. The passenger sees the people. */
export function receivePhoto(mate: Mate, at: THREE.Vector3, cast: ReadonlyMap<string, Performer>) {
  const actor = cast.get('extra-late-' + mate)?.actor;
  const hand = actor?.grip('main');
  if (!actor || !hand) return;
  const leave = actor.takeMark(30.5, 8.97, 0.93, {
    'upperarmr.quaternion': e(1.66, 0.06, 0.47),
    'lowerarmr.quaternion': e(-0.17, 0, -0.64),
  });
  const { panel, finish } = swatch('second-print');
  panel('#fae4bb', 0.67, 0.59, 0.024, 0, 0, 0);
  for (const y of [-0.23, 0.25]) panel('#352b40', 0.67, y < 0 ? 0.043 : 0.02, 0.009, 0, y, 0.014);
  const card = finish();
  card.position.copy(hand.getWorldPosition(new THREE.Vector3()));
  card.rotation.set(-0.29, 0.8, -0.12, 'YXZ');
  card.scale.setScalar(0.76);
  card.translateX(-0.15); card.translateY(-0.07);
  hand.attach(card);
  const look = turn(actor, 'head', e(0.57, -0.22), e(-0.12, -0.11, 0.09));
  at.set(30.5, actor.height * 0.52, 8.97);
  let time = 0;
  return closeUp(cast, [actor], {
    framing: frame(3.34, Math.max(3, actor.height + (mate === 'ilyrene' ? 2 : 1.23))),
    nameSide: 'right',
    tick(dt, still) {
      time += dt;
      look(still ? 1 : THREE.MathUtils.smoothstep(time, 0.69, 1.67));
    },
    dispose() { card.removeFromParent(); release(card); leave(); },
  });
}
