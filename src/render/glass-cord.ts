import * as THREE from 'three';
import { release } from './assets';
import { closeUp, e, frame, type Performer } from './performance';
import { box, cyl, glow, mat } from './solids';
import { swatch } from './wardrobe';

function plug() {
  const g = new THREE.Group(), gold = mat('#e5a543'), white = mat('#faf2da'), red = mat('#b12241');
  cyl(g, 0.073, 0.077, 0.52, 0, -0.325, 0, white);
  for (const y of [-0.13, -0.07, 0.12]) cyl(g, 0.081, 0.081, 0.04, 0, y, 0, red);
  cyl(g, 0.088, 0.088, 0.06, 0, 0.17, 0, gold);
  cyl(g, 0.032, 0.036, 0.24, 0, 0.23, 0, gold);
  cyl(g, 0.041, 0.041, 0.044, 0, 0.4, 0, red);
  cyl(g, 0.019, 0.054, 0.058, 0, 0.46, 0, gold);
  return g;
}

export function looseWire(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, hero: string) {
  const rider = cast.get(hero)?.actor, hand = rider?.grip('main');
  if (!rider || !hand) return;
  const reset = rider.takeMark(8.6, 11.98, 1.43, {
    'upperarmr.quaternion': e(1.78, 0.06, 0.83),
    'lowerarmr.quaternion': e(-0.43, -0.12, 0.39),
    'head.quaternion': e(0.22, -0.38, -0.18),
  });
  const tip = plug(), loop = swatch('loop'), rings = new THREE.Group(), gold = glow('#ffb44f', 1.2);
  tip.name = 'ringing-plug';
  loop.cord('#fffde1', 0.032, [[0,-0.12,0],[0,-0.45,0],[-0.32,-0.89,0],[-0.63,-0.78,0],
    [-0.64,-0.61,0],[-0.46,-0.48,0],[-0.25,-0.52,0],[-0.02,-0.84,0],[0.24,-0.89,-0.14],[0.43,-0.39,-0.34]]);
  for (const side of [-1, 1]) for (const y of [-1, 0, 1]) {
    box(rings, 0.114, 0.035, 0.042, side * (y ? 0.225 : 0.277), 0.407 + y * 0.147, 0, gold).rotation.z = side * y * 0.71;
  }
  tip.add(loop.finish(), rings);
  rider.root.add(tip);
  at.set(8.89, 1.14, 12.4);
  let time = 0;
  return closeUp(cast, [rider], {
    framing: frame(3.62, 3.35),
    tick(dt, still) {
      time += dt;
      const bell = still ? 0 : Math.max(0, Math.sin(time * 4));
      tip.rotation.set(0, 0.78, 0.15 + 0.075 * bell * Math.sin(time * 38), 'YXZ');
      rings.scale.setScalar(1 + 0.13 * bell);
      rider.root.worldToLocal(hand.getWorldPosition(tip.position));
    },
    dispose() { tip.removeFromParent(); release(tip); reset(); },
  });
}

/** The white wire from Farragut North stays plugged in beside the black receiver cord. */
export function glassCord() {
  const wire = swatch('glass-cord');
  wire.cord('#fffce4', 0.045, [[0.61,1.3,0.62],[0.66,1.24,0.72],[0.87,0.36,0.74],[1.28,0.054,0.93],
    [1.69,0.054,1.17],[1.94,0.054,1.21],[2.29,0.054,1.05],[2.45,0.054,0.78],[2.39,0.054,0.49],
    [2.17,0.054,0.34],[1.97,0.054,0.34],[1.75,0.052,0.49],[1.68,0.052,0.72],[1.8,0.123,0.95],
    [2.06,0.153,1.07],[2.35,0.143,1.11],[2.54,0.051,1.03],[2.83,0.051,0.75]]);
  wire.cord('#fffce4', 0.045, [[2.83,0.051,0.75],[3.59,0.052,-0.42],[4.45,0.048,-3.15],[4.62,0.044,-11.1]]);
  const g = wire.finish(), tip = plug();
  g.position.set(5, 0, 11);
  tip.name = 'market-jack';
  tip.rotation.x = -Math.PI / 2;
  tip.position.set(0.61, 1.3, 0.31);
  g.add(tip);
  const sleeve = cyl(g, 0.045, 0.045, 1, 0.61, 0.8, 0.62, mat('#fffce4'));
  sleeve.name = 'jack-lead';
  sleeve.scale.y = 0.04;
  sleeve.rotation.x = Math.PI / 2;
  cyl(g, 0.114, 0.114, 0.052, 0.61, 1.274, 0.09, glow('#ffc75a', 0.76)).rotation.x = Math.PI / 2;
  return g;
}
