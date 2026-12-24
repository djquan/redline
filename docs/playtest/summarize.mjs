// Usage: node docs/playtest/summarize.mjs results.jsonl
import { readFileSync } from 'node:fs';
const runs = readFileSync(process.argv[2], 'utf8').trim().split('\n').map(s => JSON.parse(s));
const out = new Map();
for (const { size, seed, policy, fights, error } of runs) {
  const id = size+' '+policy;
  if (!out.has(id)) out.set(id, { runs: 0, errors: 0, fights: 0, clears: [0,0,0,0,0,0], noTurn: 0, unhurt: 0, totalRounds: 0, downs: 0, noDamageFinal: 0 });
  const d = out.get(id);
  d.runs++;
  if (error) { d.errors++; console.error(seed, size, policy, error.split('\n')[0]); continue; }
  for (const [i, f] of fights.entries()) {
    d.fights++; d.totalRounds += f.rounds; d.downs += f.downs;
    if (f.won) d.clears[i]++;
    if (!f.actions) d.noTurn++;
    if (!f.hurt) d.unhurt++;
    if (i === 5 && !f.hurt) d.noDamageFinal++;
  }
}
for (const [id, d] of out) console.log(id, d.runs, d.errors, d.fights, d.clears.join('/'), d.noTurn, d.unhurt, (d.totalRounds/d.fights).toFixed(2), d.downs, d.noDamageFinal);
if (runs.some(r => r.error)) process.exitCode = 1;
