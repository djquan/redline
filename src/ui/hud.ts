import { expectedDamage, impactOf } from './impact';
import { flatChance, SAVE_NAMES } from '../rules/core';
import { forceDamage, shardLabel } from '../rules/barrage';
import { runeOn, runicDice, weaponName } from '../rules/weapon-spells';
import { fireRisk } from '../rules/fire-ray';
import { persistentDC, persistentRisk, recoveryNames, turnEndRisk } from '../rules/persistent';
import { sleeping, sleepStatus } from '../rules/sleep';
import { concealedDC, exposedTo, hideChecks, type seekScan } from '../rules/stealth';
import { gustForecast } from '../rules/masterworks';
import { usesTimeCard } from '../rules/time-cards';
import { trackMoves, type GuidedMove, type LampRescue } from '../rules/rescue';
import { guardName } from '../game/lessons';
import type { Pt } from '../rules/grid';
import { actionsFor, odds, strikeDistance, type Action, type Preview } from '../rules/actions';
import { inPointBlank, pointBlankText, swapEndsStance } from '../rules/point-blank';
import { nearCover, takingCover } from '../rules/cover';
import { CONDITIONS, GRAB_DC, GRAB_FAILURE, type Condition, type Creature, alive, condition, deathAt, fortune, has, isHero, shieldBroken } from '../rules/creature';
import type { Answer, Encounter, Reaction, Tone } from '../rules/encounter';
import { FOE_TRAITS, ON_HIT } from '../rules/data/monsters';
import { castingsLeft, channelRoll, spellDcText, spellSight } from '../rules/spellcasting';
import { SPELLS } from '../rules/data/spells';
import { rollsAttack, sureActive, sureShot } from '../rules/sure-strike';
import { shapes } from '../rules/spellshape';
import { auraOf, auraSource, auraTargets, roundsLeft } from '../rules/auras';
import { isChannel } from '../rules/channel';
import type { Aimed, Insets } from '../render/stage';
import { face, h, percent, pips, signed } from './dom';
import { momentum, runUp } from '../rules/courier';
import { triage } from './triage';
import { makeRoom } from '../rules/reflection';
import { gearArt } from './gearArt';
import { spellArt } from './spellArt';
import { moveArt } from './bond';
import { conditionWords, pairedCopy, traitWords } from './words';

interface Controller { mine: boolean; by: string; away: string | undefined }
type ControllerOf = (id: string) => Controller | undefined;
function labelFor(player: Controller) {
  const name = player.mine ? 'You' : player.by;
  return player.away ? `${name} · ${player.away} away` : name;
}

function healthBar(e: Encounter, c: Creature) {
  const rewind = e.winding.pending(c);
  return h('span', { class: rewind ? 'hp rewinding' : 'hp',
    style: `--hp:${c.hp / c.maxHp};--rewind:${rewind / c.maxHp}` }, `${c.hp} / ${c.maxHp}`);
}

function rewindNotice(e: Encounter, c: Creature) {
  if (c.look.body !== 'grandfather' || c.side !== 'foe' || !alive(c)) return '';
  if (e.winding.jammed(c)) return h('span', { class: 'good' }, 'Jammed · No rewind this round');
  const due = e.winding.pending(c);
  return h('span', { class: 'clock-due' }, `Rewind ${due ? '+' + due : 'up to ' + e.winding.limit(c)} HP at round end`);
}

function aimChances(e: Encounter | undefined, c: Creature, actions: Action[]) {
  const labels = new Map<Action, string>();
  // A +2 alone buys at most ten percentage points. Flag bigger gains through cover or poor visibility.
  let suggested: Action | undefined, bestGain = 10;
  for (const shot of actions) {
    const { aim, attack } = shot;
    if (!shot.huntersAim || !attack || shot.blocked || aim.kind !== 'creature') continue;
    const prey = e?.enemies(c).find(x => !aim.why(x));
    const plain = actions.find(a => a.id === 'strike:' + attack.id);
    if (!prey || !plain?.preview || !shot.preview) continue;
    const before = 1 - plain.preview(prey).odds[2], after = 1 - shot.preview(prey).odds[2];
    labels.set(shot, percent(before) + ' → ' + percent(after));
    const gain = Math.round((after - before) * 100);
    if (gain > bestGain) { suggested = shot; bestGain = gain; }
  }
  return { labels, suggested };
}

function actionArt(a: Action, c: Creature) {
  if (a.aura) return spellArt(SPELLS[a.aura]!);
  if (a.spell) return spellArt(SPELLS[a.spell]!);
  if (a.aim.kind === 'light') return spellArt(SPELLS.light!);
  if (a.id === 'signature') return moveArt(c.teacher ?? c.id);
  if (a.id.startsWith('item:')) return gearArt(a.id.slice(5));
  if (a.huntersAim && a.bomb) return gearArt(a.id.slice('hunters-aim:'.length));
  if (a.id !== 'swap' || !c.altAttacks) return null;
  const ids = c.altAttacks.filter(x => x.hand !== 'body' && !x.id.endsWith(':thrown')).map(x => x.id.split(':')[1]!);
  if (c.altShield) ids.push(c.altShield.id);
  if (!ids.length) ids.push('fist');
  return h('span', { class: 'next-set', role: 'img', 'aria-label': a.desc }, ids.map(gearArt));
}

const budget = (cost: number, now: number) => cost < 0 ? `+1 action · ${now + 1} left` : `${cost} action${cost === 1 ? '' : 's'} · ${now - cost} left`;
interface Tip { x: number; y: number; title: string; lines: string[]; warn?: string[]; movement?: boolean; area?: boolean }
interface TurnControls {
  picks: Creature[];
  guided: boolean; lamps: LampRescue[]; previewMove: (route: GuidedMove) => void; restoreArea: (() => void) | null;
  hint: string | null; end: () => void; undo: (() => void) | null; delay: (() => void) | null;
  confirm: [label: string, go: (() => void) | null] | null; idle: (a: Action) => string | null;
}
/** Kept clear under the action on small screens, because a preview will land there after the first tap. */
const NOTE_ROOM = 84;
function teamwork(e: Encounter, c: Creature) {
  if (!isHero(c)) return [];
  const notes: HTMLElement[] = [];
  const note = (title: string, text: string, blocked: string | null) => notes.push(
    h('p', { class: 'teamwork' }, h('b', {}, title), blocked && h('em', {}, blocked), text));
  const target = c.guardedBy ? c : e.allies(c).find(x => x.guardedBy === c.id);
  const guard = target && e.knotGuard(target);
  if (guard && target) {
    const who = guardName(target.name);
    note('Two Knots', `${guardName(guard.friend.name)} shields ${who} within 10 feet and in sight. Stops up to 4 damage once a fight if a hit would leave ${who} at half HP or less.`, guard.blocked);
  }
  const room = c.cookWith && makeRoom(e, c);
  if (room) note('Move → Make Room', room.desc, room.blocked);
  return notes;
}

/** A legal swap can still put a friend under the train. Never recommend that one. */
function safeSwap(e: Encounter, c: Creature) {
  const partner = c.cookWith && e.allies(c).find(x => x.id === c.cookWith);
  if (!partner) return false;
  if (fireRisk(e, c, partner.pos) || fireRisk(e, partner, c.pos)) return false;
  return [c, partner].every(x => !e.burning(x) && !e.inLane(x) && !e.playback.danger(x) && !e.grid.at(x.pos)?.hazard);
}

const goalText = (e: Encounter): string | null => {
  const { goal } = e;
  if (e.relay) return e.relay.connected ? 'Connected' : e.relay.holder ? 'Find socket' : 'Find cable';
  if (e.trolley) return `Trolley ${e.trolley.pushes}/3`;
  if (e.winch.length) return `Winch ${e.pulls}/2 · ${e.pulls === 2 ? 'Open' : e.operator ? 'Ready' : 'Find'}`;
  if (e.shoal && e.signaled) return e.shoalLeft === 1 ? '1 ray left' : e.shoalLeft + ' rays left';
  if (e.belt && e.signaled) return e.belt.turns === 1 ? 'Hold 1 round' : 'Hold 2 rounds';
  if (e.signals.length) return e.signaled ? 'Line clear' : 'Find a signal';
  if (e.creatures.some(x => x.echoOf && alive(x))) return 'Skills · Speak your name beside your double';
  if (e.retiringDriver) return 'Stop the Motorman or give him the card';
  if (goal.kind === 'leader') return `Defeat ${e.get(goal.id).name.replace(/^The /, 'the ')}`;
  if (goal.kind === 'hold') { const left = goal.rounds - Math.max(1, e.round) + 1, who = goal.guard ? `Protect ${guardName(e.get(goal.guard).name)} ·` : 'Hold out'; return `${who} ${left > 1 ? `${left} rounds` : 'one more round'}`; }
  if (goal.kind === 'slay' && goal.quarter) return 'Stop the washers';
  return goal.kind === 'slay' ? 'Defeat enemies' : null;
};

const TABS = [
  ['attack', 'Attack', ['strike', 'class']], ['magic', 'Magic', ['cantrip', 'spell', 'focus']], ['skill', 'Skills', ['skill']], ['move', 'Move', ['move']], ['gear', 'Gear', ['defend', 'item']],
] as const;
type Tab = (typeof TABS)[number][0];

interface Status { label: string; short?: string; about: string; good: boolean }

