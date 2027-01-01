import { validFightRules } from './fight-rules';
import { RAIL_START, RAIL_END } from '../rules/trolley';
import { footprint, key, type Pt } from '../rules/grid';
import { validSleeves } from '../rules/memory-belt';
import { knownTalent } from '../rules/talents';
import { TOP_LEVEL } from '../rules/progression';
import { validTimeSheet } from '../rules/time-cards';
import { validReturnCard } from '../story/return-post';
import { ENCLOSURES } from '../story/enclosures';
import { albumFrom, postcardsFrom, RIDES_KEPT, validAlbum, validPostcards } from './album';
import { validClaim } from './claims';
import { type Passenger, validPassenger } from './passengers';
import { type Build, type Hands, problems } from '../rules/character';
import type { Carried } from '../rules/carry';
import { TWISTS } from '../rules/twists';
import { MONSTERS } from '../rules/data/monsters';
import { LOCKER_NAMES } from './locker';
import { jobGear, validJob } from './jobs';
import { validStamps } from '../rules/stamps';
import { BOONS, FINDS } from '../rules/boons';
import { PREMADES } from '../rules/premades';
import { validAid } from '../story/aid';
import type { Entry } from '../story/journal';
import { validPack, validSpoils } from '../story/pack';
import { MATES, type Tale } from '../story/world';
import { SCENES } from '../world/scenes';
import { passageOf, validChanges } from './aboard';
import { ARMORS, WEAPONS, SHIELDS, CONSUMABLES } from '../rules/data/gear';
import { DRILLS, type Marks } from './drills';
import { validSignatures } from './retirement';
import { CHANNELS, type Farewell, type Post, isEnding } from '../story/letters';
import { validChapters, type ChapterLog } from '../story/history';
import { STORY } from '../story/story';
import { CHALLENGES, type Challenge } from '../rules/monster';
import { UNION, type Ride, type Run, STATIONS } from './run';
import { BODY_MODELS, OTHER_BODIES } from '../rules/look';
import { type SavedFight, Timeline } from './timeline';

export interface Settings { largeText: boolean; reduceMotion: boolean; pace: number; quality: 'high' | 'low'; volume: number; music: number; reactions: 'ask' | 'always'; autoEnd: boolean; lessons: boolean; buzz: boolean; /** Whether the player can write notes as they go. */ notes: boolean; challenge: Challenge }
/** Where the story is. `tale` is the world as it was when the chapter began, because resuming runs the chapter again from there. `luck` names the heroes who came into it owed a Hero Point. */
export interface Trail { tale: Tale | null; luck: string[]; entries: Entry[] }
export type Venue = 'sandbox' | 'story' | 'run';
export interface Save extends Post { chapters: ChapterLog[]; postcards: Passenger[]; album: string[]; marks: Marks; /** What friends at the same table see. */ name: string; party: Build[]; roster: Build[]; settings: Settings; chapter: string | null; tale: Tale | null; trail: Trail; /** The fight in progress in each part of the game. */ fights: Partial<Record<Venue, SavedFight>>; run: Run | null; /** Most stations cleared in one run. */ farthest: number; /** Finished rides, newest first. */ rides: Ride[]; /** Lessons already shown. */ taught: string[] }

export const fresh = (): Save => ({ chapters: [], postcards: [], album: [], marks: {}, name: '', party: structuredClone(PREMADES.slice(0, 4)), roster: [], settings: { largeText: false, reduceMotion: false, pace: 1, quality: 'high', volume: 0.6, music: 0.5, reactions: 'ask', autoEnd: true, lessons: true, buzz: true, notes: false, challenge: 'normal' }, chapter: null, tale: null, trail: { tale: null, luck: [], entries: [] }, endings: [], returns: [], post: {}, replies: {}, enclosures: {}, farewell: null, fights: {}, run: null, farthest: 0, rides: [], taught: [] });

