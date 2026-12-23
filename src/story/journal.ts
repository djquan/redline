import type { Creature } from '../rules/creature';
import type { Pt } from '../rules/grid';
import type { Cast } from '../rules/monster';
import type { TimeOfDay } from '../world/scenes';
import type { Bystander, Director, Fought } from './director';
import type { Mate } from './world';

export type Entry =
  | { k: 'scene'; id: string } | { k: 'say' } | ({ k: 'fight' } & Fought) | { k: 'muster'; who: Mate[] } | { k: 'grow'; picks: Record<string, string> } | { k: 'roam'; to: string; at: Pt[] }
  | { k: 'choose'; id: string; passed?: boolean; by?: string };

/** One entry for each check a hero has passed since the last fight, starting with any `carried` in from earlier chapters. */
export function luckOf(log: Entry[], carried: string[]): string[] {
  const last = log.findLastIndex((e) => e.k === 'fight');
  return [...(last < 0 ? carried : []), ...log.slice(last + 1).flatMap((e) => (e.k === 'choose' && e.passed && e.by ? [e.by] : []))];
}

export interface Stage { id: string; time?: TimeOfDay | undefined; alone?: boolean | undefined; at: Pt[] | null; foes: Cast[] | null; crowd: Bystander[] | null; view?: [Pt, number | undefined] }
interface Stagehand {
  hero(id: string | undefined): Creature;
  /** Where everyone is standing. */
  spots(): Pt[];
  /** Puts the scene back the way it was, once the story reaches the part nobody has seen yet. */
  restore(stage: Stage): Promise<void>;
  wrote(): void;
}

/**
 * Wraps a director so a chapter can pick up partway. Chapters are plain scripts, so the only way to a given line is to
 * run the script again: everything already in the journal is answered from it at once, and the rest plays for real.
 * The world is put back to how the chapter found it first, so running the script again changes it the same way again.
 * Lines carry nothing the story depends on, so a save still fits after a line is added or cut.
 */
export function journaled(d: Director, log: Entry[], hand: Stagehand): Director {
  let at = 0, stage: Stage | null = null;
  const past = <K extends Entry['k']>(k: K): Extract<Entry, { k: K }> | null => {
    if (k !== 'say') while (log[at]?.k === 'say') at++;
    const e = log[at];
    if (!e) return null;
    if (e.k !== k) { log.length = at; return null; }
    at++;
    return e as Extract<Entry, { k: K }>;
  };
  const live = async () => { if (stage) { const s = stage; stage = null; await hand.restore(s); if (s.view) await d.look(...s.view); } };
  const write = (e: Entry) => { log.push(e); at = log.length; hand.wrote(); };
  return {
    async scene(id, time, alone) {
      if (past('scene')) { stage = { id, time, alone, at: null, foes: null, crowd: null }; return; }
      stage = null;
      await d.scene(id, time, alone); write({ k: 'scene', id });
    },
    async say(who, ...lines) { if (at < log.length) { if (log[at]!.k === 'say') at++; return; } await live(); await d.say(who, ...lines); write({ k: 'say' }); },
    async choose(who, line, choices) {
      const e = past('choose');
      if (e && choices.some((c) => c.id === e.id)) return { id: e.id, ...(e.passed === undefined ? {} : { passed: e.passed, by: hand.hero(e.by) }) };
      if (e) log.length = --at;
      await live();
      const r = await d.choose(who, line, choices);
      write({ k: 'choose', id: r.id, ...(r.passed === undefined ? {} : { passed: r.passed, by: r.by!.id }) });
      return r;
    },
    async roam(spots) {
      const e = past('roam');
      if (e && spots.some((s) => s.id === e.to)) { if (stage) { stage.at = e.at; delete stage.view; } return e.to; }
      if (e) log.length = --at;
      await live();
      const to = await d.roam(spots);
      write({ k: 'roam', to, at: hand.spots() });
      return to;
    },
    async look(at, wide) { if (stage) stage.view = [at, wide]; else await d.look(at, wide); },
    async meet(foes) { if (stage) stage.foes = foes; else await d.meet(foes); },
    async crowd(people) { if (stage) stage.crowd = people; else await d.crowd(people); },
    async fight(foes, goal, twist) {
      const e = past('fight');
      if (e) { if (stage) stage.foes = stage.crowd = null; return { falls: e.falls, fallen: e.fallen, living: e.living }; }
      await live();
      const r = await d.fight(foes, goal, twist);
      write({ k: 'fight', ...r });
      return r;
    },
    async gather() { if (!stage) await d.gather(); },
    async grow() { const e = past('grow'); if (e) return e.picks; await live(); const picks = await d.grow(); write({ k: 'grow', picks }); return picks; },
    async muster() { const e = past('muster'); if (e) return e.who; await live(); const who = await d.muster(); write({ k: 'muster', who }); return who; },
  };
}
