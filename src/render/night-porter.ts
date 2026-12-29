import * as THREE from 'three';
import { release } from './assets';
import { closeUp, e, frame, reachWith, turn, type Performer } from './performance';
import { swatch } from './wardrobe';

export function windowAnswer(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, radio: boolean) {
  const em = cast.get('extra-em')?.actor;
  const scarf = em?.root.getObjectByName('red-scarf');
  if (!em || !scarf) return;
  const spot = swatch('wet-scarf');
  if (!radio) {
    spot.oval('#821131', 0.109, 0.096, 0.029, 0.217, 0.23, 0.463);
    spot.oval('#94132e', 0.069, 0.081, 0.029, 0.158, 0.173, 0.466);
    spot.oval('#94132e', 0.027, 0.039, 0.027, 0.267, 0.092, 0.473);
  }
  const wet = radio ? undefined : spot.finish();
  if (wet) scarf.add(wet);
  const reset = em.takeMark(5.12, 13.48, radio ? 0.93 : 0.31, {});
  const left = reachWith(em, 'l', new THREE.Vector3(1, -0.93, -1));
  const right = reachWith(em, 'r', new THREE.Vector3(-1, -0.93, 1));
  const point = new THREE.Vector3();
  const nod = turn(em, 'head', e(-0.42, -0.32, -0.09), e(0.12, 0.09, 0.12));
  at.set(5.12, em.height * 0.63, 13.48);
  let t = 0;
  return closeUp(cast, [em], {
    framing: radio ? frame(3.99, 3.67) : frame(3.4, 2.94),
    tick(dt, still) {
      t += dt;
      const rise = still ? 1 : THREE.MathUtils.smoothstep(t, 0.41, 0.83);
      if (radio) {
        const shake = still ? 0 : Math.sin(t * 18) * Math.max(0, Math.min(0.16, 1.91 - t));
        nod(0.32 + rise * (0.55 + shake));
        const y = (0.78 + 0.56 * rise) * em.look.scale;
        const reach = 0.32 + 0.15 * rise, span = 0.44 - rise * 0.35;
        left(point.set(5.12 + reach + span, y, 13.48 + reach - span));
        right(point.set(5.12 + reach - span, y, 13.48 + reach + span));
      } else {
        nod(1 - 0.44 * rise);
      }
    },
    dispose() {
      if (wet) { wet.removeFromParent(); release(wet); }
      reset();
    },
  });
}