const strings = (a: unknown): a is string[] => Array.isArray(a) && a.every(x => typeof x === 'string');
const count = (x: number) => Number.isSafeInteger(x) && x >= 0;
const record = (x: unknown) => !!x && typeof x === 'object' && !Array.isArray(x);
const inventory = (items: Carried['items']) => record(items) && Object.entries(items).every(([id, n]) => Object.hasOwn(CONSUMABLES, id) && count(n));
const carried = (s: Partial<Carried>) => record(s) && (s.spent === undefined || strings(s.spent)) &&
  (s.items === undefined || inventory(s.items)) && [s.hp, s.wounded, s.heroPoints, s.shield, s.slots, s.font, s.focus].every(n => n === undefined || count(n));

export function validEntry(e: Entry) {
  switch (e?.k) {
    case 'say': return true;
    case 'scene': return Object.hasOwn(SCENES, e.id);
    case 'choose': return typeof e.id === 'string' && (e.passed === undefined || (typeof e.passed === 'boolean' && typeof e.by === 'string'));
    case 'fight': return count(e.falls) && strings(e.fallen) && count(e.living)
      && (e.caught === undefined || (!e.yielded && e.caught === true))
      && (e.aid === undefined || (!e.yielded && validAid(e.aid)))
      && (e.lifted === undefined || (!e.yielded && e.defeated !== undefined && count(e.lifted) && e.lifted > 0 && e.lifted <= 16))
      && (e.signaledMila === undefined || (!e.yielded && e.signaledMila === true))
      && (e.paidWasher === undefined || (!e.yielded && validName(e.paidWasher)))
      && (e.fetcher === undefined || (!e.yielded && validName(e.fetcher)))
      && (e.trainedCrew === undefined || (!e.yielded && e.trainedCrew === true))
      && (e.records === undefined || (!e.yielded && validSleeves(e.records)))
      && (e.hours === undefined || (!e.yielded && validTimeSheet(e.hours)))
      && (e.loot === undefined || (validSpoils(e.loot) && !e.yielded && e.defeated !== undefined && e.loot.drops.length <= e.defeated))
      && (e.defeated === undefined || count(e.defeated))
      && (e.yielded === undefined || (e.yielded === true && e.falls > 0 && !e.fallen.length && !e.living && !e.defeated));
    case 'muster': return strings(e.who) && e.who.every(id => MATES.includes(id)) &&
      (e.teacher === undefined || (MATES.includes(e.teacher) && !e.who.includes(e.teacher)));
    case 'grow': return record(e.picks) && Object.values(e.picks).every(knownTalent);
    case 'roam': return typeof e.to === 'string' && Array.isArray(e.at) && e.at.every(p => p && count(p.x) && count(p.y));
    default: return false;
  }
}

