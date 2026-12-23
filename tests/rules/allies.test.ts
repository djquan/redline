import { describe, expect, test } from 'vitest';
import { decide } from '../../src/rules/ai';
import { alive, isHero } from '../../src/rules/creature';
import type { GameEvent, Goal } from '../../src/rules/encounter';
import type { Cast } from '../../src/rules/monster';
import { spawnGroup } from '../../src/rules/monster';
import { PREMADES } from '../../src/rules/premades';
import { type FightPlan, Timeline } from '../../src/game/timeline';

const party = (ids: string[], sworn: Record<string, string> = {}): FightPlan['party'] => ids.map((id, i) => ({ build: PREMADES.find((b) => b.id === id)!, at: { x: 3 + i, y: 13 }, ...(sworn[id] ? { sworn: sworn[id] } : {}) }));
const plan = (heroes: FightPlan['party'], foes: Cast[], seed: number, goal?: Goal): FightPlan => ({ scene: 'mall', time: 'day', seed, party: heroes, foes: foes.map((f, i) => ({ ...f, at: f.guest ? { x: 3 + i, y: 15 } : { x: 14, y: 11 + i } })), ...(goal ? { goal } : {}) });

/** Plays a fight out, with the computer standing in for the player, and reports everything that happened and everyone who was asked. */
function play(p: FightPlan, idle = false) {
  const t = new Timeline(p), events: GameEvent[] = [], asked = new Set<string>();
  while (!('winner' in t.step)) {
    if ('event' in t.step) { events.push(t.step.event); t.proceed(); continue; }
    const { ask } = t.step;
    asked.add(ask.id);
    t.answer(ask.kind === 'turn' ? (idle ? { action: 'end' } : decide(t.e, t.e.get(ask.id))) : true);
  }
  return { t, events, asked, winner: t.step.winner };
}
const seeds = Array.from({ length: 12 }, (_, i) => i * 31 + 3);
const WARDEN: Cast = { id: 'archer-sentry', name: 'Warden Vane', guest: true };

describe('somebody fighting beside you', () => {
  test('takes their own turns, on your side', () => {
    for (const seed of seeds) {
      const { t, asked, events } = play(plan(party(['maren', 'pip']), [WARDEN, { id: 'goblin-warrior' }, { id: 'goblin-warrior' }], seed)), vane = t.e.get('foe-0');
      expect(vane.side).toBe('party');
      expect(isHero(vane)).toBe(false);
      expect(asked.has('foe-0')).toBe(false);
      expect(t.heroes.map((c) => c.id)).toEqual(['maren', 'pip']);
      for (const ev of events) if (ev.t === 'swing' && ev.id === 'foe-0') expect(t.e.get(ev.target).side).toBe('foe');
    }
  });

  test('isn’t enough to carry on without you', () => {
    const { t, winner } = play(plan(party(['pip']), [{ ...WARDEN, hp: 200 }, { id: 'wolf' }, { id: 'wolf' }, { id: 'wolf' }, { id: 'wolf' }], 5), true);
    expect(winner).toBe('foe');
    expect(alive(t.e.get('foe-0'))).toBe(true);
  });

  test('doesn’t get tougher when the foes do', () => {
    const t = new Timeline({ ...plan(party(['maren']), [WARDEN, { id: 'wolf' }], 1), challenge: 'hard' }), [vane, wolf] = spawnGroup([WARDEN, 'wolf']);
    expect(t.e.get('foe-0').maxHp).toBe(vane!.maxHp);
    expect(t.e.get('foe-1').maxHp).toBeGreaterThan(wolf!.maxHp);
  });

  test('can be the one you have to keep alive', () => {
    const cast: Cast[] = [{ ...WARDEN, hp: 1 }, { id: 'wolf' }, { id: 'wolf' }], goal: Goal = { kind: 'hold', rounds: 6, guard: 'foe-0' };
    const all = seeds.map((seed) => play(plan(party(['maren']), cast, seed, goal), true)), lost = all.filter((x) => !alive(x.t.e.get('foe-0')));
    expect(lost.length).toBeGreaterThan(0);
    for (const x of lost) expect(x.winner).toBe('foe');
  });
});

describe('a companion on the other side', () => {
  const rival: Cast = { id: 'rival', build: PREMADES.find((b) => b.id === 'ilyrene')! };
  test('fights as themselves, and the player never moves them', () => {
    for (const seed of seeds) {
      const { t, asked, events } = play(plan(party(['maren', 'pip', 'brannoch']), [rival], seed)), her = t.e.get('foe-0');
      expect(her.name).toBe('Ilyrene Vash');
      expect(her.side).toBe('foe');
      expect(asked.has('foe-0')).toBe(false);
      expect(her.heroPoints).toBe(0);
      const cast = events.flatMap((ev) => (ev.t === 'cast' && ev.id === 'foe-0' ? [ev.spell] : [])).filter((s) => ['breathe-fire', 'fear'].includes(s));
      expect(cast.length).toBeLessThanOrEqual(2);
    }
  });
});

describe('two people who are sworn to each other', () => {
  const fight = (sworn: Record<string, string>) => seeds.map((seed) => play(plan(party(['pip', 'maren'], sworn), [{ id: 'orc-veteran' }, { id: 'orc-scrapper' }, { id: 'orc-scrapper' }], seed)));
  test('one goes down and the other stops being careful', () => {
    const all = fight({ maren: 'pip', pip: 'maren' }), raged = all.filter((x) => x.t.e.get('maren').effects.some((e) => e.id === 'sworn'));
    expect(raged.length).toBeGreaterThan(0);
    for (const x of raged) expect(x.events.some((ev) => ev.t === 'down' && ev.id === 'pip')).toBe(true);
  });
  test('nobody else minds', () => { for (const x of fight({})) expect(x.events.some((ev) => ev.t === 'log' && ev.text.includes('stops being careful'))).toBe(false); });
});
