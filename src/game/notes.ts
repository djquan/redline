import type { Trail } from './saved';
import type { SavedFight } from './timeline';

declare const __BUILD__: string;

/** Enough to put somebody back where a note was written. */
export interface Moment { chapter: string | null; trail: Trail | null; fight: SavedFight | null }
/** What the game was doing when a note was started. */
export interface Setting { where: string; doing: string; picks: string[]; party: string[]; moment: Moment }
export interface Note extends Partial<Omit<Setting, 'where'>> { where: string; /** When it was written, which also names it. */ at: number; text: string; build: string; screen: string }

const KEY = 'redline.notes.v1';
const str = (x: unknown) => (typeof x === 'string' ? x : '');
const strings = (x: unknown) => (Array.isArray(x) ? x.filter((y): y is string => typeof y === 'string') : []);

/** Reads stored notes, keeping every one that still has words in it. */
export function readNotes(text: string | null): Note[] {
  let raw: unknown;
  try { raw = JSON.parse(text ?? '[]'); } catch { return []; }
  return (Array.isArray(raw) ? raw as (Partial<Note> | null)[] : []).flatMap((n) => (n && str(n.text) && Number.isFinite(n.at) ? [{ ...n, at: n.at!, text: n.text!, where: str(n.where), doing: str(n.doing), picks: strings(n.picks), party: strings(n.party), build: str(n.build), screen: str(n.screen) }] : []));
}

/** Notes as something to read, oldest first. */
export const asText = (notes: Note[]) => ['Red Line notes', ...notes.map((n) => [
  `${new Date(n.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}. ${n.where}`, n.text,
  n.doing && `At the time: ${n.doing}`, n.picks?.length && `Latest choices: ${n.picks.join(' / ')}`, n.party?.length && `With: ${n.party.join(', ')}`,
].filter(Boolean).join('\n'))].join('\n\n');
/** The same, followed by everything needed to get back to each moment. */
export const asFile = (notes: Note[]) => `${asText(notes)}\n\n\nThe rest is for the game, so a moment can be looked at again.\n${JSON.stringify(notes)}\n`;

/** A failed write leaves all the earlier notes and their snapshots intact. */
export const notes = {
  all(): Note[] {
    try { return readNotes(localStorage.getItem(KEY)); } catch { return []; }
  },
  store(list: Note[]): boolean {
    try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch { return false; }
  },
  add(text: string, setting: Setting) { return notes.store([...notes.all(), { ...setting, at: Date.now(), text, build: __BUILD__, screen: `${innerWidth} by ${innerHeight}` }]); },
  change(at: number, text: string) { return notes.store(notes.all().map((n) => (n.at === at ? { ...n, text } : n))); },
  remove(at: number) { return notes.store(notes.all().filter((n) => n.at !== at)); },
};
