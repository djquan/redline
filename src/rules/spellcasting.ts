import { castingLevel, heightenedDice, spellRank } from './progression';
import { enchantWeapon, heldWeapon, runeOn, runicForms, runicPower, runicPreview, surgeForms, surgeText } from './weapon-spells';
import { shieldHardness } from './shield';
import { fireRayPower, lightGround } from './fire-ray';
import { fireForce, forceBoltDice, forceDamage, legacyShard, shardLabel, shardsPerAction } from './barrage';
import { type Channel, channelBlocked, channelEffect, channelPower, channelTargets, isChannel } from './channel';
import { sicken } from './sickness';
import { auraTargets, startAura, sustain } from './auras';
import { castSleep } from './sleep';
import { lightActions } from './light';
import { visibilityCheck, visibilityNote } from './stealth';
import { type DamageType, DEGREE_NAMES, type Degree, averageOf, boosted, clampDegree, degreeOf, flatChance, rollDice, signed } from './core';
import type { Action, ActionTarget, Aim, Preview } from './actions';
import { aftermath, attackPreview, luckNote, misaimed, restores } from './actions';
import { type Creature, type Expiry, alive, condition, fortune, has, isHero, isUndead } from './creature';
import { RETURN_HP, SPELLS, WARD, spellText, type Spell, type SpellForm } from './data/spells';
import type { DamagePart, Encounter, Flow } from './encounter';
import { type Pt, type Walk, burst, cone, distance, key } from './grid';
import { shapeAction, shapedSize, shapedTarget, shapedText, shapes } from './spellshape';

const RESIST_DEGREE = [2, 1, 0.5, 0] as const;
const free = (c: Creature) => c.traits.length > 0 && c.side === 'foe';

/** How many castings are left, or null when it's free to cast. */
export function castingsLeft(c: Creature, spell: Spell): number | null {
  const s = c.caster!;
  if (spell.once) return c.used.has(spell.id) ? 0 : 1;
  if (spell.rank === 0) return null;
  if (spell.focus) return s.focus;
  if (free(c)) return s.spent.includes(spell.id) ? 0 : 1;
  const font = s.font?.spell === spell.id ? s.font.left : 0;
  if (s.kind === 'spontaneous') return s.slots;
  return s.spells.filter((x) => x === spell.id).length - s.spent.filter((x) => x === spell.id).length + font;
}

function spendSpell(c: Creature, spell: Spell) {
  delete c.turn.shape;
  const s = c.caster!;
  if (spell.once) { c.used.add(spell.id); return; }
  if (spell.rank === 0) return;
  if (spell.focus) { s.focus--; return; }
  if (has(c, 'overflow') && !c.used.has('overflow')) { c.used.add('overflow'); return; }
  if (s.font?.spell === spell.id && s.font.left > 0) { s.font.left--; return; }
  if (s.kind === 'spontaneous' && !free(c)) { s.slots--; return; }
  s.spent.push(spell.id);
}

/** The squares an area covers, clipped by walls. */
export function areaCells(e: Encounter, c: Creature, aim: Aim, point: Pt | undefined): Pt[] {
  let cells: Pt[] = [], from = c.pos;
  if (aim.kind === 'burst' && point) { from = point; cells = burst(point, aim.radius); }
  if (aim.kind === 'move' && aim.departureRadius) cells = burst(c.pos, aim.departureRadius);
  if (aim.kind === 'cone' && point) cells = cone(c.pos, point, aim.length);
  if (aim.kind === 'emanation') cells = burst(c.pos, aim.radius === 5 ? 7.5 : aim.radius);
  return cells.filter((p) => e.grid.inside(p) && !e.grid.at(p)!.sight && e.grid.sees(from, p));
}

/** Everywhere an area spell could land from here. */
export function areaReach(e: Encounter, c: Creature, aim: Aim): Pt[] {
  const n = aim.kind === 'burst' ? aim.range / 5 : aim.kind === 'cone' ? 1 : 0, span = Array.from({ length: 2 * n + 1 }, (_, i) => i - n);
  const points = span.flatMap((dy) => span.map((dx) => ({ x: c.pos.x + dx, y: c.pos.y + dy }))).filter((p) => misaimed(e, c, aim, p) === null);
  return aim.kind === 'cone' ? [...new Map(points.flatMap((p) => areaCells(e, c, aim, p)).map((p) => [key(p), p])).values()] : points;
}

function areaTargets(e: Encounter, c: Creature, spell: Spell, inside: Set<string>, includeDown = false) {
  const catchesCaster = e.rules.sleep && spell.id === 'sleep';
  return e.creatures.filter(x => (includeDown ? !x.dead : alive(x)) && (x !== c || catchesCaster) && e.cells(x).some(p => inside.has(key(p))));
}

/** Who an area spell would touch. Auras that only bother foes leave friends out. */
export function caughtIn(e: Encounter, c: Creature, spell: Spell, aim: Aim, cells: Pt[]): { foes: Creature[]; friends: Creature[] } {
  if (e.rules.auras && aim.kind === 'emanation' && (spell.id === 'bless' || spell.id === 'bane')) {
    const members = auraTargets(e, c, spell.id, aim.radius);
    return spell.id === 'bless' ? { friends: members, foes: [] } : { friends: [], foes: members };
  }
  if (e.rules.channels && isChannel(spell.id)) {
    const targets = channelTargets(e, c, spell.id, cells);
    return { foes: targets.filter(x => x.side !== c.side), friends: targets.filter(x => x.side === c.side) };
  }
  const hit = areaTargets(e, c, spell, new Set(cells.map(key)), spell.beneficial);
  if (spell.id === 'dawn-bell') return {
    friends: [c, ...hit.filter(x => x.side === c.side)],
    foes: hit.filter(x => x.side !== c.side && alive(x) && isUndead(x)),
  };
  const spares = spell.id === 'fold-the-map' || spell.id === 'whistle-stop' || (aim.kind === 'emanation' && !spell.damage && !spell.beneficial) || (spell.id === 'gravity-well' && has(c, 'still-point'));
  return { foes: hit.filter((x) => alive(x) && x.side !== c.side), friends: spares ? [] : [...(spell.beneficial ? [c] : []), ...hit.filter((x) => x.side === c.side)] };
}

function castingChoice(spell: Spell, form: SpellForm, aim: Aim): string {
  if (form.label) return form.label;
  const t = form.target;
  if (t.kind === 'emanation') return 'All';
  if (t.kind === 'burst') return 'Burst';
  if (t.kind === 'creature') {
    if (spell.id === 'force-barrage' && aim.kind === 'creature') return shardLabel(aim.count);
    if (spell.id === 'infuse-vitality') return form.actions === 1 ? '1 ally' : form.actions + ' allies';
    if (spell.id === 'concordant-choir') return '1 foe';
    return t.range === 5 ? 'Touch' : t.range + ' ft';
  }
  return spell.name;
}