const known = (h: Hands) => Object.hasOwn(WEAPONS, h.main) && (!h.off || Object.hasOwn(WEAPONS, h.off) || Object.hasOwn(SHIELDS, h.off));
const unique = (ids: string[]) => new Set(ids).size === ids.length;
const legal = (b: Build) => {
  try {
    return typeof b.id === 'string' && !!b.id && typeof b.name === 'string' && [...BODY_MODELS, ...OTHER_BODIES].includes(b.look?.body) &&
      strings(b.look.features) && Number.isFinite(b.look.scale) && b.look.scale > 0 &&
      Object.hasOwn(ARMORS, b.armor) && known(b.hands) && (!b.altHands || known(b.altHands)) &&
      inventory(b.items) && !problems(b).length;
  } catch { return false; }
};
/** Saves from before the story had a world of its own start it over. */
const validName = (name: unknown): name is string => typeof name === 'string' && !!name.trim();
const signed = (note: Farewell | null | undefined): note is Farewell => !!note && MATES.includes(note.from) && validName(note.to);
const validLetter = (letter: Tale['letter']) => letter === undefined || (
  isEnding(letter?.id) && validName(letter.to) &&
  (letter.farewell === undefined || (letter.id === 'exchange' && signed(letter.farewell))) &&
  (letter.enclosure === undefined || (Object.hasOwn(ENCLOSURES, letter.id) && validName(letter.enclosure)))
);
// A blank marks a missed lesson. Keep the position so later choices stay at their original levels.
function lessons(t: Tale, importing: boolean) {
  if (!record(t.learned)) return false;
  for (const [who, ids] of Object.entries(t.learned)) {
    if (!Array.isArray(ids)) {
      if (importing) return false;
      delete t.learned[who];
      continue;
    }
    if (ids.length >= t.level) {
      if (importing) return false;
      ids.length = t.level - 1;
    }
    const seen = new Set<string>();
    for (const [i, id] of ids.entries()) {
      if (id === '') continue;
      if (knownTalent(id) && !seen.has(id)) seen.add(id);
      else if (importing) return false;
      else ids[i] = '';
    }
  }
  return true;
}
const told = (t: Tale | null | undefined, importing: boolean) => (t && legal(t.you) && (t.aid === undefined || validAid(t.aid)) && validLetter(t.letter) && (t.teacher === undefined || MATES.includes(t.teacher)) && MATES.every((m) => t.bonds?.[m]) && Number.isInteger(t.level) && t.level > 0 && t.level <= TOP_LEVEL && lessons(t, importing) && validPack(t) && record(t.finds) && Object.values(t.finds).every(ids => strings(ids) && ids.every(id => Object.hasOwn(BOONS, id))) && [t.flags, t.slain, t.deeds].every(Array.isArray) ? t : null);
const list = <T>(x: T[] | undefined): T[] => (Array.isArray(x) ? x : []);
function validGoal({ goal, scene, party, foes }: SavedFight['plan'], inside: (p: Pt) => boolean) {
  if (goal === undefined) return true;
  if (!goal) return false;
  const pair = (sites: readonly Pt[]) => Array.isArray(sites) && sites.length === 2 && sites.every(inside) && unique(sites.map(key));
  const knownFoe = (id: string) => foes.some((_, i) => id === 'foe-' + i);
  switch (goal.kind) {
    case 'slay': return goal.quarter === undefined || (goal.quarter === true && scene === 'laundry' &&
      foes.every(p => p.id === 'spin-cycle' && !p.build && !p.guest));
    case 'leader': return knownFoe(goal.id);
    case 'hold': return count(goal.rounds) && goal.rounds > 0 && (goal.guard === undefined || knownFoe(goal.guard))
      && (goal.stairs === undefined || (goal.stairs === true && scene === 'metro' && goal.rounds === 4 && goal.guard === 'foe-0'
        && foes[0]?.id === 'ruffian-foe' && foes[0].guest === true && foes.length > 1
        && foes.slice(1).every(p => !p.guest && !p.build && (p.id === 'zombie-shambler' || p.id === 'giant-rat'))))
      && (goal.stopBell === undefined || (scene === 'zero' && (goal.stopBell === 2 || goal.stopBell === 3)
        && goal.guard === 'foe-0' && foes[0]?.guest === true && foes.length > 1
        && foes.slice(1).every(p => !p.guest && !p.build && (p.id === 'ticket-hound' || p.id === 'red-kite'))));
    case 'winch': return goal.sites === undefined || (Array.isArray(goal.sites) && goal.sites.length > 0 && goal.sites.every(inside));
    case 'relay': return goal.sites === undefined || pair(goal.sites);
    case 'signal': return (goal.sites === undefined || pair(goal.sites)) &&
      (goal.fetch === undefined || (goal.fetch === true && !goal.belt && !goal.shoal && scene === 'depot' && foes.every(p => p.id === 'ticket-hound'))) &&
      (goal.shoal === undefined || (goal.shoal === true && goal.belt === undefined)) &&
      (goal.belt === undefined || (!!goal.belt && pair(goal.belt.waltz) && pair(goal.belt.whistle)));
    case 'trolley': {
      if (scene !== 'roofs' || !inside(goal.start) || key(goal.start) !== key(RAIL_START)) return false;
      const clear = (p: Pt) => p.y !== RAIL_START.y || p.x < RAIL_START.x || p.x > RAIL_END + 1;
      return party.every(p => clear(p.at)) && foes.every(p => p.build || MONSTERS[p.id]?.size !== 'large'
        ? clear(p.at) : footprint(p.at, 2).every(clear));
    }
    default: return false;
  }
}

