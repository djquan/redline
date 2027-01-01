import { describe, expect, test } from 'vitest';
import { actionsFor } from '../../src/rules/actions';
import { toCreature } from '../../src/rules/character';
import { SeededRng } from '../../src/rules/core';
import { type Creature, alive } from '../../src/rules/creature';
import { MONSTERS, rollEncounter } from '../../src/rules/data/monsters';
import { SPELLS } from '../../src/rules/data/spells';
import { Encounter, type GameEvent } from '../../src/rules/encounter';
import { Grid } from '../../src/rules/grid';
import { spawnGroup } from '../../src/rules/monster';
import { PREMADES, randomBuild } from '../../src/rules/premades';
import { Timeline } from '../../src/game/timeline';
import { BOONS } from '../../src/rules/boons';
import { GOALS, type GoalKind, arrange } from '../../src/rules/goals';
import { SCENES, seat } from '../../src/world/scenes';
import { act, arena, autoplay, foe, hero } from './harness';

function battlefield(rng: SeededRng) {
  const g = new Grid(20, 16);
  for (let i = 0; i < 26; i++) {
    const c = g.at({ x: 4 + Math.floor(rng.next() * 12), y: Math.floor(rng.next() * 16) })!;
    const r = rng.next();
    if (r < 0.3) Object.assign(c, { blocked: true, sight: true }); else if (r < 0.6) Object.assign(c, { blocked: true, cover: true }); else c.difficult = 'rubble';
  }
  return g;
}
function place(cs: Creature[], x: number) { cs.forEach((c, i) => { c.pos = { x: x + (i % 2) * 2, y: 2 + i * 2 }; }); }

function check(e: Encounter) {
  const seen = new Set<string>();
  for (const c of e.creatures) {
    expect(c.hp).toBeGreaterThanOrEqual(0); expect(c.hp).toBeLessThanOrEqual(c.maxHp); expect(Number.isInteger(c.hp)).toBe(true);
    const borrowed = c.used.has('fastclock') && c.effects.some(effect => effect.id === 'on-loan');
    expect(c.turn.actions).toBeGreaterThanOrEqual(0);
    expect(c.turn.actions).toBeLessThanOrEqual(borrowed ? 4 : 3);
    if (c.caster) { expect(c.caster.focus).toBeGreaterThanOrEqual(0); expect(c.caster.slots).toBeGreaterThanOrEqual(0); }
    if (!alive(c)) continue;
    for (const p of e.cells(c)) { expect(e.grid.open(p)).toBe(true); expect(seen.has(`${p.x},${p.y}`)).toBe(false); seen.add(`${p.x},${p.y}`); }
  }
}

function fight(e: Encounter, inspect: (ev: GameEvent) => void) {
  const answer = autoplay(e), flow = e.run();
  let step = flow.next(), n = 0;
  while (!step.done) {
    if (++n > 20000) throw new Error('Fight never ends');
    if ('event' in step.value) { inspect(step.value.event); if (step.value.event.t === 'turn') check(e); step = flow.next(undefined); }
    else step = flow.next(answer(step.value.ask));
  }
  return step.value;
}