export function spellActions(e: Encounter, c: Creature, shape = c.turn.shape): Action[] {
  const s = c.caster!;
  const ids = [...new Set([...(s.classSpells ?? []), ...s.cantrips, ...(s.font ? [s.font.spell] : []), ...s.spells, ...s.focusSpells])];
  const out: Action[] = [];
  const shaping = (['reach', 'widen'] as const).filter(kind => has(c, shapes[kind].feat));
  const ready = { reach: new Set<string>(), widen: new Set<string>() };
  for (const id of ids) {
    const spell = SPELLS[id]!;
    const left = castingsLeft(c, spell);
    const surge = e.rules.weaponSurge && id === 'weapon-surge';
    const forms = surge ? surgeForms(c, spell.forms[0]!)
      : e.rules.runicWeapon && id === 'runic-weapon' ? runicForms(e, c, spell.forms[0]!) : spell.forms;
    for (const [i, base] of forms.entries()) {
      const target = shape ? shapedTarget(spell, base.target, shape, !!e.rules.spellshape) : base.target;
      const form = target === base.target ? base : { ...base, target };
      const immune = (surge && !form.weapon && 'Wield a weapon first') || (spell.id === 'shield' && c.used.has('shield-spell') && 'Spent for this encounter') || (spell.id === 'sure-strike' && c.used.has('sure-strike') && 'Once per encounter') ||
        (spell.id === 'hand-of-the-apprentice' && !c.attacks.some((a) => a.melee && a.hand === 'main') && 'Needs a melee weapon') || (spell.id === 'mystic-armor' && c.effects.some((x) => x.id === 'mystic-armor') && 'Already active') ||
        (spell.id === 'lingering-composition' && c.turn.lingering !== undefined && 'Ready');
      const actions = form.actions, aim = aimFor(e, c, form, spell);
      const rank = spell.traits.includes('incapacitation') && e.rules.incapacitation ? spellRank(castingLevel(c)) : 0;
      const noTargets = e.rules.channels && isChannel(id) && aim.kind === 'emanation' && actions <= c.turn.actions &&
        !channelTargets(e, c, id, areaCells(e, c, aim, c.pos)).some(x => !channelBlocked(c, id, x));
      const action: Action = {
        id: `cast:${id}:${i}`, name: spell.name + (form.label && forms.length > 1 ? ` (${form.label})` : ''), cost: actions, group: spell.focus ? 'focus' : spell.rank === 0 ? 'cantrip' : 'spell', spell: id,
        ...(forms.length > 1 && { variant: castingChoice(spell, form, aim) }),
        ...(rank && { incapacitationRank: rank }),
        aim, desc: spellText(spell, castingLevel(c), c.feats, e.rules) + (spell.once ? ' Once a fight.' : ''), badge: left === null ? '' : `×${left}`,
        blocked: (left === 0 ? (spell.once ? 'Used this fight' : spell.focus ? 'No Focus Points' : 'None left') : null) || immune ||
          (noTargets && 'No friend to heal or foe to hurt within 30 feet') || (actions > c.turn.actions ? `Needs ${actions} action${actions > 1 ? 's' : ''}` : null),
        ...(spell.defense ? { preview: (x: Creature, point?: Pt) => spellPreview(e, c, spell, form, x, point) } : {}), ...effectOf(e, c, spell, form, aim),
        ...(spell.traits.includes('manipulate') && { manipulate: 'casts a spell' }),
        spend: () => spendSpell(c, spell),
        run: (t) => cast(e, c, spell, form, aim, t),
      };
      if (form.runicHand) {
        const hand = form.runicHand;
        action.runicHand = hand;
        action.effect = target => runicPreview(c, target, hand);
        if (!action.blocked && !e.creatures.some(x => x.side === c.side && !x.dead && heldWeapon(x, hand)))
          action.blocked = 'Nobody holds a weapon in that hand';
      }
      if (form.weapon) {
        action.surge = form.weapon;
        action.desc = surgeText(castingLevel(c), form.label);
        if (c.turn.actions === 1) action.desc += ' No actions left to Strike after casting.';
      }
      if (id === 'sure-strike' && e.rules.sureStrike && c.used.has(id)) {
        action.badge = 'Spent';
        action.blocked = 'Once per encounter';
      }
      if (id === 'guidance' && e.rules.guidance && e.creatures.every(x => x.dead || x.side !== c.side || x.used.has('guidance'))) {
        action.blocked = 'Everyone has had Guidance this fight';
        action.badge = 'Spent';
      }
      if (id === 'shield' && e.rules.spellShield) {
        const active = c.effects.some(f => f.id === 'shield-spell');
        if (active) action.blocked = 'Shield is already active';
        const hardness = shieldHardness(castingLevel(c));
        action.badge = c.used.has('shield-spell') ? 'Spent' : active ? 'Active' : e.canReact(c) ? 'Block ' + hardness : 'AC only';
        if (!action.blocked && !e.canReact(c)) action.desc += ' No reaction left to block.';
        if (!action.blocked && e.ac(c).used.some(m => m.type === 'circumstance' && m.value > 0)) {
          action.desc += ' Only your highest circumstance bonus counts.';
        }
      }
      if (e.rules.spellshape) {
        if (shape && form !== base) {
          action.shaped = shapedSize(shape, target);
          action.desc = shapedText(spell, action.desc, shape, base.target, target);
        } else if (!shape && !action.blocked && actions < c.turn.actions &&
          !(condition(c, 'restrained') && (action.manipulate || spell.traits.includes('attack')))) {
          for (const kind of shaping) {
            const next = shapedTarget(spell, target, kind);
            if (next !== target) ready[kind].add(spell.name + ' ' + shapedSize(kind, next));
          }
        }
      }
      if (e.rules.auras && (id === 'bless' || id === 'bane')) {
        action.aura = id;
        const expand = sustain(e, c, id, action.preview);
        if (expand) {
          out.push(expand);
          action.desc += ' Casting again replaces your current aura.';
        }
      }
      if (id === 'light' && e.rules.lightOrbs && target.kind === 'creature') out.push(...lightActions(e, c, action, target.range));
      else out.push(action);
    }
  }
  for (const kind of shaping) out.push(shapeAction(e, c, kind, ready[kind]));
  if (s.bonded && s.spent.length) {
    for (const id of new Set(s.spent)) out.push({ id: `bond:${id}`, name: `Recover ${SPELLS[id]!.name}`, cost: 0, group: 'spell', aim: { kind: 'none' }, desc: 'Drain your bonded item to get this spell back. Once a day.', blocked: null, run: function* () { s.bonded = false; s.spent.splice(s.spent.indexOf(id), 1); yield e.log(`${c.name} drains a bonded item and recovers ${SPELLS[id]!.name}`, 'magic'); } });
  }
  return out;
}

