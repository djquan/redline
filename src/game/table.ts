import { cloud, CloudLink, codeLength } from './cloud';
import type { Answer } from '../rules/encounter';
import { validLedger, validPack } from '../story/pack';
import type { Entry } from '../story/journal';
import { type Trail, playable, validEntry } from './saved';
import type { SavedFight } from './timeline';

/** Which build of the game wrote a note. Two different builds could disagree about a fight. */
declare const __BUILD__: string;

/** Everything people at the same table tell each other. The host runs the story, and anybody can answer for the heroes they hold. */
export type Note =
  | { t: 'hello'; who: string; name: string; build: string }
  | { t: 'here' | 'gone'; who: string }
  | { t: 'tale'; chapter: string | null; trail: Trail }
  | { t: 'gear'; chapter: string; equipped: Record<string, string> }
  | ({ t: 'beat'; n: number } & Beat)
  | { t: 'fight'; f: number; saved: SavedFight; before: Entry[] }
  | { t: 'answer'; f: number; at: number; a: Answer }
  | { t: 'lean'; n: number; id: string; who: string };

const ordinal = (n: unknown) => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;
const entries = (list: Entry[]) => Array.isArray(list) && list.every(validEntry);

export function readNote(text: string): Note | null {
  try {
    const x: Note = JSON.parse(text);
    switch (x?.t) {
      case 'hello': return typeof x.who === 'string' && typeof x.name === 'string' && typeof x.build === 'string' ? x : null;
      case 'here': case 'gone': return typeof x.who === 'string' ? x : null;
      case 'tale': return (x.chapter === null || typeof x.chapter === 'string') && entries(x.trail?.entries) && Array.isArray(x.trail.luck) && x.trail.tale?.you && validLedger(x.trail.tale.ledger) ? x : null;
      case 'gear': return typeof x.chapter === 'string' && x.equipped && typeof x.equipped === 'object'
        && !Array.isArray(x.equipped) && Object.values(x.equipped).every(v => typeof v === 'string') ? x : null;
      case 'beat': return ordinal(x.n) && entries(x.before) && validEntry(x.e) ? x : null;
      case 'fight': return ordinal(x.f) && entries(x.before) && playable(x.saved) ? x : null;
      case 'answer': return ordinal(x.f) && ordinal(x.at) && (typeof x.a === 'boolean' || typeof x.a?.action === 'string') ? x : null;
      case 'lean': return ordinal(x.n) && typeof x.id === 'string' && typeof x.who === 'string' ? x : null;
      default: return null;
    }
  } catch { return null; }
}

/** One decision, the pages turned on the way to it, and how the dice went. Everybody turns their own pages, so `before` is only for catching up. */
export interface Beat { e: Entry; before: Entry[]; note?: string | undefined }
export const beatsOf = (entries: Entry[]) => split(entries).beats;
/** Pages turned since the latest decision. */
export const sinceLast = (entries: Entry[]) => split(entries).before;
function split(entries: Entry[]) {
  const beats: Beat[] = [];
  let before: Entry[] = [];
  for (const e of entries) if (e.k === 'say' || e.k === 'scene') before.push(e); else { beats.push({ e, before }); before = []; }
  return { beats, before };
}
/** Everything a story needs to pick itself up where the host is: after the latest decision, or in the fight that is on. */
export const caughtUp = ({ beats, bouts }: Pick<Telling, 'beats' | 'bouts'>) => [...beats.flatMap((b) => [...b.before, b.e]), ...(bouts.findLast((b) => b.n === beats.length)?.before ?? [])];
export interface Player { who: string; name: string; here: boolean; build: string }

/** One go at a fight. `n` is the decision the story is waiting on while it's fought. */
export interface Bout { f: number; n: number; before: Entry[]; saved: SavedFight; answers: Answer[] }
/** One chapter as the host is telling it. A null chapter is the end. */
export interface Telling { chapter: string | null; trail: Trail; beats: Beat[]; bouts: Bout[] }

/**
 * Who is playing and what they have decided, worked out from the notes in the order the relay put them in.
 * Finished chapters stay, because somebody who reads slowly may still be in one.
 */
export class Ledger {
  players: Player[] = [];
  tellings: Telling[] = [];
  leans = new Map<string, string>();
  /** Whoever has a connection open. Saying hello isn't enough, because a page can close before it ever listens. */
  private readonly present = new Set<string>();
  /** Keep a chair for a player who disconnects during a fight. Deal afresh for the next one. */
  private chairs?: Player[];

