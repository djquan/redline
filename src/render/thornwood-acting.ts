import * as THREE from 'three';
import { shutEyes, type Actor } from './actor';
import { release } from './assets';
import { swatch } from './wardrobe';
import { closeUp, e, frame, turn, type Performance, type Performer } from './performance';

const { smoothstep } = THREE.MathUtils;

function greeting(fizz: Actor, angle: number) {
  const leave = fizz.takeMark(28.79, 19.21, angle, {
    'upperarml.quaternion': e(2.49, 0.08, -0.68),
    'lowerarml.quaternion': e(0.1, 0.21, 0.66),
  });
  const light = new THREE.PointLight('#ffcf98', 4.6, 5.2, 1.7);
  light.position.set(1.29, 2.18, 1.84);
  fizz.root.add(light);
  return {
    salute: turn(fizz, 'upperarmr', e(0.68, 0.09, 1.53), e(2.16, 0.02, 0.89)),
    elbow: turn(fizz, 'lowerarmr', e(0.16, 0.05, -1.16), e(0.05, 0.12, -0.46)),
    dispose() { light.removeFromParent(); leave(); },
  };
}

/** Fizzwick breaks off mid-greeting. Pip, a beat too late, finds something
 * interesting on his boot and puts out a hand to keep his balance. */
function sole(at: THREE.Vector3, pip: Actor, fizz: Actor): Performance {
  at.set(28.1, 1.01, 19.9);
  const thief = pip.takeMark(27.41, 20.59, 1.29, {
    'upperarml.quaternion': e(2.29, 0.07, -0.96),
    'lowerarml.quaternion': e(0.02, -0.21, 0.73),
  });
  const singer = greeting(fizz, 0.21);
  const notice = turn(fizz, 'head', e(-0.18, 0.33), e(-0.1, -0.62, 0.14));
  const lookAway = turn(pip, 'head', e(-0.23, 0.68), e(0.4, -0.14, -0.09));
  const steady = turn(pip, 'upperarmr', e(2.52, -0.08, 0.52), e(1.49, 0.21, 1.32));
  const tilt = turn(pip, 'spine', e(0), e(-0.055, 0.03, 0.13));
  const leg = pip.root.getObjectByName('upperlegl')!;
  const rest = leg.quaternion.clone();
  const raised = rest.clone().premultiply(new THREE.Quaternion().setFromEuler(e(-1.73, 0.02, 0.18)));
  let t = 0;
  return {
    framing: frame(4.44, 2.75),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      notice(smoothstep(t, 0.06, 0.46));
      singer.salute(smoothstep(t, 0.46, 1.57));
      singer.elbow(smoothstep(t, 0.68, 1.51));
      lookAway(smoothstep(t, 0.51, 0.87));
      tilt(smoothstep(t, 0.7, 1.11));
      steady(smoothstep(t, 0.85, 1.27));
      leg.quaternion.slerpQuaternions(rest, raised, smoothstep(t, 0.73, 1.27));
    },
    dispose() { thief(); singer.dispose(); },
  };
}

function bootBell(id: string) {
  const { panel, round, cord, finish } = swatch('boot-bell-' + id);
  const gold = '#ffca5f', dark = '#80381e';
  cord(id === 'Dreg' ? '#a03b24' : '#24a698', 0.016, [[-0.045, 0.06, 0], [-0.022, 0.15, 0.011], [0.031, 0.162, 0], [0.041, 0.054, 0]]);
  round(gold, 0.041, 0.061, 0.035, 0, 0.055, 0);
  round('#e79626', 0.061, 0.085, 0.093, 0, 0, 0);
  round(gold, 0.089, 0.105, 0.035, 0, -0.047, 0);
  round(dark, 0.097, 0.094, 0.013, 0, -0.072, 0);
  round(gold, 0.027, 0.023, 0.048, 0, -0.084, 0);
  panel('#fff5b3', 0.021, 0.052, 0.014, -0.024, 0.004, 0.07, -0.16);
  return finish();
}

type Cousin = { name: string; actor: Actor };