function aimFor(e: Encounter, c: Creature, form: SpellForm, spell: Spell): Aim {
  const id = spell.id;
  const t = form.target;
  switch (t.kind) {
    case 'self': return { kind: 'none' };
    case 'emanation': return t;
    case 'fold': return {
      kind: 'move', safe: true, departureRadius: t.radius,
      walks: () => {
        const landings = new Map<string, Walk>();
        for (const p of burst(c.pos, t.range)) {
          const cost = distance(c.pos, p);
          if (!cost || !e.grid.sees(c.pos, p)) continue;
          if (!e.cells(c, p).every(q => e.grid.open(q) && !e.grid.at(q)?.sight && !e.grid.at(q)?.hazard && !e.occupant(q, c))) continue;
          landings.set(key(p), { cost, path: [c.pos, p] });
        }
        return landings;
      },
    };
    case 'burst': case 'cone': return t;
    case 'creature': return {
      kind: 'creature', count: id === 'force-barrage' && e.rules.barrage ? form.actions * shardsPerAction(castingLevel(c)) : t.count ?? 1, why: (x) => {
        if (x.dead) return 'Dead';
        const channel = e.rules.channels && isChannel(id);
        if (channel) {
          const reason = channelBlocked(c, id, x);
          if (reason) return reason;
        } else {
          if (t.who === 'foe' && (x.side === c.side || !alive(x))) return 'Not a foe';
          if (t.who === 'ally' && x.side !== c.side) return 'Not a friend';
          if (form.runicHand) {
            const weapon = heldWeapon(x, form.runicHand);
            if (!weapon) return form.runicHand === 'off' ? 'No off-hand weapon' : 'No main-hand weapon';
            if ((runeOn(x, weapon)?.rune ?? 0) > runicPower(castingLevel(c))) return 'Already has a stronger rune';
          }
          if (id === 'guidance' && e.rules.guidance && x.used.has('guidance')) return 'Already had Guidance this fight';
          if (t.who === 'any' && x.side !== c.side && !isUndead(x)) return 'It would heal them';
          if (t.who === 'any' && !isUndead(x) && x.hp >= x.maxHp) return 'Unhurt';
          if (t.undeadOnly && !isUndead(x)) return 'Undead only';
          if (t.livingOnly && isUndead(x)) return 'Living only';
        }
        if ((channel ? x.side !== c.side : t.who === 'foe') && c.effects.some((q) => q.id === 'pacified' && q.source === x.id)) return 'You can’t bring yourself to attack them';
        const immune = e.incapacitation(x, spell.traits, c)?.immune;
        if (immune) return immune;
        const range = id === 'light' && !e.rules.lightOrbs ? (c.turn.shape === 'reach' ? 60 : 30) : t.range;
        if (x !== c && e.gap(c, x) > range) return 'Out of range';
        if (e.rules.spellSight && id === 'force-barrage' && (condition(c, 'blinded') || e.hiddenFrom(x, c))) return 'Force Barrage needs a visible target';
        return x === c || e.sees(c, x) ? null : 'No line of sight';
      },
    };
  }
}

/** Spell attacks make their own flat check alongside the attack roll. */
export function spellSight(e: Encounter, c: Creature, spell: Spell, aim: Aim | SpellForm['target'], target: Creature) {
  if (!e.rules.spellSight || aim.kind !== 'creature' || spell.defense === 'ac' || target === c) return null;
  return visibilityCheck(e, c, target);
}

/** Each odd level adds a die. */
const heightened = (c: Creature, dice: string, rank = 1) => heightenedDice(castingLevel(c), dice, rank);

/** What a casting rolls for damage against one target. */
function damageOf(e: Encounter, c: Creature, spell: Spell, form: SpellForm, t: Creature) {
  if (spell.id === 'fire-ray' && e.rules.fireRay) return [{ type: 'fire' as const, dice: fireRayPower(castingLevel(c)).impact }];
  const parts = baseDamage(e, c, spell, form, t);
  if (isChannel(spell.id) || spell.id === 'force-barrage') return parts;
  return parts.map((d, i) => i ? d : { ...d, dice: heightened(c, d.dice, spell.rank) });
}
function baseDamage(e: Encounter, c: Creature, spell: Spell, form: SpellForm, t: Creature): { dice: string; type: DamageType }[] {
  switch (spell.id) {
    case 'force-barrage': return [{ dice: legacyShard(castingLevel(c)), type: 'force' }];
    case 'ignition': return [{ dice: e.inReach(c, t, 5) ? '2d6' : '2d4', type: 'fire' }];
    case 'telekinetic-projectile': return [{ dice: '2d6', type: (['bludgeoning', 'piercing', 'slashing'] as const).reduce((a, b) => ((t.weak[b] ?? 0) - (t.resist[b] ?? 0) > (t.weak[a] ?? 0) - (t.resist[a] ?? 0) ? b : a)) }];
    case 'concordant-choir': return [{ dice: form.actions === 1 ? '1d4' : '2d4', type: 'sonic' }];
    case 'harm': case 'heal': return [{ dice: channelPower(spell.id, castingLevel(c), c.feats).dice, type: spell.id === 'heal' ? 'vitality' : 'void' }];
    case 'hand-of-the-apprentice': { const weapon = c.attacks.find((a) => a.melee && a.hand === 'main')!; return [{ dice: `${weapon.dice.replace(/[+-]\d+$/, '')}+${c.caster!.mod}`, type: e.bestType(weapon, t) }]; }
    default: return spell.damage ?? [];
  }
}
export const channelRoll = (e: Encounter, c: Creature, id: Channel) => channelPower(id, castingLevel(c), c.feats, !!e.rules.channels);
const soothing = (c: Creature) => heightened(c, '1d10+4');

/** What a casting does when nobody rolls against it. */
function effectOf(e: Encounter, c: Creature, spell: Spell, form: SpellForm, aim: Aim): { effect?: Action['effect'] & {} } {
  if (spell.id === 'guidance' && e.rules.guidance) return {
    effect: x => '+1 status on one roll before your next turn. ' +
      (e.mods(x, 'attack').used.some(m => m.type === 'status' && m.value > 0)
        ? 'Attacks already have a status bonus. Keep Guidance for another check.'
        : 'Choose before rolling. Once per ally this fight.'),
  };
  if (spell.id === 'promised-return') return { effect: x => alive(x)
    ? WARD
    : `Heal ${RETURN_HP} HP now instead of placing a ward.` };
  if (spell.id === 'dawn-bell') return { effect: () => restores(heightened(c, '3d8', spell.rank)) };
  if (isChannel(spell.id)) {
    const { dice, bonus } = channelRoll(e, c, spell.id);
    return { effect: x => restores(boosted(dice, { flat: (form.actions === 2 ? bonus : 0) + blessing(spell.id, x) })) };
  }
  if (spell.id === 'soothe') return { effect: () => restores(soothing(c)) };
  if (spell.defense || !spell.damage) return {};
  const shards = spell.id === 'force-barrage' ? form.actions : 1;
  return { effect: (x: Creature, assigned?: number) => {
    const hit = spellSight(e, c, spell, form.target, x) ? 'No attack roll' : 'Never misses';
    if (e.rules.barrage && spell.id === 'force-bolt') {
      return `${hit}. ${forceDamage(e, c, x, shardsPerAction(castingLevel(c))).range} damage`;
    }
    if (e.rules.barrage && spell.id === 'force-barrage' && aim.kind === 'creature') {
      const count = assigned ?? aim.count;
      return `${hit}. ${shardLabel(count)} · ${forceDamage(e, c, x, count).range} damage`;
    }
    const each = e.soak(x, damageOf(e, c, spell, form, x).map(d => ({ amount: averageOf(d.dice), type: d.type }))).total;
    return shards > 1 ? `${hit}. ${shards} shards, about ${Math.round(each)} damage each` : `${hit}. About ${Math.round(each)} damage`;
  } };
}

