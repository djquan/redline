import { type Build, problems } from '../rules/character';
import { MONSTERS } from '../rules/data/monsters';
import { BOONS } from '../rules/boons';
import { PREMADES } from '../rules/premades';
import type { Entry } from '../story/journal';
import { SCENES } from '../world/scenes';
import { type Ride, type Run, STATIONS } from './run';
import type { SavedFight } from './timeline';

export interface Settings { pace: number; quality: 'high' | 'low'; volume: number; music: number; reactions: 'ask' | 'always'; autoEnd: boolean; lessons: boolean; buzz: boolean }
/** Where the story is. `flags` are the ones held when the chapter began, because resuming runs the chapter again from there. `luck` names the heroes who came into it owed a Hero Point. */
export interface Trail { flags: string[]; luck: string[]; entries: Entry[] }
export type Venue = 'sandbox' | 'story' | 'run';
export interface Save { party: Build[]; roster: Build[]; settings: Settings; chapter: string | null; flags: string[]; trail: Trail; /** The fight in progress in each part of the game. */ fights: Partial<Record<Venue, SavedFight>>; run: Run | null; /** Most stations cleared in one run. */ farthest: number; /** Finished rides, newest first. */ rides: Ride[]; /** Lessons already shown. */ taught: string[] }

export const RIDES_KEPT = 12;
const KEY = 'redline.save.v1', SPARE = 'redline.save.broken';
const fresh = (): Save => ({ party: structuredClone(PREMADES.slice(0, 4)), roster: [], settings: { pace: 1, quality: 'high', volume: 0.6, music: 0.5, reactions: 'ask', autoEnd: true, lessons: true, buzz: true }, chapter: null, flags: [], trail: { flags: [], luck: [], entries: [] }, fights: {}, run: null, farthest: 0, rides: [], taught: [] });

const legal = (b: Build) => { try { return problems(b).length === 0; } catch { return false; } };
const list = <T>(x: T[] | undefined): T[] => (Array.isArray(x) ? x : []);
const playable = (f: SavedFight | undefined) => !!f && Array.isArray(f.answers) && !!SCENES[f.plan?.scene] && list(f.plan.foes).length > 0 && f.plan.foes.every((x) => MONSTERS[x.id]) && list(f.plan.party).length > 0 && f.plan.party.every((p) => legal(p.build));

const rideable = (r: Run | null | undefined) => !!r && Number.isInteger(r.seed) && r.cleared >= 0 && r.cleared < STATIONS.length && list(r.riders).length > 0 && r.riders.every((x) => legal(x.build) && x.state && list(x.boons).every((b) => BOONS[b])) && (!r.found || !!BOONS[r.found]);

/** Reads a save, dropping any part that no longer makes sense rather than refusing the whole thing. Throws if it isn't a save at all. */
export function parse(text: string): Save {
  const raw = JSON.parse(text) as Partial<Save> | null, base = fresh();
  if (!raw || typeof raw !== 'object' || !('party' in raw || 'settings' in raw)) throw new Error('Not a Red Line save');
  const party = list(raw.party).filter(legal).slice(0, 4), entries = list(raw.trail?.entries), run = rideable(raw.run) ? { ...raw.run!, day: raw.run!.day ?? null, scores: raw.run!.scores ?? {}, been: list(raw.run!.been), seen: list(raw.run!.seen), express: !!raw.run!.express } : null;
  return {
    party: party.length ? party : base.party, roster: list(raw.roster).filter(legal), settings: { ...base.settings, ...raw.settings },
    chapter: typeof raw.chapter === 'string' ? raw.chapter : null, flags: list(raw.flags), trail: { flags: list(raw.trail?.flags), luck: list(raw.trail?.luck), entries }, run,
    fights: Object.fromEntries((['sandbox', 'story', 'run'] as const).flatMap((v) => { const f = raw.fights?.[v]; return playable(f) && (v !== 'run' || run) ? [[v, f]] : []; })), farthest: Number(raw.farthest) || 0, rides: list(raw.rides).filter((r) => typeof r?.on === 'string' && typeof r.star === 'string' && r.cleared >= 0 && Array.isArray(r.finds)).slice(0, RIDES_KEPT), taught: list(raw.taught),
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
