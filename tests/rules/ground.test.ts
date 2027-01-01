import { describe, expect, test } from 'vitest';
import { drive } from './harness';
import { decide } from '../../src/rules/ai';
import { actionsFor, misaimed } from '../../src/rules/actions';
import { condition } from '../../src/rules/creature';
import { MONSTERS, FOE_TRAITS } from '../../src/rules/data/monsters';
import { SeededRng } from '../../src/rules/core';
import { type Hazard, key } from '../../src/rules/grid';
import { SPELLS } from '../../src/rules/data/spells';
import { areaCells, areaReach, caughtIn } from '../../src/rules/spellcasting';
import { SCENES, buildGrid } from '../../src/world/scenes';
import { LoadedDice, act, arena, d20, foe, hero } from './harness';

test('creature descriptions stay in character when a named guest uses the same profile', () => {
  for (const m of Object.values(MONSTERS)) {
    expect(m.desc, m.name).not.toMatch(/stat block|statistics|hit points/i);
  }
});

const rail: Hazard = { name: 'the third rail', dice: '2d6', type: 'electricity', dc: 17, falls: 'lands on the third rail' };
const edgeAt = (e: ReturnType<typeof arena>, x: number, y: number) => Object.assign(e.grid.at({ x, y })!, { blocked: true, hazard: rail });

test.each(['shove', 'grapple', 'trip'])('%s reports the actual maneuver and its outcome, without a weapon miss', action => {
  for (const die of [2, 15]) {
    const m = hero('maren'), o = foe('orc-veteran');
    const e = arena([[m, 5, 5], [o, 6, 5]], new LoadedDice([d20(die)]));
    m.freeHand = true;
    const { events } = act(e, m, action, { creatures: [o.id] });
    expect(events).toContainEqual({ t: 'maneuver', move: action, id: m.id, target: o.id, degree: die === 15 ? 2 : 1 });
    expect(events.some(ev => ev.t === 'swing')).toBe(false);
    expect(m.turn.attacks).toBe(1);
  }
});

describe('edges', () => {
  test('a shove over the edge hurts, floors, and leaves them at the brink', () => {
    const m = hero('maren'), o = foe('orc-veteran');
    const e = arena([[m, 5, 5], [o, 6, 5]], new LoadedDice([d20(18), d20(2), [4, 6], [3, 6]]));
    edgeAt(e, 7, 5); m.freeHand = true;
    const hp = o.hp, { events } = act(e, m, 'shove', { creatures: [o.id] });
    expect(o.hp).toBe(hp - 7); expect(condition(o, 'prone')).toBe(1); expect(o.pos).toEqual({ x: 6, y: 5 });
    expect(events.find((x) => x.t === 'plunge')).toMatchObject({ to: { x: 7, y: 5 }, edge: { x: 6, y: 5 } });
  });
  test('a slip short of the brink stops a long push before the third rail', () => {
    const m = hero('maren'), o = foe('orc-veteran');
    const e = arena([[m, 5, 5], [o, 6, 5]], new LoadedDice([d20(1)]));
    e.spills.push({ kind: 'water', cells: new Set([key({ x: 7, y: 5 })]), dc: 17 });
    edgeAt(e, 9, 5);
    const { events, result } = drive(e.push(m, o, 15));
    expect(condition(o, 'prone')).toBe(1);
    expect(o.pos).toEqual({ x: 7, y: 5 });
    expect(events.some(x => x.t === 'plunge')).toBe(false);
    expect(result).toEqual({ path: [{ x: 6, y: 5 }, o.pos] });
  });
  test('keeping your feet on the spill carries you all the way to the brink', () => {
    const m = hero('maren'), o = foe('orc-veteran');
    const e = arena([[m, 5, 5], [o, 6, 5]], new LoadedDice([d20(20), d20(2), [3, 6], [2, 6]]));
    e.spills.push({ kind: 'water', cells: new Set([key({ x: 7, y: 5 })]), dc: 17 });
    edgeAt(e, 9, 5);
    const { events, result } = drive(e.push(m, o, 15));
    expect(o.pos).toEqual({ x: 8, y: 5 });
    expect(events.some(x => x.t === 'plunge')).toBe(true);
    expect(result.hazard).toBe(rail);
  });
  test('a good Reflex save catches the edge', () => {
    const m = hero('maren'), o = foe('orc-veteran');
    const e = arena([[m, 5, 5], [o, 6, 5]], new LoadedDice([d20(18), d20(15)]));
    edgeAt(e, 7, 5); m.freeHand = true;
    const hp = o.hp;
    act(e, m, 'shove', { creatures: [o.id] });
    expect(o.hp).toBe(hp); expect(condition(o, 'prone')).toBe(0);
  });
  test('a wall stops a shove without any of that', () => {
    const m = hero('maren'), o = foe('orc-veteran');
    const e = arena([[m, 5, 5], [o, 6, 5]], new LoadedDice([d20(18)]));
    e.grid.at({ x: 7, y: 5 })!.blocked = true; m.freeHand = true;
    act(e, m, 'shove', { creatures: [o.id] });
    expect(o.pos).toEqual({ x: 6, y: 5 }); expect(condition(o, 'prone')).toBe(0);
  });
  test('the preview says so before you commit', () => {
    const m = hero('maren'), o = foe('orc-veteran'), e = arena([[m, 5, 5], [o, 6, 5]]);
    m.freeHand = true;
    const notes = () => actionsFor(e, m).find((a) => a.id === 'shove')!.preview!(o).notes.join();
    expect(notes()).not.toContain('Into');
    edgeAt(e, 7, 5);
    expect(notes()).toContain('Into the third rail: 2d6 electricity');
  });
  test('nobody walks into one', () => {
    const m = hero('maren'), e = arena([[m, 5, 5], [foe('wolf'), 15, 15]]);
    edgeAt(e, 6, 5);
    expect(e.walks(m, 25).has('6,5')).toBe(false);
  });
  test.each(['tavern', 'crypt', 'metro', 'rift'])('%s has somewhere to push people, next to open floor', (id) => {
    const g = buildGrid(SCENES[id]!);
    const reachable = g.cells.some((c, i) => c.hazard && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g.open({ x: (i % g.w) + dx!, y: Math.floor(i / g.w) + dy! })));
    expect(reachable).toBe(true);
  });
});

