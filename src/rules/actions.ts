import { averageOf, type DamageType, DEGREE_NAMES, type Degree, type Mod, type Save, SAVE_NAMES, type Skill, rollDice, signed } from './core';
import { type Attack, type Creature, alive, attackLimit, condition, fortune, has, isHero, recoveryDC } from './creature';
import { CONSUMABLES } from './data/gear';
import type { Adjustment, Encounter, Flow, StrikeOptions } from './encounter';
import { type Pt, type Walk, distance, key, unkey } from './grid';
import { MASTERWORKS, bloom, BLOOM, WATERING, starShow, LAMP_HEAL, lampPatient, northWind, narrowMiss, pencilReady, takePicture, castShadow, startParade, flyKingfisher, uncorkStorm } from './masterworks';
import { BELLWIRE, cutThrough, roundTrip } from './field-lessons';
import { courierActions } from './courier';
import { driveBack, lightFingers, reelIn } from './training';
import { changePlaces, makeRoom, speakName } from './reflection';
import { crossfire } from './crossfire';
import { watch } from './watch';
import { pullClear } from './rescue';
import { SIGNATURES } from './signatures';
import { spellActions } from './spellcasting';

export interface ActionTarget { creatures?: string[]; point?: Pt }
export interface Command { action: string; target?: ActionTarget }

export type Aim =
  | { kind: 'none' }
  | { kind: 'move'; safe?: boolean; departureRadius?: number; walks: () => Map<string, Walk> }
  | { kind: 'creature'; count: number; why: (c: Creature) => string | null }
  | { kind: 'track'; targets: Pt[] }
  | { kind: 'oil'; targets: Pt[] }
  | { kind: 'burst'; range: number; radius: number }
  | { kind: 'cone'; length: number }
  | { kind: 'emanation'; radius: number };

export type ActionGroup = 'strike' | 'move' | 'class' | 'cantrip' | 'spell' | 'focus' | 'skill' | 'item' | 'defend' | 'hero';
export interface Action {
  id: string; name: string; cost: 0 | 1 | 2 | 3; group: ActionGroup; aim: Aim; desc: string; blocked: string | null;
  run: (t: ActionTarget) => Flow; preview?: (target: Creature) => Preview; badge?: string; spell?: string; variant?: string; attack?: Attack;
  /** What it does to somebody when there is nothing to roll against them. */
  effect?: (target: Creature) => string;
  /** The ground it covers on the way to somebody. */
  route?: (target: Creature) => Pt[] | null;
  /** Where a friend would be moved by this action. */
  destination?: (target: Creature) => Pt | undefined;
  /** Damage that can reach neighbours even on an ordinary miss. */
  splash?: number;
  /** Drops the user's guard, so foes with Reactive Strike get a swing. */
  provokes?: boolean;
}
/** `damage` is the average from a hit and from a critical, or from a failed save and a critical failure. */
export interface Preview {
  title: string; bonus: number; dc: number; notes: string[];
  kind: 'attack' | 'save'; save?: Save;
  odds: [crit: number, hit: number, miss: number];
  damage?: [number, number]; onSave?: number; adjustments?: Adjustment[];
  /** All damage types of the spell are ineffective, regardless of the roll. */
  immuneToDamage?: boolean;
  /** What else comes with it. */
  also?: string;
}

/** Chance of each outcome on a d20, as fractions: critical success, success, anything worse. `luck` keeps the better of two rolls, or the worse if it's below 0. */
export function odds(bonus: number, dc: number, luck = 0, pencil = false): [number, number, number] {
  let crit = 0, hit = 0;
  const of = luck ? 400 : 20;
  for (let die = 1; die <= 20; die++) {
    const total = die + bonus;
    let d = total >= dc + 10 ? 3 : total >= dc ? 2 : total <= dc - 10 ? 0 : 1;
    if (die === 20) d++; if (die === 1) d--;
    const ways = luck ? 2 * (luck > 0 ? die : 21 - die) - 1 : 1;
    if (d >= 3) crit += ways; else if (d === 2 || (pencil && narrowMiss(d, total, dc))) hit += ways;
  }
  return [crit / of, hit / of, (of - crit - hit) / of];
}

