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
export function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); unsaved = false; } catch { unsaved = true; } }
export const exported = () => JSON.stringify(save);
/** Replaces the save with one the player exported earlier. */
export function restore(text: string) { Object.assign(save, parse(text)); persist(); }
