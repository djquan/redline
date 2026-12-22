import { type Build, problems } from '../rules/character';
import { MONSTERS } from '../rules/data/monsters';
import { PREMADES } from '../rules/premades';
import type { Entry } from '../story/journal';
import { SCENES } from '../world/scenes';
import type { SavedFight } from './timeline';

export interface Settings { pace: number; quality: 'high' | 'low'; volume: number; reactions: 'ask' | 'always'; autoEnd: boolean }
/** Where the story is. `flags` are the ones held when the chapter began, because resuming runs the chapter again from there. `luck` names the heroes who came into it owed a Hero Point. */
export interface Trail { flags: string[]; luck: string[]; entries: Entry[] }
export interface Save { party: Build[]; roster: Build[]; settings: Settings; chapter: string | null; flags: string[]; trail: Trail; fight: (SavedFight & { from: 'sandbox' | 'story' }) | null }

const KEY = 'redline.save.v1', SPARE = 'redline.save.broken';
const fresh = (): Save => ({ party: structuredClone(PREMADES.slice(0, 4)), roster: [], settings: { pace: 1, quality: 'high', volume: 0.6, reactions: 'ask', autoEnd: true }, chapter: null, flags: [], trail: { flags: [], luck: [], entries: [] }, fight: null });

const legal = (b: Build) => { try { return problems(b).length === 0; } catch { return false; } };
const list = <T>(x: T[] | undefined): T[] => (Array.isArray(x) ? x : []);
const playable = (f: Save['fight'] | undefined) => !!f && Array.isArray(f.answers) && !!SCENES[f.plan?.scene] && list(f.plan.foes).length > 0 && f.plan.foes.every((x) => MONSTERS[x.id]) && list(f.plan.party).length > 0 && f.plan.party.every((p) => legal(p.build));

/** Reads a save, dropping any part that no longer makes sense rather than refusing the whole thing. Throws if it isn't a save at all. */
export function parse(text: string): Save {
  const raw = JSON.parse(text) as Partial<Save> | null, base = fresh();
  if (!raw || typeof raw !== 'object' || !('party' in raw || 'settings' in raw)) throw new Error('Not a Red Line save');
  const party = list(raw.party).filter(legal).slice(0, 4), entries = list(raw.trail?.entries);
  return {
    party: party.length ? party : base.party, roster: list(raw.roster).filter(legal), settings: { ...base.settings, ...raw.settings },
    chapter: typeof raw.chapter === 'string' ? raw.chapter : null, flags: list(raw.flags), trail: { flags: list(raw.trail?.flags), luck: list(raw.trail?.luck), entries }, fight: playable(raw.fight) ? raw.fight! : null,
  };
}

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
