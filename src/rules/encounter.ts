import { catchMissile, developPicture, fastClock, hideCat, narrowMiss, pencilReady, tinSnail } from './masterworks';
import { TicketRoll } from './ticket-roll';
import { Trolley } from './trolley';
import { MemoryBelt, type Belts } from './memory-belt';
import {
  type Ability, type DamageType, DEGREE_NAMES, type Degree, type Dice, type Mod, PHYSICAL, type Rng, SAVE_NAMES, SKILLS, type Save, type Skill, type Stat, averageDice, averageOf, clampDegree, degreeOf, parseDice, rollDice, rollDie, rollParsed, signed, stack,
} from './core';
import { type Attack, type Condition, type Creature, type Effect, type Expiry, alive, deathAt, recoveryDC, canAct, condition, fortune, freshTurn, has, holdsTarget, isHero, isHold, isOffGuard, isUndead, shieldBroken, stunnedForRound } from './creature';
import { type Grid, type Hazard, type Pt, type Terrain, type Walk, distance, footprint, key, opposite, reachable, unkey } from './grid';
import { type Command, runCommand } from './actions';
import { crossfireBonus } from './crossfire';
import { RETURN_HP } from './data/spells';
import { BELLWIRE, closeRanks, ringBell } from './field-lessons';
import { intercept } from './watch';
import { delivery, momentum, parcel, runUp } from './courier';
import { type Signal, signalSites, winchSites } from './signals';
import { cableSites, type CableSites, Relay } from './relay';
import { Playback } from './playback';
import { Winding } from './winding';
import { TimeCards } from './time-cards';
import { decide } from './ai';
import { auraSource, checkBane } from './auras';
import { checkStench } from './sickness';
import { checkSleep, finishSleepTurn, sleeping, wake } from './sleep';
import { updateHiding, visibilityCheck } from './stealth';
import { type LightChange, type LightOrb, illuminates } from './light';
import { castingLevel, spellRank } from './progression';
import { type BlockOption, blockDamage } from './shield';
import { type RayFire, burnAtTurnEnd } from './fire-ray';
import { ignoresVolley, inPointBlank } from './point-blank';
import { takingCover } from './cover';
import { breakFlask } from './bombs';
import { chargedWeapon, runeOn, runicCount, surgeDice, surgeSummary, usesWeapon } from './weapon-spells';
import { persistentDamage } from './persistent';

interface Shove { path: Pt[]; hazard?: Hazard }
type Direction = 'away' | 'toward' | { toward: Pt };
type Cause = 'playback' | 'express' | 'oil' | 'reaction' | 'parting';
interface Fall { id: string; round: number; damage: number; crit: boolean; attacker?: string; cause?: Cause }

export type Tone = 'info' | 'good' | 'bad' | 'crit' | 'turn' | 'magic';
export type Maneuver = 'shove' | 'trip' | 'grapple';
export type SignatureMove = 'gate' | 'cups' | 'cornered' | 'encore' | 'foretold';
export type GameEvent =
  | { t: 'log'; text: string; detail?: string; tone: Tone }
  | { t: 'letters'; id: string; targets: string[] }
  | { t: 'rope'; id: string; target: string }
  | { t: 'lift'; id: string; target: string; silver: number }
  | { t: 'ticket'; id: string; dog: string }
  | { t: 'fork'; id: string; clock: string }
  | { t: 'trolley'; id: string }
  | { t: 'belt' }
  | { t: 'winch'; id: string }
  | { t: 'short-hinge'; id: string; target: string }
  | { t: 'return-call'; id: string; target: string }
  | { t: 'record'; id: string; wide: boolean }
  | { t: 'playback'; id: string; cells: readonly Pt[] }
  | { t: 'round'; round: number }
  | { t: 'turn'; id: string }
  | { t: 'step'; id: string; to: Pt; kind: 'walk' | 'step' | 'forced' | 'crawl' | 'vault' | 'return' | 'fold'; over?: string; leaving?: string }
  | { t: 'kingfisher'; id: string; target: string }
  | { t: 'snapshot'; id: string }
  | { t: 'shadow'; id: string; torn: boolean }
  | { t: 'star-show'; id: string; targets: string[] }
  | { t: 'gust'; id: string; targets: string[] }
  | { t: 'stop-bell'; id: string; targets: string[] }
  | { t: 'parade'; id: string; targets: string[] }
  | { t: 'stormjar'; id: string; targets: string[] }
  | { t: 'bellwire'; id: string }
  | { t: 'signature'; id: string; move: SignatureMove; targets: string[] }
  | { t: 'exchange'; id: string; target: string; onFoot?: true }
  /** Over an edge and back. The body ends where it started. */
  | { t: 'plunge'; id: string; to: Pt; edge: Pt; flat: boolean }
  | { t: 'maneuver'; move: Maneuver; id: string; target: string; degree: Degree }
  | ({ t: 'swing'; id: string; attack: Attack; second?: SwingTarget; /** Swung by somebody already falling. */ parting?: boolean } & SwingTarget)
  | { t: 'splash'; id: string; type: DamageType; cells: Pt[] }
  | { t: 'dodge'; id: string; splash?: boolean }
  | { t: 'knots'; id: string; target: string; saved: boolean }
  | { t: 'block'; id: string; target: string; amount: number; source?: string; magic?: true }
  | { t: 'hurt'; source?: string; cause?: Cause; id: string; amount: number; /** Without the part that landed on somebody with nothing left to lose. */ dealt: number; type: DamageType; crit: boolean }
  | { t: 'healed'; remedy?: 'tiffin' | 'mail-tube' | 'rescue-lamp'; source?: string; id: string; amount: number }
  | { t: 'cast'; id: string; spell: string; targets: string[]; cells: Pt[]; point?: Pt }
  | { t: 'move-light'; id: string; slot: number; to?: Pt; carrier?: string }
  | { t: 'float'; id: string; text: string; tone: Tone }
  | { t: 'down'; source?: string; id: string }
  | { t: 'died'; source?: string; id: string }
  | { t: 'revived'; id: string }
  | { t: 'arrive'; id: string }
  | { t: 'fled'; id: string }
  /** A train is called down a lane, and then it comes. */
  | { t: 'called'; id: string; row: number }
  | { t: 'routed'; id: string; row: number }
  | { t: 'express'; row: number }
  /** Oil catching fire. */
  | { t: 'blaze'; cells: Pt[] }
  /** Lightning running through water. */
  | { t: 'spread'; from: string; to: string[] }
  | { t: 'pose'; id: string; pose: 'block' | 'interact' | 'cheer' | 'taunt' | 'throw' | 'retch' }
  | { t: 'over'; winner: 'party' | 'foe' };

export type Reaction = { kind: 'reaction'; id: string; name: string; prompt: string; blocks?: [BlockOption, BlockOption] };
export type Ask = { kind: 'turn'; id: string } | Reaction;
export type Step = { event: GameEvent } | { ask: Ask };
export type Answer = Command | boolean | undefined;
/** The whole fight is one generator. It yields events to show and questions to answer. */
export type Flow<T = void> = Generator<Step, T, Answer>;

export type Adjustment = { type: DamageType; kind: 'immune' } | { type: DamageType; kind: 'resist' | 'weak'; amount: number };
export interface DamagePart { amount: number; type: DamageType; label?: string }
export interface CheckResult { die: number; total: number; dc: number; degree: Degree; detail: string }
export interface Incapacitation { rank: number; improved: boolean; immune: string | null }

function resolveCheck(die: number, bonus: number, dc: number, notes: string[], base: number): CheckResult {
  const total = die + bonus;
  return { die, total, dc, degree: degreeOf(die, total, dc), detail: `d20 ${die} ${signed(base)}${notes.length ? ` (${notes.join(', ')})` : ''} = ${total} vs ${dc}` };
}

function modifiedStat(base: number, mods: ReturnType<typeof stack>) {
  return { total: base + mods.total, used: mods.used, notes: mods.used.map(x => `${signed(x.value)} ${x.label}`) };
}
type ArmorClass = ReturnType<typeof modifiedStat>;

interface SwingTarget { target: string; degree: Degree; crossfire?: number }
interface StrikeAim {
  foe: Creature; roll: ReturnType<Encounter['prepareAttackRoll']>; offGuard: boolean;
  ac: ArmorClass; crossfire: number; degree: Degree; detail: string; missedSight?: boolean;
}
interface SharedDamage { rolls: Map<string, number>; momentum: string | undefined }
export interface StrikeOptions { swipe?: boolean; rangedSpell?: boolean; huntersAim?: boolean; /** Preview of the second blow in a pair. */ followThrough?: boolean; afterReload?: boolean; runUp?: number; map?: number; extraDie?: boolean; offGuard?: boolean; bonus?: Mod[]; countAs?: number; keepMapOnMiss?: boolean; reaction?: boolean; /** Swung by somebody already falling. */ parting?: boolean; hold?: boolean; label?: string }
export interface StrikeResult { degree: Degree; parts: DamagePart[]; dealt: number }

export interface Lighting { dim: boolean; lamps: Pt[] }

/** How the party wins. Dropping everyone always works. */
export type Goal = { kind: 'trolley'; start: Pt } | { kind: 'relay'; sites?: CableSites } | { kind: 'winch'; sites?: readonly Pt[] } | { kind: 'signal'; sites?: readonly [Pt, Pt]; shoal?: true; belt?: Belts; fetch?: true } | { kind: 'slay'; quarter?: true } | { kind: 'leader'; id: string } | { kind: 'hold'; rounds: number; /** Somebody who has to live through it too. */ guard?: string; /** Wave Ray’s passengers through during a gap between waves. */ stairs?: true; /** Actions lost by machines on the track when Mila rings. */ stopBell?: 2 | 3 };
export const ENCOUNTER_RULES = {
  socialChecks: true, escape: true, greaterCover: true, coverDuration: true, areaCover: true, defensiveReactions: true, proneMovement: true, gripChecks: true, sickness: true, dcModifiers: true, channels: true,
  incapacitation: true, sleep: true, stealth: true, spellSight: true, lightOrbs: true, seek: true, barrage: true, spellShield: true, fireRay: true, ancientBlood: true, monsterHunter: true, guidance: true, effectDuration: true, rangeIncrements: true, splash: true,
  heritageResistance: true, assistedRecovery: true, weaponSurge: true, runicWeapon: true, huntersAim: true, pointBlank: true, reloads: true, spellshape: true, auras: true, sureStrike: true, swipe: true, medicine: true,
} as const;
type EncounterRules = Partial<typeof ENCOUNTER_RULES>;
interface Terms { rules?: EncounterRules; goal?: Goal; late?: { c: Creature; round: number }[] }

/** Something spilled. Water carries lightning, and oil burns. */
export interface Spill { kind: 'water' | 'oil'; cells: ReadonlySet<string>; dc: number; magical?: true; /** The last round it burns in, once it's alight. */ until?: number }
/** How far lightning runs through water, in feet, and how long oil burns. */
const CARRY = 15, BURNS = 2, BLAZE = 6;

/** How many rows an express takes up. */
export const LANE = 3;

export class Encounter {
  readonly orbs: LightOrb[] = [];
  private readonly ancientBlood = new Set<Creature>();
  round = 0;
  readonly playback = new Playback();
  readonly winding = new Winding();
  readonly timeCards = new TimeCards();
  signaledMila = false;
  order: Creature[] = [];
  active: Creature | undefined;
  winner: 'party' | 'foe' | undefined;
  /** The driver accepted his card and stood down alive. */
  retired = false;
  reunited?: string;
  get ironJaw() {
    if (this.goal.kind !== 'leader') return;
    const jaw = this.get(this.goal.id);
    return has(jaw, 'jumper-cables') ? jaw : undefined;
  }
  get retiringDriver() {
    if (this.goal.kind !== 'leader') return undefined;
    const driver = this.get(this.goal.id);
    return has(driver, 'retirement') && has(driver, 'conducts') && alive(driver) ? driver : undefined;
  }
  spills: Spill[] = [];
  rayFires: RayFire[] = [];
  /** Squares with a live cable in them. */
  wires: Pt[] = [];
  /** Rebuilt from the same damage events when a fight resumes. */
  lastFall?: Fall;
  /** The top row of the lane an express is about to come down. */
  express: number | null = null;
  /** The emergency switch works once for the entire party. */
  switched = false;
  /** Where the busker is standing, if there is one. */
  pitch: Pt | null = null;
  private taken = new Set<string>();
  private delayed = new Set<string>();
  readonly rules: EncounterRules;
  readonly goal: Goal;
  readonly relay?: Relay;
  readonly winch: readonly Pt[];
  pulls = 0;
  get operator() {
    if (!this.winch.length) return;
    return this.creatures.find(c => isHero(c) && canAct(c) && this.winch.some(p => key(c.pos) === key(p)));
  }
  readonly signals: Signal[];
  readonly belt?: MemoryBelt;
  readonly tickets?: TicketRoll;
  readonly trolley?: Trolley;
  /** A single token, passed between the crew. Powered-down machines leave at positive HP. */
  paidWasher?: string;
  get sockQuarter() { return this.goal.kind === 'slay' && this.goal.quarter === true && !this.paidWasher; }
  get shoal() { return this.goal.kind === 'signal' && this.goal.shoal === true; }
  get shoalLeft() {
    return this.creatures.filter(x => x.side === 'foe' && alive(x)).length + this.late.filter(x => x.c.side === 'foe').length;
  }
  /** Only one bell at a time. A ray called early must land close enough to unbuckle. */
  waitingRay(caller: Creature) {
    if (!this.shoal || !this.signaled || !isHero(caller) || this.enemies(caller).length) return;
    const next = this.late.filter(x => x.c.side === 'foe').sort((a, b) => a.round - b.round)[0];
    if (!next) return;
    const { c } = next;
    const spot = this.arrivalSpot(c, p => this.inReach(c, caller, 5, p));
    return { next, spot };
  }

  *callRay(caller: Creature): Flow {
    const waiting = this.waitingRay(caller);
    if (!waiting?.spot) return;
    const { next, spot } = waiting;
    yield { event: { t: 'pose', id: caller.id, pose: 'interact' } };
    yield this.log(caller.name + ' rings twice. A bell answers under the water.', 'good');
    this.late.splice(this.late.indexOf(next), 1);
    yield* this.arrive(next.c, spot);
  }

  /** Like foes fleeing at victory, a ray leaves the board at positive HP.
   * Neither the purse nor the story should count it among the fallen. */
  *freeRay(ray: Creature, helper?: Creature): Flow {
    if (!this.shoal || !this.signaled || ray.side !== 'foe' || !alive(ray)) return;
    if (helper) yield { event: { t: 'pose', id: helper.id, pose: 'interact' } };
    ray.dead = true;
    this.checkOver();
    yield this.log(helper ? `${helper.name} slips off the harness. ${ray.name} swims free.` : `Fin rings the channel bell. ${ray.name} follows her out.`, 'good');
    yield { event: { t: 'fled', id: ray.id } };
  }
  get signaled() { return this.signals.length > 0 && this.signals.every(s => s.lit); }
  nearbySignal(at: Pt) {
    return this.signals.find(s => !s.lit && distance(at, s.at) <= 5 && this.grid.sees(at, s.at));
  }
  /** Foes who haven't turned up yet. */
  late: { c: Creature; round: number }[];
  private readonly opposition: number;

