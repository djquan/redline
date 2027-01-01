import { momentum, recipients } from '../rules/courier';
import { isEscape } from '../rules/escape';
import { stenchAt } from '../rules/sickness';
import { fireRisk } from '../rules/fire-ray';
import { breaksCover, takingCover } from '../rules/cover';
import { seekScan, spottedAlong, visibilityNote } from '../rules/stealth';
import { dismissing, lightChanges, lightPreview, orbPosition } from '../rules/light';
import { channelEffect, isChannel } from '../rules/channel';
import { freeMove } from './auto-end';
import { stargazers, LAMP_HEAL, gustForecast, gustTargets, lampPatient, marchers, stormPath } from '../rules/masterworks';
import { starShow } from '../render/star-show';
import { swoop } from '../render/masterworks';
import { crossedFoes } from '../rules/field-lessons';
import { platformRiders } from '../story/city';
import { PILOT } from '../story/river-and-orchard';
import { tallyLights } from '../render/pilot-boat';
import { KAVI } from '../story/market';
import { footboard } from '../story/mile-zero';
import { type Arrival, type ObjectiveRoute, findWinch, objectiveRoute } from './objective-route';
import { usesTimeCard } from '../rules/time-cards';
import { type Action, type ActionTarget, type Command, type Sortie, actionsFor, aimed, filthTargets, misaimed, quickStrikes, sortie, strikeBlocked } from '../rules/actions';
import { splashDamage, splashTargets } from '../rules/bombs';
import { type GuidedMove, lampRescues } from '../rules/rescue';
import { type DamageType, SAVE_NAMES } from '../rules/core';
import { type Creature, alive, canAct, condition, isHero, shieldBroken } from '../rules/creature';
import { crossfireBonus } from '../rules/crossfire';
import { SPELLS } from '../rules/data/spells';
import { auraChanges, auraOf, roundsLeft } from '../rules/auras';
import { type Answer, type GameEvent, LANE, type Reaction, type Spill } from '../rules/encounter';
import { type Pt, type Walk, key, unkey } from '../rules/grid';
import { areaCells, areaReach, caughtIn, channelRoll, morningCall, spellDcText, spellSight } from '../rules/spellcasting';
import { cellCenter } from '../render/fx';
import type { Aimed, Stage, Tint } from '../render/stage';
import { wardrobeOf } from '../render/actor';
import { catchThread } from '../render/thread';
import { signature } from '../render/signatures';
import { type Tally, blank } from './tally';
import { percent } from '../ui/dom';
import type { Hud } from '../ui/hud';
import { impactOf } from '../ui/impact';
import { buzz } from '../ui/phone';
import type { Sound } from '../audio/sound';
import { Barks, type Cue } from './barks';
import { BUSKER } from './busker';
import { LESSONS, guardName, lessonFor } from './lessons';
import { onShift } from './jobs';
import type { Run } from './run';
import type { Settings } from './saved';
import type { Seats } from './table';
import type { Timeline } from './timeline';

/** What a tap was on, settled when it lands so nothing can slide underneath it later. */
interface Meant { over: Creature | undefined; cell: Pt | null }

const DAMAGE_COLOR: Record<DamageType, string> = {
  bludgeoning: '#e8dcc4', piercing: '#e8dcc4', slashing: '#ff8a7a', fire: '#ff8a3c', cold: '#9fe0ff', electricity: '#a8c8ff', acid: '#b6e04a', sonic: '#d9a8ff', force: '#9fb0ff', mental: '#ff9ad0', poison: '#8ed45a', vitality: '#ffe9a0', void: '#9a6aff', spirit: '#fff2c0', bleed: '#d8304a',
};

/** Reasons that only mean "that one is on the wrong side". */
const BESIDE_THE_POINT = new Set(['Friendly', 'Not a foe', 'Not a friend', 'Not prey', 'Already down', 'Choose a sleeping friend']);

const SIGNATURE_SOUND = { gate: 'block', cups: 'cups', cornered: 'swing', encore: 'strum', foretold: 'pages' } as const;
const NOBODY: Record<string, string> = { 'Out of reach': 'Nobody is close enough. Move next to them first.', 'Out of range': 'Nobody is in range. Move closer first.', 'Too far': 'Nobody is in range. Move closer first.', 'No line of sight': 'Nobody is in sight.', Unhurt: 'Nobody close by is hurt.' };

/** Stack on the first foe. Each other pick moves one shard. Picking the first foe undoes a split. */
function assignShards(ids: string[], count: number, next: string) {
  const main = ids[0];
  if (!main) return Array<string>(count).fill(next);
  if (next === main) return ids.at(-1) === main ? [] : [main, ...ids.slice(0, -1)];
  return ids[1] === main ? [...ids.slice(1), next] : [...ids.slice(0, -1), next];
}

/** Runs one encounter: shows what the rules engine reports and brings back what the player decides. */
export class Battle {
  private walker: string | null = null;
  private abandoned = false;
  private wake: (() => void) | undefined;
  /** Who the active hero last swung at this turn. */
  private aimedAt: string | null = null;
  /** Where a hero is headed when a walk takes more than one action. Getting hurt on the way cancels it. */
  private march: { id: string; to: Pt; arrival?: Arrival; then?: { strike: string; at: string } } | null = null;
  readonly tallies = new Map<string, Tally>();
  rounds = 0;
  private wetted: string | null = null;
  private barks!: Barks;
  /** How many decisions to keep if the player takes back the move they just made. Null once it can't be undone. */
  private undoTo: number | null = null;
  /** Where the dice stood when that move was made. */
  private undoMark = 0;

  /** `changed` runs after every decision, so the fight can be saved. */
  constructor(private readonly stage: Stage, private readonly hud: Hud, readonly line: Timeline, private readonly settings: Settings, private readonly sound: Sound, private readonly taught: string[], private readonly changed: () => void, private readonly seats: Seats | null = null, private readonly ride: Run | null = null) {}
  get e() { return this.line.e; }

  /** Oil and Fire Ray can light the same square. */
  private wet() {
    const { spills, rayFires } = this.e;
    const ground = rayFires.flatMap(f => f.cells);
    const now = spills.map(s => `${[...s.cells][0]} ${s.kind} ${s.until ?? ''}`).concat(ground).join('|');
    if (now === this.wetted) return;
    this.wetted = now;
    const lying = (ok: (s: Spill) => boolean) => spills.filter(ok).flatMap(s => [...s.cells]);
    this.stage.slicken(lying(s => s.kind === 'water').map(unkey), lying(s => s.kind === 'oil' && !s.until).map(unkey));
    this.stage.burn([...new Set([...lying(s => !!s.until), ...ground])].map(unkey));
  }

  /** Ends the fight early. `run` then resolves with null. */
  abandon() { this.abandoned = true; this.wake?.(); }

  async run(): Promise<'party' | 'foe' | null> {
    const { stage, hud, line } = this;
    stage.tactical(true);
    hud.onLayout = (i) => stage.setInsets(i);
    await this.rewind(line.answers.length);
    const { seats } = this;
    if (seats && !line.plan.party.some((_, i) => seats.holds(i))) hud.teach({ title: 'Watching the fight', text: 'Everyone has a player. You can inspect any portrait to see who’s playing.' });
    let winner: 'party' | 'foe' | null = null;
    while (!this.abandoned) {
      const { step } = line;
      // A shield is still visible until the instant it absorbs the blow.
      if (!('event' in step) || step.event.t !== 'block') this.postures();
      if ('winner' in step) { winner = step.winner; break; }
      if ('event' in step) { this.note(step.event); this.remark(step.event); await this.show(step.event); line.proceed(); this.wet(); continue; }
      this.settle(); stage.haste = 1;
      const { ask } = step, c = this.e.get(ask.id);
      if (ask.kind === 'turn') for (const x of this.e.enemies(c)) stage.units.get(x.id)?.range(this.e.gap(c, x));
      if (line.mark !== this.undoMark) this.undoTo = null;
      let answer: Answer | 'undo';
      const decide = async () => {
        if (ask.kind === 'turn') return this.choose(c);
        if (this.settings.reactions === 'always') return true;
        return (await Promise.race([this.offerReaction(c, ask), this.left()])) ?? false;
      };
      if (ask.kind !== 'turn') this.undoTo = null;
      if (this.seats) { const shared = await this.together(c, this.seats, decide); if (shared === null) break; line.answer(shared); this.changed(); continue; }
      answer = await decide();
      if (this.abandoned) break;
      if (answer === 'undo') { await this.rewind(this.undoTo!, true); this.changed(); continue; }
      const soft = typeof answer === 'object' && ['stride', 'step', 'crawl', 'drop-prone', 'stand', 'escape-stride', 'out-the-back', 'hero-point', 'take-cover', 'leave-cover'].includes(answer.action);
      if (!soft) this.undoTo = null; else { this.undoTo ??= line.answers.length; this.undoMark = line.mark; }
      line.answer(answer);
      this.changed();
    }
    this.settle();
    if (this.e.goal.kind === 'hold' && this.e.goal.stairs) for (const rider of platformRiders) stage.removeUnit(rider.id);
    if (this.e.goal.kind === 'hold' && this.e.goal.stopBell) stage.removeUnit(footboard.id);
    stage.paint({}); stage.tactical(false); stage.showSignals([]); stage.recorded.show([]); stage.setActive(null); hud.end(); stage.setInsets({ top: 0, right: 0, bottom: 0, left: 0 });
    stage.onClick = () => {}; stage.onHover = () => {}; stage.haste = 1;
    return winner;
  }

  /**
   * One decision at a shared table. Whoever holds this hero makes it, and it counts once it comes back round to
   * everybody, so two people can never act on different fights. If they leave, the host picks the hero up mid-turn.
   */
  private async together(c: Creature, seats: Seats, decide: () => Promise<Answer | 'undo'>): Promise<Answer | null> {
    const at = this.line.answers.length, hero = this.line.plan.party.findIndex((p) => p.build.id === c.id), said = () => seats.answered(at);
    while (!this.abandoned && said() === undefined) {
      const mine = seats.holds(hero), paused = seats.paused, holder = seats.holder(hero);
      let live = true;
      this.wake = undefined;
      if (mine) void decide().then((a) => { if (live && !this.abandoned && a !== 'undo') { live = false; seats.answer(at, a); } });
      else { this.stage.keepInView(c.id); this.hud.waiting(c, holder, paused); }
      const drop = this.wake as (() => void) | undefined;
      let sent = false;
      await Promise.race([seats.until(() => {
        if (said() !== undefined || seats.holds(hero) !== mine || seats.paused !== paused || seats.holder(hero) !== holder) return true;
        const move = seats.proposed(hero, at);
        if (!mine && !paused && !sent && move !== undefined && this.line.canAnswer(move)) {
          sent = true;
          seats.answer(at, move);
        }
        return undefined;
      }), this.left()]);
      if (live) { live = false; drop?.(); this.hud.hush(); }
    }
    return this.abandoned ? null : said()!;
  }

