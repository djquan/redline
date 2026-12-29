import { describe, expect, test } from 'vitest';
import { type Command, actionsFor } from '../../src/rules/actions';
import { decide } from '../../src/rules/ai';
import type { Build } from '../../src/rules/character';
import { SeededRng } from '../../src/rules/core';
import type { Creature } from '../../src/rules/creature';
import type { Encounter } from '../../src/rules/encounter';
import { type Cast, type Challenge, fit, introduce, spawnGroup } from '../../src/rules/monster';
import { PREMADES } from '../../src/rules/premades';
import { Timeline } from '../../src/game/timeline';
import { ENDINGS, hands } from '../../src/story/finale';
import { SEATS, World, buildOf, newTale } from '../../src/story/world';
import { SCENES, seat } from '../../src/world/scenes';
import { type Fight, type Lean, cruel, flirty, kind, read } from './reader';

const post: Lean = (cs, w) =>
  ['investigate', 'return', 'two-rings', 'yard', 'show-receipt', 'forward', 'post'].find(id => cs.some(c => c.id === id)) ?? kind(cs, w);
const LEANS: [string, Lean | undefined, number][] = [['at random', undefined, 0.6], ['kindly', kind, 0.9], ['ruthlessly', cruel, 0.6], ['with a wandering eye', flirty, 0.8], ['badly', undefined, 0], ['following the mail', post, 0.7], ['coldly, but in love', (cs, w) => cruel(cs, w) ?? cs.find((c) => c.id === 'love')?.id ?? flirty(cs, w), 0.8]];
const every = async (runs: number, lean?: Lean, luck = 0.6) => Promise.all(Array.from({ length: runs }, (_, i) => read(i * 13 + 1, { ...(lean ? { lean } : {}), luck })));