export function conditionsOf(c: Creature, encounter?: Encounter): Status[] {
  const out: Status[] = [];
  if (c.dead) return out;
  const fire = encounter && alive(c) && fireRisk(encounter, c);
  if (fire) out.push({ label: 'Fire Ray', short: 'Fire', about: `End a turn here and take ${fire} fire. Moving through the spell’s flames is safe.`, good: false });
  if (encounter?.rules.assistedRecovery && alive(c) && encounter.burning(c)) {
    const [low, high] = encounter.burnRange(c);
    if (high) out.push({ label: 'Burning oil', short: 'Oil', about: `Move off the oil to avoid ${low}–${high} fire at turn end. Smother Flames only ends persistent fire.`, good: false });
  }
  if (c.dying) out.push({ label: `dying ${c.dying}`, about: `At dying ${deathAt(c)}, this hero dies.`, good: false });
  if (c.wounded) out.push({ label: `wounded ${c.wounded}`, about: CONDITIONS.wounded, good: false });
  const seen = new Set<string>();
  for (const e of c.effects) {
    if (e.id === 'asleep' && (e.note === 'light' || e.note === 'deep')) {
      if (!seen.has(e.id)) out.push(sleepStatus(c));
      seen.add(e.id);
      continue;
    }
    if (e.id === 'down') { out.push({ label: 'unconscious', about: CONDITIONS.unconscious, good: false }); continue; }
    if (e.weapon && e.about) {
      const held = c.attacks.includes(e.weapon);
      const name = held ? weaponName(c, e.weapon) : e.weapon.name + ' (stowed)';
      const turns = e.rune && e.expires?.turns;
      const duration = turns ? ` ${turns} round${turns === 1 ? '' : 's'} left.` : '';
      out.push({ label: e.name + ' · ' + name, short: e.rune ? 'Rune' : 'Surge', about: e.about + duration, good: true });
      continue;
    }
    if (encounter?.rules.sureStrike && e.id === 'sure-strike' && e.expires) {
      out.push({ label: 'Sure Strike', short: 'Sure', about: 'Roll twice on the next Strike or spell attack. Ends this turn.', good: true });
      continue;
    }
    if (e.aura && e.expires) {
      const benefit = e.id === 'bless' ? 'You and nearby allies gain +1 status to attacks.' : 'Enemies take −1 status to attacks on a failed Will save.';
      out.push({ label: e.name + ' · ' + e.aura.radius + ' ft', short: e.name, good: true,
        about: `${benefit} ${roundsLeft(e.expires.turns)}. Sustain adds 10 feet.` });
      continue;
    }
    if (e.id === 'point-blank') { out.push({ label: e.name, short: 'Stance', about: pointBlankText(c.attacks), good: true }); continue; }
    if (e.id === 'cover' && e.about) { out.push({ label: e.name, short: 'Cover', about: e.about, good: true }); continue; }
    if (e.id === 'guidance' && e.about) { out.push({ label: e.name, short: 'Guide', about: e.about, good: true }); continue; }
    if (e.id === 'monster-hunter' && e.about) { out.push({ label: e.name, short: 'Hunt', about: e.about, good: true }); continue; }
    const id = e.condition?.id;
    if (id === 'stunned' && e.expires) {
      out.push({ label: 'stunned for one round', about: 'Misses the whole turn, including extra actions.', good: false });
      continue;
    }
    const label = id && ['frightened', 'sickened', 'clumsy', 'enfeebled', 'stunned', 'slowed'].includes(id)
      ? `${id} ${condition(c, id)}` : id ?? e.name;
    if (seen.has(label)) continue;
    seen.add(label);
    out.push({ label, ...(e.id === 'anthem' && { short: 'Song' }), about: id && !e.observers ? CONDITIONS[id as Condition] : (e.about ?? SPELLS[e.id]?.desc ?? (e.mods ?? []).map((m) => `${signed(m.value)} ${[m.stat].flat().join(', ')}`).join('; ')), good: !!e.good });
  }
  if (encounter?.rules.auras && alive(c)) {
    for (const id of ['bless', 'bane'] as const) {
      const source = auraSource(encounter, c, id);
      if (!source || (id === 'bless' && auraOf(c, id))) continue;
      const aura = auraOf(source, id)!;
      const mod = id === 'bless' ? '+1' : '−1';
      out.push({ label: aura.name + ' ' + mod, short: aura.name, good: id === 'bless',
        about: `${mod} status to attacks within ${aura.aura!.radius} feet of ${source.name}. ${roundsLeft(aura.expires!.turns)}.` });
    }
  }
  for (const [type, dice] of Object.entries(c.persistent)) {
    const help = encounter?.rules.assistedRecovery && c.side === 'party' && (type === 'fire' || type === 'acid')
      ? c.assisted?.[type] === encounter.round ? ' Extra check used this round.' : ` Gear → ${recoveryNames[type]} gives an extra check.` : '';
    out.push({ label: `${dice} ${type}`, about: `Persistent damage at turn end. A DC ${persistentDC(c, type)} flat check ends it.` + help, good: false });
  }
  if (c.shield) {
    const { ac, hp, maxHp, raised } = c.shield;
    if (shieldBroken(c.shield)) out.push({ label: hp ? 'broken shield' : 'shattered shield', about: `${hp}/${maxHp} HP. Cannot raise or block.`, good: false });
    else if (raised) out.push({ label: 'shield up', about: `+${ac} AC · ${hp}/${maxHp} HP`, good: true });
  }
  return out.sort((a, b) => +a.good - +b.good);
}

function defenses(e: Encounter, c: Creature) {
  const ac = e.ac(c);
  const stats = [
    { label: 'AC', base: c.ac, total: ac.total, used: ac.used, format: String },
    ...(['fort', 'ref', 'will'] as const).map(save => {
      const base = c.saves[save], mods = e.saveMods(c, save, []);
      return { label: SAVE_NAMES[save], base, total: base + mods.total, used: mods.used, format: signed };
    }),
  ];
  const changed = stats.some(s => s.total !== s.base);
  return h('dl', { class: 'vitals', 'aria-label': 'Defenses before situational modifiers' },
    stats.map(({ label, base, total, used, format }) => h('div', {
      class: total < base ? 'bad' : total > base ? 'good' : '',
      title: used.map(m => `${signed(m.value)} ${m.label}`).join(', '),
    }, h('dt', {}, label), h('dd', {}, h('b', {}, format(total)), changed && h('small', {}, 'base ' + format(base))))));
}

const list = (x: Partial<Record<string, number>>) => Object.entries(x).map(([k, v]) => `${k} ${v}`).join(', ');
const reactive = (c: Creature) => c.feats.has('reactive-strike') ? [c.reaction ? 'Reactive Strike ready' : 'Reactive Strike spent'] : [];
/** What hurts a foe, what doesn't, and whether it can punish you. */
export function traitsOf(c: Creature): string[] {
  return [Object.keys(c.weak).length && `Weak to ${list(c.weak)}`, Object.keys(c.resist).length && `Resists ${list(c.resist)}`, ...reactive(c)].filter((x) => typeof x === 'string');
}

function targetTraits(c: Creature, p: Preview | null) {
  if (!p?.adjustments) return traitsOf(c);
  if (!p.adjustments.length) return [...(Object.keys(c.weak).length ? ['Weak to ' + list(c.weak)] : []), ...reactive(c)];
  const alternatives: string[] = [];
  if (p.adjustments.some(x => x.kind !== 'weak')) {
    if (c.traits.includes('skeleton') && !c.resist.bludgeoning) alternatives.push('Bludgeoning gets through');
    else if (Object.keys(c.weak).length) alternatives.push('Weak to ' + list(c.weak));
  }
  return [...alternatives, ...reactive(c)];
}

/** Everything on screen during a fight except the stage itself. */
export class Hud {
  readonly root = h('div', { class: 'hud', hidden: true });
  private readonly line = h('ol', { class: 'line', 'aria-label': 'Initiative order' });
  private readonly top = h('header', { class: 'track' });
  private readonly roundLabel = h('span', { class: 'round' });
  private readonly goal = h('p', { class: 'goal', hidden: true });
  private readonly incoming = h('button', { class: 'incoming', hidden: true, onclick: () => this.showArrivals() });
  private readonly hazard = h('button', { hidden: true, onclick: () => this.showHazard() });
  private lampFor?: (patient: Creature) => HTMLButtonElement | undefined;
  private waysOut?: () => HTMLElement[];
  private readonly party = h('div', { class: 'party-rail' });
  private readonly logLines = h('div', { id: 'combat-log', role: 'log', 'aria-label': 'Combat log', tabIndex: 0 });
  private readonly logToggle = h('button', { class: 'log-toggle', 'aria-label': 'Combat log', 'aria-expanded': false, 'aria-controls': 'combat-log', onclick: () => this.expandLog(!this.logBox.classList.contains('open')) }, '⌄');
  private readonly work = h('div', { class: 'shift', role: 'status', hidden: true });
  private readonly logBox = h('div', { class: 'log' }, this.work, this.logLines, this.logToggle);
  private readonly bar = h('section', { class: 'bar', 'aria-label': 'Actions' });
  private readonly more = h('span', { class: 'more-actions', hidden: true }, 'More ↓');
  private readonly tipBox = h('div', { class: 'tip', hidden: true });
  private readonly lessonBox = h('aside', { class: 'lesson', hidden: true });
  private readonly prompt = h('div', { class: 'prompt', hidden: true });
  private readonly card = h('aside', { class: 'dossier', hidden: true, onclick: () => { this.card.hidden = true; } });
  /** Portraits are kept between redraws so they don't flicker. */
  private readonly faces = new Map<string, HTMLImageElement>();
  private e?: Encounter;
  private controller: ControllerOf | undefined;
  private tab: Tab = 'attack';
  /** Until when a new hero's End turn button ignores a tap meant for the last one's. */
  private settling = 0;
  private hotkeys = new Map<string, () => void>();
  onSquare: (cell: Pt, commit: boolean) => void = () => {};
  private nextSignal = 0;
  onSignalPlan?: (at: Pt) => void;
  onSignal: (at: Pt) => void = () => {};
  onLook: (id: string) => void = () => {};
  /** Offers a portrait as a target. Returns false when nobody is being picked, and then it opens their card. */
  onPick: (c: Creature, at: { x: number; y: number; touch: boolean }) => boolean = () => false;
  /** Told how much of each edge the panels cover, whenever that changes. */
  onLayout: (i: Insets) => void = () => {};
  /** How tall the bar was with its buttons in it. It keeps that height while a hero acts, so the map stays put. */
  private tall = '';
  /** Whether the player last used a finger. Fingers get a docked preview and a button instead of a tooltip. */
  get touch() { return this.root.classList.contains('touch'); }