  private takeSeat(p: Player) {
    if (p.here && this.chairs && !this.chairs.includes(p)) this.chairs.push(p);
  }

  apply(x: Note) {
    const now = this.now;
    switch (x.t) {
      case 'hello': {
        const known = this.players.find(q => q.who === x.who);
        // A new tab may reclaim a missing friend's place. Never replace the host or a live player.
        const returning = known ?? this.players.find((q, i) => i > 0 && !q.here && q.name === x.name);
        const player = { who: x.who, name: x.name, build: x.build, here: this.present.has(x.who) };
        if (returning) Object.assign(returning, player);
        else this.players.push(player);
        this.takeSeat(returning ?? player);
        return;
      }
      case 'here': case 'gone': {
        if (x.t === 'here') this.present.add(x.who); else this.present.delete(x.who);
        const p = this.players.find(q => q.who === x.who);
        if (p) { p.here = x.t === 'here'; this.takeSeat(p); }
        return;
      }
      case 'tale': {
        const beats = beatsOf(x.trail.entries), same = now?.chapter === x.chapter && beats.length >= now.beats.length && JSON.stringify(now.trail.tale) === JSON.stringify(x.trail.tale);
        if (same) now.beats.push(...beats.slice(now.beats.length)); else this.tellings.push({ chapter: x.chapter, trail: x.trail, beats, bouts: [] });
        this.leans.clear(); return;
      }
      case 'gear': {
        // Keep votes and page positions intact. Finds earned here arrive separately in the journal.
        if (!now?.trail.tale?.bonds || now.chapter !== x.chapter) return;
        const tale = { ...now.trail.tale, equipped: x.equipped };
        if (validPack(tale)) now.trail = { ...now.trail, tale };
        return;
      }
      case 'beat': if (now?.beats.length === x.n) { now.beats.push({ e: x.e, before: x.before, note: x.note }); this.leans.clear(); } return;
      case 'fight':
        if (now && !now.bouts.some(b => b.f === x.f)) {
          this.chairs = this.players.filter((p, i) => !i || p.here);
          now.bouts.push({ f: x.f, n: now.beats.length, before: x.before, saved: x.saved, answers: [...x.saved.answers] });
        }
        return;
      case 'answer': { const b = now?.bouts.at(-1); if (b?.f === x.f && b.answers.length === x.at) b.answers.push(x.a); return; }
      case 'lean': if (now?.beats.length === x.n) this.leans.set(x.who, x.id); return;
    }
  }

  get now(): Telling | undefined { return this.tellings.at(-1); }
  get host(): Player | undefined { return this.players[0]; }
  owner(hero: number): Player | undefined {
    const players = this.chairs ?? this.players.filter(p => p.here);
    return players[hero % (players.length || 1)] ?? this.host;
  }
  holder(hero: number): Player | undefined {
    const owner = this.owner(hero);
    return owner?.here ? owner : this.host;
  }
}

export interface Pass { code: string; me: string }
const CHECK_IN = 15_000, QUIET = 50_000;
const POCKET = 'redline.table';
export function forgetTable() {
  try { sessionStorage.removeItem(POCKET); } catch { /* Storage is unavailable. */ }
}

/** The table this tab was at, so a reload sits back down in the same chair. */
export function pocketed(): (Pass & { host: boolean; secret?: string }) | null {
  try {
    const x: unknown = JSON.parse(sessionStorage.getItem(POCKET) ?? 'null');
    if (x && typeof x === 'object' && 'code' in x && typeof x.code === 'string' && x.code.length === codeLength && /^[B-Z]+$/.test(x.code) &&
        'host' in x && typeof x.host === 'boolean' && 'me' in x && typeof x.me === 'string') {
      const saved = { code: x.code, me: x.me, host: x.host };
      if (!cloud) return saved;
      if ('secret' in x && typeof x.secret === 'string' && /^[a-f0-9-]{36}$/.test(x.secret)) return { ...saved, secret: x.secret };
    }
  } catch { /* A private window may have no session storage. */ }
  return null;
}

/** Works without a secure page, which randomUUID doesn't. */
const someone = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');

