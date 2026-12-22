import type { Creature } from '../rules/creature';
import type { Pt } from '../rules/grid';
import type { TimeOfDay } from '../world/scenes';
import type { Director, Foes } from './director';

export type Entry =
  | { k: 'scene'; id: string; time?: TimeOfDay } | { k: 'say' } | { k: 'fight' } | { k: 'roam'; to: string; at: Pt[] }
  | { k: 'choose'; id: string; passed?: boolean; by?: string };

/** One entry for each check a hero has passed since the last fight, starting with any `carried` in from earlier chapters. */
export function luckOf(log: Entry[], carried: string[]): string[] {
  const last = log.findLastIndex((e) => e.k === 'fight');
  return [...(last < 0 ? carried : []), ...log.slice(last + 1).flatMap((e) => (e.k === 'choose' && e.passed && e.by ? [e.by] : []))];
}

interface Stagehand {
  heroes(): Creature[];
  /** Puts the scene back the way it was, once the story reaches the part nobody has seen yet. */
  restore(scene: string, time: TimeOfDay | undefined, at: Pt[] | null, foes: Foes | null): Promise<void>;
  wrote(): void;
}

/**
 * Wraps a director so a chapter can pick up partway. Chapters are plain scripts, so the only way to a given line is to
 * run the script again: everything already in the journal is answered from it at once, and the rest plays for real.
 * Lines carry nothing the story depends on, so a save still fits after a line is added or cut.
 */
export function journaled(d: Director, log: Entry[], hand: Stagehand): Director {
  let at = 0, stage: { id: string; time?: TimeOfDay | undefined; at: Pt[] | null; foes: Foes | null; view?: [Pt, number | undefined] } | null = null;
  const past = <K extends Entry['k']>(k: K): Extract<Entry, { k: K }> | null => {
    if (k !== 'say') while (log[at]?.k === 'say') at++;
    const e = log[at];
    if (!e) return null;
    if (e.k !== k) { log.length = at; return null; }
    at++;
    return e as Extract<Entry, { k: K }>;
  };
  const live = async () => { if (stage) { const s = stage; stage = null; await hand.restore(s.id, s.time, s.at, s.foes); if (s.view) await d.look(...s.view); } };
  const write = (e: Entry) => { log.push(e); at = log.length; hand.wrote(); };
  return {
    ...d,
    async scene(id, time) {
      if (past('scene')) { stage = { id, time, at: null, foes: null }; return; }
      stage = null;
      await d.scene(id, time); write({ k: 'scene', id, ...(time ? { time } : {}) });
    },
    async say(who, ...lines) { if (at < log.length) { if (log[at]!.k === 'say') at++; return; } await live(); await d.say(who, ...lines); write({ k: 'say' }); },
    async choose(who, line, choices) {
      const e = past('choose');
      if (e && choices.some((c) => c.id === e.id)) { const by = hand.heroes().find((c) => c.id === e.by) ?? hand.heroes()[0]; return { id: e.id, ...(e.passed === undefined ? {} : { passed: e.passed, by: by! }) }; }
      await live();
      const r = await d.choose(who, line, choices);
      write({ k: 'choose', id: r.id, ...(r.passed === undefined ? {} : { passed: r.passed, by: r.by!.id }) });
      return r;
    },
    async roam(spots) {
      const e = past('roam');
      if (e) { if (stage) { stage.at = e.at; delete stage.view; } return e.to; }
      await live();
      const to = await d.roam(spots);
      write({ k: 'roam', to, at: hand.heroes().map((c) => ({ ...c.pos })) });
      return to;
    },
    async look(at, wide) { if (stage) stage.view = [at, wide]; else await d.look(at, wide); },
    async meet(foes) { if (stage) stage.foes = foes; else await d.meet(foes); },
    async fight(foes, goal) { if (past('fight')) { if (stage) stage.foes = null; return; } await live(); await d.fight(foes, goal); write({ k: 'fight' }); },
  };
}