  constructor(onMenu: () => void, note: HTMLElement) {
    this.top.append(h('div', { class: 'state' }, this.roundLabel, this.goal, this.hazard), this.line, this.incoming, h('div', { class: 'aside' }, note, h('button', { class: 'quiet', 'data-back': true, 'aria-label': 'Leave fight', onclick: onMenu }, 'Leave', h('span', { class: 'wide' }, ' fight'))));
    this.root.append(this.top, this.party, this.logBox, this.bar, this.card, this.prompt, this.tipBox, this.lessonBox);
    addEventListener('pointerdown', (ev) => this.root.classList.toggle('touch', ev.pointerType === 'touch'), true);
    this.root.classList.toggle('touch', matchMedia('(pointer: coarse)').matches);
    const watch = new ResizeObserver(() => this.measure());
    new ResizeObserver(([entry]) => {
      if (!entry?.contentRect.width) return;
      // A Fold can change the available width without changing the turn.
      // Spread the spare pixels across whole portraits so none is cut in half.
      const slots = Math.max(1, Math.floor(entry.contentRect.width / 42));
      this.line.style.setProperty('--turn-slots', String(slots));
      this.showTurn();
    }).observe(this.line);
    for (const x of [this.root, this.bar, this.party, this.top, this.logBox, this.lessonBox, this.tipBox]) watch.observe(x);
    addEventListener('resize', () => { this.tall = this.bar.style.minHeight = ''; });
    addEventListener('keydown', (ev) => {
      if (this.root.hidden || ev.repeat || ev.defaultPrevented || ev.altKey || ev.metaKey || ev.ctrlKey || document.querySelector('.modal') || ev.target instanceof HTMLInputElement || ev.target instanceof HTMLTextAreaElement) return;
      if (ev.key === 'Enter' && ev.target instanceof HTMLButtonElement) return;
      const run = this.hotkeys.get(ev.key.toLowerCase());
      if (run) { ev.preventDefault(); run(); }
    });
  }

  private faceOf(place: string, c: Creature) { const id = `${place} ${c.id}`; let f = this.faces.get(id); if (!f) this.faces.set(id, (f = face(c.look, {}, 'bust', place === 'line' ? c.name : ''))); return f; }

  begin(e: Encounter, controller?: ControllerOf) { this.controller = controller; this.e = e; this.nextSignal = 0; this.faces.clear(); this.logLines.replaceChildren(); this.expandLog(false); this.root.hidden = false; this.refresh(); this.measure(); }
  /** Puts away whatever the player was reading. */
  shut() { this.card.hidden = true; }
  end() { this.root.hidden = true; this.card.hidden = true; this.tip(null); this.teach(null); this.hotkeys.clear(); this.prompt.hidden = true; }
  /** A short note above the action bar. It stays until the player acts or puts it away. */
  teach(lesson: { title: string; text: string } | null) {
    this.lessonBox.hidden = !lesson;
    if (lesson) this.lessonBox.replaceChildren(h('b', {}, lesson.title), h('p', {}, lesson.text), h('button', { onclick: () => this.teach(null) }, 'Got it'));
  }
  round(n: number) { if (this.card.dataset.id === 'arrivals') this.shut(); this.roundLabel.textContent = `Round ${n}`; this.refresh(); }
  /** `hurry` is there while the player can still speed this foe up. */
  turn(c: Creature, hurry: (() => void) | null = null) { delete this.waysOut; this.settling = Infinity; this.bar.style.minHeight = isHero(c) ? this.tall : ''; this.tab = c.caster?.cantrips.length ? 'magic' : 'attack'; this.bar.replaceChildren(hurry ? h('button', { class: 'waiting', onclick: hurry }, `${c.name} is acting`, h('small', {}, `${this.touch ? 'Tap' : 'Click'} to hurry them along`)) : h('p', { class: 'waiting' }, isHero(c) ? c.name : `${c.name} is acting`)); this.refresh(); this.showTurn(); }

  refresh() {
    const e = this.e;
    if (!e) return;
    const goal = goalText(e), leader = e.goal.kind === 'leader' ? e.goal.id : e.goal.kind === 'hold' ? e.goal.guard : null;
    this.goal.hidden = !goal; this.goal.textContent = goal;
    if (leader && goal) {
      this.goal.replaceChildren(h('button', { class: 'find-leader', title: 'Show on the map', onclick: () => this.onLook(leader) }, goal));
    }
    const relay = e.relay;
    if (relay && !relay.connected) {
      const carrying = !!relay.holder;
      this.goal.replaceChildren(h('button', {
        class: 'find-signal find-cable' + (carrying ? ' find-winch' : ''),
        title: carrying ? relay.holder!.name + ' has the cable. Show the blue socket.' : 'Show the gold plug. Take it under Gear.',
        onclick: () => {
          const at = carrying ? relay.socket : relay.plug;
          this.onSignal(at);
          this.onSignalPlan?.(at);
        },
      }, goal));
    }
    if (e.winch.length && goal) {
      const at = e.winch[0]!, center = e.winch.length === 4 ? 1 : 0.5;
      this.goal.replaceChildren(h('button', {
        class: 'find-signal find-winch', title: 'Show the winch. Keep a hero here at the end of any two rounds.',
        onclick: () => {
          this.onSignal({ x: at.x + center, y: at.y + center });
          this.onSignalPlan?.(at);
        },
      }, goal));
    }
    const car = e.trolley;
    if (car && goal) {
      const ready = car.ready(e);
      this.goal.replaceChildren(h('button', {
        class: 'find-signal find-trolley' + (ready ? ' find-winch' : ''),
        'aria-label': `${goal} · Find trolley`,
        onclick: () => { this.onSignal(car.center); if (ready) this.onSignalPlan?.(car.at); },
      }, goal, h('span', { class: 'find-detail' }, ready ? 'Find' : car.arrived ? 'Across' : 'Next round')));
    }
    const records = e.belt?.records;
    if (e.signaled && records?.length && goal) {
      this.goal.replaceChildren(h('button', {
        class: 'find-signal find-winch', 'aria-label': goal + ' · Find a blue record',
        onclick: () => this.onSignal(records[this.nextSignal++ % records.length]!.at),
      }, goal, h('span', { class: 'find-detail' }, 'Find record')));
    }
    if (e.signals.length && !e.signaled) {
      const unlit = e.signals.filter(s => !s.lit);
      const waiting = e.tickets && !e.tickets.ready(e);
      this.goal.replaceChildren(h('button', {
        class: 'find-signal', 'aria-label': `Find a signal, ${2 - unlit.length} of 2 lit`,
        onclick: () => {
          const at = unlit[this.nextSignal++ % unlit.length]!.at;
          this.onSignal(at);
          this.onSignalPlan?.(at);
        },
      }, `${2 - unlit.length}/2 lit · Find`, waiting ? h('span', { class: 'find-detail' }, 'Next round') : ''));
    }
    const driver = e.express !== null && e.creatures.find((c) => has(c, 'conducts'));
    const playback = e.playback.recorder;
    this.hazard.hidden = !driver && !playback;
    this.hazard.className = driver ? 'hazard-due train-due' : playback ? 'hazard-due shock-due' : '';
    if (driver) {
      const count = e.creatures.filter(x => x.side === 'party' && alive(x) && e.inLane(x)).length;
      const when = 'on ' + driver.name.replace(/^The /, 'the ') + '’s turn';
      this.hazard.replaceChildren('Train due' + (count ? ' · ' + count : ''), h('span', { class: 'wide' }, ' ' + when));
      this.hazard.setAttribute('aria-label', `Train due ${when}. ${count} in danger. Show tracks`);
    } else if (playback) {
      const count = e.creatures.filter(x => x.side === 'party' && alive(x) && e.playback.danger(x)).length;
      this.hazard.replaceChildren('Shock · ' + count, h('span', { class: 'wide' }, ' at round end'));
      this.hazard.setAttribute('aria-label', `Shock at round end. ${count} in danger. Show recording`);
    } else if (this.card.dataset.id === 'hazard') this.shut();
    this.incoming.hidden = !e.late.length;
    if (e.late.length) {
      const next = Math.min(...e.late.map(x => x.round));
      const count = e.late.filter(x => x.round === next).length;
      const title = `Reinforcements · ${count} arriving in round ${next}`;
      this.incoming.title = title;
      this.incoming.setAttribute('aria-label', title);
      this.incoming.replaceChildren(h('b', {}, `R${next}`), h('span', {}, `${count} more`));
    } else if (this.card.dataset.id === 'arrivals') this.shut();
    const stops = e.order.length ? e.order : e.creatures;
    this.line.replaceChildren(...stops.filter(c => !c.dead || isHero(c)).map(c => {
      const role = c.guest ? (c.id === leader ? 'Ally · Keep alive' : 'Ally · Acts independently') : null;
      const detail = [role, e.rules.sleep && sleeping(c) && sleepStatus(c).label].filter(Boolean).join(' · ');
      const classes = [c.side, c.guest && 'ally', c === driver && 'driver', c === e.active && 'here',
        c.id === leader && 'leader', !alive(c) && 'down'].filter(Boolean).join(' ');
      return h('li', { class: classes, title: detail ? c.name + ' · ' + detail : c.name },
        h('button', { 'aria-label': c.name, 'aria-description': detail || null, 'aria-current': c === e.active ? 'step' : null,
          onclick: (ev: MouseEvent) => this.look(c, ev) },
          h('span', { class: 'stop' }, this.faceOf('line', c)), role && h('span', { class: 'ally-tag' }, 'Ally'), h('b', {}, c.name)));
    }));
    this.party.replaceChildren(...e.creatures.filter(isHero).map((c) => {
      const tags = conditionsOf(c, e), recorded = alive(c) && e.playback.danger(c), danger = recorded || (alive(c) && e.inLane(c)), player = this.controller?.(c.id);
      const hp = c.dead ? 'Dead' : `${c.hp} / ${c.maxHp}`;
      return h('button', {
        'aria-label': [c.name, hp, player && labelFor(player), ...tags.map(t => t.label), recorded ? 'Playback strikes at round end' : danger && 'In the train’s path'].filter(Boolean).join(', '),
        class: `hero${c === e.active ? ' here' : ''}${c.dead ? ' dead' : c.hp ? '' : ' down'}${danger ? ' in-lane' : ''}`,
        'data-more': tags.length > 1 ? `+${tags.length - 1}` : null, onclick: (ev: MouseEvent) => this.look(c, ev),
      }, this.faceOf('rail', c), h('span', { class: 'who' }, h('b', {}, c.name),
        player && h('span', { class: 'controller' + (player.mine ? ' mine' : ''), title: labelFor(player) }, labelFor(player)),
        h('span', { class: 'hp', style: `--hp:${c.hp / c.maxHp}` }, hp),
        h('span', { class: 'tags' }, tags.map(x => h('i', { class: x.good ? 'good' : 'bad', title: x.about }, this.touch && x.short ? x.short : x.label)))));
    }));
  }

