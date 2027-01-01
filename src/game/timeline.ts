import { actionsFor, aimed } from '../rules/actions';
import type { FightRules } from './fight-rules';
import type { Build } from '../rules/character';
import type { Carried } from '../rules/carry';
import { FightReport } from './tally';
import { DRILLS } from './drills';
import type { Stamps } from '../rules/stamps';
import { prepareRider } from './run';
import { SeededRng } from '../rules/core';
import { type Creature, type Ties, isHero } from '../rules/creature';
import { type Answer, type Ask, Encounter, type Flow, type GameEvent, type Goal } from '../rules/encounter';
import type { Pt } from '../rules/grid';
import { type Cast, type Challenge, spawnGroup, toughen } from '../rules/monster';
import { type Twist, twist } from '../rules/twists';
import { SCENES, type TimeOfDay, buildGrid, lightingFor } from '../world/scenes';

/** Everything that decides how a fight starts. */
export interface FightPlan extends FightRules { sets?: true; rehearsal?: true; drill?: string; oilTrail?: Pt[]; storyKey?: string; scene: string; time: TimeOfDay; seed: number; party: ({ build: Build; at: Pt; single?: true; knotted?: true; state?: Partial<Carried>; boons?: string[]; stamps?: Stamps } & Ties)[]; foes: (Cast & { at: Pt })[]; goal?: Goal; twist?: Twist; challenge?: Challenge }
/** A fight in progress. `mark` is where the dice stood at the last decision, which shows whether a replay came out the same. */
export interface SavedFight { plan: FightPlan; answers: Answer[]; mark: number; replay?: { version: number; steps: string[] } }

export type Step = { ask: Ask } | { event: GameEvent } | { winner: 'party' | 'foe' };

/**
 * A fight as its starting point plus every decision the player made. The rules have no other source of chance,
 * so playing the decisions back rebuilds the exact fight. Resuming replays all of them. Undo replays all but the last few.
 */
export class Timeline {
  e!: Encounter;
  report!: FightReport;
  private flow!: Flow<'party' | 'foe'>;
  private rng!: SeededRng;
  private next!: Step;
  private decided = 0;
  private readonly steps: string[] = [];
  private valid = true;
  readonly drill?: typeof DRILLS[number];
  credit = false;

  constructor(readonly plan: FightPlan, readonly answers: Answer[] = []) {
    if (plan.drill) this.drill = DRILLS.find(d => d.id === plan.drill);
    this.replay();
  }

  static resume(saved: SavedFight, seen?: (ev: GameEvent) => void): Timeline {
    const restart = () => new Timeline(saved.plan);
    const record = saved.replay;
    if (record && (record.version !== 1 || !Array.isArray(record.steps) || record.steps.length !== saved.answers.length)) return restart();
    const t = new Timeline(saved.plan, structuredClone(saved.answers));
    if (!t.valid || t.decided !== saved.mark || (record && t.steps.some((step, i) => step !== record.steps[i]))) return restart();
    if (seen) t.replay(seen);
    return t;
  }

  get mark() { return this.rng.mark; }
  get step(): Step { return this.next; }
  get heroes(): Creature[] { return this.e.creatures.filter(isHero); }
  save(): SavedFight { return { plan: this.plan, answers: this.answers, mark: this.decided, replay: { version: 1, steps: this.steps } }; }

  answer(a: Answer) { this.answers.push(a); this.apply(a); }
  /** Check at the first yield after a decision, even when the page closes mid-animation. */
  private apply(a: Answer) {
    if (!('ask' in this.next)) throw new Error('No pending decision');
    const { ask } = this.next, c = this.e.get(ask.id);
    this.decided = this.mark;
    this.advance(a);
    this.steps.push(JSON.stringify([ask.id, ask.kind === 'turn' ? 'turn' : ask.name, a, this.mark, this.e.round, c.pos, c.hp, c.turn.actions]));
  }

  canAnswer(a: Answer) {
    try { return 'ask' in this.next && this.accepts(this.next.ask, a); }
    catch { return false; }
  }

