import { expect, test } from 'vitest';
import { newTale } from '../../src/story/world';
import { board, stops } from '../../src/game/run';
import { fresh, parse, importSave, validEntry } from '../../src/game/saved';
import { readFileSync } from 'node:fs';

const legacy = readFileSync('docs/audit/motorman-before.json', 'utf8');

test('a complete previous export can still be imported', () => {
  expect(importSave(legacy).fights.run?.answers).toHaveLength(33);
  expect(importSave(JSON.stringify(fresh()))).toEqual(fresh());
});

test('local recovery never returns a rider without a boon list', () => {
  const s = fresh();
  s.run = board(s.party, 1);
  const text = JSON.stringify(s, (key, value) => key === 'boons' ? undefined : value);
  const loaded = parse(text);
  expect(loaded.run).toBeTruthy();
  expect(stops(loaded.run!)).toHaveLength(2);
  expect(() => importSave(text)).toThrow();
});

test.each(['settings', 'duplicate', 'index', 'position', 'gear', 'format', 'challenge', 'answers'])('refuse a broken export (%s)', kind => {
  const s = parse(legacy);
  if (kind === 'duplicate') s.party[1] = s.party[0]!;
  if (kind === 'index') s.run!.at = 1;
  if (kind === 'position') s.fights.run!.plan.party[0]!.at.x = -10;
  if (kind === 'gear') s.party[0]!.hands.main = 'missing';
  if (kind === 'answers') s.fights.run!.answers = [undefined];
  const raw = kind === 'settings' ? { settings: {} } : kind === 'format' ? { ...s, format: 'unknown' } : kind === 'challenge' ? { ...s, settings: { ...s.settings, challenge: 'missing' } } : s;
  expect(() => importSave(JSON.stringify(raw))).toThrow();
});

test.each(['journal', 'replay', 'volume', 'spent', 'ride', 'run challenge', 'fights'])('malformed %s cannot replace a complete save', kind => {
  const s = parse(legacy);
  if (kind === 'replay') Object.assign(s.fights.run!, { replay: { version: 1 } });
  if (kind === 'journal') Object.assign(s.trail, { entries: [null] });
  if (kind === 'spent') Object.assign(s.run!.riders[0]!.state, { spent: {} });
  if (kind === 'volume') Object.assign(s.settings, { volume: {} });
  if (kind === 'ride') Object.assign(s, { rides: [{ on: '2026-12-20', star: '', cleared: 2, finds: ['retired'] }] });
  if (kind === 'run challenge') Object.assign(s.run!, { challenge: 'retired' });
  if (kind === 'fights') Object.assign(s, { fights: [] });
  expect(() => importSave(JSON.stringify(s))).toThrow();
});

test('import rejects incompatible replays and looks without an available model', () => {
  const s = parse(legacy);
  const save = () => importSave(JSON.stringify(s));
  Object.assign(s.party[0]!.look, { body: 'missing' });
  expect(save).toThrow();
  s.party = fresh().party;
  s.fights.run!.answers[0] = { action: 'removed' };
  expect(save).toThrow();
});

test('the story can remember letting companions go after a defeat, but only as a real surrender', () => {
  const s = fresh();
  s.chapter = 'street';
  s.tale = s.trail.tale = newTale({ ...s.party[0]!, id: 'you' });
  const entry = { k: 'fight' as const, falls: 1, fallen: [], living: 0, yielded: true as const };
  s.trail.entries.push(entry);
  expect(importSave(JSON.stringify(s)).trail.entries).toEqual([entry]);
  for (const invalid of [{ yielded: 'no' }, { falls: 0 }, { fallen: ['Maren Holt'] }, { living: 1 }]) {
    expect(() => importSave(JSON.stringify({ ...s, trail: { ...s.trail, entries: [{ ...entry, ...invalid }] } }))).toThrow();
  }
});

test('reading preferences travel with a save without invalidating older exports', () => {
  const old = importSave(legacy);
  expect(old.settings).toMatchObject({ largeText: false, reduceMotion: false });
  old.settings.largeText = old.settings.reduceMotion = true;
  expect(importSave(JSON.stringify(old)).settings).toEqual(old.settings);
  for (const k of ['largeText', 'reduceMotion'] as const) {
    const text = JSON.stringify({ ...old, settings: { ...old.settings, [k]: 'yes' } });
    expect(parse(text).settings[k]).toBe(false);
    expect(() => importSave(text)).toThrow();
  }
});