describe('whole fights', () => {
  test('300 random parties in random fights always finish, legally', () => {
    const cast = new Set<string>(), used = new Set<string>();
    let capped = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const rng = new SeededRng(seed);
      const party = Array.from({ length: 4 }, (_, i) => toCreature(randomBuild(`p${i}`, () => rng.next())));
      const ids = rollEncounter(Object.values(MONSTERS), (['low', 'moderate', 'severe', 'extreme'] as const)[seed % 4]!, 4, 1, () => rng.next());
      const foes = spawnGroup(ids);
      place(party, 0); place(foes, 16);
      const grid = battlefield(rng);
      const e = new Encounter(grid, [...party, ...foes], rng, { dim: seed % 3 === 0, lamps: [] });
      for (const c of e.creatures) for (const p of e.cells(c)) Object.assign(grid.at(p)!, { blocked: false, sight: false, cover: false });
      for (const f of foes) used.add(f.name.replace(/ \d+$/, ''));
      const winner = fight(e, (ev) => { if (ev.t === 'cast') cast.add(ev.spell); });
      if (e.round >= 60) capped++;
      else expect(e.creatures.some((c) => c.side !== winner && alive(c))).toBe(false);
    }
    expect(used.size).toBe(Object.keys(MONSTERS).length);
    expect(capped).toBeLessThanOrEqual(6);
    expect(cast.size).toBeGreaterThan(18);
  });

  test('350 fights with goals, latecomers, finds, and hazards in the real scenes do too', () => {
    const scenes = Object.values(SCENES), kinds = Object.keys(GOALS) as GoalKind[], seen = new Set<string>();
    for (let seed = 1; seed <= 350; seed++) {
      const rng = new SeededRng(seed * 13), scene = scenes[seed % scenes.length]!, { foes, goal } = arrange(rollEncounter(Object.values(MONSTERS), (['low', 'moderate', 'severe'] as const)[seed % 3]!, 4, 1, () => rng.next()), kinds[seed % kinds.length]!);
      const party = Array.from({ length: 4 }, (_, i) => { const build = randomBuild(`p${i}`, () => rng.next()), fit = Object.keys(BOONS).filter((b) => BOONS[b]!.fits(toCreature(build))); return { build, boons: [fit[Math.floor(rng.next() * fit.length)]!], state: { heroPoints: seed % 4 } }; });
      const at = seat(scene, 'party', party.map(() => 1), () => rng.next()), spots = seat(scene, 'foes', foes.map((f) => (MONSTERS[f.id]!.size === 'large' ? 2 : 1)), () => rng.next(), at);
      const t = new Timeline({ scene: scene.id, time: scene.times[seed % scene.times.length]!, seed, party: party.map((p, i) => ({ ...p, at: at[i]! })), foes: foes.map((f, i) => ({ ...f, at: spots[i]! })), goal });
      for (let n = 0; !('winner' in t.step); n++) {
        if (n > 20000) throw new Error('Fight never ends');
        if ('event' in t.step) { seen.add(t.step.event.t); if (t.step.event.t === 'turn') check(t.e); t.proceed(); } else t.answer(autoplay(t.e)(t.step.ask));
      }
      expect(t.e.creatures.some((c) => c.side !== t.e.winner && alive(c))).toBe(false);
    }
    for (const what of ['arrive', 'fled', 'plunge', 'winch']) expect(seen).toContain(what);
  });

  test('the same seed replays the same fight', () => {
    const play = () => {
      const rng = new SeededRng(99), log: string[] = [];
      const party = PREMADES.slice(0, 4).map(toCreature), foes = spawnGroup(['orc-veteran', 'goblin-pyro', 'wolf']);
      place(party, 0); place(foes, 16);
      fight(new Encounter(battlefield(new SeededRng(4)), [...party, ...foes], rng), (ev) => log.push(JSON.stringify(ev)));
      return log;
    };
    expect(play()).toEqual(play());
  });

  test('difficulty means something: the default party beats low fights and struggles with extreme ones', () => {
    const trials = 120;
    const rate = (threat: 'low' | 'extreme') => {
      let wins = 0;
      for (let seed = 1; seed <= trials; seed++) {
        const rng = new SeededRng(seed * 7);
        const party = PREMADES.slice(0, 4).map(toCreature), foes = spawnGroup(rollEncounter(Object.values(MONSTERS), threat, 4, 1, () => rng.next()));
        place(party, 0); place(foes, 16);
        if (fight(new Encounter(new Grid(20, 16), [...party, ...foes], rng), () => {}) === 'party') wins++;
      }
      return wins / trials;
    };
    const low = rate('low'), extreme = rate('extreme');
    console.log(`Autoplay win rate: low ${low.toFixed(2)}, extreme ${extreme.toFixed(2)}`);
    expect(low).toBeGreaterThan(0.85); expect(extreme).toBeLessThan(low - 0.2);
  });
});

describe('every ability runs', () => {
  test.each(Object.values(SPELLS).flatMap((s) => s.forms.map((_, i) => [s.name, s.id, i] as const)))('%s (%s form %i)', (_, id, i) => {
    for (let seed = 1; seed <= 25; seed++) {
      const w = hero('ilyrene'), m = hero('maren'), o = foe('orc-veteran', 0), z = foe('zombie-shambler', 1);
      m.hp = 5; o.reaction = false;
      Object.assign(w.caster!, { cantrips: [id], spells: [id], focusSpells: [id], focus: 1, spent: [] });
      const e = arena([[w, 5, 5], [m, 6, 5], [o, 5, 6], [z, 6, 6]], new SeededRng(seed));
      const a = actionsFor(e, w).find((x) => x.id === `cast:${id}:${i}`)!;
      expect(a.blocked).toBeNull();
      const targets = a.aim.kind === 'creature' ? e.creatures.filter((c) => a.aim.kind === 'creature' && a.aim.why(c) === null).slice(0, a.aim.count).map((c) => c.id) : undefined;
      if (targets) expect(targets.length).toBeGreaterThan(0);
      const { events } = act(e, w, a.id, targets ? { creatures: targets } : { point: { x: 7, y: 5 } });
      expect(events.some((x) => x.t === 'cast')).toBe(true); check(e);
    }
  });

  test('every action any premade is offered can be used', () => {
    const tried = new Set<string>();
    for (const p of PREMADES) for (let seed = 1; seed <= 6; seed++) {
      const ids = (() => { const c = hero(p.id); return actionsFor(arena([[c, 5, 5], [foe('orc-veteran'), 6, 5]]), c).map((a) => a.id); })();
      for (const id of ids) {
        const c = hero(p.id), ally = hero(p.id === 'maren' ? 'pip' : 'maren'), o = foe('orc-veteran');
        ally.hp = 4;
        const e = arena([[c, 5, 5], [o, 6, 5], [ally, 5, 6]], new SeededRng(seed));
        if (/^(twin-takedown|hunted-shot)$/.test(id)) o.effects.push({ id: 'prey', name: '', source: c.id });
        const a = actionsFor(e, c).find((x) => x.id === id);
        if (!a || a.blocked) continue;
        const pick = a.aim.kind === 'creature' ? e.creatures.find((x) => a.aim.kind === 'creature' && !a.aim.why(x)) : undefined;
        const spot = a.aim.kind === 'move' ? [...a.aim.walks().values()].at(-1)!.path.at(-1)! : { x: 6, y: 5 };
        if (a.aim.kind === 'creature' && !pick) continue;
        act(e, c, id, pick ? { creatures: [pick.id] } : { point: spot });
        check(e); tried.add(id);
      }
    }
    for (const id of ['stride', 'step', 'tumble', 'demoralize', 'feint', 'swap', 'hunt-prey', 'twin-feint', 'twin-takedown', 'sudden-charge', 'raise-shield', 'item:healing-potion', 'item:elixir-of-life']) expect(tried).toContain(id);
  });
});
