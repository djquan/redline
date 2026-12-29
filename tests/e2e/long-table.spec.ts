import { test, expect } from './play';
import { read } from '../rules/reader';
import { travellingParty, type Observation } from '../rules/balance';
import type { Note } from '../../src/game/table';
import type { Entry } from '../../src/story/journal';
import { STORY } from '../../src/story/story';

/** Send a real campaign's chapters, decisions and combat inputs at the
 * production socket rate. Seed 18 takes a long route with several retries. */
async function campaign() {
  const notes: Note[] = [], bouts: Observation[] = [];
  let f = 0;
  const trip = await read(18, {
    play: travellingParty(18, trial => bouts.push(trial), 'outfit'), fullCampaign: true,
    chapterLog(chapter, tale, luck, log) {
      notes.push({ t: 'tale', chapter, trail: { tale, luck, entries: [] } });
      let before: Entry[] = [], n = 0;
      for (const e of log) {
        if (e.k === 'say' || e.k === 'scene') { before.push(e); continue; }
        if (e.k === 'fight') {
          do {
            const { plan, answers } = bouts.shift()!.result.timeline;
            notes.push({ t: 'fight', f: ++f, before, saved: { plan, answers: [], mark: 0 } });
            answers.forEach((a, at) => notes.push({ t: 'answer', f, at, a }));
          } while (bouts[0] && bouts[0].attempt > 1);
        }
        notes.push({ t: 'beat', n: n++, before, e });
        before = [];
      }
      if (chapter === STORY.at(-1)!.id) notes.push({ t: 'tale', chapter: null, trail: { tale, luck, entries: log } });
    },
  });
  expect(trip.problems).toEqual([]);
  expect(trip.tale.level).toBe(10);
  expect(bouts).toHaveLength(0);
  expect(notes.at(-1)).toMatchObject({ t: 'tale', chapter: null });
  return notes;
}

test('@cloud a late guest can recover the whole level ten campaign', async ({ page }) => {
  test.setTimeout(300_000);
  const notes = await campaign();
  await page.goto('/');
  const replay = await page.evaluate(async history => {
    const res = await fetch('/table', { method: 'POST' });
    if (!res.ok) throw new Error('Could not open a table');
    const { code, secret } = await res.json();
    const connect = (seat: string, after: number) => {
      const socket = new WebSocket('ws://' + location.host + '/table/' + code, ['redline', 'seat.' + seat]);
      const messages: string[] = [];
      let last = after;
      const ready = new Promise<void>((resolve, reject) => {
        socket.onopen = () => socket.send(JSON.stringify({ name: 'Rider', build: 'campaign', after }));
        socket.onclose = e => reject(new Error('Room closed at ' + last + ' with ' + e.code));
        socket.onmessage = e => {
          const packet = JSON.parse(e.data);
          if (packet.ready) { resolve(); return; }
          if (packet.id !== ++last) throw new Error('Missing record ' + last);
          if (packet.receipt) messages.push(packet.body);
        };
      });
      return { socket, ready, messages, cursor: () => last };
    };
    const host = connect(secret, 0);
    await host.ready;
    try {
      const ending = history.pop()!;
      const send = (note: Note) => host.socket.send(JSON.stringify({ receipt: crypto.randomUUID(), note }));
      const received = async (count: number) => {
        while (host.messages.length < count) {
          if (host.socket.readyState !== WebSocket.OPEN) throw new Error('Table filled at ' + host.cursor());
          await new Promise(resolve => setTimeout(resolve, 30));
        }
      };
      for (let i = 0; i < history.length; i += 76) {
        if (i) await new Promise(resolve => setTimeout(resolve, 10_200));
        const batch = history.slice(i, i + 76);
        batch.forEach(send);
        await received(i + batch.length);
      }
      const seat = crypto.randomUUID(), guest = connect(seat, 0);
      await guest.ready;
      const cursor = guest.cursor();
      guest.socket.close();
      send(ending);
      await received(history.length + 1);
      const resumed = connect(seat, cursor);
      await resumed.ready;
      resumed.socket.close();
      return { messages: guest.messages, missed: resumed.messages };
    } finally {
      if (host.socket.readyState === WebSocket.OPEN) host.socket.send(JSON.stringify({ close: true }));
      host.socket.close();
    }
  }, notes);
  const expected = JSON.parse(JSON.stringify(notes));
  expect(replay.messages.map(body => JSON.parse(body))).toEqual(expected.slice(0, -1));
  expect(replay.missed.map(body => JSON.parse(body))).toEqual(expected.slice(-1));
});
