// Bundle with the project's Rolldown before running. One JSON line per seeded ride.
// This exercises the real rules, not the renderer. The operator picks a policy and a range of route seeds.
import { board, clear, give, lineup, rider, stops } from '../../src/game/run.ts';
import { drink, passageOf, settle } from '../../src/game/aboard.ts';
import { Timeline } from '../../src/game/timeline.ts';
import { BOONS } from '../../src/rules/boons.ts';
import { SeededRng } from '../../src/rules/core.ts';
import { MONSTERS } from '../../src/rules/data/monsters.ts';
import { PREMADES } from '../../src/rules/premades.ts';
import { SCENES, seat } from '../../src/world/scenes.ts';
import { autoplay } from '../../tests/rules/harness.ts';

const from = Number(process.argv[2] || 1), count = Number(process.argv[3] || 24);
const parties = process.argv[2] === 'solo' ? [] : (process.argv[4] || '4,3,2,1').split(',').map(Number);
const policies = (process.argv[5] || 'left,right,express-left').split(',');
export function prepare(run) {
  if (run.found) {
    const boon = BOONS[run.found];
    const at = run.riders.findIndex(r => boon.fits(rider(r)));
    give(run, at < 0 ? null : at);
  }
  if (run.aboard) {
    settle(run, passageOf(run).ways.at(-1).id);
    if (run.found || (run.aboard && !run.aboard.way)) throw Error('Check the interlude policy');
    run.aboard = null;
  }
  for (const [i, r] of run.riders.entries()) {
    const c = rider(r);
    if (c.hp < c.maxHp * 0.6) drink(run, i);
  }
}

export function fight(run, roll, finalHP) {
  const stop = stops(run)[run.at], scene = SCENES[stop.scene];
  const { foes, goal } = lineup(stop, run.express);
  if (finalHP && stop.reward.kind === 'end') foes[0].hp = finalHP;
  const allies = seat(scene, 'party', run.riders.map(() => 1), roll);
  const enemies = seat(scene, 'foes', foes.map(f => MONSTERS[f.id].size === 'large' ? 2 : 1), roll, allies);
  const t = new Timeline({
    scene: scene.id, time: stop.time, goal, twist: stop.twist, challenge: run.challenge,
    seed: run.seed * 100 + run.cleared,
    party: run.riders.map((r, i) => ({ ...structuredClone(r), at: allies[i] })),
    foes: foes.map((f, i) => ({ ...f, at: enemies[i] })),
  });
  const choose = autoplay(t.e);
  let hurt = 0, downs = 0, healed = 0, beforeActing = 0, actions = 0, calls = 0;
  for (let n = 0; !('winner' in t.step); n++) {
    if (n > 15000) throw Error('Unfinished fight in ' + scene.id + ' at stop ' + (run.cleared + 1));
    if ('event' in t.step) {
      const ev = t.step.event;
      if (ev.t === 'called') calls++;
      if (ev.t === 'down' && t.e.get(ev.id).side === 'party') {
        downs++;
        if (!actions) beforeActing++;
      }
      if (ev.t === 'hurt' && t.e.get(ev.id).side === 'party') hurt += ev.dealt;
      if (ev.t === 'healed' && t.e.get(ev.id).side === 'party') healed += ev.amount;
      t.proceed();
    } else {
      if (t.step.ask.kind === 'turn') actions++;
      t.answer(choose(t.step.ask));
    }
  }
  const won = t.step.winner === 'party';
  if (won) clear(run, t.heroes);
  return { won, scene: scene.id, goal: goal.kind, foes: stop.foes, twist: stop.twist, rounds: t.e.round,
    hurt, downs, beforeActing, healed, actions, calls, boss: t.e.get('foe-0').hp };
}

let errors = 0;
for (let seed = from; seed < from + count; seed++) for (const size of parties) for (const policy of policies) {
  const run = board(PREMADES.slice(0, size), seed, null, policy === 'express-left');
  const rng = new SeededRng(10000 + seed), fights = [];
  try {
    for (let i = 0; i < 6; i++) {
      prepare(run);
      run.at = policy === 'right' && i < 5 ? 1 : 0;
      const result = fight(run, () => rng.next());
      fights.push(result);
      if (!result.won) break;
    }
    console.log(JSON.stringify({ seed, size, policy, fights }));
  } catch (e) {
    errors++;
    console.log(JSON.stringify({ seed, size, policy, fights, error: e.stack }));
  }
}
if (process.argv[2] === 'solo') {
  const health = (process.argv[4] || '6,9,12,15,18').split(',').map(Number);
  const express = process.argv[5] === 'express';
  // Match the opponents, die seed, starting cells and starting health. Only the driver's HP differs.
  for (let seed = 1; seed <= count; seed++) for (const hero of PREMADES) for (const ticket of [0, 1]) {
    const run = board([hero], seed, null, express), rng = new SeededRng(10000 + seed);
    const prefix = [];
    for (let i = 0; i < 5; i++) {
      prepare(run);
      run.at = ticket;
      const result = fight(run, () => rng.next());
      prefix.push(result);
      if (!result.won) break;
    }
    const ends = [];
    if (run.cleared === 5) {
      prepare(run);
      run.at = 0;
      const rolls = [];
      for (const hp of health) {
        let at = 0;
        const roll = () => rolls[at++] ?? (rolls[at - 1] = rng.next());
        ends.push({ hp, ...fight(structuredClone(run), roll, hp) });
      }
    }
    console.log(JSON.stringify({ seed, hero: hero.id, ticket, express, cleared: run.cleared, prefix, ends }));
  }
}
if (errors) process.exitCode = 1;
