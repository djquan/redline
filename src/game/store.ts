import { type Save, fresh, parse } from './saved';

const KEY = 'redline.save.v1', SPARE = 'redline.save.broken';

function read(): Save {
  const text = localStorage.getItem(KEY);
  if (!text) return fresh();
  try { return parse(text); } catch { localStorage.setItem(SPARE, text); return fresh(); }
}

export const save: Save = read();
/** Set when the browser refuses to store the save, so the player can be told. */
export let unsaved = false;
/** The player's own story, kept safe while they sit in on somebody else's. */
let own: Pick<Save, 'chapter' | 'tale' | 'trail' | 'fights'> | null = null;
export function lend() { if (own) return; const { chapter, tale, trail, fights } = save; own = { chapter, tale, trail, fights }; Object.assign(save, { chapter: null, tale: null, fights: {} }); }
export function reclaim() { if (own) Object.assign(save, own); own = null; }
export function persist() { try { localStorage.setItem(KEY, JSON.stringify({ ...save, ...own })); unsaved = false; } catch { unsaved = true; } }
export const exported = () => JSON.stringify({ ...save, ...own });
/** Replaces the save with one the player exported earlier. */
export function restore(text: string) { Object.assign(save, parse(text)); persist(); }
