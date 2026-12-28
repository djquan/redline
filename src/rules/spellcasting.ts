import { heightenedDice } from './progression';
import { type DamageType, DEGREE_NAMES, type Degree, averageOf, boosted, clampDegree, rollDice, signed } from './core';
import type { Action, ActionTarget, Aim, Preview } from './actions';
import { aftermath, attackOdds, luckNote, misaimed, restores } from './actions';
import { type Creature, type Expiry, alive, condition, fortune, has, isHero, isUndead } from './creature';
import { RETURN_HP, SPELLS, WARD, spellText, type Spell, type SpellForm } from './data/spells';
import type { DamagePart, Encounter, Flow } from './encounter';
import { type Pt, type Walk, burst, cone, distance, key } from './grid';

type Pick = (ids: string[] | undefined) => Creature[];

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

function spend(c: Creature, spell: Spell) {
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

/** Who an area spell would touch. Auras that only bother foes leave friends out. */
export function caughtIn(e: Encounter, c: Creature, spell: Spell, aim: Aim, cells: Pt[]): { foes: Creature[]; friends: Creature[] } {
  const inside = new Set(cells.map(key)), hit = e.creatures.filter((x) => (spell.beneficial ? !x.dead : alive(x)) && x !== c && e.cells(x).some((p) => inside.has(key(p))));
  if (spell.id === 'dawn-bell') return {
    friends: [c, ...hit.filter(x => x.side === c.side)],
    foes: hit.filter(x => x.side !== c.side && alive(x) && isUndead(x)),
  };
  const spares = spell.id === 'fold-the-map' || spell.id === 'whistle-stop' || (aim.kind === 'emanation' && !spell.damage && !spell.beneficial) || (spell.id === 'gravity-well' && has(c, 'still-point'));
  return { foes: hit.filter((x) => alive(x) && x.side !== c.side), friends: spares ? [] : [...(spell.beneficial ? [c] : []), ...hit.filter((x) => x.side === c.side)] };
}

function castingChoice(c: Creature, spell: Spell, form: SpellForm): string {
  if (form.label) return form.label;
  const t = form.target;
  if (t.kind === 'emanation') return 'All';
  if (t.kind === 'burst') return 'Burst';
  if (t.kind === 'creature') {
    if (spell.id === 'force-barrage') return form.actions === 1 ? '1 shard' : form.actions + ' shards';
    if (spell.id === 'infuse-vitality') return form.actions === 1 ? '1 ally' : form.actions + ' allies';
    if (spell.id === 'concordant-choir') return '1 foe';
    const range = t.range + (c.turn.shape === 'reach' ? 30 : 0);
    return range === 5 ? 'Touch' : range + ' ft';
  }
  return spell.name;
}

export function spellActions(e: Encounter, c: Creature, pick: Pick): Omit<Action, never>[] {
  const s = c.caster!;
  const ids = [...new Set([...(s.classSpells ?? []), ...s.cantrips, ...(s.font ? [s.font.spell] : []), ...s.spells, ...s.focusSpells])];
  const out: Action[] = [];
  const shape = c.turn.shape;
  const silenced = c.effects.some((x) => x.condition?.id === 'restrained') ? 'Restrained' : null;
  for (const id of ids) {
    const spell = SPELLS[id]!;
    const left = castingsLeft(c, spell);
    for (const [i, form] of spell.forms.entries()) {
      const immune = (spell.id === 'shield' && c.used.has('shield-spell') && 'Spent for this encounter') || (spell.id === 'sure-strike' && c.used.has('sure-strike') && 'Once per encounter') ||
        (spell.id === 'hand-of-the-apprentice' && !c.attacks.some((a) => a.melee && a.hand === 'main') && 'Needs a melee weapon') || (spell.id === 'mystic-armor' && c.effects.some((x) => x.id === 'mystic-armor') && 'Already active') ||
        (spell.id === 'lingering-composition' && c.turn.lingering !== undefined && 'Ready');
      const actions = form.actions;
      out.push({
        id: `cast:${id}:${i}`, name: spell.name + (form.label ? ` (${form.label})` : ''), cost: actions, group: spell.focus ? 'focus' : spell.rank === 0 ? 'cantrip' : 'spell', spell: id,
        ...(spell.forms.length > 1 && { variant: castingChoice(c, spell, form) }),
        aim: aimFor(e, c, form), desc: id === 'force-barrage' ? spell.desc.replace('1d4+1', shardDie(c)) : spellText(spell, castingLevel(c), c.feats) + (spell.once ? ' Once a fight.' : ''), badge: left === null ? '' : `×${left}`,
        blocked: silenced || (left === 0 ? (spell.once ? 'Used this fight' : spell.focus ? 'No Focus Points' : 'None left') : null) || immune || (actions > c.turn.actions ? `Needs ${actions} action${actions > 1 ? 's' : ''}` : null),
        ...(spell.defense ? { preview: (x: Creature) => spellPreview(e, c, spell, form, x) } : {}), ...(effectOf(e, c, spell, form)),
        provokes: spell.traits.includes('manipulate'), run: (t) => cast(e, c, spell, form, t, pick),
      });
    }
  }
  const shapeAction = (kind: 'reach' | 'widen', name: string, desc: string) => out.push({ id: `shape:${kind}`, name, cost: 1, group: 'class', aim: { kind: 'none' }, desc, blocked: shape ? 'Already shaping a spell' : c.turn.actions < 2 ? 'Needs an action left to cast' : null, run: function* () { c.turn.shape = kind; yield e.log(`${c.name} shapes the next spell: ${name}`, 'magic'); } });
  if (has(c, 'reach-spell')) shapeAction('reach', 'Reach Spell', 'Your next spell this turn has +30 feet of range.');
  if (has(c, 'widen-spell')) shapeAction('widen', 'Widen Spell', 'Your next cone or large burst this turn covers 5 more feet.');
  if (s.bonded && s.spent.length) {
    for (const id of new Set(s.spent)) out.push({ id: `bond:${id}`, name: `Recover ${SPELLS[id]!.name}`, cost: 0, group: 'spell', aim: { kind: 'none' }, desc: 'Drain your bonded item to get this spell back. Once a day.', blocked: null, run: function* () { s.bonded = false; s.spent.splice(s.spent.indexOf(id), 1); yield e.log(`${c.name} drains a bonded item and recovers ${SPELLS[id]!.name}`, 'magic'); } });
  }
  return out;
}

function aimFor(e: Encounter, c: Creature, form: SpellForm): Aim {
  const reach = c.turn.shape === 'reach' ? 30 : 0, widen = c.turn.shape === 'widen';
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
    case 'burst': return { ...t, range: t.range + reach, radius: t.radius + (widen && t.radius >= 10 ? 5 : 0) };
    case 'cone': return { kind: 'cone', length: t.length + (widen ? 5 : 0) };
    case 'creature': return {
      kind: 'creature', count: t.count ?? 1, why: (x) => {
        if (x.dead) return 'Dead';
        if (t.who === 'foe' && (x.side === c.side || !alive(x))) return 'Not a foe';
        if (t.who === 'ally' && x.side !== c.side) return 'Not a friend';
        if (t.who === 'any' && x.side !== c.side && !isUndead(x)) return 'It would heal them';
        if (t.who === 'any' && !isUndead(x) && x.hp >= x.maxHp) return 'Unhurt';
        if (t.undeadOnly && !isUndead(x)) return 'Undead only';
        if (t.livingOnly && isUndead(x)) return 'Living only';
        if (t.who === 'foe' && c.effects.some((q) => q.id === 'pacified' && q.source === x.id)) return 'You can’t bring yourself to attack them';
        if (x !== c && e.gap(c, x) > t.range + reach) return 'Out of range';
        return x === c || e.sees(c, x) ? null : 'No line of sight';
      },
    };
  }
}

