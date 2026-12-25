import { type Save, FORMAT, fresh, parse } from './saved';

const KEY = 'redline.save.v1', SPARE = 'redline.save.broken';
let baseline: string | null = null;
const PENDING = 'redline.pending';
let pending: { text: string } | null = null;

// A reload cancels a queued Web Lock. Carry the uncommitted turn in this tab only.
window.addEventListener('pagehide', () => {
  if (!pending) return;
  try { sessionStorage.setItem(PENDING, JSON.stringify({ baseline, text: pending.text })); }
  catch { report('unavailable'); }
});

function interrupted(): Save | null {
  try {
    const raw = sessionStorage.getItem(PENDING);
    if (!raw) return null;
    sessionStorage.removeItem(PENDING);
    const queued = JSON.parse(raw);
    if (queued?.baseline !== baseline || typeof queued.text !== 'string') return null;
    const recovered = parse(queued.text);
    pending = { text: queued.text };
    return recovered;
  } catch { return null; }
}
export type StorageIssue = 'conflict' | 'unavailable' | null;
export let issue: StorageIssue = null;
const changes = new EventTarget();
export function watchStorage(draw: () => void) { changes.addEventListener('change', draw); draw(); }
function report(next: StorageIssue) {
  if (issue !== next) { issue = next; changes.dispatchEvent(new Event('change')); }
  return next === null;
}

function read(): Save {
  try {
    baseline = localStorage.getItem(KEY);
    const recovered = interrupted();
    if (recovered) return recovered;
    if (baseline) {
      try { return parse(baseline); }
      catch { localStorage.setItem(SPARE, baseline); }
    }
  } catch { report('unavailable'); }
  return fresh();
}

export const save: Save = read();
/** The player's own story, kept safe while they sit in on somebody else's. */
let own: Pick<Save, 'chapters' | 'chapter' | 'tale' | 'trail' | 'fights'> | null = null;
export function lend() { if (own) return; const { chapters, chapter, tale, trail, fights } = save; own = { chapters, chapter, tale, trail, fights }; Object.assign(save, { chapters: [], chapter: null, tale: null, fights: {} }); }
export function reclaim() { if (own) Object.assign(save, own); own = null; }
export const exported = () => JSON.stringify({ ...save, ...own, format: FORMAT });

/** Compare with the exact revision we read, inside the same lock as the write. */
async function write(text: string, replace = false): Promise<boolean> {
  const commit = () => {
    if (localStorage.getItem(KEY) !== baseline) return report('conflict');
    if (replace && baseline) localStorage.setItem('redline.save.previous', baseline);
    localStorage.setItem(KEY, text);
    baseline = text;
    return report(null);
  };
  try { return navigator.locks ? await navigator.locks.request(KEY, commit) : commit(); }
  catch { return report('unavailable'); }
}

export async function persist() {
  const turn = pending = { text: exported() };
  const ok = await write(turn.text);
  if (pending === turn) pending = null;
  return ok;
}
if (pending) void persist();

export async function restore(next: Save) {
  if (!await write(JSON.stringify({ ...next, format: FORMAT }), true)) return false;
  Object.assign(save, next);
  return true;
}