function collect(at: THREE.Vector3, fizz: Actor, cousins: Cousin[], promise: boolean): Performance {
  const both = cousins.length > 1;
  const shift = both ? 0 : 0.468;
  at.set(29.24 - shift, 0.69, 19.24 + shift);
  const reset = fizz.takeMark(29, 19, Math.PI / 4, {
    'spine.quaternion': e(0.22),
  });
  fizz.root.position.y = -0.119;
  const knees = ['lowerlegl', 'lowerlegr'].map(name => {
    const joint = fizz.root.getObjectByName(name)!;
    const bent = joint.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(e(1.11)));
    return () => joint.quaternion.copy(bent);
  });
  const bells = cousins.map(({ name, actor }, i) => {
    const d = i === 1 ? 1 : -1;
    const feet = actor.root.position;
    feet.set(29.31 + d * 0.247, 0, 19.31 - d * 0.247);
    actor.face(feet.x - d, feet.z + d, true);
    const eyes = shutEyes(actor);
    const foot = actor.root.getObjectByName('footl')!;
    const hand = fizz.root.getObjectByName(i ? 'handl' : 'handr')!;
    const bell = bootBell(name);
    fizz.root.add(bell);
    bell.rotation.y = Math.PI / 4;
    bell.scale.setScalar(0.81);
    const start = foot.getWorldPosition(new THREE.Vector3());
    start.y += 0.119;
    const end = new THREE.Vector3(), offset = new THREE.Vector3(0.084 + d * 0.042, -0.026, 0.084 - d * 0.042);
    return {
      lift(t: number) {
        hand.getWorldPosition(end).add(offset);
        bell.position.lerpVectors(start, end, t).sub(fizz.root.position);
        bell.rotation.z = (1 - t) * d * 0.44;
      },
      dispose() { eyes?.(); bell.removeFromParent(); release(bell); },
    };
  });
  const head = turn(fizz, 'head', e(0.46, -0.41), e(0.075, -0.04));
  const up = turn(fizz, 'head', e(0.075, -0.04), e(-0.49, -0.18));
  const right = turn(fizz, 'upperarmr', e(2.57, -0.23, 0.87), e(1.63, -0.1, 0.3));
  const left = turn(fizz, 'upperarml', e(2.57, 0.23, -0.87), e(1.63, 0.1, -0.3));
  const curlR = turn(fizz, 'lowerarmr', e(0.02, 0, -0.18), e(0.38, 0, -1.2));
  const curlL = turn(fizz, 'lowerarml', e(0.02, 0, 0.18), e(0.29, 0, 1.1));
  let t = 0;
  return {
    framing: frame(both ? 4.65 : 3.63, 2.53),
    nameSide: promise ? 'right' as const : undefined,
    tick(dt, still) {
      t = still ? 4 : t + dt;
      const time = promise ? 4 : t;
      for (const kneel of knees) kneel();
      const first = smoothstep(time, 0.47, 1.51), second = smoothstep(time, 0.76, 1.81);
      right(first); curlR(first);
      left(second); curlL(second);
      bells[0]!.lift(smoothstep(time, 0.34, 0.72));
      bells[1]?.lift(smoothstep(time, 0.63, 1.04));
      if (promise) up(smoothstep(t, 0.15, 1.53));
      else head(smoothstep(t, 0.47, 1.44));
    },
    dispose() {
      for (const bell of bells) bell.dispose();
      reset();
    },
  };
}

export function thornwoodShot(shot: 'verses' | 'sole' | 'bells' | 'promise', at: THREE.Vector3, cast: ReadonlyMap<string, Performer>): Performance | undefined {
  const fizz = cast.get('fizzwick')?.actor;
  if (!fizz) return;
  if (shot === 'verses') {
    // Finish the bow in the pose Pip interrupts in the next shot.
    const singer = greeting(fizz, 0.66);
    const bow = turn(fizz, 'spine', e(0), e(0.55, 0, -0.16));
    const head = turn(fizz, 'head', e(0.25, -0.21), e(-0.18, 0.33));
    at.set(28.79, 0.94, 19.21);
    let t = 0;
    return closeUp(cast, [fizz], {
      framing: frame(3.65, 2.76), nameSide: 'right',
      tick(dt, still) {
        t = still ? 2 : t + dt;
        const rise = smoothstep(t, 0.41, 0.98);
        bow(smoothstep(t, 0, 0.35) * (1 - rise));
        head(rise);
        singer.salute(1 - rise);
        singer.elbow(1 - rise);
      },
      dispose: singer.dispose,
    });
  }
  const pip = cast.get('pip')?.actor;
  const cousins = lostCousins(cast);
  const act = shot === 'sole' ? pip && sole(at, pip, fizz)
    : cousins.length ? collect(at, fizz, cousins, shot === 'promise') : undefined;
  if (!act) return;
  // Either companion can already be armed when returning via Continue.
  const hidden: THREE.Object3D[] = [];
  for (const { actor, ring } of cast.values()) {
    if (ring.visible) hidden.push(ring);
    if (actor === fizz || (shot === 'sole' && actor === pip)) {
      actor.root.traverseVisible(part => { if (part.userData.gear) hidden.push(part); });
    } else if (actor.root.visible && !cousins.some(c => c.actor === actor)) hidden.push(actor.root);
  }
  for (const part of hidden) part.visible = false;
  return { ...act, dispose() {
    act.dispose();
    for (const part of hidden) part.visible = true;
  } };
}

