import { randomInt } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

/** No vowels, so a code never spells anything, and nothing that looks like something else. */
const LETTERS = 'BCDFGHJKMNPQRTVWXZ', CODE = /^\/table\/([B-Z]{6})$/;
const LONGEST = 512 * 1024, FULL = 4 * 1024 * 1024, MOST_ROOMS = 24, KEPT = 12 * 3600_000;
/**
 * `grace` is how long somebody can drop off before the others are told, because phones drop connections all the time.
 * `pulse` is how often everybody hears from the relay. `silent` is how long a page can go without checking in before its
 * connection counts as dead. A phone that loses its signal never says goodbye.
 */
const TIMES = { grace: 4000, pulse: 15_000, silent: 50_000 };

interface Reader { who: string; heard: number }
interface Room { notes: string[]; size: number; readers: Map<ServerResponse, Reader>; /** Whoever the others think is here. */ present: Set<string>; touched: number }

/**
 * Passes notes between people playing together. Each room is a list that only grows, everyone reads it from the start
 * in the same order, and the relay never looks inside a note. All it adds is who has arrived and who has gone.
 */
export function relay({ grace, pulse, silent } = TIMES) {
  const rooms = new Map<string, Room>();
  const add = (room: Room, note: string) => {
    room.notes.push(note); room.size += note.length; room.touched = Date.now();
    for (const res of room.readers.keys()) send(res, room.notes.length - 1, note);
  };
  const send = (res: ServerResponse, at: number, note: string) => res.write(`id: ${at}\ndata: ${note}\n\n`);
  const sweep = () => { for (const [code, r] of rooms) if (!r.readers.size && Date.now() - r.touched > KEPT) rooms.delete(code); };
  setInterval(() => {
    sweep();
    for (const r of rooms.values()) for (const [res, { heard }] of r.readers) if (Date.now() - heard > silent) res.destroy(); else res.write('event: pulse\ndata: 1\n\n');
  }, pulse).unref();

  const open = (res: ServerResponse) => {
    sweep();
    if (rooms.size >= MOST_ROOMS) {
      const [idle] = [...rooms].filter(([, r]) => !r.readers.size).sort(([, a], [, b]) => a.touched - b.touched);
      if (!idle) return reply(res, 503);
      rooms.delete(idle[0]);
    }
    let code = '';
    do code = Array.from({ length: 6 }, () => LETTERS[randomInt(LETTERS.length)]).join(''); while (rooms.has(code));
    rooms.set(code, { notes: [], size: 0, readers: new Map(), present: new Set(), touched: Date.now() });
    reply(res, 201, { code });
  };
  const listen = (res: ServerResponse, room: Room, who: string, seen: number) => {
    if (room.size > FULL) return reply(res, 507);
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-accel-buffering': 'no' });
    room.notes.forEach((n, i) => { if (i > seen) send(res, i, n); });
    res.write('event: ready\ndata: 1\n\n');
    room.readers.set(res, { who, heard: Date.now() });
    if (!room.present.has(who)) { room.present.add(who); add(room, JSON.stringify({ t: 'here', who })); }
    res.on('close', () => {
      room.readers.delete(res);
      setTimeout(() => { if (room.present.has(who) && ![...room.readers.values()].some((r) => r.who === who)) { room.present.delete(who); add(room, JSON.stringify({ t: 'gone', who })); } }, grace).unref();
    });
  };
  const write = async (req: IncomingMessage, res: ServerResponse, room: Room) => {
    let body = '';
    req.setEncoding('utf8');
    for await (const chunk of req) if (body.length <= LONGEST) body += chunk;
    if (body.length > LONGEST) return reply(res, 413);
    if (room.size + body.length > FULL) return reply(res, 507);
    let note: unknown;
    try { note = JSON.parse(body); } catch { return reply(res, 400); }
    if (!note || typeof note !== 'object') return reply(res, 400);
    add(room, JSON.stringify(note)); reply(res, 204);
  };

  return (req: IncomingMessage, res: ServerResponse, next: () => void = () => reply(res, 404)) => {
    const { pathname, searchParams } = new URL(req.url!, 'http://relay');
    if (pathname === '/table') return req.method === 'POST' ? open(res) : reply(res, 405);
    if (!pathname.startsWith('/table/')) return next();
    const room = rooms.get(CODE.exec(pathname)?.[1] ?? '');
    if (!room) return reply(res, 404);
    if (req.method === 'HEAD') return reply(res, room.size >= FULL ? 507 : 204);
    if (req.method === 'POST') return void write(req, res, room).catch(() => res.destroy());
    const who = searchParams.get('who');
    if (req.method === 'DELETE') { rooms.delete(pathname.slice(-6)); reply(res, 204); for (const r of room.readers.keys()) r.end(); return; }
    if (req.method === 'PUT') { for (const r of room.readers.values()) if (r.who === who) r.heard = Date.now(); return reply(res, 204); }
    if (req.method !== 'GET' || !who || who.length > 40) return reply(res, 400);
    listen(res, room, who, Number(req.headers['last-event-id'] ?? searchParams.get('after') ?? -1));
  };
}

function reply(res: ServerResponse, status: number, body?: object) {
  res.writeHead(status, body ? { 'content-type': 'application/json' } : {}).end(body && JSON.stringify(body));
}
