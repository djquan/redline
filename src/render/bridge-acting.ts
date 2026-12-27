import * as THREE from 'three';
import type { Actor } from './actor';
import { release } from './assets';
import { e, frame, turn, type Performance, type Performer } from './performance';
import { swatch } from './wardrobe';

type Cast = ReadonlyMap<string, Performer>;
const { smoothstep } = THREE.MathUtils;

/** The fight can finish anywhere on the bridge. Clear the close-up, then
 * give everyone back their exact equipment, position and selection rings. */
function closeUp(cast: Cast, actors: Actor[], performance: Performance): Performance {
  const hidden: THREE.Object3D[] = [];
  const hide = (o: THREE.Object3D) => {
    if (o.visible) { o.visible = false; hidden.push(o); }
  };
  for (const { actor, ring } of cast.values()) {
    hide(ring);
    if (!actors.includes(actor)) {
      hide(actor.root);
      continue;
    }
    if (actor === cast.get('extra-0')?.actor) continue;
    for (const hand of ['main', 'off'] as const) {
      for (const item of actor.grip(hand)?.children ?? []) if (item.userData.gear) hide(item);
    }
  }
  return { ...performance, dispose() {
    performance.dispose();
    for (const item of hidden) item.visible = true;
  } };
}

function weddingSprig() {
  const { panel, finish } = swatch('wedding-sprig');
  panel('#245749', 0.026, 0.22, 0.034, 0.14, -0.016, 0.319, -0.24);
  for (const side of [-1, 1]) {
    panel('#488453', 0.055, 0.13, 0.033, 0.14 + 0.036 * side, -0.025, 0.33, side * -0.71);
    panel('#a1b1fa', 0.06, 0.15, 0.046, 0.16, 0.075, 0.338, side * 0.78);
  }
  panel('#ffbb48', 0.053, 0.053, 0.052, 0.16, 0.075, 0.36);
  return finish();
}

export function underGate(push: boolean, at: THREE.Vector3, cast: Cast, player: Actor, boy: Actor, set: THREE.Object3D): Performance {
  const flower = weddingSprig();
  boy.root.getObjectByName('chest')!.add(flower);
  const lamp = new THREE.PointLight('#ffcc95', 6.3, 5.6, 1.7);
  lamp.position.set(9.41, 2.44, 14.82);
  set.add(lamp);
  // The shoulder-to-palm offset scales with the player's ancestry.
  const scale = player.look.scale;
  const reset = player.takeMark(8.54 + 0.65 * scale, 12.68 - 0.32 * scale, -0.31, {
    'head.quaternion': e(-0.01, -0.16),
    'spine.quaternion': e(0.23),
  });
  const hand = turn(player, 'upperarmr', e(1.97, 0, 0.87), e(1.61, 0, 0.52));
  const elbow = turn(player, 'lowerarmr', e(0.1, 0, -0.32), e(0, 0, -0.02));
  const start = 8.42, end = 3.72;
  let leave = boy.takeMark(start, 13, 0.11, { 'head.quaternion': e(-0.16, 0.91) });
  let t = 0, running = false, through = false;
  at.set(push ? 6.39 : 8.84, push ? 1.27 : 1.12, push ? 13.17 : 12.69);
  return closeUp(cast, [player, boy], {
    nameSide: 'above',
    framing: push ? frame(8.8, 6) : frame(3.8, 3.44),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      if (!push) { hand(0); elbow(0); return; }
      const nudge = smoothstep(t, 0.01, 0.38);
      const follow = nudge - smoothstep(t, 0.51, 1.49);
      hand(follow); elbow(follow);
      if (through) return;
      if (t >= 1.52) {
        leave();
        leave = boy.takeMark(end, 13, -1.55, { 'spine.quaternion': e(0.36) });
        through = true;
      } else if (t >= 0.23) {
        if (!running) {
          leave();
          leave = boy.takeMark(start, 13, -1.55, {}, 'Running_A');
          running = true;
        }
        boy.root.position.x = THREE.MathUtils.lerp(start, end, (t - 0.23) / 1.29);
      }
    },
    dispose() {
      leave(); reset();
      lamp.removeFromParent();
      flower.removeFromParent();
      release(flower);
    },
  });
}

/** One end stays knotted round Hessa. Wren won't let go of the other. */
function holdScarf(wife: Actor, child: Actor, set: THREE.Object3D) {
  const wool = '#dd2237', edge = '#ffb77e';
  const tip = swatch('scarf-end');
  tip.panel(wool, 0.18, 0.35, 0.054, 0, -0.15, 0);
  for (const y of [-0.22, -0.27]) tip.panel(edge, 0.18, 0.024, 0.06, 0, y, 0);
  for (let i = -2; i <= 2; i++) tip.panel(wool, 0.023, 0.07, 0.04, i * 0.037, -0.35, 0);
  const end = tip.finish();
  end.rotation.y = 0.48;
  const strip = swatch('held-scarf');
  strip.panel(wool, 1, 0.17, 0.052, 0.5, 0, 0);
  const span = strip.finish();
  set.add(end, span);
  const scarf = wife.root.getObjectByName('red-scarf')!, hand = child.root.getObjectByName('handr')!;
  const axis = new THREE.Vector3(1, 0, 0), delta = new THREE.Vector3();
  return {
    tick() {
      hand.getWorldPosition(end.position);
      scarf.localToWorld(span.position.set(0.22, 0.15, 0.36));
      delta.subVectors(end.position, span.position);
      span.scale.x = delta.length();
      span.quaternion.setFromUnitVectors(axis, delta.normalize());
    },
    dispose() {
      for (const piece of [end, span]) { piece.removeFromParent(); release(piece); }
    },
  };
}