/** Each odd level adds a die. Keep the original shard rolls for pre-expansion replays. */
const castingLevel = (c: Creature) => c.side === 'foe' ? Math.min(c.level, 4) : c.level;
const heightened = (c: Creature, dice: string, rank = 1) => heightenedDice(castingLevel(c), dice, rank);
export const shardDie = (c: Creature) => castingLevel(c) < 5 ? '1d4+1' : boosted('1d4+1', { dice: Math.floor(c.level / 4) });

/** What a casting rolls for damage against one target. */
const damageOf = (e: Encounter, c: Creature, spell: Spell, form: SpellForm, t: Creature) => baseDamage(e, c, spell, form, t).map((d, i) => (i || spell.id === 'heal' || spell.id === 'force-barrage' ? d : { ...d, dice: heightened(c, d.dice, spell.rank) }));
function baseDamage(e: Encounter, c: Creature, spell: Spell, form: SpellForm, t: Creature): { dice: string; type: DamageType }[] {
  switch (spell.id) {
    case 'force-barrage': return [{ dice: shardDie(c), type: 'force' }];
    case 'ignition': return [{ dice: e.inReach(c, t, 5) ? '2d6' : '2d4', type: 'fire' }];
    case 'telekinetic-projectile': return [{ dice: '2d6', type: (['bludgeoning', 'piercing', 'slashing'] as const).reduce((a, b) => ((t.weak[b] ?? 0) - (t.resist[b] ?? 0) > (t.weak[a] ?? 0) - (t.resist[a] ?? 0) ? b : a)) }];
    case 'concordant-choir': return [{ dice: form.actions === 1 ? '1d4' : '2d4', type: 'sonic' }];
    case 'harm': return [{ dice: has(c, 'harming-hands') ? '1d10' : '1d8', type: 'void' }];
    case 'heal': return [{ dice: healDie(c), type: 'vitality' }];
    case 'hand-of-the-apprentice': { const weapon = c.attacks.find((a) => a.melee && a.hand === 'main')!; return [{ dice: `${weapon.dice.replace(/[+-]\d+$/, '')}+${c.caster!.mod}`, type: e.bestType(weapon, t) }]; }
    default: return spell.damage ?? [];
  }
}
const healDie = (c: Creature) => heightened(c, has(c, 'healing-hands') ? '1d10' : '1d8');
const soothing = (c: Creature) => heightened(c, '1d10+4');

