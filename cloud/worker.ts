import { DurableObject } from 'cloudflare:workers';

interface Env {
  TABLES: DurableObjectNamespace<GameRoom>;
  ADMISSIONS: DurableObjectNamespace<Admissions>;
  OPEN_LIMIT: RateLimit;
  JOIN_LIMIT: RateLimit;
  DAILY_TABLES: string;
  MULTIPLAYER: string;
}

const DAY = 86_400_000;
const MAX_NOTES = 1024, MAX_BYTES = 4 * 1024 * 1024, MAX_PLAYERS = 4;
const json = (data: object, status: number) => Response.json(data, { status, headers: { 'cache-control': 'no-store' } });
const unavailable = (status: number) => json({ error: 'unavailable' }, status);

// Room creation is the only operation shared across tables. Reserve capacity
// before creating the room so concurrent requests cannot overshoot the cap.
export class Admissions extends DurableObject<Env> {
  reserve() {
    const sql = this.ctx.storage.sql;
    sql.exec('CREATE TABLE IF NOT EXISTS budget (id INTEGER PRIMARY KEY, day INTEGER, used INTEGER)');
    const day = Math.floor(Date.now() / DAY);
    const used = sql.exec<{used: number}>('SELECT used FROM budget WHERE id=1 AND day=?', day).toArray()[0]?.used ?? 0;
    const limit = Number(this.env.DAILY_TABLES);
    if (!Number.isInteger(limit) || used >= Math.min(limit, 24)) return false;
    sql.exec('INSERT OR REPLACE INTO budget VALUES(1, ?, ?)', day, used + 1);
    console.log(JSON.stringify({ event: 'table_reserved', day, used: used + 1, limit }));
    return true;
  }
}

function code() {
  const alphabet = 'BCDFGHJKMNPQRTVWXZ';
  return Array.from(crypto.getRandomValues(new Uint32Array(12)), n => alphabet[n % alphabet.length]).join('');
}

// Only this derived ID is visible to peers. The seat secret never appears in
// an invitation, URL, stored note, or WebSocket broadcast.
async function identity(secret: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
  return Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2, '0')).join('');
}

function upgrade(client: WebSocket) {
  return new Response(null, { status: 101, webSocket: client, headers: { 'Sec-WebSocket-Protocol': 'redline' } });
}
function reject(reason: number) {
  const { 0: client, 1: server } = new WebSocketPair();
  server.accept();
  server.close(reason, 'Unavailable');
  return upgrade(client);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url), path = url.pathname;
    if (path !== '/table' && !path.startsWith('/table/')) return unavailable(404);
    if (request.headers.get('Origin') !== url.origin) return unavailable(403);
    const key = request.headers.get('CF-Connecting-IP') ?? 'local';
    if (path === '/table' && request.method === 'POST') {
      if (env.MULTIPLAYER !== 'on') return unavailable(200);
      if (!(await env.OPEN_LIMIT.limit({ key })).success) return unavailable(429);
      if (!await env.ADMISSIONS.getByName('daily').reserve()) return json({ error: 'capacity' }, 200);
      const room = code(), secret = crypto.randomUUID();
      if (!await env.TABLES.getByName(room).create(await identity(secret))) return unavailable(503);
      return json({ code: room, secret }, 201);
    }
    if (request.method !== 'GET' || request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return unavailable(405);
    const seat = /^redline,\s*seat\.([a-f0-9-]{36})$/.exec(request.headers.get('Sec-WebSocket-Protocol') ?? '')?.[1];
    if (!seat) return unavailable(400);
    if (env.MULTIPLAYER !== 'on' || !(await env.JOIN_LIMIT.limit({ key })).success) return reject(4429);
    const room = /^\/table\/([BCDFGHJKMNPQRTVWXZ]{12})$/.exec(path)?.[1];
    if (!room) return reject(4404);
    return env.TABLES.getByName(room).fetch('https://table.internal/', {
      headers: { Upgrade: 'websocket', 'X-Seat': await identity(seat), 'Sec-WebSocket-Protocol': 'redline' },
    });
  },
} satisfies ExportedHandler<Env>;

interface Seat { who: string; host: boolean; joined: boolean; since: number; count: number }
type Row = { id: number; body: string; bytes: number; receipt: string };
const seatOf = (ws: WebSocket): Seat => ws.deserializeAttachment();
const record = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const send = (ws: WebSocket, packet: object) => {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(packet));
};

export class GameRoom extends DurableObject<Env> {
  private get sql() { return this.ctx.storage.sql; }
  private exists() { return this.sql.exec("SELECT 1 FROM sqlite_master WHERE name='notes'").toArray().length > 0; }
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  async create(host: string) {
    if (this.exists()) return false;
    this.sql.exec('CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT, bytes INTEGER, receipt TEXT)');
    this.sql.exec("INSERT INTO notes VALUES (0, ?, 0, '')", host);
    await this.ctx.storage.setAlarm(Date.now() + DAY / 2);
    return true;
  }

