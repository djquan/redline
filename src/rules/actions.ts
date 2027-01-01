import { type Medicine, battleMedicine, medicalPreview, treatments } from './medicine';
import { averageOf, degreeOf, type DamageType, DEGREE_NAMES, type Degree, flatChance, type Mod, type Save, type Skill, rollDice, signed } from './core';
import { type Attack, type Creature, GRAB_DC, alive, attackLimit, condition, fortune, has, holdsTarget, isHero, needsReload, rangedWeapon, recoveryDC, shieldBroken } from './creature';
import { type Bomb, CONSUMABLES } from './data/gear';
import { bombAttack, bombPreview, throwBomb } from './bombs';
import { SPELLS } from './data/spells';
import type { Adjustment, Encounter, Flow, Incapacitation, StrikeOptions } from './encounter';
import { type Pt, type Walk, distance, key, unkey } from './grid';
import { breaksCover, coverAction, takingCover } from './cover';
import { MASTERWORKS, bloom, BLOOM, WATERING, starShow, LAMP_HEAL, lampPatient, northWind, narrowMiss, pencilReady, takePicture, castShadow, startParade, flyKingfisher, uncorkStorm } from './masterworks';
import { cutThrough, roundTrip } from './field-lessons';
import { pointBlankAction, swapEndsStance } from './point-blank';
import { huntPrey, hunterShot } from './hunt';
import { courierActions } from './courier';
import { driveBack, lightFingers, reelIn } from './training';
import { changePlaces, makeRoom, speakName } from './reflection';
import { crossfire } from './crossfire';
import { watch } from './watch';
import { pullClear } from './rescue';
import { escapeActions, isEscape } from './escape';
import { SIGNATURES } from './signatures';
import type { AuraId } from './auras';
import { spellActions } from './spellcasting';
import { type Shape, shapes } from './spellshape';
import { type LightAim, lightBlocked } from './light';
import { cannotSwallow, retch } from './sickness';
import { sleeping, wake } from './sleep';
import { castingLevel } from './progression';
import { type WeaponHand, chargedWeapon, runeOn, runicDice, surgeDice, usesWeapon, weaponName } from './weapon-spells';
import { recoveryActions } from './persistent';
import { hide, hideBlocked, seek, seekScan, seekTargets, updateHiding, visibilityNote } from './stealth';

export interface ActionTarget { creatures?: string[]; point?: Pt }
export interface Command { action: string; target?: ActionTarget }

export type Aim =
  | LightAim
  | { kind: 'seek'; targets: Creature[] }
  | { kind: 'none' }
  | { kind: 'move'; safe?: boolean; departureRadius?: number; walks: () => Map<string, Walk> }
  | { kind: 'creature'; count: number; why: (c: Creature) => string | null; pair?: (first: Creature, next: Creature) => string | null }
  | { kind: 'track'; targets: Pt[] }
  | { kind: 'oil'; targets: Pt[] }
  | { kind: 'burst'; range: number; radius: number }
  | { kind: 'cone'; length: number }
  | { kind: 'emanation'; radius: number };

export type ActionGroup = 'strike' | 'move' | 'class' | 'cantrip' | 'spell' | 'focus' | 'skill' | 'item' | 'defend' | 'hero';
export interface Action {
  id: string; name: string; cost: 0 | 1 | 2 | 3; group: ActionGroup; aim: Aim; desc: string; blocked: string | null;
  run: (t: ActionTarget) => Flow; preview?: (target: Creature, point?: Pt) => Preview; badge?: string; spell?: string; variant?: string; attack?: Attack;
  /** Weapon selected for Weapon Surge, or a Strike carrying it. */
  surge?: Attack;
  reload?: Attack;
  runicHand?: WeaponHand;
  rune?: number;
  huntersAim?: boolean;
  aura?: AuraId;
  spellshape?: Shape;
  shaped?: string;
  incapacitationRank?: number;
  /** What it does to somebody when there is nothing to roll against them. */
  effect?: (target: Creature, shards?: number) => string;
  /** The ground it covers on the way to somebody. */
  route?: (target: Creature) => Pt[] | null;
  /** Where a friend would be moved by this action. */
  destination?: (target: Creature) => Pt | undefined;
  bomb?: Bomb;
  assist?: 'acid' | 'fire';
  medicine?: Medicine;
  /** Drops the user's guard, so foes with Reactive Strike get a swing. */
  provokes?: boolean;
  /** Describes the hand movement to a foe who can interrupt it. */
  manipulate?: string;
  grabCheck?: boolean;
  /** Costs paid even when the action is disrupted. */
  spend?: () => void;
}
/** `damage` is the average from a hit and from a critical, or from a failed save and a critical failure. */
export interface Preview {
  title: string; bonus: number; dc: number; notes: string[];
  kind: 'attack' | 'skill' | 'save'; save?: Save; dcNotes?: string[];
  incapacitation?: Incapacitation & { success: number };
  odds: [crit: number, hit: number, miss: number];
  /** Part of the last bucket where the spell never reached the saving throw. */
  missed?: number;
  sureOdds?: Preview['odds'];
  criticalFailure?: number;
  risk?: string;
  damage?: [number, number]; onSave?: number; adjustments?: Adjustment[];
  /** All damage types of the spell are ineffective, regardless of the roll. */
  immuneToDamage?: boolean;
  /** What else comes with it. */
  also?: string;
}

/** Chance of each outcome on a d20, as fractions: critical success, success, anything worse. `luck` keeps the better of two rolls, or the worse if it's below 0. */
export function odds(bonus: number, dc: number, luck = 0, pencil = false): [number, number, number] {
  return checkOdds(bonus, dc, luck, pencil).odds;
}

function checkOdds(bonus: number, dc: number, luck: number, pencil = false) {
  let crit = 0, hit = 0, failure = 0;
  const of = luck ? 400 : 20;
  for (let die = 1; die <= 20; die++) {
    const total = die + bonus;
    const d = degreeOf(die, total, dc);
    const ways = luck ? 2 * (luck > 0 ? die : 21 - die) - 1 : 1;
    if (d >= 3) crit += ways; else if (d === 2 || (pencil && narrowMiss(d, total, dc))) hit += ways;
    else if (d === 0) failure += ways;
  }
  const odds: Preview['odds'] = [crit / of, hit / of, (of - crit - hit) / of];
  return { odds, criticalFailure: failure / of };
}

export function attackOdds(target: Creature, bonus: number, dc: number, luck: number, flat: number, pencil = false): Preview['odds'] {
  const [crit, hit] = odds(bonus, dc, luck, pencil);
  const seen = flatChance(flat);
  const good = (crit + hit) * seen;
  return target.immune.includes('critical-hits') ? [0, good, 1 - good] : [crit * seen, hit * seen, 1 - good];
}

export const luckNote = (luck: number) => (luck ? [luck > 0 ? 'rolls twice' : 'rolls twice, keeps the worse'] : []);

/** What the floor adds when this kind of damage lands on somebody standing in a spill. */
export function aftermath(e: Encounter, target: Creature, types: DamageType[]): Pick<Preview, 'also'> {
  const says = (type: DamageType) => {
    const { spills, caught } = e.stirs(target, type), names = caught.filter((x) => x !== target).map((x) => x.name).join(', ');
    return spills.length ? [`Lights the oil${names ? `, and burns ${names} too` : ' under them'}`] : names ? [`The water carries half of it to ${names}`] : [];
  };
  const also = [...new Set(types)].flatMap(says).join('. ');
  return also ? { also } : {};
}

export function attackPreview(e: Encounter, c: Creature, target: Creature, roll: ReturnType<Encounter['prepareAttackRoll']>,
  bonus: number, ac: { total: number; notes: string[] }, notes: string[], pencil = false) {
  const { luck, check, bypass, spell } = roll;
  const chance = attackOdds(target, bonus, ac.total, luck, check?.dc ?? 0, pencil);
  const compare = e.rules.sureStrike && !roll.sure && !c.used.has('sure-strike') && (c.caster?.spells.includes('sure-strike') || c.caster?.classSpells?.includes('sure-strike'));
  const fortuneNotes = spell ? [luck ? 'Sure Strike · roll twice' : 'Sure Strike cancels misfortune'] : luckNote(luck);
  return {
    kind: 'attack' as const, bonus, dc: ac.total, odds: chance,
    ...(compare && { sureOdds: attackOdds(target, bonus - roll.penalty, ac.total, fortune(c, true), 0, pencil) }),
    notes: [...notes, ...(pencil ? ['Red Pencil corrects a miss by 1 or 2'] : []), ...ac.notes.map(n => 'AC ' + n),
      ...fortuneNotes, ...visibilityNote(e, check), ...(bypass ? [bypass] : [])],
  };
}

export function strikePreview(e: Encounter, c: Creature, attack: Attack, target: Creature, o: StrikeOptions & { path?: Pt[] } = {}): Preview {
  const b = e.attackBonus(c, attack, target, o);
  const ac = e.ac(target, c, attack, o);
  return { title: attack.name, ...attackPreview(e, c, target, b.roll, b.total, ac, b.notes, pencilReady(c)),
    ...e.strikeForecast(c, attack, target, o) };
}

export function strikeDistance(e: Encounter, attack: Attack) {
  if (attack.range) return `, ${attack.range} ft increments up to ${attackLimit(attack, !!e.rules.rangeIncrements)} ft`;
  return attack.reach > 5 ? `, ${attack.reach}-foot reach` : '';
}

export function strikeBlocked(e: Encounter, c: Creature, attack: Attack, target: Creature, at = c.pos): string | null {
  if (target.side === c.side) return 'Friendly';
  if (!alive(target)) return 'Already down';
  const legacyBomb = !e.rules.rangeIncrements && attack.traits.includes('bomb');
  if (!legacyBomb && c.effects.some((x) => x.id === 'pacified' && x.source === target.id)) return 'You can’t bring yourself to attack them';
  if (attack.requiresHold && !holdsTarget(c, target)) return 'Must grab this target first';
  if (attack.melee) return e.inReach(c, target, attack.reach, at) ? null : 'Out of reach';
  if (!e.sees(c, target, at)) return 'No line of sight';
  return e.gap(c, target, at) > attackLimit(attack, !!e.rules.rangeIncrements) ? 'Out of range' : null;
}

export const restores = (formula: string) => `Restores ${formula}, about ${Math.round(averageOf(formula))}`;

