import { type Build, problems } from '../rules/character';
import { MONSTERS } from '../rules/data/monsters';
import { BOONS } from '../rules/boons';
import { PREMADES } from '../rules/premades';
import type { Entry } from '../story/journal';
import { MATES, type Tale } from '../story/world';
import { SCENES } from '../world/scenes';
import { passageOf } from './aboard';
import type { Challenge } from '../rules/monster';
import { type Ride, type Run, STATIONS } from './run';
import type { SavedFight } from './timeline';

export interface Settings { pace: number; quality: 'high' | 'low'; volume: number; music: number; reactions: 'ask' | 'always'; autoEnd: boolean; lessons: boolean; buzz: boolean; /** Whether the player can write notes as they go. */ notes: boolean; challenge: Challenge }
/** Where the story is. `tale` is the world as it was when the chapter began, because resuming runs the chapter again from there. `luck` names the heroes who came into it owed a Hero Point. */
export interface Trail { tale: Tale | null; luck: string[]; entries: Entry[] }
export type Venue = 'sandbox' | 'story' | 'run';
export interface Save { /** What friends at the same table see. */ name: string; party: Build[]; roster: Build[]; settings: Settings; chapter: string | null; tale: Tale | null; trail: Trail; /** Every way the story has ended so far. */ endings: string[]; /** The fight in progress in each part of the game. */ fights: Partial<Record<Venue, SavedFight>>; run: Run | null; /** Most stations cleared in one run. */ farthest: number; /** Finished rides, newest first. */ rides: Ride[]; /** Lessons already shown. */ taught: string[] }

export const RIDES_KEPT = 12;
export const fresh = (): Save => ({ name: '', party: structuredClone(PREMADES.slice(0, 4)), roster: [], settings: { pace: 1, quality: 'high', volume: 0.6, music: 0.5, reactions: 'ask', autoEnd: true, lessons: true, buzz: true, notes: false, challenge: 'normal' }, chapter: null, tale: null, trail: { tale: null, luck: [], entries: [] }, endings: [], fights: {}, run: null, farthest: 0, rides: [], taught: [] });

const legal = (b: Build) => { try { return problems(b).length === 0; } catch { return false; } };
/** Saves from before the story had a world of its own start it over. */
const told = (t: Tale | null | undefined) => (t && legal(t.you) && MATES.every((m) => t.bonds?.[m]) && t.level > 0 && t.learned && t.finds && [t.flags, t.slain, t.deeds].every(Array.isArray) ? t : null);
const list = <T>(x: T[] | undefined): T[] => (Array.isArray(x) ? x : []);
const playable = (f: SavedFight | undefined) => !!f && Array.isArray(f.answers) && !!SCENES[f.plan?.scene] && list(f.plan.foes).length > 0 && f.plan.foes.every((x) => (x.build ? legal(x.build) : MONSTERS[x.id])) && list(f.plan.party).length > 0 && f.plan.party.every((p) => legal(p.build));

const rideable = (r: Run | null | undefined) => !!r && Number.isInteger(r.seed) && r.cleared >= 0 && r.cleared < STATIONS.length && list(r.riders).length > 0 && r.riders.every((x) => legal(x.build) && x.state && list(x.boons).every((b) => BOONS[b])) && (!r.found || !!BOONS[r.found]);

const staged = (r: Run) => !!r.aboard && (r.aboard.way === undefined || (passageOf(r).ways.some((w) => w.id === r.aboard!.way) && r.riders.some((x) => x.build.id === r.aboard!.by)));

/** Reads a save, dropping any part that no longer makes sense rather than refusing the whole thing. Throws if it isn't a save at all. */
export function parse(text: string): Save {
  const raw = JSON.parse(text) as Partial<Save> | null, base = fresh();
  if (!raw || typeof raw !== 'object' || !('party' in raw || 'settings' in raw)) throw new Error('Not a Red Line save');
  const party = list(raw.party).filter(legal).slice(0, 4), entries = list(raw.trail?.entries), tale = told(raw.trail?.tale) && told(raw.tale), run = rideable(raw.run) ? { ...raw.run!, day: raw.run!.day ?? null, scores: raw.run!.scores ?? {}, been: list(raw.run!.been), seen: list(raw.run!.seen), aboard: staged(raw.run!) ? raw.run!.aboard! : null, express: !!raw.run!.express, challenge: raw.run!.challenge ?? 'normal' } : null;
  return {
    name: typeof raw.name === 'string' ? raw.name.slice(0, 24) : '', party: party.length ? party : base.party, roster: list(raw.roster).filter(legal), settings: { ...base.settings, ...raw.settings },
    chapter: tale && typeof raw.chapter === 'string' ? raw.chapter : null, tale, trail: { tale: tale && raw.trail!.tale, luck: list(raw.trail?.luck), entries: tale ? entries : [] }, endings: list(raw.endings), run,
    fights: Object.fromEntries((['sandbox', 'story', 'run'] as const).flatMap((v) => { const f = raw.fights?.[v]; return playable(f) && (v !== 'run' || run) && (v !== 'story' || tale) ? [[v, f]] : []; })), farthest: Number(raw.farthest) || 0, rides: list(raw.rides).filter((r) => typeof r?.on === 'string' && typeof r.star === 'string' && r.cleared >= 0 && Array.isArray(r.finds)).map((r) => ({ ...r, challenge: r.challenge ?? 'normal' })).slice(0, RIDES_KEPT), taught: list(raw.taught),
  };
}