  fetch(req: Request) {
    if (!this.exists()) return reject(4404);
    const who = req.headers.get('X-Seat');
    if (!who) return unavailable(403);
    const host = this.sql.exec<{body: string}>('SELECT body FROM notes WHERE id=0').one().body === who;
    const sockets = this.ctx.getWebSockets();
    const others = sockets.filter(ws => seatOf(ws).who !== who);
    if (!host && others.filter(ws => !seatOf(ws).host).length >= MAX_PLAYERS - 1) return reject(4409);
    if (this.last().id >= MAX_NOTES - 2) return reject(4409);
    for (const ws of sockets) if (seatOf(ws).who === who) ws.close(4410, 'Replaced');
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ who, host, joined: false, since: Date.now(), count: 0 } satisfies Seat);
    return upgrade(client);
  }

  private last() { return this.sql.exec<Row>('SELECT * FROM notes ORDER BY id DESC LIMIT 1').one(); }
  private append(note: object, receipt = '') {
    const body = JSON.stringify(note), last = this.last(), id = last.id + 1;
    const bytes = last.bytes + new TextEncoder().encode(body).byteLength;
    if (id > MAX_NOTES || bytes > MAX_BYTES) {
      console.log(JSON.stringify({ event: 'table_full', id, bytes }));
      void this.remove(4409);
      return false;
    }
    this.sql.exec('INSERT INTO notes VALUES (?, ?, ?, ?)', id, body, bytes, receipt);
    for (const peer of this.ctx.getWebSockets()) if (seatOf(peer).joined) send(peer, { id, body, receipt });
    return true;
  }

  webSocketMessage(ws: WebSocket, data: string | ArrayBuffer) {
    if (ws.readyState !== WebSocket.OPEN || !this.exists()) return;
    const seat = seatOf(ws), { who, host } = seat;
    if (this.env.MULTIPLAYER !== 'on') return ws.close(4429, 'Paused');
    if (Date.now() - seat.since >= 10_000) { seat.since = Date.now(); seat.count = 0; }
    if (++seat.count > (host ? 80 : 30)) return ws.close(4429, 'Slow down');
    if (typeof data !== 'string' || data.length > (host ? 524288 : 8192)) return ws.close(4400, 'Invalid size');
    let packet: unknown;
    try { packet = JSON.parse(data); } catch { return ws.close(4400, 'Invalid JSON'); }
    if (!record(packet)) return ws.close(4400, 'Invalid packet');
    if (!seat.joined) {
      const { name, build, after } = packet;
      if (typeof name !== 'string' || name.length > 24 || typeof build !== 'string' || build.length > 64 ||
          typeof after !== 'number' || !Number.isSafeInteger(after) || after < 0 || after > this.last().id) return ws.close(4400, 'Invalid seat');
      if (!host && !this.last().id) return ws.close(4404, 'Host has not arrived');
      for (const { id, body, receipt } of this.sql.exec<Row>('SELECT * FROM notes WHERE id > ? ORDER BY id', after)) {
        send(ws, { id, body, receipt });
      }
      seat.joined = true;
      ws.serializeAttachment(seat);
      if (!this.append({ t: 'hello', who, name, build }) || !this.append({ t: 'here', who })) return;
      send(ws, { ready: true, who, host });
      return;
    }
    ws.serializeAttachment(seat);
    if (packet.close === true) return host ? this.remove(4404) : ws.close(4403, 'Only the host can close the table');
    const { note, receipt } = packet;
    if (!record(note) || typeof receipt !== 'string' || !/^[a-f0-9-]{36}$/.test(receipt)) return ws.close(4400, 'Invalid note');
    if (note.t === 'lean' && typeof note.id === 'string' && note.id.length <= 128 && Number.isSafeInteger(note.n)) {
      this.append({ t: 'lean', who, n: note.n, id: note.id }, receipt);
    } else if (host && typeof note.t === 'string' && ['tale', 'gear', 'fight', 'beat', 'answer'].includes(note.t)) {
      this.append(note, receipt);
    } else if (!host && note.t === 'answer') {
      // Only the host can commit a combat decision. Its live encounter checks
      // both ownership and legality before the answer enters the durable log.
      for (const peer of this.ctx.getWebSockets()) if (seatOf(peer).host && seatOf(peer).joined) send(peer, { proposal: note, who });
    } else ws.close(4403, 'Not allowed');
  }

  webSocketClose(ws: WebSocket) {
    const { joined, who } = seatOf(ws);
    if (!joined || !this.exists()) return;
    if (!this.ctx.getWebSockets().some(p => p !== ws && seatOf(p).who === who && seatOf(p).joined)) this.append({ t: 'gone', who });
  }
  webSocketError(ws: WebSocket) { ws.close(1011, 'Disconnected'); }
  alarm() { return this.remove(4404); }
  private async remove(code: number) {
    for (const peer of this.ctx.getWebSockets()) peer.close(code, 'Table closed');
    await this.ctx.storage.deleteAll();
  }
}
