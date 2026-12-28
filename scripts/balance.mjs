import { runnerImport } from 'vite';
import { fileURLToPath } from 'node:url';

const { module: trials } = await runnerImport(fileURLToPath(new URL('../tests/rules/balance.ts', import.meta.url)), { configFile: false });
const [count = '12', filter = '', mode = 'sizes'] = process.argv.slice(2);
if (!Number.isInteger(+count) || +count < 1 || !['sizes', 'classes', 'difficulty', 'journeys', 'geared', 'newest', 'outfit'].includes(mode)) {
  throw new Error('Usage: npm run balance -- [runs] [scene fragment] [sizes|classes|difficulty|journeys|geared|newest|outfit]');
}
await trials.measure(+count, filter, mode);