function spellOrigin(e: Encounter, c: Creature, { target }: SpellForm, point?: Pt) {
  if (target.kind === 'cone' || target.kind === 'emanation' || target.kind === 'fold') return e.center(c);
  if (target.kind !== 'burst' || !point) return;
  // The chosen square is the top left of a 5-foot burst and the center of larger bursts.
  return target.radius === 5 ? { x: point.x + 0.5, y: point.y + 0.5 } : point;
}

/** For saves the odds are critical failure, failure, and every other outcome. */
function spellPreview(e: Encounter, c: Creature, spell: Spell, form: SpellForm, x: Creature, point?: Pt): Preview {
  const s = c.caster!, dice = damageOf(e, c, spell, form, x);
  const stirred = aftermath(e, x, dice.map((d) => d.type));
  if (spell.id === 'fire-ray' && e.rules.fireRay) {
    const { ground } = fireRayPower(castingLevel(c), c.feats);
    stirred.also = [`Even an ordinary miss lights the ground · ${ground} fire at turn end`, stirred.also].filter(Boolean).join('. ');
  }
  const damage: Partial<Preview> = {};
  if (dice.length) {
    const parts = dice.map(d => ({ amount: averageOf(d.dice) + burning(c, d.type), type: d.type }));
    const hit = e.soak(x, parts);
    const fixed = spell.id === 'phantom-pain';
    const normalCrit = fixed || (spell.defense === 'ac' && x.immune.includes('critical-hits'));
    damage.damage = [hit.total, normalCrit ? hit.total : e.soak(x, parts.map(p => ({ ...p, amount: p.amount * 2 }))).total];
    damage.adjustments = hit.adjustments;
    damage.immuneToDamage = hit.types.every(type => hit.adjustments.some(a => a.kind === 'immune' && a.type === type));
    if (spell.defense !== 'ac') damage.onSave = fixed ? hit.total : e.soak(x, scale(parts, 0.5)).total;
  }
  if (spell.defense === 'ac') {
    const roll = spellAttackRoll(e, c, x, true);
    const ac = e.ac(x, c, undefined, spellRange(e, c, x, spell));
    const notes = roll.mods.used.map(q => signed(q.value) + ' ' + q.label);
    return { title: spell.name, ...attackPreview(e, c, x, roll, s.attack + roll.mods.total, ac, notes), ...damage, ...stirred };
  }
  const save = spell.defense!;
  const traits = [...spell.traits, 'magical'];
  if (spell.id === 'thunderstrike' && x.metal) traits.push('metal-bane');
  // Older fights recalculate enemy moves without situational save bonuses.
  const m = isHero(c) || e.rules.dcModifiers ? e.saveMods(x, save, traits, c, spellOrigin(e, c, form, point ?? x.pos)) : e.mods(x, save, { traits: spell.traits });
  const { total: dc, notes } = e.dc(c, 'spell');
  const bonus = x.saves[save] + m.total;
  const luck = fortune(x), rolls = luck ? 400 : 20;
  const guard = e.incapacitation(x, traits, c);
  const lastChance = guard && e.rules.incapacitation && has(x, 'last-chance') && !x.used.has('last-chance');
  let critFail = 0, fail = 0, success = 0;
  for (let die = 1; die <= 20; die++) {
    const ways = luck ? 2 * (luck > 0 ? die : 21 - die) - 1 : 1;
    const total = die + bonus;
    let d = degreeOf(die, total, dc);
    if (guard?.improved) {
      // Old AI combined the natural 1 and rank adjustments before clamping.
      if (e.rules.incapacitation || die !== 1 || total > dc - 10) d = clampDegree(d + 1);
    }
    if (d === 0 && lastChance) d = 1;
    if (d === 0) critFail += ways; else if (d === 1) fail += ways; else if (d === 2) success += ways;
  }
  const adjustments = [...m.used.map(q => `${signed(q.value)} ${q.label}`), ...luckNote(luck)];
  const preview: Preview = { title: spell.name, kind: 'save', save, bonus, dc, dcNotes: notes, ...damage, notes: adjustments, odds: [critFail / rolls, fail / rolls, 1 - (critFail + fail) / rolls], ...stirred };
  if (guard && e.rules.incapacitation) {
    preview.incapacitation = { ...guard, success: guard.immune ? 0 : success / rolls };
    if (guard.immune) preview.odds = [0, 0, 1];
    if (guard.improved) adjustments.push(`rank ${guard.rank} vs level ${x.level} · save improves one degree`);
    if (spell.id === 'charming-push') preview.also = 'Failure blocks attacks against you. Success gives −1 to attacks and damage against you.';
  }
  const check = spellSight(e, c, spell, form.target, x);
  if (check && !guard?.immune) {
    const reach = flatChance(check.dc);
    const [crit, fail] = preview.odds;
    preview.odds = [crit * reach, fail * reach, 1 - (crit + fail) * reach];
    preview.missed = 1 - reach;
    if (preview.incapacitation) preview.incapacitation.success *= reach;
    adjustments.push(...visibilityNote(e, check));
  }
  return preview;
}

export function spellDcText({ total, notes }: { total: number; notes: string[] }) {
  return 'DC ' + total + (notes.length ? ' (' + notes.join(', ') + ')' : '');
}

function rollSight(e: Encounter, target: Creature, check: NonNullable<ReturnType<typeof visibilityCheck>>) {
  const die = e.d20();
  return { target, ...check, die, missed: die < check.dc };
}

function* reportSight(e: Encounter, spell: Spell, { target, why, dc, die, missed }: ReturnType<typeof rollSight>): Flow {
  yield e.log(`${spell.name} ${missed ? 'misses' : 'reaches'} ${target.name}`, 'info', `${why} · flat check ${die} vs ${dc}`);
  if (missed) yield e.float(target, 'Miss');
}