function weaponSet(attacks: Attack[], shield?: Creature['shield']) {
  const names = attacks.filter(a => a.hand !== 'body' && !a.id.endsWith(':thrown')).map(a => a.name);
  if (shield) names.push(shield.name);
  if (names.length === 2 && names[0] === names[1]) return `${names[0]} ×2`;
  return names.join(' and ') || 'bare hands';
}

export function filthTargets(e: Encounter, c: Creature) {
  return e.enemies(c).filter(x => e.gap(c, x) <= 20 && (!e.rules.areaCover || e.sees(c, x)));
}

export function actionsFor(e: Encounter, c: Creature): Action[] {
  const out: Action[] = [];
  const t = c.turn;
  const grabbed = condition(c, 'grabbed') > 0, restrained = condition(c, 'restrained') > 0;
  const stuck = grabbed || restrained;
  const prone = condition(c, 'prone') > 0;
  const add = (a: Omit<Action, 'blocked'> & { blocked?: string | null | false }) => {
    let blocked = a.blocked || null;
    if (!blocked && a.cost > t.actions) blocked = `Needs ${a.cost} action${a.cost > 1 ? 's' : ''}`;
    const handsFree = e.rules.gripChecks && !a.manipulate && (a.aura || a.spellshape === 'reach' || a.aim.kind === 'light' || a.spell && !SPELLS[a.spell]!.traits.includes('attack'));
    if (!blocked && restrained && !handsFree && !isEscape(a.id) && a.group !== 'defend' && a.group !== 'hero'
      && !(e.rules.pointBlank && ['point-blank-stance', 'dismiss-stance'].includes(a.id))
      && !['demoralize', 'feint', 'hunt-prey', 'seek'].includes(a.id)) blocked = 'Restrained';
    const grabCheck = !!a.manipulate && grabbed && !restrained && (e.rules.gripChecks || !!a.spell);
    out.push({ ...a, blocked, provokes: !!a.manipulate || !!a.provokes, grabCheck });
  };
  const pick = (creatures: string[] | undefined) => (creatures ?? []).map((id) => e.get(id));
  const one = (x: ActionTarget) => e.get(x.creatures![0]!);
  const flourish = t.flourish && 'One flourish per turn';
  const isPrey = (x: Creature) => x.effects.some((y) => y.id === 'prey' && y.source === c.id);
  const melee = c.attacks.filter((a) => a.melee);
  const main = c.attacks.find((a) => a.hand === 'main' && a.melee), off = c.attacks.find((a) => a.hand === 'off' && a.melee);
  const foeInReach = (reach: number) => (x: Creature) => (x.side === c.side ? 'Friendly' : !alive(x) ? 'Already down' : e.inReach(c, x, reach) ? null : 'Out of reach');

  if (t.followUp) {
    const target = e.get(t.followUp.target);
    const grab = t.followUp.kind === 'grab';
    add({ id: 'follow-up', name: grab ? 'Grab' : 'Knockdown', cost: 1, group: 'strike', aim: { kind: 'none' }, desc: grab ? 'Seize the creature you just hit.' : 'Drag down the creature you just hit.', blocked: !alive(target) && 'Already down',
      run: () => (grab ? grapple(e, c, target) : trip(e, c, target)) });
  }

  const charged = chargedWeapon(c);
  const runes = c.effects.some(f => f.rune && f.weapon && c.attacks.includes(f.weapon));
  const flurryPrey = t.attacks && has(c, 'flurry') && e.enemies(c).find(isPrey);
  for (const a of c.attacks) {
    const map = e.mapPenalty(c, a), empty = needsReload(a, c.loaded);
    const surge = charged && usesWeapon(charged, a);
    const rune = runes ? runeOn(c, a)?.rune : undefined;
    const name = charged || runes ? weaponName(c, a) : a.name;
    const bonus = surge ? '+' + surgeDice(castingLevel(c)) : '';
    const penalty = flurryPrey ? signed(e.mapPenalty(c, a, flurryPrey)) + ' prey · ' + signed(map) : map ? signed(map) : '';
    const state = a.reload && e.rules.reloads ? (empty ? 'Empty' : 'Loaded') : '';
    const badge = empty && state ? state : [penalty, bonus].filter(Boolean).join(' · ') || state;
    add({
      id: `strike:${a.id}`, name: (a.id.endsWith(':thrown') ? `Throw ${name.replace(' (thrown)', '').toLowerCase()}` : name) + (rune ? ' +' + rune : ''),
      cost: 1, group: 'strike', attack: a, ...(rune && { rune }),
      ...(surge && { surge: a }), badge, aim: { kind: 'creature', count: 1, why: (x) => strikeBlocked(e, c, a, x) },
      desc: `${signed(a.bonus + (rune ?? 0))} to hit, ${runicDice(a, rune ?? 0)} ${a.type}${strikeDistance(e, a)}` +
        (a.reload && e.rules.reloads ? '. Spend 1 action to reload after firing.' : '') + (surge ? `. Weapon Surge adds ${bonus} spirit and +1 status to hit.` : ''),
      blocked: empty && 'Not loaded', preview: (x) => strikePreview(e, c, a, x), provokes: !!a.range, run: function* (x) { yield* e.strike(c, a, one(x)); },
    });
    if (empty) {
      const desc = t.actions === 1 ? 'Ready for next turn. The attack penalty resets then.'
        : flurryPrey ? `This turn, the next shot takes ${signed(e.mapPenalty(c, a, flurryPrey))} against prey or ${signed(map)} otherwise.`
        : penalty ? `Your next shot this turn still takes ${penalty} for multiple attacks.`
        : 'Ready another shot. Reloading doesn’t count as an attack.';
      add({
        id: `reload:${a.id}`, name: `Reload ${a.name}`, cost: 1, group: 'strike', aim: { kind: 'none' },
        desc, manipulate: 'reloads', ...(e.rules.reloads && { reload: a }),
        *run() {
          c.loaded[a.id] = true;
          yield { event: { t: 'pose', id: c.id, pose: 'interact' } };
          if (e.rules.reloads) yield e.log(`${c.name} reloads ${a.name}`, 'turn', isHero(c) ? desc : undefined);
        },
      });
    }
  }

  const weapon = isHero(c) && c.attacks.find(a => a.hand === 'main');
  if (weapon) add(watch(e, c, weapon));
  if (has(c, 'light-fingers')) add(lightFingers(e, c));
  if (has(c, 'drive-back')) {
    const strike = out.find(a => a.attack === (weapon || c.attacks[0]) && a.group === 'strike');
    if (strike?.attack) add(driveBack(e, c, strike));
  }

  const own = c.teacher ? SIGNATURES[c.teacher] : c.bond && SIGNATURES[c.id];
  if (own) {
    const aim = own.aim(e, c), aimless = aim.kind !== 'creature';
    add({ id: 'signature', name: own.name, cost: !c.teacher && c.bond === 'devoted' ? 0 : 1, group: 'class', desc: `${own.text} Once a fight.${c.teacher ? ' Learned at camp.' : ''}`, blocked: c.used.has('signature') && 'Used this fight', aim, ...(own.effect ? { effect: (x: Creature) => own.effect!(e, c, x) } : {}),
      run: function* (x) { c.used.add('signature'); yield e.log(`${c.name}: ${own.name}`, 'turn'); yield* own.run(e, c, aimless ? c : one(x)); } });
  }

  // ---- class actions ----
  if (has(c, 'hunt-prey')) add(huntPrey(e, c, isPrey));
  if (has(c, 'reel-in')) add(reelIn(e, c, isPrey));
  if (has(c, 'running-start')) for (const action of courierActions(e, c)) add(action);
  if (has(c, 'sudden-charge')) add({ id: 'sudden-charge', name: 'Sudden Charge', cost: 2, group: 'class', desc: 'Stride up to twice your Speed to a foe and Strike it.', blocked: flourish || (stuck && 'You can’t move') || (prone && 'Stand up first') || (!main && 'Needs a melee weapon'),
    aim: { kind: 'creature', count: 1, why: (x) => (x.side === c.side || !alive(x) ? 'Not a foe' : approach(e, c, x, main?.reach ?? 5, e.speed(c) * 2) ? null : 'Too far') }, route: (x) => approach(e, c, x, main?.reach ?? 5, e.speed(c) * 2)?.path ?? null,
    ...(main ? { preview: (x: Creature) => { const w = approach(e, c, x, main.reach, e.speed(c) * 2)!, was = c.pos; c.pos = w.path.at(-1)!; const p = strikePreview(e, c, main, x, { runUp: w.path.length - 1, path: w.path }); c.pos = was; return p; } } : {}),
    run: function* (x) { t.flourish = true; const target = one(x); const w = approach(e, c, target, main!.reach, e.speed(c) * 2); if (w) yield* e.walk(c, w.path); if (e.inReach(c, target, main!.reach)) yield* e.strike(c, main!, target); } });
  if (has(c, 'vicious-swing') && main) add({ id: 'vicious-swing', name: 'Vicious Swing', cost: 2, group: 'class', attack: main, desc: 'A melee Strike with an extra weapon die. Counts as two attacks.', blocked: flourish, aim: { kind: 'creature', count: 1, why: foeInReach(main.reach) }, preview: (x) => strikePreview(e, c, main, x, { extraDie: true }),
    run: function* (x) { t.flourish = true; yield* e.strike(c, main, one(x), { extraDie: true, countAs: 2, label: 'a vicious swing' }); } });
  if (has(c, 'exacting-strike') && t.attacks > 0) for (const a of melee.filter((m) => m.hand === 'main')) add({ id: 'exacting-strike', name: 'Exacting Strike', cost: 1, group: 'class', attack: a, desc: 'A follow-up Strike. If it misses, your attack penalty doesn’t get worse.', aim: { kind: 'creature', count: 1, why: foeInReach(a.reach) }, preview: (x) => strikePreview(e, c, a, x),
    run: function* (x) { yield* e.strike(c, a, one(x), { keepMapOnMiss: true }); } });
  if (has(c, 'snagging-strike') && main) add({ id: 'snagging-strike', name: 'Snagging Strike', cost: 1, group: 'class', attack: main, desc: 'Strike with a hand free. On a hit the target is off-guard to you until your next turn.', blocked: !c.freeHand && 'Needs a free hand', aim: { kind: 'creature', count: 1, why: foeInReach(5) }, preview: (x) => strikePreview(e, c, main, x),
    run: function* (x) { const target = one(x); const r = yield* e.strike(c, main, target); if (r.degree >= 2 && alive(target)) yield* e.afflict(target, 'off-guard', 1, c, { when: 'start', who: c.id, turns: 1 }); } });
  const bow = c.attacks.find((a) => a.range && a.hand === 'main' && !a.traits.some((x) => x.startsWith('thrown')));
  if (has(c, 'intimidating-strike') && main) add({ id: 'intimidating-strike', name: 'Intimidating Strike', cost: 2, group: 'class', attack: main, desc: 'A melee Strike that frightens whoever it hits, twice as badly on a critical.', aim: { kind: 'creature', count: 1, why: foeInReach(main.reach) }, preview: (x) => strikePreview(e, c, main, x),
    run: function* (x) { const target = one(x), r = yield* e.strike(c, main, target); if (r.degree >= 2 && alive(target)) yield* e.afflict(target, 'frightened', r.degree - 1, c); } });
  if (has(c, 'lunge') && main) { const long = { ...main, reach: main.reach + 5 }; add({ id: 'lunge', name: 'Lunge', cost: 1, group: 'class', attack: long, badge: e.mapPenalty(c, long) ? signed(e.mapPenalty(c, long)) : '', desc: `Strike a foe up to ${long.reach} feet away.`, aim: { kind: 'creature', count: 1, why: foeInReach(long.reach) }, preview: (x) => strikePreview(e, c, long, x),
    run: function* (x) { yield* e.strike(c, long, one(x)); } }); }
  if (has(c, 'swipe') && main) {
    const swipe = !!e.rules.swipe;
    const aim: Aim = {
      kind: 'creature', count: 2, why: swipe ? x => strikeBlocked(e, c, main, x) : foeInReach(main.reach),
      ...(swipe && { pair: (first: Creature, next: Creature) => e.gap(first, next) === 5 ? null : 'Pick a foe beside ' + first.name }),
    };
    const pairs = swipe && !flourish && t.actions >= 2 && adjacentPairs(aim, e.enemies(c)).length > 0;
    add({ id: 'swipe', name: 'Swipe', cost: 2, group: 'class', attack: main, blocked: flourish, aim,
      ...(pairs && { badge: '2 foes' }),
      desc: swipe ? 'Pick one foe or two beside each other within reach. Share one attack and damage roll. Counts as two attacks.' +
        (main.traits.includes('sweep') ? ' Sweep gives +1 to hit.' : '') : 'One swing at up to two foes within reach, both at your current penalty.',
      preview: x => strikePreview(e, c, main, x, { swipe }),
      *run(x) {
        t.flourish = true;
        const foes = pick(x.creatures);
        if (swipe) {
          yield* e.strike(c, main, foes[0]!, { swipe, ...(foes[1] && { second: foes[1] }), countAs: 2, label: 'Swipe' });
        } else {
          const map = e.mapPenalty(c, main);
          for (const target of foes) if (alive(target)) yield* e.strike(c, main, target, { map, label: 'a sweeping swing' });
        }
      },
    });
  }
  if (has(c, 'hunters-aim')) {
    const weapons = e.rules.huntersAim ? c.attacks.filter(rangedWeapon) : bow ? [bow] : [];
    const distinct = weapons.length > 1 && (charged || runes || weapons[0]!.name !== weapons[1]!.name);
    for (const [i, weapon] of weapons.entries()) {
      const shot = hunterShot(e, c, isPrey, weapon);
      if (i) shot.id += ':' + weapon.hand;
      if (needsReload(weapon, c.loaded)) shot.blocked = 'Not loaded';
      if (distinct) {
        const rune = runeOn(c, weapon)?.rune;
        shot.name = 'Aim · ' + weaponName(c, weapon).replace(' (thrown)', '') + (rune ? ' +' + rune : '');
      }
      add(shot);
    }
  }
  const stance = pointBlankAction(e, c);
  if (stance) add(stance);

  const pair = (id: string, name: string, cost: 1 | 2, desc: string, o: { prey?: boolean; flourish?: boolean; opts: (n: number, a: Attack) => StrikeOptions; ranged?: boolean }) => {
    const weapons = o.ranged ? (bow && !bow.reload ? [bow, bow] : null) : main && off ? [main, off] : null;
    add({ id, name, cost, group: 'class', desc, blocked: (o.flourish && flourish) || (!weapons && (o.ranged ? 'Needs a bow' : 'Needs a melee weapon in each hand')),
      aim: { kind: 'creature', count: 1, why: (x) => (o.prey && !isPrey(x) ? 'Hunt it first' : weapons ? (strikeBlocked(e, c, weapons[0]!, x) ?? strikeBlocked(e, c, weapons[1]!, x)) : 'No weapons') },
      provokes: !!o.ranged, ...(weapons ? { attack: weapons[0]!, preview: (x: Creature) => { const [crit, hit] = strikePreview(e, c, weapons[1]!, x, { map: e.mapPenalty(c, weapons[1]!, x, t.attacks + 1), ...o.opts(1, weapons[1]!), followThrough: true }).odds; return { ...strikePreview(e, c, weapons[0]!, x), also: `Then ${weapons[1] === weapons[0] ? 'again' : weapons[1]!.name} at ${Math.round((crit + hit) * 100)}%${pencilReady(c) ? ' if the pencil is still ready' : ''}` }; } } : {}),
      run: function* (x) {
        if (o.flourish) t.flourish = true;
        const target = one(x);
        const hits: { a: Attack; parts: { amount: number; type: Attack['type'] }[]; degree: Degree }[] = [];
        const opts = weapons!.map((a, i) => o.opts(i, a));
        for (const [i, a] of weapons!.entries()) {
          const r = yield* e.strike(c, a, target, { ...opts[i], hold: true });
          if (r.degree >= 2) hits.push({ a, parts: r.parts, degree: r.degree });
        }
        if (hits.length) yield* e.land(c, hits[0]!.a, target, hits.flatMap((h) => h.parts), hits.some((h) => h.degree === 3));
      } });
  };
  if (has(c, 'double-slice')) pair('double-slice', 'Double Slice', 2, 'Strike with both weapons at your current penalty. A second weapon that isn’t agile takes −2.', {
    opts: (n, a) => ({ map: off ? e.mapPenalty(c, a) : 0, ...(n === 1 && !a.traits.includes('agile') ? { bonus: [{ stat: 'attack', type: 'untyped', value: -2, label: 'not agile' } as Mod] } : {}) }) });
  if (has(c, 'twin-feint')) pair('twin-feint', 'Twin Feint', 2, 'Strike with both weapons. The target is off-guard to the second.', { opts: (n, a) => ({ map: e.mapPenalty(c, a, undefined, t.attacks + n), ...(n === 1 ? { offGuard: true } : {}) }) });
  const preyMap = (n: number, a: Attack): StrikeOptions => {
    const prey = e.creatures.find(isPrey);
    return { map: e.mapPenalty(c, a, prey, t.attacks + n) };
  };
  if (has(c, 'twin-takedown')) pair('twin-takedown', 'Twin Takedown', 1, 'Strike your prey once with each weapon.', { prey: true, flourish: true, opts: preyMap });
  if (has(c, 'hunted-shot')) pair('hunted-shot', 'Hunted Shot', 1, 'Shoot your prey twice.', { prey: true, flourish: true, ranged: true, opts: preyMap });

  // ---- movement ----
  const immobile = stuck && 'You’re held in place';
  if (stuck) for (const action of escapeActions(e, c)) add(action);
  const stride = (speed: number, free = false) => add({
    id: free ? 'escape-stride' : 'stride', name: free ? 'Stride 5 ft' : 'Stride', cost: free ? 0 : 1, group: 'move',
    desc: (free ? 'Stride 5 feet now for free after Escape. This can trigger reactions.' : `Move up to ${speed} feet.`) +
      (has(c, 'rescue-lamp') && !c.used.has('rescue-lamp') ? ' ' + MASTERWORKS['rescue-lamp']!.text : ''),
    blocked: immobile || (prone && 'Stand up first'), aim: { kind: 'move', walks: () => e.walks(c, speed) },
    *run(x) {
      const w = e.walks(c, speed).get(key(x.point!));
      if (!w) return;
      const start = c.pos;
      yield* e.walk(c, w.path);
      const patient = lampPatient(e, c, start, c.pos);
      if (patient) {
        c.used.add('rescue-lamp');
        yield* e.heal(patient, LAMP_HEAL, 'Rescue Lamp', c, 'rescue-lamp');
      }
    },
  });
  if (t.immediateMove === 'escape-stride') stride(5, true);
  stride(e.speed(c));
  const scoundrelStep = t.immediateMove === 'step';
  const laces = !scoundrelStep && has(c, 'green-laces') && t.actions > 0 && !t.free.has('green-laces');
  add({ id: 'step', name: 'Step', cost: scoundrelStep || laces ? 0 : 1, group: 'move',
    desc: (scoundrelStep ? 'Scoundrel · Free immediately after Feint. ' : laces ? 'Signal Green Laces · Free this turn. ' : '') + 'Move 5 feet without provoking reactions.',
    blocked: immobile || (prone && 'Stand up first'), aim: { kind: 'move', safe: true, walks: () => e.walks(c, 5) },
    run: function* (x) {
      const w = e.walks(c, 5).get(key(x.point!));
      if (!w) return;
      if (laces) t.free.add('green-laces');
      yield* e.walk(c, w.path, { step: true });
    },
  });
  const stopped = immobile || (prone && 'Stand up first') || null;
  if (has(c, 'cut-through')) add(cutThrough(e, c, stopped));
  if (has(c, 'round-trip')) add(roundTrip(e, c, stopped));
  const trade = c.cookWith && makeRoom(e, c);
  if (trade) add(trade);
  if (has(c, 'out-the-back')) add({
    id: 'out-the-back', name: 'Out the Back', group: 'move', cost: 1, desc: 'Once a fight, move up to 15 feet without provoking reactions.',
    blocked: immobile || (prone && 'Stand up first') || (c.used.has('out-the-back') && 'Used this fight'),
    aim: { kind: 'move', safe: true, walks: () => e.walks(c, 15) },
    run: function* ({ point }) {
      const route = e.walks(c, 15).get(key(point!))!;
      c.used.add('out-the-back');
      yield e.log(`${c.name} slips out the back`, 'turn');
      yield* e.walk(c, route.path, { step: true });
    },
  });
  if (prone) {
    const hop = has(c, 'skipper') && t.actions > 0 && !t.free.has('skipper');
    add({ id: 'stand', name: 'Stand', cost: hop ? 0 : 1, group: 'move', provokes: !hop, blocked: immobile, aim: { kind: 'none' },
      desc: hop ? 'Hopscotch Pin · Stand for free without provoking reactions.' : e.rules.proneMovement ? 'Get up. Foes can react once you’re standing, without the prone AC penalty.' : 'Get up. This provokes reactions.',
      run: function* () {
        if (hop) t.free.add('skipper');
        yield* e.stand(c, hop);
      },
    });
    if (e.rules.proneMovement) add({
      id: 'crawl', name: 'Crawl', cost: 1, group: 'move', blocked: immobile || (e.speed(c) < 10 && 'Needs 10 feet of Speed'),
      desc: 'Move 5 feet and stay prone. This can trigger reactions.',
      aim: { kind: 'move', walks: () => e.walks(c, 5) },
      *run({ point }) {
        const walk = e.walks(c, 5).get(key(point!))!;
        yield* e.walk(c, walk.path, { crawl: true });
      },
    });
  } else if (e.rules.proneMovement && isHero(c)) {
    add({
      id: 'drop-prone', name: 'Drop Prone', cost: 1, group: 'move', provokes: true, aim: { kind: 'none' },
      blocked: immobile || (e.immuneTo(c, 'prone') && 'Can’t go prone'),
      desc: 'Go off-guard and take −2 to attack rolls. ' + (e.rules.coverDuration && takingCover(c)
        ? 'Keep your cover and get +4 AC against ranged attacks.'
        : 'Then use Gear → Take Cover for +4 AC against ranged attacks.'),
      *run() {
        yield* e.afflict(c, 'prone', 1, c);
        yield* e.provoke(c, 'drops prone');
      },
    });
  }
  add({ id: 'tumble', name: 'Tumble Through', cost: 1, group: 'move', desc: 'Acrobatics against Reflex to slip through a foe’s space and out the far side.', blocked: immobile || (prone && 'Stand up first'), aim: { kind: 'creature', count: 1, why: (x) => (x.side === c.side || !alive(x) ? 'Not a foe' : tumblePath(e, c, x) ? null : 'No room behind it') }, route: (x) => tumblePath(e, c, x), effect: (x) => `${Math.round((([crit, hit]) => crit + hit)(odds(c.skills.acrobatics + e.mods(c, 'skill', { skill: 'acrobatics', roll: true }).total, 10 + x.saves.ref + e.mods(x, 'ref').total, fortune(c))) * 100)}% to get past${has(c, 'tumble-behind') ? ', and then it’s off-guard to your next attack' : ''}`, run: (x) => tumble(e, c, one(x)) });

  const rescue = pullClear(e, c);
  if (rescue) add(rescue);

  if (c.heroPoints > 0 && !c.effects.some((x) => x.id === 'inspired')) add({ id: 'hero-point', name: 'Hero Point', cost: 0, group: 'hero', desc: 'Your next attack, save, Seek, or skill check rolls twice and keeps the better one.', aim: { kind: 'none' },
    run: function* () { c.heroPoints--; e.apply(c, { id: 'inspired', name: 'Hero Point', about: 'The next roll is made twice, and the better one counts.', source: c.id, good: true }); yield e.float(c, 'Hero Point', 'crit'); yield e.log(`${c.name} spends a Hero Point on the next roll`, 'turn'); } });

  // ---- skills ----
  const dcOf = (x: Creature, s: 'fort' | 'ref') => 10 + x.saves[s] + e.mods(x, s).total;
  const skillPreview = (skill: Skill, dc: number, extra: Mod[] = [], notes: string[] = []): Preview => {
    const m = e.mods(c, 'skill', { skill, extra, roll: true });
    const bonus = c.skills[skill] + m.total;
    return { title: skill, kind: 'skill', bonus, dc, notes: [...m.used.map((q) => `${signed(q.value)} ${q.label}`), ...notes, ...luckNote(fortune(c))], ...checkOdds(bonus, dc, fortune(c)) };
  };
  const maneuverPreview = (x: Creature, dc: number, notes?: string[]) => skillPreview('athletics', dc, attackPenalty(e, c, x), notes);
  const socialPreview = (skill: 'deception' | 'intimidation', also: string) => (x: Creature): Preview => {
    const { dc, extra } = e.socialCheck(c, x, skill);
    return { ...skillPreview(skill, dc, extra), also };
  };
  const tooBig = (x: Creature) => x.size === 'large' && c.size === 'small' && 'Too big';
  const hold = (trait: string) => c.freeHand || c.attacks.some((a) => a.traits.includes(trait) && a.hand !== 'body') || has(c, 'iron-fists');
  add({ id: 'demoralize', name: 'Demoralize', cost: 1, group: 'skill', desc: 'Intimidation against Will to frighten a foe within 30 feet. Once per foe.',
    aim: { kind: 'creature', count: 1, why: x => e.demoralizeBlocked(c, x) },
    preview: socialPreview('intimidation', 'Frightened 1, or 2 on a critical success.'), run: (x) => e.demoralize(c, one(x)) });
  const feintStep = e.rules.socialChecks && has(c, 'scoundrel') && !stopped && melee.some(a => a.hand !== 'body' && (a.traits.includes('agile') || a.traits.includes('finesse'))) && e.walks(c, 5).size > 1;
  const feintEffect = has(c, 'scoundrel') ? 'Off-guard to your melee attacks through your next turn.' : 'Off-guard to your next melee attack this turn.';
  add({ id: 'feint', name: 'Feint', cost: 1, group: 'skill', desc: 'Deception against Perception. ' + feintEffect + (e.rules.socialChecks ? ' A critical failure leaves you off-guard to their melee attacks.' : ''),
    blocked: !c.trained.includes('deception') && 'Needs Deception',
    aim: { kind: 'creature', count: 1, why: (x) => foeInReach(Math.max(5, ...melee.map((a) => a.reach)))(x) ?? (e.immuneTo(x, 'mental') ? 'Mindless' : null) },
    preview: socialPreview('deception', feintEffect + (feintStep ? ' Free Step afterward.' : '')),
    run: function* (x) {
      yield* feint(e, c, one(x));
      if (feintStep) t.immediateMove = 'step';
    } });
  add({ id: 'trip', name: 'Trip', cost: 1, group: 'skill', desc: 'Athletics against Reflex to knock a foe prone. Counts as an attack.', blocked: !hold('trip') && 'Needs a free hand or a trip weapon', aim: { kind: 'creature', count: 1, why: (x) => foeInReach(c.attacks.some((a) => a.traits.includes('trip')) ? Math.max(...c.attacks.filter((a) => a.traits.includes('trip')).map((a) => a.reach)) : 5)(x) ?? (tooBig(x) || (condition(x, 'prone') ? 'Already prone' : null)) },
    preview: (x) => maneuverPreview(x, dcOf(x, 'ref') + (has(x, 'rock-dwarf') ? 2 : 0)), run: (x) => trip(e, c, one(x), true) });
  const holding = (x: Creature) => x.effects.some(f => f.id === 'grabbed' && f.source === c.id && !f.rope);
  add({ id: 'grapple', name: 'Grapple', cost: 1, group: 'skill', desc: 'Athletics against Fortitude. Hold a foe until the end of your next turn or until you move. Counts as an attack.',
    blocked: !c.freeHand && !e.enemies(c).some(holding) && 'Needs a free hand',
    aim: { kind: 'creature', count: 1, why: x => foeInReach(5)(x) ?? (tooBig(x) || (e.immuneTo(x, 'grabbed') && 'Can’t be grabbed') || (!c.freeHand && !holding(x) && 'Needs a free hand') || null) },
    preview: x => ({ ...maneuverPreview(x, dcOf(x, 'fort')), also: (holding(x) ? 'Failure releases your hold.' : 'A critical success restrains them.') + ' A critical failure knocks you prone.' }),
    run: x => grapple(e, c, one(x), true) });
  add({ id: 'shove', name: 'Shove', cost: 1, group: 'skill', desc: 'Athletics against Fortitude to push a foe 5 feet, or 10 on a critical success. Push it over an edge, into a fire, or onto a live wire if you can. Counts as an attack.', blocked: !hold('shove') && !c.shield && 'Needs a free hand, a shield, or a shove weapon', aim: { kind: 'creature', count: 1, why: (x) => foeInReach(5)(x) ?? (tooBig(x) || null) }, preview: (x) => { const { hazard } = e.shoved(c, x, 5); return maneuverPreview(x, dcOf(x, 'fort') + (has(x, 'rock-dwarf') ? 2 : 0), hazard ? [`Into ${hazard.name}: ${hazard.dice} ${hazard.type}${hazard.flat ? '' : `, unless they make a DC ${hazard.dc} Reflex save`}`] : []); }, run: (x) => shove(e, c, one(x)) });
  if (e.rules.seek && e.enemies(c).some(x => e.hiddenFrom(x, c))) {
    const targets = seekTargets(e, c);
    add({ id: 'seek', name: 'Seek', cost: 1, group: 'skill', aim: { kind: 'seek', targets },
      desc: 'Search a 30-foot cone. Roll Perception once against each hidden foe’s Stealth DC. Only you spot them.',
      blocked: condition(c, 'blinded') ? 'Blinded · unable to see hidden foes' : !targets.length && 'Get within 30 feet with line of sight',
      run: t => seek(e, c, t.point!) });
  }
  add({ id: 'hide', name: 'Hide', cost: 1, group: 'skill', aim: { kind: 'none' },
    desc: e.rules.stealth ? 'Roll Stealth once. Hide from foes you have cover or concealment against. They’re off-guard to your next Strike.'
      : 'Stealth against each foe’s Perception. You need cover or dim light.',
    blocked: e.rules.stealth ? hideBlocked(e, c)
      : !canHide(e, c) && 'Nothing to hide behind',
    run: () => e.rules.stealth ? hide(e, c) : legacyHide(e, c) });
  if (has(c, 'battle-medicine')) for (const tier of ['trained', 'expert'] as const) {
    const expert = tier === 'expert';
    if (expert && (!e.rules.medicine || c.expert !== 'medicine')) continue;
    const { dc, hit, crit } = treatments[tier];
    add({
      id: expert ? 'battle-medicine:expert' : 'battle-medicine', name: expert ? 'Expert Medicine' : 'Battle Medicine', cost: 1, group: 'skill',
      desc: `DC ${dc} Medicine. Heal yourself or an adjacent friend for ${hit} HP, ${crit} on a critical. Critical failure deals 1d8 damage. One attempt per patient per fight.`,
      manipulate: 'tends a wound', blocked: !c.freeHand && 'Needs a free hand',
      aim: { kind: 'creature', count: 1, why: x => x.side !== c.side ? 'Not a friend' : x.dead ? 'Dead' : x.used.has('battle-medicine') ? 'Already treated'
        : x.hp >= x.maxHp ? 'Unhurt' : x === c || e.inReach(c, x, 5) ? null : 'Out of reach' },
      ...(e.rules.medicine ? {
        medicine: tier, badge: `DC ${dc}`, preview: (x: Creature) => medicalPreview(e, x, tier, skillPreview('medicine', dc)),
      } : { effect: () => {
        const [crit, hit] = skillPreview('medicine', dc).odds;
        return `${Math.round((crit + hit) * 100)}% to help. ${restores('2d8')}`;
      } }),
      run: x => battleMedicine(e, c, one(x), tier),
    });
  }

  if (isHero(c) && e.allies(c).some(x => x.dying > 0)) add({
    id: 'first-aid', name: 'First Aid', cost: 2, group: 'skill', manipulate: 'tends a wound',
    desc: 'Use Medicine to stabilize a dying friend beside you. They stay unconscious. A critical failure raises dying by 1.',
    blocked: !c.freeHand && 'Needs a free hand',
    aim: { kind: 'creature', count: 1, why: x => c === x || x.side !== c.side || x.dead || !x.dying ? 'Choose a dying friend' : e.inReach(c, x, 5) ? null : 'Stand beside them' },
    ...(e.rules.medicine && { medicine: 'stabilize' as const }),
    preview: x => e.rules.medicine ? medicalPreview(e, x, 'stabilize', skillPreview('medicine', 5 + recoveryDC(x)))
      : skillPreview('medicine', 5 + recoveryDC(x), [], ['Success stabilizes. Critical failure increases dying.']),
    run: target => e.firstAid(c, one(target)),
  });

  // ---- defending and recovering ----
  for (const action of recoveryActions(e, c)) add(action);
  if (e.rules.sleep && !c.traits.includes('mindless') && e.allies(c).some(sleeping)) add({
    id: 'wake', name: 'Wake Up', cost: 1, group: 'item', manipulate: 'shakes a friend awake',
    desc: 'Shake a sleeping friend beside you awake, even from deep sleep. They stay prone if they fell.',
    blocked: !c.freeHand && 'Needs a free hand',
    aim: { kind: 'creature', count: 1, why: x => x === c || x.side !== c.side || !sleeping(x) ? 'Choose a sleeping friend' : e.inReach(c, x, 5) ? null : 'Stand beside them' },
    effect: x => condition(x, 'prone') ? 'Wakes up prone. Stand costs one action.' : 'Wakes up immediately.',
    run: function* (target) {
      yield { event: { t: 'pose', id: c.id, pose: 'interact' } };
      yield* wake(e, one(target), c);
    },
  });
  if (c.shield) add({ id: 'raise-shield', name: 'Raise Shield', cost: 1, group: 'defend', desc: `+${c.shield.ac} AC until your next turn. If you have cover, only the higher bonus counts.`, blocked: (c.shield.raised && 'Already raised') || (shieldBroken(c.shield) && 'Broken'), aim: { kind: 'none' }, run: function* () { c.shield!.raised = true; yield { event: { t: 'pose', id: c.id, pose: 'block' } }; yield e.log(`${c.name} raises a shield`, 'info'); } });
  if (isHero(c) && c.shield && has(c, 'shield-block') && e.allies(c).length) {
    add({
      id: 'guard-ally', name: 'Guard Ally', group: 'defend', cost: 1,
      desc: `Use your reaction to block up to ${c.shield.hardness} physical strike damage for a friend beside you until your next turn. Your shield takes the rest too.`,
      blocked: (shieldBroken(c.shield) && 'Broken shield') || (!e.canReact(c) && 'No reaction') || (c.effects.some(x => x.id === 'guard-ally') && 'Already guarding'),
      aim: { kind: 'creature', count: 1, why: x => x === c || c.side !== x.side || !alive(x) ? 'Choose a standing friend' : !e.inReach(c, x, 5) ? 'Stand beside them' : null },
      run: function* (target) {
        const ally = one(target);
        e.apply(c, { id: 'guard-ally', source: c.id, note: ally.id, name: `Guarding ${ally.name}`, good: true,
          about: 'While adjacent, you can spend your reaction to block a physical strike against them.', expires: { when: 'start', who: c.id, turns: 1 } });
        yield { event: { t: 'pose', id: c.id, pose: 'block' } };
        yield e.log(`${c.name} guards ${ally.name}`, 'good');
      },
    });
  }
  add(coverAction(e, c));
  if (condition(c, 'sickened')) add(retch(e, c));
  if (isHero(c) && e.goal.kind === 'hold' && e.goal.stairs && e.late.length && !e.enemies(c).length) {
    add({
      id: 'all-clear', name: 'All clear', group: 'item', cost: 2, aim: { kind: 'none' },
      desc: 'Wave Ray and the three passengers up the stairs. End the fight before the next wave arrives.',
      run: function* () {
        e.winner = 'party';
        yield { event: { t: 'pose', id: c.id, pose: 'interact' } };
        yield e.log(c.name + ' gives the all clear. Ray takes the stairs two at a time.', 'good');
      },
    });
  }
  if (isHero(c) && e.goal.kind === 'hold' && e.goal.stopBell) {
    const lost = e.goal.stopBell;
    add({
      id: 'signal-mila', name: 'Signal Mila', group: 'item', cost: 1, aim: { kind: 'none' },
      desc: `Each kite and hound on the track loses ${lost} actions next turn. Later arrivals miss the bell. Once per fight for the whole party.`,
      badge: `Stun ${lost} · Once`,
      blocked: e.signaledMila ? 'Mila has already rung' : !e.enemies(c).length && 'Wait for a track clearer',
      run: function* () {
        const onTrack = e.enemies(c);
        e.signaledMila = true;
        yield { event: { t: 'stop-bell', id: c.id, targets: onTrack.map(x => x.id) } };
        yield e.log(`${c.name} signals Car Thirty. Mila rings once. Each machine on the track loses ${lost} actions.`, 'good');
        for (const machine of onTrack) yield* e.afflict(machine, 'stunned', lost, c);
      },
    });
  }
  const jaw = e.ironJaw;
  if (jaw && isHero(c) && alive(jaw) && !jaw.used.has('short-hinge')) {
    const shock = { type: 'electricity', amount: 5, label: 'Short circuit' } as const;
    add({
      id: 'short-hinge', name: 'Short the hinge', group: 'item', cost: 1, aim: { kind: 'none' },
      desc: 'Short out the Iron Jaw within 15 feet. It loses two actions next turn. The party shares one set of cables.',
      badge: e.soak(jaw, [shock]).total + ' damage · Once',
      blocked: !e.sees(c, jaw) ? 'Get the jaw in sight' : e.gap(c, jaw) > 15 && 'Get within 15 feet',
      run: function* () {
        jaw.used.add('short-hinge');
        yield { event: { t: 'short-hinge', id: c.id, target: jaw.id } };
        yield e.log(c.name + ' clips the cables to the hinge. The insulation melts away.', 'good');
        yield* e.harm(jaw, [shock], c);
        if (alive(jaw)) yield* e.afflict(jaw, 'stunned', 2, c);
      },
    });
  }
  const fork = e.winding.action(e, c);
  if (fork) add(fork);
  if (e.timeCards.waiting) for (const action of e.timeCards.actions(e, c)) add(action);
  const sendBack = e.playback.action(e, c);
  if (sendBack) add(sendBack);
  if (isHero(c) && e.trolley) add(e.trolley.action(e, c));
  if (isHero(c) && e.relay) add(e.relay.action(e, c));
  if (isHero(c) && e.sockQuarter) {
    const withinReach = foeInReach(5);
    add({
      id: 'return-quarter', name: 'Return quarter', group: 'skill', cost: 1,
      aim: { kind: 'creature', count: 1, why: x => withinReach(x) ??
        (x.look.body !== 'washer' ? 'Needs a washer' : x.hp < x.maxHp || condition(x, 'prone') ? null : 'First damage or trip it') },
      desc: 'Stop one washer beside you without breaking it. Damage or trip it first to open the coin slot. The party shares one quarter.',
      effect: () => 'Stops immediately. No damage or drop. Uses the only quarter.',
      run: function* (target) {
        const machine = one(target);
        e.paidWasher = machine.name;
        yield { event: { t: 'pose', id: c.id, pose: 'interact' } };
        machine.dead = true;
        e.checkOver();
        yield e.log(c.name + ' feeds the quarter into ' + machine.name + '. It rolls back to the wall.', 'good');
        yield { event: { t: 'fled', id: machine.id } };
      },
    });
  }
  if (isHero(c) && e.shoal && e.signaled) {
    const waiting = e.waitingRay(c);
    if (waiting) add({
      id: 'call-ray', name: 'Ring ahead', group: 'skill', cost: 1, aim: { kind: 'none' },
      desc: 'Call the next ray to your side now. Save one more action for Free ray or it can shock you this round.',
      blocked: !waiting.spot && 'Make room beside you for a ray',
      run: () => e.callRay(c),
    });
    else add({
      id: 'free-ray', name: 'Free ray', group: 'skill', cost: 1, blocked: null,
      aim: { kind: 'creature', count: 1, why: foeInReach(5) },
      desc: 'Unbuckle a ray beside you and guide it out alive. Fin leads one more out at the end of each round.',
      effect: () => 'Swims free immediately. No roll or damage.',
      run: x => e.freeRay(one(x), c),
    });
  } else if (isHero(c) && e.signals.length && !e.signaled) {
    if (e.tickets) add(e.tickets.action(e, c));
    const lamp = e.nearbySignal(c.pos);
    add({
      id: 'light-signal', name: 'Light signal', group: 'item', cost: 1, aim: { kind: 'none' },
      desc: e.tickets ? 'Feed your ticket to a gold lamp. You get one per round. Light both to stop the tram.'
        : e.belt?.ready ? 'Open the chute to win now.'
        : e.belt && e.signals.some(s => s.lit) ? 'Open the chute and hold out until the belt stops.'
        : e.belt ? 'Start the belt. It moves this round and next. Light both signals to win.'
        : e.shoal ? 'Turn both signals green. Fin guides one ray out each round. Free others beside you under Skills.'
        : 'Turn a gold signal green. It lights 20 feet around it. Light both to win, even with enemies standing.',
      blocked: e.tickets && !e.tickets.ready(e) ? 'Fresh ticket next round' : !lamp && 'Stand on or beside a gold signal',
      run: function* () {
        if (!lamp) return;
        e.tickets?.feed(e);
        lamp.lit = true;
        if (e.signaled && !e.shoal && (!e.belt || e.belt.ready)) e.winner = 'party';
        yield { event: { t: 'pose', id: c.id, pose: 'interact' } };
        if (e.tickets) {
          yield e.float(c, e.signaled ? 'Tram stopped' : 'Ticket accepted', 'good');
          yield e.log(e.signaled ? 'Both signals turn green. The rollers stop.' : 'One signal is green. Fresh ticket next round.', 'good');
          return;
        }
        if (e.belt && !e.winner) {
          yield e.float(c, e.signaled ? 'Both lit' : 'Belt moving', 'good');
          yield e.log(e.signaled ? 'Both lamps are green. Hold out until the belt stops.' : 'The belt starts up. Light the other signal to open the chute.', 'good');
          return;
        }
        if (e.signaled && e.shoal) {
          yield e.float(c, 'Channel open', 'good');
          yield e.log('Both lamps are green. Fin leads one ray out at round end. Use Free ray under Skills beside another.', 'good');
          return;
        }
        yield e.float(c, e.signaled ? 'Line clear' : 'Signal lit', 'good');
        yield e.log(e.signaled ? `${c.name} lights the second signal. The way is clear.` : `${c.name} lights a signal. One to go.`, 'good');
      },
    });
  }
  if (isHero(c) && e.spills.some(s => s.kind === 'oil' && !s.until)) {
    const unlit = new Set(e.spills.flatMap(s => s.kind === 'oil' && !s.until ? [...s.cells] : []));
    const targets = [...unlit].map(unkey).filter(p => distance(c.pos, p) <= 15 && e.grid.sees(c.pos, p));
    add({
      id: 'match', group: 'item', cost: 1, name: 'Toss a match',
      desc: 'Light oil within 15 feet. Connected spills burn for two rounds. Everyone on them takes 1d6 fire damage.',
      blocked: !targets.length && 'Get within 15 feet of unlit oil', aim: { kind: 'oil', targets }, manipulate: 'strikes a match',
      run: function* ({ point }) {
        yield { event: { t: 'pose', id: c.id, pose: 'interact' } };
        yield e.log(`${c.name} tosses a match`, 'info');
        yield* e.ignite([point!]);
      },
    });
  }
  if (isHero(c)) {
    const other = e.creatures.find(x => x.echoOf === c.id && alive(x));
    if (other) add(speakName(e, c, other));
    if (has(c, 'change-places')) add(changePlaces(e, c));
  }
  if (isHero(c) && e.express !== null && !e.switched) {
    const targets = e.switchTargets();
    add({
      id: 'switch-track', name: 'Throw the switch', group: 'item', cost: 2,
      desc: 'Once a fight, from the lit lane, divert the express. Pick the middle of a new lane three rows wide. Friends and foes can both be hit.',
      blocked: !e.inLane(c) ? 'Stand in the lit lane' : !targets.length && 'No other track',
      aim: { kind: 'track', targets },
      run: function* ({ point }) {
        const row = point!.y - 1;
        e.express = row;
        e.switched = true;
        yield { event: { t: 'routed', id: c.id, row } };
        yield e.log(`${c.name} diverts the express. It will still arrive on the driver’s next turn.`, 'turn');
      },
    });
  }
  const driver = isHero(c) && e.retiringDriver;
  if (driver) add({
    id: 'give-card', group: 'item', cost: 2, name: 'Give the card',
    desc: 'Stand next to the Motorman while a train is due. Hand him the retirement card to win without killing him.',
    blocked: e.express === null && 'Wait until he calls a train',
    aim: { kind: 'creature', count: 1, why: x => x !== driver ? 'For the Motorman' : e.inReach(c, x, 5) ? null : 'Stand next to him' },
    effect: () => 'He retires. You win.',
    run: function* () {
      e.express = null;
      e.retired = true;
      e.winner = 'party';
      yield { event: { t: 'pose', id: c.id, pose: 'interact' } };
      yield e.log(`${c.name} hands the Motorman his retirement card. The train stops.`, 'good');
      yield e.float(driver, 'Off duty', 'good');
    },
  });

  if (has(c, 'planetarium')) add(starShow(e, c));
  if (has(c, 'bellows')) add(northWind(e, c));
  if (has(c, 'boxcamera')) add(takePicture(e, c));
  if (has(c, 'theatre')) add(castShadow(e, c));
  if (has(c, 'bandstand')) add(startParade(e, c));
  if (has(c, 'kingfisher')) add(flyKingfisher(e, c));
  if (has(c, 'stormjar')) add(uncorkStorm(e, c));
  if (has(c, 'call-ahead')) add({
    id: 'call-ahead', name: 'Call Ahead', cost: 1, group: 'item',
    desc: 'Once a fight. Save this action for your next turn or give it to an ally on theirs. The radio works through walls.',
    blocked: c.used.has('call-ahead') && 'Used this fight',
    aim: { kind: 'creature', count: 1, why: x => x.side !== c.side || !alive(x) ? 'Choose yourself or a standing ally'
      : x.effects.some(effect => effect.id === 'encore') ? 'Already has an extra action waiting' : null },
    effect: () => '+1 action next turn',
    run: function* (x) {
      const friend = one(x);
      c.used.add('call-ahead');
      yield { event: { t: 'pose', id: c.id, pose: 'interact' } };
      e.apply(friend, { id: 'encore', name: 'Call Ahead', about: 'One extra action next turn.', source: c.id, good: true });
      yield e.log(`${c.name} calls ahead on channel four. ${friend.name} gets an extra action next turn.`, 'good');
      yield e.float(friend, '+1 next turn', 'good');
    },
  });

  if (has(c, 'borrowed-minute')) add({
    id: 'borrowed-minute', name: 'Wind the watch', cost: 0, group: 'item', aim: { kind: 'none' },
    desc: 'Once a fight, with one action left, spend a Hero Point to gain an action.',
    blocked: c.used.has('borrowed-minute') ? 'Used this fight' : !c.heroPoints ? 'No Hero Points' : t.actions !== 1 && 'Wait until you have one action left',
    run: function* () {
      c.used.add('borrowed-minute');
      c.heroPoints--;
      t.actions++;
      yield e.float(c, '+1 action', 'crit');
      yield e.log(`${c.name} winds the watch and spends a Hero Point for one extra action.`, 'turn');
    },
  });

  const spare = e.rules.reloads && c.altAttacks?.find(a => a.reload);
  const load = spare && (needsReload(spare, c.altLoaded) ? 'Empty' : 'Loaded');
  if (c.altAttacks) add({ id: 'swap', name: 'Swap Weapons', cost: 1, group: 'item',
    desc: `Switch to ${weaponSet(c.altAttacks, c.altShield)}.` + (load ? ' ' + load + '.' : ''), badge: load,
    manipulate: 'swaps weapons', aim: { kind: 'none' }, run: function* () {
    e.drop(c, 'guard-ally');
    e.drop(c, 'watch');
    if (swapEndsStance(e, c)) {
      e.drop(c, 'point-blank');
      yield e.log(`${c.name} ends Point Blank Stance`, 'info');
    }
    [c.attacks, c.altAttacks] = [c.altAttacks!, c.attacks];
    if (e.rules.reloads) [c.loaded, c.altLoaded] = [c.altLoaded ?? {}, c.loaded];
    const [shield, alt] = [c.shield, c.altShield];
    if (alt) c.shield = alt; else delete c.shield;
    if (shield) { c.altShield = shield; shield.raised = false; } else delete c.altShield;
    [c.freeHand, c.altFreeHand] = [c.altFreeHand!, c.freeHand];
    yield { event: { t: 'pose', id: c.id, pose: 'interact' } };
    yield e.log(`${c.name} switches weapons`, 'info', spare ? `${spare.name} · ${load}` : undefined);
  } });
  if (has(c, 'open-house')) add({
    id: 'open-house', name: 'Open House', cost: 1, group: 'item', desc: 'Once a fight, shelter yourself or an ally within 30 feet. +2 status to AC and saves until your next turn.',
    blocked: c.used.has('open-house') && 'Used this fight',
    aim: { kind: 'creature', count: 1, why: x => x.side !== c.side || x.dead ? 'Choose a living ally' : e.gap(c, x) > 30 ? 'Out of range' : x !== c && !e.sees(c, x) ? 'No line of sight' : null },
    effect: () => '+2 status to AC and saves until your next turn.',
    run: function* (x) {
      const friend = one(x);
      c.used.add('open-house');
      e.apply(friend, { id: 'open-house', name: 'Open House', source: c.id, good: true,
        mods: [{ stat: ['ac', 'fort', 'ref', 'will'], type: 'status', value: 2, label: 'Open House' }],
        expires: { when: 'start', who: c.id, turns: 1 } });
      yield e.float(friend, 'Open House', 'good');
      yield e.log(`${friend.name} is under the protection of Bell Street`, 'turn');
    },
  });
  if (has(c, 'send-medicine')) add({
    id: 'send-medicine', name: 'Send Medicine', cost: 1, group: 'item',
    desc: 'Once a fight, send a dose through the Blue Mail Tube. Restore 6 HP to yourself or a friend in sight within 30 feet.',
    blocked: c.used.has('send-medicine') && 'Used this fight',
    aim: { kind: 'creature', count: 1, why: x => x.side !== c.side || x.dead ? 'Choose a living ally' :
      x.hp >= x.maxHp ? 'At full health' : e.gap(c, x) > 30 ? 'Out of range' : x !== c && !e.sees(c, x) ? 'No line of sight' : null },
    effect: () => 'Restore 6 HP',
    run: function* (x) {
      c.used.add('send-medicine');
      yield* e.heal(one(x), 6, 'Blue Mail Tube', c, 'mail-tube');
    },
  });
  const cannotEat = (x: Creature) => cannotSwallow(e, x) ? (x === c ? 'Sickened. Retch before eating or drinking.' : x.name + ' is sickened and can’t swallow.') : null;
  if (has(c, 'share-supper')) add({
    id: 'share-supper', name: 'Share Supper', cost: 1, group: 'item', desc: 'Once a fight, heal yourself or a friend beside you for 1d8+5 HP. Does not draw reactions.',
    blocked: c.used.has('share-supper') && 'Already served this fight',
    aim: { kind: 'creature', count: 1, why: x => x.side !== c.side || x.dead ? 'Choose a living ally' : x.hp === x.maxHp ? 'At full health' : e.inReach(c, x, 5) ? cannotEat(x) : 'Out of reach' },
    effect: () => restores('1d8+5'),
    run: function* (x) {
      c.used.add('share-supper');
      yield { event: { t: 'pose', id: c.id, pose: 'interact' } };
      yield* e.heal(one(x), rollDice(e.rng, '1d8+5'), 'Share Supper', c, 'tiffin');
    },
  });
  for (const [id, n] of Object.entries(c.items)) if (n > 0) {
    const item = CONSUMABLES[id]!, bomb = item.bomb;
    const attack = bomb && bombAttack(e, c, item.name, bomb);
    const water = item.heal && has(c, 'glasshouse') && !c.used.has('glasshouse');
    const consume = () => { c.items[id]!--; };
    add({ id: `item:${id}`, name: item.name, cost: 1, group: 'item', badge: `×${n}`, desc: water ? item.desc + ' ' + WATERING : item.desc,
      ...(!bomb && { manipulate: 'reaches for a potion' }),
      ...(!e.rules.gripChecks && { spend: consume }),
      aim: attack ? { kind: 'creature', count: 1, why: (x) => strikeBlocked(e, c, attack, x) }
        : { kind: 'creature', count: 1, why: x => x.side !== c.side || x.dead ? 'Not a friend' : x.hp >= x.maxHp ? 'Unhurt' : x === c || e.inReach(c, x, 5) ? cannotEat(x) : 'Out of reach' },
      ...(bomb && attack ? { bomb, preview: (x: Creature) => bombPreview(e, c, attack, x, bomb) } : {}),
      ...(item.heal ? { effect: () => restores(item.heal!) + (water ? ` · +${BLOOM} HP in 10 feet` : '') } : {}),
      run: function* (x) {
        if (e.rules.gripChecks) consume();
        if (bomb && attack) return yield* throwBomb(e, c, one(x), attack, bomb);
        yield { event: { t: 'pose', id: c.id, pose: 'interact' } };
        yield* e.heal(one(x), rollDice(e.rng, item.heal!), item.name, c);
        if (water) yield* bloom(e, c, one(x));
      } });
    if (attack?.bomb && e.rules.huntersAim && has(c, 'hunters-aim')) {
      add({ ...hunterShot(e, c, isPrey, attack), id: 'hunters-aim:' + id, group: 'item',
        name: 'Aim · ' + item.name, badge: '×' + n, spend: consume });
    }
  }

  if (c.caster) for (const a of spellActions(e, c)) add(a);
  if (has(c, 'filth-wave') && !c.used.has('filth-wave')) {
    const dc = e.dc(c, 'filth-wave').total;
    add({
      id: 'filth-wave', name: 'Filth Wave', cost: 2, group: 'class', aim: { kind: 'emanation', radius: 20 },
      desc: `A 20-foot wave of filth. 1d4 bludgeoning, half on a DC ${dc} Reflex save, and slowed footing.`,
      *run() {
        c.used.add('filth-wave');
        for (const x of filthTargets(e, c)) {
          const d = yield* e.save(x, 'ref', dc, [], undefined, e.center(c));
          if (d < 3) yield* e.harm(x, [{ amount: Math.floor(rollDice(e.rng, '1d4') * [2, 1, 0.5][d]!), type: 'bludgeoning' }], c);
          if (d < 2) e.apply(x, { id: 'filthy', name: 'Filthy', source: c.id, mods: [{ stat: 'speed', type: 'circumstance', value: -5, label: 'filth' }], expires: { when: 'end', who: x.id, turns: 2 } });
        }
      },
    });
  }
  if (has(c, 'fanatical-frenzy') && c.hp < c.maxHp && !c.effects.some((x) => x.id === 'frenzy')) add({ id: 'frenzy', name: 'Fanatical Frenzy', cost: 1, group: 'class', desc: '+1 to hit and +2 damage.', aim: { kind: 'none' }, run: function* () { e.apply(c, { id: 'frenzy', name: 'Frenzy', source: c.id, good: true, mods: [{ stat: 'attack', type: 'status', value: 1, label: 'frenzy' }, { stat: 'damage', type: 'status', value: 2, label: 'frenzy' }] }); yield e.float(c, 'Frenzy!', 'crit'); yield e.log(`${c.name} flies into a frenzy`, 'bad'); } });
  if (has(c, 'fiendish-healing') && c.hp < c.maxHp && !t.free.has('fiendish-healing')) add({ id: 'fiendish-healing', name: 'Fiendish Healing', cost: 1, group: 'class', desc: 'Regain 1d6 HP.', aim: { kind: 'none' }, run: function* () { t.free.add('fiendish-healing'); yield* e.heal(c, rollDice(e.rng, '1d6'), 'Fiendish Healing', c); } });
  if (isHero(c) && e.allies(c).some(isHero)) add(crossfire(e, c));
  return out;
}

