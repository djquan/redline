import * as THREE from 'three';
import { release } from './assets';
import { printedFace } from './closeup';
import { marks } from './height-marks';
import { sneaker } from './last-car';
import { closeUp, e, frame, turn, type Performer } from './performance';
import { anchovy } from './plover';

const { smoothstep } = THREE.MathUtils;
type Cast = ReadonlyMap<string, Performer>;

function passengerRoll(reversed: boolean) {
  const names = ['CAR THREE', 'Flowers, May', 'Tran, Bao', 'Ward, Nellie'];
  const roll = printedFace(reversed ? 'reversed-roll' : 'clock-roll', new THREE.PlaneGeometry(1.04, 0.327), 512, 144 * names.length, g => {
    g.fillStyle = '#fff2ce';
    g.fillRect(0, 0, 512, 144 * names.length);
    g.textAlign = 'center';
    g.font = 'bold 96px sans-serif';
    names.forEach((name, i) => {
      g.fillStyle = i === 0 ? '#a4270b' : '#221b27';
      g.fillText(name, 256, 144 * i + 105, 480);
    });
  });
  const map = roll.material.map!;
  map.repeat.y = 1 / names.length;
  const advance = (time: number, still: boolean) => {
    const line = still ? 1 : smoothstep(time, 0.44, 0.91) + smoothstep(time, 2.36, 2.94) + smoothstep(time, 3.84, 4.42);
    const row = reversed && !still ? names.length - 1 - line : line;
    map.offset.y = (names.length - 1 - row) / names.length;
  };
  return { roll, advance };
}

export function kitchenClue(shot: 'height-rubbing' | 'cat-shoes' | 'clock-roll' | 'reversed-roll', at: THREE.Vector3, cast: Cast, set: THREE.Object3D) {
  let t = 0;
  if (shot === 'clock-roll' || shot === 'reversed-roll') {
    const school = shot === 'reversed-roll';
    const { roll, advance } = passengerRoll(school);
    if (school) {
      roll.position.set(29, 2.5, 1.44);
      at.set(29, 3.02, 1.35);
    } else {
      roll.position.set(26, 3.015, 0.432);
      at.set(26, 3.31, 0.32);
    }
    set.add(roll);
    return closeUp(cast, [], {
      framing: school ? frame(2.18, 3.07) : frame(2.15, 2.13),
      tick(dt, still) { t += dt; advance(t, still); },
      dispose() { roll.removeFromParent(); release(roll); },
    });
  }
  if (shot === 'height-rubbing') {
    const sheet = marks('height-rubbing');
    sheet.scale.set(1.22, 0.68, 1);
    sheet.position.set(0.245, 0, 19.84);
    sheet.rotation.y = Math.PI / 2;
    set.add(sheet);
    at.set(0.33, 1.22, 19.54);
    return closeUp(cast, [], {
      framing: frame(2.24, 2.58),
      tick(dt, still) {
        t = still ? 2 : t + dt;
        const gap = 1 - smoothstep(t, 0.14, 0.96);
        sheet.position.y = -0.34 * gap;
        sheet.position.x = 0.245 + 0.21 * gap;
        sheet.rotation.z = 0.075 * gap;
      },
      dispose() { sheet.removeFromParent(); release(sheet); },
    });
  }
  const ada = cast.get('extra-ada')?.actor;
  if (!ada) return;
  const reset = ada.takeMark(0.96, 18.39, 0.44, {});
  const gaze = turn(ada, 'head', e(-0.18, 0.47), e(-0.38, -0.22, -0.09));
  const cat = anchovy(), shoes = new THREE.Group();
  cat.position.set(0.61, 0.01, 19.51);
  cat.scale.setScalar(0.58);
  shoes.name = 'adas-shoes';
  for (const side of [-1, 1]) {
    const shoe = sneaker('sneaker', ada.look.accent);
    shoe.position.set(1.56, 0.139, 18.96 + 0.19 * side);
    shoe.rotation.y = 1.67 - 0.24 * side;
    shoe.scale.setScalar(0.77);
    shoes.add(shoe);
  }
  set.add(cat, shoes);
  at.set(1.05, 0.78, 19.07);
  return closeUp(cast, [ada], {
    framing: frame(3.22, 2.85), nameSide: 'above',
    tick(dt, still) {
      t = still ? 2 : t + dt;
      gaze(smoothstep(t, 0.21, 0.97));
      cat.rotation.y = 1.64 - smoothstep(t, 0.48, 1.05);
    },
    dispose() {
      for (const item of [cat, shoes]) { item.removeFromParent(); release(item); }
      reset();
    },
  });
}