test('a replay of a missed stop can be exported only as Sandbox practice', () => {
  const s = parse(legacy);
  const practice = structuredClone(s.fights.run!);
  practice.plan.rehearsal = true;
  s.fights.sandbox = practice;
  const save = () => importSave(JSON.stringify(s));
  expect(save().fights.sandbox).toEqual(practice);
  for (const invalid of [{ rehearsal: 1 }, { storyKey: 'kettle' }, { drill: 'crossfire' }]) {
    s.fights.sandbox = { ...practice, plan: { ...practice.plan, ...invalid } } as typeof practice;
    expect(save).toThrow();
  }
  s.fights.sandbox = practice;
  s.fights.run = practice;
  expect(save).toThrow();
  const recovered = parse(JSON.stringify(s));
  expect(recovered.fights.run).toBeUndefined();
  expect(recovered.fights.sandbox).toEqual(practice);
});

test('fight journals accept old victories and reject impossible loot counts', () => {
  const entry = { k: 'fight' as const, falls: 1, living: 0, fallen: [] };
  expect(validEntry(entry)).toBe(true);
  expect(validEntry({ ...entry, defeated: 3 })).toBe(true);
  for (const defeated of [-1, 0.5, Infinity]) expect(validEntry({ ...entry, defeated })).toBe(false);
  expect(validEntry({ ...entry, defeated: 1, yielded: true })).toBe(false);
});

test('a saved conversation may skip a chapter on an older journey but cannot duplicate one or include the future', () => {
  const save = fresh(), tale = newTale(save.party[0]!);
  save.tale = save.trail.tale = tale;
  save.chapter = 'crypt';
  const kettle = { id: 'kettle', history: [{ lines: ['The old road.'], speaker: 'Vane', chosen: 'Yes.' }] };
  const text = (chapters: unknown) => JSON.stringify({ ...save, chapters });
  expect(importSave(text(undefined)).chapters).toEqual([]);
  expect(importSave(text([kettle])).chapters).toEqual([kettle]);
  for (const invalid of [null, [null], [kettle, kettle], [{ ...kettle, id: 'crypt' }], [{ ...kettle, id: 'doors' }],
    [{ ...kettle, history: [{ lines: [42] }] }], [{ ...kettle, history: [{ lines: ['Hello'], speaker: {} }] }]]) {
    expect(() => importSave(text(invalid))).toThrow();
    const recovered = parse(text(invalid));
    expect(recovered.chapters).toEqual([]);
    expect(recovered.chapter).toBe('crypt');
  }
});

test('a level ten save loads, but growth cannot loop over an invalid level', () => {
  const s = fresh();
  const tale = newTale(s.party[0]!);
  s.tale = s.trail.tale = tale;
  tale.level = 10;
  expect(importSave(JSON.stringify(s)).tale?.level).toBe(10);
  for (const level of [4.5, 11, 1e20]) {
    tale.level = level;
    expect(parse(JSON.stringify(s)).tale).toBeNull();
    expect(() => importSave(JSON.stringify(s))).toThrow();
  }
});

test('a missing lesson never costs a whole campaign or moves a later choice to another level', () => {
  const s = fresh(), t = newTale({ ...s.party[0]!, id: 'you' });
  s.tale = s.trail.tale = t;
  t.level = 7;
  t.learned.you = ['retired-talent', '', '', 'night-porter', '', 'rain-or-shine'];
  const text = JSON.stringify(s);
  const loaded = parse(text);
  expect(loaded.tale?.level).toBe(7);
  expect(loaded.tale?.learned.you).toEqual(['', '', '', 'night-porter', '', 'rain-or-shine']);
  expect(loaded.trail.tale?.learned).toEqual(loaded.tale?.learned);
  expect(() => importSave(text)).toThrow();
  expect(validEntry({ k: 'grow', picks: { you: 'retired-talent' } })).toBe(false);
  expect(validEntry({ k: 'grow', picks: { you: 'stolen-second' } })).toBe(true);
  expect(importSave(JSON.stringify(loaded)).tale?.level).toBe(7);
});

test('a malformed talent row is recovered separately from the other riders', () => {
  const s = fresh(), t = newTale({ ...s.party[0]!, id: 'you' });
  s.tale = s.trail.tale = t;
  t.level = 7;
  t.learned = { you: ['battle-medicine'], maren: ['lunge'] };
  const text = JSON.stringify(s, (key, value) => key === 'you' && Array.isArray(value) ? 'bogus' : value);
  expect(parse(text).tale?.learned).toEqual({ maren: ['lunge'] });
  expect(() => importSave(text)).toThrow();
});
