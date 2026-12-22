import { type Build, problems } from '../rules/character';
import { PREMADES } from '../rules/premades';

export interface Settings { pace: number; quality: 'high' | 'low'; volume: number; reactions: 'ask' | 'always'; autoEnd: boolean }
export interface Save { party: Build[]; roster: Build[]; settings: Settings; chapter: string | null; flags: string[] }

const KEY = 'redline.save.v1';
const fresh = (): Save => ({ party: structuredClone(PREMADES.slice(0, 4)), roster: [], settings: { pace: 1, quality: 'high', volume: 0.6, reactions: 'ask', autoEnd: true }, chapter: null, flags: [] });

const legal = (b: Build) => { try { return problems(b).length === 0; } catch { return false; } };

/** Reads the save, dropping any hero that no longer passes the rules rather than failing to load. */
function read(): Save {
  const base = fresh();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Save> | null;
    if (!raw) return base;
    const party = (raw.party ?? []).filter(legal).slice(0, 4), roster = (raw.roster ?? []).filter(legal);
    return { party: party.length ? party : base.party, roster, settings: { ...base.settings, ...raw.settings }, chapter: raw.chapter ?? null, flags: raw.flags ?? [] };
  } catch { return base; }
}

export const save: Save = read();
export const persist = () => localStorage.setItem(KEY, JSON.stringify(save));