export function playable(f: SavedFight | undefined) {
  const plan = f?.plan, scene = plan && SCENES[plan.scene];
  if (!f || !plan || !scene?.map || !Number.isInteger(plan.seed) || !Number.isInteger(f.mark) ||
      !Array.isArray(f.answers) || !f.answers.every(a => typeof a === 'boolean' || (a && typeof a.action === 'string'))) return false;
  if (!['day', 'dusk', 'night'].includes(plan.time) || (plan.twist !== undefined && !Object.hasOwn(TWISTS, plan.twist))) return false;
  if (f.replay !== undefined && (!f.replay || !strings(f.replay.steps) || f.replay.steps.length !== f.answers.length)) return false;
  if (!validFightRules(plan)) return false;
  if (plan.sets !== undefined && plan.sets !== true) return false;
  if (plan.rehearsal !== undefined && (plan.rehearsal !== true || plan.drill !== undefined || plan.storyKey !== undefined)) return false;
  if (plan.drill !== undefined && !DRILLS.some(d => d.id === plan.drill && d.scene === plan.scene)) return false;
  if (!list(plan.party).length || !list(plan.foes).length || (plan.challenge !== undefined && !Object.hasOwn(CHALLENGES, plan.challenge))) return false;
  const inside = (p: { x: number; y: number }) => p && count(p.x) && count(p.y) && p.y < scene.map.length && p.x < scene.map[p.y]!.length;
  if (plan.oilTrail !== undefined && (plan.twist !== 'oil' || !Array.isArray(plan.oilTrail) ||
      plan.oilTrail.length > scene.map.length * scene.map[0]!.length || !plan.oilTrail.every(inside))) return false;
  return plan.party.every(p => legal(p?.build) && (p.teacher === undefined || MATES.some(m => m === p.teacher)) && (p.single === undefined || (p.single === true && plan.party.length === 1)) && (p.state === undefined || carried(p.state)) && (!p.boons || (Array.isArray(p.boons) && p.boons.every(b => Object.hasOwn(BOONS, b)))) && validStamps(p.stamps, p.boons ?? [])) &&
    plan.party.every(p => p.knotted === undefined || (p.knotted === true && MATES.some(m => m === p.build.id))) &&
    plan.party.every(p => p.guardedBy === undefined || (MATES.some(m => m === p.build.id) && MATES.some(m => m === p.guardedBy) &&
      plan.party.some(q => q !== p && q.build.id === p.guardedBy))) &&
    plan.party.every(p => p.cookWith === undefined || (MATES.some(m => m === p.cookWith) &&
      plan.party.some(q => q !== p && q.build.id === p.cookWith && q.cookWith === p.build.id))) &&
    unique(plan.party.map(p => p.build.id)) && plan.foes.every(x => x && (x.build ? legal(x.build) : Object.hasOwn(MONSTERS, x.id))) &&
    [...plan.party, ...plan.foes].every(({ at }) => inside(at)) && validGoal(plan, inside);
}