export function attackOdds(target: Creature, bonus: number, dc: number, luck: number, flat: number, pencil = false): Preview['odds'] {
  const [crit, hit] = odds(bonus, dc, luck, pencil);
  const seen = flat ? (21 - flat) / 20 : 1;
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

export function strikePreview(e: Encounter, c: Creature, attack: Attack, target: Creature, o: StrikeOptions = {}): Preview {
  const b = e.attackBonus(c, attack, target, o);
  const ac = e.ac(target, c, attack, o.offGuard);
  const sure = c.effects.some((x) => x.id === 'sure-strike'), luck = fortune(c, sure), flat = sure ? 0 : e.flatDc(c, target);
  const pencil = pencilReady(c);
  return { title: attack.name, kind: 'attack', bonus: b.total, dc: ac.total, notes: [...b.notes, ...(pencil ? ['Red Pencil corrects a miss by 1 or 2'] : []), ...ac.notes.map((n) => `AC ${n}`), ...luckNote(luck), ...(flat ? [`hard to see, so ${(flat - 1) * 5}% go wide`] : [])], ...e.strikeForecast(c, attack, target, o), odds: attackOdds(target, b.total, ac.total, luck, flat, pencil) };
}

export function strikeBlocked(e: Encounter, c: Creature, attack: Attack, target: Creature, at = c.pos): string | null {
  if (target.side === c.side) return 'Friendly';
  if (!alive(target)) return 'Already down';
  if (c.effects.some((x) => x.id === 'pacified' && x.source === target.id)) return 'You can’t bring yourself to attack them';
  if (attack.melee) return e.inReach(c, target, attack.reach, at) ? null : 'Out of reach';
  if (!e.sees(c, target, at)) return 'No line of sight';
  return e.gap(c, target, at) > attackLimit(attack) ? 'Out of range' : null;
}

export const restores = (formula: string) => `Restores ${formula}, about ${Math.round(averageOf(formula))}`;

const RELOADED = (c: Creature, a: Attack) => !a.reload || c.loaded[a.id] !== false;

function weaponSet(attacks: Attack[], shield?: Creature['shield']) {
  const names = attacks.filter(a => a.hand !== 'body' && !a.id.endsWith(':thrown')).map(a => a.name);
  if (shield) names.push(shield.name);
  if (names.length === 2 && names[0] === names[1]) return `${names[0]} ×2`;
  return names.join(' and ') || 'bare hands';
}

export function actionsFor(e: Encounter, c: Creature): Action[] {
  const out: Action[] = [];
  const t = c.turn;
  const stuck = condition(c, 'grabbed') > 0 || condition(c, 'restrained') > 0;
  const prone = condition(c, 'prone') > 0;
  const add = (a: Omit<Action, 'blocked'> & { blocked?: string | null | false }) => {
    let blocked = a.blocked || null;
    if (!blocked && a.cost > t.actions) blocked = `Needs ${a.cost} action${a.cost > 1 ? 's' : ''}`;
    if (!blocked && condition(c, 'restrained') && a.id !== 'escape' && a.group !== 'defend') blocked = 'Restrained';
    out.push({ ...a, blocked });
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

  for (const a of c.attacks) {
    const map = e.mapPenalty(c, a);
    add({
      id: `strike:${a.id}`, name: a.id.endsWith(':thrown') ? `Throw ${a.name.replace(' (thrown)', '').toLowerCase()}` : a.name, cost: 1, group: 'strike', attack: a, badge: map ? signed(map) : '', aim: { kind: 'creature', count: 1, why: (x) => strikeBlocked(e, c, a, x) },
      desc: `${signed(a.bonus)} to hit, ${a.dice} ${a.type}${a.range ? `, range ${a.range} feet` : a.reach > 5 ? ', 10-foot reach' : ''}`,
      blocked: !RELOADED(c, a) && 'Not loaded', preview: (x) => strikePreview(e, c, a, x), provokes: !!a.range, run: function* (x) { yield* e.strike(c, a, one(x)); },
    });
    if (!RELOADED(c, a)) add({ id: `reload:${a.id}`, name: `Reload ${a.name}`, cost: 1, group: 'strike', aim: { kind: 'none' }, desc: 'Ready another shot.', provokes: true, run: function* () { if (yield* e.provoke(c, 'reloads', true)) return; c.loaded[a.id] = true; yield { event: { t: 'pose', id: c.id, pose: 'interact' } }; } });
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
  const wire = has(c, BELLWIRE.id) && !c.used.has(BELLWIRE.id);
  if (has(c, 'hunt-prey')) add({
    id: 'hunt-prey', name: 'Hunt Prey', cost: 1, group: 'class',
    desc: 'Name one foe as your prey. Your edge applies to it until you name another.' + (wire ? ' ' + BELLWIRE.text : ''),
    ...(wire && { effect: () => 'Bellwire · −4 to next Strike. On a miss, prey takes 3d6 sonic.' }),
    aim: { kind: 'creature', count: 1, why: (x) => (x.side === c.side || !alive(x) ? 'Not prey' : isPrey(x) ? 'Already your prey' : e.sees(c, x) ? null : 'No line of sight') },
    run: function* (x) {
      const target = one(x);
      for (const y of e.creatures) e.drop(y, 'prey', c.id);
      e.apply(target, { id: 'prey', name: `${c.name}’s prey`, source: c.id });
      yield { event: { t: 'pose', id: c.id, pose: 'taunt' } };
      yield e.log(`${c.name} marks ${target.name} as prey`, 'turn');
      if (wire) {
        c.used.add(BELLWIRE.id);
        e.apply(target, { id: BELLWIRE.id, name: BELLWIRE.name, source: c.id, about: '−4 to next Strike. Takes 3d6 sonic damage on a miss.' });
        yield e.float(target, 'Bellwire −4', 'bad');
      }
      if (has(c, 'monster-hunter')) {
        const skill: Skill = target.traits.includes('undead') ? 'religion' : target.traits.some((q) => ['humanoid'].includes(q)) ? 'society' : target.traits.includes('animal') ? 'nature' : 'occultism';
        const r = yield* e.skillCheck(c, skill, 14 + Math.max(0, target.level), [], true), weakest = (['fort', 'ref', 'will'] as const).reduce((a, b) => (target.saves[b] < target.saves[a] ? b : a));
        yield e.log(r.degree >= 2 ? `${c.name} knows ${target.name}: ${SAVE_NAMES[weakest]} is its worst save` : `${c.name} can’t place ${target.name}`, r.degree >= 2 ? 'good' : 'info', r.detail);
        if (r.degree >= 2) yield e.float(target, r.degree === 3 ? 'Weakness spotted' : `Weak ${SAVE_NAMES[weakest]}`, 'good');
        if (r.degree === 3) for (const ally of [c, ...e.allies(c)]) e.apply(ally, { id: 'guidance', name: 'Weakness spotted', source: c.id, good: true, mods: [{ stat: 'attack', type: 'circumstance', value: 1, label: 'monster hunter' }] });
      }
    } });
  if (has(c, 'reel-in')) add(reelIn(e, c, isPrey));
  if (has(c, 'running-start')) for (const action of courierActions(e, c)) add(action);
  if (has(c, 'sudden-charge')) add({ id: 'sudden-charge', name: 'Sudden Charge', cost: 2, group: 'class', desc: 'Stride up to twice your Speed to a foe and Strike it.', blocked: flourish || (stuck && 'You can’t move') || (prone && 'Stand up first') || (!main && 'Needs a melee weapon'),
    aim: { kind: 'creature', count: 1, why: (x) => (x.side === c.side || !alive(x) ? 'Not a foe' : approach(e, c, x, main?.reach ?? 5, e.speed(c) * 2) ? null : 'Too far') }, route: (x) => approach(e, c, x, main?.reach ?? 5, e.speed(c) * 2)?.path ?? null,
    ...(main ? { preview: (x: Creature) => { const w = approach(e, c, x, main.reach, e.speed(c) * 2)!, was = c.pos; c.pos = w.path.at(-1)!; const p = strikePreview(e, c, main, x, { runUp: w.path.length - 1 }); c.pos = was; return p; } } : {}),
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
  if (has(c, 'swipe') && main) add({ id: 'swipe', name: 'Swipe', cost: 2, group: 'class', attack: main, desc: 'One swing at up to two foes within reach, both at your current penalty.', blocked: flourish, aim: { kind: 'creature', count: 2, why: foeInReach(main.reach) }, preview: (x) => strikePreview(e, c, main, x),
    run: function* (x) { t.flourish = true; const map = e.mapPenalty(c, main); for (const target of pick(x.creatures)) if (alive(target)) yield* e.strike(c, main, target, { map, label: 'a sweeping swing' }); } });
  if (has(c, 'hunters-aim') && bow) { const aimed: StrikeOptions = { bonus: [{ stat: 'attack', type: 'circumstance', value: 2, label: 'hunter’s aim' }] }; add({ id: 'hunters-aim', name: 'Hunter’s Aim', cost: 2, group: 'class', attack: bow, desc: 'A careful shot at your prey, with +2 to hit.', aim: { kind: 'creature', count: 1, why: (x) => (!isPrey(x) ? 'Hunt it first' : strikeBlocked(e, c, bow, x)) },
    blocked: !RELOADED(c, bow) && 'Not loaded', provokes: true, preview: (x) => strikePreview(e, c, bow, x, aimed), run: function* (x) { yield* e.strike(c, bow, one(x), aimed); } }); }
  if (has(c, 'point-blank-stance') && !c.effects.some((x) => x.id === 'point-blank')) add({ id: 'point-blank-stance', name: 'Point Blank Stance', cost: 1, group: 'class', desc: '+2 damage within your bow’s first range increment. Longbows ignore volley.', blocked: !c.attacks.some((a) => a.range && a.hand !== 'body') && 'Needs a ranged weapon', aim: { kind: 'none' },
    run: function* () { e.apply(c, { id: 'point-blank', name: 'Point Blank Stance', source: c.id, good: true }); yield e.log(`${c.name} settles into a stance`, 'turn'); } });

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
  add({ id: 'stride', name: 'Stride', cost: 1, group: 'move', desc: `Move up to ${e.speed(c)} feet.` +
      (has(c, 'rescue-lamp') && !c.used.has('rescue-lamp') ? ' ' + MASTERWORKS['rescue-lamp']!.text : ''),
    blocked: immobile || (prone && 'Stand up first'), aim: { kind: 'move', walks: () => e.walks(c, e.speed(c)) },
    *run(x) {
      const w = e.walks(c, e.speed(c)).get(key(x.point!));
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
  const freeStep = has(c, 'green-laces') && t.actions > 0 && !t.free.has('green-laces');
  add({ id: 'step', name: 'Step', cost: freeStep ? 0 : 1, group: 'move',
    desc: (freeStep ? 'Signal Green Laces · Free this turn. ' : '') + 'Move 5 feet without provoking reactions.',
    blocked: immobile || (prone && 'Stand up first'), aim: { kind: 'move', safe: true, walks: () => e.walks(c, 5) },
    run: function* (x) {
      const w = e.walks(c, 5).get(key(x.point!));
      if (!w) return;
      if (freeStep) t.free.add('green-laces');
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
      desc: hop ? 'Hopscotch Pin · Stand for free without provoking reactions.' : 'Get up. This provokes reactions.',
      run: function* () {
        if (hop) t.free.add('skipper');
        else yield* e.provoke(c, 'stands up');
        if (alive(c)) { e.drop(c, 'prone'); yield { event: { t: 'revived', id: c.id } }; }
      },
    });
  }
  if (stuck) add({ id: 'escape', name: 'Escape', cost: 1, group: 'move', desc: 'Break free with Athletics or Acrobatics. Counts as an attack.', aim: { kind: 'none' }, run: () => escape(e, c) });
  add({ id: 'tumble', name: 'Tumble Through', cost: 1, group: 'move', desc: 'Acrobatics against Reflex to slip through a foe’s space and out the far side.', blocked: immobile || (prone && 'Stand up first'), aim: { kind: 'creature', count: 1, why: (x) => (x.side === c.side || !alive(x) ? 'Not a foe' : tumblePath(e, c, x) ? null : 'No room behind it') }, route: (x) => tumblePath(e, c, x), effect: (x) => `${Math.round((([crit, hit]) => crit + hit)(odds(c.skills.acrobatics + e.mods(c, 'skill', { skill: 'acrobatics' }).total, 10 + x.saves.ref + e.mods(x, 'ref').total, fortune(c))) * 100)}% to get past${has(c, 'tumble-behind') ? ', and then it’s off-guard to your next attack' : ''}`, run: (x) => tumble(e, c, one(x)) });

  const rescue = pullClear(e, c);
  if (rescue) add(rescue);

  if (c.heroPoints > 0 && !c.effects.some((x) => x.id === 'inspired')) add({ id: 'hero-point', name: 'Hero Point', cost: 0, group: 'hero', desc: 'Your next attack, skill check, or save rolls twice and keeps the better one.', aim: { kind: 'none' },
    run: function* () { c.heroPoints--; e.apply(c, { id: 'inspired', name: 'Hero Point', about: 'The next roll is made twice, and the better one counts.', source: c.id, good: true }); yield e.float(c, 'Hero Point', 'crit'); yield e.log(`${c.name} spends a Hero Point on the next roll`, 'turn'); } });

  // ---- skills ----
  const dcOf = (x: Creature, s: 'fort' | 'ref' | 'will') => 10 + x.saves[s] + e.mods(x, s).total;
  const skillPreview = (skill: Skill, dc: (x: Creature) => number, isAttack = false, also: (x: Creature) => string[] = () => []) => (x: Creature): Preview => {
    const map = isAttack ? e.mapPenalty(c, { traits: [] }, x) : 0;
    const m = e.mods(c, 'skill', { skill, extra: map ? [{ stat: 'skill', type: 'untyped', value: map, label: 'multiple attacks' }] : [] });
    const bonus = c.skills[skill] + m.total;
    return { title: skill, kind: 'attack', bonus, dc: dc(x), notes: [...m.used.map((q) => `${signed(q.value)} ${q.label}`), ...also(x), ...luckNote(fortune(c))], odds: odds(bonus, dc(x), fortune(c)) };
  };
  const tooBig = (x: Creature) => x.size === 'large' && c.size === 'small' && 'Too big';
  const hold = (trait: string) => c.freeHand || c.attacks.some((a) => a.traits.includes(trait) && a.hand !== 'body') || has(c, 'iron-fists');
  add({ id: 'demoralize', name: 'Demoralize', cost: 1, group: 'skill', desc: 'Intimidation against Will to frighten a foe within 30 feet. Once per foe.', aim: { kind: 'creature', count: 1, why: (x) => (x.side === c.side || !alive(x) ? 'Not a foe' : x.used.has(`demoralized:${c.id}`) ? 'Already tried' : e.immuneTo(x, 'frightened') ? 'Can’t be frightened' : e.gap(c, x) > 30 ? 'Out of range' : e.sees(c, x) ? null : 'No line of sight') },
    preview: skillPreview('intimidation', (x) => dcOf(x, 'will')), run: function* (x) { yield* e.demoralize(c, one(x)); } });
  add({ id: 'feint', name: 'Feint', cost: 1, group: 'skill', desc: 'Deception against Perception. The foe is off-guard to your next melee attack this turn.', blocked: !c.trained.includes('deception') && 'Needs Deception', aim: { kind: 'creature', count: 1, why: (x) => foeInReach(Math.max(5, ...melee.map((a) => a.reach)))(x) ?? (e.immuneTo(x, 'mental') ? 'Mindless' : null) }, preview: skillPreview('deception', (x) => 10 + x.perception), run: (x) => feint(e, c, one(x)) });
  add({ id: 'trip', name: 'Trip', cost: 1, group: 'skill', desc: 'Athletics against Reflex to knock a foe prone. Counts as an attack.', blocked: !hold('trip') && 'Needs a free hand or a trip weapon', aim: { kind: 'creature', count: 1, why: (x) => foeInReach(c.attacks.some((a) => a.traits.includes('trip')) ? Math.max(...c.attacks.filter((a) => a.traits.includes('trip')).map((a) => a.reach)) : 5)(x) ?? (tooBig(x) || (condition(x, 'prone') ? 'Already prone' : null)) },
    preview: skillPreview('athletics', (x) => dcOf(x, 'ref') + (has(x, 'rock-dwarf') ? 2 : 0), true), run: (x) => trip(e, c, one(x), true) });
  add({ id: 'grapple', name: 'Grapple', cost: 1, group: 'skill', desc: 'Athletics against Fortitude to hold a foe in place until the end of your next turn. Counts as an attack.', blocked: !c.freeHand && 'Needs a free hand', aim: { kind: 'creature', count: 1, why: (x) => foeInReach(5)(x) ?? (tooBig(x) || null) }, preview: skillPreview('athletics', (x) => dcOf(x, 'fort'), true), run: (x) => grapple(e, c, one(x), true) });
  add({ id: 'shove', name: 'Shove', cost: 1, group: 'skill', desc: 'Athletics against Fortitude to push a foe 5 feet, or 10 on a critical success. Push it over an edge, into a fire, or onto a live wire if you can. Counts as an attack.', blocked: !hold('shove') && !c.shield && 'Needs a free hand, a shield, or a shove weapon', aim: { kind: 'creature', count: 1, why: (x) => foeInReach(5)(x) ?? (tooBig(x) || null) }, preview: skillPreview('athletics', (x) => dcOf(x, 'fort') + (has(x, 'rock-dwarf') ? 2 : 0), true, (x) => { const { hazard } = e.shoved(c, x, 5); return hazard ? [`Into ${hazard.name}: ${hazard.dice} ${hazard.type}${hazard.flat ? '' : `, unless they make a DC ${hazard.dc} Reflex save`}`] : []; }), run: (x) => shove(e, c, one(x)) });
  add({ id: 'hide', name: 'Hide', cost: 1, group: 'skill', desc: 'Stealth against each foe’s Perception. You need cover or dim light.', blocked: !canHide(e, c) && 'Nothing to hide behind', aim: { kind: 'none' }, run: () => hide(e, c) });
  if (has(c, 'battle-medicine')) add({ id: 'battle-medicine', name: 'Battle Medicine', cost: 1, group: 'skill', desc: 'DC 15 Medicine check to restore 2d8 HP to someone adjacent. Once each per encounter.', provokes: true, blocked: !c.freeHand && 'Needs a free hand',
    aim: { kind: 'creature', count: 1, why: (x) => (x.side !== c.side ? 'Not a friend' : x.dead ? 'Dead' : x.used.has('battle-medicine') ? 'Already treated' : x.hp >= x.maxHp ? 'Unhurt' : x === c || e.inReach(c, x, 5) ? null : 'Out of reach') }, effect: () => { const [crit, hit] = odds(c.skills.medicine + e.mods(c, 'skill', { skill: 'medicine' }).total, 15, fortune(c)); return `${Math.round((crit + hit) * 100)}% to help. ${restores('2d8')}`; }, run: (x) => battleMedicine(e, c, one(x)) });

  if (isHero(c) && e.allies(c).some(x => x.dying > 0)) add({
    id: 'first-aid', name: 'First Aid', cost: 2, group: 'skill', provokes: true,
    desc: 'Use Medicine to stabilize a dying friend beside you. They stay unconscious. A critical failure raises dying by 1.',
    blocked: !c.freeHand && 'Needs a free hand',
    aim: { kind: 'creature', count: 1, why: x => c === x || x.side !== c.side || x.dead || !x.dying ? 'Choose a dying friend' : e.inReach(c, x, 5) ? null : 'Stand beside them' },
    preview: skillPreview('medicine', x => 5 + recoveryDC(x), false, () => ['Success stabilizes. Critical failure increases dying.']),
    run: target => e.firstAid(c, one(target)),
  });

  // ---- defending and recovering ----
  if (c.shield) add({ id: 'raise-shield', name: 'Raise Shield', cost: 1, group: 'defend', desc: `+${c.shield.ac} AC until your next turn.`, blocked: (c.shield.raised && 'Already raised') || (c.shield.hp * 2 <= c.shield.maxHp && 'Broken'), aim: { kind: 'none' }, run: function* () { c.shield!.raised = true; yield { event: { t: 'pose', id: c.id, pose: 'block' } }; yield e.log(`${c.name} raises a shield`, 'info'); } });
  if (isHero(c) && c.shield && has(c, 'shield-block') && e.allies(c).length) {
    add({
      id: 'guard-ally', name: 'Guard Ally', group: 'defend', cost: 1,
      desc: `Use your reaction to block up to ${c.shield.hardness} physical strike damage for a friend beside you until your next turn. Your shield takes the rest too.`,
      blocked: (c.shield.hp * 2 <= c.shield.maxHp && 'Broken shield') || (!e.canReact(c) && 'No reaction') || (c.effects.some(x => x.id === 'guard-ally') && 'Already guarding'),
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
  const cover = e.greaterCover ? '+2 AC and Reflex, or +4 across a low obstacle.' : '+2 AC and Reflex.';
  const shelter = cover + ' Lasts until you move or take a non-defensive action.';
  add({
    id: 'take-cover', name: 'Take Cover', cost: 1, group: 'defend', desc: shelter,
    blocked: c.effects.some(x => x.id === 'cover') ? 'Already in cover' : !nearCover(e, c.pos) && 'Nothing to crouch behind',
    aim: { kind: 'none' },
    run: function* () {
      e.apply(c, { id: 'cover', name: 'Taking cover', about: shelter, source: c.id, good: true,
        mods: [{ stat: ['ac', 'ref'], type: 'circumstance', value: 2, label: 'taking cover' }] });
      yield e.log(c.name + ' takes cover. ' + cover, 'info');
    },
  });
  if (condition(c, 'sickened')) add({ id: 'retch', name: 'Retch', cost: 1, group: 'defend', desc: 'Fortitude save to reduce sickened by 1, or 2 on a critical success.', aim: { kind: 'none' }, run: function* () { const d = yield* e.save(c, 'fort', 15, ['sickened']); if (d >= 2) c.effects = c.effects.flatMap((x) => (x.condition?.id !== 'sickened' ? [x] : x.condition.value > d - 1 ? [{ ...x, condition: { ...x.condition, value: x.condition.value - (d - 1) } }] : [])); } });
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
      blocked: !targets.length && 'Get within 15 feet of unlit oil', aim: { kind: 'oil', targets }, provokes: true,
      run: function* ({ point }) {
        if (yield* e.provoke(c, 'strikes a match', true)) return;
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

  if (c.altAttacks) add({ id: 'swap', name: 'Swap Weapons', cost: 1, group: 'item', desc: `Switch to ${weaponSet(c.altAttacks, c.altShield)}.`, provokes: true, aim: { kind: 'none' }, run: function* () {
    if (yield* e.provoke(c, 'swaps weapons', true)) return;
    e.drop(c, 'guard-ally');
    e.drop(c, 'watch');
    [c.attacks, c.altAttacks] = [c.altAttacks!, c.attacks];
    const [shield, alt] = [c.shield, c.altShield];
    if (alt) c.shield = alt; else delete c.shield;
    if (shield) { c.altShield = shield; shield.raised = false; } else delete c.altShield;
    [c.freeHand, c.altFreeHand] = [c.altFreeHand!, c.freeHand];
    yield { event: { t: 'pose', id: c.id, pose: 'interact' } };
    yield e.log(`${c.name} switches weapons`, 'info');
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
  if (has(c, 'share-supper')) add({
    id: 'share-supper', name: 'Share Supper', cost: 1, group: 'item', desc: 'Once a fight, heal yourself or a friend beside you for 1d8+5 HP. Does not draw reactions.',
    blocked: c.used.has('share-supper') && 'Already served this fight',
    aim: { kind: 'creature', count: 1, why: x => x.side !== c.side || x.dead ? 'Choose a living ally' : x.hp === x.maxHp ? 'At full health' : e.inReach(c, x, 5) ? null : 'Out of reach' },
    effect: () => restores('1d8+5'),
    run: function* (x) {
      c.used.add('share-supper');
      yield { event: { t: 'pose', id: c.id, pose: 'interact' } };
      yield* e.heal(one(x), rollDice(e.rng, '1d8+5'), 'Share Supper', c, 'tiffin');
    },
  });
  for (const [id, n] of Object.entries(c.items)) if (n > 0) {
    const item = CONSUMABLES[id]!, bomb = item.bomb;
    const water = item.heal && has(c, 'glasshouse') && !c.used.has('glasshouse');
    add({ id: `item:${id}`, name: item.name, cost: 1, group: 'item', badge: `×${n}`, desc: water ? item.desc + ' ' + WATERING : item.desc, provokes: !bomb,
      aim: bomb ? { kind: 'creature', count: 1, why: (x) => (x.side === c.side || !alive(x) ? 'Not a foe' : e.gap(c, x) > 40 ? 'Out of range' : e.sees(c, x) ? null : 'No line of sight') } : { kind: 'creature', count: 1, why: (x) => (x.side !== c.side || x.dead ? 'Not a friend' : x.hp >= x.maxHp ? 'Unhurt' : x === c || e.inReach(c, x, 5) ? null : 'Out of reach') },
      ...(bomb ? { splash: bomb.splash, preview: (x: Creature) => ({
        ...strikePreview(e, c, bombAttack(c, item.name, bomb.type), x),
        ...bombDamage(e, c, x, bomb), ...aftermath(e, x, [bomb.type]),
      }) } : {}),
      ...(item.heal ? { effect: () => restores(item.heal!) + (water ? ` · +${BLOOM} HP in 10 feet` : '') } : {}),
      run: function* (x) {
        c.items[id]!--;
        if (bomb) return yield* throwBomb(e, c, one(x), item.name, bomb);
        if (yield* e.provoke(c, 'reaches for a potion', true)) return;
        yield { event: { t: 'pose', id: c.id, pose: 'interact' } };
        yield* e.heal(one(x), rollDice(e.rng, item.heal!), item.name, c);
        if (water) yield* bloom(e, c, one(x));
      } });
  }

  if (c.caster) for (const a of spellActions(e, c, pick)) add(a);
  if (has(c, 'filth-wave') && !c.used.has('filth-wave')) add({ id: 'filth-wave', name: 'Filth Wave', cost: 2, group: 'class', desc: 'A 20-foot wave of filth. 1d4 bludgeoning, half on a DC 17 Reflex save, and slowed footing.', aim: { kind: 'emanation', radius: 20 }, run: function* () {
    c.used.add('filth-wave');
    for (const x of e.enemies(c).filter((q) => e.gap(c, q) <= 20)) { const d = yield* e.save(x, 'ref', 17, []); if (d < 3) yield* e.harm(x, [{ amount: Math.floor(rollDice(e.rng, '1d4') * [2, 1, 0.5][d]!), type: 'bludgeoning' }], c); if (d < 2) e.apply(x, { id: 'filthy', name: 'Filthy', source: c.id, mods: [{ stat: 'speed', type: 'circumstance', value: -5, label: 'filth' }], expires: { when: 'end', who: x.id, turns: 2 } }); }
  } });
  if (has(c, 'fanatical-frenzy') && c.hp < c.maxHp && !c.effects.some((x) => x.id === 'frenzy')) add({ id: 'frenzy', name: 'Fanatical Frenzy', cost: 1, group: 'class', desc: '+1 to hit and +2 damage.', aim: { kind: 'none' }, run: function* () { e.apply(c, { id: 'frenzy', name: 'Frenzy', source: c.id, good: true, mods: [{ stat: 'attack', type: 'status', value: 1, label: 'frenzy' }, { stat: 'damage', type: 'status', value: 2, label: 'frenzy' }] }); yield e.float(c, 'Frenzy!', 'crit'); yield e.log(`${c.name} flies into a frenzy`, 'bad'); } });
  if (has(c, 'fiendish-healing') && c.hp < c.maxHp && !t.free.has('fiendish-healing')) add({ id: 'fiendish-healing', name: 'Fiendish Healing', cost: 1, group: 'class', desc: 'Regain 1d6 HP.', aim: { kind: 'none' }, run: function* () { t.free.add('fiendish-healing'); yield* e.heal(c, rollDice(e.rng, '1d6'), 'Fiendish Healing', c); } });
  if (isHero(c) && e.allies(c).some(isHero)) add(crossfire(e, c));
  return out;
}

export function* runCommand(e: Encounter, c: Creature, command: Command): Flow {
  const action = actionsFor(e, c).find((a) => a.id === command.action);
  if (!action || action.blocked || !aimed(e, c, action, command.target ?? {})) return;
  c.turn.actions -= action.cost;
  const followUp = c.turn.followUp;
  if (action.group !== 'defend') e.drop(c, 'cover');
  if (!['strike', 'defend', 'hero'].includes(action.group) && !['hide', 'step'].includes(action.id) && !action.spell) e.reveal(c);
  yield* action.run(command.target ?? {});
  if (c.turn.followUp === followUp) delete c.turn.followUp;
}

/** Why an area can't be put there, or null when it can. */
export function misaimed(e: Encounter, c: Creature, aim: Aim, p: Pt): string | null {
  if (aim.kind === 'track') return aim.targets.some(t => t.x === p.x && t.y === p.y) ? null : 'Pick a highlighted square away from the lit lane';
  if (aim.kind === 'oil') return aim.targets.some(t => key(p) === key(t)) ? null : 'Pick unlit oil within 15 feet';
  if (aim.kind === 'cone') return key(p) === key(c.pos) ? 'Pick a direction' : null;
  if (aim.kind !== 'burst') return null;
  if (!e.grid.inside(p) || Math.max(Math.abs(p.x - c.pos.x), Math.abs(p.y - c.pos.y)) * 5 > aim.range) return 'Out of range';
  return e.grid.sees(c.pos, p) ? null : 'Something’s in the way';
}

/** Whether a target is legal. The UI and the AI both go through this. */
export function aimed(e: Encounter, c: Creature, a: Action, t: ActionTarget): boolean {
  switch (a.aim.kind) {
    case 'none': case 'emanation': return true;
    case 'move': return !!t.point && a.aim.walks().has(key(t.point)) && key(t.point) !== key(c.pos);
    case 'creature': {
      const aim = a.aim, ids = t.creatures;
      if (!Array.isArray(ids) || !ids.length || ids.length > aim.count) return false;
      if (ids.length > 1 && a.spell !== 'force-barrage' && new Set(ids).size !== ids.length) return false;
      return ids.every(id => {
        const target = e.creatures.find(x => x.id === id);
        return target && aim.why(target) === null;
      });
    }
    case 'track': case 'oil': case 'burst': case 'cone': return !!t.point && misaimed(e, c, a.aim, t.point) === null;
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

/** A Strike that takes a walk first: the Strides to get there, and the odds from where they end. */
export interface Sortie { strike: Action; legs: Walk[]; preview: Preview }
export function sortie(e: Encounter, c: Creature, target: Creature): Sortie | null {
  const actions = actionsFor(e, c), strides = c.turn.actions - 1;
  if (strides < 1 || actions.find((a) => a.id === 'stride')?.blocked !== null) return null;
  for (const strike of actions) {
    if (!strike.id.startsWith('strike:') || strike.blocked || !strike.attack?.melee) continue;
    const to = approach(e, c, target, strike.attack.reach, e.speed(c) * strides)?.path.at(-1), legs = to && e.journey(c, to, strides);
    if (!legs) continue;
    const was = c.pos;
    c.pos = to;
    const legal = strike.aim.kind === 'creature' && strike.aim.why(target) === null, preview = legal ? strikePreview(e, c, strike.attack, target, { runUp: Math.max(...legs.map(l => l.path.length - 1)) }) : null;
    c.pos = was;
    if (preview) return { strike, legs, preview };
  }
  return null;
}

const attackMap = (e: Encounter, c: Creature, target: Creature | undefined): Mod[] => {
  const map = e.mapPenalty(c, { traits: [] }, target);
  c.turn.attacks++;
  return map ? [{ stat: 'skill', type: 'untyped', value: map, label: 'multiple attacks' }] : [];
};

function* grapple(e: Encounter, c: Creature, target: Creature, counts = false): Flow {
  const r = yield* e.skillCheck(c, 'athletics', 10 + target.saves.fort + e.mods(target, 'fort').total, counts ? attackMap(e, c, target) : []);
  yield { event: { t: 'maneuver', move: 'grapple', id: c.id, target: target.id, degree: r.degree } };
  yield e.log(`${c.name} grapples ${target.name}: ${DEGREE_NAMES[r.degree]}`, r.degree >= 2 ? 'good' : 'info', r.detail);
  if (r.degree >= 2) {
    e.apply(target, { id: 'grabbed', name: r.degree === 3 ? 'Restrained' : 'Grabbed', source: c.id, note: String(10 + c.skills.athletics), condition: { id: r.degree === 3 ? 'restrained' : 'grabbed', value: 1 }, expires: { when: 'end', who: c.id, turns: 2 } });
    yield e.float(target, r.degree === 3 ? 'restrained' : 'grabbed', 'bad');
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
function* escape(e: Encounter, c: Creature): Flow {
  const hold = c.effects.find((x) => x.id === 'grabbed')!;
  const skill: Skill = c.skills.athletics >= c.skills.acrobatics ? 'athletics' : 'acrobatics';
  const r = yield* e.skillCheck(c, skill, +(hold.note ?? 15), attackMap(e, c, undefined));
  if (r.degree === 2 && has(c, 'unfettered-halfling')) r.degree = 3;
  yield e.log(`${c.name} tries to break free: ${DEGREE_NAMES[r.degree]}`, r.degree >= 2 ? 'good' : 'bad', r.detail);
  if (r.degree < 2) return;
  e.drop(c, 'grabbed');
  if (r.degree === 3) { const from = e.get(hold.source); const w = [...e.walks(c, 5).values()].sort((p, q) => e.gap(c, from, q.path.at(-1)!) - e.gap(c, from, p.path.at(-1)!))[0]; if (w) yield* e.walk(c, w.path, { step: true }); }
}
function* feint(e: Encounter, c: Creature, target: Creature): Flow {
  const outwit: Mod[] = has(c, 'outwit') && target.effects.some((x) => x.id === 'prey' && x.source === c.id) ? [{ stat: 'skill', type: 'circumstance', value: 2, label: 'outwit' }] : [];
  const r = yield* e.skillCheck(c, 'deception', 10 + target.perception + e.mods(target, 'perception').total, outwit);
  yield { event: { t: 'pose', id: c.id, pose: 'taunt' } };
  yield e.log(`${c.name} feints at ${target.name}: ${DEGREE_NAMES[r.degree]}`, r.degree >= 2 ? 'good' : 'info', r.detail);
  if (r.degree < 2) return;
  const rank = r.degree + (has(c, 'scoundrel') ? 1 : 0);
  e.apply(target, { id: 'feinted', name: 'Feinted', source: c.id, note: rank === 2 ? 'next' : rank === 3 ? 'you' : 'everyone', expires: { when: 'end', who: c.id, turns: rank === 2 ? 1 : 2 } });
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

const neighbors = (p: Pt) => [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((x) => ({ x: p.x + x, y: p.y + y }))).filter((q) => q.x !== p.x || q.y !== p.y);
export const nearCover = (e: Encounter, at: Pt) => neighbors(at).some((p) => { const cell = e.grid.at(p); return !!cell && (cell.cover || cell.sight); });
function canHide(e: Encounter, c: Creature): boolean {
  return e.enemies(c).every((x) => !e.sees(x, c) || e.cover(x, c) >= 2 || (x.vision === 'normal' && !e.isLit(c.pos))) || c.effects.some((x) => x.id === 'cover');
}
function* hide(e: Encounter, c: Creature): Flow {
  const fooled: string[] = [];
  const m = e.mods(c, 'skill', { skill: 'stealth' });
  const roll = e.check(c.skills.stealth + m.total, 0);
  for (const x of e.enemies(c)) if (roll.total >= 10 + x.perception) fooled.push(x.id);
  e.drop(c, 'hidden');
  yield e.log(`${c.name} hides from ${fooled.length} of ${e.enemies(c).length} foes`, fooled.length ? 'good' : 'info', roll.detail.replace(/ vs 0$/, ''));
  if (fooled.length) { e.apply(c, { id: 'hidden', name: 'Hidden', source: c.id, note: fooled.join(' '), condition: { id: 'hidden', value: 1 }, good: true }); yield e.float(c, 'hidden', 'good'); }
}
function* battleMedicine(e: Encounter, c: Creature, target: Creature): Flow {
  if (yield* e.provoke(c, 'tends a wound', true)) return;
  yield { event: { t: 'pose', id: c.id, pose: 'interact' } };
  const r = yield* e.skillCheck(c, 'medicine', 15);
  target.used.add('battle-medicine');
  yield e.log(`${c.name} ${target === c ? 'tends to their own wounds' : `patches up ${target.name}`}: ${DEGREE_NAMES[r.degree]}`, r.degree >= 2 ? 'good' : 'bad', r.detail);
  if (r.degree >= 2) yield* e.heal(target, rollDice(e.rng, r.degree === 3 ? '4d8' : '2d8'), 'Battle Medicine', c);
  else if (r.degree === 0) yield* e.harm(target, [{ amount: rollDice(e.rng, '1d8'), type: 'slashing' }], c);
}
type Bomb = NonNullable<(typeof CONSUMABLES)[string]['bomb']>;
const zeal = (c: Creature, b: Bomb) => has(c, 'burn-it') && b.type === 'fire' ? 1 : 0;
function bombDamage(e: Encounter, c: Creature, target: Creature, b: Bomb): Pick<Preview, 'damage' | 'adjustments'> {
  const of = (n: number) => e.soak(target, [{ amount: (averageOf(b.dice) + zeal(c, b)) * n + b.splash, type: b.type }]);
  const hit = of(1);
  return { damage: [hit.total, target.immune.includes('critical-hits') ? hit.total : of(2).total], adjustments: hit.adjustments };
}
const bombAttack = (c: Creature, name: string, type: DamageType): Attack => ({ id: 'bomb', name, bonus: c.bombBonus, dice: '1', type, traits: ['bomb'], melee: false, reach: 5, range: 20, ability: 'dex', hand: 'main', model: 'bomb' });
export function splashTargets(e: Encounter, target: Creature) {
  return e.creatures.filter((q) => q !== target && alive(q) && e.gap(q, target) <= 5);
}
function* throwBomb(e: Encounter, c: Creature, target: Creature, name: string, bomb: Bomb): Flow {
  const attack = bombAttack(c, name, bomb.type);
  const r = yield* e.strike(c, attack, target, { hold: true });
  const bonus = zeal(c, bomb);
  if (r.degree >= 2) {
    if (yield* e.intercept(c, attack, target)) return;
    const crit = r.degree === 3;
    if (!target.immune.includes(bomb.type)) target.persistent[bomb.type] = bonus ? String(+bomb.persistent + bonus) : bomb.persistent;
    yield* e.harm(target, [{ amount: (rollDice(e.rng, bomb.dice) + bonus) * (crit ? 2 : 1) + bomb.splash, type: bomb.type }], c, { crit });
  } else if (r.degree === 1) yield* e.harm(target, [{ amount: bomb.splash, type: bomb.type, label: 'splash' }], c);
  if (r.degree >= 1) for (const x of splashTargets(e, target)) yield* e.harm(x, [{ amount: bomb.splash, type: bomb.type, label: 'splash' }], c);
}

