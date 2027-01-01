import { degreeOf, signed, type Mod } from './core';
import { alive, condition, has, type Creature } from './creature';
import type { Encounter, Flow } from './encounter';
import { cone, distance, key, same, type Pt } from './grid';

function concealment(e: Encounter, c: Creature, observer: Creature, from = observer.pos) {
  if (condition(observer, 'dazzled')) return 'dazzled';
  if (observer.vision === 'normal' && !e.isLit(c.pos, from === observer.pos ? undefined : { walk: { who: observer, to: from } })) return 'dim light';
  return null;
}

export const concealedDC = (observer: Creature) => has(observer, 'whisper-elf') ? 3 : 5;

export function visibilityCheck(e: Encounter, observer: Creature, target: Creature, path?: Pt[]) {
  const keen = has(observer, 'whisper-elf');
  const hidden = e.hiddenFrom(target, observer) && !(path && spots(e, observer, target, path));
  if (hidden || condition(observer, 'blinded')) return { dc: keen ? 9 : 11, why: hidden ? 'Hidden' : 'Blinded' };
  const why = concealment(e, target, observer);
  return why ? { dc: concealedDC(observer), why, concealed: true } : null;
}

export function visibilityNote(e: Encounter, check: ReturnType<typeof visibilityCheck>) {
  if (!check) return [];
  const miss = (check.dc - 1) * 5;
  if (!e.rules.stealth) return [`hard to see, so ${miss}% go wide`];
  return [`${check.why} · DC ${check.dc} flat check · ${miss}% go wide`];
}

function outOfSight(e: Encounter, c: Creature, observer: Creature, from = observer.pos) {
  return !!condition(observer, 'blinded') || !!condition(observer, 'unconscious') || !e.sees(observer, c, from);
}

function hidingPlace(e: Encounter, c: Creature, observer: Creature, from = observer.pos) {
  const cover = e.cover(observer, c, from);
  if (cover >= 2) return { bonus: cover, reason: cover === 4 ? 'greater cover' : 'cover' };
  const reason = concealment(e, c, observer, from);
  return reason ? { bonus: 0, reason } : null;
}

function opportunity(e: Encounter, c: Creature, observer: Creature) {
  if (e.hiddenFrom(c, observer) || outOfSight(e, c, observer)) return null;
  return hidingPlace(e, c, observer);
}

export function exposedTo(e: Encounter, c: Creature) {
  return e.enemies(c).filter(x => !e.hiddenFrom(c, x) && clearView(e, c, x));
}

export function hideBlocked(e: Encounter, c: Creature) {
  if (e.enemies(c).some(x => opportunity(e, c, x))) return null;
  return condition(c, 'hidden') ? 'Already hidden from every foe you can evade here' : 'Need cover or concealment from at least one foe';
}

const notes = (mods: Mod[]) => mods.map(m => signed(m.value) + ' ' + m.label).join(', ');

function stealth(e: Encounter, c: Creature, observer: Creature, cover: number, roll: boolean) {
  const extra = e.outwit(c, observer);
  if (cover >= 2) extra.push({ stat: 'skill', type: 'circumstance', value: cover, label: cover === 4 ? 'greater cover' : 'cover' });
  return e.mods(c, 'skill', { skill: 'stealth', extra, roll, withoutGuidance: !roll });
}

export function hideChecks(e: Encounter, c: Creature, guided = true) {
  return e.enemies(c).flatMap(observer => {
    const place = opportunity(e, c, observer);
    if (!place) return [];
    const skill = stealth(e, c, observer, place.bonus, guided);
    const perception = e.mods(observer, 'perception');
    return [{ observer, mods: skill, bonus: c.skills.stealth + skill.total, dc: 10 + observer.perception + perception.total,
      notes: notes(skill.used), dcNotes: notes(perception.used), reason: place.reason }];
  });
}

function setHidden(e: Encounter, c: Creature, observers: Creature[]) {
  e.drop(c, 'hidden');
  if (observers.length) e.apply(c, {
    id: 'hidden', name: 'Hidden', source: c.id, condition: { id: 'hidden', value: 1 }, good: true,
    observers: observers.map(x => x.id),
    about: `Hidden from ${observers.map(x => x.name).join(', ')}. They need a flat check to hit you and are off-guard to your next Strike. A clear view ends hiding.`,
  });
}

const SEEK_RANGE = 30;

export function seekTargets(e: Encounter, c: Creature) {
  return e.enemies(c).filter(x => e.hiddenFrom(x, c) && !outOfSight(e, x, c) &&
    e.cells(x).some(p => distance(c.pos, p) <= SEEK_RANGE && e.grid.sees(c.pos, p)));
}

function legacyGuidance(c: Creature) {
  return c.effects.find(f => f.id === 'guidance' && f.mods?.some(m => [m.stat].flat().includes('skill')));
}