function resolveSpellTargets(e: Encounter, c: Creature, spell: Spell, aim: Aim, chosen: Creature[]) {
  // Assign every shard before checking sight so a missed shard never jumps to a different foe.
  let targets = spell.id === 'force-barrage' && aim.kind === 'creature'
    ? Array.from({ length: aim.count }, (_, i) => chosen[i % chosen.length]!)
    : chosen;
  const checks = [];
  if (e.rules.spellSight && aim.kind === 'creature') {
    for (const target of new Set(chosen)) {
      const check = spellSight(e, c, spell, aim, target);
      if (!check) continue;
      const result = rollSight(e, target, check);
      if (result.missed) targets = targets.filter(x => x !== target);
      checks.push(result);
    }
  }
  return { targets, checks };
}

function* cast(e: Encounter, c: Creature, spell: Spell, form: SpellForm, aim: Aim, t: ActionTarget): Flow {
  if (!alive(c)) return;
  const cells = areaCells(e, c, aim, t.point);
  const inArea = new Set(cells.map(key));
  const caught = cells.length ? areaTargets(e, c, spell, inArea) : [];
  let targets = cells.length ? caught : (t.creatures ?? []).map(id => e.get(id));
  if (form.target.kind === 'self') targets = [c];
  if (spell.id === 'fold-the-map' || (spell.id === 'gravity-well' && has(c, 'still-point'))) targets = caughtIn(e, c, spell, aim, cells).foes;
  if (spell.id === 'whistle-stop') {
    // Clear the outer edge first so the nearer foes have somewhere to slide.
    targets = caughtIn(e, c, spell, aim, cells).foes.sort((a, b) => e.gap(c, b) - e.gap(c, a));
  }
  if (e.rules.auras && (spell.id === 'bless' || spell.id === 'bane') && aim.kind === 'emanation') {
    targets = auraTargets(e, c, spell.id, aim.radius);
  } else if (e.rules.channels && isChannel(spell.id) && form.target.kind === 'emanation') {
    targets = channelTargets(e, c, spell.id, cells);
  } else if (spell.id === 'dawn-bell') {
    const { friends, foes } = caughtIn(e, c, spell, aim, cells);
    targets = [...friends, ...foes];
  } else if (form.target.kind === 'emanation' && spell.beneficial) targets = e.creatures.filter((x) => !x.dead && (x === c || inArea.has(key(x.pos))));
  const aimed = resolveSpellTargets(e, c, spell, aim, targets);
  const shown = e.rules.spellSight ? aimed.targets : targets;
  yield { event: { t: 'cast', id: c.id, spell: spell.id, targets: shown.map(x => x.id), cells, ...(t.point ? { point: t.point } : {}) } };
  const dc = e.dc(c, 'spell');
  const id = spell.id;
  const adjusted = dc.notes.length && spell.defense && spell.defense !== 'ac' &&
    (isChannel(id) ? targets.some(t => channelEffect(id, t) === 'damage')
      : !spell.beneficial || targets.some(t => t.side !== c.side && isUndead(t)));
  const onWeapon = form.weapon ? ' on ' + form.label : '';
  yield e.log(`${c.name} casts ${spell.name}${onWeapon}`, 'magic', adjusted ? 'Spell ' + spellDcText(dc) : undefined);
  for (const result of aimed.checks) yield* reportSight(e, spell, result);
  if (aimed.checks.length && !aimed.targets.length && id !== 'miss-a-beat') return;
  const origin = spellOrigin(e, c, form, t.point);
  yield* EFFECTS[id]!({ e, c, spell, form, targets: aimed.targets, cells, dc: dc.total, point: t.point, origin });
  if (spell.traits.includes('fire')) yield* e.ignite(cells);
}

interface Ctx { e: Encounter; c: Creature; spell: Spell; form: SpellForm; targets: Creature[]; cells: Pt[]; dc: number; point: Pt | undefined; origin: Pt | undefined }
type Handler = (x: Ctx) => Flow;

const untilMyNextTurn = (c: Creature): Expiry => ({ when: 'start', who: c.id, turns: 1 });
const traitsOf = (x: Ctx) => [...x.spell.traits, 'magical'];
const burning = (c: Creature, type: DamageType) => (type === 'fire' && has(c, 'burn-it') ? 1 : 0);
const rollParts = (x: Ctx): DamagePart[] => damageOf(x.e, x.c, x.spell, x.form, x.targets[0] ?? x.c).map((d) => ({ amount: rollDice(x.e.rng, d.dice) + burning(x.c, d.type), type: d.type }));
const scale = (parts: DamagePart[], by: number) => parts.map((p) => ({ ...p, amount: Math.floor(p.amount * by) }));

/** What it does to a crowd to watch that happen to somebody. */
function* showstopper({ e, c }: Ctx, t: Creature): Flow {
  if (!has(c, 'showstopper') || t.side === c.side) return;
  for (const x of e.enemies(c)) if (x !== t && e.gap(x, t) <= 10 && !condition(x, 'frightened')) yield* e.afflict(x, 'frightened', 1, c);
}

/** One damage roll, one basic save each, then whatever `after` adds. */
const basic = (after?: (x: Ctx, t: Creature, degree: Degree) => Flow): Handler => function* (x) {
  const parts = rollParts(x);
  for (const t of x.targets) {
    if (!alive(t)) continue;
    const degree = yield* x.e.save(t, x.spell.defense as 'fort' | 'ref' | 'will', x.dc, traitsOf(x), x.c, x.origin);
    if (degree < 3) yield* x.e.harm(t, scale(parts, RESIST_DEGREE[degree]), x.c, { crit: degree === 0, magical: true });
    if (after && alive(t)) yield* after(x, t, degree);
    if (degree === 0) yield* showstopper(x, t);
  }
};

/** A saving throw with a custom result per degree. */
const save = (then: (x: Ctx, t: Creature, degree: Degree) => Flow): Handler => function* (x) {
  for (const t of x.targets) if (alive(t)) yield* then(x, t, yield* x.e.save(t, x.spell.defense as 'fort' | 'ref' | 'will', x.dc, traitsOf(x), x.c, x.origin));
};

function spellRange(e: Encounter, caster: Creature, target: Creature, spell: Spell) {
  return { rangedSpell: spell.id !== 'ignition' || !e.inReach(caster, target, 5) };
}

function spellAttackRoll(e: Encounter, c: Creature, target: Creature, preview = false) {
  const map = e.mapPenalty(c, { traits: [] }, preview && !e.rules.monsterHunter ? undefined : target);
  const mods = e.mods(c, 'attack', { target, roll: true, extra: map ? [{ stat: 'attack', type: 'untyped', value: map, label: 'multiple attacks' }] : [] });
  return e.prepareAttackRoll(c, target, mods);
}