  constructor(readonly grid: Grid, readonly creatures: Creature[], readonly rng: Rng, readonly lighting: Lighting = { dim: false, lamps: [] }, terms: Terms = {}) {
    this.rules = terms.rules ?? ENCOUNTER_RULES;
    this.goal = terms.goal ?? { kind: 'slay' }; this.late = terms.late ?? [];
    if (this.goal.kind === 'signal' && this.goal.fetch) this.tickets = new TicketRoll();
    if (this.goal.kind === 'trolley') this.trolley = new Trolley(grid, this.goal.start);
    this.winch = this.goal.kind !== 'winch' ? [] : this.goal.sites ?? winchSites(grid, [...creatures, ...this.late.map(l => l.c)]);
    if (this.goal.kind === 'signal' && this.goal.belt) this.belt = new MemoryBelt(this.goal.belt);
    this.signals = this.goal.kind !== 'signal' ? [] : this.goal.sites?.map(at => ({ at, lit: false }))
      ?? signalSites(grid, [...creatures, ...this.late.map(l => l.c)]);
    if (this.goal.kind === 'relay') {
      const ends = this.goal.sites ?? cableSites(this);
      if (ends) this.relay = new Relay(...ends);
    }
    this.opposition = creatures.filter((c) => c.side === 'foe').length + this.late.length;
  }

  get(id: string): Creature {
    const c = this.creatures.find((x) => x.id === id);
    if (!c) throw new Error(`No creature ${id}`);
    return c;
  }
  enemies(c: Creature) { return this.creatures.filter((x) => x.side !== c.side && alive(x)); }
  allies(c: Creature) { return this.creatures.filter((x) => x.side === c.side && x !== c && !x.dead); }
  /** The same range and sight check for inspecting the thread and catching a blow. */
  knotGuard(target: Creature) {
    if (!target.guardedBy) return;
    const friend = this.allies(target).find(c => c.id === target.guardedBy);
    if (!friend) return;
    const blocked = target.used.has('two-knots') ? 'Used this fight'
      : target.hp <= 0 ? target.name + ' is down'
      : !canAct(friend) ? friend.name + ' is unable to act'
      : this.gap(friend, target) > 10 ? 'Get within 10 feet'
      : !this.sees(friend, target) ? 'Out of sight' : null;
    return { friend, blocked };
  }
  space(c: Creature) { return c.size === 'large' ? 2 : 1; }
  center(c: Creature): Pt {
    const offset = (this.space(c) - 1) / 2;
    return offset ? { x: c.pos.x + offset, y: c.pos.y + offset } : c.pos;
  }
  cells(c: Creature, at = c.pos) { return footprint(at, this.space(c)); }