/** What a casting does when nobody rolls against it. */
function effectOf(e: Encounter, c: Creature, spell: Spell, form: SpellForm): { effect?: Action['effect'] & {} } {
  if (spell.id === 'promised-return') return { effect: x => alive(x)
    ? WARD
    : `Heal ${RETURN_HP} HP now instead of placing a ward.` };
  if (spell.id === 'dawn-bell') return { effect: () => restores(heightened(c, '3d8', spell.rank)) };
  if (spell.id === 'heal') return { effect: () => restores(healDie(c) + (form.actions === 2 ? '+8' : '')) };
  if (spell.id === 'soothe') return { effect: () => restores(soothing(c)) };
  if (spell.defense || !spell.damage) return {};
  const shards = spell.id === 'force-barrage' ? form.actions : 1;
  return { effect: (x: Creature) => { const each = e.soak(x, damageOf(e, c, spell, form, x).map((d) => ({ amount: averageOf(d.dice), type: d.type }))).total; return shards > 1 ? `Never misses. ${shards} shards, about ${Math.round(each)} damage each` : `Never misses. About ${Math.round(each)} damage`; } };
}

/** For saves, the odds are the target's: critical failure, failure, anything better. */
function spellPreview(e: Encounter, c: Creature, spell: Spell, form: SpellForm, x: Creature): Preview {
  const s = c.caster!, dice = damageOf(e, c, spell, form, x);
  const stirred = aftermath(e, x, dice.map((d) => d.type));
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
    const map = e.mapPenalty(c, { traits: [] });
    const m = e.mods(c, 'attack', { target: x, extra: map ? [{ stat: 'attack', type: 'untyped', value: map, label: 'multiple attacks' }] : [] });
    const ac = e.ac(x, c), sure = c.effects.some((q) => q.id === 'sure-strike'), luck = fortune(c, sure), flat = sure ? 0 : e.flatDc(c, x);
    return { title: spell.name, kind: 'attack', bonus: s.attack + m.total, dc: ac.total, ...damage, notes: [...m.used.map((q) => `${signed(q.value)} ${q.label}`), ...ac.notes.map((n) => `AC ${n}`), ...luckNote(luck), ...(flat ? [`hard to see, so ${(flat - 1) * 5}% go wide`] : [])], odds: attackOdds(x, s.attack + m.total, ac.total, luck, flat), ...stirred };
  }
  const save = spell.defense!;
  const traits = [...spell.traits, 'magical'];
  if (spell.id === 'thunderstrike' && x.metal) traits.push('metal-bane');
  // Saved fights recalculate enemy moves. Their targeting has always ignored situational save bonuses.
  const m = isHero(c) ? e.saveMods(x, save, traits, c) : e.mods(x, save, { traits: spell.traits });
  const bonus = x.saves[save] + m.total;
  const luck = fortune(x), rolls = luck ? 400 : 20;
  let critFail = 0, fail = 0;
  for (let die = 1; die <= 20; die++) {
    const ways = luck ? 2 * (luck > 0 ? die : 21 - die) - 1 : 1;
    const total = die + bonus;
    const base = total >= s.dc + 10 ? 3 : total >= s.dc ? 2 : total <= s.dc - 10 ? 0 : 1;
    const d = clampDegree(base + (die === 20 ? 1 : die === 1 ? -1 : 0) + (spell.traits.includes('incapacitation') && x.level > 2 ? 1 : 0));
    if (d === 0) critFail += ways; else if (d === 1) fail += ways;
  }
  return { title: spell.name, kind: 'save', save, bonus, dc: s.dc, ...damage, notes: [...m.used.map((q) => `${signed(q.value)} ${q.label}`), ...luckNote(luck)], odds: [critFail / rolls, fail / rolls, 1 - (critFail + fail) / rolls], ...stirred };
}