export function stillUp(at: THREE.Vector3, cast: Cast, captain: Actor) {
  at.copy(captain.root.position);
  at.y = 1.09;
  return closeUp(cast, [captain], { framing: frame(4.42, 3.76), tick() {}, dispose() {} });
}

type Goodbye = 'find-wren' | 'hess' | 'bran' | 'take-stock' | 'last-touch' | 'shout' | 'the-order' | 'shout-lass' | 'drop-it';

export function goodbye(shot: Goodbye, at: THREE.Vector3, cast: Cast, set: THREE.Object3D): Performance | undefined {
  const wife = cast.get('hessa')?.actor, child = cast.get('wren')?.actor;
  if (!wife || !child) return;
  const alone = shot === 'find-wren';
  const order = shot === 'shout' || shot === 'the-order' || shot === 'shout-lass' || shot === 'drop-it';
  const smith = alone ? undefined : cast.get('brannoch')?.actor;
  const captain = !alone && (!smith || order) ? cast.get('maren')?.actor : undefined;
  const actors = [wife, child], resets: Array<() => void> = [];
  const touch = shot === 'last-touch';
  if (smith) {
    actors.push(smith);
    resets.push(smith.takeMark(17.01, 13.33, 1.43, {}));
  }
  if (captain) {
    actors.push(captain);
    resets.push(captain.takeMark(smith ? 15.91 : 16.88, smith ? 14.58 : 13.83, shot === 'drop-it' ? -1.37 : 1.48, shot === 'drop-it' ? {
      'upperarml.quaternion': e(1.02, 0, -0.33),
      'lowerarml.quaternion': e(-0.05, 0, 1.07),
    } : {}));
  }
  resets.push(wife.takeMark(17.81, 12.98, 0.07, {}));
  resets.push(child.takeMark(18.82, 12.68, -0.68, {
    'head.quaternion': e(-0.42, -0.31),
    'lowerarmr.quaternion': e(0.18, 0, -0.29),
  }));
  const scarf = holdScarf(wife, child, set);
  const reach = turn(wife, 'upperarmr', e(2.76, 0, 0.63), e(0.82, 0.08, 0.65));
  const palm = turn(wife, 'lowerarmr', e(0.1, 0, -0.15), e(0.06, 0, -0.06));
  const look = turn(wife, 'head', e(0.02, -0.38), alone ? e(0.36, 0.98, -0.11) : e(-0.17, 1.28));
  const bend = turn(wife, 'spine', e(0), e(0.2, 0.36, -0.16));
  const liftHand = turn(child, 'upperarmr', e(2.57, 0, 0.45), e(1.48, 0, 0.72));
  const turnBack = smith && turn(smith, 'head', e(-0.06, 0.37), touch ? e(0.08, 0.14, 0.12) : e(-0.16, -1.03, 0.02));
  const shoulders = smith && turn(smith, 'spine', e(0), e(0, -0.98));
  const call = captain && turn(captain, 'head', e(0.12, 0.61), e(-0.25, -0.37));
  const lamp = new THREE.PointLight('#ffd297', 4.6, 5.7, 1.7);
  lamp.position.set(18.61, 2.58, 15.36);
  set.add(lamp);
  at.set(alone ? 18.28 : order ? 17.33 : 17.96, 1.07, alone ? 12.77 : order ? 13.48 : 12.96);
  let t = 0;
  return closeUp(cast, actors, {
    nameSide: 'above',
    framing: alone ? frame(3.42, 3.08) : order ? frame(5.95, 3.55) : frame(4.45, 3.24),
    tick(dt, still) {
      t = still ? 3 : t + dt;
      const lift = touch ? smoothstep(t, 0.13, 1.12) : 0;
      reach(lift); palm(lift);
      const glance = smoothstep(t, 0.35, 0.95);
      look(alone ? glance : shot === 'take-stock' ? glance - smoothstep(t, 1.38, 2.21) : 0);
      bend(alone ? glance : 0);
      liftHand(alone ? smoothstep(t, 0.08, 0.81) : 1);
      if (turnBack && shoulders) {
        const towardMaren = shot === 'the-order' ? smoothstep(t, 0.25, 1.1) : Number(shot === 'shout-lass' || shot === 'drop-it');
        turnBack(touch ? smoothstep(t, 0.92, 1.92) : towardMaren);
        shoulders(towardMaren);
      }
      if (call) call(shot === 'drop-it' ? 1 : 0);
      scarf.tick();
    },
    dispose() {
      lamp.removeFromParent();
      scarf.dispose();
      for (const reset of resets) reset();
    },
  });
}