/** A place at a table, kept in step with everybody else's. */
export class Table {
  readonly ledger = new Ledger();
  /** Called after every note, once the ledger has it. */
  onNote: (x: Note) => void = () => {};
  /** Called if the table is gone, because the host closed it or the relay restarted. */
  onLost: (reason: 'gone' | 'full' | 'offline') => void = () => {};
  /** Called when the connection drops and when it's back. */
  onLink: (up: boolean) => void = () => {};
  private feed!: EventSource;
  private heard = -1;
  /** Whether everything said before we sat down has arrived. */
  ready = false;
  private pulse = Date.now();
  private readonly watch?: ReturnType<typeof setInterval>;
  private readonly proposals = new Map<string, Extract<Note, { t: 'answer' }>>();
  private readonly waiting = new Set<() => void>();
  private outbox: Promise<unknown> = Promise.resolve();
  private left = false;

  private constructor(readonly code: string, readonly me: string, readonly host: boolean, private readonly name: string, private readonly link?: CloudLink) {
    try { sessionStorage.setItem(POCKET, JSON.stringify({ code, me, host, secret: link?.secret })); } catch { /* Play without automatic rejoin. */ }
    if (link) this.ready = true;
    else { this.watch = setInterval(() => this.checkIn(), CHECK_IN); this.listen(); }
  }

  private static async online(code: string, name: string, secret: string) {
    const history: string[] = [];
    let table: Table | undefined;
    const link = new CloudLink(code, secret, name, __BUILD__, {
      receive: body => table ? table.receive(body) : history.push(body),
      proposal: (who, body) => {
        const note = readNote(body);
        if (!table?.host || note?.t !== 'answer' || !table.ledger.players.some(p => p.who === who && p.here)) return;
        table.proposals.set(who, note);
        table.stir();
      },
      link: up => table?.onLink(up),
      lost: reason => table?.lose(reason),
    });
    const seat = await link.connect();
    if (seat === 'offline') throw new Error('Table service unavailable');
    if (seat === 'gone') return null;
    if (seat === 'full') return 'full' as const;
    table = new Table(code, seat.who, seat.host, name, link);
    for (const body of history) table.receive(body);
    return table;
  }

  private receive(body: string) {
    const x = readNote(body);
    if (!x) return;
    this.ledger.apply(x);
    if (x.t === 'gone') this.proposals.delete(x.who);
    this.link?.observe(x, this.ledger.host?.who);
    this.onNote(x);
    this.stir();
  }

  private listen() {
    this.feed = new EventSource(`/table/${this.code}?who=${this.me}&after=${this.heard}`);
    this.pulse = Date.now();
    this.feed.addEventListener('pulse', () => { this.pulse = Date.now(); });
    this.feed.onopen = () => { this.onLink(true); this.send({ t: 'hello', who: this.me, name: this.name, build: __BUILD__ }); };
    this.feed.onmessage = (ev) => {
      if (Number(ev.lastEventId) <= this.heard) return;
      this.heard = Number(ev.lastEventId);
      this.receive(ev.data);
    };
    this.feed.addEventListener('ready', () => { this.ready = true; this.stir(); });
    this.feed.onerror = () => { this.onLink(false); if (this.feed.readyState === EventSource.CLOSED) void this.relisten(); };
  }
  private stir() { for (const w of [...this.waiting]) w(); }
  /** Says we're still here, and starts again if the relay has gone quiet. A phone that changes networks is never told its connection died. */
  private checkIn() {
    void fetch(`/table/${this.code}?who=${this.me}`, { method: 'PUT' }).catch(() => {});
    if (this.feed.readyState === EventSource.CLOSED || Date.now() - this.pulse < QUIET) return;
    this.feed.close(); this.onLink(false); this.listen();
  }
  /** A dropped connection comes back by itself, but a refused one doesn't. Either the relay is restarting or the table is gone. */
  private async relisten() {
    while (!this.left) {
      await new Promise((r) => setTimeout(r, 1000));
      const res = await fetch(`/table/${this.code}`, { method: 'HEAD' }).catch(() => null);
      if (this.left) return;
      if (res?.status === 507) return this.lose('full');
      if (res?.status === 404) return this.lose();
      if (res && res.status < 500) return this.listen();
    }
  }
  private lose(reason: 'gone' | 'full' | 'offline' = 'gone') { if (this.left) return; this.leave(false); this.onLost(reason); }