export function* runCommand(e: Encounter, c: Creature, command: Command): Flow {
  const action = actionsFor(e, c).find((a) => a.id === command.action);
  if (!action || action.blocked || !aimed(e, c, action, command.target ?? {})) return;
  if (e.rules.spellshape && c.turn.shape && !action.shaped) {
    const name = shapes[c.turn.shape].name;
    delete c.turn.shape;
    yield e.log(`${c.name} loses ${name}`, 'info', `${action.name} doesn’t use it.`);
  }
  delete c.turn.immediateMove;
  c.turn.actions -= action.cost;
  const followUp = c.turn.followUp;
  if (takingCover(c) && breaksCover(e, action)) e.drop(c, 'cover');
  if (e.rules.stealth) {
    if (!action.attack && !action.bomb && action.group !== 'hero' && action.id !== 'hide' && action.id !== 'step') e.reveal(c);
  } else if (!['strike', 'defend', 'hero'].includes(action.group) && !['hide', 'step'].includes(action.id) && !action.spell) e.reveal(c);
  action.spend?.();
  if (!(yield* interrupted(e, c, action))) yield* action.run(command.target ?? {});
  yield* updateHiding(e);
  if (c.turn.followUp === followUp) delete c.turn.followUp;
}

function* interrupted(e: Encounter, c: Creature, action: Action): Flow<boolean> {
  if (!action.manipulate) return false;
  if (yield* e.provoke(c, action.manipulate, true)) return true;
  if (!action.grabCheck) return false;
  const { die } = e.check(0, GRAB_DC);
  const lost = die < GRAB_DC;
  yield e.log(`${c.name} ${lost ? 'can’t use' : 'can use'} ${action.name} while grabbed`, lost ? 'bad' : 'info', `flat check ${die} vs ${GRAB_DC}`);
  if (lost) yield e.float(c, 'Grabbed · action lost', 'bad');
  return lost;
}