  /** Puts the fight, the panels, and everyone on the map where they were after the first `keep` decisions. */
  private async rewind(keep: number, ahead = keep > 0) {
    const { stage, hud, line } = this;
    this.march = null; this.aimedAt = null; this.barks = new Barks(line.plan.seed); stage.effects.seed(line.plan.seed); this.undoTo = null; this.walker = null; this.rounds = 0;
    const events: GameEvent[] = [];
    line.replay((ev) => {
      events.push(ev);
      if (ev.t === 'round') this.rounds = ev.round;
      this.remark(ev, false);
    }, keep, ahead);
    this.tallies.clear();
    for (const { build, boons = [], guardedBy, knotted, stamps } of line.plan.party) {
      const knots = knotted || guardedBy || line.plan.party.some(p => p.guardedBy === build.id);
      stage.dress(build.id, knots ? [...boons, 'knots'] : boons, stamps);
    }
    // The log still attributes earlier hits to foes who have since escaped.
    for (const c of this.e.creatures) this.tallies.set(c.id, blank());
    const present = this.e.creatures.filter(c => !c.dead || c.hp <= 0);
    const here = new Set(present.map((c) => c.id));
    const { pitch } = this.e;
    for (const id of [...stage.units.keys()]) if (!here.has(id) && id !== BUSKER.id) stage.removeUnit(id);
    if (this.e.goal.kind === 'hold' && this.e.goal.stopBell) {
      await stage.addFigure(footboard.id, footboard.look, footboard.at, footboard.facing, footboard);
    }
    if (this.e.goal.kind === 'hold' && this.e.goal.stairs) {
      for (const rider of platformRiders) await stage.addFigure(rider.id, rider.look, { x: -1, y: 9 }, { x: -5, y: 9 });
      await stage.climbStairs(platformRiders.map(r => r.id), this.e.round, 'restore');
    }
    if (this.e.shoal) {
      await stage.addFigure(PILOT.id, PILOT.look, PILOT.at, PILOT.facing, PILOT);
      const boat = stage.units.get(PILOT.id)?.actor.root;
      if (boat) tallyLights(boat, this.e.creatures.filter(c => c.side === 'foe' && c.dead && c.hp > 0).length);
    }
    if (this.e.trolley) {
      const { at } = this.e.trolley;
      await stage.addFigure('extra-brakeman', KAVI.look, at, { ...at, x: at.x + 3 });
      await stage.rollTrolley(at.x, false);
    }
    if (pitch && !stage.units.has(BUSKER.id)) await stage.addFigure(BUSKER.id, BUSKER.look, pitch, this.e.creatures[0]!.pos);
    for (const c of present) if (!stage.units.has(c.id)) await stage.addUnit(c);
    const { goal } = this.e;
    const marked = goal.kind === 'leader' ? goal.id : goal.kind === 'hold' && goal.guard;
    if (marked) stage.crown(marked, this.e.get(marked).name);
    stage.showSignals(this.e.signals, this.e);
    const { seats } = this;
    hud.begin(this.e, seats ? id => {
      const i = line.plan.party.findIndex(p => p.build.id === id);
      if (i < 0) return;
      return { mine: seats.holds(i), by: seats.holder(i), away: seats.covering(i) };
    } : undefined);
    stage.recorded.show(this.e.playback.marks);
    const reel = this.e.playback.recorder;
    if (reel) stage.units.get(reel.id)?.actor.wind(true, this.e.playback.expanded);
    this.wetted = null; this.wet(); stage.wire(this.e.wires); this.lit(this.e.express);
    for (const ev of events) this.note(ev);
    for (const c of present) {
      const actor = stage.units.get(c.id)?.actor;
      stage.place(c.id, c.pos); this.health(c);
      if (c.look.body === 'excavator') stage.shortHinge(c.id, c.used.has('short-hinge'));
      if (c.look.body === 'grandfather') stage.jamClock(c.id, this.e.winding.jammed(c));
      if (!alive(c)) actor?.fall(true); else actor?.rest();
      if (c.dead) stage.hideRing(c.id); else stage.showRing(c.id);
      await actor?.equip(wardrobeOf(c));
    }
    await this.guardProgress(Math.max(0, this.e.round - 1), false);
    const { active } = this.e;
    if (active) { stage.setActive(active.id); hud.turn(active); }
    hud.round(this.rounds);
    this.shift();
  }

  private shift() {
    this.hud.shift(this.ride && onShift(this.ride, { round: this.e.round, healed: this.line.report.healed }));
  }

  private async guardProgress(done: number, animate: boolean) {
    const { goal } = this.e;
    if (goal.kind !== 'hold' || !goal.guard || !this.e.get(goal.guard).duty) return;
    const { scene } = this.line.plan;
    if (scene === 'metro') {
      if (animate) this.sound.play('click');
      await this.stage.crankGate(goal.guard, done / goal.rounds, animate);
    } else if (scene === 'roofs') {
      if (animate) this.sound.play('block');
      await this.stage.setBrakes(done, animate);
      if (animate) this.stage.float(goal.guard, 'Brake ' + done + '/' + goal.rounds, 'good');
    }
  }

  private credit(source: string | undefined, target: string, what: keyof Tally, n: number) {
    const by = source && this.e.get(source), rival = by && by.side !== this.e.get(target).side;
    if (by && (what === 'healing' ? !rival : rival)) this.tallies.get(by.id)![what] += n;
  }

  /** Keeps the books: the log, the round, and who did what. Runs for replayed events too. */
  private note(ev: GameEvent) {
    switch (ev.t) {
      case 'log': this.hud.log(ev.text, ev.tone, ev.detail); return;
      case 'round': this.rounds = ev.round; return;
      case 'hurt': this.credit(ev.source, ev.id, 'damage', ev.dealt); return;
      case 'healed': this.credit(ev.source, ev.id, 'healing', ev.amount); return;
      case 'down': this.credit(ev.source, ev.id, 'downs', 1); return;
      case 'died': if (this.e.get(ev.id).side === 'foe') this.credit(ev.source, ev.id, 'downs', 1); return;
      default: return;
    }
  }

  private offerReaction(c: Creature, ask: Reaction) {
    this.sound.play('prompt');
    const answer = this.hud.askReaction(c, ask);
    this.stage.showBoth(c.id, this.e.active?.id ?? c.id);
    return answer;
  }

  /** Starts a turn on the hero and whoever is closest to them. */
  private face(c: Creature) {
    const { e } = this, foe = e.enemies(c).sort((a, b) => e.gap(c, a) - e.gap(c, b))[0];
    this.stage.showBoth(c.id, foe?.id ?? c.id);
  }

  private speak(id: string | undefined, cue: Cue, audible: boolean) {
    const c = id && this.e.creatures.find((x) => x.id === id), hero = this.line.plan.party.find((p) => p.build.id === id);
    if (!c || !hero || !canAct(c)) return;
    const text = this.barks.hero(hero.build.cls, cue, this.rounds);
    if (audible && text) this.stage.say(c.id, text);
  }
  /** What happened, as something to remark on. */
  private remark(ev: GameEvent, audible = true) {
    const { e } = this, party = (id: string) => e.get(id).side === 'party';
    if (ev.t === 'knots') {
      const text = this.barks.protect(ev.id, e.get(ev.target).name, this.rounds);
      if (audible && text) this.stage.say(ev.id, text);
    } else if (ev.t === 'hurt' && party(ev.id)) { const c = e.get(ev.id); if (c.hp > 0 && c.hp <= c.maxHp / 4) this.speak(ev.id, 'low', audible); }
    else if (ev.t === 'hurt' && ev.crit) this.speak(ev.source, 'crit', audible);
    else if (ev.t === 'died' && !party(ev.id)) this.speak(ev.source, 'drop', audible);
    else if (ev.t === 'revived' && party(ev.id)) this.speak(ev.id, 'up', audible);
    else if (ev.t === 'down' && party(ev.id)) {
      const by = this.line.plan.foes[Number(ev.source?.replace('foe-', ''))], gloat = by && this.barks.gloat(by.id, this.rounds);
      if (gloat) { if (audible) this.stage.say(ev.source!, gloat); }
      else { const friend = e.allies(e.get(ev.id)).filter(canAct).sort((a, b) => e.gap(a, e.get(ev.id)) - e.gap(b, e.get(ev.id)))[0]; if (friend) this.speak(friend.id, 'friend', audible); }
    }
  }

  private left() { return new Promise<undefined>((r) => { this.wake = () => r(undefined); if (this.abandoned) r(undefined); }); }
  private settle() { if (this.walker) { this.stage.units.get(this.walker)?.actor.rest(); this.walker = null; } }

