import { lampPatient, LAMP_HEAL } from './masterworks';
import type { Action } from './actions';
import { alive, canAct, condition, deathAt, has, isHero, type Creature } from './creature';
import type { Encounter } from './encounter';
import type { Pt } from './grid';

/** A forced move to the nearest safe square beside the rescuer. Don't drag anyone through fire or across a slick edge. */
export function pullClear(e: Encounter, c: Creature): Action | undefined {
  if (!isHero(c) || (e.express === null && !e.spills.some(s => s.until))) return;
  const danger = (x: Creature, at = x.pos) => e.inLane(x, at) || e.burning(x, at);
  if (!e.allies(c).some(x => alive(x) && danger(x))) return;
  const routes = new Map<Creature, Pt[] | null>();
  const route = (x: Creature) => {
    if (!routes.has(x)) {
      const walks = e.walks(x, 10, x.pos, 0);
      const best = [...walks.values()].find(({ path }) => {
        const to = path.at(-1)!;
        return !danger(x, to) && e.inReach(x, c, 5, to) && !e.slippery(path)
          && !path.slice(1).some(p => e.burning(x, p) || e.occupant(p, x));
      });
      routes.set(x, best?.path ?? null);
    }
    return routes.get(x)!;
  };
  const held = (x: Creature) => condition(x, 'grabbed') || condition(x, 'restrained');
  return {
    id: 'pull-clear', name: 'Pull Clear', group: 'move', cost: 1,
    desc: 'Pull a friend within 10 feet out of fire or the train’s path to safety beside you. Neither of you provokes a strike.',
    blocked: danger(c) ? 'Get clear first' : held(c) ? 'You’re held in place' : condition(c, 'prone') ? 'Stand up first' : null,
    aim: { kind: 'creature', count: 1, why: x =>
      x === c || x.side !== c.side || !alive(x) ? 'Choose a conscious friend' :
      !danger(x) ? 'Already clear' : held(x) ? 'Held in place' : e.space(x) > 1 ? 'Too big' :
      e.gap(c, x) > 10 ? 'Out of reach' : !e.sees(c, x) ? 'No line of sight' :
      route(x) ? null : 'No safe square beside you' },
    destination: x => route(x)?.at(-1),
    effect: x => `Pull ${x.name} to safety beside you`,
    *run({ creatures }) {
      const friend = e.get(creatures![0]!);
      yield { event: { t: 'pose', id: c.id, pose: 'interact' } };
      yield* e.walk(friend, route(friend)!, { forced: true });
      yield e.float(friend, 'Clear!', 'good');
      yield e.log(`${c.name} pulls ${friend.name} clear`, 'good');
    },
  };
}

export interface TrackMove { action: Action; who: Creature; to: Pt }

/** Offer a way off the tracks using the same routes as the Move tab. */
export function trackMoves(e: Encounter, c: Creature, actions: Action[]): TrackMove[] {
  if (e.express === null) return [];
  const ready = (id: string) => actions.find(a => a.id === id && !a.blocked);
  if (!e.inLane(c)) {
    const action = ready('pull-clear');
    if (!action) return [];
    const out: TrackMove[] = [];
    for (const who of e.allies(c)) {
      if (!e.inLane(who) || action.aim.kind !== 'creature' || action.aim.why(who)) continue;
      const to = action.destination?.(who);
      if (to) out.push({ action, who, to });
    }
    return out;
  }
  for (const id of ['step', 'stride']) {
    const action = ready(id);
    if (!action || action.aim.kind !== 'move') continue;
    for (const { path } of action.aim.walks().values()) {
      const to = path.at(-1)!;
      if (e.inLane(c, to) || path.slice(1).some(p => e.burning(c, p))) continue;
      if (!action.aim.safe && (e.slippery(path) || e.threats(c, path).length)) continue;
      return [{ action, who: c, to }];
    }
  }
  return [];
}

export interface LampRescue extends TrackMove { patient: Creature; heal: number }
export type GuidedMove = TrackMove | LampRescue;

/** One uninterrupted Stride per patient. Check who gets the light at the destination,
 * since a second fallen friend nearby might take priority. */
export function lampRescues(e: Encounter, c: Creature, actions: Action[]): LampRescue[] {
  if (!has(c, 'rescue-lamp') || c.used.has('rescue-lamp') || !canAct(c) || c === e.operator) return [];
  const fallen = e.allies(c).filter(x => !alive(x) && isHero(x));
  const action = actions.find(a => a.id === 'stride' && !a.blocked);
  if (!fallen.length || action?.aim.kind !== 'move') return [];
  const plans = new Map<Creature, LampRescue>();
  for (const { path } of action.aim.walks().values()) {
    const to = path.at(-1)!;
    const patient = lampPatient(e, c, c.pos, to);
    if (!patient || !fallen.includes(patient) || plans.has(patient)) continue;
    if (e.inLane(c, to) || e.playback.danger(c, to) || e.slippery(path) ||
      path.slice(1).some(p => e.burning(c, p)) || e.threats(c, path).length) continue;
    plans.set(patient, { action, who: c, to, patient, heal: e.healing(patient, LAMP_HEAL).amount });
    if (plans.size === fallen.length) break;
  }
  const remaining = ({ patient }: LampRescue) => patient.dying ? deathAt(patient) - patient.dying : Infinity;
  return [...plans.values()].sort((a, b) => remaining(a) - remaining(b));
}