describe('the story', () => {
  test.each(LEANS)('holds together read %s, a hundred and fifty times', async (_, lean, luck) => {
    const all = await every(150, lean, luck);
    expect([...new Set(all.flatMap((r) => r.problems))]).toEqual([]);
  });

  test('every ending can happen, and so can full trains, empty camps and love', async () => {
    const all = (await Promise.all(LEANS.map(([, lean, luck]) => every(150, lean, luck)))).flat();
    // Spare Vell, keep him alive through the crypt, then accept his offer at camp.
    const lecture = await read(2, {
      luck: 1,
      visit: ids => ids.find(id => id === 'vell'),
      lean: (cs, w) => ['vell', 'stop', 'ask', 'yes'].find(id => cs.some(c => c.id === id)) ?? kind(cs, w),
    });
    expect(lecture.problems).toEqual([]);
    expect(lecture.tale.flags).toContain('vell-relief');
    expect(lecture.tale.ending).toBe('dean');
    const seen = [...all, lecture].map(r => r.tale);
    const endings = Object.fromEntries(Object.keys(ENDINGS).map((id) => [id, seen.filter((t) => t.ending === id).length]));
    process.stdout.write(`${JSON.stringify(endings)}\n`);
    for (const [id, times] of Object.entries(endings)) expect(times, id).toBeGreaterThan(0);
    for (const b of PREMADES) {
      const bonds = seen.map((t) => t.bonds[b.id as 'maren']);
      expect(bonds.some((x) => x.heart === 'together'), `${b.name} in love`).toBe(true);
      expect(bonds.some((x) => x.standing === 'gone'), `${b.name} leaves`).toBe(true);
      expect(bonds.some((x) => x.standing === 'dead'), `${b.name} dies`).toBe(true);
    }
  });

  test('nobody fills the train without being told what it is for', async () => {
    const full = (await every(150, cruel)).filter((r) => new World(r.tale).full);
    expect(full.length).toBeGreaterThan(20);
    for (const { tale } of full) { expect(tale.flags).toContain('cause'); expect(['nonstop', 'exchange', 'relieved']).toContain(tale.ending); }
  });

  test('a ruthless hero who sticks with it gets what they paid for', async () => {
    const stuck = (await every(150, cruel)).filter((r) => r.tale.flags.includes('cause'));
    expect(stuck.filter((r) => new World(r.tale).full).length / stuck.length).toBeGreaterThan(0.8);
  });

  test('a lie about the bridge costs you a hand on the door', async () => {
    const lied = (await Promise.all(LEANS.map(([, lean, luck]) => every(150, lean, luck)))).flat().filter((r) => r.tale.flags.includes('bridge-lied'));
    expect(lied.length).toBeGreaterThan(0);
    for (const { tale } of lied) { const w = new World(structuredClone(tale)), before = hands(w); w.unflag('bridge-lied'); w.bond('brannoch').regard = 5; if (w.ours('brannoch')) expect(hands(w)).toBe(before + 1); }
  });

  test('what you did at a local stop comes back later, and only if you did it', async () => {
    const all = (await Promise.all(LEANS.map(([, lean, luck]) => every(150, lean, luck)))).flat();
    const LATER: [string, RegExp][] = [
      ['crown', /very small crown on Hob’s bar/], ['aldis', /put me under the gate|shoved me under the gate|had it welded open/], ['hessa-met', /drank the other cup/], ['hessa-forgave', /my girl from the gate|You shouted, then/], ['maren-saw', /two of us under it/],
      ['vreka-park', /They’ve got a bench|sits on a bench in Rock Creek Park/], ['vreka-home', /sitting in the old man’s chair/], ['abernathy', /There’s that hat! Is this it, dear/], ['linnet', /empty for eleven years/], ['alighted', /ought to come back and help/],
    ];
    for (const [flag, line] of LATER) {
      const did = all.filter((r) => r.tale.flags.includes(flag)), heard = all.filter((r) => r.lines.some((l) => line.test(l)));
      expect(heard.length, `${flag} comes back`).toBeGreaterThan(0);
      expect(heard.filter((r) => !did.includes(r)), `${flag} out of nowhere`).toEqual([]);
    }
    expect(Math.max(...all.map((r) => r.fights.filter((f) => f.chapter === 'local').length))).toBe(2);
  });

  test('paying with a friend leaves a gap at the fire, and the street remembers who you spared', async () => {
    const all = (await Promise.all(LEANS.map(([, lean, luck]) => every(150, lean, luck)))).flat(), says = (r: (typeof all)[0], line: RegExp) => r.lines.some((l) => line.test(l));
    const gaps = /lying face down by the fire|put out two cups, from habit|how she did it|checking their pockets|asked him for that|top page says “Method,”/;
    const paid = all.filter((r) => r.tale.flags.some((f) => f.startsWith('paid-')));
    expect(paid.length).toBeGreaterThan(0);
    expect(all.filter((r) => says(r, gaps)).length).toBe(paid.length);
    expect(paid.every((r) => says(r, gaps) && says(r, /what happened to your friend/))).toBe(true);
    for (const [line, flag] of [[/and he put it down\. I’ve only had a month/, 'vell-spared'], [/I had four, too\./, 'riders-saved']] as const) {
      const heard = all.filter((r) => says(r, line));
      expect(heard.length, flag).toBeGreaterThan(0);
      for (const r of heard) { expect(r.tale.flags).toContain(flag); expect(r.tale.flags).toContain('street-peace'); }
    }
  });

  test('somebody you passed over can still turn your head, and it costs you the one you chose', async () => {
    const all = (await Promise.all(LEANS.map(([, lean, luck]) => every(150, lean, luck)))).flat();
    expect(all.some((r) => r.lines.some((l) => l.includes('Neither of you says the name.')) && r.tale.deeds.some((x) => /^You left \w+ for \w+\.$/.test(x)))).toBe(true);
  });

  test('the man who got off comes back to hold the door', () => {
    const w = new World(newTale(PREMADES[0]!)), before = hands(w);
    w.flag('alighted');
    expect(hands(w)).toBe(before + 1);
  });

  test('putting it down and picking it up again changes nothing', async () => {
    for (let seed = 1; seed <= 60; seed++) {
      const whole = await read(seed), broken = await read(seed, { quit: 0.15 });
      expect(broken.problems).toEqual([]);
      expect(broken.tale).toEqual(whole.tale);
      expect(broken.lines).toEqual(whole.lines);
    }
  });
});

