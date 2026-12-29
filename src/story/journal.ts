import { isMate, type Mate } from './companions';
import type { Hotspot } from '../game/explore';
import type { Creature } from '../rules/creature';
import { same, type Pt } from '../rules/grid';
import type { Signal } from '../rules/signals';
import type { Cast } from '../rules/monster';
import type { TimeOfDay } from '../world/scenes';
import type { Arrival, Bystander, Director, Fought, Muster, StoryObject } from './director';

export type Entry =
  | { k: 'scene'; id: string } | { k: 'say' } | ({ k: 'fight'; encounter?: string } & Fought) | ({ k: 'muster' } & Muster) | { k: 'grow'; picks: Record<string, string> } | { k: 'roam'; to: string; at: Pt[] }
  | { k: 'choose'; id: string; passed?: boolean; by?: string };

export function fightResult({ k: _kind, encounter: _key, ...result }: Extract<Entry, { k: 'fight' }>): Fought {
  return result;
}

/** One entry for each check a hero has passed since the last fight, starting with any `carried` in from earlier chapters. */
export function luckOf(log: Entry[], carried: string[]): string[] {
  const last = log.findLastIndex((e) => e.k === 'fight');
  return [...(last < 0 ? carried : []), ...log.slice(last + 1).flatMap((e) => (e.k === 'choose' && e.passed && e.by ? [e.by] : []))];
}

export function encounterKey(...[foes, goal, twist]: Parameters<Director['fight']>) {
  // A completed crossing still counts after adding the trolley, as does a
  // cleared laundry before the quarter or a signed order before Mila’s bell.
  const objective = goal?.kind === 'signal' || goal?.kind === 'trolley' ? { kind: 'signal' }
    : goal?.kind === 'hold' && (goal.stopBell || goal.stairs) ? { kind: 'hold', rounds: goal.rounds, guard: goal.guard }
    : goal?.kind === 'slay' ? { kind: 'slay' } : goal;
  return JSON.stringify([foes.map(f => [f.id, f.build?.id, f.name, f.guest, f.round]), objective, twist]);
}

export interface Stage {
  id: string;
  objects?: Map<StoryObject, boolean>;
  moved?: Map<Mate, Pt>;
  exitOpen?: boolean;
  signals?: Signal[];
  ferry?: number | null;
  departures?: [string, string[]];
  spots?: Hotspot[];
  opened?: Pt[];
  time?: TimeOfDay | undefined;
  arrival?: Arrival | undefined;
  at: Pt[] | null;
  foes: Cast[] | null;
  crowd: Bystander[] | null;
  view?: Parameters<Director['look']>;
}
interface Stagehand {
  hero(id: string | undefined): Creature;
  /** Where everyone is standing. */
  spots(): Pt[];
  /** Puts the scene back the way it was, once the story reaches the part nobody has seen yet. */
  restore(stage: Stage): Promise<void>;
  wrote(): void | Promise<void>;
  /** The notices on a replayed prompt were already read. Leave the next prompt’s notices intact. */
  read?(): void;
  invalidated?(): void;
}

/**
 * Wraps a director so a chapter can pick up partway. Chapters are plain scripts, so the only way to a given line is to
 * run the script again: everything already in the journal is answered from it at once, and the rest plays for real.
 * The world is put back to how the chapter found it first, so running the script again changes it the same way again.
 * Lines carry nothing the story depends on, so a save still fits after a line is added or cut.
 */