  /** A change of turn can put the acting portrait past the edge of a folded screen. */
  private showTurn() {
    const here = this.line.querySelector<HTMLElement>('.here');
    if (!here || this.line.clientWidth >= this.line.scrollWidth) return;
    const x = here.offsetLeft - this.line.scrollLeft;
    if (x < 0) this.line.scrollLeft = here.offsetLeft;
    else if (x + here.offsetWidth > this.line.clientWidth) this.line.scrollLeft += x + here.offsetWidth - this.line.clientWidth;
  }

  private showHazard() {
    const e = this.e;
    if (!e || this.hazard.hidden || (!this.card.hidden && this.card.dataset.id === 'hazard')) { this.shut(); return; }
    const driver = e.express !== null && e.creatures.find(x => has(x, 'conducts'));
    const caught = driver ? e.trackAt(e.express!).caught : e.creatures.filter(x => alive(x) && e.playback.danger(x));
    const friends = caught.filter(x => x.side === 'party'), foes = caught.filter(x => x.side === 'foe');
    const warning = driver ? `Get off the lit tracks before ${driver.name.replace(/^The /, 'the ')}’s next turn. Pillars won’t stop the train.`
      : (e.playback.expanded ? 'The marks have spread. ' : '') + 'Red circles shock anyone on them when the round ends. Even the Receiver.';
    this.card.dataset.id = 'hazard';
    this.tip(null);
    this.card.replaceChildren(
      h('h2', {}, driver ? 'On the tracks' : 'Playback'),
      h('p', {}, warning),
      friends.length ? h('div', { class: 'wave' }, h('b', {}, 'In danger'),
        friends.map(x => h('div', {}, this.faceOf('train', x), x.name))) : h('p', { class: 'traits' }, 'Your party is clear.'),
      ...(this.waysOut?.() ?? []),
      ...(foes.length ? [h('p', {}, 'Also in its path · ' + foes.map(x => x.name).join(', '))] : []),
      h('button', { onclick: () => { this.shut(); this.hazard.focus(); } }, 'Back to the fight'),
    );
    this.card.hidden = false;
    this.card.scrollTop = 0;
    this.card.querySelector('button')?.focus({ preventScroll: true });
  }

  private showArrivals() {
    const e = this.e;
    if (!e?.late.length || (!this.card.hidden && this.card.dataset.id === 'arrivals')) { this.shut(); return; }
    this.card.dataset.id = 'arrivals';
    const waves = new Map<number, Creature[]>();
    for (const { c, round } of e.late) {
      const group = waves.get(round) ?? [];
      group.push(c);
      waves.set(round, group);
    }
    const goal = e.goal;
    this.card.replaceChildren(
      h('h2', {}, 'Reinforcements'),
      h('p', {}, 'They join at the end of the turn order when their round starts.'),
      ...[...waves].sort(([a], [b]) => a - b).map(([round, crew]) =>
        h('div', { class: 'wave' }, h('b', {}, 'Round ' + round),
          crew.map(c => h('div', {}, this.faceOf('incoming', c), c.name)))),
      ...(goal.kind === 'leader' ? [h('p', { class: 'traits' }, `Defeat ${e.get(goal.id).name.replace(/^The /, 'the ')} and the fight ends immediately.`)] : []),
      h('button', { onclick: () => { this.shut(); this.incoming.focus(); } }, 'Back to the fight'),
    );
    this.card.hidden = false;
    this.card.scrollTop = 0;
    this.card.querySelector('button')?.focus({ preventScroll: true });
  }

  /** Shows where someone is and everything worth knowing about them. Asking twice puts it away. */
  private look(c: Creature, ev: MouseEvent) {
    if (this.onPick(c, { x: ev.clientX, y: ev.clientY, touch: this.touch && ev.detail > 0 })) return;
    this.onLook(c.id);
    if (!this.card.hidden && this.card.dataset.id === c.id) { this.card.hidden = true; return; }
    const e = this.e!;
    const abilities = !isHero(c) ? [...c.feats].flatMap(f => {
      const trait = FOE_TRAITS[f];
      if (!trait) return [];
      const save = f === 'stench' && e.rules.sickness ? ` Fortitude DC ${e.dc(c, f).total}.`
        : f === 'filth-wave' ? ` Reflex DC ${e.dc(c, f).total}.` : '';
      return [h('p', {}, h('b', {}, trait[0]), ' ' + trait[1] + save)];
    }) : [];
    const dc = c.caster && spellDcText(e.dc(c, 'spell'));
    const traits = traitsOf(c);
    const immune = new Set(c.immune);
    if (c.traits.includes('mindless')) immune.add('mental');
    if (immune.size) traits.push('Immune to ' + [...immune].map(t => t === 'paralyzed' ? 'paralysis' : t.replaceAll('-', ' ')).join(', '));
    const player = this.controller?.(c.id);
    const showBothHands = c.effects.some(f => f.weapon && c.attacks.includes(f.weapon));
    const lamp = this.lampFor?.(c);
    if (lamp) this.tip(null);
    this.card.dataset.id = c.id;
    this.card.replaceChildren(
      h('header', {}, this.faceOf('card', c), h('div', {}, h('h2', {}, c.name), h('p', {}, c.about ?? `Level ${c.level}`), healthBar(e, c)), h('button', { class: 'quiet', 'data-back': true, 'aria-label': 'Close' }, '✕')),
      rewindNotice(e, c),
      triage(e, c, lamp) ?? '',
      player ? h('p', { class: 'pilot' }, player.mine ? 'You play this hero.' : `${player.by} plays this hero.`, player.away && ` Covering for ${player.away} until they return.`) : '',
      c.guest ? h('p', { class: 'pilot' }, e.goal.kind === 'hold' && e.goal.guard === c.id
        ? 'Keep this ally alive to win.' : 'Fights on your side and takes their own turn.') : '',
      defenses(e, c),
      ...teamwork(e, c),
      traits.length ? h('p', { class: 'traits' }, traits.join('. ')) : '',
      ...c.attacks.filter(a => showBothHands || !pairedCopy(a, c.attacks)).map(a => {
        const rune = runeOn(c, a)?.rune ?? 0;
        const grip = a.requiresHold ? ', only against someone it holds' : '';
        const hit = a.onHit ? ', ' + ON_HIT[a.onHit] : '';
        const venom = a.onHit === 'imp-venom' ? ` (Fortitude DC ${e.dc(c, a.onHit).total})` : '';
        return h('p', {}, h('b', {}, showBothHands ? weaponName(c, a) : a.name), ` ${signed(a.bonus + rune)}, ${runicDice(a, rune)} ${a.type}${strikeDistance(e, a)}${grip}${hit}${venom}`);
      }),
      !c.caster ? '' : isHero(c) ? h('p', {}, h('b', {}, 'Spell ' + dc))
        : h('p', {}, h('b', {}, 'Spells'), ` ${[...(c.caster.classSpells ?? []), ...c.caster.cantrips, ...c.caster.spells].map(s => SPELLS[s]!.name).join(', ')}, ${dc}`),
      ...abilities,
      ...(c.finds ?? []).map((f) => h('p', {}, h('b', {}, f.name), ` ${f.text}`)),
      ...conditionsOf(c, e).map((x) => h('p', { class: x.good ? 'good' : 'bad' }, h('b', {}, x.label), ` ${x.about}`)));
    this.card.hidden = false;
    this.card.scrollTop = 0;
    lamp?.scrollIntoView({ block: 'nearest' });
  }

  private expandLog(open: boolean) {
    this.logBox.classList.toggle('open', open);
    this.logToggle.setAttribute('aria-expanded', String(open));
    this.logToggle.textContent = open ? '⌃' : '⌄';
    this.logLines.scrollTop = this.logLines.scrollHeight;
  }

  shift(progress: { title: string; detail: string; ready: boolean } | null) {
    this.work.hidden = !progress;
    if (!progress) { this.work.replaceChildren(); return; }
    const { title, detail, ready } = progress;
    this.work.classList.toggle('ready', ready);
    this.work.replaceChildren(h('b', {}, title, ready ? ' ✓' : ''), h('span', {}, detail));
  }

  log(text: string, tone: Tone, detail?: string) {
    this.logLines.append(h('p', { class: tone }, text, detail ? h('small', {}, detail) : null));
    while (this.logLines.childElementCount > 160) this.logLines.firstElementChild!.remove();
    this.logLines.scrollTop = this.logLines.scrollHeight;
  }