export function seekScan(e: Encounter, c: Creature, point: Pt, guided = true) {
  const valid = Number.isInteger(point.x) && Number.isInteger(point.y) && e.grid.inside(point) && !same(c.pos, point);
  const cells = valid ? cone(c.pos, point, SEEK_RANGE).filter(p => e.grid.inside(p) && !e.grid.at(p)!.sight && e.grid.sees(c.pos, p)) : [];
  const area = new Set(cells.map(key));
  const legacy = !e.rules.guidance && legacyGuidance(c);
  const checks = seekTargets(e, c).filter(x => e.cells(x).some(p => area.has(key(p)))).map(target => {
    const extra: Mod[] = [];
    if (legacy) extra.push({ stat: 'perception', type: 'status', value: 1, label: 'guidance' });
    if (target.effects.some(f => f.id === 'prey' && f.source === c.id))
      extra.push({ stat: 'perception', type: 'circumstance', value: 2, label: 'Hunt Prey' });
    const perception = e.mods(c, 'perception', { extra, roll: guided });
    const skill = stealth(e, target, c, e.cover(c, target), false);
    return { target, mods: perception, bonus: c.perception + perception.total, dc: 10 + target.skills.stealth + skill.total,
      notes: notes(perception.used), dcNotes: notes(skill.used), concealed: concealment(e, target, c) };
  });
  return { cells, checks };
}

function spot(e: Encounter, c: Creature, target: Creature) {
  const hidden = target.effects.find(f => f.id === 'hidden')!;
  const others = e.enemies(target).filter(x => x !== c && e.hiddenFrom(target, x));
  // The Alley Cat charm keeps its other observers fooled even in the open.
  if (hidden.observers) setHidden(e, target, others);
  else if (others.length) hidden.note = others.map(x => x.id).join(' ');
  else e.reveal(target);
}

export function* seek(e: Encounter, c: Creature, point: Pt): Flow {
  let { checks } = seekScan(e, c, point);
  if (!checks.length) return;
  if (e.rules.guidance) {
    const first = checks[0]!;
    const chosen = yield* e.chooseGuidance(c, 'Seek', c.perception, first.mods, checks.length === 1 ? first.dc : undefined);
    if (chosen.total < first.mods.total) checks = seekScan(e, c, point, false).checks;
  } else {
    const guided = legacyGuidance(c);
    if (guided) e.drop(c, 'guidance', guided.source);
  }
  const die = e.d20(e.luck(c));
  const found = checks.filter(x => degreeOf(die, die + x.bonus, x.dc) >= 2);
  for (const x of found) spot(e, c, x.target);
  const details = checks.map(x => {
    const mods = x.notes ? ` (${x.notes})` : '';
    const defense = x.dcNotes ? ` (${x.dcNotes})` : '';
    const result = found.includes(x) ? x.concealed ? 'still concealed' : 'spotted' : 'still hidden';
    return `${x.target.name} · ${die + x.bonus}${mods} vs Stealth DC ${x.dc}${defense} · ${result}`;
  });
  yield e.log(found.length ? `${c.name} spots ${found.map(x => x.target.name).join(', ')}` : `${c.name} finds no one`,
    found.length ? 'good' : 'info', [`Seek · Perception d20 ${die} ${signed(c.perception)}`, ...details].join(' · '));
  for (const x of found) yield e.float(x.target, 'Spotted');
}

function clearView(e: Encounter, c: Creature, observer: Creature, from = observer.pos) {
  return !outOfSight(e, c, observer, from) && !hidingPlace(e, c, observer, from);
}

function spots(e: Encounter, observer: Creature, c: Creature, path: Pt[]) {
  return c.effects.some(f => f.observers?.includes(observer.id)) && path.some(p => clearView(e, c, observer, p));
}

export function spottedAlong(e: Encounter, observer: Creature, path: Pt[]) {
  return e.enemies(observer).filter(c => spots(e, observer, c, path));
}

/** A clear view reveals you for good, even if the observer walks back behind cover. */
export function* updateHiding(e: Encounter): Flow {
  if (!e.rules.stealth) return;
  for (const c of e.creatures) {
    const ids = c.effects.find(f => f.observers)?.observers;
    if (!ids) continue;
    if (!alive(c)) { e.reveal(c); continue; }
    const observers = ids.map(id => e.get(id)).filter(alive);
    const remaining = observers.filter(x => !clearView(e, c, x));
    if (remaining.length === ids.length) continue;
    setHidden(e, c, remaining);
    for (const x of observers) if (!remaining.includes(x)) yield e.log(`${x.name} spots ${c.name}`, 'info', 'Clear view · no longer hidden');
  }
}

export function* hide(e: Encounter, c: Creature): Flow {
  let checks = hideChecks(e, c);
  if (!checks.length) return;
  const first = checks[0]!;
  const chosen = yield* e.chooseGuidance(c, 'Hide', c.skills.stealth, first.mods, checks.length === 1 ? first.dc : undefined);
  if (chosen.total < first.mods.total) checks = hideChecks(e, c, false);
  const die = e.d20(e.luck(c));
  const fooled = checks.filter(x => degreeOf(die, die + x.bonus, x.dc) >= 2).map(x => x.observer);
  const detail = checks.map(x => {
    const mods = x.notes ? ` (${x.notes})` : '';
    const defense = x.dcNotes ? ` (${x.dcNotes})` : '';
    return `${x.observer.name} · ${die + x.bonus}${mods} vs ${x.dc}${defense}`;
  });
  if (fooled.length) setHidden(e, c, [...e.enemies(c).filter(x => e.hiddenFrom(c, x)), ...fooled]);
  yield e.log(fooled.length ? `${c.name} hides from ${fooled.map(x => x.name).join(', ')}` : `${c.name} stays in view`,
    fooled.length ? 'good' : 'info', [`Stealth · d20 ${die} ${signed(c.skills.stealth)}`, ...detail].join(' · '));
  if (fooled.length) yield e.float(c, 'Hidden', 'good');
}