describe('warnings', () => {
  test('the warning names exactly the foes who then react', () => {
    let warned = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const rng = new SeededRng(seed), at = () => 3 + Math.floor(rng.next() * 9);
      const m = hero('maren'), foes = [foe('orc-veteran', 0), foe('skeletal-champion', 1), foe('wolf', 2)], spots = new Set<string>();
      const place = () => { for (;;) { const p = { x: at(), y: at() }; if (!spots.has(key(p))) { spots.add(key(p)); return p; } } };
      const e = arena([m, ...foes].map((c) => { const p = place(); return [c, p.x, p.y]; }), rng);
      m.hp = m.maxHp = 999;
      const walks = [...e.walks(m, 25).values()].filter((w) => w.cost > 0), w = walks[Math.floor(rng.next() * walks.length)];
      if (!w) continue;
      const said = e.threats(m, w.path).map((x) => x.id).sort();
      act(e, m, 'stride', { point: w.path.at(-1)! }, () => false);
      expect(foes.filter((f) => !f.reaction).map((f) => f.id).sort()).toEqual(said);
      if (said.length) warned++;
    }
    expect(warned).toBeGreaterThan(30);
  });
  test('stepping is safe', () => {
    const m = hero('maren'), o = foe('orc-veteran'), e = arena([[m, 5, 5], [o, 6, 5]]);
    act(e, m, 'step', { point: { x: 4, y: 5 } });
    expect(o.reaction).toBe(true);
  });
  test('every foe ability has an explanation', () => {
    for (const m of Object.values(MONSTERS)) for (const f of m.feats) expect(FOE_TRAITS[f], `${m.id} ${f}`).toBeDefined();
  });
});