describe('companions', () => {
  const world = () => { const w = new World(newTale(PREMADES[0]!)); for (const m of ['maren', 'pip', 'grukka', 'brannoch'] as const) w.join(m); return w; };
  test('three come along and the rest wait at camp', () => { const w = world(); expect(w.beside).toHaveLength(3); expect(w.bond('brannoch').standing).toBe('camp'); w.muster(['brannoch']); expect(w.beside).toEqual(['brannoch']); expect(w.mates).toHaveLength(4); });
  test('only the ones who were there have an opinion', () => { const w = world(); w.judged({ maren: -2, brannoch: -2 }); expect(w.bond('maren').regard).toBe(-2); expect(w.bond('brannoch').regard).toBe(0); });
  test('somebody you’ve just met remembers it once they join', () => { const w = world(); w.regard('ilyrene', 2); expect(w.hear().join()).not.toContain('Ilyrene'); expect(w.trusts('ilyrene')).toBe(false); w.join('ilyrene'); w.regard('ilyrene', 1); expect(w.trusts('ilyrene')).toBe(true); });
  test('the last seat is yours, however many die', () => { const w = world(); w.board(30); expect(w.seats).toBe(1); expect(w.full).toBe(true); w.board(1); expect(w.tale.aboard).toBe(SEATS - 1); });
  test('somebody who has had enough says so before they go', () => { const w = world(); w.regard('pip', -4); expect(w.fedUp('pip')).toBe(true); expect(w.ours('pip')).toBe(true); });
  test('the dead stay out of the party, and out of love', () => { const w = world(); w.heart('pip', 'together'); w.part('pip', 'dead'); expect(w.sweetheart).toBeNull(); expect(w.party().map((b) => b.id)).not.toContain('pip'); w.muster(['pip', 'maren']); expect(w.beside).toEqual(['maren']); });
});

type Player = (e: Encounter, c: Creature) => Command;
/** Someone who has never played: walks up to whoever is nearest and swings the first weapon until the actions run out. They do go for the leader the screen tells them to stop. */
const beginner: Player = (e, c) => {
  const actions = actionsFor(e, c).filter((a) => !a.blocked), up = actions.find((a) => a.id === 'stand');
  if (up) return { action: up.id };
  const { goal } = e, foes = e.enemies(c).sort((a, b) => (goal.kind === 'leader' ? Number(b.id === goal.id) - Number(a.id === goal.id) : 0) || e.gap(c, a) - e.gap(c, b));
  if (!foes[0]) return { action: 'end' };
  for (const f of foes) { const hit = actions.find((a) => a.id.startsWith('strike:') && a.aim.kind === 'creature' && !a.aim.why(f)); if (hit) return { action: hit.id, target: { creatures: [f.id] } }; }
  const walks = [...e.walks(c, e.speed(c)).values()].filter((w) => w.cost > 0), near = walks.sort((a, b) => e.gap(c, foes[0]!, a.path.at(-1)!) - e.gap(c, foes[0]!, b.path.at(-1)!))[0];
  return near && actions.some((a) => a.id === 'stride') ? { action: 'stride', target: { point: near.path.at(-1)! } } : { action: 'end' };
};

function winRate(f: Fight, party: Build[], runs: number, play: Player = decide, challenge: Challenge = 'normal') {
  const foes: Cast[] = fit(f.foes, party.length, f.level), w = new World(newTale(party[0]!));
  for (let i = 1; i < f.level; i++) w.grow({});
  let wins = 0;
  for (let i = 0; i < runs; i++) {
    const rng = new SeededRng(i * 31 + 5), s = SCENES[f.scene]!, taken: { x: number; y: number }[] = [];
    const put = (side: 'party' | 'foes', sizes: number[]) => { const at = seat(s, side, sizes, () => rng.next(), taken); taken.push(...at); return at; };
    const at = put('party', party.map(() => 1)), bodies = spawnGroup(foes), spots = bodies.map((b) => put(b.side === 'party' ? 'party' : 'foes', [b.size === 'large' ? 2 : 1])[0]!);
    const t = new Timeline({ scene: f.scene, time: f.time, seed: i * 31 + 5, challenge, party: party.map((build, k) => ({ build: w.grown(build), at: at[k]! })), foes: foes.map((x, k) => ({ ...x, at: spots[k]! })), ...(f.goal ? { goal: f.goal } : {}), ...(f.twist ? { twist: f.twist } : {}) });
    while (!('winner' in t.step)) { if ('event' in t.step) t.proceed(); else { const { ask } = t.step; t.answer(ask.kind === 'turn' ? play(t.e, t.e.get(ask.id)) : true); } }
    if (t.step.winner === 'party') wins++;
  }
  return wins / runs;
}

