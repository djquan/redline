import type { Note } from './table';

export const cloud = import.meta.env.MODE === 'cloud';
export const codeLength = cloud ? 12 : 6;
export const unavailable = 'Online multiplayer is unavailable right now. You can still play solo or host a local game with friends.';

type State = 'gone' | 'full' | 'offline';
type Welcome = { who: string; host: boolean };
interface Listener {
  receive(body: string): void;
  proposal(who: string, note: string): void;
  lost(reason: State): void;
  link(up: boolean): void;
}

/** A reconnect asks for only the missing suffix. The server echoes the receipt
 * with each committed note, including during replay, before we retry the queue. */
export class CloudLink {
  private socket?: WebSocket;
  private heard = 0;
  private pending: { receipt: string; note: Note }[] = [];
  private move?: Extract<Note, { t: 'answer' }>;
  private online = false;
  private stopped = false;
  private timer?: number;
  private heartbeat?: number;
  private lastSeen = 0;

  constructor(readonly code: string, readonly secret: string, private name: string, private build: string,
    private listener: Listener) {}

  connect(): Promise<Welcome | State> {
    return new Promise(resolve => this.dial(resolve, 0));
  }
  private dial(start: ((result: Welcome | State) => void) | undefined, retries: number) {
    if (this.stopped) return;
    const url = new URL('/table/' + this.code, location.href);
    url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const socket = new WebSocket(url, ['redline', 'seat.' + this.secret]);
    this.socket = socket;
    this.timer = window.setTimeout(() => socket.close(), 15_000);
    socket.onopen = () => socket.send(JSON.stringify({ name: this.name, build: this.build, after: this.heard }));
    socket.onmessage = event => {
      if (this.stopped) return;
      this.lastSeen = Date.now();
      if (event.data === 'pong') return;
      const packet = JSON.parse(event.data);
      if (packet.ready) {
        clearTimeout(this.timer);
        this.heartbeat = window.setInterval(() => {
          if (Date.now() - this.lastSeen > 65_000) socket.close();
          else if (socket.readyState === WebSocket.OPEN) socket.send('ping');
        }, 25_000);
        this.online = true;
        retries = 0;
        start?.({ who: packet.who, host: packet.host });
        start = undefined;
        this.listener.link(true);
        this.flush();
        this.retryMove();
      } else if (packet.proposal) {
        this.listener.proposal(packet.who, JSON.stringify(packet.proposal));
      } else if (packet.id === this.heard + 1) {
        this.heard++;
        if (this.pending[0]?.receipt === packet.receipt) {
          this.pending.shift();
          this.flush();
        }
        this.listener.receive(packet.body);
      }
    };
    socket.onclose = ({ code }) => {
      clearInterval(this.heartbeat);
      clearTimeout(this.timer);
      this.online = false;
      if (this.stopped) return;
      const reason = code === 4404 || code === 4410 ? 'gone' : code === 4409 ? 'full' : 'offline';
      if (start) return start(reason);
      if (code >= 4400 || retries >= 6) return this.listener.lost(reason);
      this.listener.link(false);
      this.timer = window.setTimeout(() => this.dial(undefined, retries + 1), Math.min(1000 * 2 ** retries, 10_000));
    };
  }
  private write(packet: object) {
    if (this.online && this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(packet));
  }
  private flush() { if (this.pending[0]) this.write(this.pending[0]); }
  send(note: Note, host: boolean) {
    if (!host && note.t === 'answer') { this.move = note; this.retryMove(); return; }
    this.pending.push({ receipt: crypto.randomUUID(), note });
    if (this.pending.length === 1) this.flush();
  }
  observe(x: Note, host?: string) {
    if (!this.move) return;
    if ((x.t === 'answer' && x.f === this.move.f && x.at === this.move.at) || x.t === 'fight') this.move = undefined;
    if (x.t === 'here' && x.who === host) this.retryMove();
  }
  private retryMove() { if (this.move) this.write({ receipt: crypto.randomUUID(), note: this.move }); }
  stop(close: boolean) {
    this.stopped = true;
    clearTimeout(this.timer);
    clearInterval(this.heartbeat);
    if (close) this.write({ close: true });
    this.socket?.close();
  }
}
