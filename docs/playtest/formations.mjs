// Matched openings on the second regular ticket at stops two to five.
// Recreate the party and consume the same placement draws for each deployment.
import { board, stops, lineup, rider } from '../../src/game/run.ts';
import { positions, automatic } from '../../src/game/formation.ts';
import { Timeline } from '../../src/game/timeline.ts';
import { randomBuild, PREMADES } from '../../src/rules/premades.ts';
import { spawnGroup } from '../../src/rules/monster.ts';
import { SeededRng } from '../../src/rules/core.ts';
import { SCENES, seat } from '../../src/world/scenes.ts';
import { autoplay } from '../../tests/rules/harness.ts';

const n = Number(process.argv[2] ?? 1700), first = Number(process.argv[3] ?? 45131);

function opening(size, challenge, mode, i) {
  const rng = new SeededRng(first + i), roll = () => rng.next();
  const crew = [randomBuild('you', roll), ...Array.from({ length: size - 1 }, (_, j) => PREMADES[(j + i) % PREMADES.length])];
  const run = board(crew, first + i, null, false, challenge);
  run.cleared = 1 + i % 4;
  for (const r of run.riders) r.state.hp = Math.ceil(rider(r).maxHp * 0.75);
  const stop = stops(run)[1], { foes, goal } = lineup(stop);
  const scene = SCENES[stop.scene], order = automatic(run.riders.map(rider));
  if (mode === 'reversed') order.reverse();
  const marks = mode === 'auto' ? [] : positions(scene, { order, spacing: mode === 'reversed' ? 'close' : mode });
  const at = seat(scene, 'party', crew.map(() => 1), roll, [], marks);
  if (mode === 'auto') {
    const [q] = seat(scene, 'foes', [1], () => 0.5), gap = p => Math.hypot(p.x - q.x, p.y - q.y);
    at.sort((a, b) => gap(a) - gap(b));
  }
  const enemy = seat(scene, 'foes', spawnGroup(foes).map(c => c.size === 'large' ? 2 : 1), roll, at);
  return new Timeline({
    scene: stop.scene, time: stop.time, challenge, seed: Math.floor(roll() * 2 ** 31), goal, twist: stop.twist ?? undefined,
    party: run.riders.map(r => ({ ...r, at: at[order.indexOf(r.build.id)] })),
    foes: foes.map((f, j) => ({ ...f, at: enemy[j] })),
  });
}

for (const size of [4, 2]) for (const challenge of ['normal', 'hard']) {
  const stats = ['auto', 'close', 'spread', 'reversed'].map(mode => ({ size, challenge, mode, n, wins: 0, near: 0 }));
  for (let i = 0; i < n; i++) {
    let seed;
    for (const row of stats) {
      const t = opening(size, challenge, row.mode, i);
      seed ??= t.plan.seed;
      if (t.plan.seed !== seed) throw Error('Unmatched encounter at seed ' + (first + i));
      const heroes = t.heroes, choose = autoplay(t.e);
      row.near += heroes.filter(c => heroes.some(x => x !== c && t.e.inReach(c, x, 5))).length;
      for (let j = 0; !('winner' in t.step); j++) {
        if (j > 24000) throw Error('Stalled encounter at seed ' + (first + i));
        if ('event' in t.step) t.proceed();
        else t.answer(choose(t.step.ask));
      }
      if (t.step.winner === 'party') row.wins++;
    }
  }
  for (const row of stats) console.log(JSON.stringify(row));
}
