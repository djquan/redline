import { type Server, createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { relay } from '../../server/relay';
import { Ledger, type Note, caughtUp, readNote } from '../../src/game/table';
import { PREMADES } from '../../src/rules/premades';
import { newTale } from '../../src/story/world';

let server: Server, at = '';
beforeAll(async () => { server = createServer(relay({ grace: 50, pulse: 40, silent: 300 })); await new Promise<void>((r) => server.listen(0, '127.0.0.1', r)); at = `http://127.0.0.1:${(server.address() as AddressInfo).port}`; });
afterAll(() => { server.closeAllConnections(); server.close(); });

const post = (path: string, body?: string) => fetch(at + path, { method: 'POST', ...(body === undefined ? {} : { body }) });
const opened = async () => ((await (await post('/table')).json()) as { code: string }).code;
/** Listens the way a browser does, until `enough` notes have come. */
async function listen(code: string, who: string, enough: number, last?: number) {
  const stop = new AbortController(), res = await fetch(`${at}/table/${code}?who=${who}`, { signal: stop.signal, headers: last === undefined ? {} : { 'last-event-id': String(last) } });
  const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader(), notes: { id: number; note: { t: string; who?: string; n?: number } }[] = [];
  let text = '';
  while (notes.length < enough) {
    const { value, done } = await reader.read();
    if (done) break;
    text += value;
    const whole = text.split('\n\n'); text = whole.pop()!;
    for (const x of whole) { const m = /^id: (\d+)\ndata: (.*)$/.exec(x); if (m) notes.push({ id: Number(m[1]), note: JSON.parse(m[2]!) }); }
  }
  return { notes, hangUp: () => stop.abort() };
}

describe('the relay', () => {
  test('gives everybody every note in the same order, whenever they arrive', async () => {
    const code = await opened();
    expect(code).toMatch(/^[B-Z]{6}$/);
    await Promise.all(Array.from({ length: 30 }, (_, n) => post(`/table/${code}`, JSON.stringify({ t: 'x', n }))));
    const [a, b] = await Promise.all([listen(code, 'ann', 32), listen(code, 'bob', 32)]);
    expect(a.notes).toEqual(b.notes);
    expect(a.notes.map((x) => x.id)).toEqual(Array.from({ length: 32 }, (_, i) => i));
    expect(new Set(a.notes.filter((x) => x.note.t === 'here').map((x) => x.note.who))).toEqual(new Set(['ann', 'bob']));
    a.hangUp(); b.hangUp();
  });
  test('picks up where a dropped connection left off, and only says somebody has gone if they stay gone', async () => {
    const code = await opened();
    await post(`/table/${code}`, '{"t":"x"}'); await post(`/table/${code}`, '{"t":"y"}');
    const first = await listen(code, 'ann', 3);
    first.hangUp();
    const back = await listen(code, 'ann', 1, 0);
    expect(back.notes[0]).toEqual({ id: 1, note: { t: 'y' } });
    await new Promise((r) => setTimeout(r, 120));
    back.hangUp();
    const other = await listen(code, 'bob', 5);
    expect(other.notes.filter((x) => x.note.t === 'gone').map((x) => x.note.who)).toEqual(['ann']);
    other.hangUp();
  });
  test('a page that stops checking in counts as gone, and one that keeps on doesn’t', async () => {
    const code = await opened(), ann = await listen(code, 'ann', 1), bob = await listen(code, 'bob', 2);
    const check = setInterval(() => void fetch(`${at}/table/${code}?who=ann`, { method: 'PUT' }), 50);
    await new Promise((r) => setTimeout(r, 600));
    clearInterval(check);
    const after = await listen(code, 'cat', 4);
    expect(after.notes.map((x) => `${x.note.t} ${x.note.who}`)).toEqual(['here ann', 'here bob', 'gone bob', 'here cat']);
    for (const x of [ann, bob, after]) x.hangUp();
  });
  test('a closed table is gone for everybody', async () => {
    const code = await opened(), ann = await listen(code, 'ann', 1);
    expect((await fetch(`${at}/table/${code}`, { method: 'DELETE' })).status).toBe(204);
    expect((await post(`/table/${code}`, '{}')).status).toBe(404);
    ann.hangUp();
  });
  test('a crowd of forgotten tables never stops somebody opening one, and never pushes out a table in use', async () => {
    const mine = await opened(), ann = await listen(mine, 'ann', 1);
    for (let i = 0; i < 40; i++) {
      await fetch(`${at}/table/${mine}?who=ann`, { method: 'PUT' });
      expect((await post('/table')).status).toBe(201);
    }
    expect((await post(`/table/${mine}`, '{}')).status).toBe(204);
    ann.hangUp();
  });
  test('turns away wrong codes, junk and anything too big', async () => {
    const code = await opened();
    expect((await post('/table/ZZZZZZ', '{}')).status).toBe(404);
    expect((await post(`/table/${code}`, 'nonsense')).status).toBe(400);
    expect((await post(`/table/${code}`, '7')).status).toBe(400);
    expect((await post(`/table/${code}`, JSON.stringify({ t: 'x'.repeat(600_000) }))).status).toBe(413);
    expect((await fetch(`${at}/table/${code}`)).status).toBe(400);
    expect((await fetch(`${at}/table`)).status).toBe(405);
    expect((await fetch(`${at}/elsewhere`)).status).toBe(404);
    expect((await fetch(`${at}/table/${code}`, { method: 'HEAD' })).status).toBe(204);
    expect((await fetch(`${at}/table/ZZZZZZ`, { method: 'HEAD' })).status).toBe(404);
  });
});

describe('the ledger', () => {
  const trail = { tale: newTale(PREMADES[0]!), luck: [], entries: [] }, roam = (to: string): Note & { t: 'beat' } => ({ t: 'beat', n: 0, before: [], e: { k: 'roam', to, at: [] } });
  const saved = { plan: {} as never, answers: [], mark: 0 };
  const after = (...notes: Note[]) => { const l = new Ledger(); for (const n of notes) l.apply(n); return l; };
  const here = (who: string): Note => ({ t: 'here', who });
  const hello = (who: string): Note => ({ t: 'hello', who, name: who, build: '1' });

  test('changing gear preserves a vote and lets someone joining late catch up without getting future loot', () => {
    const l = after({ t: 'tale', chapter: 'one', trail }, { t: 'lean', n: 0, who: 'bob', id: 'talk' });
    const original = l.now!;
    const update = { t: 'gear', chapter: 'one', equipped: { vest: 'pip' } } as const;
    l.apply(readNote(JSON.stringify(update))!);
    expect(l.now).toBe(original);
    expect(l.leans.get('bob')).toBe('talk');
    expect(l.now!.trail.tale!.equipped).toEqual({ vest: 'pip' });
    expect(l.now!.trail.tale!.pack ?? []).toEqual([]);
    const invalid: Record<string, string>[] = [{ vest: 'nobody' }, { vest: 'pip', badge: 'pip', gloves: 'pip' }, { unknown: 'pip' }];
    for (const equipped of invalid) {
      l.apply({ ...update, equipped });
      expect(l.now!.trail.tale!.equipped).toEqual({ vest: 'pip' });
    }
    l.apply({ ...update, equipped: {} });
    expect(l.now!.trail.tale!.equipped).toEqual({});
    l.apply({ t: 'tale', chapter: 'two', trail });
    l.apply(update);
    expect(l.now!.trail.tale!.equipped ?? {}).toEqual({});
  });

  test('deals the party out in turn, and hands a missing player’s heroes to the host until they’re back', () => {
    const l = after(here('ann'), hello('ann'), hello('bob'), here('bob')), held = () => [0, 1, 2, 3].map((i) => l.holder(i)!.who);
    expect(held()).toEqual(['ann', 'bob', 'ann', 'bob']);
    l.apply({ t: 'gone', who: 'bob' }); expect(held()).toEqual(['ann', 'ann', 'ann', 'ann']);
    l.apply({ t: 'here', who: 'bob' }); expect(held()).toEqual(['ann', 'bob', 'ann', 'bob']);
    l.apply(hello('bob')); expect(l.players).toHaveLength(2);
  });
  test('somebody who comes back in a new tab gets their old place, not another one', () => {
    const l = after(here('ann'), hello('ann'), here('bob'), hello('bob'), { t: 'gone', who: 'bob' }, { t: 'hello', who: 'bob2', name: 'bob', build: '1' }, here('bob2'));
    expect(l.players.map((p) => p.who)).toEqual(['ann', 'bob2']);
    expect([0, 1, 2, 3].map((i) => l.holder(i)!.who)).toEqual(['ann', 'bob2', 'ann', 'bob2']);
  });
  test('somebody whose page closed before it ever listened holds nobody', () => {
    const l = after(here('ann'), hello('ann'), hello('bob'));
    expect([0, 1, 2, 3].map((i) => l.holder(i)!.who)).toEqual(['ann', 'ann', 'ann', 'ann']);
  });
  test('a third rider keeps their hero when another player drops or returns on a fresh page', () => {
    const l = after(here('ann'), hello('ann'), hello('bob'), here('bob'), hello('cat'), here('cat'),
      { t: 'tale', chapter: 'crypt', trail }, { t: 'fight', f: 1, saved, before: [] });
    const held = () => [0, 1, 2, 3].map(i => l.holder(i)!.who);
    expect(held()).toEqual(['ann', 'bob', 'cat', 'ann']);
    l.apply({ t: 'gone', who: 'bob' });
    expect(held()).toEqual(['ann', 'ann', 'cat', 'ann']);
    expect(l.owner(1)?.name).toBe('bob');
    l.apply({ t: 'hello', who: 'bob2', name: 'bob', build: '1' });
    expect(held()).toEqual(['ann', 'ann', 'cat', 'ann']);
    l.apply(here('bob2'));
    expect(held()).toEqual(['ann', 'bob2', 'cat', 'ann']);
    l.apply({ t: 'gone', who: 'bob2' });
    l.apply({ t: 'fight', f: 2, saved, before: [] });
    expect(held()).toEqual(['ann', 'cat', 'ann', 'cat']);
  });
  test('a late arrival can play, but a hello without a connection never takes a hero', () => {
    const l = after(here('ann'), hello('ann'), hello('bob'),
      { t: 'tale', chapter: 'crypt', trail }, { t: 'fight', f: 1, saved, before: [] });
    expect(l.owner(1)?.name).toBe('ann');
    l.apply(here('bob'));
    expect(l.owner(1)?.name).toBe('bob');
    l.apply({ t: 'gone', who: 'ann' });
    expect(l.holder(0)?.name).toBe('ann');
  });
  test('counts only the first answer to each question', () => {
    const l = after({ t: 'tale', chapter: 'crypt', trail }, { t: 'fight', f: 1, saved, before: [{ k: 'say' }] });
    l.apply({ t: 'answer', f: 1, at: 0, a: true }); l.apply({ t: 'answer', f: 1, at: 0, a: false }); l.apply({ t: 'answer', f: 1, at: 2, a: true }); l.apply({ t: 'answer', f: 9, at: 1, a: true });
    expect(l.now!.bouts[0]!.answers).toEqual([true]);
  });
  test('a fight that was sent twice is still one fight', () => {
    const l = after({ t: 'tale', chapter: 'crypt', trail }, { t: 'fight', f: 1, saved, before: [{ k: 'say' }] }, { t: 'fight', f: 1, saved, before: [{ k: 'say' }] }, { t: 'answer', f: 1, at: 0, a: true });
    expect(l.now!.bouts.map((b) => b.answers)).toEqual([[true]]);
  });
  test('somebody pushed out of their place by a namesake gets one back by saying hello again', () => {
    const l = after(here('ann'), hello('ann'), here('bob'), hello('bob'), { t: 'gone', who: 'bob' }, { t: 'hello', who: 'bob2', name: 'bob', build: '1' }, here('bob2'), here('bob'), hello('bob'));
    expect(l.players.map((p) => p.who)).toEqual(['ann', 'bob2', 'bob']);
  });
  test('keeps the pages turned on the way to each decision, so nobody catching up has to turn them again', () => {
    const entries = [{ k: 'scene' as const, id: 'metro' }, { k: 'say' as const }, roam('road').e, { k: 'say' as const }, roam('bar').e];
    const l = after({ t: 'tale', chapter: 'one', trail: { ...trail, entries: [...entries, { k: 'say' }] } });
    expect(caughtUp(l.now!)).toEqual(entries);
    l.apply({ t: 'fight', f: 1, saved, before: [{ k: 'say' }] });
    expect(caughtUp(l.now!)).toEqual([...entries, { k: 'say' }]);
    l.apply({ t: 'beat', n: 2, before: [{ k: 'say' }], e: { k: 'fight', falls: 0, fallen: [], living: 0 } });
    expect(caughtUp(l.now!)).toHaveLength(entries.length + 2);
  });
  test('keeps earlier chapters and fights for whoever is still in them', () => {
    const l = after({ t: 'tale', chapter: 'one', trail }, { t: 'fight', f: 1, saved, before: [{ k: 'say' }] }, { t: 'answer', f: 1, at: 0, a: true }, { t: 'beat', n: 0, before: [], e: { k: 'fight', falls: 0, fallen: [], living: 0 } }, { t: 'tale', chapter: 'two', trail });
    expect(l.tellings.map((t) => [t.chapter, t.beats.length, t.bouts.length])).toEqual([['one', 1, 1], ['two', 0, 0]]);
    expect(l.tellings[0]!.bouts[0]).toMatchObject({ n: 0, answers: [true] });
  });
  test('a host who leaves and comes back carries on the same telling, but starting over begins a new one', () => {
    const l = after({ t: 'tale', chapter: 'one', trail }, roam('road')), entries = [{ k: 'say' as const }, roam('road').e, roam('bar').e];
    l.apply({ t: 'tale', chapter: 'one', trail: { ...trail, entries } });
    expect(l.tellings).toHaveLength(1); expect(l.now!.beats).toHaveLength(2);
    l.apply({ t: 'tale', chapter: 'one', trail: { ...trail, tale: newTale(PREMADES[1]!) } });
    expect(l.tellings).toHaveLength(2);
    l.apply({ ...roam('road') }); l.apply({ t: 'tale', chapter: 'one', trail: { ...trail, tale: newTale(PREMADES[1]!) } });
    expect(l.tellings).toHaveLength(3);
  });
  test('forgets what people would have done once it’s decided', () => {
    const l = after({ t: 'tale', chapter: 'one', trail }, { t: 'lean', n: 0, id: 'bar', who: 'bob' });
    expect([...l.leans]).toEqual([['bob', 'bar']]);
    l.apply(roam('road')); expect(l.leans.size).toBe(0);
    l.apply({ t: 'lean', n: 0, id: 'bar', who: 'bob' }); expect(l.leans.size).toBe(0);
  });
});

test('malformed table messages are ignored before they can advance the story', () => {
  for (const x of ['{', 'null', '{}', '{"t":"tale"}', '{"t":"gear","chapter":"one","equipped":[]}', '{"t":"gear","chapter":"one","equipped":{"vest":1}}', '{"t":"beat","n":1}', '{"t":"beat","n":0,"before":[],"e":{"k":"roam","to":"hall","at":[null]}}', '{"t":"fight","saved":{}}', '{"t":"answer","at":2,"a":null}'])
    expect(readNote(x)).toBeNull();
  expect(readNote('{"t":"gone","who":"ann"}')).toEqual({ t: 'gone', who: 'ann' });
});