/** Why an area can't be put there, or null when it can. */
export function misaimed(e: Encounter, c: Creature, aim: Aim, p: Pt): string | null {
  if (aim.kind === 'light') return lightBlocked(e, c, aim, p);
  if (aim.kind === 'track') return aim.targets.some(t => t.x === p.x && t.y === p.y) ? null : 'Pick a highlighted square away from the lit lane';
  if (aim.kind === 'oil') return aim.targets.some(t => key(p) === key(t)) ? null : 'Pick unlit oil within 15 feet';
  if (aim.kind === 'cone') return key(p) === key(c.pos) ? 'Pick a direction' : null;
  if (aim.kind !== 'burst') return null;
  if (!e.grid.inside(p) || Math.max(Math.abs(p.x - c.pos.x), Math.abs(p.y - c.pos.y)) * 5 > aim.range) return 'Out of range';
  if (e.rules.areaCover && e.grid.at(p)?.sight) return 'Can’t center a burst inside solid terrain';
  return e.grid.sees(c.pos, p) ? null : 'Something’s in the way';
}

export function adjacentPairs(aim: Extract<Aim, { kind: 'creature' }>, foes: Creature[]) {
  const legal = foes.filter(x => !aim.why(x));
  const pairs: [Creature, Creature][] = [];
  for (const [i, first] of legal.entries()) for (const next of legal.slice(i + 1))
    if (!aim.pair?.(first, next)) pairs.push([first, next]);
  return pairs;
}