function recoveredRun(r: Run | null | undefined): Run | null {
  if (!r || !validPassenger(r.passenger, r.cleared) || !validSignatures(r.signatures, r.cleared) || !Number.isInteger(r.seed) || !Number.isInteger(r.cleared) || r.cleared < 0 || r.cleared >= STATIONS.length ||
      !list(r.riders).length || r.riders.length > 4 || (r.found && (!Object.hasOwn(BOONS, r.found) || jobGear.has(r.found))) ||
      (r.at != null && (!Number.isInteger(r.at) || r.at < 0 || r.at > (r.cleared === STATIONS.length - 1 ? 0 : r.cleared === UNION ? 2 : 1)))) return null;
  if (!r.riders.every(x => legal(x?.build) && (x.single === undefined || (x.single === true && r.riders.length === 1)) && carried(x.state) && x.stamps === undefined && list(x.boons).every(b => Object.hasOwn(BOONS, b))) ||
      !unique(r.riders.map(x => x.build.id)) ||
      (r.other !== undefined && (r.cleared <= UNION || !r.riders.some(x => x.build.name === r.other)))) return null;
  if (r.last !== undefined && (!r.cleared || !Array.isArray(r.last) || r.last.length !== r.riders.length ||
      !r.last.every(x => x && [x.hp, x.left, x.healed, x.spells, x.restored, x.used, x.found].every(count) &&
        [x.wounds, x.shield, x.points].every(Number.isSafeInteger)))) return null;
  if (!validJob(r.job, r.cleared, r.day != null, r.riders.flatMap(x => list(x.boons)))) return null;
  if (r.claim !== undefined && (r.passenger || !validClaim(r.claim, r.riders.flatMap(x => list(x.boons)), r.cleared, UNION, r.found))) return null;
  if (r.locker !== undefined && (!r.locker || r.cleared !== STATIONS.length - 1 || (r.signatures?.length ?? 0) < LOCKER_NAMES ||
      !Number.isInteger(r.locker.to) || !FINDS.includes(r.locker.item) || !r.riders[r.locker.to]?.boons?.includes(r.locker.item))) return null;
  if (!validChanges(r.aboard?.changes, r.riders.length)) return null;
  if (r.passenger) {
    if (r.day != null && r.passenger.previous) return null;
    const pending = r.aboard && !r.aboard.way;
    if (r.aboard && r.cleared % 2 !== 1) return null;
    if (r.passenger.replies.length !== (pending ? Math.floor(r.cleared / 2) : Math.ceil(r.cleared / 2))) return null;
    if (r.aboard?.way && r.aboard.way !== (r.passenger.replies.at(-1) ? 'right' : 'left')) return null;
  }
  const plan = r.formation;
  if (plan !== undefined && (!plan || !['close', 'spread'].includes(plan.spacing) || !strings(plan.order) ||
      plan.order.length !== r.riders.length || !r.riders.every(rider => plan.order.includes(rider.build.id)))) return null;
  const run = { ...r, at: r.at ?? null, day: r.day ?? null, scores: r.scores ?? {}, been: list(r.been), seen: list(r.seen),
    riders: r.riders.map(x => ({ ...x, boons: list(x.boons) })), express: !!r.express,
    challenge: Object.hasOwn(CHALLENGES, r.challenge) ? r.challenge : 'normal' };
  return { ...run, aboard: staged(run) ? run.aboard : null };
}

const staged = (r: Run) => !!r.aboard && (r.aboard.way === undefined || (passageOf(r).ways.some((w) => w.id === r.aboard!.way) && r.riders.some((x) => x.build.id === r.aboard!.by)));

