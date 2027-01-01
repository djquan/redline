import { type Degree, signed } from './core';
import { type Creature, alive } from './creature';
import type { Encounter, Flow } from './encounter';

const NOISE_DC = 15;

export const sleeping = (c: Creature) => alive(c) && c.effects.some(f => f.id === 'asleep');

function deepTurns(c: Creature) {
  return Math.max(0, ...c.effects.map(f => f.id === 'asleep' && f.note === 'deep' ? f.expires!.turns : 0));
}

export function sleepStatus(c: Creature) {
  const turns = deepTurns(c);
  const noise = turns ? `Noise can’t wake them for ${turns} turn${turns === 1 ? '' : 's'}.`
    : `Perception against DC ${NOISE_DC} at turn start to wake.`;
  return { label: turns ? 'Deep sleep' : 'Asleep', good: false,
    about: `Off-guard. −4 AC, Reflex and Perception. ${noise} Changing HP breaks sleep. A nearby friend can use Gear → Wake Up.` };
}

export function* castSleep(e: Encounter, caster: Creature, target: Creature, rank: number, degree: Degree): Flow {
  if (degree === 3) return;
  const source = caster.id, who = target.id;
  if (degree === 2) {
    e.apply(target, { source, id: 'drowsy', name: 'Drowsy', expires: { when: 'end', who, turns: 1 },
      mods: [{ stat: 'perception', type: 'status', value: -1, label: 'drowsy' }] });
    yield e.float(target, 'Drowsy', 'bad');
    yield e.log(`${target.name} is drowsy · −1 Perception for a round`, 'magic');
    return;
  }
  const deep = rank >= 4;
  const turns = deep ? (degree === 0 ? 10 : 1) : (degree === 0 ? 600 : 10);
  const old = target.effects.find(f => f.id === 'asleep' && f.source === source);
  if (!old || (old.expires?.turns ?? 0) < turns) {
    e.apply(target, { id: 'asleep', name: 'Asleep', source, condition: { id: 'unconscious', value: 1 },
      note: deep ? 'deep' : 'light', expires: { when: 'end', who, turns } });
  }
  if (deep) {
    e.drop(target, 'cover');
    if (e.immuneTo(target, 'prone')) e.releaseBy(target);
    else yield* e.afflict(target, 'prone', 1, caster);
  }
  const { label, about } = sleepStatus(target);
  yield e.float(target, label, 'bad');
  yield e.log(`${target.name} falls asleep`, 'magic', about);
}

export function* wake(e: Encounter, c: Creature, helper?: Creature): Flow {
  e.drop(c, 'asleep');
  if (!alive(c)) return;
  yield e.log(helper ? `${helper.name} wakes ${c.name}` : `${c.name} wakes up`, 'info');
  yield e.float(c, 'Awake', 'good');
}

export function* checkSleep(e: Encounter, c: Creature): Flow {
  if (deepTurns(c)) {
    yield e.log(`${c.name} sleeps through the noise`, 'info', 'Deep sleep · no Perception check');
    return;
  }
  const perception = e.mods(c, 'perception', { roll: true });
  const mods = e.rules.guidance ? yield* e.chooseGuidance(c, 'Perception to wake', c.perception, perception, NOISE_DC) : perception;
  const check = e.check(c.perception + mods.total, NOISE_DC, mods.used.map(m => `${signed(m.value)} ${m.label}`), c.perception);
  yield e.log(`${c.name} ${check.degree >= 2 ? 'hears the battle' : 'stays asleep'}`, 'info', 'Perception · ' + check.detail);
  if (check.degree >= 2) yield* wake(e, c);
}

/** Heightened Sleep ends in ordinary sleep. Lower ranks wake the target outright. */
export function* finishSleepTurn(e: Encounter, c: Creature): Flow {
  const effects = c.effects.filter(f => f.id === 'asleep');
  const deep = deepTurns(c);
  for (const f of effects) if (f.note === 'deep' && f.expires?.turns === 1) {
    f.note = 'light';
    delete f.expires;
  }
  if (deep === 1) yield e.log(`${c.name} is sleeping lightly now`, 'info', 'Noise can wake them next turn.');
  if (effects.every(f => f.expires?.turns === 1)) yield* wake(e, c);
}
