// Report the conditional chance of winning at Fort Totten, among those who arrived.
import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';

const groups = new Map();
for await (const line of createInterface({ input: createReadStream(process.argv[2]) })) {
  if (!line.trim()) continue;
  const row = JSON.parse(line);
  const name = row.hero + (row.ticket ? ' · finds' : ' · rest');
  if (!groups.has(name)) groups.set(name, { trips: 0, finals: new Map(), before: 0 });
  const group = groups.get(name);
  group.trips++;
  group.before += row.prefix.filter(f => !f.won && !f.actions).length;
  for (const f of row.ends) {
    if (!group.finals.has(f.hp)) group.finals.set(f.hp, { runs: 0, won: 0, clean: 0, rounds: 0, express: 0, before: 0 });
    const summary = group.finals.get(f.hp);
    summary.runs++;
    summary.won += Number(f.won);
    summary.clean += Number(!f.hurt);
    summary.rounds += f.rounds;
    summary.express += Number(f.calls > 0);
    summary.before += Number(!f.actions && !f.won);
  }
}
console.log('Hero | Reached | Lost before acting | Boss HP → win % · unharmed % · rounds · train called % · lost before acting');
for (const [name, group] of groups) {
  const outcomes = [];
  let n = 0;
  for (const [hp, d] of group.finals) {
    n = d.runs;
    const pct = x => (100 * x / n).toFixed(1);
    outcomes.push(hp + ' → ' + [pct(d.won), pct(d.clean), (d.rounds/n).toFixed(2), pct(d.express), d.before].join(' · '));
  }
  console.log([name, n+'/'+group.trips, group.before, ...outcomes].join(' | '));
}
