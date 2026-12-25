import assert from 'node:assert/strict';
import { test } from 'node:test';
import { requireGreenBuild, requireLatestRelease, validateTag } from '../../scripts/release.mjs';

test('only stable numeric version tags can deploy', () => {
  for (const tag of ['v0.1.0', 'v1.0.10', 'v12.34.56']) validateTag(tag);
  for (const tag of ['main', 'v01.2.3', 'v1.2', 'v1.2.3-rc.1', 'v1.2.3+build', 'v1.2.3/other']) {
    assert.throws(() => validateTag(tag), /stable version/);
  }
});

test('the main push for exactly the release commit must have passed', () => {
  const sha = 'a'.repeat(40);
  const other = 'b'.repeat(40);
  const green = { head_sha: sha, head_branch: 'main', event: 'push', status: 'completed', conclusion: 'success' };
  requireGreenBuild(sha, sha, green);
  assert.throws(() => requireGreenBuild(sha, other, green), /current commit/);
  assert.throws(() => requireGreenBuild(sha, sha, undefined), /No push run/);
  for (const change of [
    { head_sha: other }, { head_branch: 'dev' }, { event: 'pull_request' },
    { status: 'in_progress' }, { conclusion: 'cancelled' }, { conclusion: 'failure' },
  ]) {
    assert.throws(() => requireGreenBuild(sha, sha, { ...green, ...change }), /must pass/);
  }
});

test('a rerun cannot deploy a superseded release, draft, prerelease or moved tag', () => {
  const release = { tag_name: 'v1.2.3', prerelease: false, draft: false };
  requireLatestRelease('v1.2.3', 'abc', release, 'abc');
  assert.throws(() => requireLatestRelease('v1.2.3', 'abc', release, 'def'), /tag changed/);
  for (const change of [{ tag_name: 'v1.2.4' }, { draft: true }, { prerelease: true }]) {
    assert.throws(() => requireLatestRelease('v1.2.3', 'abc', { ...release, ...change }, 'abc'), /superseded/);
  }
});