  private async show(ev: GameEvent): Promise<void> {
    const { stage, hud, e, sound } = this;
    const actor = (id: string) => stage.units.get(id)?.actor;
    if (ev.t !== 'step' && ev.t !== 'log') this.settle();
    switch (ev.t) {
      case 'log': return;
      case 'round': {
        hud.round(ev.round);
        for (const c of e.creatures) if (c.look.body === 'grandfather') stage.jamClock(c.id, false);
        if (e.trolley) stage.showSignals([], e);
        if (e.goal.kind === 'hold' && e.goal.stairs) await stage.climbStairs(platformRiders.map(r => r.id), ev.round, 'round');
        if (ev.round > 1) await this.guardProgress(ev.round - 1, true);
        this.shift();
        if (e.goal.kind === 'hold' && ev.round === e.goal.rounds) { hud.log('Last round. Stay up and it’s over', 'good'); sound.play('arrive'); return stage.wait(0.9); }
        if (e.pitch) stage.say(BUSKER.id, BUSKER.patter[(ev.round - 1) % BUSKER.patter.length]!);
        if (ev.round > 1) return stage.wait(0.25);
        const foes = e.creatures.filter((c) => c.side === 'foe');
        stage.look({ x: foes.reduce((t, c) => t + c.pos.x, 0) / foes.length + 0.5, y: foes.reduce((t, c) => t + c.pos.y, 0) / foes.length + 0.5 });
        return stage.wait(1.3);
      }
      case 'turn': { const c = e.get(ev.id); this.march = null; this.aimedAt = null; this.score(); hud.shut(); if (isHero(c)) { sound.play('turn'); buzz(12); } stage.setActive(c.id); if (isHero(c)) { this.face(c); if (alive(c) && e.inLane(c)) stage.float(c.id, 'In its way', 'bad'); else if (alive(c) && e.playback.danger(c)) stage.float(c.id, e.playback.action(e, c)?.blocked ? 'Move off red' : 'Return or move', 'bad'); } else stage.keepInView(c.id); const hurry = !isHero(c) && stage.haste === 1 ? () => { stage.haste = 3; stage.onClick = () => {}; hud.turn(c); } : null; hud.turn(c, hurry); stage.paint({}); stage.onClick = hurry ?? (() => {}); return stage.wait(isHero(c) ? 0.15 : 0.45); }
      case 'step': {
        if (this.walker !== ev.id || ev.kind !== 'walk') this.settle();
        if (ev.kind === 'vault') {
          if (!ev.over) sound.play('step');
          hud.measure();
          return stage.vault(ev.id, ev.to, ev.over, ev.leaving);
        }
        if (ev.kind === 'fold') {
          stage.place(ev.id, ev.to);
          stage.keepInView(ev.id);
          stage.effects.ring(stage.middle(ev.id), '#c28bff', 1.4, 0.52);
          return stage.wait(0.28);
        }
        if (ev.kind === 'return') {
          if (!stage.reduced) stage.effects.ring(stage.middle(ev.id), '#9ce8fe', 0.65, 0.32);
          actor(ev.id)?.step();
          sound.play('step');
          return stage.glide(ev.id, ev.to, 0.14, true);
        }
        if (ev.kind === 'walk') {
          if (!this.walker) { this.walker = ev.id; actor(ev.id)?.walk(); }
          sound.play('step');
        } else if (ev.kind === 'step') actor(ev.id)?.step();
        const seconds = ev.kind === 'crawl' && !stage.reduced ? actor(ev.id)?.crawl() : ev.kind === 'walk' ? 0.17 : 0.28;
        await stage.glide(ev.id, ev.to, seconds ?? 0.28, ev.kind !== 'forced');
        if (e.get(ev.id).side === 'foe') stage.keepInView(ev.id);
        return;
      }
      case 'exchange': {
        if (ev.onFoot) {
          sound.play('step');
          return stage.passEachOther(ev.id, ev.target);
        }
        const a = e.get(ev.id), b = e.get(ev.target);
        sound.play('cast');
        const half = stage.effects.exchange(stage.middle(a.id), stage.middle(b.id));
        await stage.wait(half);
        stage.place(a.id, a.pos);
        stage.place(b.id, b.pos);
        if (b.side === 'foe') stage.keepInView(b.id);
        return stage.wait(half);
      }
      case 'plunge': {
        sound.play('fall');
        await stage.drop(ev.id, ev.to, ev.edge, ev.flat);
        return;
      }
      case 'maneuver': sound.play('swing'); return stage.maneuver(ev.id, ev.target, ev.move, ev.degree);
      case 'swing': return stage.strike(ev.id, ev.target, ev.attack, ev.degree, cue => sound.play(cue), ev.second);
      case 'splash': {
        const kind = ev.type === 'acid' ? 'acid' : 'fire';
        sound.play('glass');
        stage.effects.field(ev.cells, stage.middle(ev.id), DAMAGE_COLOR[kind], kind);
        return;
      }
      case 'dodge':
        if (!stage.reduced) actor(ev.id)?.dodge();
        if (!ev.splash) sound.play('miss');
        stage.float(ev.id, ev.splash ? 'Splash' : 'Miss', 'info');
        return stage.wait(0.4);
      case 'hurt': {
        const at = stage.middle(ev.id);
        if (this.march?.id === ev.id) { if (key(e.get(ev.id).pos) !== key(this.march.to)) { hud.log(`${e.get(ev.id).name} stops, hurt, short of where they were headed`, 'bad'); stage.float(ev.id, 'Stopped', 'bad'); } this.march = null; }
        if (ev.amount > 0) { sound.hit(ev.type, ev.crit); stage.shake(ev.crit ? 0.34 : Math.min(0.16, ev.amount / 90)); actor(ev.id)?.once('Hit_A'); stage.effects.sparks(at, DAMAGE_COLOR[ev.type], ev.crit ? 34 : 18, ev.crit ? 6 : 4); if (ev.crit) { stage.effects.flash(at, '#ffffff', 3.4, 0.25); stage.hold(0.09); } if (ev.crit) buzz(35, 40, 60); else if (e.get(ev.id).side === 'party') buzz(30); }
        stage.float(ev.id, ev.amount ? `−${ev.amount}${ev.crit ? '!' : ''}` : 'No damage', ev.crit ? 'crit' : ev.amount ? 'hurt' : 'info');
        this.refresh(ev.id);
        return stage.wait(0.42);
      }
      case 'healed': {
        this.shift();
        sound.play('heal');
        const at = stage.middle(ev.id);
        if (ev.remedy === 'rescue-lamp' && ev.source) {
          const from = stage.middle(ev.source);
          actor(ev.source)?.root.getObjectByName('worn-rescue-lamp')?.getWorldPosition(from);
          stage.effects.rescueLight(from, at, ev.source === ev.id);
        }
        stage.effects.heal(at);
        stage.float(ev.id, `+${ev.amount}`, 'heal');
        this.refresh(ev.id);
        return stage.wait(0.45);
      }
      case 'move-light': return stage.moveLight(ev.id, ev.slot, ev.to, ev.carrier);
      case 'cast': {
        const a = actor(ev.id), spell = SPELLS[ev.spell]!, from = stage.middle(ev.id), targets = ev.targets.map((t) => stage.middle(t)), point = ev.point && ev.cells.length ? cellCenter(ev.point, 0.4) : undefined;
        const look = point ?? targets.find((t) => t.distanceTo(from) > 0.5);
        if (a && look) a.face(look.x, look.z);
        sound.play('cast');
        if (spell.once) { hud.measure(); stage.showSigns(spell.id, from, targets, point); }
        const cast = a?.cast(spell.fx.shape === 'burst' || spell.fx.shape === 'aura');
        if (cast) {
          stage.effects.gather(cast.focus, spell.fx.color, cast.hit);
          await stage.wait(cast.hit);
          if (actor(ev.id) !== a) return;
        }
        if (spell.id === 'dawn-bell') sound.play('bell');
        if (spell.id === 'miss-a-beat') sound.play('watch');
        if (spell.id === 'whistle-stop') sound.play('whistle');
        if (spell.id === 'promised-return') sound.play('service');
        if (spell.id === 'fold-the-map') sound.play('pages');
        return stage.wait(stage.effects.spell(spell, from, targets, ev.cells, point, cast));
      }
      case 'float': stage.float(ev.id, ev.text, ev.tone); this.refresh(ev.id); return stage.wait(0.18);
      case 'down': actor(ev.id)?.fall(); sound.play('fall'); this.refresh(ev.id); return stage.wait(0.6);
      case 'died': if (!e.playback.marks.length) stage.recorded.show([]); actor(ev.id)?.fall(); if (e.get(ev.id).side === 'foe') sound.play('fall'); stage.hideRing(ev.id); this.refresh(ev.id); return stage.wait(0.55);
      case 'arrive': {
        const c = e.get(ev.id), near = e.enemies(c)[0];
        this.tallies.set(c.id, blank());
        await stage.addUnit(c);
        if (near) { const at = cellCenter(near.pos); actor(c.id)?.face(at.x, at.z, true); }
        hud.refresh(); stage.lookAtUnit(c.id);
        if (e.shoal) {
          sound.play('bell');
          stage.effects.ring(stage.middle(c.id), '#64e6ce', 1.15, 0.6);
        } else {
          sound.play('arrive');
          stage.effects.flash(stage.middle(c.id), '#ff5b55', 3, 0.4);
        }
        return stage.wait(0.7);
      }
      case 'routed': {
        this.lit(ev.row); hud.refresh();
        stage.say(ev.id, 'Changing tracks!');
        for (const x of e.trackAt(ev.row).caught) stage.float(x.id, 'In its way', 'bad');
        stage.look({ x: e.get(ev.id).pos.x, y: ev.row + 1 });
        return stage.wait(0.8);
      }
      case 'short-hinge':
        sound.hit('electricity', false);
        stage.shortHinge(ev.target, true, ev.id);
        stage.float(ev.target, 'Short circuit', 'good');
        return stage.wait(0.43);
      case 'return-call': {
        stage.recorded.show(e.playback.marks);
        if (!e.playback.marks.length) actor(ev.target)?.wind(false);
        hud.refresh();
        sound.hit('electricity', false);
        stage.effects.lightning([stage.middle(ev.id), stage.middle(ev.target)], '#ffe678', 0.39);
        stage.float(ev.id, 'Returned', 'good');
        return stage.wait(0.39);
      }
      case 'record': {
        actor(ev.id)?.wind(true, ev.wide);
        stage.recorded.show(e.playback.marks);
        hud.refresh();
        sound.play('doors');
        stage.say(ev.id, ev.wide ? 'Recording · Wide' : 'Recording');
        return stage.wait(0.55);
      }
      case 'playback': {
        actor(ev.id)?.wind(false);
        stage.recorded.show([]);
        hud.refresh();
        sound.hit('electricity', false);
        stage.effects.field([...ev.cells], stage.middle(ev.id), '#ff5667', 'chime');
        return stage.wait(0.44);
      }
      case 'called': {
        this.lit(ev.row); hud.refresh(); sound.play('doors'); stage.say(ev.id, 'Stand clear. Doors closing.');
        for (const c of e.creatures) if (c.side === 'party' && alive(c) && e.inLane(c)) stage.float(c.id, 'In its way', 'bad');
        stage.look({ x: e.enemies(e.get(ev.id))[0]?.pos.x ?? e.grid.w / 2, y: ev.row + 1.5 });
        return stage.wait(1.4);
      }
      case 'blaze': {
        this.wet(); sound.hit('fire', false); buzz(30);
        if (ev.cells.length) stage.effects.field(ev.cells, cellCenter(ev.cells[0]!), '#ff9a3c', 'fire');
        return stage.wait(0.45);
      }
      case 'spread': {
        const from = stage.middle(ev.from); sound.hit('electricity', false);
        for (const id of ev.to) stage.effects.lightning([from, from.clone().setY(0.15), stage.middle(id).setY(0.15), stage.middle(id)], '#8fd0ff');
        return stage.wait(0.35);
      }
      case 'express': {
        stage.look({ x: e.enemies(e.get(e.active!.id))[0]?.pos.x ?? e.grid.w / 2, y: ev.row + 1.5 });
        sound.play('express'); buzz(40, 30, 160);
        stage.effects.express(ev.row, LANE, e.grid.w);
        await stage.wait(0.45); stage.shake(0.3); await stage.wait(0.35);
        this.lit(null); hud.refresh();
        return;
      }
      case 'letters': {
        stage.keepInView(ev.id);
        actor(ev.id)?.once('Throw');
        sound.play('pages');
        await stage.sendLetters(ev.id, ev.targets);
        for (const id of [ev.id, ...ev.targets]) stage.float(id, '+' + momentum(e.get(id))!.momentum, 'good');
        hud.refresh();
        return stage.wait(0.32);
      }
      case 'rope': {
        stage.showBoth(ev.id, ev.target);
        sound.play('swing');
        await stage.throwRope(ev.id, ev.target);
        sound.play('draw');
        return;
      }
      case 'lift': {
        stage.showBoth(ev.id, ev.target);
        actor(ev.id)?.once('Interact');
        sound.play('click');
        await stage.liftFare(ev.id, ev.target, ev.silver);
        sound.play('cups');
        stage.float(ev.id, ev.silver + ' silver', 'good');
        this.refresh(ev.target);
        return stage.wait(0.18);
      }
      case 'fork': {
        stage.showBoth(ev.id, ev.clock);
        actor(ev.id)?.once('Throw');
        sound.play('swing');
        await stage.throwFork(ev.id, ev.clock);
        this.health(e.get(ev.clock));
        sound.play('block');
        return stage.wait(0.17);
      }
      case 'ticket': {
        stage.showBoth(ev.id, ev.dog);
        actor(ev.id)?.once('Throw');
        sound.play('swing');
        await stage.throwTicket(ev.id, ev.dog);
        sound.play('block');
        return stage.wait(0.19);
      }
      case 'fled': {
        stage.hideRing(ev.id);
        if (e.tickets?.carried(ev.id)) {
          stage.showSignals(e.signals, e);
          stage.keepInView(ev.id);
          stage.float(ev.id, 'Click!', 'good');
          sound.play('arrive');
          hud.refresh();
          await stage.wait(0.42);
        }
        if (e.paidWasher && e.get(ev.id).look.body === 'washer') {
          stage.effects.ring(stage.middle(ev.id), '#ffd55a', 1, 0.4);
          stage.float(ev.id, 'Paid in full', 'good');
          sound.play('arrive');
          hud.refresh();
          await stage.wait(0.28);
        }
        if (e.shoal) {
          stage.effects.ring(stage.middle(ev.id), '#64e6ce', 1.15, 0.6);
          stage.float(ev.id, 'Swims free', 'good');
          sound.play('arrive');
          hud.refresh();
          const saved = e.creatures.filter(c => c.side === 'foe' && c.dead && c.hp > 0).length;
          return stage.swimFree(ev.id, saved);
        }
        return stage.flee(ev.id);
      }
      case 'revived': { const a = actor(ev.id); this.refresh(ev.id); return stage.wait((a?.getUp() ?? 0) * 0.6); }
      case 'kingfisher':
        stage.showBoth(ev.id, ev.target);
        sound.play('whistle');
        swoop(stage.effects, stage.middle(ev.id), stage.middle(ev.target), stage.reduced);
        return stage.wait(stage.reduced ? 0.24 : 0.67);
      case 'stormjar': {
        const targets = ev.targets.map(id => stage.middle(id));
        stage.showBoth(ev.id, ev.targets[0]!);
        sound.play('cast');
        stage.effects.lightning([stage.middle(ev.id), ...targets], '#acdcff', 0.55);
        for (const at of targets) stage.effects.sparks(at, '#ffe5a1');
        return stage.wait(0.28);
      }
      case 'star-show':
        stage.lookAtUnit(ev.id);
        sound.play('cast');
        for (const id of ev.targets) {
          const at = stage.middle(id);
          stage.effects.ring(at, '#d6c7ff', 1.05, 0.75);
          starShow(stage.effects, at, stage.reduced);
        }
        return stage.wait(stage.reduced ? 0.27 : 0.68);
      case 'gust':
        stage.lookAtUnit(ev.id);
        sound.play('surge');
        stage.effects.ring(stage.middle(ev.id), '#bcf5fd', 4.75, 0.45);
        for (const id of ev.targets) stage.effects.sparks(stage.middle(id), '#beedfa', 10);
        return stage.wait(0.27);
      case 'snapshot':
        stage.lookAtUnit(ev.id);
        sound.play('click');
        if (!stage.reduced) stage.effects.flash(stage.middle(ev.id), '#ffdf94', 2, 0.26);
        stage.effects.ring(stage.middle(ev.id), '#ffdc93', 1.1, 0.32);
        return stage.wait(0.29);
      case 'shadow':
        stage.lookAtUnit(ev.id);
        sound.play(ev.torn ? 'block' : 'cast');
        if (ev.torn) stage.effects.sparks(stage.middle(ev.id), '#e1c8ff');
        else stage.effects.ring(stage.middle(ev.id), '#c5a1ff', 1.25, 0.51);
        return stage.wait(0.28);
      case 'stop-bell':
        if (!stage.reduced) {
          stage.lookAtUnit(footboard.id);
          await stage.wait(0.42);
          stage.say(footboard.id, 'I see you!');
          stage.effects.ring(stage.middle(footboard.id), '#ffcf64', 2.3, 0.55);
          await stage.wait(0.62);
        }
        sound.play('bell');
        stage.showBoth(ev.id, ev.targets[0]!);
        stage.float(ev.id, 'Car Thirty · Stop', 'good');
        for (const id of ev.targets) stage.effects.ring(stage.middle(id), '#ffac64', 1.8, 0.61);
        return stage.wait(0.48);
      case 'parade':
        stage.showBoth(ev.id, ev.targets.at(-1)!);
        sound.play('bell');
        for (const id of ev.targets) stage.effects.ring(stage.middle(id), '#8ae7db', 0.85, 0.48);
        return stage.wait(0.25);
      case 'bellwire':
        sound.play('bell');
        stage.effects.ring(stage.middle(ev.id), '#ffca56', 1.3, 0.5);
        stage.float(ev.id, 'Bellwire!', 'bad');
        return stage.wait(0.35);
      case 'knots': {
        const guard = actor(ev.id), friend = actor(ev.target);
        if (!guard || !friend) return;
        stage.showBoth(ev.id, ev.target);
        const at = stage.middle(ev.target), c = e.get(ev.id);
        guard.face(at.x, at.z, stage.reduced);
        if (!c.shield?.raised && !c.effects.some(x => x.id === 'guard-ally')) guard.once('Block_Hit');
        catchThread(stage.effects, guard, friend, stage.reduced);
        sound.play('block');
        return stage.wait(0.48);
      }
      case 'block': {
        await stage.intercept(ev.id, ev.target, ev.source, !!ev.magic);
        this.postures();
        sound.play('block');
        stage.float(ev.target, 'Blocked ' + ev.amount, 'good');
        hud.refresh();
        await stage.wait(0.32);
        if (!ev.magic) await actor(ev.id)?.equip(wardrobeOf(e.get(ev.id)));
        return;
      }
      case 'signature': {
        const a = actor(ev.id);
        if (!a) return;
        const other = ev.targets.find(id => id !== ev.id);
        if (other && ev.move !== 'gate') {
          const at = stage.middle(other);
          a.face(at.x, at.z, stage.reduced);
        }
        const strum = ev.move === 'encore' && a.look.features.includes('lute');
        if (strum) a.playLute(true);
        else if (ev.move === 'foretold' || ev.move === 'cornered') a.cast(ev.move === 'foretold');
        else if (ev.move === 'cups') a.raiseCup();
        else if (ev.move === 'gate') {
          const c = e.get(ev.id);
          if (!c.shield?.raised && !c.effects.some(x => x.id === 'guard-ally')) a.once('Block_Hit');
        } else a.once('Cheer');
        sound.play(SIGNATURE_SOUND[ev.move]);
        try {
          for (const id of ev.targets) {
            const recipient = actor(id);
            if (recipient) signature(stage.effects, ev.move, a, recipient, stage.reduced);
          }
          await stage.wait(0.45);
        } finally {
          if (strum) a.playLute(false);
        }
        return;
      }
      case 'trolley': {
        const car = e.trolley!;
        stage.look(car.center);
        actor(ev.id)?.once('Interact');
        sound.play('doors');
        await stage.rollTrolley(car.at.x, true);
        stage.showSignals([], e);
        stage.say('extra-brakeman', car.arrived ? 'We’re over!' : car.pushes === 1 ? 'First catch. Give me a second.' : 'One more. I can see the roof.');
        hud.refresh();
        sound.play(car.arrived ? 'arrive' : 'block');
        return stage.wait(0.45);
      }
      case 'belt': {
        stage.showSignals(e.signals, e);
        hud.refresh();
        sound.play(e.winner ? 'arrive' : 'doors');
        return stage.wait(0.65);
      }
      case 'winch': {
        stage.keepInView(ev.id);
        actor(ev.id)?.once('Interact');
        stage.showSignals([], e);
        hud.refresh();
        sound.play(e.pulls === 2 ? 'arrive' : 'block');
        return stage.wait(0.65);
      }
      case 'pose': {
        if (ev.pose === 'retch') return stage.reduced ? undefined : stage.wait(actor(ev.id)?.retch() ?? 0);
        if (ev.pose === 'interact' && e.signals.length) stage.showSignals(e.signals, e);
        const a = actor(ev.id), c = e.get(ev.id);
        if (ev.pose === 'block') {
          if (!c.shield?.raised && !c.effects.some(x => x.id === 'guard-ally')) a?.once('Block_Hit');
          sound.play('block');
        } else a?.once(ev.pose === 'throw' ? 'Throw' : ev.pose === 'interact' ? 'Interact' : 'Cheer');
        void a?.equip(wardrobeOf(c));
        return stage.wait(0.45);
      }
      case 'over':
        if (e.goal.kind === 'hold' && e.goal.guard && ev.winner === 'party' && this.line.plan.scene === 'roofs') {
          // If the last collector fell early, finish winding the other brakes.
          for (let n = Math.min(e.round, e.goal.rounds); n <= e.goal.rounds; n++) await this.guardProgress(n, true);
        }
        if (e.goal.kind === 'hold' && e.goal.stairs && ev.winner === 'party') {
          await stage.climbStairs(platformRiders.map(r => r.id), e.round, 'escape');
        }
        this.score(); sound.play(ev.winner === 'party' ? 'won' : 'lost'); buzz(...(ev.winner === 'party' ? [20, 60, 20, 60, 90] : [220])); for (const c of e.creatures) if (c.side === ev.winner && canAct(c)) actor(c.id)?.once('Cheer'); return stage.wait(1.2);
    }
  }