function* cast(e: Encounter, c: Creature, spell: Spell, form: SpellForm, t: ActionTarget, pick: Pick): Flow {
  const s = c.caster!;
  const aim = aimFor(e, c, form);
  delete c.turn.shape;
  spend(c, spell);
  if (spell.traits.includes('manipulate') && (yield* e.provoke(c, 'casts a spell', true))) return;
  if (!alive(c)) return;
  if (spell.traits.includes('manipulate') && c.effects.some((x) => x.id === 'grabbed')) {
    const flat = e.check(0, 5);
    if (flat.die < 5) { yield e.log(`${c.name} is held and loses the spell`, 'bad', `flat check ${flat.die} vs 5`); return; }
  }
  const cells = areaCells(e, c, aim, t.point);
  const inArea = new Set(cells.map(key));
  const caught = cells.length ? e.creatures.filter((x) => alive(x) && x !== c && e.cells(x).some((p) => inArea.has(key(p)))) : [];
  let targets = cells.length ? caught : pick(t.creatures);
  if (form.target.kind === 'self') targets = [c];
  if (spell.id === 'fold-the-map' || (spell.id === 'gravity-well' && has(c, 'still-point'))) targets = caughtIn(e, c, spell, aim, cells).foes;
  if (spell.id === 'whistle-stop') {
    // Clear the outer edge first so the nearer foes have somewhere to slide.
    targets = caughtIn(e, c, spell, aim, cells).foes.sort((a, b) => e.gap(c, b) - e.gap(c, a));
  }
  if (spell.id === 'dawn-bell') {
    const { friends, foes } = caughtIn(e, c, spell, aim, cells);
    targets = [...friends, ...foes];
  } else if (form.target.kind === 'emanation' && spell.beneficial) targets = e.creatures.filter((x) => !x.dead && (x === c || inArea.has(key(x.pos))));
  yield { event: { t: 'cast', id: c.id, spell: spell.id, targets: targets.map((x) => x.id), cells, ...(t.point ? { point: t.point } : {}) } };
  yield e.log(`${c.name} casts ${spell.name}`, 'magic');
  yield* EFFECTS[spell.id]!({ e, c, spell, form, targets, cells, dc: s.dc, point: t.point });
  if (spell.traits.includes('fire')) yield* e.ignite(cells);
}

interface Ctx { e: Encounter; c: Creature; spell: Spell; form: SpellForm; targets: Creature[]; cells: Pt[]; dc: number; point: Pt | undefined }
type Handler = (x: Ctx) => Flow;