describe('travellers under pressure', () => {
  test('a wounded wizard steps out of reach before tending a wound or casting', () => {
    const wizard = hero('ilyrene'), guard = foe('ruffian-foe');
    const e = arena([[wizard, 5, 5], [guard, 6, 5]]);
    wizard.hp = 2;
    wizard.feats.add('battle-medicine');
    expect(e.threats(wizard)).toEqual([guard]);
    const command = decide(e, wizard);
    expect(command.action).toBe('step');
    act(e, wizard, command.action, command.target);
    expect(guard.reaction).toBe(true);
    expect(e.threats(wizard)).toHaveLength(0);
    expect(decide(e, wizard).action).toMatch(/^(battle-medicine|item:|cast:)/);
  });

  test('a spent reaction leaves the wizard free to cast in place', () => {
    const wizard = hero('ilyrene'), guard = foe('ruffian-foe');
    const e = arena([[wizard, 5, 5], [guard, 6, 5]]);
    guard.reaction = false;
    expect(decide(e, wizard).action).toMatch(/^cast:/);
  });

  test('a safe Step can still end within reach of a different foe', () => {
    const wizard = hero('ilyrene'), first = foe('ruffian-foe'), second = foe('ruffian-foe', 1);
    const e = arena([[wizard, 5, 5], [first, 6, 5], [second, 3, 5]]);
    const point = { x: 4, y: 5 };
    expect(e.threatsAt(wizard, point).map(x => x.id)).toEqual([second.id]);
    expect(wizard.pos).toEqual({ x: 5, y: 5 });
    act(e, wizard, 'step', { point });
    expect(e.threats(wizard)).toEqual([second]);
    expect(first.reaction).toBe(true);
  });

  test('a warpriest with a raised shield does not spend the last action on a second shield', () => {
    const priest = hero('brannoch');
    const e = arena([[priest, 5, 5], [foe('giant-rat'), 8, 5]]);
    priest.turn.actions = 2;
    act(e, priest, 'raise-shield');
    expect(priest.shield?.raised).toBe(true);
    expect(decide(e, priest).action).not.toBe('cast:shield:0');
  });
});

describe('foes fight like themselves', () => {
  const turn = (e: ReturnType<typeof arena>, c: ReturnType<typeof foe>) => { e.active = c; return decide(e, c); };
  test('a commando hooks a leg first', () => {
    const o = foe('goblin-commando'), e = arena([[o, 5, 5], [hero('ilyrene'), 6, 5]]);
    expect(turn(e, o).action).toBe('trip');
  });
  test('a bruiser with an edge behind you uses it', () => {
    const o = foe('ruffian-foe'), e = arena([[o, 5, 5], [hero('ilyrene'), 6, 5]]);
    expect(turn(e, o).action).not.toBe('shove');
    edgeAt(e, 7, 5);
    expect(turn(e, o).action).toBe('shove');
  });
  test.each([['steps', 6, 4, 'step'], ['circles', 5, 5, 'stride']])('a wolf %s around to flank', (_, x, y, how) => {
    const a = foe('wolf', 0), b = foe('wolf', 1), m = hero('pip'), e = arena([[a, x, y], [b, 5, 6], [m, 6, 5]]);
    const c = turn(e, a);
    expect(c.action).toBe(how);
    act(e, a, how, c.target);
    expect(e.flanked(m, a, 5)).toBe(true);
  });
  test('but not past a sword that is waiting for it', () => {
    const a = foe('wolf', 0), e = arena([[a, 5, 5], [foe('wolf', 1), 5, 6], [hero('maren'), 6, 5]]);
    expect(turn(e, a).action).toMatch(/^strike/);
  });
  test('an archer backs off before shooting', () => {
    const o = foe('archer-sentry'), m = hero('maren'), e = arena([[o, 5, 5], [m, 6, 5]]);
    const c = turn(e, o);
    expect(c.action).toBe('step');
    act(e, o, 'step', c.target);
    expect(e.gap(o, m)).toBeGreaterThan(5);
    expect(turn(e, o).action).toBe('strike:m1');
  });
  test('the dead have no plan', () => {
    const z = foe('zombie-shambler'), e = arena([[z, 5, 5], [hero('ilyrene'), 6, 5]]);
    edgeAt(e, 7, 5);
    expect(turn(e, z).action).toMatch(/^strike/);
  });
});