function* spellAttack(x: Ctx, t: Creature, parts: DamagePart[]): Flow<Degree | null> {
  const { e, c } = x;
  const roll = spellAttackRoll(e, c, t);
  const { mods, check, bypass } = roll;
  c.turn.attacks++;
  const ac = yield* e.defendAttack(t, c, x.spell.name, undefined, spellRange(e, c, t, x.spell));
  e.drop(c, 'sure-strike');
  if (check) {
    const result = rollSight(e, t, check);
    if (e.rules.spellSight) {
      yield* reportSight(e, x.spell, result);
      if (result.missed) return null;
    } else if (result.missed) {
      yield e.log(`${c.name} can’t make out ${t.name}`, 'info', `flat check ${result.die} vs ${check.dc}`);
      return 1;
    }
  }
  const m = yield* e.chooseGuidance(c, x.spell.name + ' against ' + t.name, c.caster!.attack, mods, ac.total);
  const base = c.caster!.attack;
  const { result: r, dice } = e.rollAttack(c, roll, base, base + m.total, ac.total, m.used.map(q => signed(q.value) + ' ' + q.label));
  e.finishAttackRoll(c, t);
  if (r.degree === 3 && t.immune.includes('critical-hits')) r.degree = 2;
  yield e.log(`${x.spell.name}: ${DEGREE_NAMES[r.degree]} against ${t.name}`, r.degree === 3 ? 'crit' : r.degree === 2 ? 'good' : 'info', `${r.detail}${ac.notes.length ? ` [AC ${ac.notes.join(', ')}]` : ''}${dice}${bypass ? ' · ' + bypass : ''}`);
  if (r.degree < 2) yield { event: { t: 'dodge', id: t.id } };
  else yield* e.harm(t, scale(parts, r.degree === 3 ? 2 : 1), c, { crit: r.degree === 3, magical: true, spellAttack: true });
  if (r.degree === 3) yield* showstopper(x, t);
  return r.degree;
}
const attack = (after?: (x: Ctx, t: Creature, degree: Degree) => Flow): Handler => function* (x) {
  const t = x.targets[0];
  if (!t) return;
  const degree = yield* spellAttack(x, t, rollParts(x));
  if (degree !== null && after && alive(t)) yield* after(x, t, degree);
};

const blessing = (id: string, t: Creature) => id === 'heal' && t.effects.some(q => q.id === 'healers-blessing') ? 2 : 0;
function* mend(x: Ctx, t: Creature, amount: number): Flow { yield* x.e.heal(t, amount + blessing(x.spell.id, t), x.spell.name, x.c); }

function* channel(x: Ctx): Flow {
  const { e, c, spell, form, targets } = x;
  const id = spell.id === 'heal' ? 'heal' : 'harm';
  const parts = rollParts(x);
  const extra = form.actions === 2 ? channelRoll(e, c, id).bonus : 0;
  for (const t of targets) {
    const effect = channelEffect(id, t) ?? (id === 'heal' ? 'heal' : 'damage');
    if (effect === 'heal') {
      if (!e.rules.channels && t.side !== c.side) continue;
      const amount = parts[0]!.amount + extra;
      yield* mend(x, t, amount);
      if (id === 'heal' && form.target.kind === 'creature' && t !== c && has(c, 'shared-light')) {
        yield* e.heal(c, Math.floor(amount / 2), 'Shared Light', c);
      }
    } else {
      const d = yield* e.save(t, 'fort', x.dc, traitsOf(x), c);
      if (d < 3) yield* e.harm(t, scale(parts, RESIST_DEGREE[d]), c, { crit: d === 0, magical: true });
    }
  }
}

function anthem(c: Creature, e: Encounter, targets: Creature[], turns: number) {
  for (const t of targets) {
    if (t.side !== c.side || t.dead) continue;
    const singing = t.effects.find(f => f.id === 'anthem' && f.source === c.id);
    if ((singing?.expires?.turns ?? 0) >= turns) continue;
    e.apply(t, { id: 'anthem', name: 'Courageous Anthem', source: c.id, good: true, expires: { when: 'start', who: c.id, turns },
      mods: [{ stat: ['attack', 'damage', 'will'], type: 'status', value: 1, label: 'anthem' }, ...(has(c, 'rallying-anthem') ? [{ stat: 'ac' as const, type: 'status' as const, value: 1, label: 'anthem' }] : [])] });
  }
}

const missedBeat = basic(function* (x, t, d) {
  if (d < 2) yield* x.e.afflict(t, 'slowed', 1, x.c, { when: 'end', who: t.id, turns: 1 });
});

export function morningCall(t: Creature) {
  const stand = !!condition(t, 'prone') && !condition(t, 'grabbed') && !condition(t, 'restrained');
  const clear = Object.keys(t.persistent).length > 0;
  return { stand, clear };
}