/** Reads a save, dropping any part that no longer makes sense rather than refusing the whole thing. Throws if it isn't a save at all. */
export function parse(text: string, importing = false): Save {
  const raw = JSON.parse(text) as Partial<Save> | null, base = fresh();
  if (!raw || typeof raw !== 'object' || !('party' in raw || 'settings' in raw)) throw new Error('Not a Red Line save');
  const log = list(raw.trail?.entries), broken = log.findIndex(e => !validEntry(e));
  const entries = broken === -1 ? log : log.slice(0, broken);
  const party = list(raw.party).filter(legal).slice(0, 4), tale = told(raw.trail?.tale, importing) && told(raw.tale, importing), run = recoveredRun(raw.run);
  const endings = [...new Set(list(raw.endings).filter(isEnding))];
  const returns: Save['returns'] = [];
  for (const card of list(raw.returns)) {
    if (validReturnCard(card) && !returns.some(c => c.word === card.word)) returns.push(card);
  }
  const post = Object.fromEntries(endings.flatMap(id => {
    const name = raw.post?.[id];
    return typeof name === 'string' && name.trim() ? [[id, name]] : [];
  }));
  const farewell = endings.includes('exchange') && signed(raw.farewell) ? raw.farewell : null;
  const enclosures = Object.fromEntries(endings.flatMap(id => {
    const name = raw.enclosures?.[id];
    return ENCLOSURES[id] && validName(name) ? [[id, name]] : [];
  }));
  const replies: Post['replies'] = {};
  let invalidReply = raw.replies !== undefined && !record(raw.replies);
  for (const [id, slip] of Object.entries(raw.replies ?? {})) {
    if (!isEnding(id) || !endings.includes(id) || !record(slip)) { invalidReply = true; continue; }
    for (const c of CHANNELS) {
      if (validName(slip[c])) (replies[id] ??= {})[c] = slip[c];
    }
    if (!replies[id] || Object.keys(replies[id]).length !== Object.keys(slip).length) invalidReply = true;
  }
  const marks: Marks = {};
  for (const { id } of DRILLS) {
    const m = raw.marks?.[id];
    if (!m || typeof m.clear !== 'string' || !Object.hasOwn(CHALLENGES, m.clear)) continue;
    if (m.credit === undefined) marks[id] = { clear: m.clear };
    else if (typeof m.credit === 'string' && Object.hasOwn(CHALLENGES, m.credit) && CHALLENGES[m.credit].step <= CHALLENGES[m.clear].step)
      marks[id] = { clear: m.clear, credit: m.credit };
  }
  const result: Save = {
    chapters: tale && raw.chapters && validChapters(raw.chapters, raw.chapter) ? raw.chapters : [],
    postcards: [], album: [], marks,
    name: typeof raw.name === 'string' ? raw.name.slice(0, 24) : '', party: party.length ? party : base.party, roster: list(raw.roster).filter(legal), settings: { ...base.settings, ...raw.settings },
    chapter: tale && typeof raw.chapter === 'string' ? raw.chapter : null, tale, trail: { tale: tale && raw.trail!.tale, luck: list(raw.trail?.luck), entries: tale ? entries : [] }, endings, returns, post, replies, enclosures, farewell, run,
    fights: Object.fromEntries((['sandbox', 'story', 'run'] as const).flatMap((v) => { const f = raw.fights?.[v]; return playable(f) && (!f?.plan.rehearsal || v === 'sandbox') && (v !== 'run' || run) && (v !== 'story' || (tale && broken === -1)) ? [[v, f]] : []; })), farthest: Number(raw.farthest) || 0, rides: list(raw.rides).filter((r) => typeof r?.on === 'string' && typeof r.star === 'string' && validPassenger(r.passenger, r.cleared) &&
      (r.seed === undefined || (Number.isSafeInteger(r.seed) && typeof r.daily === 'boolean' && typeof r.express === 'boolean' && !(r.daily && r.express))) &&
      (r.challenge === undefined || (typeof r.challenge === 'string' && Object.hasOwn(CHALLENGES, r.challenge))) && (r.other === undefined || typeof r.other === 'string') && count(r.cleared) && r.cleared <= STATIONS.length && (r.retired === undefined || (r.retired === true && r.cleared === STATIONS.length)) && strings(r.finds) && validJob(r.job, r.cleared, r.daily, r.finds) && (r.claim === undefined || (!r.passenger && r.claim?.answer && validClaim(r.claim, r.finds, r.cleared, UNION))) && r.finds.every(id => Object.hasOwn(BOONS, id))).map((r) => ({ ...r, challenge: r.challenge ?? 'normal' })).slice(0, RIDES_KEPT), taught: list(raw.taught),
  };
  result.postcards = postcardsFrom(result.rides, validPostcards(raw.postcards) ? raw.postcards : []);
  result.album = albumFrom(validAlbum(raw.album) ? raw.album : [], result.rides);
  const settings = result.settings;
  for (const k of ['volume', 'music'] as const) if (!Number.isFinite(settings[k]) || settings[k] < 0 || settings[k] > 1) settings[k] = base.settings[k];
  if (!Number.isFinite(settings.pace) || settings.pace <= 0) settings.pace = base.settings.pace;
  if (!Object.hasOwn(CHALLENGES, settings.challenge)) settings.challenge = 'normal';
  if (!['high', 'low'].includes(settings.quality)) settings.quality = base.settings.quality;
  if (!['ask', 'always'].includes(settings.reactions)) settings.reactions = base.settings.reactions;
  for (const k of ['autoEnd', 'lessons', 'buzz', 'notes', 'largeText', 'reduceMotion'] as const) if (typeof settings[k] !== 'boolean') settings[k] = base.settings[k];
  if (importing) {
    // Earlier exports predate the reading controls. Only missing values can use the defaults.
    const supplied = { largeText: false, reduceMotion: false, ...raw.settings };
    const complete = Object.keys(base).every(k => k === 'returns' || k === 'post' || k === 'farewell' || k === 'enclosures' || k === 'replies' || k === 'marks' || k === 'album' || k === 'postcards' || k === 'chapters' || Object.hasOwn(raw, k));
    if ((raw.farewell != null && !farewell) || !complete || (raw.chapters !== undefined && !validChapters(raw.chapters, raw.chapter)) || (raw.postcards !== undefined && !validPostcards(raw.postcards)) || (raw.album !== undefined && !validAlbum(raw.album)) || invalidReply || ('format' in raw && raw.format !== FORMAT) || !Array.isArray(raw.party) || !raw.party.length ||
        raw.party.length !== party.length || !unique(party.map(b => b.id)) || !Array.isArray(raw.roster) || raw.roster.length !== result.roster.length ||
        !record(raw.settings) || (Object.keys(base.settings) as (keyof Settings)[]).some(k => supplied[k] !== settings[k]) ||
        !raw.trail || !Array.isArray(raw.trail.entries) || broken !== -1 || !strings(raw.trail.luck) || !strings(raw.endings) || endings.length !== raw.endings.length || !strings(raw.taught) ||
        (raw.returns !== undefined && (!Array.isArray(raw.returns) || raw.returns.length !== returns.length)) ||
        (raw.marks !== undefined && (!record(raw.marks) || Object.keys(marks).length !== Object.keys(raw.marks).length)) ||
        (raw.enclosures !== undefined && (!record(raw.enclosures) || Object.keys(enclosures).length !== Object.keys(raw.enclosures).length)) ||
        (raw.post !== undefined && (!record(raw.post) || Object.keys(post).length !== Object.keys(raw.post).length)) ||
        !Array.isArray(raw.rides) || raw.rides.length !== result.rides.length || (raw.tale && !tale) ||
        (raw.chapter !== null && (!tale || !STORY.some(c => c.id === raw.chapter))) ||
        (raw.run !== null && (!run || run.challenge !== raw.run?.challenge || !raw.run.riders.every(x => Array.isArray(x.boons)) || (raw.run.aboard && !run.aboard))) ||
        !raw.fights || !record(raw.fights) || Object.keys(raw.fights).length !== Object.keys(result.fights).length ||
        (result.fights.run && (run?.at == null || result.fights.run.plan.party.map(p => p.build.id).join() !== run.riders.map(x => x.build.id).join())))
      throw new Error('Incomplete or incompatible Red Line save');
    for (const f of Object.values(result.fights)) {
      if (Timeline.resume(f).answers.length !== f.answers.length) throw new Error('Incompatible turn history');
    }
  }
  return result;
}

export const FORMAT = 'redline/save/1';
export const importSave = (text: string) => parse(text, true);