  private scrollCue() {
    const actions = this.bar.querySelector('.acts');
    this.more.hidden = !actions || actions.scrollTop + actions.clientHeight >= actions.scrollHeight - 1;
  }

  /** The stylesheet decides where the bar docks and says so in `--dock`. */
  measure() {
    if (this.root.hidden) return;
    const top = this.top.getBoundingClientRect();
    // A wrapped objective and the train warning can occupy the same turn.
    this.root.style.setProperty('--track-height', `${Math.ceil(top.bottom)}px`);
    const bar = this.bar.getBoundingClientRect(), party = this.party.getBoundingClientRect(), css = getComputedStyle(this.root);
    this.root.style.setProperty('--lift', `${innerHeight - bar.top}px`);
    const side = css.getPropertyValue('--dock').trim() === 'right', strip = css.getPropertyValue('--party').trim() === 'strip';
    const log = this.logBox.getBoundingClientRect(), notes = [this.lessonBox, ...(this.touch ? [this.tipBox] : [])].map((x) => x.getBoundingClientRect()).filter((r) => r.height);
    // The landscape movement preview occupies the action tray. Keep its
    // controls clear of the scrollable actions without moving the map.
    const tray = side && this.touch && this.tipBox.querySelector('.move-note ~ .commit') ? this.tipBox.offsetHeight : 0;
    this.root.style.setProperty('--move-tray', tray + 'px');
    this.scrollCue();
    const covered = side ? (log.height ? innerHeight - log.top : 0) : Math.max(innerHeight - bar.top, strip && !this.prompt.hidden ? innerHeight - this.prompt.getBoundingClientRect().top : 0);
    this.onLayout({
      top: !strip ? top.bottom - 20 : side || this.logBox.classList.contains('open') || !log.height ? party.bottom : log.bottom,
      left: strip ? 0 : party.right, right: side ? innerWidth - bar.left : 0,
      log: strip || !log.height ? undefined : log,
      // A landscape phone puts the action description above the log. Leave
      // room for it before selection so adjacent targets stay under the finger.
      bottom: side ? (this.touch ? NOTE_ROOM : 0) : Math.max(covered, innerHeight - bar.top + (strip && this.touch ? NOTE_ROOM : 0)),
      covered,
      sill: Math.max(0, ...notes.filter(r => !side || r.left < bar.left).map(r => innerHeight - r.top)),
    });
  }

  private coverNames(e: Encounter, c: Creature, at: Pt) {
    const across = e.acrossCover(c, at);
    return across.slice(0, 2).map(x => x.name).join(', ') + (across.length > 2 ? ' and ' + (across.length - 2) + ' more' : '');
  }

  coverOnArrival(c: Creature, at: Pt, left: number) {
    const e = this.e;
    if (!e?.rules.greaterCover) return;
    const names = this.coverNames(e, c, at);
    if (names) return '+2 cover vs ' + names + (left > 0 && (e.rules.coverDuration || nearCover(e, at)) ? ' · Gear → Take Cover for +4' : '');
  }

  seekLines(c: Creature, checks: ReturnType<typeof seekScan>['checks']) {
    if (!checks.length) return ['No hidden foes here. Aim at a gold square.'];
    const luck = fortune(c);
    const lines: string[] = [];
    if (luck) lines.push('Perception · roll twice, keep the ' + (luck > 0 ? 'better' : 'worse'));
    else if (!this.touch || checks.length > 1) lines.push(this.touch ? 'One Perception roll' : 'One Perception roll · only you spot them');
    const groups = new Map<string, string[]>();
    for (const x of checks) {
      const [crit, hit] = odds(x.bonus, x.dc, luck);
      const mods = x.notes ? ' (' + x.notes + ')' : '';
      const dc = x.dc + (x.dcNotes ? ' (' + x.dcNotes + ')' : '');
      const concealment = x.concealed ? ' · Still concealed · DC ' + concealedDC(c) : '';
      const result = `${percent(crit + hit)} to spot · ${signed(x.bonus)}${mods} vs DC ${dc}${concealment}`;
      const names = groups.get(result) ?? [];
      names.push(x.target.name);
      groups.set(result, names);
    }
    for (const [result, names] of groups) lines.push(names.join(', ') + ' · ' + result);
    return lines;
  }

  actionLines(a: Action, c: Creature) {
    const e = this.e;
    if (e?.rules.sureStrike && a.spell === 'sure-strike' && !a.blocked) {
      const shot = sureShot(e, c, actionsFor(e, c));
      const lines = [fortune(c, true) ? 'Roll twice on your next attack this turn.' : 'Cancel misfortune on your next attack this turn.',
        'Ignore sight checks and circumstance penalties.'];
      if (shot) lines.push(shot.action.name + ' vs ' + shot.foe.name, percent(shot.before) + ' → ' + percent(shot.after) + ' to hit');
      else if (c.effects.some(f => f.id === 'sure-strike')) lines.push('Sixpence’s Band already rolls twice');
      else if (c.turn.actions > 1) lines.push('No better shot in reach');
      return lines;
    }
    if (a.attack?.range && !a.attack.volley && inPointBlank(c) && a.id.startsWith('strike:'))
      return [a.desc, `Point Blank · +2 damage within ${a.attack.range} ft`];
    if (e?.rules.stealth && a.id === 'hide' && !a.blocked) {
      const checks = hideChecks(e, c), luck = fortune(c);
      const lines = [luck ? 'Stealth · roll twice, keep the ' + (luck > 0 ? 'better' : 'worse') : 'One Stealth roll against Perception'];
      for (const x of checks.slice(0, 3)) {
        const [crit, success] = odds(x.bonus, x.dc, luck);
        const dc = 'DC ' + x.dc + (x.dcNotes ? ' (' + x.dcNotes + ')' : '');
        lines.push(`${x.observer.name} · ${percent(crit + success)} · ${signed(x.bonus)} vs ${dc} · ${x.notes || x.reason}`);
      }
      if (checks.length > 3) lines.push(`And ${checks.length - 3} more`);
      const exposed = exposedTo(e, c);
      if (exposed.length) lines.push('Still visible to ' + exposed.slice(0, 2).map(x => x.name).join(', ') + (exposed.length > 2 ? ' and ' + (exposed.length - 2) + ' more' : ''));
      lines.push('Success · off-guard to your next Strike');
      return lines;
    }
    if (e?.rules.coverDuration && a.id === 'leave-cover') {
      const names = this.coverNames(e, c, c.pos);
      return names ? [a.desc, '+4 drops to +2 against ' + names] : [a.desc];
    }
    if (!e?.rules.greaterCover || a.id !== 'take-cover' || a.blocked || (e.rules.proneMovement && condition(c, 'prone'))) return [a.desc];
    const names = this.coverNames(e, c, c.pos);
    return [a.desc, names ? '+4 now against ' + names
      : 'No foe across an obstacle right now.'];
  }

  actionWarnings(a: Action, c: Creature) {
    const warnings = [];
    if (a.grabCheck) {
      const cost = a.spell ? 'the spell' : a.cost > 1 ? 'both actions' : 'the action';
      warnings.push(`Grabbed · DC ${GRAB_DC} flat check · ${percent(GRAB_FAILURE)} to lose ${cost}`);
    }
    if (this.e?.rules.spellshape && c.turn.shape && !a.shaped) warnings.push('Loses ' + shapes[c.turn.shape].name);
    if (this.e?.rules.sureStrike && a.id === 'bond:sure-strike' && c.used.has('sure-strike')) warnings.push('Restores the slot for a later fight');
    if (this.e?.rules.sureStrike && a.cost === c.turn.actions) {
      if (a.spell === 'sure-strike') warnings.push('No actions left to attack');
      else if (sureActive(c) && !rollsAttack(a)) warnings.push('Sure Strike expires unused');
    }
    if (a.reload && condition(c, 'hidden')) warnings.push('Reloading reveals you');
    if (a.id === 'swap' && this.e && swapEndsStance(this.e, c)) warnings.push('Ends Point Blank Stance');
    return warnings;
  }

  /** Puts a button on the docked preview that does what a second tap would. */
  offer(label: string, cost: number, now: number, go: () => void, cancel?: () => void) {
    if (this.tipBox.hidden) return;
    const price = budget(cost, now);
    this.tipBox.append(h('div', { class: 'commit' },
      h('span', { class: 'budget' }, price),
      h('button', { class: 'primary go', 'aria-description': price, onclick: go }, label),
      cancel && h('button', { class: 'cancel-preview', 'data-back': true, 'aria-label': 'Cancel preview', onclick: cancel }, 'Cancel')));
  }