/** Whether a target is legal. The UI and the AI both go through this. */
export function aimed(e: Encounter, c: Creature, a: Action, t: ActionTarget): boolean {
  switch (a.aim.kind) {
    case 'seek': return !!t.point && seekScan(e, c, t.point).checks.length > 0;
    case 'none': case 'emanation': return true;
    case 'move': return !!t.point && a.aim.walks().has(key(t.point)) && key(t.point) !== key(c.pos);
    case 'creature': {
      const aim = a.aim, ids = t.creatures;
      if (!Array.isArray(ids) || !ids.length || ids.length > aim.count) return false;
      if (ids.length > 1 && a.spell !== 'force-barrage' && new Set(ids).size !== ids.length) return false;
      const first = e.creatures.find(x => x.id === ids[0]);
      if (!first || aim.why(first)) return false;
      return ids.slice(1).every(id => {
        const target = e.creatures.find(x => x.id === id);
        return target && !aim.why(target) && !aim.pair?.(first, target);
      });
    }
    case 'light': case 'track': case 'oil': case 'burst': case 'cone': return !!t.point && misaimed(e, c, a.aim, t.point) === null;
  }
}

/** Finds the cheapest way into reach, going out of its way to flank and to stay clear of reactions. */
export function approach(e: Encounter, c: Creature, target: Creature, reach: number, budget: number): Walk | null {
  if (e.inReach(c, target, reach)) return { cost: 0, path: [c.pos] };
  let best: Walk | null = null, bestScore = Infinity;
  for (const w of e.walks(c, budget).values()) {
    const at = w.path.at(-1)!;
    if (!e.inReach(c, target, reach, at)) continue;
    const was = c.pos;
    c.pos = at;
    const flank = e.flanked(target, c, reach);
    c.pos = was;
    const score = w.cost - (flank && w.cost <= e.speed(c) ? 30 : 0) + e.threats(c, w.path).length * 40;
    if (score < bestScore) { best = w; bestScore = score; }
  }
  return best;
}

