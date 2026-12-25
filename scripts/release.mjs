import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const run = (command, ...args) => execFileSync(command, args, { encoding: 'utf8' }).trim();
const git = (...args) => run('git', ...args);
const api = path => JSON.parse(run('gh', 'api', `repos/{owner}/{repo}/${path}`));

export function validateTag(tag) {
  if (!/^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(tag)) {
    throw new Error('Use a stable version such as v0.1.0.');
  }
}

export function requireGreenBuild(sha, main, check) {
  if (sha !== main) throw new Error('Release the current commit on GitHub main.');
  if (check?.head_sha !== sha || check.head_branch !== 'main' || check.event !== 'push'
    || check.status !== 'completed' || check.conclusion !== 'success') {
    throw new Error(`Check Red Line must pass for ${sha}. ${check?.html_url ?? 'No push run found.'}`);
  }
}

function checkCommit(sha) {
  const main = api('git/ref/heads/main').object.sha;
  const runs = api(`actions/workflows/ci.yml/runs?branch=main&event=push&head_sha=${sha}&per_page=1`);
  requireGreenBuild(sha, main, runs.workflow_runs[0]);
}

export function requireLatestRelease(tag, sha, latest, taggedCommit) {
  validateTag(tag);
  if (latest.tag_name !== tag || latest.draft || latest.prerelease || taggedCommit !== sha) {
    throw new Error('The release was superseded or its tag changed.');
  }
}

function verifyDeployment() {
  const { GITHUB_REF_NAME: tag, GITHUB_SHA: sha, GAME_URL: url } = process.env;
  validateTag(tag);
  if (git('rev-parse', 'HEAD') !== sha) throw new Error('Wrong release checkout.');
  if (!url?.startsWith('https://') || new URL(url).origin !== url) {
    throw new Error('Set GAME_URL to the HTTPS origin without a trailing slash.');
  }
  checkCommit(sha);
  requireLatestRelease(tag, sha, api('releases/latest'), api(`commits/refs/tags/${tag}`).sha);
}

function prepareRelease(tag, mode, notes, ...extra) {
  validateTag(tag);
  const publish = mode === '--publish' && notes;
  if (extra.length || (mode && !publish) || (notes && !readFileSync(notes, 'utf8').trim())) {
    throw new Error('Usage: npm run release -- vX.Y.Z [--publish notes.md]');
  }
  if (git('branch', '--show-current') !== 'main' || git('status', '--porcelain')) {
    throw new Error('Commit the intended changes and release from a clean main branch.');
  }
  const sha = git('rev-parse', 'HEAD');
  checkCommit(sha);
  if (git('tag', '--list', tag) || api(`git/matching-refs/tags/${tag}`).some(r => r.ref === `refs/tags/${tag}`)) {
    throw new Error(`${tag} already exists. Never move a release tag.`);
  }
  const { secrets } = api('environments/production/secrets');
  if (!secrets.some(s => s.name === 'CLOUDFLARE_API_TOKEN')) {
    throw new Error('Add the CLOUDFLARE_API_TOKEN production environment secret first.');
  }
  if (!publish) return console.log(`Ready to release ${tag} at ${sha}. Nothing published.`);
  console.log(run('gh', 'release', 'create', tag, '--target', sha, '--latest',
    '--title', `Red Line ${tag}`, '--notes-file', notes));
}

if (import.meta.main) {
  try {
    if (process.argv[2] === '--verify') verifyDeployment();
    else prepareRelease(...process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