const untilMyNextTurn = (c: Creature): Expiry => ({ when: 'start', who: c.id, turns: 1 });
const traitsOf = (x: Ctx) => [...x.spell.traits, 'magical'];
const burning = (c: Creature, type: DamageType) => (type === 'fire' && has(c, 'burn-it') ? 1 : 0);
const rollParts = (x: Ctx): DamagePart[] => damageOf(x.e, x.c, x.spell, x.form, x.targets[0] ?? x.c).map((d) => ({ amount: rollDice(x.e.rng, d.dice) + burning(x.c, d.type), type: d.type }));
const scale = (parts: DamagePart[], by: number) => parts.map((p) => ({ ...p, amount: Math.floor(p.amount * by) }));
const persist = (t: Creature, type: DamageType, dice: string) => { if (alive(t) && !t.immune.includes(type)) t.persistent[type] ??= dice; };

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
    const degree = yield* x.e.save(t, x.spell.defense as 'fort' | 'ref' | 'will', x.dc, traitsOf(x), x.c);
    if (degree < 3) yield* x.e.harm(t, scale(parts, RESIST_DEGREE[degree]), x.c, { crit: degree === 0, magical: true });
    if (after && alive(t)) yield* after(x, t, degree);
    if (degree === 0) yield* showstopper(x, t);
  }
};

/** A saving throw with a custom result per degree. */
const save = (then: (x: Ctx, t: Creature, degree: Degree) => Flow): Handler => function* (x) {
  for (const t of x.targets) if (alive(t)) yield* then(x, t, yield* x.e.save(t, x.spell.defense as 'fort' | 'ref' | 'will', x.dc, traitsOf(x), x.c));
};

function* spellAttack(x: Ctx, t: Creature, parts: DamagePart[]): Flow<Degree> {
  const { e, c } = x;
  const map = e.mapPenalty(c, { traits: [] }, t);
  c.turn.attacks++;
  const m = e.mods(c, 'attack', { target: t, extra: map ? [{ stat: 'attack', type: 'untyped', value: map, label: 'multiple attacks' }] : [] });
  const ac = e.ac(t, c);
  const sure = c.effects.some((q) => q.id === 'sure-strike');
  const flat = sure ? 0 : e.flatDc(c, t);
  e.drop(c, 'sure-strike');
  if (flat) { const f = e.check(0, flat); if (f.die < flat) { yield e.log(`${c.name} can’t make out ${t.name}`, 'info', `flat check ${f.die} vs ${flat}`); return 1; } }
  const r = e.check(c.caster!.attack + m.total, ac.total, m.used.map((q) => `${signed(q.value)} ${q.label}`), c.caster!.attack, e.luck(c, sure));
  e.drop(c, 'guidance'); e.reveal(c);
  if (r.degree === 3 && t.immune.includes('critical-hits')) r.degree = 2;
  yield e.log(`${x.spell.name}: ${DEGREE_NAMES[r.degree]} against ${t.name}`, r.degree === 3 ? 'crit' : r.degree === 2 ? 'good' : 'info', r.detail);
  if (r.degree < 2) yield { event: { t: 'dodge', id: t.id } };
  else yield* e.harm(t, scale(parts, r.degree === 3 ? 2 : 1), c, { crit: r.degree === 3, magical: true });
  if (r.degree === 3) yield* showstopper(x, t);
  return r.degree;
}
const attack = (after?: (x: Ctx, t: Creature, degree: Degree) => Flow): Handler => function* (x) {
  const t = x.targets[0];
  if (!t) return;
  const degree = yield* spellAttack(x, t, rollParts(x));
  if (after && alive(t)) yield* after(x, t, degree);
};

