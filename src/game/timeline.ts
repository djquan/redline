import type { Build } from '../rules/character';
import type { Carried } from '../rules/carry';
import { rider } from './run';
import { SeededRng } from '../rules/core';
import { type Creature, type Ties, isHero } from '../rules/creature';
import { type Answer, type Ask, Encounter, type Flow, type GameEvent, type Goal } from '../rules/encounter';
import type { Pt } from '../rules/grid';
import { type Cast, type Challenge, spawnGroup, toughen } from '../rules/monster';
import { type Twist, twist } from '../rules/twists';
import { SCENES, type TimeOfDay, buildGrid, lightingFor } from '../world/scenes';

/** Everything that decides how a fight starts. */
export interface FightPlan { scene: string; time: TimeOfDay; seed: number; party: ({ build: Build; at: Pt; state?: Partial<Carried>; boons?: string[] } & Ties)[]; foes: (Cast & { at: Pt })[]; goal?: Goal; twist?: Twist; challenge?: Challenge }
/** A fight in progress. `mark` is where the dice stood at the last decision, which shows whether a replay came out the same. */
export interface SavedFight { plan: FightPlan; answers: Answer[]; mark: number }

export type Step = { ask: Ask } | { event: GameEvent } | { winner: 'party' | 'foe' };

/**
 * A fight as its starting point plus every decision the player made. The rules have no other source of chance,
 * so playing the decisions back rebuilds the exact fight. Resuming replays all of them. Undo replays all but the last few.
 */
export class Timeline {
  e!: Encounter;
  private flow!: Flow<'party' | 'foe'>;
  private rng!: SeededRng;
  private next!: Step;
  private decided = 0;

  constructor(readonly plan: FightPlan, readonly answers: Answer[] = []) { this.replay(); }

  static resume(saved: SavedFight, seen?: (ev: GameEvent) => void): Timeline {
    const t = new Timeline(saved.plan, structuredClone(saved.answers));
    if (seen) t.replay(seen);
    return t.decided === saved.mark ? t : new Timeline(saved.plan);
  }

  get mark() { return this.rng.mark; }
  get step(): Step { return this.next; }
  get heroes(): Creature[] { return this.e.creatures.filter(isHero); }
  save(): SavedFight { return { plan: this.plan, answers: this.answers, mark: this.decided }; }

  answer(a: Answer) { this.answers.push(a); this.decided = this.mark; this.advance(a); }
  /** Moves past an event. */
  proceed() { this.advance(); }

  /** Rebuilds the fight, forgetting every decision after the first `keep`. `ahead` runs on to the next decision. */
  replay(seen: (ev: GameEvent) => void = () => {}, keep = this.answers.length, ahead = keep > 0) {
    const { plan } = this;
    this.answers.length = keep;
    this.rng = new SeededRng(plan.seed); this.decided = this.mark;
    const party = plan.party.map((p) => Object.assign(rider({ build: p.build, state: p.state ?? {}, boons: p.boons ?? [] }), { pos: { ...p.at } }, p.sworn && { sworn: p.sworn }, p.bond && { bond: p.bond }));
    const foes = spawnGroup(plan.foes).map((c, i) => Object.assign(c.guest ? c : toughen(c, plan.challenge), { pos: { ...plan.foes[i]!.at } }));
    const scene = SCENES[plan.scene]!;
    const roundOf = (i: number) => plan.foes[i]!.round ?? 1;
    this.e = new Encounter(buildGrid(scene), [...party, ...foes.filter((_, i) => roundOf(i) <= 1)], this.rng, plan.twist === 'dark' ? { dim: true, lamps: [] } : lightingFor(scene, plan.time), {
      ...(plan.goal ? { goal: plan.goal } : {}), late: foes.flatMap((c, i) => (roundOf(i) > 1 ? [{ c, round: roundOf(i) }] : [])),
    });
    if (plan.twist) twist(this.e, plan.twist);
    this.flow = this.e.run();
    this.advance();
    for (let i = 0; i < keep;) {
      if ('winner' in this.next) return;
      if ('event' in this.next) { seen(this.next.event); this.advance(); } else { this.decided = this.mark; this.advance(this.answers[i++]); }
    }
    while (ahead && 'event' in this.next) { seen(this.next.event); this.advance(); }
  }

  private advance(a?: Answer) { const s = this.flow.next(a); this.next = s.done ? { winner: s.value } : s.value; }
}
