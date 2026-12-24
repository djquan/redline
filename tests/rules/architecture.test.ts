import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { expect, test } from 'vitest';

const sources = (dir: string) => readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter(p => p.endsWith('.ts')).map(p => join(dir, p).replaceAll('\\', '/'));

test('rules do not depend on the client, including type imports', () => {
  const violations = [];
  for (const file of sources('src/rules')) {
    for (const [, specifier] of readFileSync(file, 'utf8').matchAll(/(?:from\s+|import\s*\(?\s*)['"]([^'"]+)['"]/g)) {
      const target = relative('src', resolve(dirname(file), specifier!));
      if (/^(game|render|ui)[/\\]/.test(target)) violations.push({ file, target });
    }
  }
  expect(violations).toEqual([]);
});

test('combat, including presentation, does not use ambient randomness', () => {
  const files = [...sources('src/rules'), ...sources('src/render'), ...sources('src/audio'), ...sources('src/game')];
  // Party creation and choosing a new run seed happen outside encounters.
  const setup = ['src/rules/premades.ts', 'src/game/app.ts'];
  expect(files.filter(f => !setup.includes(f) && /\bMath\.random\b/.test(readFileSync(f, 'utf8')))).toEqual([]);
});