  private accepts(ask: Ask, a: Answer) {
    if (ask.kind === 'reaction') return typeof a === 'boolean' ||
      (!!a && a.target === undefined && !!ask.blocks?.some(b => b.action === a.action));
    if (!a || typeof a !== 'object') return false;
    const c = this.e.get(ask.id);
    if (a.action === 'end') return true;
    if (a.action === 'delay') return this.e.canDelay(c);
    const action = actionsFor(this.e, c).find(x => x.id === a.action);
    const ids = a.target?.creatures, p = a.target?.point;
    if (ids && (!Array.isArray(ids) || ids.some(id => !this.e.creatures.some(x => x.id === id)))) return false;
    if (p && !(Number.isInteger(p.x) && Number.isInteger(p.y))) return false;
    return !!action && !action.blocked && aimed(this.e, c, action, a.target ?? {});
  }

  /** Moves past an event. */
  proceed() { this.advance(); }

  /** Rebuilds the fight, forgetting every decision after the first `keep`. `ahead` runs on to the next decision. */
  replay(seen: (ev: GameEvent) => void = () => {}, keep = this.answers.length, ahead = keep > 0) {
    const { plan } = this;
    this.report = new FightReport();
    this.credit = false;
    this.answers.length = keep; this.steps.length = 0; this.valid = true;
    this.rng = new SeededRng(plan.seed); this.decided = this.mark;
    const party = plan.party.map((p) => Object.assign(prepareRider({ ...p, state: p.state ?? {}, boons: p.boons ?? [] }, !!plan.sets), { pos: { ...p.at } }, p.guardedBy && { guardedBy: p.guardedBy }, p.sworn && { sworn: p.sworn }, p.bond && { bond: p.bond }, p.teacher && { teacher: p.teacher }, p.cookWith && { cookWith: p.cookWith }));
    const foes = spawnGroup(plan.foes).map((c, i) => Object.assign(c.guest ? c : toughen(c, plan.challenge), { pos: { ...plan.foes[i]!.at } }));
    if (!plan.heritageResistance) for (const c of [...party, ...foes]) {
      if (c.feats.has('charhide-goblin')) c.resist.fire = c.feats.has('double-lining') ? 4 : 1;
      if (c.feats.has('strong-blooded-dwarf')) c.resist.poison = 1;
    }
    // Older fights rolled unrestricted jaws instead of a fist followed by Grab.
    if (!plan.zombieBite) for (const foe of foes) for (const attack of foe.attacks) delete attack.requiresHold;
    const scene = SCENES[plan.scene]!;
    const roundOf = (i: number) => plan.foes[i]!.round ?? 1;
    this.e = new Encounter(buildGrid(scene), [...party, ...foes.filter((_, i) => roundOf(i) <= 1)], this.rng, plan.twist === 'dark' ? { dim: true, lamps: [] } : lightingFor(scene, plan.time), {
      // Preserve the rolls and reaction prompts recorded by earlier fights.
      rules: plan,
      ...(plan.goal ? { goal: plan.goal } : {}), late: foes.flatMap((c, i) => (roundOf(i) > 1 ? [{ c, round: roundOf(i) }] : [])),
    });
    if (plan.twist) twist(this.e, plan.twist, plan.oilTrail);
    this.flow = this.e.run();
    this.advance();
    for (let i = 0; i < keep;) {
      if ('event' in this.next) { seen(this.next.event); this.advance(); continue; }
      const answer = this.answers[i++];
      if ('winner' in this.next || !this.accepts(this.next.ask, answer)) { this.valid = false; return; }
      this.apply(answer);
    }
    while (ahead && 'event' in this.next) { seen(this.next.event); this.advance(); }
  }

  private advance(a?: Answer) {
    const s = this.flow.next(a);
    this.next = s.done ? { winner: s.value } : s.value;
    if ('event' in this.next) {
      this.report.record(this.e, this.next.event);
      if (this.drill) this.credit ||= this.drill.earns(this.e, this.next.event);
    }
  }
}