/** One of every fight the story can hold, told apart by who is in it. Friends who turn on you are left out, because how that goes depends on who they are. */
async function fights() {
  const found = new Map<string, Fight>();
  for (const r of (await Promise.all(LEANS.map(([, lean, luck]) => every(60, lean, luck)))).flat()) for (const f of r.fights) if (!f.foes.some((x) => x.build)) found.set(`${f.chapter}: ${f.foes.map((x) => x.name ?? x.id).join(', ')}`, f);
  return [...found];
}

describe('the fights', () => {
  const four = PREMADES.slice(0, 4), you = PREMADES[0]!;
  test('four can win every one, a beginner more often than not, and Gentle nearly always', async () => {
    const rates = (await fights()).map(([name, f]) => ({ name, rate: winRate(f, four, 30), beginner: winRate(f, four, 30, beginner), gentle: winRate(f, four, 30, beginner, 'easy') }));
    process.stdout.write(`${rates.map((r) => JSON.stringify(r)).join('\n')}\n`);
    for (const r of rates) { expect.soft(r.rate, r.name).toBeGreaterThan(0.8); expect.soft(r.beginner, r.name).toBeGreaterThan(0.4); expect.soft(r.gentle, r.name).toBeGreaterThan(0.8); }
  });

  test('three, two, or one still have a chance', async () => {
    const rates = (await fights()).map(([name, f]) => ({ name, three: winRate(f, [you, buildOf('brannoch'), buildOf('grukka')], 30), two: winRate(f, [you, buildOf('brannoch')], 30), one: winRate(f, [you], 30) }));
    process.stdout.write(`${rates.map((r) => JSON.stringify(r)).join('\n')}\n`);
    for (const r of rates) { expect.soft(r.three, r.name).toBeGreaterThan(0.6); expect.soft(r.two, r.name).toBeGreaterThan(0.4); expect.soft(r.one, r.name).toBeGreaterThan(0.25); }
  });

  test('holding the platform takes more than standing there', async () => {
    const hold = (await fights()).find(([, f]) => f.chapter === 'farragut' && f.goal?.kind === 'hold' && f.goal.rounds === 6)![1];
    expect(hold.goal).toEqual({ kind: 'hold', rounds: 6, guard: 'foe-1' });
    for (const size of [1, 2, 3, 4]) {
      const guard = spawnGroup(fit(hold.foes, size, hold.level))[1]!;
      expect(guard).toMatchObject({ name: 'Denise Okafor', guest: true, attacks: [], speed: 0 });
      expect(guard.duty).toContain('crank');
    }
    expect(winRate(hold, four, 60, () => ({ action: 'end' }))).toBeLessThan(0.3);
  });
});

test('Thornwood has a separate, optional find after the fight, even across interruptions', async () => {
  const visit = (ids: string[]) => ids.includes('chest') ? 'chest' : undefined;
  const opened = await read(11, { visit, quit: 0.4 });
  expect(opened.tale.finds.you).toContain('boots');
  expect(opened.tale.deeds.filter(s => s.includes('Thornwood chest'))).toHaveLength(1);
  const skipped = await read(11, { visit: ids => ids.includes('down') ? 'down' : undefined });
  expect(skipped.tale.flags).not.toContain('thornwood-chest');
});