/** A map tap favors the weapon the player just charged. Keep the original attack buttons in hotkey order. */
export function quickStrikes(actions: Action[]) {
  return actions.filter(a => a.id.startsWith('strike:')).sort((a, b) =>
    Number(!!b.surge) - Number(!!a.surge) || (b.rune ?? 0) - (a.rune ?? 0));
}

/** A Strike after Striding or safely reloading. Each action is still resolved separately. */
export interface Sortie { strike: Action; legs: Walk[]; reload?: Action; preview: Preview }
export function sortie(e: Encounter, c: Creature, target: Creature): Sortie | null {
  const actions = actionsFor(e, c), strides = c.turn.actions - 1;
  if (strides < 1) return null;
  const reload = actions.find(a => a.reload && !a.blocked), weapon = reload?.reload;
  if (reload && weapon && !strikeBlocked(e, c, weapon, target)) {
    if (reload.grabCheck || e.threats(c).length) return null;
    const strike = actions.find(a => a.attack === weapon && a.id.startsWith('strike:'))!;
    return { strike, legs: [], reload, preview: strikePreview(e, c, weapon, target, { afterReload: true }) };
  }
  if (actions.find(a => a.id === 'stride')?.blocked !== null) return null;
  for (const strike of quickStrikes(actions)) {
    if (strike.blocked || !strike.attack?.melee) continue;
    const to = approach(e, c, target, strike.attack.reach, e.speed(c) * strides)?.path.at(-1), legs = to && e.journey(c, to, strides);
    if (!legs) continue;
    const was = c.pos;
    c.pos = to;
    const legal = strike.aim.kind === 'creature' && strike.aim.why(target) === null, preview = legal ? strikePreview(e, c, strike.attack, target, { runUp: Math.max(...legs.map(l => l.path.length - 1)), path: legs.flatMap(l => l.path) }) : null;
    c.pos = was;
    if (preview) return { strike, legs, preview };
  }
  return null;
}