function* mend(x: Ctx, t: Creature, amount: number): Flow { yield* x.e.heal(t, amount + (x.spell.id === 'heal' && t.effects.some((q) => q.id === 'healers-blessing') ? 2 : 0), x.spell.name, x.c); }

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
    yield* missedBeat(x);
    if (!has(x.c, 'counterpoint') || !alive(x.c)) return;
    const song = SPELLS['courageous-anthem']!, aim = aimFor(x.e, x.c, song.forms[0]!);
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
            x.e.drop(t, 'prone');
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
  'caustic-blast': basic(function* (_, t, d) { if (d === 0) persist(t, 'acid', '1'); }),
  daze: basic(function* (x, t, d) { if (d === 0) yield* x.e.afflict(t, 'stunned', 1, x.c); }),
  'divine-lance': attack(),
  'electric-arc': basic(),
  frostbite: basic(function* (x, t, d) { if (d === 0) x.e.apply(t, { id: 'brittle', name: 'Brittle', source: x.c.id, expires: untilMyNextTurn(x.c) }); }),
  guidance: function* (x) {
    const t = x.targets[0]!;
    if (t.used.has('guidance')) { yield x.e.log(`${t.name} already had guidance this fight`, 'info'); return; }
    t.used.add('guidance');
    x.e.apply(t, { id: 'guidance', name: 'Guidance', source: x.c.id, good: true, mods: [{ stat: ['attack', 'fort', 'ref', 'will', 'skill'], type: 'status', value: 1, label: 'guidance' }], expires: untilMyNextTurn(x.c) });
  },
  'haunting-hymn': basic(),
  ignition: function* (x) {
    const t = x.targets[0]!;
    const close = x.e.inReach(x.c, t, 5);
    const d = yield* spellAttack(x, t, rollParts(x));
    if (d === 3) persist(t, 'fire', `1d${close ? 6 : 4}${burning(x.c, 'fire') ? '+1' : ''}`);
  },
  light: function* (x) { x.e.apply(x.targets[0]!, { id: 'light', name: 'Light', source: x.c.id, good: true }); },
  shield: function* (x) { x.e.apply(x.c, { id: 'shield-spell', name: 'Shield', source: x.c.id, good: true, mods: [{ stat: 'ac', type: 'circumstance', value: 1, label: 'Shield spell' }], expires: untilMyNextTurn(x.c) }); },
  'telekinetic-projectile': attack(),
  'vitality-lash': basic(function* (x, t, d) { if (d === 0) yield* x.e.afflict(t, 'enfeebled', 1, x.c, untilMyNextTurn(x.c)); }),
  'void-warp': basic(function* (x, t, d) { if (d === 0) yield* x.e.afflict(t, 'enfeebled', 1, x.c, untilMyNextTurn(x.c)); }),

  'acidic-burst': basic(),
  bane: function* (x) { for (const t of x.targets.filter((q) => q.side !== x.c.side)) if ((yield* x.e.save(t, 'will', x.dc, traitsOf(x), x.c)) < 2) { x.e.apply(t, { id: 'bane', name: 'Bane', source: x.c.id }); yield x.e.float(t, 'bane', 'bad'); } },
  bless: function* (x) { x.e.apply(x.c, { id: 'bless', name: 'Bless (15-foot aura)', source: x.c.id, good: true }); },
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
    yield* x.e.afflict(t, 'dazzled', 1, x.c, d === 2 ? round : undefined);
    if (d === 1) { yield* x.e.afflict(t, 'stunned', 1, x.c); yield* x.e.afflict(t, 'blinded', 1, x.c, round); }
    if (d === 0) { yield* x.e.afflict(t, 'stunned', 3, x.c); yield* x.e.afflict(t, 'blinded', 1, x.c); }
  }),
  enfeeble: save(function* (x, t, d) { if (d < 3) yield* x.e.afflict(t, 'enfeebled', 3 - d, x.c, d === 2 ? untilMyNextTurn(x.c) : undefined); }),
  fear: save(function* (x, t, d) {
    if (d === 3) return;
    yield* x.e.afflict(t, 'frightened', 3 - d, x.c);
    if (d === 0) yield* x.e.afflict(t, 'fleeing', 1, x.c, { when: 'end', who: t.id, turns: 1 });
  }),
  'force-barrage': function* (x) {
    const shards = x.form.actions;
    const each = new Map<Creature, DamagePart[]>();
    for (let i = 0; i < shards; i++) { const t = x.targets[i % x.targets.length]!; each.set(t, [...(each.get(t) ?? []), { amount: rollDice(x.e.rng, shardDie(x.c)), type: 'force' }]); }
    for (const [t, parts] of each) yield* x.e.harm(t, parts, x.c, { magical: true });
  },
  grease: function* (x) {
    x.e.slicken(x.cells, x.dc, 'oil');
    for (const t of x.targets) yield* x.e.slip(t, x.dc);
  },
  harm: function* (x) {
    const parts = rollParts(x);
    for (const t of x.targets) {
      if (isUndead(t)) { if (t.side === x.c.side) yield* mend(x, t, parts[0]!.amount); continue; }
      const d = yield* x.e.save(t, 'fort', x.dc, traitsOf(x), x.c);
      if (d < 3) yield* x.e.harm(t, scale(parts, RESIST_DEGREE[d]), x.c, { crit: d === 0, magical: true });
    }
  },
  heal: function* (x) {
    const amount = rollDice(x.e.rng, healDie(x.c)), [only] = x.targets;
    for (const t of x.targets) {
      if (!isUndead(t)) {
        const mended = amount + (x.form.actions === 2 ? 8 : 0);
        if (t.side === x.c.side) yield* mend(x, t, mended);
        if (x.targets.length === 1 && only !== x.c && t.side === x.c.side && has(x.c, 'shared-light')) yield* x.e.heal(x.c, Math.floor(mended / 2), 'Shared Light', x.c);
        continue;
      }
      const d = yield* x.e.save(t, 'fort', x.dc, traitsOf(x), x.c);
      if (d < 3) yield* x.e.harm(t, scale([{ amount, type: 'vitality' }], RESIST_DEGREE[d]), x.c, { crit: d === 0, magical: true });
    }
  },
  'infuse-vitality': function* (x) { for (const t of x.targets) x.e.apply(t, { id: 'infused', name: 'Infused with vitality', source: x.c.id, good: true }); },
  'mystic-armor': function* (x) {
    if (!has(x.c, 'unarmored')) { yield x.e.log('Mystic Armor does nothing over real armor', 'info'); return; }
    x.e.apply(x.c, { id: 'mystic-armor', name: 'Mystic Armor', source: x.c.id, good: true, mods: [{ stat: 'ac', type: 'item', value: 1, label: 'mystic armor' }] });
  },
  'phantom-pain': save(function* (x, t, d) {
    if (d === 3) return;
    yield* x.e.harm(t, rollParts(x), x.c, { magical: true });
    if (d < 2 && !x.e.immuneTo(t, 'mental')) { persist(t, 'mental', '1d4'); yield* x.e.afflict(t, 'sickened', 2 - d, x.c); }
  }),
  'runic-weapon': function* (x) { x.e.apply(x.targets[0]!, { id: 'runic-weapon', name: 'Runic Weapon', source: x.c.id, good: true }); },
  sleep: save(function* (x, t, d) {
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
  'force-bolt': function* (x) { yield* x.e.harm(x.targets[0]!, rollParts(x), x.c, { magical: true }); },
  'charming-push': save(function* (x, t, d) {
    if (d === 3 || x.e.immuneTo(t, 'mental')) return;
    if (d === 2) x.e.apply(t, { id: 'charmed', name: 'Deflected', source: x.c.id, mods: [{ stat: ['attack', 'damage'], type: 'circumstance', value: -1, label: 'charming push' }], expires: untilMyNextTurn(x.c) });
    else x.e.apply(t, { id: 'pacified', name: 'Pacified', source: x.c.id, expires: untilMyNextTurn(x.c) });
    if (d === 0) yield* x.e.afflict(t, 'stunned', 1, x.c);
  }),
  'hand-of-the-apprentice': attack(),
  'healers-blessing': function* (x) { x.e.apply(x.targets[0]!, { id: 'healers-blessing', name: 'Healer’s Blessing', source: x.c.id, good: true }); },
  'fire-ray': attack(function* (x, t, d) { if (d > 0) x.e.apply(t, { id: 'scorched', name: 'Burning ground', source: x.c.id, note: key(t.pos) }); }),
  'weapon-surge': function* (x) { x.e.apply(x.c, { id: 'weapon-surge', name: 'Weapon Surge', source: x.c.id, good: true, expires: untilMyNextTurn(x.c) }); },
  moonbeam: attack(function* (x, t, d) { if (d >= 2) yield* x.e.afflict(t, 'dazzled', 1, x.c, d === 2 ? { when: 'end', who: t.id, turns: 1 } : undefined); }),
};
export const implementedSpells = Object.keys(EFFECTS);