test.each([0, 1])('only deciphering Vell’s sheet gives you the route at the toll, luck %i', async luck => {
  const route = (quit: number) => read(7, {
    luck, quit,
    lean: (cs, w) => {
      if (cs.some(c => c.id === 'what' && c.check)) return 'what';
      if (cs.some(c => c.id === 'stop' && c.check)) return 'stop';
      if (cs.some(c => c.id === 'ask')) return 'ask';
      if (cs.some(c => c.id === 'rite')) return luck ? 'map' : 'half';
      return kind(cs, w);
    },
  });
  const whole = await route(0);
  expect(whole.problems).toEqual([]);
  expect(whole.tale.flags.includes('knows-map')).toBe(!!luck);
  expect(whole.lines.some(line => line.includes('blot of ink'))).toBe(!luck);
  expect(whole.lines.some(line => line.includes('folded sheet of colored lines'))).toBe(!!luck);
  expect(whole.fights.find(f => f.chapter === 'mall')?.foes).toHaveLength(luck ? 3 : 4);
  const resumed = await route(0.3);
  expect(resumed.tale).toEqual(whole.tale);
  expect(resumed.lines).toEqual(whole.lines);
});

test.each(['read', 'not'])('Vell remembers how the volunteers left the crypt through interruptions (%s)', async answer => {
  const trip = (quit: number) => read(3, {
    quit, luck: 1,
    visit: ids => ids.find(id => id === 'vell'),
    lean: (cs, w) => {
      if (cs.some(c => c.id === 'help') && cs.some(c => c.id === 'stop')) return 'help';
      if (cs.some(c => c.id === 'read') && cs.some(c => c.id === 'not')) return answer;
      if (cs.some(c => c.id === 'lie')) return 'out';
      return ['vell', 'ask'].find(id => cs.some(c => c.id === id)) ?? kind(cs, w);
    },
  });
  const whole = await trip(0);
  expect(whole.problems).toEqual([]);
  expect(whole.lines.some(s => s.includes('two seats left side by side'))).toBe(answer === 'read');
  expect(whole.lines.some(s => s.includes('voice that thanked Tomas'))).toBe(answer === 'read');
  expect(whole.lines.some(s => s.includes('hear Lisbet on the stairs'))).toBe(answer === 'not');
  expect(whole.tale.deeds).toContain('You turned back from filling the train.');
  const continued = await trip(0.35);
  expect(continued.tale).toEqual(whole.tale);
  expect(continued.lines).toEqual(whole.lines);
});

test.each([
  ['heal', 'let me loosen that'],
  ['calm', 'five minutes alone'],
  ['yes', 'Washington, D.C. It’s Tuesday'],
])('Denise answers what you actually said at the gate · %s', async (reply, answer) => {
  const trip = await read(74, {
    luck: 0,
    lean: (cs, w) => cs.some(c => c.id === 'heal') && cs.some(c => c.id === 'calm') ? reply : kind(cs, w),
  });
  expect(trip.problems).toEqual([]);
  const explanation = trip.lines.findIndex(line => line.includes('Same little wave'));
  expect(trip.lines[explanation - 1]).toContain(answer);
  expect(trip.lines[explanation + 1]).toContain('empty hand');
});

test.each([0, 1])('trust at the gate opens another way back for Ray, luck %i', async luck => {
  const route = (quit: number) => read(74, {
    luck, quit,
    lean: (cs, w) => {
      if (cs.some(c => c.id === 'heal') && cs.some(c => c.id === 'calm')) return 'heal';
      if (cs.some(c => c.id === 'back') && cs.some(c => c.id === 'leave')) {
        expect(cs.some(c => c.id === 'announce')).toBe(!!luck);
        return luck ? 'announce' : 'back';
      }
      return kind(cs, w);
    },
  });
  const whole = await route(0);
  expect(whole.problems).toEqual([]);
  expect(whole.fights.filter(f => f.chapter === 'farragut')).toHaveLength(luck ? 1 : 2);
  expect(whole.tale.flags.includes('boarding-call')).toBe(!!luck);
  if (luck) {
    expect(whole.tale.flags).toContain('riders-saved');
    expect(whole.tale.flags).not.toContain('riders-lost');
    expect(whole.tale.deeds.filter(s => s.includes('boarding call'))).toHaveLength(1);
    expect(whole.lines.some(s => s.includes('kept the line moving'))).toBe(true);
  }
  const resumed = await route(0.35);
  expect(resumed.tale).toEqual(whole.tale);
  expect(resumed.lines).toEqual(whole.lines);
});