const attackPenalty = (e: Encounter, c: Creature, target: Creature): Mod[] => {
  const map = e.mapPenalty(c, { traits: [] }, target);
  return map ? [{ stat: 'skill', type: 'untyped', value: map, label: 'multiple attacks' }] : [];
};
const attackMap = (e: Encounter, c: Creature, target: Creature): Mod[] => {
  const penalty = attackPenalty(e, c, target);
  c.turn.attacks++;
  return penalty;
};

function* grapple(e: Encounter, c: Creature, target: Creature, counts = false): Flow {
  const r = yield* e.skillCheck(c, 'athletics', 10 + target.saves.fort + e.mods(target, 'fort').total, counts ? attackMap(e, c, target) : []);
  if (e.rules.escape && r.degree === 1 && has(target, 'unfettered-halfling')) r.degree = 0;
  yield { event: { t: 'maneuver', move: 'grapple', id: c.id, target: target.id, degree: r.degree } };
  yield e.log(`${c.name} grapples ${target.name}: ${DEGREE_NAMES[r.degree]}`, r.degree >= 2 ? 'good' : 'info', r.detail);
  if (r.degree >= 2) {
    const held = r.degree === 3 && (!e.rules.escape || !e.immuneTo(target, 'restrained')) ? 'restrained' : 'grabbed';
    if (e.apply(target, { id: 'grabbed', name: held === 'restrained' ? 'Restrained' : 'Grabbed', source: c.id,
      ...(!e.rules.escape && { note: String(10 + c.skills.athletics) }),
      condition: { id: held, value: 1 }, expires: { when: 'end', who: c.id, turns: 2 } })) yield e.float(target, held, 'bad');
  } else if (e.rules.escape) {
    target.effects = target.effects.filter(f => f.id !== 'grabbed' || f.source !== c.id || f.rope);
    if (r.degree === 0) yield* e.afflict(c, 'prone', 1, target);
  }
}
function* trip(e: Encounter, c: Creature, target: Creature, counts = false): Flow {
  const r = yield* e.skillCheck(c, 'athletics', 10 + target.saves.ref + e.mods(target, 'ref').total + (has(target, 'rock-dwarf') ? 2 : 0), counts ? attackMap(e, c, target) : []);
  yield { event: { t: 'maneuver', move: 'trip', id: c.id, target: target.id, degree: r.degree } };
  yield e.log(`${c.name} trips ${target.name}: ${DEGREE_NAMES[r.degree]}`, r.degree >= 2 ? 'good' : 'info', r.detail);
  if (r.degree >= 2) yield* e.afflict(target, 'prone', 1, target);
  if (r.degree === 3) yield* e.harm(target, [{ amount: rollDice(e.rng, '1d6'), type: 'bludgeoning' }], c);
  if (r.degree === 0) yield* e.afflict(c, 'prone', 1, c);
}
function* shove(e: Encounter, c: Creature, target: Creature): Flow {
  const r = yield* e.skillCheck(c, 'athletics', 10 + target.saves.fort + e.mods(target, 'fort').total + (has(target, 'rock-dwarf') ? 2 : 0), attackMap(e, c, target));
  yield { event: { t: 'maneuver', move: 'shove', id: c.id, target: target.id, degree: r.degree } };
  yield e.log(`${c.name} shoves ${target.name}: ${DEGREE_NAMES[r.degree]}`, r.degree >= 2 ? 'good' : 'info', r.detail);
  if (r.degree >= 2) yield* e.push(c, target, r.degree === 3 ? 10 : 5);
  if (r.degree === 0) yield* e.afflict(c, 'prone', 1, c);
}
function* feint(e: Encounter, c: Creature, target: Creature): Flow {
  const { dc, extra } = e.socialCheck(c, target, 'deception');
  const r = yield* e.skillCheck(c, 'deception', dc, extra);
  yield { event: { t: 'pose', id: c.id, pose: 'taunt' } };
  yield e.log(`${c.name} feints at ${target.name}: ${DEGREE_NAMES[r.degree]}`, r.degree >= 2 ? 'good' : 'info', r.detail);
  if (!e.rules.socialChecks) {
    if (r.degree < 2) return;
    const rank = r.degree + Number(has(c, 'scoundrel'));
    e.apply(target, { id: 'feinted', name: 'Feinted', source: c.id, note: rank === 2 ? 'next' : rank === 3 ? 'you' : 'everyone',
      expires: { when: 'end', who: c.id, turns: rank === 2 ? 1 : 2 } });
    yield e.float(target, 'off-guard', 'bad');
    return;
  }
  if (r.degree === 0) {
    e.apply(c, { id: 'failed-feint', name: 'Failed Feint', source: target.id, expires: { when: 'end', who: c.id, turns: 2 },
      about: `Off-guard to ${target.name}’s melee attacks through your next turn.` });
    yield e.float(c, 'off-guard', 'bad');
  }
  if (r.degree < 2) return;
  const scoundrel = has(c, 'scoundrel'), shared = scoundrel && r.degree === 3;
  const once = !scoundrel && r.degree === 2;
  if (shared) e.drop(target, 'feinted', c.id);
  if (!once || !target.effects.some(x => x.id === 'feinted' && x.source === c.id)) {
    const about = once ? `Off-guard to ${c.name}’s next melee attack this turn.`
      : `Off-guard to ${shared ? 'all' : c.name + '’s'} melee attacks through ${c.name}’s next turn.`;
    e.apply(target, { id: shared ? 'feinted-all' : 'feinted', name: shared ? 'Feinted (all melee)' : 'Feinted', about, source: c.id,
      ...(once && { note: 'next' }), expires: { when: 'end', who: c.id, turns: once ? 1 : 2 } });
  }
  yield e.float(target, 'off-guard', 'bad');
}