  /** The music tightens when somebody is down or nearly. */
  private score() { this.sound.mood(this.e.winner ? 'calm' : this.e.creatures.some((c) => isHero(c) && !c.dead && c.hp <= c.maxHp / 4) ? 'danger' : this.e.pitch ? 'busk' : 'fight'); }

  private lit(row: number | null) { this.stage.light(row, LANE, this.e.grid.w); }
  // Trip applies prone after its roll is logged. Follow the live condition
  // through the next event or decision, including a restored turn.
  private postures() {
    const { e, stage } = this;
    stage.showLights(e.orbs);
    const photographs: Pt[] = [];
    for (const c of e.creatures) {
      const live = alive(c), shield = c.shield;
      const ready = live && shield && !shieldBroken(shield);
      const id = ready && c.effects.find(x => x.id === 'guard-ally')?.note;
      const ally = id && e.get(id);
      const guard = ally && alive(ally) && e.canReact(c) && e.inReach(c, ally, 5) ? stage.units.get(ally.id)?.actor : undefined;
      const actor = stage.units.get(c.id)?.actor;
      if (live) actor?.lie(condition(c, 'prone') > 0);
      const line = live && c.effects.find(f => f.rope);
      actor?.ropedBy(line ? stage.units.get(line.source)?.actor : undefined);
      const photo = live && c.effects.find(f => f.id === 'snapshot')?.note;
      if (photo) photographs.push(...e.cells(c, unkey(photo)));
      const seen = e.rules.seek && c.side === 'foe' && e.active?.side === 'party' && !e.hiddenFrom(c, e.active);
      actor?.mark(c.dead ? [] : seen ? c.effects.filter(f => f.id !== 'hidden') : c.effects);
      actor?.defend(!!ready && shield.raised, live && c.effects.some(x => x.id === 'shield-spell'), guard,
        live && !!takingCover(c));
    }
    if (photographs.length || stage.photographs.root.visible) stage.photographs.show(photographs);
  }
  private health(c: Creature) {
    this.stage.setHealth(c, this.e.winding.pending(c) / c.maxHp);
  }
  private refresh(id: string) { this.health(this.e.get(id)); this.hud.refresh(); }

  // ---- the player's turn ----

