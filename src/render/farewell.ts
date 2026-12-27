import * as THREE from 'three';
import { goodbye, type PassengerShot } from './seatmates';
import { reunion, type Reunion } from './lost-property';
import { e, frame, turn, type Performance, type Performer } from './performance';

export type GateBeat = 'cap' | 'ray' | Reunion | PassengerShot;

/** The cap stays on the same reader through the cut to the departing train.
 * Borrow the named rider for the placement, even if they fought down the platform. */
export function atGate(beat: GateBeat, at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, cap: THREE.Object3D, id?: string): Performance {
  const actor = id ? cast.get(id)?.actor : undefined;
  const gate = cap.parent!, mark = gate.getWorldPosition(new THREE.Vector3());
  const partner = typeof beat === 'object' ? beat.with : beat === 'family' ? 'electrician' : undefined;
  const companion = partner ? cast.get(partner)?.actor : undefined;
  const hidden: THREE.Object3D[] = [];
  for (const { actor: other } of cast.values()) {
    if (other !== actor && other !== companion && other.root.visible) hidden.push(other.root);
  }
  if (actor) for (const hand of ['main', 'off'] as const) {
    for (const gear of actor.grip(hand)?.children ?? []) if (gear.userData.gear && gear.visible) hidden.push(gear);
  }
  for (const o of hidden) o.visible = false;

  const restore = () => { for (const o of hidden) o.visible = true; };
  if (actor && beat !== 'cap' && beat !== 'ray') {
    const shot = typeof beat === 'object' ? goodbye(beat, at, actor, companion) : reunion(beat, at, mark, actor, companion);
    return { ...shot, dispose() { shot.dispose(); restore(); } };
  }

  const placing = beat === 'cap';
  const reset = actor?.takeMark(mark.x - 1.31, mark.z + 1.05, placing ? 1.56 : 1.06, {
    'lowerarml.quaternion': e(0.16, 0, 0.22),
  });
  const look = actor && turn(actor, 'head', e(0.1, 0.17), placing ? e(-0.24, -0.09) : e(-0.47, -0.27, 0.09));
  const reach = placing && actor && turn(actor, 'upperarml', e(0.74, 0, -0.47), e(1.94, 0, -0.46));
  const landing = cap.position.clone(), grip = actor?.grip('off');
  const hand = new THREE.Vector3();
  at.copy(mark).add(actor ? new THREE.Vector3(-0.55, 1.52, 0.78) : new THREE.Vector3(0, 1.25, 0));
  let time = 0;
  const portrait = frame(4.64, 4.86), landscape = frame(4.64, placing ? 3.95 : 5.02);
  return {
    framing(w, h) { return w > 1.9 * h ? landscape(w, h) : portrait(w, h); },
    tick(dt, still) {
      time = still ? 2 : time + dt;
      look?.(THREE.MathUtils.smoothstep(time, 0.38, 1.18));
      if (reach && grip) {
        reach(THREE.MathUtils.smoothstep(time, 0.55, 1.27));
        if (time < 0.65) {
          gate.worldToLocal(grip.getWorldPosition(hand));
          hand.y -= 0.55;
          hand.x -= 0.21;
          hand.z += 0.25;
          cap.position.lerpVectors(hand, landing, THREE.MathUtils.smoothstep(time, 0.1, 0.64));
        } else cap.position.copy(landing);
      }
    },
    dispose() {
      cap.position.copy(landing);
      reset?.();
      restore();
    },
  };
}