export function journaled(d: Director, log: Entry[], hand: Stagehand): Director {
  let at = 0, stage: Stage | null = null;
  const invalidate = () => { log.length = at; hand.invalidated?.(); };
  const past = <K extends Entry['k']>(k: K): Extract<Entry, { k: K }> | null => {
    if (k !== 'say') while (log[at]?.k === 'say') at++;
    const e = log[at];
    if (!e) return null;
    if (e.k !== k) { invalidate(); return null; }
    at++;
    return e as Extract<Entry, { k: K }>;
  };
  const live = async () => { if (stage) { const s = stage; stage = null; await hand.restore(s); if (s.view) await d.look(...s.view); } };
  const write = (e: Entry) => { log.push(e); at = log.length; return hand.wrote(); };
  return {
    async scene(id, time, arrival) {
      const scene = past('scene');
      if (scene && scene.id !== id) { at--; invalidate(); }
      else if (scene) { stage = { id, time, arrival, at: null, foes: null, crowd: null }; return; }
      stage = null;
      await d.scene(id, time, arrival); await write({ k: 'scene', id });
    },
    async say(who, ...lines) {
      if (at < log.length) {
        if (log[at]!.k === 'say') at++;
        hand.read?.();
        const cut = stage?.view?.[2];
        if (stage?.view && cut && !('line' in cut)) {
          // A temporary shot belongs only to its own speech.
          stage.view = [stage.view[0], stage.view[1]];
        } else if (stage && cut && 'line' in cut) {
          stage.view = [cut.at, cut.wide];
          if (cut.reveal) (stage.objects ??= new Map()).set(cut.reveal, true);
        }
        return;
      }
      await live(); await d.say(who, ...lines); await write({ k: 'say' });
    },
    async choose(who, line, choices) {
      const e = past('choose');
      if (e && choices.some((c) => c.id === e.id)) {
        hand.read?.();
        return { id: e.id, ...(e.passed === undefined ? {} : { passed: e.passed, by: hand.hero(e.by) }) };
      }
      if (e) { at--; invalidate(); }
      await live();
      const r = await d.choose(who, line, choices);
      await write({ k: 'choose', id: r.id, ...(r.passed === undefined ? {} : { passed: r.passed, by: r.by!.id }) });
      return r;
    },
    async roam(spots) {
      const e = past('roam');
      const spot = e && spots.find(s => s.id === e.to);
      if (e && spot) {
        hand.read?.();
        if (stage) {
          stage.at = e.at;
          stage.spots = spots.filter(s => s.look);
          delete stage.view;
        }
        return e.to;
      }
      if (e) { at--; invalidate(); }
      await live();
      const to = await d.roam(spots);
      await write({ k: 'roam', to, at: hand.spots() });
      return to;
    },
    async look(...view) { if (stage) stage.view = view; else await d.look(...view); },
    async meet(foes) { if (stage) stage.foes = foes; else await d.meet(foes); },
    async walk(who, through) {
      if (!stage) return d.walk(who, through);
      const end = through.at(-1);
      if (!end) return;
      if (isMate(who)) (stage.moved ??= new Map()).set(who, end);
      else if (stage.crowd) stage.crowd = stage.crowd.map(p => p.id === who ? { ...p, at: end } : p);
    },
    async regroup(marks) {
      if (!stage) return d.regroup(marks);
      stage.at = marks;
      delete stage.moved;
      delete stage.view;
    },
    async circleFire(first, second) {
      if (!stage) return d.circleFire(first, second);
      const a = stage.moved?.get(first), b = stage.moved?.get(second);
      if (a && b) stage.moved!.set(first, b).set(second, a);
    },
    async showObject(item, visible, animate) {
      if (stage) (stage.objects ??= new Map()).set(item, visible);
      else await d.showObject(item, visible, animate);
    },
    async lid(at, open) {
      if (!stage) return d.lid(at, open);
      stage.opened = (stage.opened ?? []).filter(p => !same(p, at));
      if (open) stage.opened.push(at);
    },
    async cue(sound) {
      if (at < log.length) return;
      await live();
      await d.cue(sound);
    },
    async openExit() { if (stage) stage.exitOpen = true; else await d.openExit(); },
    async ferry(count) { if (stage) stage.ferry = count; else await d.ferry(count); },
    async signals(lamps) { if (stage) stage.signals = lamps; else await d.signals(lamps); },
    async departures(destination, stops = []) {
      if (stage) stage.departures = [destination, stops];
      else await d.departures(destination, stops);
    },
    async crowd(people) { if (stage) stage.crowd = people; else await d.crowd(people); },
    async fight(foes, goal, twist, defeat) {
      const encounter = encounterKey(foes, goal, twist);
      const e = past('fight');
      // Older Farragut victories already opened the gate, before the operator had a turn.
      const prior = goal?.kind === 'hold' && goal.guard && foes.some(f => f.duty)
        ? encounterKey(foes.filter(f => !f.duty), { kind: 'hold', rounds: goal.rounds }, twist)
        : undefined;
      if (e && e.encounter !== undefined && e.encounter !== encounter && e.encounter !== prior) { at--; invalidate(); }
      else if (e) { if (stage) { stage.foes = stage.crowd = null; delete stage.spots; } return fightResult(e); }
      await live();
      const r = await d.fight(foes, goal, twist, defeat);
      await write({ k: 'fight', encounter, ...r });
      return r;
    },
    async gather() { if (stage) stage.arrival = 'party'; else await d.gather(); },
    async grow() { const e = past('grow'); if (e) return e.picks; await live(); const picks = await d.grow(); await write({ k: 'grow', picks }); return picks; },
    async muster() { const e = past('muster'); if (e) return e; await live(); const choice = await d.muster(); await write({ k: 'muster', ...choice }); return choice; },
  };
}