  private choose(c: Creature): Promise<Command | 'undo'> {
    const { stage, hud, e } = this;
    const actions = actionsFor(e, c);
    stage.keepInView(c.id);
    if (this.settings.autoEnd && this.undoTo === null && c.turn.actions === 0 && !actions.some(a => freeMove(e, c, a))) {
      return Promise.resolve({ action: 'end' });
    }
    const stride = actions.find((a) => a.id === 'stride')!, stand = actions.find((a) => a.id === 'stand' && !a.blocked);
    if (this.march?.id === c.id) {
      const { to, then } = this.march, legs = stride.blocked || key(c.pos) === key(to) ? null : e.journey(c, to, c.turn.actions);
      if (legs) return Promise.resolve({ action: 'stride', target: { point: legs[0]!.path.at(-1)! } });
      const arrival = this.march.arrival;
      if (arrival && key(c.pos) === key(to) && actions.some(a => a.id === arrival.action && !a.blocked)
        && (arrival.action !== 'light-signal' || e.nearbySignal(to)?.at === arrival.at)) {
        this.march = null;
        return Promise.resolve({ action: arrival.action, ...(arrival.action === 'light-signal' && { target: {} }) });
      }
      const strike = then && actions.find((a) => a.id === then.strike), target = then && { creatures: [then.at] };
      if (strike && !strike.blocked && key(c.pos) === key(to) && (strike.attack?.range || !condition(c, 'prone')) && aimed(e, c, strike, target!)) { this.march = null; this.aimedAt = then!.at; return Promise.resolve({ action: strike.id, target: target! }); }
    }
    this.march = null;
    const strikes = quickStrikes(actions);
    const walksFor = new Map<string, Map<string, Walk>>();
    const walks = (a: Action) => { let w = walksFor.get(a.id); if (!w) walksFor.set(a.id, (w = a.aim.kind === 'move' ? a.aim.walks() : new Map())); return w; };
    // A one-square map tap should never offer a free hit when a Step can
    // make the same move. An explicit Stride still does exactly what it says.
    const threatened = e.threats(c).length > 0;
    const step = actions.find(a => a.id === 'step' && !a.blocked && (threatened || !a.cost));
    const shortMove = step ?? actions.find(a => a.id === 'escape-stride' && !a.blocked);
    const defaultMove = stride.blocked && shortMove ? shortMove : stride;
    const quickMove = (to: Pt) => shortMove && key(to) !== key(c.pos) && walks(shortMove).has(key(to)) ? shortMove : null;

    const far = stride.blocked || c.turn.actions < 2 ? [] : [...e.walks(c, e.speed(c) * c.turn.actions).values()]
      .map(w => w.path.at(-1)!).filter(p => !walks(stride).has(key(p)));
    const lamps = lampRescues(e, c, actions);
    const marked = c.turn.actions < 2 ? [] : e.enemies(c).filter(foe => crossfireBonus(e, c, foe));
    // The board is fixed until a command is committed. Work out each route's angle only once.
    const destinations = new Map<string, { move: Pt[]; aid: Pt[]; angles: Map<string, string[]> }>();
    const routes = (move: Action) => {
      const prior = destinations.get(move.id);
      if (prior) return prior;
      const plain: Pt[] = [], green: Pt[] = [], angles = new Map<string, string[]>();
      for (const [id, walk] of walks(move)) {
        const at = walk.path.at(-1)!;
        let best = 0;
        for (const foe of marked) {
          if (!strikes.some(a => !a.blocked && a.attack && !strikeBlocked(e, c, a.attack, foe, at))) continue;
          const bonus = crossfireBonus(e, c, foe, at);
          best = Math.max(best, bonus);
          if (!angles.has(id)) angles.set(id, []);
          angles.get(id)!.push(`+${bonus} Crossfire against ${foe.name}`);
        }
        (best === 3 ? green : plain).push(at);
      }
      const painted = { move: plain, aid: green, angles };
      destinations.set(move.id, painted);
      return painted;
    };

    return new Promise((resolve) => {
      let selected: Action | null = null, chosen: string[] = [], hover: Aimed = { cell: null, unit: null, x: 0, y: 0, touch: false }, armed: string | null = null;
      const barrage = (a: Action | null) => e.rules.barrage && a?.spell === 'force-barrage' && a.aim.kind === 'creature' && a.aim.count > 1;
      const pairBlocked = (a: Action, x: Creature) => a.aim.kind === 'creature' && a.aim.pair && chosen[0] && chosen[0] !== x.id
        ? a.aim.pair(e.get(chosen[0]), x) : null;
      const lesson = this.settings.lessons ? lessonFor(e, c, this.taught) : null;
      if (lesson) {
        const { title, text } = LESSONS[lesson]!;
        hud.teach({ title, text: text(hud.touch, actions, e, this.taught) });
        this.taught.push(lesson);
      }
      const finish = (command: Command | 'undo') => { hud.onSignalPlan = undefined; hud.onPick = () => false; stage.paint({}); hud.tip(null); hud.teach(null); hud.actions(c, [], null, () => {}); resolve(command); };
      this.wake = () => finish({ action: 'end' });
      const commit = (a: Action, target: ActionTarget = {}) => { if (!aimed(e, c, a, target)) return; this.aimedAt = a.id.startsWith('strike:') ? target.creatures![0]! : null; finish({ action: a.id, target }); };
      /** A body can stand in front of another square. Whoever the current action can reach wins, then an open square over a friend. */
      const unitAt = (p: Aimed) => {
        if (p.named) return e.get(p.unit!);
        const reach = selected?.aim;
        if (reach && reach.kind !== 'creature') return undefined;
        if (p.touch && armed) { const again = stage.nearest(p, 34, (x) => x === armed); if (again) return e.get(again); }
        if (p.touch && reach?.kind === 'creature') { const id = stage.nearest(p, 48, (x) => { const t = e.creatures.find((y) => y.id === x); return !!t && reach.why(t) === null; }); if (id) return e.get(id); }
        const under = [e.creatures.find((x) => x.id === p.unit), p.cell ? e.occupant(p.cell) : undefined].filter((x) => x !== undefined), aim = selected?.aim;
        if (!aim && p.cell && !e.occupant(p.cell) && under[0]?.side === c.side && !stride.blocked && e.journey(c, p.cell, c.turn.actions)) return undefined;
        if (!aim && p.touch && p.cell && !e.occupant(p.cell) && under[0] && !strikeAt(under[0]) && stage.behind(p, p.cell, under[0].id) && !stride.blocked && e.journey(c, p.cell, c.turn.actions)) return undefined;
        return under.find((x) => (aim?.kind === 'creature' ? aim.why(x) === null : !aim && x.side === 'foe' && alive(x))) ?? under[0];
      };
      const freeRay = actions.find(a => a.id === 'free-ray' && !a.blocked);
      const strikeAt = (x: Creature) => freeRay?.aim.kind === 'creature' && !freeRay.aim.why(x) ? freeRay
        : strikes.find((a) => !a.blocked && a.aim.kind === 'creature' && a.aim.why(x) === null);
      const sorties = new Map<string, Sortie | null>();
      /** Prefer closing in to a long throw unless the player is following up a throw. */
      const reachFor = (x: Creature) => {
        if (!sorties.has(x.id)) {
          const direct = strikeAt(x);
          const longThrow = direct?.id.endsWith(':thrown') && direct.attack?.range && e.gap(c, x) > direct.attack.range * 2;
          const approach = !direct || (longThrow && this.aimedAt !== x.id);
          sorties.set(x.id, x.side === 'foe' && alive(x) && approach ? sortie(e, c, x) : null);
        }
        return sorties.get(x.id)!;
      };
      const bestStrike = (x: Creature) => strikeAt(x) ?? strikes[0];

      const activeCover = takingCover(c);
      /** Names whoever would get a free swing, and marks them on the map. */
      const warn = (path?: Pt[], step = false) => {
        const by = step ? [] : e.threats(c, path);
        alarm = by.flatMap(x => e.cells(x));
        const risks = by.map(x => `${x.name} gets a Reactive Strike`);
        if (activeCover && path && path.length > 1) {
          if (selected?.id === 'crawl') risks.push('Crawling ends Take Cover');
          else if (e.rules.coverDuration) risks.push('Moving ends Take Cover');
        }
        if (!step && path && !condition(c, 'prone') && e.slippery(path)) risks.push('Slick floor. They could slip and fall');
        if (path?.some((p, i) => i > 0 && e.burning(c, p))) risks.push('That’s on fire');
        const fire = path && fireRisk(e, c, path.at(-1));
        if (fire) risks.push(`End your turn here · ${fire} fire`);
        if (path) for (let i = 1; i < path.length; i++) {
          const aura = stenchAt(e, c, path[i]!, path[i - 1]);
          if (aura) { risks.push(`Stench · DC ${aura.dc} Fortitude or sickened`); break; }
        }
        if (path && e.playback.danger(c, path.at(-1))) risks.push('Playback shocks this square at the end of the round');
        if (path && e.inLane(c, path.at(-1))) risks.push('The express is coming through here');
        return risks;
      };
      const actionRisks = (a: Action) => {
        const risks = hud.actionWarnings(a, c);
        if (a.provokes || a.bomb) risks.push(...warn());
        if (activeCover && e.rules.coverDuration && (breaksCover(e, a) || a.id === 'change-places' || a.id === 'make-room' || (a.id === 'stand' && activeCover.note === 'prone'))) {
          risks.push('Ends Take Cover');
        }
        return risks;
      };
      const plans = new Map<string, ObjectiveRoute | undefined>();
      const onArrival = (r: ObjectiveRoute) => actions.find(a => a.id === r.arrival?.action && !a.blocked);
      const routeToObjective = (at: Pt | null, over?: Creature) => {
        if (!at || selected || (over && over !== c) || !(e.relay || e.trolley || e.signals.length)) return;
        if (!plans.has(key(at))) plans.set(key(at), objectiveRoute(e, c, at));
        const route = plans.get(key(at));
        if (!route || (route.legs.length ? stride.blocked : !onArrival(route))) return;
        return route;
      };
      const takeRoute = (route: ObjectiveRoute) => {
        if (!route.legs.length) {
          const use = onArrival(route);
          if (use) commit(use);
          return;
        }
        this.march = { id: c.id, to: route.to, ...(route.arrival && { arrival: route.arrival }) };
        commit(stride, { point: route.legs[0]!.path.at(-1)! });
      };
      const showRoute = (route: ObjectiveRoute) => {
        const path = route.legs.flatMap(leg => leg.path.slice(1));
        const title = hud.touch ? route.brief : route.label + ' · ' + route.cost + (route.cost === 1 ? ' action' : ' actions');
        const lines = hud.touch && !route.keepDetailOnTouch ? [] : [route.detail ?? route.brief];
        hud.tip({ x: hover.x, y: hover.y, title, lines, warn: path.length ? warn([c.pos, ...path]) : [] });
        return path;
      };
      const describeLight = ({ lit, dim }: ReturnType<typeof lightChanges>, lines: string[], risks: string[]) => {
        const names = (xs: Creature[]) => xs.map(x => x === c ? 'you' : x.name).join(', ');
        const foes = lit.filter(x => x.side !== c.side), friends = lit.filter(x => x.side === c.side);
        if (foes.length) lines.push('Lights ' + names(foes));
        if (friends.length) risks.push('Lights ' + names(friends) + ' for enemies too');
        if (dim.length) lines.push('Back in dim light · ' + names(dim));
      };
      let alarm: Pt[] = [];
      const repaint = () => {
        alarm = [];
        const groups: Partial<Record<Tint, Pt[]>> = {}, over = unitAt(hover), at = hover.cell;
        const a = selected;
        if (at) groups.hover = [at];
        if (!a || a.aim.kind === 'move') {
          const move = a ?? defaultMove, objective = routeToObjective(at, over);
          if (objective) {
            groups.path = showRoute(objective);
            groups.aid = [objective.to];
          } else if (!move.blocked) {
            const w = walks(move);
            const tiles = routes(move);
            groups.move = tiles.move;
            groups.aid = tiles.aid;
            if (!a) groups.far = far;
            const near = at && !over && w.get(key(at)), legs = near ? [near] : (at && !over && !a && e.journey(c, at, c.turn.actions)) || [];
            if (legs.length) {
              groups.path = legs.flatMap(l => l.path.slice(1));
              const path = [c.pos, ...groups.path];
              const action = a ?? quickMove(at!) ?? stride;
              const lines = legs.length > 1 ? [`${legs.length} actions`] : [...(tiles.angles.get(key(at!)) ?? [])];
              const risks = [...hud.actionWarnings(action, c), ...warn(path, action.aim.kind === 'move' && action.aim.safe)];
              if (action.aim.kind === 'move' && action.aim.departureRadius) {
                const { foes } = splash(action, at!);
                groups.danger = foes.flatMap(x => e.cells(x));
                lines.unshift(foes.length ? '4d6 force where you leave · ' + foes.map(x => x.name).join(', ') : 'No foes at departure');
                if (condition(c, 'grabbed')) lines.push('Escape the grab');
              }
              if (action.id === 'stride' || action.id === 'escape-stride') {
                for (const leg of legs) {
                  const patient = lampPatient(e, c, leg.path[0]!, leg.path.at(-1)!);
                  if (!patient) continue;
                  lines.unshift('Lamp · ' + patient.name + ' +' + e.healing(patient, LAMP_HEAL).amount + ' HP');
                  break;
                }
              }
              if (action.id === 'crawl') lines.unshift('Stay prone and off-guard');
              if (action.id === 'round-trip') lines.unshift('Free return · ' + action.badge + ' Momentum');
              if (action.id === 'cut-through') {
                const foes = crossedFoes(e, c, path);
                lines.unshift(foes.length ? 'Off-guard · ' + foes.map(x => x.name).join(', ') : 'No foes crossed');
              }
              if (threatened && action.id === 'step') {
                const waiting = e.threatsAt(c, at!);
                if (waiting.length) risks.push('Still in reach of ' + waiting.map(x => x.name).join(', '));
                else lines.push('Clear of Reactive Strike');
              }
              if (e.belt?.records.some(s => e.belt!.inReach(e, at!, s.at))) lines.push('Catch a record when the belt moves');
              const cover = hud.coverOnArrival(c, at!, c.turn.actions - (legs.length > 1 ? legs.length : action.cost));
              if (cover) lines.push(cover);
              if (e.rules.auras) {
                const { gained, lost, saves } = auraChanges(e, c, action.aim.kind === 'move' && action.aim.departureRadius ? [at!] : path);
                const names = (xs: Creature[]) => xs.map(x => x === c ? 'you' : x.name).join(', ');
                if (gained.length) lines.push('Inside Bless · ' + names(gained));
                if (lost.length) risks.push('Leaving Bless · ' + names(lost));
                if (saves.length) lines.push('Bane · Will save for ' + names(saves));
              }
              if (e.orbs.length && e.lighting.dim) describeLight(lightChanges(e, { walk: { who: c, to: at! } }), lines, risks);
              if (e.rules.stealth) {
                const spotted = spottedAlong(e, c, path);
                if (spotted.length) lines.push('Spot ' + spotted.map(x => x.name).join(', ') + ' · no longer hidden');
              }
              const feet = legs.reduce((t, l) => t + l.cost, 0);
              hud.tip({ x: hover.x, y: hover.y, title: (action.id === 'crawl' ? 'Crawl · ' : action.id === 'escape-stride' ? 'Free Stride · ' : action !== move ? 'Step · ' : '') + feet + ' feet', lines, warn: risks, movement: true });
            }
            else if (!over) hud.tip(null);
          } else if (!over) hud.tip(at && !a && stand ? { ...hover, title: `${c.name} is on the ground`, lines: [stand.desc], warn: stand.provokes ? warn() : [] } : null);
          if (!a && over && over !== c) {
            const s = over.side === 'foe' && alive(over) ? bestStrike(over) : undefined, walk = reachFor(over);
            const why = s && s.aim.kind === 'creature' ? (s.blocked ?? s.aim.why(over)) : null;
            const route = walk?.legs.flatMap((l, i) => (i ? l.path.slice(1) : l.path));
            if (walk?.reload) {
              hud.creatureTip(over, hover, { preview: walk.preview, effect: hud.touch ? undefined : 'Reload then shoot · 2 actions', why: null,
                warn: [...hud.actionWarnings(walk.reload, c), ...actionRisks(walk.strike)] });
            } else if (walk && route) {
              groups.path = route.slice(1);
              hud.creatureTip(over, hover, { preview: walk.preview, effect: `${walk.legs.reduce((t, l) => t + l.cost, 0)} feet first, ${walk.legs.length + 1} actions in all`, why: null, warn: warn(route) });
            } else if (s && s === freeRay) {
              hud.creatureTip(over, hover, { preview: null, effect: 'Free ray · ' + s.effect!(over), why, warn: [] });
              groups.aid = [...(groups.aid ?? []), ...e.cells(over)];
            } else hud.creatureTip(over, hover, { preview: s && !why ? s.preview!(over) : null, why, warn: s && !why ? actionRisks(s) : [] });
            groups.danger = walk || (s && s !== freeRay && !why) ? e.cells(over) : [];
          }
        } else if (a.aim.kind === 'creature') {
          const aim = a.aim, legal = e.creatures.filter((x) => aim.why(x) === null && !pairBlocked(a, x));
          if (a.id === 'signature' || a.id === 'take-picture' || isChannel(a.spell)) {
            // The same action can target either side.
            groups.aid = legal.filter(x => x.side === c.side).flatMap(x => e.cells(x));
            groups.reach = legal.filter(x => x.side !== c.side).flatMap(x => e.cells(x));
          } else {
            const helps = (a.group === 'item' && legal.every(x => x.side === c.side)) || (a.spell && SPELLS[a.spell]!.beneficial) || a.medicine || a.id === 'battle-medicine' || a.id === 'send-medicine' || a.id === 'share-supper' || a.id === 'watch' || a.id === 'guard-ally' || a.id === 'relay' || a.id === 'emergency-parcel' || (a.destination && !a.attack);
            groups[helps || a.id === 'free-ray' || a.id === 'return-quarter' ? 'aid' : 'reach'] = legal.flatMap(x => e.cells(x));
          }
          if (over && a.destination && legal.includes(over)) {
            const to = a.destination(over);
            if (to) groups.hover = [to];
          }
          groups.danger = [...new Set(chosen)].flatMap(id => e.cells(e.get(id)));
          if (over) {
            const why = aim.why(over) ?? pairBlocked(a, over), rolled = (over.side !== c.side || a.group === 'skill') && a.preview;
            const risks = why ? [] : a.route ? warn(a.route(over) ?? undefined) : actionRisks(a);
            if (!why && !rolled && a.spell) risks.push(...visibilityNote(e, spellSight(e, c, SPELLS[a.spell]!, aim, over)));
            if (!why && a.id === 'uncork-storm') {
              const { targets, wet } = stormPath(e, c, over);
              groups.danger = [...new Set([...targets, ...wet])].flatMap(x => e.cells(x));
              const friends = wet.filter(x => x.side === c.side);
              if (friends.length) risks.push('Water can shock ' + friends.map(x => x.name).join(', '));
            }
            if (!why && a.bomb) {
              const nearby = e.rules.splash && e.interception(c, over, false) ? [] : splashTargets(e, over);
              groups.danger = [over, ...nearby].flatMap(x => e.cells(x));
              const bomb = a.bomb;
              const friends = nearby.filter(x => x.side === c.side);
              if (e.rules.splash) {
                const harm = friends.flatMap(x => {
                  const amount = splashDamage(e, x, bomb);
                  return amount ? [`${x === c ? 'you' : x.name} for ${amount}`] : [];
                });
                if (harm.length) risks.push('A hit splashes ' + harm.join(', '));
              } else if (friends.length) risks.push(`Even a miss can splash ${friends.map(x => x.name).join(', ')}`);
            }
            if (hud.touch && !why && aim.pair && chosen.length) {
              hud.tip(null);
            } else if (hud.touch && !why && a.id === 'throw-ticket') {
              hud.tip({ x: hover.x, y: hover.y, title: over.name + ' · ' + a.effect!(over), lines: [] });
            } else if (hud.touch && !why && a.destination && rolled) {
              // Leave room to see the landing square above the confirmation.
              const p = rolled(over), odds = percent(p.odds[0] + p.odds[1]);
              const hit = p.damage ? ' · ~' + Math.round(p.damage[0]) + ' damage' : '';
              hud.tip({ x: hover.x, y: hover.y, title: over.name + ' · ' + over.hp + ' HP',
                lines: [odds + ' to hit' + hit, ...(p.also ? [p.also] : [])], warn: risks });
            } else {
              const shards = barrage(a) && chosen.length ? chosen.filter(id => id === over.id).length || 1 : undefined;
              hud.creatureTip(over, hover, { preview: !why && rolled ? rolled(over) : null, effect: !why && !rolled ? a.effect?.(over, shards) : undefined, why, warn: risks });
            }
          } else hud.tip(null);
        } else if (a.aim.kind === 'seek') {
          groups.reach = a.aim.targets.flatMap(x => e.cells(x));
          if (!at) hud.tip(null);
          else {
            const { cells, checks } = seekScan(e, c, at);
            groups.move = cells;
            groups.aid = checks.flatMap(x => e.cells(x.target));
            hud.tip({ ...hover, area: true, title: 'Seek · 30-foot cone', lines: hud.seekLines(c, checks), warn: actionRisks(a) });
          }
        } else if (a.aim.kind === 'light') {
          const aim = a.aim, old = aim.move ?? aim.replace;
          if (old) groups.path = [orbPosition(old)];
          const why = at && misaimed(e, c, aim, at);
          if (!at) hud.tip(null);
          else if (why) hud.tip({ ...hover, title: why, lines: [] });
          else {
            const { orb, cells, lit, dim } = lightPreview(e, c, aim, at);
            groups.reach = cells;
            const lines: string[] = [], risks = actionRisks(a);
            if (orb) lines.push(orb.carrier ? `Follows ${orb.carrier === c ? 'you' : orb.carrier.name}` : 'Stays here');
            describeLight({ lit, dim }, lines, risks);
            if (!lit.length && !dim.length) lines.push('No change in lighting for anyone');
            hud.tip({ ...hover, area: true, title: orb ? `${a.name} · ${orb.radius}-foot radius` : 'Dismiss Light', lines, warn: risks });
          }
        } else if (a.aim.kind !== 'none') {
          const point = a.aim.kind === 'emanation' ? c.pos : at, why = point && misaimed(e, c, a.aim, point), here = { x: hover.x, y: hover.y, area: a.aim.kind === 'emanation' || !!a.shaped };
          groups.reach = a.aim.kind === 'oil' || a.aim.kind === 'track' ? a.aim.targets : areaReach(e, c, a.aim);
          if (!point) hud.tip(null);
          else if (why) hud.tip({ ...here, title: why, lines: [] });
          else if (a.aim.kind === 'track') {
            const { cells, caught } = e.trackAt(point.y - 1);
            groups.danger = cells;
            const foes = caught.filter(x => x.side !== c.side), friends = caught.filter(x => x.side === c.side);
            hud.tip({ ...here, title: 'New express lane', lines: [
              foes.length ? 'In its path · ' + foes.map(x => x.name).join(', ') : 'No foes in its path',
              '2d8 damage, Reflex save. Arrives on the driver’s next turn.',
            ], warn: friends.map(x => `Also threatens ${x.name}`) });
          }
          else {
            const { cells, foes, friends, fire } = splash(a, point);
            const kind = a.aura ? a.aura === 'bless' : a.spell ? SPELLS[a.spell]!.beneficial : a.id === 'signature' || a.id === 'chain-letter' || a.id === 'start-parade';
            groups[kind ? 'aid' : 'danger'] = fire ? [...cells, ...fire.cells] : cells;
            const said = (x: Creature) => {
              const p = a.preview?.(x, point), hurt = p?.damage && Math.round(p.damage[0]);
              if (!p) return x.name;
              const change = impactOf(x, p);
              if (p.immuneToDamage) return x.name + ' · ' + change;
              const notes = e.rules.areaCover && p.save === 'ref' ? p.notes : [];
              const odds = `${x.name}, ${percent(p.odds[0] + p.odds[1])} to fail${hurt ? `, ~${hurt} damage` : ''}`;
              return [odds, ...notes, change].filter(Boolean).join(' · ');
            };
            const names = (xs: Creature[]) => xs.map((x) => (a.effect && x.side === c.side ? `${x.name} (${x.hp} of ${x.maxHp})` : x.name)).join(', ');
            const eased = a.effect ? friends.filter((x) => x.hp < x.maxHp) : friends;
            if (a.aura && a.aim.kind === 'emanation') {
              const active = auraOf(c, a.aura), before = !a.spell && active?.aura;
              const title = a.name + ' · ' + (before ? before.radius + ' → ' : '') + a.aim.radius + ' ft';
              const lines: string[] = [], risks = actionRisks(a);
              if (a.aura === 'bless') {
                lines.push('+1 status to attacks');
                for (const x of friends) {
                  const covered = e.mods(x, 'attack').used.some(m => m.type === 'status' && m.value > 0);
                  const note = e.immuneTo(x, 'mental') ? ' · Immune' : covered ? ' · Already boosted' : before ? ' · New' : '';
                  lines.push((x === c ? 'You' : x.name) + note);
                }
              } else {
                lines.push('−1 to attacks · Will ' + spellDcText(e.dc(c, 'spell')));
                for (const x of foes) {
                  if (e.immuneTo(x, 'mental')) lines.push(x.name + ' · Immune');
                  else if (before && before.failed.includes(x.id)) lines.push(x.name + ' · Already affected');
                  else lines.push(said(x));
                }
                if (!foes.length) lines.push('No foes inside yet');
              }
              if (a.spell && active) risks.push('Replaces your current aura');
              lines.push(before ? roundsLeft(active!.expires!.turns) + ' · No slot' : '10 rounds · Sustain next turn for +10 ft');
              hud.tip({ ...here, title, lines, warn: risks });
            }
            else if (a.incapacitationRank) {
              const lines = [`Will · ${spellDcText(e.dc(c, 'spell'))} · Rank ${a.incapacitationRank}`];
              if (a.spell !== 'sleep') lines.push('Failure blinds and stuns · Success dazzles');
              else if (!e.rules.sleep) lines.push('Failure puts them to sleep');
              else lines.push(a.incapacitationRank >= 4 ? 'Failure · prone and asleep through noise for 1 turn, 10 on a critical failure'
                : 'Failure · asleep until noise, damage, healing or Wake Up', 'Success · −1 Perception for a round');
              const risks = actionRisks(a);
              for (const x of [...foes, ...friends]) {
                const p = a.preview!(x), guard = p.incapacitation!;
                if (guard.immune) { lines.push(x.name + ' · ' + guard.immune); continue; }
                const text = `${x.name}, ${percent(p.odds[0] + p.odds[1])} to fail` +
                  (guard.improved ? ` · Level ${x.level} improves the save by one degree` : '') +
                  (a.spell === 'dizzying-colors' ? ` · ${percent(guard.success)} dazzled only` : '');
                if (x.side === c.side) risks.push((x === c ? 'Hits you · ' : 'Hits ') + text);
                else lines.push(text);
              }
              if (!foes.length) lines.push('No foes caught');
              hud.tip({ ...here, title: a.name, lines, warn: risks });
            }
            else if (e.rules.channels && isChannel(a.spell)) {
              const id = a.spell, { dice } = channelRoll(e, c, id);
              const heals = (x: Creature) => channelEffect(id, x) === 'heal';
              const patients = friends.filter(heals), harmed = foes.filter(x => !heals(x));
              const aidedFoes = foes.filter(heals), hurtFriends = friends.filter(x => !heals(x));
              const risks = [...aidedFoes.map(x => `Also heals ${x.name} for ${dice} HP`),
                ...hurtFriends.map(x => 'Hits ' + said(x)), ...actionRisks(a)];
              groups.aid = [...patients, ...aidedFoes].flatMap(x => e.cells(x));
              groups.danger = [...harmed, ...hurtFriends].flatMap(x => e.cells(x));
              const lines = patients.length ? [`Restores ${dice} HP · ${names(patients)}`] : [];
              if (groups.danger.length) lines.push(`Fortitude · ${spellDcText(e.dc(c, 'spell'))}`, ...harmed.map(said));
              hud.tip({ ...here, title: `${a.name} · 30 feet`, lines, warn: risks });
            }
            else if (a.id === 'chain-letter') hud.tip({ ...here, title: a.name,
              lines: friends.map(x => (x === c ? 'You' : x.name) + ' · ' + a.effect!(x)) });
            else if (a.spell === 'dawn-bell') {
              const call = c.feats.has('morning-call');
              const helped = friends.filter(x => {
                const extra = call && morningCall(x);
                return x.hp < x.maxHp || condition(x, 'frightened') || (extra && (extra.stand || extra.clear));
              });
              hud.tip({ ...here, title: a.name, lines: [
                a.effect!(c) + ' · clears fear', ...(call ? ['Stand if free · end persistent damage'] : []),
                ...(helped.length ? [names(helped)] : []),
                ...(foes.length ? ['Burns ' + names(foes)] : []),
                ...(!helped.length && !foes.length ? ['Nobody needs help here'] : []),
              ], warn: actionRisks(a) });
            }
            else if (kind) hud.tip({ ...here, title: a.name, lines: [a.effect ? `${a.effect(c)} each` : a.desc, eased.length ? names(eased) : 'Nobody here is hurt', ...(a.effect && foes.length ? [`Burns ${names(foes)}`] : [])], warn: actionRisks(a) });
            else {
              let title = a.aim.kind === 'oil' ? a.name : foes.length ? `${foes.length} foe${foes.length > 1 ? 's' : ''} caught` : 'No foes caught';
              if (a.shaped) title += ' · ' + a.shaped;
              const lines = foes.map(said), risks = friends.map(x => `Hits ${said(x)}`);
              const save = a.spell && SPELLS[a.spell]!.defense;
              if (save && save !== 'ac') lines.unshift(`${SAVE_NAMES[save]} · ${spellDcText(e.dc(c, 'spell'))}`);
              if (a.id === 'star-show') lines.unshift('Dazzled and off-guard until your next turn');
              if (a.id === 'north-wind') {
                const moves = gustForecast(e, c, foes);
                const steps = moves.flatMap(m => m.path.slice(1));
                groups.path = [...new Map(steps.map(p => [key(p), p])).values()];
                lines.length = 0;
                if (moves.length > 1) title += ' · farthest first';
                for (const { foe, path, hazard } of moves) {
                  const feet = (path.length - 1) * 5;
                  const effect = hazard
                    ? hazard.name + ' · ' + hazard.dice + ' ' + hazard.type + (hazard.flat ? '' : ' · DC ' + hazard.dc + ' Reflex')
                    : feet ? feet + ' feet' : 'Blocked';
                  lines.push(foe.name + ' · ' + effect);
                  if (!condition(foe, 'prone') && e.slippery(path.slice(0, -1))) risks.push(foe.name + ' may slip and stop short');
                }
              }
              if (a.spell === 'whistle-stop') lines.unshift('Foes only · lose reaction unless critical save · push 10 feet on failure');
              if (a.spell === 'gravity-well') lines.unshift(c.feats.has('still-point') ? 'Foes only · pull 10 feet and trip on a failed save' : 'Pull 10 feet on a failed save');
              if (fire?.cells.length) {
                lines.push('Oil burns for two rounds');
                for (const x of fire.caught) {
                  const [low, high] = e.burnRange(x);
                  const effect = high ? `Burns ${x.name} for ${low}–${high}` : `${x.name} takes no fire damage`;
                  (high && x.side === c.side ? risks : lines).push(effect);
                }
              }
              risks.push(...actionRisks(a));
              hud.tip({ ...here, title, lines, warn: risks });
            }
          }
        }
        stage.paint({ ...groups, danger: [...(groups.danger ?? []), ...alarm] }, guided?.to);
      };

      const splash = (a: Action, point: Pt) => {
        if (a.aim.kind === 'oil') return { cells: [point], fire: e.flash([point]), foes: [], friends: [] };
        if (a.id === 'chain-letter' || a.id === 'start-parade') {
          const friends = a.id === 'start-parade' ? marchers(e, c) : [c, ...recipients(e, c)];
          return { cells: friends.flatMap(x => e.cells(x)), friends, foes: [], fire: null };
        }
        if (a.id === 'north-wind' || a.id === 'star-show') {
          const foes = a.id === 'north-wind' ? gustTargets(e, c) : stargazers(e, c);
          return { cells: foes.flatMap(x => e.cells(x)), friends: [], foes, fire: null };
        }
        if (!a.spell && !a.aura && a.aim.kind === 'emanation') {
          const { radius } = a.aim;
          const protects = a.id === 'signature';
          const caught = a.id === 'filth-wave' ? filthTargets(e, c) : (protects ? [c, ...e.allies(c)] : e.enemies(c)).filter(x => e.gap(c, x) <= radius);
          return { cells: caught.flatMap(x => e.cells(x)), friends: protects ? caught : [], foes: protects ? [] : caught, fire: null };
        }
        const spell = SPELLS[a.aura ?? a.spell!]!, cells = areaCells(e, c, a.aim, point);
        const { foes, friends } = caughtIn(e, c, spell, a.aim, cells);
        const fire = spell.traits.includes('fire') && e.spills.length ? e.flash(cells) : null;
        return { cells, friends, fire, foes };
      };
      const lands = (a: Action, point: Pt) => {
        if (!aimed(e, c, a, { point })) return false;
        if (!a.spell || !SPELLS[a.spell]!.damage) return true;
        const { foes, fire } = splash(a, point);
        return foes.some(x => !a.preview?.(x, point).immuneToDamage) || !!fire?.cells.length;
      };

      const idles = new Map<string, string | null>();
      const idle = (a: Action) => {
        if (!idles.has(a.id)) {
          const why = a.aim.kind === 'creature' ? e.creatures.filter((x) => !x.dead).sort((x, y) => e.gap(c, x) - e.gap(c, y)).map(a.aim.why) : [null];
          idles.set(a.id, why.includes(null) ? null : (NOBODY[why.find((x) => x && !BESIDE_THE_POINT.has(x)) ?? ''] ?? why.find((x) => x && !BESIDE_THE_POINT.has(x)) ?? 'There’s nobody to use it on.'));
        }
        return idles.get(a.id)!;
      };
      let guided: GuidedMove | null = null;
      const confirm = (a: Action | null): [string, (() => void) | null] | null => {
        if (guided) {
          const { action, who, to } = guided;
          const name = 'patient' in guided ? 'Stride to wake ' + guardName(guided.patient.name) : action.name;
          return [name, () => commit(action, who === c ? { point: to } : { creatures: [who.id] })];
        }
        if (a?.aim.kind === 'emanation') return [`Use ${a.name}`, () => commit(a)];
        if (a?.aim.kind !== 'creature' || a.aim.count < 2) return null;
        const count = new Set(chosen).size;
        if (a.aim.pair) return count ? [count === 2 ? 'Swipe both' : 'Swipe one', () => commit(a, { creatures: chosen })] : ['Pick a foe', null];
        return count ? [`Cast at ${count} target${count > 1 ? 's' : ''}`, () => commit(a, { creatures: chosen })] : ['Pick a target', null];
      };
      const controls = () => hud.actions(c, actions, selected, select, {
        guided: !!guided,
        picks: barrage(selected) || (selected?.aim.kind === 'creature' && selected.aim.pair) ? chosen.map(id => e.get(id)) : [],
        lamps,
        restoreArea: selected?.aim.kind === 'emanation' ? repaint : null,
        previewMove: move => {
          const { action, who, to } = move;
          select(action, move);
          const point = who === c ? to : who.pos;
          hover = { ...stage.screenOf(point), touch: hud.touch, unit: who === c ? null : who.id, named: who !== c, cell: point };
          repaint();
          hud.tip(null);
          hud.measure();
          const focus = 'patient' in move ? move.patient.pos : point;
          stage.look({ x: (focus.x + to.x) / 2, y: (focus.y + to.y) / 2 });
        },
        hint: guided && 'patient' in guided ? `Rescue Lamp · +${guided.heal} HP` + (hud.touch ? '' : ' · 1 action')
          : guided ? (guided.who === c ? (e.playback.danger(c) ? 'Move off red to the marked square' : 'Move off the tracks to the marked square') : `Pull ${guided.who.name} onto the marked square`) : !selected ? null
          : selected.aim.kind === 'seek' ? 'Aim at a hidden foe or pick a direction'
          : selected.aim.kind === 'creature' && selected.aim.pair ? 'One swing · Counts as two attacks'
          : barrage(selected) ? `Force Barrage · ${selected.variant} · ${chosen.length ? 'Review the split' : 'Pick a main target'}`
          : selected.aim.kind === 'light' ? (selected.aim.move ? 'Pick a new spot or the orb to dismiss' : 'Pick a square or a friend to follow')
          : selected.aim.kind === 'creature' ? (selected.aim.count > 1 ? `Pick up to ${selected.aim.count} targets, then confirm` : 'Pick a target') : selected.aim.kind === 'track' ? 'Pick the middle row of the new lane' : selected.aim.kind === 'oil' ? 'Pick oil within 15 feet' : selected.id === 'round-trip' ? 'Pick your starting square' : selected.aim.kind === 'move' ? (!selected.blocked && routes(selected).aid.length ? 'Green squares give +3 Crossfire' : 'Pick a square') : selected.aim.kind === 'emanation' ? 'Everyone in the marked area' : 'Pick where to aim',
        end: () => finish({ action: 'end' }), undo: this.undoTo !== null ? () => finish('undo') : null, delay: e.canDelay(c) ? () => finish({ action: 'delay' }) : null, confirm: confirm(selected), idle,
      });

      const select = (a: Action | null, route: GuidedMove | null = null) => {
        if (a && (a.blocked || idle(a))) return;
        if (a?.aim.kind === 'none') {
          if (!hud.touch || armed === a.id) { commit(a); return; }
          const risks = actionRisks(a);
          const review = (e.rules.sureStrike && a.spell === 'sure-strike') || !!a.spellshape || !!a.surge || !!a.reload || (a.id === 'swap' && e.rules.reloads && c.altAttacks?.some(x => x.reload)) ||
            (e.rules.pointBlank && ['point-blank-stance', 'dismiss-stance'].includes(a.id)) || isEscape(a.id) || usesTimeCard(a) || (e.rules.stealth && a.id === 'hide') ||
            ['retch', 'drop-prone', 'take-cover', 'leave-cover', 'call-ray', 'all-clear'].includes(a.id);
          if (!risks.length && !review) { commit(a); return; }
          armed = a.id;
          hud.tip({ x: 0, y: 0, title: a.name, lines: hud.actionLines(a, c), warn: risks });
          hud.offer(a.name, a.id === 'borrow-hour' ? -1 : a.cost, c.turn.actions, () => commit(a), () => select(null));
          return;
        }
        guided = route;
        selected = !route && a && selected?.id === a.id ? null : a;
        chosen = []; armed = null; hover = { ...hover, cell: null, unit: null, named: false };
        controls();
        repaint();
        if (selected && hud.touch && selected.aim.kind !== 'emanation') {
          const lines = selected === stride && lamps.length
            ? ['Tap a portrait to preview a rescue.', ...lamps.map(x => `Rescue Lamp · ${x.patient.name} +${x.heal} HP`)]
            : barrage(selected) ? [`${selected.variant} · 1d4+1 force each. Tap a main target, then other foes to split the shards.`] : [selected.desc];
          const title = selected === stride && lamps.length ? `Stride · up to ${e.speed(c)} feet` : selected.name;
          hud.tip({ x: 0, y: 0, title, lines, warn: actionRisks(selected) });
        }
        if (hud.touch && selected?.aim.kind === 'emanation') {
          const { foes, friends } = splash(selected, c.pos);
          clearOf([...foes, ...friends]);
        }
        if (selected?.aim.kind === 'cone' || selected?.aim.kind === 'burst') { const near = new Set(areaReach(e, c, selected.aim).map(key)); clearOf(e.enemies(c).filter((x) => near.has(key(x.pos)))); }
        if (selected?.aim.kind === 'seek') clearOf(selected.aim.targets);
        if (selected?.aim.kind === 'light') {
          const old = selected.aim.move ?? selected.aim.replace;
          if (old) stage.uncover([orbPosition(old)]);
        }
      };
      /** The docked panel sits over the map, and whoever is being aimed at has to stay where a finger can get to them. */
      const clearOf = (foes: Creature[]) => { if (hud.touch && foes.length) { hud.measure(); stage.uncover([c.pos, ...foes.map((x) => x.pos)]); } };

      /** Price the entire route before a finger commits its first step. */
      const proposal = ({ over, cell }: Meant) => {
        const a = selected;
        if (!a) {
          const objective = routeToObjective(cell, over);
          if (objective) return { name: objective.label, cost: objective.cost };
          if (over?.side === 'foe' && alive(over)) {
            const walk = reachFor(over);
            if (walk?.reload) return { name: 'Reload then shoot', cost: walk.reload.cost + walk.strike.cost };
            if (walk) return { name: `Move, then ${walk.strike.name}`, cost: walk.legs.length + walk.strike.cost };
            return strikeAt(over) ?? null;
          }
          if (cell && !over && stand) return { name: 'Stand up', cost: stand.cost };
          const quick = cell && !over && quickMove(cell);
          if (quick) return quick;
          const legs = cell && !over && !stride.blocked && e.journey(c, cell, c.turn.actions);
          return legs ? { name: 'Move here', cost: legs.length } : null;
        }
        if (a.aim.kind === 'creature') return over && a.aim.why(over) === null ? a : null;
        if (a.aim.kind === 'move') return cell && walks(a).has(key(cell)) ? a : null;
        if (cell && a.aim.kind === 'light' && dismissing(a.aim, cell)) return { name: 'Dismiss Light', cost: a.cost };
        return cell && lands(a, cell) ? a : null;
      };

      // The round display can find an objective even under an actor or outside the viewport.
      if (hud.touch && (e.signals.length || e.trolley || e.relay || e.winch.length)) hud.onSignalPlan = at => {
        if (selected || guided) return;
        if (e.operator) {
          hud.tip({ x: 0, y: 0, title: e.operator.name + ' is on the winch',
            lines: [e.pulls ? 'Stay until round end to win.' : 'Stay until round end for the first pull.'] });
          return;
        }
        const objective = e.winch.length ? (!stride.blocked && findWinch(e, c)) : routeToObjective(at);
        if (!objective) {
          const holder = e.relay?.holder;
          hud.tip(holder && holder !== c ? { x: 0, y: 0, title: holder.name + ' has the cable',
            lines: ['Stand beside them and use Gear → Take cable to take over.'] } : null);
          return;
        }
        armed = null;
        const path = showRoute(objective);
        stage.paint({ hover: [at], aid: [objective.to], path, danger: alarm });
        hud.offer(objective.label, objective.cost, c.turn.actions, () => takeRoute(objective), () => select(null));
      };
      const aimsAtSquare = () => selected?.aim.kind === 'light' || selected?.aim.kind === 'seek';
      hud.onPick = (x, at) => {
        if (!aimsAtSquare() && selected?.aim.kind !== 'creature') return false;
        stage.onClick({ ...at, cell: aimsAtSquare() ? x.pos : null, unit: x.id, named: true }, 0);
        return true;
      };
      const aimedSquare = (p: Aimed): Aimed => {
        if (!aimsAtSquare() || p.named) return p;
        const move = selected?.aim.kind === 'light' && selected.aim.move;
        if (move && stage.pointsAtLight(move, p)) return { ...p, cell: orbPosition(move) };
        if (p.unit && (!p.cell || !stage.behind(p, p.cell, p.unit))) {
          const unit = e.creatures.find(x => x.id === p.unit);
          if (unit) return { ...p, cell: unit.pos };
        }
        return p;
      };
      stage.onHover = (p) => { if (!guided) { hover = aimedSquare(p); repaint(); } };
      stage.onClick = (p, button) => {
        if (guided) { select(null); return; }
        p = aimedSquare(p);
        hover = p;
        if (button === 2) { select(null); return; }
        const meant: Meant = { over: unitAt(p), cell: p.cell };
        const many = selected?.aim.kind === 'creature' && selected.aim.count > 1;
        if (p.touch && !many && selected?.aim.kind !== 'emanation') {
          const { over, cell } = meant, spot = cell && (selected?.aim.kind === 'oil' || selected?.aim.kind === 'track' || aimsAtSquare()) ? key(cell) : over ? over.id : cell ? key(cell) : null, does = proposal(meant);
          if (spot === null || spot !== armed || !does) {
            armed = does ? spot : null;
            repaint();
            const fetch = selected?.id === 'throw-ticket';
            const spellAttack = selected?.spell && SPELLS[selected.spell]!.defense === 'ac';
            const longShot = selected?.attack?.range && over && e.gap(c, over) > selected.attack.range;
            const dock = !selected || selected.shaped || selected.bomb || selected.assist || selected.medicine || selected.surge || selected.runicHand || selected.huntersAim || fetch || spellAttack || longShot;
            if (does) hud.offer(does.name, does.cost, c.turn.actions, () => act(meant), dock ? () => select(null) : undefined);
            if (does && over && (spellAttack || longShot || selected?.bomb)) clearOf([over]);
            if (does && over && p.named && (longShot || selected?.bomb)) stage.keepInView(over.id);
            if (does && over && fetch && p.named) stage.lookAtUnit(over.id);
            if (does && cell && selected?.aim.kind === 'seek') {
              hud.measure();
              const targets = seekScan(e, c, cell).checks.map(x => x.target);
              stage.uncover(targets.map(x => x.pos));
            }
            if (does && over && selected?.attack && selected.destination) {
              const to = selected.destination(over);
              hud.measure();
              if (p.named) stage.keepInView(over.id);
              stage.uncover(to ? [over.pos, to] : [over.pos]);
            }
            if (does && cell && (selected?.aim.kind === 'burst' || selected?.aim.kind === 'cone')) clearOf(splash(selected, cell).foes);
            return;
          }
        }
        act(meant);
      };
      const act = ({ over, cell }: Meant) => {
        const a = selected;
        if (!a) {
          const objective = routeToObjective(cell, over);
          if (objective) return takeRoute(objective);
          if (over?.side === 'foe' && alive(over)) {
            const walk = reachFor(over), s = bestStrike(over);
            if (walk) {
              const to = walk.reload ? c.pos : walk.legs.at(-1)!.path.at(-1)!;
              this.march = { id: c.id, to, then: { strike: walk.strike.id, at: over.id } };
              if (walk.reload) commit(walk.reload);
              else commit(stride, { point: walk.legs[0]!.path.at(-1)! });
            } else if (s && !s.blocked) commit(s, { creatures: [over.id] });
          } else if (cell && !over && stand) commit(stand);
          else if (cell && !over && !defaultMove.blocked) {
            const quick = quickMove(cell);
            if (quick) { commit(quick, { point: cell }); return; }
            if (stride.blocked) return;
            const legs = e.journey(c, cell, c.turn.actions);
            if (!legs) return;
            if (legs.length > 1) this.march = { id: c.id, to: cell };
            commit(stride, { point: legs[0]!.path.at(-1)! });
          }
          return;
        }
        if (a.aim.kind === 'creature') {
          if (!over || a.aim.why(over) !== null || pairBlocked(a, over)) {
            if (a.aim.pair) repaint();
            return;
          }
          if (a.aim.count === 1) { commit(a, { creatures: [over.id] }); return; }
          if (barrage(a)) {
            chosen = assignShards(chosen, a.aim.count, over.id);
            controls();
            repaint();
            return;
          }
          const full = chosen.length === a.aim.count;
          if (chosen.includes(over.id)) chosen = chosen.filter(x => x !== over.id);
          else chosen = [...chosen.slice(0, a.aim.count - 1), over.id];
          // A touch player has no hover preview before picking the last target.
          const review = a.aim.pair || hud.touch && a.spell && spellSight(e, c, SPELLS[a.spell]!, a.aim, over);
          if (chosen.length === a.aim.count && !full && !review) commit(a, { creatures: chosen });
          else { controls(); repaint(); }
        } else if (cell && (a.aim.kind === 'move' || lands(a, cell))) commit(a, { point: cell });
      };
      select(null);
      hud.measure(); stage.keepInView(c.id);
      /** A second swing at the same foe is the usual next move, so it starts lined up. A third rarely lands, so it doesn't. */
      const again = c.turn.attacks === 1 && !(e.rules.spellshape && c.turn.shape) && !lesson && e.creatures.find((x) => x.id === this.aimedAt);
      // A hit can open the coin slot. Leave Skills visible instead of covering
      // the newly available alternative with an automatic second strike.
      const slot = e.sockQuarter && actions.find(a => a.id === 'return-quarter' && !a.blocked)?.aim;
      if (hud.touch && again && alive(again) && slot && slot.kind === 'creature' && !slot.why(again)) return;
      if (hud.touch && again && alive(again) && (strikeAt(again) || reachFor(again)?.reload)) stage.onClick({ cell: null, unit: again.id, named: true, touch: true, ...stage.screenOf(again.pos) }, 0);
    });
  }
}