  tip(t: Tip | null) {
    this.tipBox.hidden = !t;
    if (!t) return;
    this.tipBox.replaceChildren(h('b', { class: t.movement ? 'move-note' : t.area ? 'area-note' : '' }, t.title), ...t.lines.map((l) => h('span', {}, l)), ...(t.warn ?? []).map((l) => h('em', {}, l)));
    this.placeTip(t.x, t.y);
  }
  private placeTip(x: number, y: number) {
    const w = this.tipBox.offsetWidth, tall = this.tipBox.offsetHeight;
    this.tipBox.style.setProperty('--x', `${Math.min(innerWidth - w - 12, x + 20)}px`); this.tipBox.style.setProperty('--y', `${Math.max(8, Math.min(innerHeight - tall - 12, y - tall - 14))}px`);
  }
  creatureTip(c: Creature, at: Aimed, { preview: p, effect, why, warn }: { preview: Preview | null; effect?: string | undefined; why: string | null; warn: string[] }) {
    this.tipBox.hidden = false;
    const success = p ? p.odds[0] + p.odds[1] : 0;
    const odds = p && h('div', { class: 'odds' }, p.kind !== 'save' ? [h('strong', {}, p.risk && p.odds[2] && success >= 0.995 ? '>99%' : percent(success)), h('span', {}, `${p.kind === 'skill' ? 'to succeed' : 'to hit'}, ${percent(p.odds[0])} critical`)] : [h('strong', {}, percent(p.odds[0] + p.odds[1])), h('span', {}, `they fail, ${percent(p.odds[0])} critically`)]);
    const changes = p?.damage ? impactOf(c, p) : '';
    this.tipBox.replaceChildren(h('b', {}, c.name), healthBar(this.e!, c), rewindNotice(this.e!, c), odds ?? '', effect ? h('span', { class: 'effect' }, effect) : '',
      p?.damage ? h('span', { class: 'effect' }, expectedDamage(c, p)) : '',
      p?.damage && !p.immuneToDamage && sleeping(c) ? h('em', {}, 'Damage wakes them up.') : '',
      changes ? h('span', { class: 'impact' }, changes) : '', p?.also ? h('span', { class: 'effect' }, p.also) : '',
      p?.risk && p.criticalFailure ? h('em', {}, `${p.criticalFailure < 0.01 ? '<1%' : percent(p.criticalFailure)} critical failure · ${p.risk}`) : '',
      p ? h('small', {}, [p.kind !== 'save' ? `${p.title} ${signed(p.bonus)} vs ${p.dc}` : `Their ${p.save ? SAVE_NAMES[p.save] : 'save'} ${signed(p.bonus)} vs ${spellDcText({ total: p.dc, notes: p.dcNotes ?? [] })}`, ...(p.notes ?? [])].join(', ')) : '', !p && why ? h('em', {}, why) : '', ...warn.map((l) => h('em', {}, l)), c.side === 'foe' ? h('small', { class: 'traits' }, targetTraits(c, p).join('. ')) : '', h('span', { class: 'tags' }, conditionsOf(c, this.e).map((x) => h('i', { class: x.good ? 'good' : 'bad' }, x.label))));
    this.placeTip(at.x, at.y);
  }

  askReaction(c: Creature, { name, prompt, blocks }: Reaction): Promise<Answer> {
    return new Promise((resolve) => {
      const answer = (choice: Answer) => { this.hush(); resolve(choice); };
      const save = h('button', { onclick: () => answer(false) }, 'Save it', h('kbd', {}, 'N'));
      const options = blocks ? h('div', { class: 'block-options' }, blocks.map((block, i) => {
        const pick = () => answer({ action: block.action });
        this.hotkeys.set(String(i + 1), pick);
        return h('button', { onclick: pick }, h('b', {}, block.name + ' · Block ' + block.blocked, h('kbd', {}, i + 1)),
          h('small', {}, block.detail));
      }), save) : h('div', { class: 'row' },
        h('button', { class: 'primary', onclick: () => answer(true) }, `Use ${name}`, h('kbd', {}, 'Y')), save);
      this.prompt.replaceChildren(face(c.look, {}, 'bust', ''), h('div', {}, h('small', {}, c.name), h('h2', {}, name), h('p', {}, prompt), options));
      this.prompt.hidden = false; this.measure();
      if (!blocks) this.hotkeys.set('y', () => answer(true));
      this.hotkeys.set('n', () => answer(false));
    });
  }

  /** Puts an unanswered question away. */
  hush() {
    if (this.prompt.hidden) return;
    this.prompt.hidden = true;
    this.measure();
    for (const key of ['y', 'n', '1', '2']) this.hotkeys.delete(key);
  }
  /** Somebody else is playing this hero. */
  waiting(c: Creature, player: string, paused: boolean) {
    this.actions(c, [], null, () => {});
    this.bar.replaceChildren(h('p', { class: 'waiting', role: 'status' },
      paused ? 'The host is away. The fight will resume when they reconnect.' : `${c.name}. ${player} is deciding.`));
  }