test('turning down a companion changes their arrival at camp, even after interruptions', async () => {
  const route = (quit: number) => {
    const calls = ['maren', 'brannoch', 'grukka', 'pip', 'vane', 'road'];
    const replies = ['what', 'no', 'pray', 'no', 'boots', 'no', 'buy', 'no', 'yes', 'go'];
    return read(83, {
      quit,
      visit: ids => ids.includes(calls[0]!) ? calls.shift() : undefined,
      lean: (cs, w) => cs.some(c => c.id === replies[0]) ? replies.shift() : kind(cs, w),
    });
  };
  const whole = await route(0);
  expect(whole.problems).toEqual([]);
  expect(whole.lines.join(' ')).not.toContain('You’ll not have noticed me.');
  for (const part of ['left me to it', 'finished the broth', 'You said you’d rather', 'both hands in my pockets']) {
    expect(whole.lines.filter(line => line.includes(part))).toHaveLength(1);
  }
  const continued = await route(0.3);
  expect(continued.tale).toEqual(whole.tale);
  expect(continued.lines).toEqual(whole.lines);
});

test('the change of watch is learned, optional and remembered on M Street', async () => {
  const route = (learn: boolean, relieve: boolean, quit = 0) => read(11, {
    quit,
    visit: ids => [learn ? 'tern' : '', 'road', 'vane', 'chest', 'stone', 'down'].find(id => ids.includes(id)),
    lean: (cs, w) => ['knock', relieve ? 'relieve' : 'stand-watch', 'fight', 'go'].find(id => cs.some(c => c.id === id)) ?? kind(cs, w),
  });
  const quiet = await route(true, true);
  expect(quiet.problems).toEqual([]);
  expect(quiet.fights.some(f => f.chapter === 'thornwood')).toBe(false);
  expect(quiet.tale.flags).toEqual(expect.arrayContaining(['watch-relieved', 'goblin-friends', 'watch-whistle']));
  expect(quiet.lines.some(line => line.includes('let the dead go home'))).toBe(true);
  expect(quiet.lines.some(line => line.includes('fought for OUR stairs'))).toBe(false);
  expect((await route(true, true, 0.4)).tale).toEqual(quiet.tale);
  for (const learn of [true, false]) {
    const result = await route(learn, !learn, 0.25);
    expect(result.problems).toEqual([]);
    expect(result.tale.flags).not.toContain('watch-relieved');
    const fight = result.fights.find(f => f.chapter === 'thornwood')!;
    expect(fight.foes.find(f => f.name === 'Dreg')?.guest ?? false).toBe(learn);
  }
});

test('loot counts hostiles independently of allied deaths, failed attempts and empty victories', () => {
  const w = new World(newTale(PREMADES[0]!));
  w.afterFight({ falls: 2, defeated: 2, living: 1, fallen: ['Friendly guard'] });
  expect(w.tale.silver).toBe(6);
  expect(w.tale.falls).toBe(2);
  expect(w.hear()).toEqual(['Battle loot · +6 silver']);
  w.afterFight({ falls: 0, defeated: 0, living: 1, fallen: ['Friendly guard'] });
  w.afterFight({ falls: 1, yielded: true, living: 0, fallen: [] });
  expect(w.tale.silver).toBe(6);
  expect(w.hear()).toEqual([]);
});

test('a solo hero meets the named witnesses without extra attackers or advance warning of reinforcements', () => {
  const cast = [
    { id: 'archer-sentry', name: 'Warden Vane' }, { id: 'cultist', name: 'Warden Coyle' },
    { id: 'cultist' }, { id: 'cultist', name: 'Late arrival', round: 2 },
  ];
  for (const size of [1, 2, 3, 4]) {
    const seen = introduce(cast, size, 2), fight = fit(cast, size, 2);
    expect(seen.slice(0, fight.length)).toEqual(fight);
    expect(seen.filter(c => c.name === 'Warden Coyle')).toHaveLength(1);
  }
  expect(introduce(cast, 1).map(c => c.name)).toEqual(['Warden Vane', 'Warden Coyle']);
  expect(fit(cast, 1)).toHaveLength(1);
});