function lostCousins(cast: ReadonlyMap<string, Performer>): Cousin[] {
  return ['Dreg', 'Nettle'].flatMap(name => {
    const actor = cast.get('extra-' + name)?.actor;
    return actor ? [{ name, actor }] : [];
  });
}

/** The same cords and brass bells he took from their boots at Thornwood.
 * Spare a cousin and their half of the answer stays silent. */
export function bellAnswer(answer: boolean, at: THREE.Vector3, cast: ReadonlyMap<string, Performer>): Performance | undefined {
  const cousins = lostCousins(cast), fizz = cast.get('fizzwick')?.actor;
  if (!cousins.length || (answer && !fizz)) return;
  const actors = cousins.map(c => c.actor);
  const reset = cousins.map(({ actor }, i) => actor.takeMark(22.83 + 1.17 * i, 8.83 - 0.37 * i, i ? -0.29 : 0.07, {
    'head.quaternion': e(answer ? 0.18 : -0.11, fizz ? -0.31 : 0.67),
  }));
  if (fizz) {
    actors.push(fizz);
    reset.push(fizz.takeMark(21.84, 9.75, 1.54, { 'head.quaternion': e(0.02, 0.31) }));
  }
  const both = cousins.length > 1;
  at.set(22.85 + (both ? 0.36 : 0) - (fizz ? 0.55 : 0), 0.83, fizz ? 9.14 : 8.63);
  const ring = fizz && answer ? turn(fizz, 'upperarml', e(2.45, 0, -0.79), e(1.23, 0, -0.59)) : undefined;
  const bells = fizz && answer ? cousins.map(({ actor, name }, i) => {
    const bell = bootBell(name), hand = fizz.root.getObjectByName('handl')!;
    fizz.root.add(bell);
    const dx = both ? (i ? 0.074 : -0.074) : 0;
    const offset = new THREE.Vector3(0.12 + dx, -0.079, 0.1 - dx);
    const stamp = turn(actor, 'upperarmr', e(2.69, 0, 0.59), e(1.87, 0, 0.86));
    const knee = turn(actor, 'upperlegr', e(3, 0, 0.07), e(1.98, 0, 0.15));
    const foot = turn(actor, 'lowerlegr', e(0.64), e(1.51));
    return {
      tick(t: number, still: boolean) {
        const time = t - 0.48 - i * 0.11;
        const beat = still ? 0.81 : time > 0 && time < 0.88 ? Math.sin(Math.PI * time / 0.44) ** 2 : 0;
        knee(beat); foot(beat); stamp(beat);
        hand.getWorldPosition(bell.position).add(offset).sub(fizz.root.position);
        bell.rotation.z = 0.44 * beat * (i ? -1 : 1);
      },
      dispose() { bell.removeFromParent(); release(bell); },
    };
  }) : [];
  let t = 0;
  return closeUp(cast, actors, {
    nameSide: 'above', framing: frame(actors.length === 3 ? 4.33 : 3.35, 2.71),
    tick(dt, still) {
      t = still ? 2 : t + dt;
      ring?.(smoothstep(t, 0.06, 0.48));
      for (const bell of bells) bell.tick(t, still);
    },
    dispose() {
      for (const bell of bells) bell.dispose();
      for (const leave of reset) leave();
    },
  });
}