  /** Focus this control to move about the grid instead of panning the camera. */
  private mapCursor(c: Creature) {
    let cell = c.pos;
    const readout = h('span', { 'aria-live': 'polite' });
    const point = () => {
      this.onSquare(cell, false);
      const who = this.e!.occupant(cell)?.name, detail = this.tipBox.hidden ? '' : this.tipBox.innerText;
      readout.textContent = [`Column ${cell.x + 1}, row ${cell.y + 1}`, who, this.e!.grid.open(cell) ? detail : 'Blocked'].filter(Boolean).join('. ');
    };
    const cursor = h('div', { class: 'map-cursor', role: 'application', tabIndex: 0, 'aria-label': 'Battle map. Arrow keys to aim, Enter to choose, Escape to cancel.', 'aria-keyshortcuts': 'G', onfocus: point },
      'Arrows to aim · Enter to choose · Esc to cancel', readout);
    cursor.addEventListener('keydown', ev => {
      if (ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); if (!ev.repeat) this.onSquare(cell, true); return; }
      if (ev.key === 'Escape') { cursor.blur(); return; }
      const dx = Number(ev.key === 'ArrowRight') - Number(ev.key === 'ArrowLeft'), dy = Number(ev.key === 'ArrowDown') - Number(ev.key === 'ArrowUp');
      if (!dx && !dy) return;
      ev.preventDefault(); ev.stopPropagation();
      const next = { x: cell.x + dx, y: cell.y + dy };
      if (this.e!.grid.inside(next)) { cell = next; point(); }
    });
    return cursor;
  }

  private swipe(c: Creature, action: Action, picks: Creature[]) {
    const first = picks[0]!;
    const aim = action.aim;
    const more = aim.kind === 'creature' && this.e!.enemies(c).some(x => x !== first && !aim.why(x) && !aim.pair?.(first, x));
    const rows = picks.map(x => ({ x, p: action.preview!(x) }));
    const bonus = rows[0]!.p.bonus;
    const roll = rows.every(row => row.p.bonus === bonus) ? 'One roll at ' + signed(bonus) : 'One roll for both';
    const hint = picks.length === 2 ? roll + '. Pick again to remove.' : more ? 'Add a foe beside ' + first.name + ' or swing now.' : 'No foe beside ' + first.name + '. Pick again to clear.';
    return h('div', { class: 'target-review swipe', role: 'status' },
      h('p', {}, hint),
      rows.map(({ x, p }) => h('div', {}, h('b', {}, percent(1 - p.odds[2])), ' ', h('span', {}, x.name), ' ', h('strong', {}, 'AC ' + p.dc + ' · ' + percent(p.odds[0]) + ' crit'),
        this.touch && h('small', {}, x.hp + ' HP · ' + expectedDamage(x, p)))));
  }

  private barrage(c: Creature, action: Action, shards: Creature[]) {
    const e = this.e!, main = shards[0]!;
    const full = shards[1] !== main;
    const instruction = full ? 'Redirect the last shard.' : 'Pick others to split.';
    const undo = shards.at(-1) === main ? 'Pick first to clear.' : 'Pick first to undo.';
    return h('div', { class: 'target-review barrage', role: 'status' },
      h('p', {}, instruction + ' ' + undo),
      [...new Set(shards)].map(target => {
        const count = shards.filter(x => x === target).length;
        const check = spellSight(e, c, SPELLS[action.spell!]!, action.aim, target);
        const chance = check ? ' · ' + percent(flatChance(check.dc)) + ' to hit' : '';
        return h('div', {}, h('b', {}, shardLabel(count)), ' ', h('span', {}, target.name), ' ',
          h('strong', {}, forceDamage(e, c, target, count).range + ' damage' + chance));
      }));
  }

  actions(c: Creature, list: Action[], selected: Action | null, pick: (a: Action | null) => void, controls?: TurnControls) {
    this.hotkeys.clear();
    delete this.waysOut;
    delete this.lampFor;
    if (this.card.dataset.id === 'hazard' || this.card.querySelector('.lamp-plan')) this.shut();
    if (selected) { this.card.hidden = true; this.expandLog(false); }
    this.bar.style.minHeight = '';
    if (!controls) { this.bar.style.minHeight = this.tall = `${this.bar.offsetHeight}px`; this.bar.replaceChildren(h('p', { class: 'waiting performing' }, c.name)); return; }
    const lamp = controls.lamps[0];
    if (lamp && !controls.guided) this.lampFor = patient => {
      const plan = controls.lamps.find(move => move.patient === patient);
      return plan && h('button', { class: 'lamp-plan', onclick: () => controls.previewMove(plan) },
        `Preview Rescue Lamp · +${plan.heal} HP`);
    };
    this.waysOut = () => {
      const moves = trackMoves(this.e!, c, list).map(move => h('button', {
        class: 'track-plan', onclick: () => controls.previewMove(move),
      }, `Preview ${move.action.name} · ${move.who.name}`));
      const call = list.find(a => a.id === 'return-call' && !a.blocked);
      if (!call || this.e!.express !== null) return moves;
      return [
        h('p', {}, 'Clear your square and shock the Receiver. One call per party each round.'),
        h('button', { class: 'primary', onclick: () => { this.shut(); pick(call); } },
          'Return call · ' + (call.cost ? '1 action' : 'Free')),
        ...moves,
      ];
    };
    const charged = list.find(a => a.attack && a.surge);
    if (!charged && !list.some(a => a.rune)) list = list.filter(a => (!a.id.startsWith('strike:') && !a.huntersAim) || !a.attack || !pairedCopy(a.attack, c.attacks));
    const aim = aimChances(this.e, c, list);
    const reload = list.find(a => a.reload && !a.blocked && !a.grabCheck && !this.e?.threats(c).length);
    const aid = list.find(a => a.medicine === 'trained' && !a.blocked && a.aim.kind === 'creature' &&
      this.e?.allies(c).some(x => x.dying && a.aim.kind === 'creature' && !a.aim.why(x)))
      ?? list.find(a => a.id === 'first-aid' && !a.blocked && !controls.idle(a));
    const room = list.find(a => a.id === 'make-room' && !a.blocked && !controls.idle(a) && safeSwap(this.e!, c));
    const rescue = list.find(a => a.id === 'pull-clear' && !a.blocked && !controls.idle(a));
    const points = list.find(a => a.id === 'switch-track' && !a.blocked);
    const timeCard = list.find(a => usesTimeCard(a) && !a.blocked);
    const push = list.find(a => a.id === 'push-trolley' && !a.blocked);
    const clips = list.find(a => a.id === 'short-hinge' && !a.blocked);
    const fork = list.find(a => a.id === 'jam-clock' && !a.blocked);
    const clear = list.find(a => a.id === 'all-clear' && !a.blocked);
    const bell = list.find(a => a.id === 'signal-mila' && !a.blocked);
    const phone = list.find(a => a.id === 'return-call' && !a.blocked);
    const signature = !c.turn.actions ? list.find(a => a.id === 'signature' && !a.blocked && !controls.idle(a)) : undefined;
    const callRay = list.find(a => a.id === 'call-ray' && !a.blocked);
    const quarter = list.find(a => a.id === 'return-quarter' && !a.blocked && !controls.idle(a));
    const immediate = c.turn.immediateMove && list.find(a => a.id === c.turn.immediateMove && !a.blocked);
    const stand = list.find(a => a.id === 'stand' && !a.blocked);
    const escape = list.find(a => a.id === 'escape' && !a.blocked);
    const fire = this.e && fireRisk(this.e, c);
    const danger = this.e && turnEndRisk(this.e, c);
    const warning = fire ? `Move before turn end to avoid ${fire} fire.`
      : this.e?.rules.assistedRecovery && this.e.burning(c) && this.e.burnRange(c)[1] ? 'Move off the burning oil before turn end.'
      : this.e?.tickets ? this.e.tickets.ready(this.e) ? 'Skills → Throw ticket. A hound can light a lamp for you.' : 'Fresh ticket next round. One lamp left.'
      : this.e?.trolley ? !this.e.trolley.ready(this.e) ? 'Kavi resets the brake next round.' : push ? 'Gear → Push trolley. Three pushes win.' : 'Get beside the trolley. Save two actions to push.'
      : quarter ? 'Skills → Return quarter. Stop one washer intact.'
      : timeCard ? `Gear → ${timeCard.name} ${timeCard.cost ? "or borrow an hour." : "for one more action."}`
      : this.e?.belt && this.e.signaled ? (this.e.belt.records.length ? 'End the round beside a blue record to save it.' : 'Stay alive until the belt stops.')
      : callRay ? 'Skills → Ring ahead or wait. Keep one action to free the ray.'
      : this.e?.shoal && this.e.signaled ? 'Fin guides one ray each round. Free another beside you under Skills.'
      : clips ? 'Gear → Short the hinge. One shock for the whole party.'
      : fork ? 'Gear → Jam clock to stop healing this round.'
      : clear ? 'Gear → All clear. Wave Ray through to win now.'
      : bell ? 'Gear → Signal Mila once to stop the machines on the track.'
      : phone ? 'Gear → Return call shocks the Receiver and clears your square.'
      : this.e?.playback.danger(c) ? 'Move off red. Playback strikes at round end.' : null;
    const cable = list.find(a => (a.id === 'take-cable' || a.id === 'plug-in') && !a.blocked);
    const signal = list.find(a => a.id === 'light-signal' && !a.blocked);
    const release = callRay ?? quarter ?? list.find(a => (a.id === 'free-ray' || a.id === 'throw-ticket') && !a.blocked && !controls.idle(a));
    const greeting = list.find(a => a.id === 'speak-name' && !a.blocked && !controls.idle(a));
    const card = list.find(a => a.id === 'give-card' && !a.blocked && !controls.idle(a));
    const assist = list.find(a => {
      const { aim, assist } = a;
      return assist && !a.blocked && aim.kind === 'creature' &&
        this.e?.creatures.some(x => !aim.why(x) && persistentRisk(this.e!, x, assist));
    });
    const retch = list.find(a => a.id === 'retch' && !a.blocked);
    const wake = list.find(a => a.id === 'wake' && !a.blocked && !controls.idle(a));
    const seek = list.find(a => a.id === 'seek' && !a.blocked);
    const hide = this.e?.rules.stealth && (c.turn.attacks || has(c, 'sneak-attack') || takingCover(c))
      ? list.find(a => a.id === 'hide' && !a.blocked) : undefined;
    const remedy = list.find(a => {
      if (a.blocked || (a.id !== 'item:healing-potion' && a.id !== 'item:elixir-of-life' && a.id !== 'send-medicine' && a.id !== 'share-supper')) return false;
      const { aim } = a;
      return aim.kind === 'creature' && this.e!.creatures.some(x => x.hp * 2 <= x.maxHp && !aim.why(x));
    });
    const wind = list.find(a => a.id === 'north-wind' && !a.blocked && gustForecast(this.e!, c).some(x => x.hazard));
    const signalShot = c.turn.attacks >= 2 ? list.find(a => a.id === 'crossfire' && !a.blocked && !controls.idle(a)) : undefined;
    const bonus = momentum(c)?.momentum;
    const letter = list.find(a => a.id === 'chain-letter' && !a.blocked);
    const pass = list.find(a => a.id === 'relay' && !a.blocked && !controls.idle(a));
    const parcel = list.find(a => a.id === 'emergency-parcel' && !a.blocked && !controls.idle(a));
    const trip = list.find(a => a.id === 'round-trip' && !a.blocked);
    const runHint = immediate ? immediate.desc : letter ? `+${bonus} on hit · Attack → Chain Letter` : bonus ? `+${bonus} on hit${pass ? ' · Attack → Relay' : ''}${parcel ? ' · Parcel heals' : ''}`
      : trip ? 'Move → Round Trip to regain Momentum' : has(c, 'running-start') && c.turn.actions && !c.turn.free.has('running-start') ? `Move ${runUp(c)} squares at once for Momentum` : null;
    const shape = this.e?.rules.spellshape && c.turn.shape;
    const shaped = shape ? list.filter(a => a.shaped && !a.blocked && !controls.idle(a)) : [];
    const expand = list.find(a => {
      if (!a.aura || a.spell || a.blocked || !this.e || a.aim.kind !== 'emanation') return false;
      const aura = auraOf(c, a.aura)!.aura!;
      return auraTargets(this.e, c, a.aura, a.aim.radius).some(x =>
        !this.e!.immuneTo(x, 'mental') && (a.aura === 'bless' ? !auraSource(this.e!, x, 'bless') : !aura.failed.includes(x.id)));
    });
    const sure = this.e?.rules.sureStrike && sureActive(c);
    const shot = sure && this.e ? sureShot(this.e, c, list)?.action : undefined;
    const magicShot = shot?.spell ? shot : undefined;
    const weaponShot = shot?.attack ? shot : undefined;
    const swipe = list.find(a => a.aim.kind === 'creature' && a.aim.pair && a.badge && !a.blocked);
    const suggested = new Set([...shaped, shot, swipe, expand, reload, charged, aim.suggested, immediate, escape, stand, clips, fork, clear, bell, phone, signature, push, release, greeting, aid, rescue, lamp?.action, room, points, remedy, wind,
      signal, card, cable, wake, assist, retch, parcel, pass, signalShot, trip, letter, seek, hide]);
    const cue = (tab: Tab) => tab === 'magic' ? shaped[0] ?? magicShot ?? expand : tab === 'attack' ? weaponShot ?? reload ?? charged ?? swipe ?? aim.suggested ?? signature ?? letter ?? parcel ?? pass ?? signalShot : tab === 'skill' ? release ?? greeting ?? aid ?? seek ?? hide : tab === 'move' ? immediate ?? escape ?? stand ?? rescue ?? lamp?.action ?? room ?? trip : tab === 'gear' ? push ?? clips ?? fork ?? clear ?? bell ?? phone ?? timeCard ?? cable ?? signal ?? card ?? points ?? wake ?? assist ?? retch ?? remedy ?? wind : undefined;
    const inTab = (t: Tab) => list.filter((a) => (TABS.find((x) => x[0] === t)![2] as readonly string[]).includes(a.group));
    if (selected) this.tab = TABS.find(([, , groups]) => (groups as readonly string[]).includes(selected.group))![0];
    if (!inTab(this.tab).length || (charged && !selected && !this.bar.querySelector('.acts'))) this.tab = 'attack';
    if (shape && !selected && !this.bar.querySelector('.acts')) this.tab = 'magic';
    if (shot && !selected && !this.bar.querySelector('.acts')) this.tab = shot.spell ? 'magic' : shot.bomb ? 'gear' : 'attack';
    const draw = (browsing = false) => {
      const shown = inTab(this.tab), was = this.bar.querySelector('.acts')?.scrollTop;
      if (this.touch && swipe && this.tab === 'attack') {
        shown.splice(shown.indexOf(swipe), 1);
        shown.splice(1, 0, swipe);
      }
      if (this.touch && this.tab === 'skill') shown.sort((a, b) => Number(!!b.medicine) - Number(!!a.medicine));
      if (timeCard && this.tab === 'gear') shown.sort((a, b) => Number(usesTimeCard(b)) - Number(usesTimeCard(a)));
      for (let n = 1; n <= 9; n++) this.hotkeys.delete(String(n));
      const explain = (a: Action, x: number, y: number) => {
        const why = a.blocked ?? controls.idle(a);
        const warn = why ? [why] : this.actionWarnings(a, c);
        if (!why && (a.reload || a.spellshape === 'widen') && this.e) for (const foe of this.e.threats(c)) warn.push(foe.name + ' gets a Reactive Strike');
        this.tip({ x, y, title: a.name, lines: [...this.actionLines(a, c), ...(a.attack && a.id.startsWith('strike:') ? traitWords(a.attack, inPointBlank(c)) : a.spell === 'sure-strike' ? [] : conditionWords(a.desc))], warn });
      };
      const use = (a: Action, ev: MouseEvent) => { if (a.blocked || controls.idle(a)) explain(a, ev.clientX, ev.clientY - 30); else pick(a); };
      const button = (a: Action, look: string, ...inside: (Node | null)[]) => {
        const i = shown.indexOf(a);
        if (i < 9) this.hotkeys.set(String(i + 1), () => pick(a));
        const label = a.variant && `${SPELLS[a.spell!]!.name}, ${a.variant}, ${a.cost} action${a.cost === 1 ? '' : 's'}`;
        return h('button', { 'aria-label': label, class: `${look}${suggested.has(a) || usesTimeCard(a) ? ' suggested' : ''}${a === selected ? ' chosen' : ''}${controls.idle(a) ? ' idle' : ''}`, 'aria-disabled': a.blocked ? 'true' : null, 'data-action': a.id, onclick: (ev: MouseEvent) => use(a, ev),
          onpointerenter: (ev: PointerEvent) => {
            if (ev.pointerType === 'touch') return;
            if (a === selected && controls.restoreArea) controls.restoreArea();
            else explain(a, ev.clientX, ev.clientY - 30);
          },
          onpointerleave: (ev: PointerEvent) => {
            if (ev.pointerType === 'touch') return;
            if (controls.restoreArea) controls.restoreArea();
            else this.tip(null);
          } },
          ...inside, i < 9 ? h('kbd', {}, i + 1) : null);
      };
      const left = (a: Action) => (a.spell && c.caster ? castingsLeft(c, SPELLS[a.spell]!) : null);
      const count = (a: Action) => { const n = left(a), text = n === null || a.badge === 'Spent' ? aim.labels.get(a) ?? a.badge : `×${n}`; return text ? h('em', {}, text) : null; };
      const formsOf = (a: Action) => (a.spell ? shown.filter((x) => x.spell === a.spell) : [a]);
      const split = selected && controls.picks.length ? (selected.spell ? this.barrage(c, selected, controls.picks) : this.swipe(c, selected, controls.picks)) : null;
      const buttons = split ? [split] : shown.filter((a) => formsOf(a)[0] === a).map((a) => {
        const forms = formsOf(a);
        if (forms.length === 1) {
          return button(a, 'act', h('span', { class: 'name' }, a.name, a.shaped && h('small', { class: 'shaped' }, a.shaped)),
            h('span', { class: 'meta' }, a.cost ? pips(a.cost) : h('em', {}, 'free'), count(a), actionArt(a, c)));
        }
        const size = forms.find(x => x.shaped)?.shaped;
        return h('div', { class: 'act forms' },
          h('span', { class: 'name' }, spellArt(SPELLS[a.spell!]!), SPELLS[a.spell!]!.name, count(a),
            size && !isChannel(a.spell) && h('small', {}, size),
            a.spell === 'heal' && this.e && h('small', {}, `+${channelRoll(this.e, c, a.spell).bonus} HP with 2 actions`),
            a.spell === 'harm' && h('small', { class: 'risk' }, 'All can hit friends')),
          h('div', {}, forms.map(x => button(x, 'form', pips(x.cost), h('span', {}, x.variant)))));
      });
      const cursor = this.mapCursor(c), player = this.controller?.(c.id);
      this.hotkeys.set('g', () => cursor.focus());
      this.bar.replaceChildren(cursor,
        h('div', { class: 'bar-top' },
          h('div', { class: 'whose' }, this.faceOf('bar', c), h('div', {}, h('b', {},
            player && h('span', { class: 'turn-owner' }, player.away ? `Covering for ${player.away} · ` : 'Your turn · '),
            runHint && h('span', { class: 'running', 'aria-label': runHint }, immediate ? (immediate.id === 'step' ? 'Free Step' : 'Free Stride') : bonus ? `+${bonus}` : trip ? 'Return' : `Run ${runUp(c)}`), c.name), h('span', { class: 'left' }, pips(c.turn.actions, Math.max(3, c.turn.actions)), h('button', { 'aria-label': c.reaction ? 'Reaction ready' : 'Reaction spent', class: `react${c.reaction ? ' on' : ''}`, title: c.reaction ? 'Reaction ready' : 'Reaction spent', onclick: (ev: MouseEvent) => this.tip({ x: ev.clientX, y: ev.clientY - 30, title: c.reaction ? 'Reaction ready' : 'Reaction spent', lines: ['One quick response between your turns, like blocking with a shield or swinging at someone who walks away. The game asks when there’s a chance.'] }) }, 'R', h('span', {}, 'eaction'))))),
          h('div', { class: 'luck' }, !selected && list.filter((a) => a.group === 'hero').map((a) => h('button', { 'data-action': a.id, title: a.desc, onclick: () => { if (!this.touch) { pick(a); return; } this.tip({ x: 0, y: 0, title: a.name, lines: [a.desc] }); this.offer('Use it', a.cost, c.turn.actions, () => pick(a), () => pick(null)); } }, 'Hero Point', c.heroPoints > 1 && ` ×${c.heroPoints}`))),
          h('nav', { class: 'tabs', role: 'tablist' }, TABS.filter(([id]) => inTab(id).length).map(([id, label]) => {
            const tip = cue(id);
            return h('button', { role: 'tab', 'aria-selected': id === this.tab, title: tip?.name, 'aria-description': tip?.desc,
              onclick: () => {
                this.tab = id;
                // A pending map move can cover the action list on narrow screens.
                if (!selected && !this.tipBox.hidden && this.tipBox.querySelector('.cancel-preview')) pick(null);
                else draw(true);
                this.bar.querySelector<HTMLButtonElement>('[aria-selected=true]')?.focus();
              },
            }, label, tip && h('span', { class: 'cue', 'aria-hidden': 'true' }, tip === lamp?.action || tip === remedy || tip === aid || tip === parcel ? '+' : '!'));
          })),
          h('p', { class: 'hint' }, controls.hint ?? warning ?? (shape ? shapes[shape].name + ' · Cast next' : null) ?? (sure ? 'Sure Strike · Attack this turn' : null) ?? (cable ? 'Gear → ' + cable.name + (cable.id === 'plug-in' ? ' to win.' : ' · Carry it to the blue socket.') : null) ?? runHint ?? (greeting ? 'Skills → Speak your name ends the fight.' : signal ? (this.e?.belt ? 'Gear → Light signal. ' + signal.desc : this.e?.shoal ? 'Gear → Light signal. Open the channel.' : 'Gear → Light signal. Both green wins.') : card ? 'Gear → Give the card to finish the ride.' : points ? 'Gear → Throw the switch to divert the train.' : rescue ? 'Move → Pull Clear gets a friend out of danger.' : lamp ? `Rescue Lamp · Select ${guardName(lamp.patient.name)}’s portrait to plan a Stride.` : wake ? 'Gear → Wake Up a friend beside you.' : assist ? `Gear → ${assist.name} before turn end.` : seek ? 'Skills → Seek can spot hidden foes.' : retch ? 'Sickened · Gear → Retch before drinking.' : remedy ? `Gear → ${remedy.name} heals you or a friend nearby.` : c.turn.actions ? this.touch ? 'Tap a square to move or a foe to strike' : 'Click to move or strike. G to aim with the keyboard.' : 'No actions left')),
          h('div', { class: 'row' }, controls.confirm && h('button', { class: controls.guided ? 'primary confirm track-confirm' : 'primary confirm',
            ...(this.touch && selected && { 'aria-label': controls.confirm[0], 'aria-description': budget(selected.cost, c.turn.actions) }),
            disabled: !controls.confirm[1], onclick: controls.confirm[1] }, controls.confirm[0], h('kbd', {}, 'Enter')), selected && h('button', { 'data-back': true, onclick: () => pick(null) }, 'Cancel', h('kbd', {}, 'Esc')), !selected && controls.undo && h('button', { onclick: controls.undo }, 'Undo', h('kbd', {}, 'U')), !selected && controls.delay && h('button', { onclick: controls.delay }, 'Delay'), !selected && h('button', { class: 'end', disabled: performance.now() < this.settling, onclick: controls.end }, 'End turn', h('kbd', {}, 'E'), danger && h('small', {}, danger)))),
        h('div', { class: 'acts', onscroll: () => this.scrollCue() }, buttons), this.more);
      const acts = this.bar.querySelector<HTMLElement>('.acts')!;
      // Opening a marked tab should reveal the action behind its cue, even
      // when only one row fits. Don't move the list while the player aims.
      // Ring ahead and Free ray alternate in the same slot after each animation.
      const followUp = was === undefined && !selected && (this.tab === 'magic' && (shape || magicShot || expand) || this.tab === 'skill' && this.e?.shoal || this.tab === 'gear' && clear || this.tab === 'attack' && (charged || weaponShot || aim.suggested));
      const tip = (browsing || followUp) && cue(this.tab);
      const target = tip && acts.querySelector<HTMLElement>(`[data-action="${tip.id}"]`);
      if (target) acts.scrollTop = target.getBoundingClientRect().bottom - acts.getBoundingClientRect().bottom;
      else if (!split && !browsing && was !== undefined) acts.scrollTop = was;
      this.scrollCue();
    };
    if (this.settling === Infinity) { this.settling = performance.now() + 450; setTimeout(() => { const end = this.bar.querySelector<HTMLButtonElement>('.end'); if (end) end.disabled = performance.now() < this.settling; }, 460); }
    draw();
    if (controls.guided) this.hotkeys.clear();
    else this.hotkeys.set('e', controls.end);
    if (!controls.guided && controls.undo) this.hotkeys.set('u', controls.undo); this.hotkeys.set('escape', () => pick(null));
    if (controls.confirm?.[1]) this.hotkeys.set('enter', controls.confirm[1]);
    this.refresh();
  }
}