const EFFECTS: Record<string, Handler> = {
  'fold-the-map': function* (x) {
    yield* x.e.fold(x.c, x.point!);
    yield* basic()(x);
  },
  'promised-return': function* ({ e, c, spell, targets }) {
    const friend = targets[0]!;
    if (!alive(friend)) return yield* e.heal(friend, RETURN_HP, spell.name, c);
    e.apply(friend, { id: spell.id, name: spell.name, source: c.id, good: true, about: WARD });
    yield e.float(friend, 'Warded', 'good');
  },
  'whistle-stop': basic(function* ({ e, c }, t, d) {
    if (d === 3) return;
    if (e.canReact(t)) yield e.float(t, 'Reaction lost', 'bad');
    e.spendReaction(t);
    if (d < 2) yield* e.push(c, t, 10);
  }),
  'gravity-well': basic(function* (x, t, d) {
    if (d >= 2 || !x.point) return;
    yield* x.e.push(x.c, t, 10, { toward: x.point });
    if (has(x.c, 'still-point')) yield* x.e.afflict(t, 'prone', 1, x.c);
  }),
  'miss-a-beat': function* (x) {
    if (x.targets.length) yield* missedBeat(x);
    if (!has(x.c, 'counterpoint') || !alive(x.c)) return;
    const song = SPELLS['courageous-anthem']!, aim = aimFor(x.e, x.c, song.forms[0]!, song);
    const cells = areaCells(x.e, x.c, aim, x.c.pos);
    const { friends } = caughtIn(x.e, x.c, song, aim, cells);
    anthem(x.c, x.e, friends, 2);
    yield x.e.log('Counterpoint carries Courageous Anthem for two rounds.', 'good');
    yield x.e.float(x.c, 'Courageous Anthem', 'good');
  },
  'dawn-bell': function* (x) {
    const parts = rollParts(x);
    for (const t of x.targets) {
      if (t.side === x.c.side) {
        if (condition(t, 'frightened')) {
          t.effects = t.effects.filter(f => f.condition?.id !== 'frightened');
          yield x.e.float(t, 'Fear lifted', 'good');
        }
        if (has(x.c, 'morning-call')) {
          const { clear, stand } = morningCall(t);
          if (clear) {
            t.persistent = {};
            yield x.e.log('Morning Call ends persistent damage on ' + t.name + '.', 'good');
          }
          if (stand) {
            x.e.rise(t);
            if (alive(t)) yield { event: { t: 'revived', id: t.id } };
            yield x.e.log('Morning Call lifts ' + t.name + ' to their feet.', 'good');
          }
        }
        yield* mend(x, t, parts[0]!.amount);
      } else if (alive(t)) {
        const d = yield* x.e.save(t, 'fort', x.dc, traitsOf(x), x.c);
        if (d < 3) yield* x.e.harm(t, scale(parts, RESIST_DEGREE[d]), x.c, { crit: d === 0, magical: true });
      }
    }
  },
  'caustic-blast': basic(function* (x, t, d) { if (d === 0) x.e.persist(t, 'acid', '1'); }),
  daze: basic(function* (x, t, d) { if (d === 0) yield* x.e.afflict(t, 'stunned', 1, x.c); }),
  'divine-lance': attack(),
  'electric-arc': basic(),
  frostbite: basic(function* (x, t, d) { if (d === 0) x.e.apply(t, { id: 'brittle', name: 'Brittle', source: x.c.id, expires: untilMyNextTurn(x.c) }); }),
  guidance: function* (x) {
    const t = x.targets[0]!;
    if (t.used.has('guidance')) { yield x.e.log(`${t.name} already had guidance this fight`, 'info'); return; }
    t.used.add('guidance');
    const choose = x.e.rules.guidance;
    const expires = t === x.c ? 'your next turn' : x.c.name + '’s next turn';
    x.e.apply(t, { id: 'guidance', name: 'Guidance', source: x.c.id, good: true, expires: untilMyNextTurn(x.c),
      about: (choose ? '+1 status on one attack roll, save, Perception or skill check' : '+1 status on the next attack, save, Seek or skill check') + ' before ' + expires + '.',
      mods: [{ stat: choose ? ['attack', 'fort', 'ref', 'will', 'skill', 'perception'] : ['attack', 'fort', 'ref', 'will', 'skill'], type: 'status', value: 1, label: 'guidance' }] });
  },
  'haunting-hymn': basic(),
  ignition: function* (x) {
    const t = x.targets[0]!;
    const close = x.e.inReach(x.c, t, 5);
    const d = yield* spellAttack(x, t, rollParts(x));
    if (d === 3) x.e.persist(t, 'fire', `1d${close ? 6 : 4}${burning(x.c, 'fire') ? '+1' : ''}`);
  },
  light: function* (x) { x.e.apply(x.targets[0]!, { id: 'light', name: 'Light', source: x.c.id, good: true }); },
  shield: function* ({ e, c, spell }) {
    const about = spellText(spell, castingLevel(c), c.feats, e.rules);
    e.apply(c, { id: 'shield-spell', name: 'Shield', source: c.id, good: true, ...(e.rules.spellShield && { about }),
      mods: [{ stat: 'ac', type: 'circumstance', value: 1, label: 'Shield spell' }], expires: untilMyNextTurn(c) });
  },
  'telekinetic-projectile': attack(),
  'vitality-lash': basic(function* (x, t, d) { if (d === 0) yield* x.e.afflict(t, 'enfeebled', 1, x.c, untilMyNextTurn(x.c)); }),
  'void-warp': basic(function* (x, t, d) { if (d === 0) yield* x.e.afflict(t, 'enfeebled', 1, x.c, untilMyNextTurn(x.c)); }),

  'acidic-burst': basic(),
  bane: function* (x) {
    if (x.e.rules.auras && x.form.target.kind === 'emanation') return yield* startAura(x.e, x.c, 'bane', x.form.target.radius);
    for (const t of x.targets.filter(q => q.side !== x.c.side)) if ((yield* x.e.save(t, 'will', x.dc, traitsOf(x), x.c)) < 2) {
      x.e.apply(t, { id: 'bane', name: 'Bane', source: x.c.id });
      yield x.e.float(t, 'bane', 'bad');
    }
  },
  bless: function* (x) {
    if (x.e.rules.auras && x.form.target.kind === 'emanation') return yield* startAura(x.e, x.c, 'bless', x.form.target.radius);
    x.e.apply(x.c, { id: 'bless', name: 'Bless (15-foot aura)', source: x.c.id, good: true });
  },
  'breathe-fire': basic(),
  'chilling-spray': basic(function* (x, t, d) { if (d < 2) { x.e.apply(t, { id: 'chilled', name: 'Chilled', source: x.c.id, mods: [{ stat: 'speed', type: 'status', value: d === 0 ? -10 : -5, label: 'chilled' }], expires: { when: 'end', who: t.id, turns: 2 } }); yield x.e.float(t, 'chilled', 'bad'); } }),
  command: function* (x) {
    const t = x.targets[0]!;
    const d = yield* x.e.save(t, 'will', x.dc, [...traitsOf(x), 'control'], x.c);
    if (d < 2 && !x.e.immuneTo(t, 'mental')) x.e.apply(t, { id: 'commanded', name: 'Commanded', source: x.c.id, note: x.form.label!, expires: { when: 'end', who: t.id, turns: d === 0 ? 3 : 1 } });
  },
  'concordant-choir': function* (x) {
    const parts = rollParts(x);
    for (const t of x.targets) { const d = yield* x.e.save(t, 'fort', x.dc, traitsOf(x), x.c); if (d < 3) yield* x.e.harm(t, scale(parts, RESIST_DEGREE[d]), x.c, { crit: d === 0, magical: true }); }
  },
  'dizzying-colors': save(function* (x, t, d) {
    if (d === 3 || t.immune.includes('visual')) return;
    const round: Expiry = { when: 'end', who: t.id, turns: 1 };
    const modern = x.e.rules.incapacitation;
    if (d === 2) {
      if (modern && t.effects.some(f => f.id === 'dazzled' && f.source === x.c.id)) return;
      return yield* x.e.afflict(t, 'dazzled', 1, x.c, round);
    }
    const minute = modern ? { ...round, turns: 10 } : undefined;
    if (d === 1 || !modern) yield* x.e.afflict(t, 'dazzled', 1, x.c, minute);
    yield* x.e.afflict(t, 'stunned', d === 0 ? 3 : 1, x.c, d === 0 && modern ? round : undefined);
    yield* x.e.afflict(t, 'blinded', 1, x.c, d === 0 ? minute : round);
  }),
  enfeeble: save(function* (x, t, d) { if (d < 3) yield* x.e.afflict(t, 'enfeebled', 3 - d, x.c, d === 2 ? untilMyNextTurn(x.c) : undefined); }),
  fear: save(function* (x, t, d) {
    if (d === 3) return;
    yield* x.e.afflict(t, 'frightened', 3 - d, x.c);
    if (d === 0) yield* x.e.afflict(t, 'fleeing', 1, x.c, { when: 'end', who: t.id, turns: 1 });
  }),
  'force-barrage': x => fireForce(x.e, x.c, x.targets, x.e.rules.barrage ? '1d4+1' : legacyShard(castingLevel(x.c))),
  grease: function* (x) {
    const grease = x.e.slicken(x.cells, x.dc, 'grease');
    for (const t of x.targets) yield* x.e.slip(t, grease, x.origin);
  },
  harm: channel,
  heal: channel,
  'infuse-vitality': function* (x) { for (const t of x.targets) x.e.apply(t, { id: 'infused', name: 'Infused with vitality', source: x.c.id, good: true }); },
  'mystic-armor': function* (x) {
    if (!has(x.c, 'unarmored')) { yield x.e.log('Mystic Armor does nothing over real armor', 'info'); return; }
    x.e.apply(x.c, { id: 'mystic-armor', name: 'Mystic Armor', source: x.c.id, good: true, mods: [{ stat: 'ac', type: 'item', value: 1, label: 'mystic armor' }] });
  },
  'phantom-pain': save(function* (x, t, d) {
    if (d === 3) return;
    yield* x.e.harm(t, rollParts(x), x.c, { magical: true });
    if (d < 2 && !x.e.immuneTo(t, 'mental')) {
      if (x.e.rules.sickness) {
        x.e.persist(t, 'mental', heightened(x.c, '1d4'));
        yield* sicken(x.e, t, x.c, 'phantom-pain', 2 - d, x.dc);
      } else {
        x.e.persist(t, 'mental', '1d4');
        yield* x.e.afflict(t, 'sickened', 2 - d, x.c);
      }
    }
  }),
  'runic-weapon': function* ({ e, c, targets, form }) {
    if (form.runicHand) yield* enchantWeapon(e, c, targets[0]!, form.runicHand);
    else e.apply(targets[0]!, { id: 'runic-weapon', name: 'Runic Weapon', source: c.id, good: true });
  },
  sleep: save(function* (x, t, d) {
    if (x.e.rules.sleep) return yield* castSleep(x.e, x.c, t, spellRank(castingLevel(x.c)), d);
    if (d > 1 || x.e.immuneTo(t, 'unconscious') || x.e.immuneTo(t, 'mental')) return;
    x.e.apply(t, { id: 'asleep', name: 'Asleep', source: x.c.id, note: String(x.dc), condition: { id: 'unconscious', value: 1 } });
    yield x.e.float(t, 'asleep', 'bad');
    yield x.e.log(`${t.name} falls asleep`, 'magic');
  }),
  soothe: function* (x) {
    const t = x.targets[0]!;
    yield* mend(x, t, rollDice(x.e.rng, soothing(x.c)));
    x.e.apply(t, { id: 'mind-warded', name: 'Soothed', source: x.c.id, good: true, mods: [{ stat: ['fort', 'ref', 'will'], type: 'status', value: 2, label: 'soothe' }] });
  },
  'sure-strike': function* (x) { x.c.used.add('sure-strike'); x.e.apply(x.c, { id: 'sure-strike', name: 'Sure Strike', source: x.c.id, good: true, expires: { when: 'end', who: x.c.id, turns: 1 } }); },
  thunderstrike: function* (x) {
    const t = x.targets[0]!;
    const parts = rollParts(x);
    const d = yield* x.e.save(t, 'ref', x.dc, [...traitsOf(x), ...(t.metal ? ['metal-bane'] : [])], x.c);
    if (d === 3) return;
    const dealt = yield* x.e.harm(t, scale(parts, RESIST_DEGREE[d]), x.c, { crit: d === 0, magical: true });
    if (dealt > 0 && t.metal) yield* x.e.afflict(t, 'clumsy', 1, x.c, { when: 'end', who: t.id, turns: 1 });
  },

  'courageous-anthem': function* (x) {
    const turns = x.c.turn.lingering ?? 1;
    delete x.c.turn.lingering;
    x.c.used.delete('anthem-extended');
    anthem(x.c, x.e, x.targets, turns);
  },
  'lingering-composition': function* (x) {
    const r = yield* x.e.skillCheck(x.c, 'performance', 15);
    if (r.degree < 2) x.c.caster!.focus++;
    x.c.turn.lingering = r.degree === 3 ? 4 : r.degree === 2 ? 3 : 1;
    yield x.e.log(`${x.c.name}’s next anthem will last ${x.c.turn.lingering} round${x.c.turn.lingering > 1 ? 's' : ''}`, r.degree >= 2 ? 'good' : 'info', r.detail);
  },
  'force-bolt': function* (x) {
    if (x.e.rules.barrage) return yield* fireForce(x.e, x.c, x.targets, forceBoltDice(castingLevel(x.c)));
    yield* x.e.harm(x.targets[0]!, rollParts(x), x.c, { magical: true });
  },
  'charming-push': save(function* (x, t, d) {
    if (d === 3 || x.e.immuneTo(t, 'mental')) return;
    if (d === 2) x.e.apply(t, { id: 'charmed', name: 'Deflected', source: x.c.id, mods: [{ stat: ['attack', 'damage'], type: 'circumstance', value: -1, label: 'charming push' }], expires: untilMyNextTurn(x.c) });
    else x.e.apply(t, { id: 'pacified', name: 'Pacified', source: x.c.id, expires: untilMyNextTurn(x.c) });
    if (d === 0) yield* x.e.afflict(t, 'stunned', 1, x.c);
  }),
  'hand-of-the-apprentice': attack(),
  'healers-blessing': function* (x) { x.e.apply(x.targets[0]!, { id: 'healers-blessing', name: 'Healer’s Blessing', source: x.c.id, good: true }); },
  'fire-ray': function* (x) {
    const t = x.targets[0]!;
    const d = yield* spellAttack(x, t, rollParts(x));
    if (d === null || d === 0) return;
    if (x.e.rules.fireRay) yield* lightGround(x.e, x.c, t);
    else if (alive(t)) x.e.apply(t, { id: 'scorched', name: 'Burning ground', source: x.c.id, note: key(t.pos) });
  },
  'weapon-surge': function* ({ e, c, form }) {
    const { weapon } = form;
    e.apply(c, { id: 'weapon-surge', name: 'Weapon Surge', source: c.id, good: true, expires: untilMyNextTurn(c),
      ...(weapon && { weapon, about: surgeText(castingLevel(c), form.label) }) });
    if (weapon) yield e.float(c, form.label + ' ready', 'good');
  },
  moonbeam: attack(function* (x, t, d) { if (d >= 2) yield* x.e.afflict(t, 'dazzled', 1, x.c, d === 2 ? { when: 'end', who: t.id, turns: 1 } : undefined); }),
};
export const implementedSpells = Object.keys(EFFECTS);
