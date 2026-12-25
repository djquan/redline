import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../../scripts/build-assets.mjs', import.meta.url));

test('a failed fetch preserves the playable models and leaves no partial pack on retry', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'redline-assets-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const models = join(cwd, 'public/models');
  mkdirSync(models, { recursive: true });
  const original = join(models, 'previous.glb');
  writeFileSync(original, 'previous build');
  for (let attempt = 0; attempt < 2; attempt++) {
    const result = spawnSync(process.execPath, [script], {
      cwd, encoding: 'utf8', env: { ...process.env, GIT_ALLOW_PROTOCOL: 'file' },
    });
    assert.match(result.stderr, /transport 'https' not allowed/);
    assert.equal(existsSync(original), true, 'failed fetch deleted the playable models');
    assert.equal(readFileSync(original, 'utf8'), 'previous build');
    assert.deepEqual(readdirSync(join(cwd, '.assets-src')), []);
  }
});
