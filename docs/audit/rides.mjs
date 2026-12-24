// Run from the repository root using the commands in playtest.md.
import { board, clear, give, lineup, rider, stops } from '../../src/game/run.ts';
import { drink, passageOf, settle } from '../../src/game/aboard.ts';
import { Timeline } from '../../src/game/timeline.ts';
import { BOONS } from '../../src/rules/boons.ts';
import { SeededRng } from '../../src/rules/core.ts';
import { MONSTERS, threatOf, xpValue } from '../../src/rules/data/monsters.ts';
import { PREMADES } from '../../src/rules/premades.ts';
import { SCENES, seat } from '../../src/world/scenes.ts';
import { autoplay } from '../../tests/rules/harness.ts';

const party = PREMADES.slice(0, 4);

function prepare(run) {
  if (run.found) {
    const boon = BOONS[run.found];
    give(run, run.riders.findIndex(r => boon.fits(rider(r))));
  }
  if (run.aboard) {
    settle(run, passageOf(run).ways.at(-1).id);
    if (run.found || (run.aboard && !run.aboard.way)) throw Error('Review interlude policy');
    run.aboard = null;
  }
  for (const [i, r] of run.riders.entries()) {
    const c = rider(r);
    if (c.hp < c.maxHp * 0.6) drink(run, i);
  }
}

function fight(run, random) {
  const stop = stops(run)[run.at];
  const scene = SCENES[stop.scene];
  const { foes, goal } = lineup(stop, run.express);
  const allies = seat(scene, 'party', party.map(() => 1), random);
  const enemies = seat(scene, 'foes', foes.map(f => MONSTERS[f.id].size === 'large' ? 2 : 1), random, allies);
  const t = new Timeline({
    scene: scene.id, time: stop.time, goal, twist: stop.twist, challenge: run.challenge,
    seed: run.seed * 100 + run.cleared,
    party: run.riders.map((r, i) => ({ ...structuredClone(r), at: allies[i] })),
    foes: foes.map((f, i) => ({ ...f, at: enemies[i] })),
  });
  const choose = autoplay(t.e);
  let hit = false, down = false;
  for (let n = 0; !('winner' in t.step); n++) {
    if (n > 15000) throw Error('Fight did not finish');
    if ('event' in t.step) {
      const ev = t.step.event;
      if (ev.t === 'down') down = true;
      if (ev.t === 'hurt' && ev.dealt > 0 && t.e.get(ev.id).side === 'party') hit = true;
      t.proceed();
    } else t.answer(choose(t.step.ask));
  }
  const won = t.step.winner === 'party';
  if (won) clear(run, t.heroes);
  return { won, hit, down, rounds: t.e.round };
}

for (const policy of ['left', 'right', 'express-left']) {
  const results = Array.from({ length: 6 }, () => []);
  for (let seed = 1; seed <= 24; seed++) {
    const run = board(party, seed, null, policy === 'express-left');
    const rng = new SeededRng(10000 + seed);
    for (const [i, batch] of results.entries()) {
      prepare(run);
      run.at = policy === 'right' && i < 5 ? 1 : 0;
      const result = fight(run, () => rng.next());
      batch.push(result);
      if (!result.won) break;
    }
  }
  console.table(results.map((batch, i) => ({
    policy, stop: i + 1, played: batch.length, won: batch.filter(x => x.won).length,
    unhurt: batch.filter(x => !x.hit).length, noDowns: batch.filter(x => !x.down).length,
    rounds: (batch.reduce((sum, x) => sum + x.rounds, 0) / batch.length).toFixed(1),
  })));
}

for (let size = 1; size <= 4; size++) {
  const counts = {};
  for (let seed = 1; seed <= 100; seed++) {
    for (const s of stops(board(party.slice(0, size), seed))) {
      const xp = s.foes.reduce((total, id) => total + xpValue(MONSTERS[id].level, 1), 0);
      const key = [s.threat, threatOf(xp, size), xp].join(' / ');
      counts[key] = (counts[key] ?? 0) + 1;
    }
  }
  console.log(size, 'heroes, ticket / calculated / XP', counts);
}