  /** Feet between the nearest edges of two bodies. */
  gap(a: Creature, b: Creature, from = a.pos): number {
    let best = Infinity;
    for (const p of this.cells(a, from)) for (const q of this.cells(b)) best = Math.min(best, distance(p, q));
    return best;
  }
  inReach(a: Creature, b: Creature, reach: number, from = a.pos): boolean {
    for (const p of this.cells(a, from)) for (const q of this.cells(b)) if (Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y)) * 5 <= reach && this.grid.sees(p, q)) return true;
    return false;
  }
  sees(a: Creature, b: Creature, from = a.pos) { return this.cells(a, from).some((p) => this.cells(b).some((q) => this.grid.sees(p, q))); }

  occupant(p: Pt, except?: Creature, moved?: ReadonlyMap<Creature, Pt>) {
    return this.creatures.find((c) => c !== except && !c.dead && this.cells(c, moved?.get(c)).some((q) => q.x === p.x && q.y === p.y));
  }

  walks(c: Creature, budget: number, from = c.pos, parity = c.turn.diagonal, passFoes = false): Map<string, Walk> {
    const ignore = new Set<Terrain>();
    if (has(c, 'river-stride')) ignore.add('water');
    if (has(c, 'ink-swimmer')) ignore.add('ink');
    if (has(c, 'rock-runner')) ignore.add('rubble');
    if (has(c, 'wildwood-halfling')) ignore.add('undergrowth');
    return reachable({
      grid: this.grid, from, space: this.space(c), budget, ignore, parity, risky: (a, b) => !!this.slickAt(a, b) || this.burning(c, b),
      occupancy: (p) => { const o = this.occupant(p, c); return !o ? 'free' : passFoes || o.side === c.side || !alive(o) ? 'pass' : 'block'; },
    });
  }

  /** Splits a long walk into Strides, each ending somewhere legal. Null when it takes more than `most`. */
  journey(c: Creature, to: Pt, most: number): Walk[] | null {
    const speed = this.speed(c), whole = this.walks(c, speed * most).get(key(to));
    if (!whole || whole.path.length < 2) return null;
    const legs: Walk[] = [];
    let at = 0, parity = c.turn.diagonal;
    while (at < whole.path.length - 1) {
      const near = this.walks(c, speed, whole.path[at]!, parity);
      let next = whole.path.length - 1;
      while (next > at && !near.has(key(whole.path[next]!))) next--;
      if (next === at || legs.length === most) return null;
      const leg = near.get(key(whole.path[next]!))!;
      parity += leg.path.filter((p, i) => i > 0 && p.x !== leg.path[i - 1]!.x && p.y !== leg.path[i - 1]!.y).length;
      legs.push(leg); at = next;
    }
    return legs;
  }

  speed(c: Creature) { return Math.max(5, c.speed + this.mods(c, 'speed').total - (this.relay?.holder === c ? 10 : 0)); }

  isLit(p: Pt, change?: LightChange): boolean {
    if (this.signals.some(s => s.lit && distance(s.at, p) <= 20)) return true;
    if (!this.lighting.dim || this.lighting.lamps.some((l) => distance(l, p) <= 20)) return true;
    if (change?.add && illuminates(this.grid, change.add, p)) return true;
    const walk = change?.walk;
    if (this.orbs.some(o => o !== change?.remove && illuminates(this.grid, o, p, walk))) return true;
    return this.creatures.some(c => c.effects.some(e => e.id === 'light') && distance(c === walk?.who ? walk.to : c.pos, p) <= 20);
  }

  /** The flat check needed to affect a target you can't see clearly, or 0. */
  flatDc(from: Creature, to: Creature): number {
    return visibilityCheck(this, from, to)?.dc ?? 0;
  }

  prepareAttackRoll(c: Creature, target: Creature, mods: ReturnType<typeof stack>, options: StrikeOptions & { path?: Pt[] } = {}) {
    const effect = c.effects.find(f => f.id === 'sure-strike');
    const second = this.rules.sureStrike && options.followThrough;
    const sure = !!effect && !second;
    // Sixpence’s Band grants the same two dice, but only the spell expires this turn.
    const spell = !!(this.rules.sureStrike && sure && effect?.expires);
    const penalty = mods.used.find(m => m.type === 'circumstance' && m.value < 0);
    const sight = visibilityCheck(this, c, target, options.path);
    const check = sure || (options.huntersAim && sight?.concealed) ? null : sight;
    const ignored = [spell && penalty?.label, spell && sight && (sight.concealed ? 'concealment' : sight.why.toLowerCase()),
      options.huntersAim && !sure && sight?.concealed && 'concealment',
      options.huntersAim && this.cover(c, target) === 1 && 'lesser cover'].filter(Boolean);
    const bypass = ignored.length ? 'Ignores ' + ignored.join(' and ') : undefined;
    const luck = second && effect ? Number(c.effects.some(f => f.id === 'inspired')) : fortune(c, sure);
    return { sure, spell, check, bypass, luck, penalty: penalty?.value ?? 0,
      mods: spell && penalty ? stack(mods.used.filter(m => m !== penalty)) : mods };
  }

  rollAttack(c: Creature, roll: ReturnType<Encounter['prepareAttackRoll']>, base: number, bonus: number, dc: number, notes: string[]) {
    const luck = this.luck(c, roll.sure);
    if (!roll.spell) return { result: this.check(bonus, dc, notes, base, luck), dice: '' };
    const first = this.d20(), second = luck ? this.d20() : null;
    const die = second === null ? first : Math.max(first, second);
    const dice = second === null ? ' · Sure Strike cancels misfortune' : ` · Sure Strike rolled ${first} and ${second}`;
    return { result: resolveCheck(die, bonus, dc, notes, base), dice };
  }

  hiddenFrom(c: Creature, observer: Creature) {
    return c.effects.some(f => f.id === 'hidden' && (f.observers ?? f.note?.split(' '))?.includes(observer.id));
  }

  flanked(target: Creature, attacker: Creature, reach: number): boolean {
    if (!this.inReach(attacker, target, reach)) return false;
    return this.creatures.some((ally) => ally !== attacker && ally.side === attacker.side && canAct(ally) && !condition(ally, 'restrained') &&
      ally.attacks.some((a) => a.melee && this.inReach(ally, target, a.reach)) &&
      this.cells(attacker).some((p) => this.cells(ally).some((q) => opposite(p, q, target.pos, this.space(target)))));
  }

  offGuardReason(target: Creature, attacker: Creature, attack?: { melee: boolean; reach: number }, options: StrikeOptions = {}): string | null {
    if (options.offGuard) return 'off-guard';
    if (isOffGuard(target)) return (['unconscious', 'prone', 'restrained', 'grabbed', 'blinded', 'off-guard'] as const).find((x) => condition(target, x)) ?? 'off-guard';
    if (attack?.melee && this.flanked(target, attacker, attack.reach)) return 'flanked';
    const revealsFirst = options.followThrough || options.afterReload || options.rangedSpell !== undefined || options.runUp !== undefined;
    if (this.hiddenFrom(attacker, target) && !(this.rules.stealth && revealsFirst)) return 'attacker hidden';
    if (has(attacker, 'surprise-attack') && this.round === 1 && !target.acted) return 'surprise attack';
    if (has(attacker, 'dread-striker') && condition(target, 'frightened')) return 'afraid of you';
    if (attack?.melee && target.effects.some(e => e.id === 'feinted-all' ||
      (e.id === 'feinted' && (e.note === 'everyone' || e.source === attacker.id) && !(options.followThrough && e.note === 'next')))) return 'feint';
    if (attack?.melee && target.effects.some(e => e.id === 'failed-feint' && e.source === attacker.id)) return 'failed feint';
    if (target.effects.some(e => e.source === attacker.id && (e.id === 'snagged' || (e.id === 'tumbled' && !options.followThrough)))) return 'off balance';
    return null;
  }

  mods(c: Creature, stat: Stat, ctx: { ability?: Ability; skill?: Skill; target?: Creature; traits?: readonly string[]; extra?: Mod[]; withoutGuidance?: boolean; roll?: boolean } = {}) {
    const list: Mod[] = [...(ctx.extra ?? [])];
    let guidance: Mod | undefined;
    const add = (type: Mod['type'], value: number, label: string) => list.push({ stat, type, value, label });
    const isCheck = stat !== 'damage' && stat !== 'speed';
    if (isCheck) {
      add('status', -condition(c, 'frightened'), 'frightened');
      add('status', -condition(c, 'sickened'), 'sickened');
    }
    const ability = ctx.ability ?? (ctx.skill ? SKILLS[ctx.skill] : undefined);
    const keyed = stat === 'attack' || stat === 'skill' || stat === 'dc';
    if (stat === 'ac' || stat === 'ref' || (keyed && ability === 'dex')) add('status', -condition(c, 'clumsy'), 'clumsy');
    if ((keyed || stat === 'damage') && ability === 'str') add('status', -condition(c, 'enfeebled'), 'enfeebled');
    if (stat === 'attack' && condition(c, 'prone')) add('circumstance', -2, 'prone');
    if (condition(c, 'unconscious') && (stat === 'ac' || stat === 'ref' || stat === 'perception')) add('status', -4, 'unconscious');
    for (const e of c.effects) for (const m of e.mods ?? []) if ((Array.isArray(m.stat) ? m.stat : [m.stat]).includes(stat)) {
      if (e.id === 'guidance') {
        if (ctx.withoutGuidance) continue;
        if (this.rules.guidance) {
          if (ctx.roll) guidance = m;
          continue;
        }
      }
      if (e.id === 'monster-hunter' && (!ctx.roll || e.source !== ctx.target?.id)) continue;
      if (e.id === 'charmed' && ctx.target?.id !== e.source) continue;
      if (e.id === 'mind-warded' && !ctx.traits?.includes('mental')) continue;
      if (e.id === 'anthem' && stat === 'will' && !ctx.traits?.includes('fear')) continue;
      list.push(m);
    }
    if (stat === 'attack' && this.rules.auras) {
      if (auraSource(this, c, 'bless')) add('status', 1, 'bless');
      if (auraSource(this, c, 'bane')) add('status', -1, 'bane');
    } else if (stat === 'attack') {
      if (this.creatures.some((x) => x.side === c.side && !x.dead && x.effects.some((e) => e.id === 'bless') && this.gap(x, c) <= 15)) add('status', 1, 'bless');
      const bane = c.effects.find((e) => e.id === 'bane');
      if (bane && this.gap(this.get(bane.source), c) <= 10) add('status', -1, 'bane');
    }
    // On a tie, keep the lasting status bonus and save Guidance for another roll.
    if (guidance) list.push(guidance);
    return stack(list);
  }

  dc(c: Creature, kind: 'class' | 'spell' | 'stench' | 'imp-venom' | 'filth-wave') {
    const offset = { class: 0, stench: -1, 'imp-venom': 1, 'filth-wave': 2 };
    const base = kind === 'spell' ? c.caster!.dc : c.classDc + offset[kind];
    if (!this.rules.dcModifiers) {
      // Venom and Filth Wave used fixed DCs before difficulty and growth applied to them.
      return modifiedStat(kind === 'imp-venom' ? 16 : kind === 'filth-wave' ? 17 : base, stack([]));
    }
    return modifiedStat(base, this.mods(c, 'dc', { ability: kind === 'class' ? c.keyAbility : undefined }));
  }

  ac(target: Creature, attacker?: Creature, attack?: { melee: boolean; reach: number }, options: StrikeOptions = {}) {
    const extra: Mod[] = [];
    const reason = attacker ? this.offGuardReason(target, attacker, attack, options) : isOffGuard(target) ? 'off-guard' : null;
    if (this.round === 1 && !target.acted && has(target, 'first-watch')) extra.push({ stat: 'ac', type: 'circumstance', value: 1, label: 'First Watch' });
    if (has(target, 'side-by-side') && this.allies(target).some(a => canAct(a) && this.inReach(a, target, 5))) {
      extra.push({ stat: 'ac', type: 'status', value: 1, label: 'Side by Side' });
    }
    if (reason) extra.push({ stat: 'ac', type: 'circumstance', value: -2, label: reason });
    if (this.rules.proneMovement && (attack?.melee === false || options.rangedSpell) && condition(target, 'prone') && takingCover(target)) {
      extra.push({ stat: 'ac', type: 'circumstance', value: 4, label: 'prone cover' });
    }
    if (target.shield?.raised && !shieldBroken(target.shield)) extra.push({ stat: 'ac', type: 'circumstance', value: target.shield.ac, label: 'shield' });
    if (attacker) {
      const cover = this.cover(attacker, target);
      if (cover && !(options.huntersAim && cover === 1)) extra.push({ stat: 'ac', type: 'circumstance', value: cover, label: cover === 1 ? 'lesser cover' : cover === 4 ? 'greater cover' : 'cover' });
      if (has(target, 'outwit') && attacker.effects.some((e) => e.id === 'prey' && e.source === target.id)) extra.push({ stat: 'ac', type: 'circumstance', value: 1, label: 'outwit' });
    }
    return modifiedStat(target.ac, this.mods(target, 'ac', { extra }));
  }

  private reactionAC(target: Creature, ac: ArmorClass, value: number, label: string) {
    // Use the original AC modifiers. A Feint or hidden attacker may already have lost its effect.
    const type = this.rules.defensiveReactions ? 'circumstance' : 'untyped';
    return modifiedStat(target.ac, stack([...ac.used, { stat: 'ac', type, value, label }]));
  }

  *defendAttack(target: Creature, attacker: Creature, name: string, attack?: Attack, options: StrikeOptions = {}): Flow<ArmorClass> {
    const ac = this.ac(target, attacker, attack, options);
    if (!has(target, 'nimble-dodge') || !this.canReact(target)) return ac;
    if (this.rules.defensiveReactions) {
      if (condition(target, 'blinded') || this.hiddenFrom(attacker, target) || !this.sees(target, attacker)) return ac;
    } else if (!attack) return ac;
    const dodge = this.reactionAC(target, ac, 2, 'Nimble Dodge');
    if (dodge.total <= ac.total || !(yield* this.ask(target, 'Nimble Dodge', `${attacker.name} uses ${name}. Raise AC from ${ac.total} to ${dodge.total} for this attack?`))) return ac;
    this.spendReaction(target);
    return dodge;
  }

  /** Forecast cover on one destination square, without relocating anyone. */
  acrossCover(c: Creature, at = c.pos) {
    return this.enemies(c).filter(x => this.gap(c, x, at) > 5 && this.grid.coverBetween(x.pos, at) && this.sees(c, x, at));
  }

  /** Recheck the angle for each attack. A body gives lesser cover and
   * only an intervening obstacle can turn a crouch into greater cover. */
  cover(from: Creature, to: Creature, a = from.pos): 0 | 1 | 2 | 4 {
    if (this.gap(from, to, a) <= 5) return 0;
    const b = to.pos;
    if (this.grid.coverBetween(a, b)) {
      const active = takingCover(to);
      return this.rules.greaterCover && active && active.note !== 'prone' ? 4 : 2;
    }
    return this.grid.trace(a, b, (_, p) => { const o = this.occupant(p); return !!o && o !== from && o !== to && alive(o); }) ? 1 : 0;
  }

  mapPenalty(c: Creature, attack: { traits: readonly string[] }, target?: Creature, attacks = c.turn.attacks): number {
    if (attacks === 0) return 0;
    const agile = attack.traits.includes('agile');
    const later = attacks > 1;
    if (target && has(c, 'flurry') && target.effects.some((e) => e.id === 'prey' && e.source === c.id)) return later ? (agile ? -4 : -6) : agile ? -2 : -3;
    return later ? (agile ? -8 : -10) : agile ? -4 : -5;
  }

  private weaponRange(c: Creature, attack: Attack, target: Creature) {
    if (!attack.range) return null;
    const gap = this.gap(c, target);
    const band = Math.ceil(gap / attack.range);
    const prey = has(c, 'hunt-prey') && target.effects.some(f => f.id === 'prey' && f.source === c.id);
    const ignored = prey && (band === 2 || !this.rules.rangeIncrements) ? 1 : 0;
    return { gap, band, prey, penalty: -2 * Math.max(0, band - 1 - ignored) };
  }

  attackBonus(c: Creature, attack: Attack, target: Creature, o: StrikeOptions = {}) {
    const surge = this.weaponSurge(c, attack, o.followThrough);
    const range = this.weaponRange(c, attack, target);
    const roll = this.strikeRoll(c, attack, target, o, surge, range);
    const bonus = modifiedStat(attack.bonus, roll.mods);
    if (this.rules.rangeIncrements && range && range.band > 1) {
      const { gap, band, prey } = range;
      const clear = attack.range! * (prey ? 2 : 1);
      bonus.notes.push(band === 2 && has(c, 'hunt-prey')
        ? `${gap} ft · Hunt Prey ${prey ? 'ignores −2' : 'would remove −2'}`
        : `${gap} ft · no range penalty within ${clear} ft`);
    }
    return { ...bonus, roll };
  }

  weaponSurge(c: Creature, attack: Attack, followThrough = false) {
    if (attack.hand === 'body') return false;
    if (!this.rules.weaponSurge) return !followThrough && c.effects.some(f => f.id === 'weapon-surge');
    const weapon = chargedWeapon(c);
    return !!weapon && usesWeapon(weapon, attack) && (!followThrough || weapon.hand === 'off');
  }

  private rune(c: Creature, attack: Attack) {
    if (this.rules.runicWeapon) return runeOn(c, attack)?.rune ?? 0;
    return !attack.bomb && attack.hand !== 'body' && c.effects.some(e => e.id === 'runic-weapon') ? 1 : 0;
  }

  private weapon(c: Creature, attack: Attack) {
    return c.attacks.find(a => usesWeapon(a, attack)) ?? attack;
  }

  private strikeRoll(c: Creature, attack: Attack, target: Creature, o: StrikeOptions, surge: boolean, range = this.weaponRange(c, attack, target)) {
    const extra: Mod[] = [...(o.bonus ?? [])];
    const push = (type: Mod['type'], value: number, label: string) => extra.push({ stat: 'attack', type, value, label });
    if (surge) push('status', 1, 'weapon surge');
    if (!(this.rules.sureStrike && o.followThrough) && c.effects.some(f => f.id === BELLWIRE.id)) push('circumstance', -4, BELLWIRE.name);
    const signal = !o.followThrough && crossfireBonus(this, c, target);
    if (signal) push('circumstance', signal, 'Crossfire');
    if (attack.traits.includes('sweep') && !(this.rules.swipe && o.reaction)) {
      const weapon = this.weapon(c, attack);
      const changed = c.turn.swings.some(s => (!this.rules.swipe || s.weapon === weapon) && s.targets.some(id => id !== target.id));
      if (o.swipe || changed) push('circumstance', 1, 'sweep');
    }
    if (range) {
      if (range.penalty) push('untyped', range.penalty, 'range');
      if (attack.volley && range.gap <= attack.volley && !inPointBlank(c)) push('untyped', -2, 'volley');
    }
    const runic = this.rune(c, attack);
    if (runic) push('item', runic, 'runic weapon');
    const map = o.map ?? (o.reaction ? 0 : this.mapPenalty(c, attack, target));
    if (map) push('untyped', map, 'multiple attacks');
    const mods = this.mods(c, 'attack', { ability: attack.ability, target, extra, roll: !o.followThrough });
    return this.prepareAttackRoll(c, target, mods, o);
  }

  log(text: string, tone: Tone = 'info', detail?: string): Step { return { event: { t: 'log', text, tone, ...(detail ? { detail } : {}) } }; }
  float(c: Creature, text: string, tone: Tone = 'info'): Step { return { event: { t: 'float', id: c.id, text, tone } }; }

  *ask(c: Creature, name: string, prompt: string): Flow<boolean> {
    if (!isHero(c)) return true;
    return (yield { ask: { kind: 'reaction', id: c.id, name, prompt } }) === true;
  }

  spendReaction(c: Creature) {
    if (this.rules.spellshape) delete c.turn.shape;
    c.reaction = false;
    this.drop(c, 'watch');
    this.drop(c, 'guard-ally');
  }

  canReact(c: Creature) { return c.reaction && canAct(c) && !condition(c, 'stunned') && !condition(c, 'fleeing') && !has(c, 'zombie-slow') && !c.effects.some((e) => e.id === 'commanded' || e.id === 'kingfisher'); }

  d20(luck = 0) {
    let die = rollDie(this.rng, 20);
    if (luck) die = (luck > 0 ? Math.max : Math.min)(die, rollDie(this.rng, 20));
    return die;
  }

  check(bonus: number, dc: number, notes: string[] = [], base = bonus, luck = 0): CheckResult {
    return resolveCheck(this.d20(luck), bonus, dc, notes, base);
  }

  /** Uses up whatever is waiting to bend the next roll: 1 keeps the better of two, -1 the worse. A `sure` roll leaves a Hero Point for later. */
  luck(c: Creature, sure = false): number { const n = fortune(c, sure); if (!sure) this.drop(c, 'inspired'); this.drop(c, 'foretold'); return n; }

  *chooseGuidance(c: Creature, what: string, base: number, mods: ReturnType<typeof stack>, dc?: number): Flow<ReturnType<typeof stack>> {
    if (!this.rules.guidance) {
      this.drop(c, 'guidance');
      return mods;
    }
    const effect = c.effects.find(f => f.id === 'guidance');
    const bonus = effect?.mods?.find(m => mods.used.includes(m));
    if (!effect || !bonus) return mods;
    const total = base + mods.total;
    const expires = effect.source === c.id ? 'your next turn' : this.get(effect.source).name + '’s next turn';
    const change = dc === undefined ? '+1 on this shared roll' : `${signed(total - bonus.value)} → ${signed(total)} vs DC ${dc}`;
    if (bonus.type === 'status' && !(yield* this.ask(c, 'Guidance', `${what} · ${change}. No reaction needed. Ends at the start of ${expires}.`)))
      return stack(mods.used.filter(m => m !== bonus));
    this.drop(c, 'guidance', effect.source);
    return mods;
  }

  finishAttackRoll(c: Creature, target: Creature) {
    this.drop(c, 'monster-hunter', target.id);
    this.reveal(c);
  }

  *skillCheck(c: Creature, skill: Skill, dc: number, extra: Mod[] = []): Flow<CheckResult> {
    const base = c.skills[skill], name = skill[0]!.toUpperCase() + skill.slice(1);
    const m = yield* this.chooseGuidance(c, name, base, this.mods(c, 'skill', { skill, extra, roll: true }), dc);
    return this.check(base + m.total, dc, m.used.map(x => signed(x.value) + ' ' + x.label), base, this.luck(c));
  }

  private areaCover(c: Creature, origin?: Pt) {
    if (!origin) return 0;
    const active = takingCover(c);
    const raised = active && active.note !== 'prone';
    if (this.grid.trace(origin, this.center(c), cell => cell.cover)) return raised ? 4 : 2;
    return raised ? 2 : 0;
  }

  saveMods(c: Creature, save: Save, traits: readonly string[], source?: Creature, origin?: Pt, blood = false) {
    const extra: Mod[] = [];
    const push = (value: number, label: string) => extra.push({ stat: save, type: 'circumstance', value, label });
    if (has(c, 'forlorn') && traits.includes('emotion')) push(1, 'forlorn');
    if (has(c, 'well-versed') && traits.some((t) => ['auditory', 'illusion', 'linguistic', 'sonic', 'visual'].includes(t))) push(1, 'well-versed');
    if (save === 'ref') {
      const cover = this.rules.areaCover ? this.areaCover(c, origin) : source ? this.cover(source, c) : 0;
      if (cover >= 2) push(cover, cover === 4 ? 'greater cover' : 'cover');
    }
    if (save === 'ref' && traits.includes('metal-bane')) push(-1, 'metal armor');
    if (blood || (this.ancientBlood.has(c) && traits.includes('magical'))) push(1, 'ancient blood');
    return this.mods(c, save, { traits, extra, roll: true });
  }

  incapacitation(c: Creature, traits: readonly string[], caster?: Creature): Incapacitation | undefined {
    if (!traits.includes('incapacitation')) return;
    if (!this.rules.incapacitation) return { rank: 1, improved: c.level > 2, immune: null };
    const rank = caster ? spellRank(castingLevel(caster)) : 1;
    let immune = null;
    if (traits.includes('mental') && this.immuneTo(c, 'mental')) immune = 'Immune to mental effects';
    else if (traits.includes('sleep') && (this.immuneTo(c, 'sleep') || this.immuneTo(c, 'unconscious'))) immune = 'Immune to sleep';
    else if (traits.includes('visual') && (this.immuneTo(c, 'visual') || condition(c, 'blinded') || condition(c, 'unconscious'))) immune = 'Immune to visual effects';
    return { rank, improved: c.level > 2 * rank, immune };
  }

  private *reactToSave(c: Creature, save: Save, dc: number, traits: readonly string[], source?: Creature, origin?: Pt): Flow<ReturnType<typeof stack>> {
    const normal = this.saveMods(c, save, traits, source, origin);
    if (!has(c, 'ancient-blooded-dwarf') || !traits.includes('magical') || !this.canReact(c)) return normal;
    const boosted = this.saveMods(c, save, traits, source, origin, true);
    if (this.rules.ancientBlood && boosted.total <= normal.total) return normal;
    const prompt = this.rules.ancientBlood
      ? `${SAVE_NAMES[save]} ${signed(c.saves[save] + normal.total)} → ${signed(c.saves[save] + boosted.total)} vs DC ${dc}. Also helps other saves against magic this turn.`
      : `+1 to this ${SAVE_NAMES[save]} save? It uses up your reaction.`;
    if (!(yield* this.ask(c, 'Call on Ancient Blood', prompt))) return normal;
    this.spendReaction(c);
    if (this.rules.ancientBlood) this.ancientBlood.add(c);
    return boosted;
  }

  *save(c: Creature, save: Save, dc: number, traits: readonly string[], source?: Creature, origin?: Pt): Flow<Degree> {
    const guard = this.incapacitation(c, traits, source);
    if (guard?.immune) {
      yield this.log(`${c.name} · ${guard.immune}`);
      yield this.float(c, 'Immune');
      return 3;
    }
    const defense = yield* this.reactToSave(c, save, dc, traits, source, origin);
    const m = yield* this.chooseGuidance(c, SAVE_NAMES[save] + ' save', c.saves[save], defense, dc);
    const notes = m.used.map((x) => `${signed(x.value)} ${x.label}`);
    const luck = this.luck(c);
    let r = this.check(c.saves[save] + m.total, dc, notes, c.saves[save], luck);
    const canReroll = !guard || !this.rules.incapacitation || (!luck && !(guard.improved && r.degree === 1));
    if (r.degree < 2 && canReroll && has(c, 'halfling-luck') && !c.used.has('halfling-luck') && (yield* this.ask(c, 'Second chance', `${SAVE_NAMES[save]} save failed (${r.total} vs ${dc}). Reroll it?`))) {
      c.used.add('halfling-luck');
      r = this.check(c.saves[save] + m.total, dc, notes, c.saves[save]);
    }
    let degree = r.degree;
    const resolute = (has(c, 'gutsy-halfling') || has(c, 'forlorn')) && traits.includes('emotion');
    if (degree === 2 && (resolute || (has(c, 'haughty-obstinacy') && traits.includes('control')))) degree = 3;
    if (guard?.improved && degree < 3) {
      const before = DEGREE_NAMES[degree];
      degree = clampDegree(degree + 1);
      if (this.rules.incapacitation) r.detail += ` · Rank ${guard.rank} vs level ${c.level} · ${before} → ${DEGREE_NAMES[degree]}`;
    }
    if (degree === 0 && has(c, 'last-chance') && !c.used.has('last-chance')) {
      c.used.add('last-chance');
      degree = 1;
      yield this.log(`${c.name} uses Last Chance. The critical failure becomes a failure.`, 'good');
    }
    yield this.log(`${c.name}: ${SAVE_NAMES[save]} save, ${DEGREE_NAMES[degree]}`, degree >= 2 === (c.side === 'party') ? 'good' : 'bad', r.detail);
    yield this.float(c, ['Crit fail', 'Failed save', 'Saved', 'Crit save'][degree]!, degree >= 2 ? 'good' : 'bad');
    return degree;
  }

  apply(c: Creature, e: Effect) {
    if (e.condition && this.immuneTo(c, e.condition.id)) return false;
    if (e.condition?.id === 'unconscious') {
      if (this.rules.coverDuration) this.drop(c, 'cover');
      if (this.rules.pointBlank) this.drop(c, 'point-blank');
    }
    const i = c.effects.findIndex(x => x.id === e.id && (e.rune ? x.weapon === e.weapon : x.source === e.source));
    if (i >= 0) {
      const old = c.effects[i]!;
      if (e.condition && old.condition && old.condition.value > e.condition.value) return true;
      c.effects.splice(i, 1);
    }
    c.effects.push(e);
    return true;
  }
  immuneTo(c: Creature, x: string) {
    if (c.immune.includes(x)) return true;
    return c.traits.includes('mindless') && ['frightened', 'fleeing', 'mental'].includes(x);
  }
  *afflict(c: Creature, id: Condition, value: number, source: Creature, expires?: Expiry): Flow {
    if (!alive(c) || !this.apply(c, { id, name: id, source: source.id, condition: { id, value }, ...(expires ? { expires } : {}) })) return;
    const counted = !['prone', 'off-guard', 'grabbed', 'restrained', 'blinded', 'dazzled', 'fleeing', 'hidden', 'unconscious'].includes(id);
    yield this.float(c, id === 'stunned' && expires ? 'Stunned · one round' : `${id}${counted ? ` ${value}` : ''}`, 'bad');
    if (id === 'prone' || id === 'unconscious') this.releaseBy(c);
  }
  drop(c: Creature, id: string, source?: string) { c.effects = c.effects.filter((e) => e.id !== id || (source !== undefined && e.source !== source)); }
  releaseBy(c: Creature) { for (const x of this.creatures) x.effects = x.effects.filter(f => f.source !== c.id || !isHold(f)); }

  // ---- damage and healing ----

  persist(target: Creature, type: DamageType, dice: string) {
    if (!alive(target) || target.immune.includes(type)) return false;
    const current = target.persistent[type];
    if (current && (!this.rules.splash || averageOf(current) >= averageOf(dice))) return false;
    target.persistent[type] = dice;
    return true;
  }

  /** What gets through a target's immunities, weaknesses, and resistances. */
  soak(target: Creature, parts: DamagePart[]): { total: number; main: DamageType; adjustments: Adjustment[]; types: DamageType[]; physical: boolean } {
    const byType = new Map<DamageType, number>();
    for (const p of parts) byType.set(p.type, (byType.get(p.type) ?? 0) + Math.max(0, p.amount));
    let total = 0, main: DamageType = parts[0]?.type ?? 'bludgeoning', mainAmount = -1, physical = false;
    const adjustments: Adjustment[] = [];
    for (const [type, raw] of byType) {
      if (raw <= 0) continue;
      const undead = isUndead(target);
      if (target.immune.includes(type) || (type === 'mental' && this.immuneTo(target, 'mental')) || (type === 'void' && undead) || (type === 'vitality' && !undead)) { adjustments.push({ type, kind: 'immune' }); continue; }
      let amount = raw;
      const chilled = type === 'bludgeoning' && target.effects.some((e) => e.id === 'brittle') ? 1 : 0;
      const weak = Math.max(target.weak[type] ?? 0, chilled);
      if (weak) { amount += weak; adjustments.push({ type, kind: 'weak', amount: weak }); }
      const resist = Math.max(target.resist[type] ?? 0, target.resist.all ?? 0);
      if (resist) { amount = Math.max(0, amount - resist); adjustments.push({ type, kind: 'resist', amount: resist }); }
      if (amount > 0 && PHYSICAL.includes(type)) physical = true;
      total += amount;
      if (amount > mainAmount) { main = type; mainAmount = amount; }
    }
    return { total, main, adjustments, types: [...byType.keys()], physical };
  }

  *harm(target: Creature, parts: DamagePart[], source: Creature | undefined, o: { crit?: boolean; strike?: boolean; spellAttack?: boolean; magical?: boolean; treatment?: boolean; cause?: Cause } = {}): Flow<number> {
    const alreadyDown = target.hp === 0;
    if (target.dead || (alreadyDown && !(o.treatment && this.rules.medicine))) return 0;
    const { total: soaked, main, adjustments, types, physical: tookPhysical } = this.soak(target, parts);
    let total = soaked;
    const physical = this.rules.defensiveReactions ? tookPhysical : types.some(t => PHYSICAL.includes(t));
    if (total > 0 && this.canReact(target)) {
      const shield = target.shield;
      const attack = (o.strike || (this.rules.defensiveReactions && o.spellAttack)) && physical;
      const held = attack && has(target, 'shield-block') && shield?.raised && !shieldBroken(shield) ? shield : undefined;
      const magic = !!((o.strike && physical) || o.magical) && target.effects.some(f => f.id === 'shield-spell');
      if (held || magic) total = yield* blockDamage(this, target, target, total, source, held, magic);
    }
    // A strike gets one block. The target has first refusal, then any adjacent guards in party order.
    if (o.strike && physical && total > 0 && total === soaked) {
      for (const guard of this.allies(target)) {
        const shield = guard.shield;
        if (!shield || shieldBroken(shield) || !guard.effects.some(x => x.id === 'guard-ally' && x.note === target.id)) continue;
        if (!this.canReact(guard) || !this.inReach(guard, target, 5)) continue;
        total = yield* blockDamage(this, guard, target, total, source, shield);
        if (total < soaked) break;
      }
    }
    const shieldUsed = total < soaked;
    if (total > 0 && has(target, 'spare-coil') && !target.used.has('spare-coil')) {
      const blocked = Math.min(5, total);
      target.used.add('spare-coil');
      total -= blocked;
      yield this.log(`Frank’s Spare Coil absorbs ${blocked} damage for ${target.name}.`, 'good');
      yield this.float(target, `Coil −${blocked}`, 'good');
    }
    if (target.guardedBy && total > 0 && (target.hp - total) * 2 <= target.maxHp) {
      const guard = this.knotGuard(target);
      if (guard && !guard.blocked) {
        const { friend } = guard;
        const blocked = Math.min(4, total);
        const saved = total >= target.hp && total - blocked < target.hp &&
          !(has(target, 'orc-ferocity') && !target.used.has('orc-ferocity'));
        target.used.add('two-knots');
        total -= blocked;
        yield this.log(`${friend.name} shields ${target.name} with Two Knots, stopping ${blocked} damage.`, 'good');
        yield { event: { t: 'knots', id: friend.id, target: target.id, saved } };
        yield this.float(target, `Two Knots −${blocked}`, 'good');
      }
    }
    if (!shieldUsed && source && source.side !== target.side) total = yield* closeRanks(this, target, source, total);
    if (has(target, 'single-fare') && !target.used.has('single-fare') && target.hp > 0 && total >= target.hp) {
      total = target.hp - 1;
      yield this.log(`${target.name} holds on at 1 HP. A single fare guarantees a first turn.`, 'good');
      yield this.float(target, 'Single fare', 'good');
    }
    const promise = target.hp > 0 && total >= target.hp && target.effects.find(f => f.id === 'promised-return');
    if (promise) {
      this.drop(target, promise.id, promise.source);
      total = target.hp - 1;
    }
    const dealt = Math.min(target.hp, total);
    target.hp -= dealt;
    yield { event: { t: 'hurt', source: source?.id, ...(o.cause && { cause: o.cause }), id: target.id, amount: total, dealt, type: main, crit: !!o.crit } };
    const notes = adjustments.map(x => x.kind === 'immune' ? `immune to ${x.type}` :
      x.kind === 'weak' ? `weakness ${x.amount} to ${x.type}` : `resists ${x.amount} ${x.type}`);
    yield this.log(`${target.name} takes ${total} damage`, target.side === 'party' ? 'bad' : 'good', [parts.map((p) => `${p.amount} ${p.label ?? p.type}`).join(' + '), ...notes].join(', '));
    if (dealt > 0 && o.strike && source && source.side !== target.side && has(target, 'last-match') && !target.used.has('last-match')) {
      target.used.add('last-match');
      // A short flash must never replace a longer effect from the same hero.
      const dazzled = this.apply(source, { id: 'last-match', name: 'Pike’s Last Match', source: target.id,
        condition: { id: 'dazzled', value: 1 }, expires: { when: 'end', who: source.id, turns: 1 } });
      yield this.log(`Pike’s Last Match flashes. ${source.name} is ${dazzled ? 'dazzled' : 'immune'}.`, 'good');
      if (dazzled) yield this.float(source, 'Dazzled', 'bad');
    }
    if (total > 0 && target.effects.some(f => f.id === 'asleep')) {
      if (this.rules.sleep) yield* wake(this, target);
      else { this.drop(target, 'asleep'); yield this.log(`${target.name} wakes up`); }
    }
    if (promise) {
      yield this.log(`Promised Return saves ${target.name} at 1 HP.`, 'good');
      yield this.float(target, 'Promised Return', 'good');
      yield* this.heal(target, RETURN_HP, promise.name, this.get(promise.source));
    }
    if (alreadyDown) {
      if (total > 0) {
        target.dying = (target.dying || target.wounded) + 1;
        yield this.log(`${target.name} is dying ${target.dying}.`, 'bad');
        yield* this.checkDeath(target, source);
      }
    } else if (target.hp === 0) {
      yield* this.fall(target, source, !!o.crit);
      if (target.side === 'party' && !alive(target)) {
        this.lastFall = { id: target.id, round: this.round, damage: total, crit: !!o.crit && !!o.strike, attacker: source?.name, cause: o.cause };
      }
    }
    if (dealt > 0 && has(target, 'alleycat')) yield* hideCat(this, target);
    if (dealt > 0 && has(target, 'all-aboard') && !target.used.has('all-aboard')) {
      target.used.add('all-aboard');
      for (const friend of [target, ...this.allies(target)]) {
        if (alive(friend) && friend.hp < friend.maxHp && this.gap(target, friend) <= 15) yield* this.heal(friend, 15, 'All Aboard', target);
      }
    }
    if (source) for (const p of parts) if (p.amount > 0) yield* this.stir(target, p);
    return total;
  }

  private *fall(c: Creature, by: Creature | undefined, crit: boolean): Flow {
    if (has(c, 'orc-ferocity') && !c.used.has('orc-ferocity')) {
      c.used.add('orc-ferocity');
      c.hp = 1;
      c.wounded++;
      yield this.log(`${c.name} refuses to go down, wounded ${c.wounded}`, 'crit');
      yield this.float(c, 'Still up!', 'crit');
      return;
    }
    if (has(c, 'timetable') && !c.used.has('timetable')) {
      c.used.add('timetable');
      c.hp = Math.ceil(c.maxHp / 2);
      c.feats.add('nonstop');
      c.effects = c.effects.filter((e) => e.good);
      yield this.log(`${c.name} gets up, straightens the cap, and looks at the watch`, 'bad');
      yield this.float(c, 'Still on time', 'crit');
      return;
    }
    this.releaseBy(c);
    for (const foe of this.creatures) if (foe.side !== c.side) {
      if (alive(foe)) this.drop(foe, 'crossfire', c.id);
      this.drop(foe, 'monster-hunter', c.id);
    }
    if (!isHero(c)) {
      if (has(c, 'final-spite') && by && by.side !== c.side && this.inReach(c, by, 5)) {
        yield this.log(`${c.name} strikes once more as it falls`, 'bad');
        c.feats.delete('final-spite');
        yield* this.strike(c, c.attacks[0]!, by, { reaction: true, parting: true });
      }
      c.dead = true;
      yield this.log(`${c.name} ${isUndead(c) ? 'is destroyed' : 'is dead'}`, c.guest ? 'bad' : 'crit');
      yield { event: { t: 'died', source: by?.id, id: c.id } };
      if (by && has(by, 'youre-next') && this.canReact(by)) {
        const next = this.enemies(by).filter(x => this.rules.socialChecks ? !this.demoralizeBlocked(by, x, 60)
          : this.gap(by, x) <= 60 && this.sees(by, x)).sort((p, q) => this.gap(by, p) - this.gap(by, q))[0];
        if (next && (yield* this.ask(by, 'You’re Next', `Demoralize ${next.name} at +2?`))) { this.spendReaction(by); yield* this.demoralize(by, next, [{ stat: 'skill', type: 'circumstance', value: 2, label: 'You’re Next' }]); }
      }
    } else {
      c.dying = 1 + c.wounded + (crit ? 1 : 0);
      if (this.rules.proneMovement || this.rules.coverDuration) this.drop(c, 'cover');
      c.effects = c.effects.filter((e) => e.good !== undefined || e.id === 'light');
      if (this.rules.pointBlank) this.drop(c, 'point-blank');
      c.effects.push({ id: 'down', name: 'unconscious', source: c.id, condition: { id: 'unconscious', value: 1 } });
      c.effects.push({ id: 'prone', name: 'prone', source: c.id, condition: { id: 'prone', value: 1 } });
      if (c.shield) c.shield.raised = false;
      yield this.log(`${c.name} is down, dying ${c.dying}`, 'bad');
      yield { event: { t: 'down', source: by?.id, id: c.id } };
      if (this.active && this.active !== c) {
        this.order = this.order.filter((x) => x !== c);
        this.order.splice(this.order.indexOf(this.active), 0, c);
        this.taken.add(c.id);
      }
      for (const x of this.allies(c)) if (x.sworn === c.id && canAct(x) && this.apply(x, { id: 'sworn', name: `For ${c.name}`, source: c.id, good: true, mods: [{ stat: 'attack', type: 'status', value: 1, label: 'sworn' }, { stat: 'damage', type: 'status', value: 2, label: 'sworn' }] })) {
        yield this.log(`${x.name} sees ${c.name} fall, and stops being careful`, 'crit');
        yield this.float(x, `For ${c.name.split(' ')[0]}`, 'crit');
      }
      yield* this.checkDeath(c, by);
    }
    this.checkOver();
  }

  private *checkDeath(c: Creature, by?: Creature): Flow {
    if (c.dying < deathAt(c)) return;
    if (c.heroPoints && (yield* this.ask(c, 'Hero Point', `${c.name} is about to die. ${c.heroPoints > 1 ? `Spend all ${c.heroPoints} Hero Points` : 'Spend your last Hero Point'} to hold on?`))) {
      c.heroPoints = 0; c.dying = 0;
      yield this.log(`${c.name} refuses to die`, 'crit');
      yield this.float(c, 'Not today', 'good');
      return;
    }
    c.dead = true;
    yield this.log(`${c.name} dies`, 'bad');
    yield { event: { t: 'died', source: by?.id, id: c.id } };
    this.checkOver();
  }

  /** The same bonuses in a movement preview and at the end of the actual run. */
  healing(target: Creature, base: number) {
    const missing = target.maxHp - target.hp;
    const canHeal = !target.dead && base > 0 && missing > 0;
    const call = canHeal && has(target, 'house-call');
    const extra = canHeal && has(target, 'second-helping') && !target.used.has('second-helping');
    const amount = canHeal ? Math.min(missing, base + (call ? 2 : 0) + (extra ? 4 : 0)) : 0;
    return { amount, call, extra };
  }

  *heal(target: Creature, amount: number, label = '', source?: Creature, remedy?: 'tiffin' | 'mail-tube' | 'rescue-lamp'): Flow {
    if (target.dead) return;
    const before = target.hp;
    const result = this.healing(target, amount);
    if (result.call) label = [label, 'House Call +2'].filter(Boolean).join(' · ');
    if (result.extra) {
      target.used.add('second-helping');
      label = [label, 'Second Helping +4'].filter(Boolean).join(' · ');
    }
    target.hp += result.amount;
    // The party rail refreshes on the healing event, before the get-up animation.
    const revived = before === 0 && target.hp > 0;
    if (revived) {
      if (target.dying > 0) target.wounded++;
      target.dying = 0;
      this.drop(target, 'down');
    }
    yield { event: { t: 'healed', ...(remedy && { remedy }), source: source?.id, id: target.id, amount: target.hp - before } };
    if (target.hp > before) yield this.log(`${target.name} regains ${target.hp - before} HP`, target.side === 'party' ? 'good' : 'bad', label);
    if (this.rules.sleep && target.hp > before && sleeping(target)) yield* wake(this, target);
    if (target.hp > before && source && source.side === target.side && has(source, 'patchwork')) {
      this.apply(target, { id: 'patchwork', name: 'Patchwork Quilt', source: source.id, good: true,
        mods: [{ stat: 'ac', type: 'status', value: 2, label: 'Patchwork Quilt' }],
        expires: { when: 'start', who: source.id, turns: 1 } });
      yield this.float(target, 'Quilt · +2 AC', 'good');
    }
    if (revived) {
      if (condition(target, 'prone') && !condition(target, 'grabbed') && !condition(target, 'restrained')) {
        // Use the patient's loop first so a healer can still catch someone else.
        const stitch = [target, source].find(c => c && c.side === target.side && has(c, 'fox-stitch') && !c.used.has('fox-stitch'));
        if (stitch) {
          stitch.used.add('fox-stitch');
          this.rise(target);
          yield this.log(`Fox Stitch pulls ${target.name} to their feet.`, 'good');
        }
      }
      yield { event: { t: 'revived', id: target.id } };
      yield this.log(`${target.name} comes around, wounded ${target.wounded}`, 'good');
    }
  }

  /** Whether the foes are finished: all down, leaderless, or down to one small enough to know better. */
  private broken(): boolean {
    const { goal } = this, up = this.creatures.filter((c) => c.side === 'foe' && alive(c));
    if (goal.kind === 'leader' && !alive(this.get(goal.id))) return true;
    if (this.late.length) return false;
    const [last] = up;
    if (!last) return true;
    return goal.kind !== 'hold' && up.length === 1 && this.opposition >= 3 && last.level <= 1 && !last.traits.includes('mindless') && !isUndead(last) && this.creatures.filter((c) => c.side === 'party' && canAct(c)).length >= 2;
  }

  /** Brings in whoever is due, on the nearest free ground to where they were headed. */
  private *arrivals(): Flow {
    const due = this.late.filter((x) => x.round <= this.round);
    this.late = this.late.filter((x) => x.round > this.round);
    for (const { c } of due) {
      const spot = this.arrivalSpot(c);
      if (spot) yield* this.arrive(c, spot);
    }
  }

  private arrivalSpot(c: Creature, allowed?: (p: Pt) => boolean) {
    const spots = this.grid.cells.map((_, i) => ({ x: i % this.grid.w, y: Math.floor(i / this.grid.w) }));
    return (allowed ? spots.filter(allowed) : spots)
      .sort((p, q) => distance(p, c.pos) - distance(q, c.pos))
      .find(p => this.cells(c, p).every(q => this.grid.open(q) && !this.occupant(q)));
  }

  private *arrive(c: Creature, spot: Pt): Flow {
    c.pos = spot;
    this.creatures.push(c); this.order.push(c);
    yield { event: { t: 'arrive', id: c.id } };
    yield this.log(`${c.name} arrives`, 'bad');
    yield* checkBane(this);
  }

  /** A foe that takes the last hero down with it has still lost. */
  checkOver() {
    if (this.relay?.holder && !canAct(this.relay.holder)) this.relay.drop();
    if (this.winner) return;
    const { goal } = this;
    if (goal.kind === 'hold' && goal.guard && !alive(this.get(goal.guard))) this.winner = 'foe';
    else if (this.broken()) this.winner = 'party';
    else if (!this.creatures.some((c) => isHero(c) && alive(c))) this.winner = 'foe';
  }

  // ---- strikes ----

  *strike(c: Creature, attack: Attack, target: Creature, o: StrikeOptions & { second?: Creature } = {}): Flow<StrikeResult> {
    const miss: StrikeResult = { degree: 1, parts: [], dealt: 0 };
    if (!alive(target) || (!canAct(c) && !o.parting)) return miss;
    if (attack.requiresHold && !holdsTarget(c, target)) return miss;
    if (this.rules.coverDuration && takingCover(c)) this.drop(c, 'cover');
    if (attack.range && !o.reaction) {
      yield* this.provoke(c, 'shoots');
      if (!canAct(c)) return miss;
    }
    const surge = this.weaponSurge(c, attack);
    if (surge && this.rules.weaponSurge) attack = { ...attack, traits: [...attack.traits, 'sanctified'] };
    const bell = c.effects.find(f => f.id === BELLWIRE.id);
    const ready: StrikeAim[] = [];
    // Both defenses see the same opening, before the swing reveals the attacker or spends a bonus.
    for (const foe of o.second ? [target, o.second] : [target]) {
      const roll = this.strikeRoll(c, attack, foe, o, surge);
      const offGuard = this.offGuardReason(foe, c, attack, o) !== null;
      const ac = yield* this.defendAttack(foe, c, o.label ?? attack.name, attack, o);
      ready.push({ foe, roll, offGuard, ac, crossfire: crossfireBonus(this, c, foe), degree: 1, detail: '' });
    }
    if (bell) this.drop(c, bell.id, bell.source);
    if (!o.reaction) {
      c.turn.attacks += o.countAs ?? 1;
      c.turn.swings.push({ weapon: this.weapon(c, attack), targets: ready.map(x => x.foe.id) });
    }
    if (attack.reload) c.loaded[attack.id] = false;
    this.drop(c, 'sure-strike');
    if (surge || !this.rules.weaponSurge) this.drop(c, 'weapon-surge');
    const seen = [];
    for (const aim of ready) {
      const { foe, roll, crossfire } = aim;
      if (crossfire) this.drop(foe, 'crossfire');
      foe.effects = foe.effects.filter(x => {
        if (x.source !== c.id || x.note !== 'next') return true;
        return x.id !== 'tumbled' && !(x.id === 'feinted' && (attack.melee || !this.rules.socialChecks));
      });
      if (roll.check) {
        const f = rollDie(this.rng, 20);
        if (f < roll.check.dc) {
          aim.missedSight = true;
          aim.detail = `flat check ${f} vs ${roll.check.dc}`;
          this.reveal(c);
          if (!this.rules.guidance) this.drop(c, 'guidance');
          continue;
        }
      }
      seen.push(aim);
    }

    const first = seen[0];
    if (first) {
      const what = (o.label ?? attack.name) + ' against ' + seen.map(x => x.foe.name).join(' and ');
      const mods = first.roll.mods;
      const chosen = yield* this.chooseGuidance(c, what, attack.bonus, mods, o.second ? undefined : first.ac.total);
      const declined = mods.used.find(m => !chosen.used.includes(m));
      const atk = modifiedStat(attack.bonus, chosen);
      const { result, dice } = this.rollAttack(c, first.roll, attack.bonus, atk.total, first.ac.total, atk.notes);
      for (const aim of seen) {
        const { foe, roll, ac } = aim;
        const bonus = aim === first ? atk : modifiedStat(attack.bonus, declined ? stack(roll.mods.used.filter(m => m !== declined)) : roll.mods);
        const check = aim === first ? result : resolveCheck(result.die, bonus.total, ac.total, bonus.notes, attack.bonus);
        this.finishAttackRoll(c, foe);
        yield* this.resolveStrike(c, attack, aim, check, bonus, dice);
      }
    }
    const swing = ({ foe, degree, crossfire, missedSight }: StrikeAim): SwingTarget => ({
      target: foe.id, degree, ...(!missedSight && crossfire && { crossfire }),
    });
    yield { event: { t: 'swing', id: c.id, attack, parting: !!o.parting, ...swing(ready[0]!), ...(ready[1] && { second: swing(ready[1]) }) } };

    const shared = o.second ? { rolls: new Map<string, number>(), momentum: delivery(c) } : undefined;
    let outcome = miss;
    for (const aim of ready) {
      if (aim.missedSight) {
        yield this.log(`${c.name} can’t make out ${aim.foe.name} and misses`, 'info', aim.detail);
        continue;
      }
      const hit = yield* this.strikeImpact(c, attack, o, aim, surge, shared);
      if (aim.foe === target) outcome = hit;
    }
    if (bell && ready.every(x => x.degree < 2)) yield* ringBell(this, c, bell.source);
    return outcome;
  }

  private *resolveStrike(c: Creature, attack: Attack, aim: StrikeAim, r: CheckResult, atk: ReturnType<typeof modifiedStat>, dice: string): Flow {
    const { foe: target, roll: { bypass } } = aim;
    let ac = aim.ac;
    if (r.degree >= 2 && attack.melee && has(target, 'reactive-shield') && target.shield && !target.shield.raised && this.canReact(target)
      && (!this.rules.defensiveReactions || (c.side !== target.side && !shieldBroken(target.shield)))) {
      const raised = this.reactionAC(target, ac, target.shield.ac, 'Reactive Shield');
      const next = resolveCheck(r.die, atk.total, raised.total, atk.notes, attack.bonus);
      const outcome = r.degree === 3 ? 'a critical hit into a hit' : 'a hit into a miss';
      if (next.degree < r.degree && (yield* this.ask(target, 'Reactive Shield', `${c.name} rolled ${r.total}. Raise AC from ${ac.total} to ${raised.total} to turn ${outcome}? Your shield stays up until your turn.`))) {
        this.spendReaction(target);
        target.shield.raised = true;
        ac = raised;
        r = next;
      }
    }
    if (pencilReady(c) && narrowMiss(r.degree, r.total, ac.total)) {
      c.used.add('pencil');
      r.degree = 2;
      r.detail += ' · Red Pencil corrects a miss by ' + (ac.total - r.total);
      yield this.log(c.name + ' crosses out the miss with the Red Pencil.', 'good');
    }
    if (r.degree === 3 && target.immune.includes('critical-hits')) r.degree = 2;
    if (ignoresVolley(this, c, attack, target)) r.detail += ' · Point Blank ignores volley';
    aim.degree = r.degree;
    aim.detail = `${r.detail}${ac.notes.length ? ` [AC ${ac.notes.join(', ')}]` : ''}${dice}${bypass ? ' · ' + bypass : ''}`;
  }

  private *strikeImpact(c: Creature, attack: Attack, o: StrikeOptions, aim: StrikeAim, surge: boolean, shared?: SharedDamage): Flow<StrikeResult> {
    const { foe: target, offGuard, degree, detail } = aim;
    const verb = ['fumbles against', 'misses', 'hits', 'critically hits'][degree]!;
    yield this.log(`${c.name} ${verb} ${target.name} with ${o.label ?? attack.name}`, degree === 3 ? 'crit' : degree === 2 ? (c.side === 'party' ? 'good' : 'bad') : 'info', detail);

    if (degree < 2) {
      yield { event: { t: 'dodge', id: target.id, ...(degree === 1 && attack.traits.includes('bomb') && { splash: true }) } };
      if (attack.bomb && degree === 1) yield* breakFlask(this, c, target, attack.bomb);
      if (o.keepMapOnMiss && degree === 1) c.turn.attacks -= o.countAs ?? 1;
      return { degree, parts: [], dealt: 0 };
    }

    const parts = this.strikeDamage(c, attack, target, degree === 3, offGuard, o, surge, shared);
    if (o.hold) return { degree, parts, dealt: 0 };
    const dealt = yield* this.land(c, attack, target, parts, degree === 3, o.parting ? 'parting' : o.reaction ? 'reaction' : undefined);
    if (degree === 3 && attack.melee && has(c, 'brutal-beating') && alive(target)) yield* this.afflict(target, 'frightened', 1, c);
    return { degree, parts, dealt };
  }

  interception(c: Creature, target: Creature, melee: boolean) {
    if (target.side !== c.side && target.effects.some(f => f.id === 'paper-shadow')) return 'Paper shadow';
    if (!melee && catchMissile(target, c)) return 'Fielder’s Mitt';
    return null;
  }

  /** Resolve the catch before a weapon lands or a flask breaks. */
  *intercept(c: Creature, attack: Attack, target: Creature): Flow<boolean> {
    const guard = this.interception(c, target, attack.melee);
    if (guard === 'Paper shadow') {
      this.drop(target, 'paper-shadow');
      yield { event: { t: 'shadow', id: target.id, torn: true } };
      yield this.log(c.name + ' tears straight through ' + target.name + '’s paper shadow.', 'good');
      yield this.float(target, 'Shadow torn', 'good');
      return true;
    }
    if (guard === 'Fielder’s Mitt') {
      target.used.add('mitt');
      yield this.log(`${target.name} catches ${c.name}’s ${attack.name} in the Fielder’s Mitt.`, 'good');
      yield this.float(target, 'Caught!', 'good');
      return true;
    }
    return false;
  }

  /** Applies a hit's damage and whatever rides on it. Paired strikes combine before landing. */
  *land(c: Creature, attack: Attack, target: Creature, parts: DamagePart[], crit: boolean, cause?: Cause): Flow<number> {
    if (yield* this.intercept(c, attack, target)) return 0;
    const dealt = attack.bomb ? yield* breakFlask(this, c, target, attack.bomb, { parts, crit })
      : yield* this.harm(target, parts, c, { crit, strike: true, cause });
    if (dealt > 0) {
      if (attack.melee && has(target, 'snail') && !this.winner) yield* tinSnail(this, target, c);
      if (!this.winner && has(c, 'time-cards')) yield* this.timeCards.catch(this, c, target);
      const anthem = c.effects.find((e) => e.id === 'anthem' && e.source === c.id);
      if (has(c, 'martial-performance') && anthem && !c.used.has('anthem-extended')) {
        c.used.add('anthem-extended');
        for (const x of this.creatures) for (const e of x.effects) if (e.id === 'anthem' && e.source === c.id && e.expires) e.expires.turns++;
      }
      if (alive(target) && attack.onHit) {
        if (attack.onHit === 'grab' || attack.onHit === 'knockdown') c.turn.followUp = { kind: attack.onHit, target: target.id };
        else if (attack.onHit === 'snag') {
          if (crit && this.relay?.holder === target) {
            this.relay.drop();
            yield this.float(target, 'Dropped cable', 'bad');
            yield this.log(c.name + ' tears the plug from ' + target.name + '’s hands. Take the cable where it fell.', 'bad');
          } else yield* this.afflict(target, 'off-guard', 1, c, { when: 'start', who: target.id, turns: 1 });
        }
        else if (attack.onHit === 'blot') yield* this.afflict(target, 'dazzled', 1, c, { when: 'end', who: target.id, turns: 1 });
        else if (attack.onHit === 'haul') yield* this.haul(c, target);
        else if (attack.onHit === 'reel') yield* this.push(c, target, 5, 'toward');
        else if (attack.onHit === 'scoop') yield* this.push(c, target, 5);
        else if (attack.onHit === 'imp-venom') {
          const d = yield* this.save(target, 'fort', this.dc(c, 'imp-venom').total, ['poison']);
          if (d < 2) { yield* this.harm(target, [{ amount: rollDice(this.rng, '1d6'), type: 'poison' }], c); yield* this.afflict(target, 'clumsy', 1, c, { when: 'end', who: target.id, turns: 2 }); }
        }
      }
    }
    return dealt;
  }

  bestType(attack: Attack, target: Creature): DamageType {
    const options: DamageType[] = [attack.type];
    if (attack.traits.includes('versatile-p')) options.push('piercing');
    if (attack.traits.includes('versatile-s')) options.push('slashing');
    const worth = (t: DamageType) => (target.weak[t] ?? 0) - (target.resist[t] ?? 0);
    return options.reduce((a, b) => (worth(b) > worth(a) ? b : a));
  }

  /** Every die a hit would roll, the weapon's own first. `once` marks dice a critical adds and doesn't double. */
  private hitDice(c: Creature, attack: Attack, target: Creature, crit: boolean, offGuard: boolean, o: StrikeOptions, surge: boolean, bonus = delivery(c, o.runUp), preview = false): { dice: Dice; type: DamageType; source?: string; label?: string; once?: boolean; pointBlank?: boolean }[] {
    const d = parseDice(attack.dice);
    const runic = this.rune(c, attack);
    const weaponDice = this.rules.runicWeapon ? runicCount(d.count, runic) : d.count + runic;
    const count = weaponDice + (o.extraDie ? 1 : 0);
    const extra: Mod[] = [];
    const push = (type: Mod['type'], value: number, label: string) => extra.push({ stat: 'damage', type, value, label });
    if (attack.traits.includes('forceful') && !(this.rules.swipe && o.reaction)) {
      const weapon = this.weapon(c, attack);
      const swings = c.turn.swings.filter(s => this.rules.swipe ? s.weapon === weapon : s.weapon.name === attack.name).length + (preview ? 1 : 0);
      const perDie = this.rules.swipe ? weaponDice : count;
      if (swings > 1) push('circumstance', perDie * (swings === 2 ? 1 : 2), 'forceful');
    }
    if (attack.bomb && attack.type === 'fire' && has(c, 'burn-it')) push('status', 1, 'burn it');
    if (attack.range && !attack.volley && inPointBlank(c) && this.gap(c, target) <= attack.range) push('circumstance', 2, 'point blank');
    if (has(c, 'mountain-strategy') && target.traits.some((t) => ['giant', 'goblin', 'orc'].includes(t))) push('circumstance', 1, 'mountain strategy');
    const m = this.mods(c, 'damage', { ability: attack.ability === 'dex' && attack.range ? 'dex' : 'str', extra, target });
    const type = this.bestType(attack, target);
    const out: ReturnType<Encounter['hitDice']> = [{ dice: { count, faces: d.faces, bonus: d.bonus + m.total }, type }];
    if (this.rules.pointBlank && m.used.some(mod => mod.label === 'point blank'))
      out[0]!.pointBlank = true;
    const add = (dice: string, kind: DamageType, label?: string, once = false) => out.push({ dice: parseDice(dice), type: kind, ...(label ? { label } : {}), once });
    if (attack.bomb) add(String(attack.bomb.splash), type, 'splash', true);
    const precision = (dice: string, label: string) => { if (!target.immune.includes('precision')) add(dice, type, label); };
    const sneaky = attack.range !== undefined || attack.traits.includes('agile') || attack.traits.includes('finesse') || (has(c, 'ruffian') && d.faces <= 8);
    if (target.hp === target.maxHp && has(c, 'opening-gambit')) add('1d6', type, 'Opening Gambit');
    if (target.hp * 2 <= target.maxHp && has(c, 'cut-the-line')) add('1d6', type, 'Cut the Line');
    if (crit && has(c, 'brass-knuckles')) add('2d8', type, 'Brass Knuckles', true);
    if (offGuard && has(c, 'sneak-attack') && sneaky) precision('1d6', 'sneak attack');
    if (offGuard && attack.traits.includes('backstabber')) precision('1', 'backstabber');
    if (has(c, 'precision') && !c.turn.free.has('precision') && target.effects.some((e) => e.id === 'prey' && e.source === c.id)) precision('1d8', 'hunter’s edge');
    if (bonus) add(bonus, type, 'momentum');
    if (has(c, 'pack-attack') && this.creatures.filter((x) => x !== c && x.side === c.side && alive(x) && this.inReach(x, target, 5)).length >= 2) add('1d4', type, 'pack attack');
    attack.extra?.forEach((x, i) => out.push({ dice: parseDice(x.dice), type: x.type, source: 'extra' + i }));
    if (surge) add(this.rules.weaponSurge ? surgeDice(castingLevel(c)) : '1d6', 'spirit');
    if (isUndead(target) && c.effects.some((e) => e.id === 'infused')) add('1d4', 'vitality');
    const deadly = attack.traits.find((t) => t.startsWith('deadly-d'));
    if (crit && deadly) add(`1${deadly.slice(7)}`, type, 'deadly', true);
    return out;
  }
  private strikeDamage(c: Creature, attack: Attack, target: Creature, crit: boolean, offGuard: boolean, o: StrikeOptions, surge: boolean, shared?: SharedDamage): DamagePart[] {
    const dice = this.hitDice(c, attack, target, crit, offGuard, o, surge, shared?.momentum);
    if (dice.some(x => x.label === 'momentum')) this.drop(c, 'momentum');
    if (dice.some((x) => x.label === 'hunter’s edge')) c.turn.free.add('precision');
    return dice.map(({ dice: d, type, label, source, once, pointBlank }, i) => {
      const key = source ?? label ?? (i ? type : 'weapon');
      const rolled = shared?.rolls.get(key) ?? rollParsed(this.rng, d) - d.bonus;
      shared?.rolls.set(key, rolled);
      const multiple = crit && !once ? 2 : 1;
      if (pointBlank) label = `${type} (Point Blank +${2 * multiple})`;
      return { amount: Math.max(i ? 0 : 1, rolled + d.bonus) * multiple, type, ...(label ? { label } : {}) };
    });
  }
  /** Average damage from a hit and from a critical, after resistances. */
  expected(c: Creature, attack: Attack, target: Creature, o: StrikeOptions = {}): [hit: number, crit: number] {
    return this.strikeForecast(c, attack, target, o).damage;
  }

  strikeForecast(c: Creature, attack: Attack, target: Creature, o: StrikeOptions = {}) {
    const surge = this.weaponSurge(c, attack, o.followThrough), offGuard = this.offGuardReason(target, c, attack, o) !== null;
    const dice = (crit: boolean) => this.hitDice(c, attack, target, crit, offGuard, o, surge, delivery(c, o.runUp), !!this.rules.swipe);
    const normal = dice(false);
    const of = (crit: boolean) => this.soak(target, (crit ? dice(true) : normal).map(x => ({ amount: averageDice(x.dice) * (crit && !x.once ? 2 : 1), type: x.type })));
    const hit = of(false), crit = target.immune.includes('critical-hits') ? hit : of(true);
    const damage: [number, number] = [hit.total, crit.total];
    const notes = [];
    if (normal[0]?.pointBlank) notes.push('Point Blank +2 damage');
    if (ignoresVolley(this, c, attack, target)) notes.push('Point Blank ignores volley');
    if (surge && this.rules.weaponSurge) notes.push(surgeSummary(c));
    return { damage, adjustments: hit.adjustments, ...(notes.length && { also: notes.join(' · ') }) };
  }

  reveal(c: Creature) { this.drop(c, 'hidden'); }

  /** The attack a foe would make if `c` let its guard down at `at`, if it can. */
  private riposte(foe: Creature, c: Creature, at = c.pos): Attack | undefined {
    if (condition(foe, 'restrained') || !this.canReact(foe)) return undefined;
    if (!(has(foe, 'reactive-strike') || (has(foe, 'disrupt-prey') && c.effects.some((e) => e.id === 'prey' && e.source === foe.id))) || foe.effects.some((e) => e.id === 'pacified' && e.source === c.id)) return undefined;
    return foe.attacks.filter((a) => a.melee && this.inReach(c, foe, a.reach, at)).sort((a, b) => b.bonus - a.bonus || parseDice(b.dice).faces - parseDice(a.dice).faces)[0];
  }
  /** Whether this walk is short enough for somebody light on their feet to make without drawing a blow. */
  private slipsBy(c: Creature, path: Pt[]) { return has(c, 'mobility') && !condition(c, 'prone') && path.length > 1 && (path.length - 1) * 10 <= this.speed(c); }
  /** Once the walk is over, who could interrupt a spell or a shot here? */
  threatsAt(c: Creature, at: Pt): Creature[] {
    return this.enemies(c).filter(foe => this.riposte(foe, c, at));
  }
  /** Who would get a Reactive Strike if `c` walked this path, or did something careless where it stands. */
  threats(c: Creature, path: Pt[] = []): Creature[] {
    if (path.length < 2) return this.threatsAt(c, c.pos);
    if (this.slipsBy(c, path)) return [];
    const exposed = path.slice(0, -1);
    return this.enemies(c).filter((foe) => exposed.some((p) => this.riposte(foe, c, p)));
  }

  /** Offers every enemy whose reach covers `c` a Reactive Strike. Returns true if the action is lost: disrupted by a critical hit, or the actor went down. */
  *provoke(c: Creature, what: string, manipulate = false): Flow<boolean> {
    for (const foe of this.enemies(c)) {
      const attack = alive(c) && this.riposte(foe, c);
      if (!attack) continue;
      const warning = this.rules.coverDuration && takingCover(foe) ? ' This ends Take Cover.' : '';
      if (!(yield* this.ask(foe, 'Reactive Strike', `${c.name} ${what} within reach. Strike with your ${attack.name}?` + warning))) continue;
      this.spendReaction(foe);
      yield this.log(`${foe.name} reacts`, 'turn');
      const r = yield* this.strike(foe, attack, c, { reaction: true });
      if (manipulate && r.degree === 3) { yield this.log(`${c.name}’s action is disrupted`, 'crit'); return true; }
    }
    return !canAct(c);
  }

  // ---- movement ----

  rise(c: Creature) {
    this.drop(c, 'prone');
    if (takingCover(c)?.note === 'prone') this.drop(c, 'cover');
  }

  *stand(c: Creature, safe = false): Flow {
    if (!safe && !this.rules.proneMovement) yield* this.provoke(c, 'stands up');
    if (!alive(c)) return;
    this.rise(c);
    yield { event: { t: 'revived', id: c.id } };
    // A move that never leaves a square triggers reactions at the end of the action.
    if (!safe && this.rules.proneMovement) yield* this.provoke(c, 'stands up');
  }

  *walk(c: Creature, path: Pt[], o: { crawl?: boolean; step?: boolean; forced?: boolean; fetch?: boolean; vault?: boolean; returning?: boolean } = {}): Flow {
    if (path.length < 2) return;
    this.releaseBy(c);
    if (!this.rules.coverDuration) this.drop(c, 'cover');
    if (!o.step && !o.forced) this.reveal(c);
    const slips = this.slipsBy(c, path);
    const watchers = o.step || o.forced || slips ? [] : this.creatures.filter(x => x.side !== c.side && x.effects.some(f => f.id === 'watch'));
    for (let i = 1; i < path.length; i++) {
      if (!o.step && !o.forced) {
        if (!slips) yield* this.provoke(c, i === 1 ? 'moves' : 'moves on');
        if (!canAct(c) || condition(c, 'grabbed') || condition(c, 'restrained')) { yield* this.backOut(c, path.slice(0, i)); return; }
      }
      const from = c.pos, to = path[i]!;
      if (i === 1 && this.rules.coverDuration) this.drop(c, 'cover');
      c.pos = to;
      yield* updateHiding(this);
      if (from.x !== to.x && from.y !== to.y) c.turn.diagonal++;
      const over = o.vault && this.occupant(to, c);
      const leaving = o.vault && this.occupant(from, c);
      const kind = o.crawl ? 'crawl' : o.returning ? 'return' : over || leaving ? 'vault' : o.forced && !o.fetch ? 'forced' : o.step ? 'step' : 'walk';
      yield { event: { t: 'step', id: c.id, to, kind, ...(over && { over: over.id }), ...(leaving && { leaving: leaving.id }) } };
      yield* checkBane(this);
      yield* checkStench(this, c, from);
      if (!o.forced && !o.step && !o.crawl && c === this.active && has(c, 'running-start') && i === runUp(c) && !momentum(c)) {
        const dice = delivery(c, i);
        if (dice) {
          c.turn.free.add('running-start');
          if (has(c, 'round-trip') && !c.used.has('round-trip')) c.turn.returnTo = path[0]!;
          this.apply(c, parcel(c, c, dice));
          yield this.float(c, 'Momentum', 'good');
          yield this.log(`${c.name} builds Momentum. +${dice} on the next hit or Relay it.`, 'good');
        }
      }
      for (const watcher of watchers) {
        yield* intercept(this, watcher, c, from);
        if (!canAct(c)) { yield* this.backOut(c, path.slice(0, i + 1)); return; }
      }
      if (this.burning(c) && !this.burning(c, from)) {
        yield* this.scorch(c);
        if (!canAct(c)) { yield* this.backOut(c, path.slice(0, i + 1)); return; }
      }
      const slick = this.slickAt(from, to);
      if (slick && !o.step && !condition(c, 'prone')) {
        const occupied = this.occupant(to, c);
        yield* this.slip(c, slick);
        if (condition(c, 'prone') && !occupied) return;
      }
    }
  }

  /** Somebody stopped halfway through a friend's square ends up in the last one they had to themselves. */
  private *backOut(c: Creature, path: Pt[]): Flow {
    if (c.dead) return;
    const to = path.reverse().find((p) => !this.cells(c, p).some((q) => this.occupant(q, c)));
    if (!to || key(to) === key(c.pos)) return;
    c.pos = to;
    yield* updateHiding(this);
    yield { event: { t: 'step', id: c.id, to, kind: 'forced' } };
    yield* checkBane(this);
  }

  /** The slippery patch someone would step onto between these two squares. */
  private slickAt(from: Pt, to: Pt) { return this.spills.find((s) => !s.until && s.cells.has(key(to)) && !s.cells.has(key(from))); }
  /** Whether walking this path risks a fall. */
  slippery(path: Pt[]) { return path.some((p, i) => i > 0 && !!this.slickAt(path[i - 1]!, p)); }

  /** Drops a live cable on a square. Nobody walks there, but anybody can be pushed. */
  electrify(p: Pt) { this.wires.push(p); Object.assign(this.grid.at(p)!, { blocked: true, hazard: { name: 'the live wire', dice: '2d6', type: 'electricity', dc: 17, falls: 'lands on the live wire', flat: true } }); }

  slicken(cells: Pt[], dc: number, kind: Spill['kind'] | 'grease') {
    const spill: Spill = { cells: new Set(cells.map(key)), dc, ...(kind === 'grease' ? { kind: 'oil', magical: true } : { kind }) };
    this.spills.push(spill);
    return spill;
  }

  /** Whether somebody standing at `at` is standing in fire. */
  burning(c: Creature, at = c.pos) { return this.spills.some((s) => s.until && this.cells(c, at).some((p) => s.cells.has(key(p)))); }
  wading(c: Creature) { return this.cells(c).some((p) => this.grid.at(p)?.difficult === 'water' || this.spills.some((s) => s.kind === 'water' && s.cells.has(key(p)))); }

  /** What the floor would do if this kind of damage landed on somebody, and to whom. */
  stirs(target: Creature, type: DamageType): { spills: Spill[]; caught: Creature[] } {
    if (type === 'electricity' && this.wading(target)) return { spills: [], caught: this.creatures.filter((x) => x !== target && alive(x) && this.wading(x) && this.gap(x, target) <= CARRY) };
    return type === 'fire' ? this.flash(this.cells(target)) : { spills: [], caught: [] };
  }

  /** Unlit oil on these squares, and any that touches it. */
  flash(cells: Pt[]) {
    const near = cells.map(key), found: Spill[] = [], unlit = this.spills.filter((s) => s.kind === 'oil' && !s.until);
    for (let more = unlit.filter((s) => near.some((k) => s.cells.has(k))); more.length;) {
      found.push(...more);
      const edge = new Set(more.flatMap((s) => [...s.cells].map(unkey)).flatMap((p) => [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => key({ x: p.x + dx, y: p.y + dy })))));
      more = unlit.filter((s) => !found.includes(s) && [...s.cells].some((k) => edge.has(k)));
    }
    const area = new Set(found.flatMap(s => [...s.cells]));
    const caught = area.size ? this.creatures.filter(x => !x.dead && this.cells(x).some(p => area.has(key(p)))) : [];
    return { spills: found, caught, cells: [...area].map(unkey) };
  }

  private *stir(target: Creature, part: DamagePart): Flow {
    const { spills, caught } = this.stirs(target, part.type);
    if (spills.length) return yield* this.ignite(this.cells(target));
    const amount = Math.floor(part.amount / 2);
    if (!caught.length || !amount) return;
    yield { event: { t: 'spread', from: target.id, to: caught.map((x) => x.id) } };
    yield this.log('The water carries it', 'magic');
    for (const x of caught) yield* this.harm(x, [{ amount, type: 'electricity', label: 'through the water' }], undefined);
  }

  /** Sets light to any oil on these squares. */
  *ignite(cells: Pt[]): Flow {
    const { spills, caught, cells: lit } = this.flash(cells);
    if (!spills.length) return;
    for (const s of spills) s.until = this.round + BURNS - 1;
    yield { event: { t: 'blaze', cells: lit } };
    yield this.log('The oil goes up', 'magic');
    for (const c of caught) if (!c.dead) yield* this.scorch(c);
  }

  burnRange(c: Creature): [number, number] {
    const damage = (amount: number) => this.soak(c, [{ amount, type: 'fire', label: 'burning oil' }]).total;
    return [damage(1), damage(BLAZE)];
  }

  private *scorch(c: Creature): Flow { yield* this.harm(c, [{ amount: rollDie(this.rng, BLAZE), type: 'fire', label: 'burning oil' }], undefined, { cause: 'oil' }); }

  *slip(c: Creature, spill: Spill, origin?: Pt): Flow {
    const traits = spill.magical || !this.rules.ancientBlood ? ['magical'] : [];
    const degree = yield* this.save(c, 'ref', spill.dc, traits, undefined, origin);
    if (degree < 2) { yield* this.afflict(c, 'prone', 1, c); yield this.log(`${c.name} slips and goes down`, 'info'); }
  }

  *fold(c: Creature, to: Pt): Flow {
    const from = c.pos;
    const lit = this.burning(c);
    this.releaseBy(c);
    this.drop(c, 'grabbed');
    this.drop(c, 'cover');
    this.reveal(c);
    c.pos = to;
    yield* updateHiding(this);
    yield { event: { t: 'step', id: c.id, kind: 'fold', to } };
    yield* checkBane(this);
    yield* checkStench(this, c, from);
    if (!lit && this.burning(c)) yield* this.scorch(c);
  }

  /** Two people trade squares. Nobody gets a swing at them, and whatever is burning over there burns. */
  *swap(a: Creature, b: Creature, onFoot = false): Flow {
    for (const x of [a, b]) { this.releaseBy(x); this.drop(x, 'grabbed'); this.drop(x, 'cover'); }
    const was = [this.burning(a), this.burning(b)];
    [a.pos, b.pos] = [b.pos, a.pos];
    yield* updateHiding(this);
    yield { event: { t: 'exchange', id: a.id, target: b.id, ...(onFoot && { onFoot: true as const }) } };
    yield this.log(`${a.name} and ${b.name} change places`, 'turn');
    yield* checkBane(this);
    yield* checkStench(this, a, b.pos);
    yield* checkStench(this, b, a.pos);
    for (const [i, x] of [a, b].entries()) if (!was[i] && alive(x) && this.burning(x)) yield* this.scorch(x);
  }

  /** Bracing or catching the chain on cover makes the winch take the strain. */
  private *haul(source: Creature, target: Creature): Flow {
    if (this.gap(source, target) <= 5) return;
    const { path, hazard } = yield* this.push(source, target, 15, 'toward');
    if (this.winner || hazard || path.length === 4 || this.gap(source, target) <= 5 || !alive(source)) return;
    yield this.float(source, 'Chain jammed', 'good');
    yield this.log(source.name + '’s chain catches. The drum kicks back.', 'good');
    yield* this.harm(source, [{ type: 'bludgeoning', amount: rollDice(this.rng, '2d6'), label: 'Chain jammed' }], target);
  }

  /** Pushes straight away from the source until something solid stops it. */
  *push(source: Creature, c: Creature, feet: number, direction: Direction = 'away'): Flow<Shove> {
    const result = this.shoved(source, c, feet, direction);
    if (has(c, 'doorstop')) {
      yield this.float(c, 'Braced', 'good');
      yield this.log(`${c.name} holds firm with Sylvie’s Doorstop`, 'info');
      return result;
    }
    const { path, hazard } = result;
    const step = this.forceStep(source, path.at(-1)!, direction);
    yield* this.walk(c, path, { forced: true });
    // A spill or burning oil can end the walk before the projected edge.
    if (c.pos !== path.at(-1)) return { path: path.slice(0, path.indexOf(c.pos) + 1) };
    if (hazard && alive(c)) yield* this.tumbleInto(c, hazard, c.pos, step, source);
    return result;
  }

  private forceStep(source: Creature, from: Pt, direction: Direction) {
    const focus = typeof direction === 'object' ? direction.toward : source.pos;
    const sign = direction === 'away' ? 1 : -1;
    return { x: sign * Math.sign(from.x - focus.x), y: sign * Math.sign(from.y - focus.y) };
  }

  /** Preview forced movement and the hazard at its end without rolling the save. */
  shoved(source: Creature, c: Creature, feet: number, direction: Direction = 'away', moved?: ReadonlyMap<Creature, Pt>): Shove {
    if (has(c, 'doorstop')) return { path: [c.pos] };
    const path = [c.pos];
    for (let i = 0; i < feet / 5; i++) {
      const last = path.at(-1)!;
      const { x: dx, y: dy } = this.forceStep(source, last, direction);
      if (!dx && !dy) break;
      const next = this.cells(c, { x: last.x + dx, y: last.y + dy });
      const hazard = next.map((p) => this.grid.at(p)?.hazard).find((x) => x);
      if (hazard) return { path, hazard };
      if (!next.every((p) => this.grid.open(p) && !this.occupant(p, c, moved))) break;
      path.push(next[0]!);
    }
    return { path };
  }

  /** Nobody stays down there. They haul themselves back to the edge, hurt and on the floor. */
  private *tumbleInto(c: Creature, hazard: Hazard, edge: Pt, step: Pt, source: Creature): Flow {
    const degree = hazard.flat ? 1 : yield* this.save(c, 'ref', hazard.dc, []);
    if (degree >= 2) { yield this.float(c, 'Just in time', 'good'); yield this.log(`${c.name} stops just short of ${hazard.name}`, 'info'); return; }
    yield this.log(`${c.name} ${hazard.falls}`, 'crit');
    yield { event: { t: 'plunge', id: c.id, to: { x: edge.x + step.x, y: edge.y + step.y }, edge, flat: !!hazard.flat } };
    yield* this.harm(c, [{ amount: rollDice(this.rng, hazard.dice) * (degree === 0 ? 2 : 1), type: hazard.type }], source);
    if (alive(c)) yield* this.afflict(c, 'prone', 1, c);
  }

  demoralizeBlocked(c: Creature, target: Creature, range = 30) {
    if (target.side === c.side || !alive(target)) return 'Not a foe';
    if (target.used.has(`demoralized:${c.id}`)) return 'Already tried';
    if (this.immuneTo(target, 'frightened') || (this.rules.socialChecks && (this.immuneTo(target, 'mental') || target.immune.includes('fear')))) return 'Can’t be frightened';
    if (this.gap(c, target) > range) return 'Out of range';
    return this.sees(c, target) ? null : 'No line of sight';
  }

  outwit(c: Creature, target: Creature, marking = false): Mod[] {
    return has(c, 'outwit') && (marking || target.effects.some(e => e.id === 'prey' && e.source === c.id))
      ? [{ stat: 'skill', type: 'circumstance', value: 2, label: 'outwit' }] : [];
  }

  socialCheck(c: Creature, target: Creature, skill: 'deception' | 'intimidation') {
    const extra = this.outwit(c, target);
    if (skill === 'deception') return { dc: 10 + target.perception + this.mods(target, 'perception', { traits: this.rules.socialChecks ? ['mental'] : [] }).total, extra };
    if (!has(c, 'intimidating-glare') && c.side === 'party' && (target.traits.includes('animal') || (!this.rules.socialChecks && target.traits.includes('mindless')))) extra.push({ stat: 'skill', type: 'circumstance', value: -4, label: 'no shared language' });
    const will = this.mods(target, 'will', { traits: this.rules.socialChecks ? ['fear', 'emotion', 'mental'] : ['fear'] });
    return { dc: 10 + target.saves.will + will.total, extra };
  }

  *demoralize(c: Creature, target: Creature, extra: Mod[] = []): Flow {
    const check = this.socialCheck(c, target, 'intimidation');
    yield { event: { t: 'pose', id: c.id, pose: 'taunt' } };
    const r = yield* this.skillCheck(c, 'intimidation', check.dc, [...check.extra, ...extra]);
    target.used.add(`demoralized:${c.id}`);
    yield this.log(`${c.name} tries to rattle ${target.name}: ${DEGREE_NAMES[r.degree]}`, r.degree >= 2 ? 'good' : 'info', r.detail);
    if (r.degree >= 2) yield* this.afflict(target, 'frightened', r.degree - 1, c);
  }

  // ---- turns ----

  *run(): Flow<'party' | 'foe'> {
    const rolls = this.creatures.map((c) => {
      const stealth = has(c, 'surprise-attack') ? c.skills.stealth + (c.initiative - c.perception) : -Infinity;
      return { c, total: rollDie(this.rng, 20) + Math.max(c.initiative, stealth) };
    });
    rolls.sort((a, b) => b.total - a.total || (a.c.side === 'foe' ? -1 : 1));
    this.order = rolls.map((r) => r.c);
    yield this.log(`Initiative: ${rolls.map((r) => `${r.c.name} (${r.total})`).join(', ')}`, 'turn');
    this.checkOver();
    while (!this.winner) {
      this.round++;
      this.taken.clear();
      this.delayed.clear();
      this.spills = this.spills.filter((s) => !s.until || s.until >= this.round);
      if (this.goal.kind === 'hold' && this.round > this.goal.rounds) { this.winner = 'party'; break; }
      yield { event: { t: 'round', round: this.round } };
      yield* this.arrivals();
      this.winding.start(this);
      yield* this.playback.record(this);
      for (;;) {
        const next = this.order.find(c => !this.taken.has(c.id) && (!c.dead || this.rules.effectDuration || this.rayFires.some(f => f.target === c.id)));
        if (!next || this.winner) break;
        if (!next.dead) {
          this.active = next;
          const finished = yield* this.turn(next);
          this.ancientBlood.clear();
          if (!finished) continue;
        } else if (this.rules.effectDuration && this.creatures.some(x => x.effects.some(f => f.expires?.who === next.id))) {
          // Durations still run on a dead caster’s initiative. Delay already counted the start.
          yield* this.expire(next, this.delayed.has(next.id) ? 'end' : 'both');
        }
        this.taken.add(next.id);
        if (this.rayFires.length) this.rayFires = this.rayFires.filter(f => f.target !== next.id);
      }
      if (!this.winner) yield* this.playback.discharge(this);
      if (!this.winner) yield* this.winding.rewind(this);
      if (!this.winner && this.belt) yield* this.belt.advance(this);
      if (!this.winner && this.shoal && this.signaled) {
        const ray = this.creatures.find(x => x.side === 'foe' && alive(x));
        if (ray) yield* this.freeRay(ray);
      }
      const operator = !this.winner && this.operator;
      if (operator) {
        this.pulls++;
        if (this.pulls === 2) this.winner = 'party';
        yield { event: { t: 'winch', id: operator.id } };
        yield this.float(operator, `Winch · ${this.pulls}/2`, 'good');
        yield this.log(this.winner ? `${operator.name} locks the winch in place. The gate is up!` : `${operator.name} hauls on the winch. One more pull to raise the gate.`, 'good');
      }
      if (this.round >= 60 && !this.winner) this.winner = 'foe';
    }
    this.active = undefined;
    if (this.winner === 'party') for (const c of this.creatures.filter((x) => x.side === 'foe' && alive(x))) {
      if (this.reunited || (this.retired && c === this.retiringDriver)) continue;
      c.dead = true;
      yield this.log(`${c.name} ${this.retired ? 'steps off at Fort Totten' : this.pulls === 2 ? 'falls behind the gate' : this.signaled ? 'loses the trail' : this.goal.kind === 'hold' ? 'is left behind' : isUndead(c) ? 'comes apart' : 'breaks and runs'}`, 'good');
      yield { event: { t: 'fled', id: c.id } };
    }
    if (this.rules.pointBlank) for (const c of this.creatures) this.drop(c, 'point-blank');
    yield { event: { t: 'over', winner: this.winner } };
    return this.winner;
  }

  private *expire(c: Creature, when: 'start' | 'end' | 'both'): Flow {
    for (const x of this.creatures) x.effects = x.effects.filter((e) => {
      if (e.expires?.who !== c.id || (when !== 'both' && e.expires.when !== when)) return true;
      e.expires.turns--;
      return e.expires.turns > 0;
    });
    yield* updateHiding(this);
  }

  private waitingAfter(c: Creature) {
    return this.order.find(x => x !== c && !this.taken.has(x.id) && !x.dead);
  }

  canDelay(c: Creature) {
    return this.active === c && c.turn.actions === 3 && !this.delayed.has(c.id) && !!this.waitingAfter(c);
  }

  /** Returns false when the creature delayed and still has its turn coming. */
  private *turn(c: Creature): Flow<boolean> {
    yield { event: { t: 'turn', id: c.id } };
    if (this.delayed.has(c.id)) return yield* this.actions(c);
    yield* this.expire(c, 'start');
    if (c.shield) c.shield.raised = false;
    c.reaction = true;
    c.turn = freshTurn(3);
    if (c.dying > 0) { yield* this.recovery(c); yield* this.endTurn(c); return true; }
    if (this.rules.sleep && sleeping(c)) {
      yield* checkSleep(this, c);
      if (sleeping(c)) c.turn.actions = 0;
    } else if (c.effects.some((e) => e.id === 'asleep')) {
      const r = this.check(c.perception, +(c.effects.find((e) => e.id === 'asleep')!.note ?? 15));
      if (r.degree >= 2) { this.drop(c, 'asleep'); yield this.log(`${c.name} jolts awake`, 'info', r.detail); }
    }
    if (stunnedForRound(c)) {
      c.turn.actions = 0;
      this.drop(c, 'encore');
      yield this.log(`${c.name} is stunned and loses the whole turn`, 'bad');
    }
    if (!canAct(c)) { yield* this.endTurn(c); return true; }
    if (has(c, 'conducts')) { yield* this.conduct(c); if (this.winner) return true; }

    yield* checkBane(this);
    yield* checkStench(this, c);
    const stunned = condition(c, 'stunned');
    const lost = Math.min(3, stunned);
    if (stunned) {
      c.effects = c.effects.flatMap((e) => (e.condition?.id !== 'stunned' ? [e] : e.condition.value > lost ? [{ ...e, condition: { id: 'stunned' as const, value: e.condition.value - lost } }] : []));
      yield this.log(`${c.name} is stunned and loses ${lost} action${lost > 1 ? 's' : ''}`, 'bad');
    }
    c.turn.actions = Math.max(0, 3 - Math.max(lost, condition(c, 'slowed'), has(c, 'zombie-slow') ? 1 : 0)) + (c.effects.some((e) => e.id === 'encore') ? 1 : 0);
    this.drop(c, 'encore');
    if (has(c, 'second-bell') && c.hp * 2 <= c.maxHp && !c.used.has('second-bell')) {
      c.used.add('second-bell');
      yield* this.heal(c, 20, 'Second Bell', c);
    }
    const service = this.round === 1 && has(c, 'early-service') ? 'Early Service'
      : (this.round === 2 || this.round === 3) && has(c, 'through-service') ? 'Through Service' : null;
    if (service) {
      c.turn.actions++;
      yield this.log(`${c.name} gains an action from ${service}.`, 'good');
    }

    if (has(c, 'fastclock')) yield* fastClock(this, c);
    if (!this.rules.sickness) for (const foe of this.enemies(c)) if (has(foe, 'stench') && this.gap(foe, c) <= 10 && !isUndead(c) && !c.used.has('stench')) {
      c.used.add('stench');
      if ((yield* this.save(c, 'fort', 14, ['olfactory'])) < 2) yield* this.afflict(c, 'sickened', 1, foe);
    }
    yield* this.compelled(c);
    return yield* this.actions(c);
  }

  private *actions(c: Creature): Flow<boolean> {
    let fuse = 0;
    while (c.turn.actions >= 0 && canAct(c) && !this.winner && fuse++ < 40) {
      if (has(c, 'single-fare')) c.used.add('single-fare');
      const answer = !isHero(c) ? decide(this, c) : yield { ask: { kind: 'turn', id: c.id } };
      const command = typeof answer === 'object' ? answer : { action: 'end' };
      if (command.action === 'end') break;
      if (command.action === 'delay') {
        if (!this.canDelay(c)) continue;
        const after = this.waitingAfter(c)!;
        this.delayed.add(c.id);
        this.order = this.order.filter((x) => x !== c);
        this.order.splice(this.order.indexOf(after) + 1, 0, c);
        yield this.log(`${c.name} waits for ${after.name}`, 'info');
        return false;
      }
      yield* runCommand(this, c, command);
      if (!isHero(c) && c.turn.actions <= 0 && !c.turn.immediateMove) break;
    }
    if (this.rules.spellshape) delete c.turn.shape;
    if (!c.dead && !this.winner) yield* this.endTurn(c);
    else if (this.rules.effectDuration && c.dead && !this.winner) yield* this.expire(c, 'end');
    return true;
  }

  /** Whether somebody standing at `at` is in the way of the express. */
  inLane(c: Creature, at = c.pos, row = this.express) {
    return row !== null && !has(c, 'conducts') && this.cells(c, at).some(p => p.y >= row && p.y < row + LANE);
  }
  lane(row = this.express): Pt[] {
    return row === null ? [] : Array.from({ length: LANE * this.grid.w }, (_, i) => ({ x: i % this.grid.w, y: row + Math.floor(i / this.grid.w) }));
  }
  trackAt(row: number) {
    return { cells: this.lane(row), caught: this.creatures.filter(c => alive(c) && this.inLane(c, c.pos, row)) };
  }

  /** The driver and the points share a gauge. At least half of each row must be open floor. */
  private trackRows() {
    const open = Array.from({ length: this.grid.h }, (_, y) => {
      let count = 0;
      for (let x = 0; x < this.grid.w; x++) if (this.grid.open({ x, y })) count++;
      return count * 2 >= this.grid.w;
    });
    return Array.from({ length: this.grid.h - LANE + 1 }, (_, y) => y).filter(y => open.slice(y, y + LANE).every(Boolean));
  }
  switchTargets(): Pt[] {
    const row = this.express;
    if (row === null || this.switched) return [];
    return this.trackRows().filter(y => Math.abs(y - row) >= LANE).flatMap(y =>
      Array.from({ length: this.grid.w }, (_, x) => ({ x, y: y + Math.floor(LANE / 2) })).filter(p => this.grid.open(p)));
  }

  /** One turn the lane lights up, the next the train comes. Everybody gets a turn in between to stand clear. */
  private *conduct(c: Creature): Flow {
    const due = this.express !== null;
    if (due) yield* this.runThrough(c);
    if (!due || (has(c, 'nonstop') && !this.winner)) yield* this.callExpress(c);
  }
  private *callExpress(c: Creature): Flow {
    const heroes = this.enemies(c);
    const scores = this.trackRows().map(row => ({ row, n: heroes.filter(x => this.inLane(x, x.pos, row)).length }));
    this.express = scores.length ? scores.reduce((a, b) => (b.n > a.n ? b : a)).row : null;
    if (this.express === null) return;
    yield { event: { t: 'called', id: c.id, row: this.express } };
    yield this.log(`${c.name} calls an express down the lit lane. It arrives on the next turn ${c.name} takes`, 'bad');
  }
  private *runThrough(c: Creature): Flow {
    const row = this.express!, hit = this.trackAt(row).caught, rolled = rollDice(this.rng, '2d8');
    yield { event: { t: 'express', row } };
    yield this.log(hit.length ? 'The express comes through, and the pillars don’t slow it down' : 'The express comes through, and nobody is standing in its way', hit.length ? 'bad' : 'good');
    this.express = null;
    const dc = this.dc(c, 'class').total;
    for (const x of hit) {
      const degree = yield* this.save(x, 'ref', dc, []);
      yield* this.harm(x, [{ amount: Math.floor(rolled * [2, 1, 0.5, 0][degree]!), type: 'bludgeoning', label: 'the express' }], c, { cause: 'express' });
    }
    this.checkOver();
  }

  private *compelled(c: Creature): Flow {
    const order = c.effects.find((e) => e.id === 'commanded');
    if (order) {
      this.drop(c, 'commanded');
      const spend = Math.min(c.turn.actions, order.expires?.turns ?? 1);
      yield this.log(`${c.name} obeys the command`, 'magic');
      if (order.note === 'Grovel') { yield* this.afflict(c, 'prone', 1, c); c.turn.actions -= spend; }
      else for (let i = 0; i < spend; i++) { c.turn.actions--; yield* this.runAway(c, this.get(order.source)); }
    }
    const flee = c.effects.find((e) => e.condition?.id === 'fleeing');
    if (flee) {
      yield this.log(`${c.name} runs`, 'info');
      while (c.turn.actions > 0 && canAct(c)) { c.turn.actions--; yield* this.runAway(c, this.get(flee.source)); }
    }
  }
  private *runAway(c: Creature, from: Creature): Flow {
    if (condition(c, 'grabbed') || condition(c, 'restrained')) return;
    if (condition(c, 'prone')) {
      if (this.rules.proneMovement) yield* this.stand(c);
      else this.rise(c);
      return;
    }
    let best: Walk | undefined, far = this.gap(c, from);
    for (const w of this.walks(c, this.speed(c)).values()) { const d = this.gap(c, from, w.path.at(-1)!); if (d > far) { far = d; best = w; } }
    if (best) yield* this.walk(c, best.path);
  }

  *firstAid(rescuer: Creature, patient: Creature): Flow {
    yield { event: { t: 'pose', id: rescuer.id, pose: 'interact' } };
    const check = yield* this.skillCheck(rescuer, 'medicine', 5 + recoveryDC(patient));
    if (check.degree >= 2) {
      patient.dying = 0;
      patient.wounded++;
      yield this.log(`${rescuer.name} stabilizes ${patient.name}. Healing will wake them.`, 'good', check.detail);
      yield this.float(patient, 'Stable', 'good');
    } else if (check.degree === 0) {
      patient.dying++;
      yield this.log(`${rescuer.name} makes it worse. ${patient.name} is dying ${patient.dying}.`, 'bad', check.detail);
      yield* this.checkDeath(patient, rescuer);
    } else yield this.log(`${rescuer.name} can’t stop the bleeding`, 'bad', check.detail);
  }

  private *recovery(c: Creature): Flow {
    const r = this.check(0, recoveryDC(c));
    c.dying = Math.max(0, c.dying + [2, 1, -1, -2][r.degree]!);
    if (c.dying === 0) { c.wounded++; yield this.log(`${c.name} stabilizes`, 'good', r.detail); }
    else { yield this.log(`${c.name} is ${r.degree >= 2 ? 'hanging on' : 'slipping'}, dying ${c.dying}`, r.degree >= 2 ? 'good' : 'bad', r.detail); yield* this.checkDeath(c); }
  }

  private *endTurn(c: Creature): Flow {
    yield* persistentDamage(this, c);
    if (this.rules.fireRay) yield* burnAtTurnEnd(this, c);
    else {
      const burning = c.effects.find(e => e.id === 'scorched');
      if (burning && alive(c)) {
        this.drop(c, 'scorched');
        if (burning.note === key(c.pos)) yield* this.harm(c, [{ amount: rollDice(this.rng, '1d6'), type: 'fire', label: 'burning ground' }], undefined);
      }
    }
    if (this.burning(c)) yield* this.scorch(c);
    const ease = has(c, 'dwarven-doughtiness') ? 2 : 1;
    c.effects = c.effects.flatMap((e) => (e.condition?.id !== 'frightened' ? [e] : e.condition.value > ease ? [{ ...e, condition: { ...e.condition, value: e.condition.value - ease } }] : []));
    yield* developPicture(this, c);
    if (this.rules.sleep && sleeping(c)) yield* finishSleepTurn(this, c);
    yield* this.expire(c, 'end');
    c.acted = true;
    this.checkOver();
  }
}