export function tumblePath(e: Encounter, c: Creature, target: Creature): Pt[] | null {
  const approachBy = approach(e, c, target, 5, e.speed(c) - 10);
  if (!approachBy) return null;
  const from = approachBy.path.at(-1)!;
  const size = e.space(target);
  let best: Pt | null = null, far = 5;
  for (let y = -1; y <= size; y++) for (let x = -1; x <= size; x++) {
    const p = { x: target.pos.x + x, y: target.pos.y + y };
    if (!e.grid.open(p) || e.occupant(p, c)) continue;
    const d = Math.hypot(p.x - from.x, p.y - from.y) * 5;
    if (d > far) { far = d; best = p; }
  }
  return best && far >= 10 ? [...approachBy.path, best] : null;
}
function* tumble(e: Encounter, c: Creature, target: Creature): Flow {
  const path = tumblePath(e, c, target)!;
  yield* e.walk(c, path.slice(0, -1));
  if (!alive(c)) return;
  const r = yield* e.skillCheck(c, 'acrobatics', 10 + target.saves.ref + e.mods(target, 'ref').total);
  yield e.log(`${c.name} tumbles through ${target.name}: ${DEGREE_NAMES[r.degree]}`, r.degree >= 2 ? 'good' : 'bad', r.detail);
  if (r.degree < 2) { yield* e.provoke(c, 'stumbles'); return; }
  yield* e.walk(c, [c.pos, path.at(-1)!]);
  if (has(c, 'tumble-behind')) e.apply(target, { id: 'tumbled', name: 'Off balance', source: c.id, note: 'next', expires: { when: 'end', who: c.id, turns: 1 } });
}

function canHide(e: Encounter, c: Creature): boolean {
  return e.enemies(c).every((x) => !e.sees(x, c) || e.cover(x, c) >= 2 || (x.vision === 'normal' && !e.isLit(c.pos))) || c.effects.some((x) => x.id === 'cover' && x.note !== 'prone');
}
function* legacyHide(e: Encounter, c: Creature): Flow {
  const fooled: string[] = [];
  const m = e.mods(c, 'skill', { skill: 'stealth' });
  const roll = e.check(c.skills.stealth + m.total, 0);
  for (const x of e.enemies(c)) if (roll.total >= 10 + x.perception) fooled.push(x.id);
  e.drop(c, 'hidden');
  yield e.log(`${c.name} hides from ${fooled.length} of ${e.enemies(c).length} foes`, fooled.length ? 'good' : 'info', roll.detail.replace(/ vs 0$/, ''));
  if (fooled.length) { e.apply(c, { id: 'hidden', name: 'Hidden', source: c.id, note: fooled.join(' '), condition: { id: 'hidden', value: 1 }, good: true }); yield e.float(c, 'hidden', 'good'); }
}
