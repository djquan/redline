import type { Action } from './actions';
import { type Creature, alive } from './creature';
import type { Encounter, Flow } from './encounter';
import { type Grid, type Pt, burst, distance, same } from './grid';
import { castingLevel, spellRank } from './progression';

export interface LightOrb {
  owner: string;
  slot: number;
  at: Pt;
  carrier?: Creature;
  radius: number;
}

export interface LightAim {
  kind: 'light';
  range: number;
  radius: number;
  slot: number;
  move?: LightOrb;
  replace?: LightOrb;
}

export interface LightChange {
  walk?: { who: Creature; to: Pt };
  remove?: LightOrb | undefined;
  add?: LightOrb | null;
}

export const orbPosition = (orb: LightOrb) => orb.carrier?.pos ?? orb.at;
export const dismissing = (aim: LightAim, p: Pt) => !!aim.move && same(orbPosition(aim.move), p);
export const LIGHT_RANGE = 120;
const lightRadius = (level: number) => spellRank(level) >= 4 ? 60 : 20;

export function lightText(level: number, range = LIGHT_RANGE) {
  return `Place an orb within ${range} feet or have it follow a friend. It lights a ${lightRadius(level)}-foot radius for both sides. Move or dismiss for 1 action. Up to four per caster.`;
}

function clear(grid: Grid, from: Pt, p: Pt) {
  return grid.inside(p) && !grid.at(p)!.sight && grid.sees(from, p);
}

export function illuminates(grid: Grid, orb: LightOrb, p: Pt, walk?: LightChange['walk']) {
  const from = walk && orb.carrier === walk.who ? walk.to : orbPosition(orb);
  return distance(from, p) <= orb.radius && clear(grid, from, p);
}

export function lightBlocked(e: Encounter, c: Creature, aim: LightAim, p: Pt) {
  const from = aim.move ? orbPosition(aim.move) : c.pos;
  if (!Number.isInteger(p.x) || !Number.isInteger(p.y) || !e.grid.inside(p) || distance(from, p) > aim.range)
    return aim.move ? 'Move up to 60 feet from the orb' : 'Out of range';
  return clear(e.grid, from, p) ? null : 'A wall blocks the light';
}

function place(e: Encounter, c: Creature, aim: LightAim, p: Pt): LightOrb {
  const target = e.occupant(p);
  const carrier = target && target.side === c.side && alive(target) ? target : undefined;
  return { owner: c.id, slot: aim.slot, radius: aim.radius, at: p, ...(carrier && { carrier }) };
}

export function lightChanges(e: Encounter, change: LightChange) {
  const lit: Creature[] = [], dim: Creature[] = [];
  for (const x of e.creatures) {
    if (x.dead) continue;
    const before = e.isLit(x.pos);
    const after = e.isLit(change.walk?.who === x ? change.walk.to : x.pos, change);
    if (before !== after) (after ? lit : dim).push(x);
  }
  return { lit, dim };
}

export function lightPreview(e: Encounter, c: Creature, aim: LightAim, p: Pt) {
  const orb = dismissing(aim, p) ? null : place(e, c, aim, p);
  const from = orb && orbPosition(orb);
  const cells = from ? burst(from, aim.radius).filter(q => clear(e.grid, from, q)) : [];
  return { orb, cells, ...lightChanges(e, { remove: aim.move ?? aim.replace, add: orb }) };
}

function* setLight(e: Encounter, c: Creature, aim: LightAim, p: Pt): Flow {
  if (!alive(c)) return;
  const orb = dismissing(aim, p) ? null : place(e, c, aim, p);
  if (aim.move) yield { event: { t: 'move-light', id: c.id, slot: aim.slot,
    ...(orb && { to: p }), ...(orb?.carrier && { carrier: orb.carrier.id }) } };
  else if (orb) yield { event: { t: 'cast', id: c.id, spell: 'light', targets: orb.carrier ? [orb.carrier.id] : [], cells: [p], point: p } };
  const old = aim.move ?? aim.replace;
  if (old) e.orbs.splice(e.orbs.indexOf(old), 1);
  if (!orb) {
    yield e.log(`${c.name} dismisses Light`, 'magic');
    return;
  }
  e.orbs.push(orb);
  yield e.log(`${c.name} ${aim.move ? 'moves' : 'casts'} Light`, 'magic',
    `${orb.carrier ? 'Follows ' + orb.carrier.name : 'Stays here'} · ${orb.radius}-foot radius`);
}

export function lightActions(e: Encounter, c: Creature, cast: Action, range: number): Action[] {
  const owned = e.orbs.filter(o => o.owner === c.id).sort((a, b) => a.slot - b.slot);
  const free = [1, 2, 3, 4].find(n => !owned.some(o => o.slot === n));
  const level = castingLevel(c);
  const actions: Action[] = [];
  for (const replace of free ? [undefined] : owned) {
    const slot = free ?? replace!.slot;
    const aim: LightAim = { kind: 'light', slot, range, radius: lightRadius(level), ...(replace && { replace }) };
    actions.push({ ...cast, aim, desc: lightText(level, range), run: t => setLight(e, c, aim, t.point!),
      ...(replace && { id: `${cast.id}:replace:${slot}`, variant: 'End ' + slot, name: 'Replace Light ' + slot }) });
  }
  for (const move of owned) {
    const aim: LightAim = { kind: 'light', slot: move.slot, range: 60, radius: move.radius, move };
    actions.push({ id: 'move-light:' + move.slot, name: owned.length === 1 ? 'Move Light' : 'Move Light ' + move.slot,
      cost: 1, group: 'cantrip', aim, blocked: null, run: t => setLight(e, c, aim, t.point!),
      desc: 'Move the orb up to 60 feet. Pick a friend to follow them, or the current square to dismiss it.' });
  }
  return actions;
}