describe('aiming an area spell', () => {
  const setup = () => { const w = hero('ilyrene'), pip = hero('pip'), o = foe('orc-scrapper'), e = arena([[w, 5, 5], [pip, 7, 5], [o, 8, 5]]); return { w, pip, o, e, act: (id: string) => actionsFor(e, w).find((a) => a.id === `cast:${id}:0`)! }; };
  test('says whether it’s too far or something is in the way', () => {
    const { w, e } = setup(), aim = { kind: 'burst', range: 30, radius: 5 } as const;
    expect(misaimed(e, w, aim, { x: 12, y: 5 })).toBe('Out of range');
    expect(misaimed(e, w, aim, { x: 5, y: 9 })).toBeNull();
    Object.assign(e.grid.at({ x: 5, y: 7 })!, { blocked: true, sight: true });
    expect(misaimed(e, w, aim, { x: 5, y: 9 })).toBe('Something’s in the way');
  });
  test('the marked range is exactly where it can be put', () => {
    const { w, e } = setup(), aim = { kind: 'burst', range: 30, radius: 5 } as const, marked = new Set(areaReach(e, w, aim).map(key));
    for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) expect(marked.has(key({ x, y }))).toBe(misaimed(e, w, aim, { x, y }) === null);
  });
  test('a cone’s range is every square one of its directions covers', () => {
    const { w, e } = setup(), aim = { kind: 'cone', length: 15 } as const, marked = new Set(areaReach(e, w, aim).map(key));
    for (const at of [{ x: 9, y: 5 }, { x: 1, y: 1 }]) for (const p of areaCells(e, w, aim, at)) expect(marked.has(key(p))).toBe(true);
    expect(marked.has(key(w.pos))).toBe(false);
  });
  test('names friends in the blast, and leaves them out of an aura that only bothers foes', () => {
    const { w, pip, o, e, act } = setup(), breath = act('breathe-fire'), cells = areaCells(e, w, breath.aim, { x: 9, y: 5 });
    expect(caughtIn(e, w, SPELLS['breathe-fire']!, breath.aim, cells)).toEqual({ foes: [o], friends: [pip] });
    const aura = { kind: 'emanation', radius: 15 } as const, around = areaCells(e, w, aura, undefined);
    expect(caughtIn(e, w, SPELLS.bane!, aura, around).friends).toEqual([]);
    expect(caughtIn(e, w, SPELLS.heal!, aura, around).friends).toEqual([]);
    w.hp--; pip.hp--;
    expect(caughtIn(e, w, SPELLS.heal!, aura, around).friends).toEqual([w, pip]);
  });
});

test('a healing aura counts the friend who is down', () => {
  const b = hero('brannoch'), pip = hero('pip'), e = arena([[b, 5, 5], [pip, 7, 5]]), aura = { kind: 'emanation', radius: 30 } as const;
  b.hp--; pip.hp = 0;
  expect(caughtIn(e, b, SPELLS.heal!, aura, areaCells(e, b, aura, undefined)).friends).toEqual([b, pip]);
  pip.dead = true;
  expect(caughtIn(e, b, SPELLS.heal!, aura, areaCells(e, b, aura, undefined)).friends).toEqual([b]);
});

describe('shoving', () => {
  test('a shield will do in place of a free hand', () => {
    const m = hero('maren'), o = foe('orc-veteran'), e = arena([[m, 5, 5], [o, 6, 5]]), blocked = () => actionsFor(e, m).find((a) => a.id === 'shove')!.blocked;
    m.freeHand = false;
    expect(blocked()).toBeFalsy();
    delete m.shield;
    expect(blocked()).toMatch(/shield/);
  });
  test('the preview mentions a save where there is one, and a live wire has none', () => {
    const m = hero('maren'), o = foe('orc-veteran'), e = arena([[m, 5, 5], [o, 6, 5]]), notes = () => actionsFor(e, m).find((a) => a.id === 'shove')!.preview!(o).notes.join();
    edgeAt(e, 7, 5);
    expect(notes()).toContain('Reflex save');
    e.electrify({ x: 7, y: 5 });
    expect(notes()).toContain('Into the live wire'); expect(notes()).not.toContain('Reflex');
    o.saves.ref = 50;
    const { hp } = o; drive(e.push(m, o, 5));
    expect(o.hp).toBeLessThan(hp);
  });
});
test('damage past the last Hit Point isn’t counted as dealt', () => {
  const m = hero('maren'), o = foe('giant-rat'), e = arena([[m, 5, 5], [o, 6, 5]]), left = o.hp;
  const dealt = [...e.harm(o, [{ amount: 99, type: 'slashing' }], m)].flatMap((s) => ('event' in s && s.event.t === 'hurt' ? [s.event.dealt] : []));
  expect(dealt).toEqual([left]);
});