  static async open(name: string): Promise<Table | 'capacity'> {
    const res = await fetch('/table', { method: 'POST' });
    if (cloud && res.status === 200 && (await res.json()).error === 'capacity') return 'capacity';
    if (res.status !== 201) throw new Error('No relay');
    const { code, secret } = await res.json();
    if (!cloud) return new Table(code, someone(), true, name);
    const table = await Table.online(code, name, secret);
    if (!table || table === 'full' || !table.host) throw new Error('Could not sit down');
    return table;
  }
  /** Sits down at somebody's table, or back down at your own. Null if there is no such table. */
  static async join(code: string, name: string): Promise<Table | 'full' | null> {
    const was = pocketed(), back = was?.code === code ? was : null;
    if (cloud) {
      if (!/^[BCDFGHJKMNPQRTVWXZ]{12}$/.test(code)) return null;
      return Table.online(code, name, back?.secret ?? crypto.randomUUID());
    }
    const me = back?.me ?? someone();
    const res = await fetch(`/table/${encodeURIComponent(code)}`, { method: 'POST', body: JSON.stringify({ t: 'hello', who: me, name, build: __BUILD__ }) });
    if (res.status === 507) return 'full';
    if (res.status === 404) return null;
    if (!res.ok) throw new Error('Table service unavailable');
    return new Table(code, me, back?.host ?? false, name);
  }
  /** Gets up. When the host does, the table goes with them. */
  leave(close = true) {
    if (this.link) this.link.stop(close && this.host);
    else if (this.host && !this.left) void fetch(`/table/${this.code}`, { method: 'DELETE', keepalive: true }).catch(() => {});
    this.left = true; clearInterval(this.watch); forgetTable(); this.feed?.close(); this.waiting.clear();
  }

  /** Sends notes one at a time, so they arrive in the order they were written, and keeps trying through a bad connection. */
  send(x: Note) {
    if (this.link) return this.link.send(x, this.host);
    const body = JSON.stringify(x);
    this.outbox = this.outbox.then(async () => {
      while (!this.left) {
        const res = await fetch(`/table/${this.code}`, { method: 'POST', body }).catch(() => null);
        if (res?.ok) return;
        if (res?.status === 507 || res?.status === 413) return this.lose('full');
        if (res && res.status < 500) return this.lose();
        await new Promise((r) => setTimeout(r, 1000));
      }
    });
  }
  /** Waits until `find` has something to say. */
  until<T>(find: () => T | undefined): Promise<T> {
    return new Promise((resolve) => {
      const look = () => { const x = find(); if (x === undefined) return; this.waiting.delete(look); resolve(x); };
      this.waiting.add(look); look();
    });
  }

  get others() { return this.ledger.players.filter((p) => p.who !== this.me); }
  get lead() { return this.ledger.host?.name ?? 'The host'; }
  get same() { return this.ledger.players.every((p) => !p.here || p.build === __BUILD__); }

  // ---- fights ----
  /** Puts a fight on the table, and resolves once everybody's copy of the notes has it. */
  async deal(saved: SavedFight, before: Entry[]): Promise<Seats> {
    const f = Date.now();
    this.send({ t: 'fight', f, saved, before });
    return this.seats(await this.until(() => this.ledger.now?.bouts.find((b) => b.f === f)));
  }
  seats({ f, answers }: Bout): Seats {
    const { ledger } = this;
    return {
      get paused() { return !ledger.host?.here; },
      holds: hero => !!ledger.host?.here && ledger.holder(hero)?.who === this.me,
      holder: hero => ledger.holder(hero)?.name ?? '',
      covering: hero => {
        const owner = ledger.owner(hero);
        return owner && owner !== ledger.holder(hero) ? owner.name : undefined;
      },
      proposed: (hero, at) => {
        if (!this.host || !this.link) return;
        const owner = ledger.holder(hero);
        if (!owner) return;
        const note = this.proposals.get(owner.who);
        if (note?.f !== f || note.at !== at) return;
        this.proposals.delete(owner.who);
        return note.a;
      },
      answer: (at, a) => this.send({ t: 'answer', f, at, a }), answered: (at) => answers[at], until: (find) => this.until(find),
    };
  }
}
/** What a fight needs to know about who is playing whom. Heroes go by their place in the party. */
export interface Seats {
  readonly paused: boolean;
  covering(hero: number): string | undefined;
  holds(hero: number): boolean;
  holder(hero: number): string;
  proposed(hero: number, at: number): Answer | undefined;
  answer(at: number, a: Answer): void;
  answered(at: number): Answer | undefined;
  until<T>(find: () => T | undefined): Promise<T>;
}
