import { cloud, unavailable } from './cloud';
import { type Build, toCreature } from '../rules/character';
import { BOONS } from '../rules/boons';
import type { Carried } from '../rules/carry';
import { SeededRng } from '../rules/core';
import { type Creature, type Ties, alive, isHero, isUndead } from '../rules/creature';
import type { Pt } from '../rules/grid';
import { won, lost } from './outcome';
import type { Goal } from '../rules/encounter';
import { arrange } from '../rules/goals';
import { TWISTS, type Twist } from '../rules/twists';
import { type Cast, fit, spawnGroup } from '../rules/monster';
import { Sound } from '../audio/sound';
import { Stage } from '../render/stage';
import type { Chapter, Director, Fought } from '../story/director';
import { type Stage as Staged, encounterKey, fightResult, journaled, luckOf } from '../story/journal';
import { type CarriedLetter, markEnding } from '../story/letters';
import { letters } from '../ui/letters';
import { ENDINGS, STORY } from '../story/story';
import type { Muster } from '../story/director';
import { World, newTale } from '../story/world';
import { planner } from '../ui/formation';
import { REWARDS, line } from '../ui/line';
import { creator } from '../ui/creator';
import { growth, muster, protagonist, reckoning } from '../ui/camp';
import { credits } from '../ui/credits';
import { Dialogue } from '../ui/dialogue';
import { h } from '../ui/dom';
import { Hud } from '../ui/hud';
import { ledger } from '../ui/ledger';
import { party } from '../ui/party';
import { type Formation, automatic, positions } from './formation';
import { type Drill, drillPlan, grade } from './drills';
import { type SandboxScroll, type Setup, sandbox, school } from '../ui/sandbox';
import { settings } from '../ui/settings';
import { title } from '../ui/title';
import { together } from '../ui/together';
import { jot, notebook, offerNotes, write } from '../ui/notes';
import { SCENES, type Scene, type TimeOfDay, buildGrid, seat } from '../world/scenes';
import { Battle } from './battle';
import { Explore, type Hotspot } from './explore';
import { RIDES_KEPT, type Venue } from './saved';
import type { Setting } from './notes';
import { lend, persist, reclaim, save } from './store';
import { type Beat, type Bout, type Note, type Telling, type Seats, Table, beatsOf, caughtUp, forgetTable, pocketed, sinceLast } from './table';
import { MOTORMAN, type Ride, reboard, type Rider, type Run, STATIONS, type Train, board, clear, dateOf, entry, finishStop, give, lineup, reckon, rider, scoreOf, departures, tonight, trainOf } from './run';
import type { Tally } from './tally';
import { invite, farewell, PASSENGERS } from './passengers';
import { drink, passageOf, settle } from './aboard';
import { type FightPlan, type SavedFight, Timeline } from './timeline';

class Left extends Error {}
const punctual = (x: Cast) => (x.round ?? 1) <= 1;

/** The same fight without its last ordinary foe. Null when there is nobody to spare. */
function eased(foes: Cast[], goal?: Goal): Cast[] | null {
  const spare = foes.length - 1;
  return spare < 1 || foes[spare]!.guest || foes.filter((f) => !f.guest).length < 2 || (goal?.kind === 'leader' && goal.id === `foe-${spare}`) ? null : foes.slice(0, -1);
}

/** Owns the stage and decides which screen, scene, or fight is showing. */
export class App {
  readonly stage: Stage;
  readonly sound = new Sound(save.settings.volume, save.settings.music);
  battle: Battle | null = null;
  heroes: Creature[] = [];
  private readonly rng: SeededRng;
  private readonly hud = new Hud(() => void this.askToLeave(), jot(() => this.note()));
  private readonly dialogue: Dialogue;
  private readonly screen = h('div', { class: 'screens' });
  private readonly veil = h('div', { class: 'veil', hidden: true });
  private readonly exit = h('div', { class: 'exit', hidden: true });
  private scene: Scene = SCENES.rift!;
  private time: TimeOfDay = 'night';
  private rounds = 0;
  /** How the last fight went, in a sentence. */
  private outcome = '';
  /** The last fight that ran to the end. */
  private fought: Timeline | null = null;
  /** People standing about to be talked to, and where. */
  private readonly figures = new Map<string, Pt>();
  /** Whether the fight on screen should begin again once it stops. */
  private again = false;
  /** What each hero did in the last fight. */
  private tallies = new Map<string, Tally>();
  private venue: Venue = 'sandbox';
  private walk: Explore | null = null;
  private spots: Hotspot[] = [];
  /** How the last choice's roll went, for whoever is following along. */
  private rolled: string | undefined;
  /** Foes already standing on the map, waiting for a fight to start. */
  private met: Creature[] = [];
  private facing: Cast[] = [];
  /** The story as it stands, while one is being told. */
  private world: World | null = null;
  private setup: Setup = { scene: 'metro', time: 'night', foes: ['plague-zombie', 'zombie-shambler', 'giant-rat', 'giant-rat'], goal: 'slay' };
  /** What the player picked lately, for a note to remember. */
  private picks: string[] = [];
  private reply = '';
  /** The table this player is at, when they aren't playing alone. */
  private table: Table | null = null;
  private readonly company = h('p', { class: 'company', hidden: true });
  /** Rejects when the player walks out of the story, which unwinds the chapter that is running. */
  private quit: (() => void) | null = null;

  constructor(host: HTMLElement, ui: HTMLElement, seed: number) {
    this.rng = new SeededRng(seed);
    this.stage = new Stage(host, save.settings);
    this.dialogue = new Dialogue(this.rng);
    this.hud.onSignal = at => this.stage.look(at);
    this.hud.onLook = (id) => this.stage.lookAtUnit(id);
    this.hud.onSquare = (cell, commit) => {
      const point = { ...this.stage.screenOf(cell), cell, unit: null, touch: false };
      if (commit) this.stage.onClick(point, 0);
      else { this.stage.look(cell); this.stage.onHover(point); }
    };
    new ResizeObserver(() => {
      if (this.battle) return;
      const r = this.dialogue.root.getBoundingClientRect(), side = r.left > innerWidth / 3;
      this.stage.setInsets({ top: 0, left: 0, right: r.width && side ? innerWidth - r.left : 0, bottom: r.width && !side ? innerHeight - r.top : 0 });
    }).observe(this.dialogue.root);
    ui.append(this.hud.root, this.exit, this.company, this.dialogue.root, this.screen, this.veil, h('div', { class: 'over' }, jot(() => this.note())));
    offerNotes();
  }

  // ---- screens ----

  private mail(id?: string | null) {
    this.show(letters(save, () => void this.home(), id, letter => void this.begin(letter)));
  }
  async home() {
    this.show(title({ chapter: save.chapter ? STORY.find((c) => c.id === save.chapter)?.title ?? null : null, endings: save.endings.length, letters: () => this.mail(), fight: save.fights.sandbox ? SCENES[save.fights.sandbox.plan.scene]!.name : null, resume: () => void this.resumeSandbox(), story: (fresh) => void (fresh ? this.begin() : this.story()), line: save.run ? `${STATIONS[save.run.cleared]}, stop ${save.run.cleared + 1} of ${STATIONS.length}` : save.farthest ? `Six stops, one party. Best so far, ${save.farthest}` : 'Six stops, one party, no going back', together: () => this.together(), notes: () => this.notebook(), ride: () => this.line(), sandbox: () => this.sandbox(), party: () => this.party(), settings: () => this.show(settings(this.sound, () => void this.home())), credits: () => this.show(credits(() => void this.home())) }));
    if (this.scene.id !== 'rift' || !this.heroes.length) {
      await this.load('rift', 'night');
      await this.enter(save.party.map(toCreature));
    }
  }
  /** Starts the game where this tab left it: at a table, on the way to one, or at the front door. */
  async start(code: string | null) {
    const was = pocketed();
    if (was && (was.host || was.code === code || !code)) {
      const back = await Table.join(was.code, save.name).catch(() => 'offline' as const);
      if (!back || back === 'full' || back === 'offline') {
        const offline = back === 'offline';
        if (!offline) forgetTable();
        const why = offline ? (cloud ? unavailable : 'The relay is offline. Sit down again to retry.') : back === 'full' ? 'The table is full.' : 'The table closed while you were away.';
        await this.home();
        this.together(offline ? was.code : '', why + ' ' + this.tableRecovery(was.host));
        return;
      }
      this.sit(back);
      if (!back.host) { await this.sitIn(back); return; }
    }
    const home = this.home();
    if (code && !this.table) this.together(code);
    await home;
  }
  private tableRecovery(host: boolean) {
    const chapter = STORY.find(c => c.id === save.chapter)?.title;
    if (!host) return 'Your own story is where you left it. Go to the main menu or ask the host for another code.';
    if (!chapter) return 'Open a new table to play again.';
    return `Open a new table to continue ${chapter} from your last saved move, or play on your own from the main menu.`;
  }

  private together(code = '', notice = '') {
    const { table } = this;
    const named = (name: string) => { save.name = name; persist(); };
    this.show(together({
      name: save.name, notice, code, table, chapter: save.chapter ? STORY.find((c) => c.id === save.chapter)?.title ?? null : null,
      open: async (name) => {
        named(name);
        const made = await Table.open(name).catch(() => null);
        if (made === 'capacity') return 'All new tables for today have been claimed. More open at midnight UTC. You can still join a friend, play solo or host a local game.';
        if (!made) return cloud ? unavailable : 'This copy of the game can’t open a table right now.';
        this.sit(made);
        if (this.screen.querySelector('.together')) this.together();
        return null;
      },
      join: async (at, name) => {
        named(name);
        const found = await Table.join(at, name).catch(() => 'offline' as const);
        if (found === 'offline') return cloud ? unavailable : 'The table service is unavailable. Check your connection and try again.';
        if (found === 'full') return 'That table is full. Ask the host to open a new one.';
        if (!found) return cloud ? 'There’s no table with that code. Ask the host for a new link.' : 'There’s no table with that code. Codes stop working when the host has been gone for half a day.';
        this.sit(found); void this.sitIn(found); return null;
      },
      play: () => void (save.chapter ? this.story() : this.begin()), stop: () => { this.rise(); this.together(); }, back: () => void this.home(),
    }));
  }
  private sit(table: Table) {
    this.table = table;
    this.seated();
    table.onNote = (x) => this.heard(x);
    table.onLost = reason => {
      const full = reason === 'full';
      const message = reason === 'offline' ? unavailable : full ? 'This table has reached its storage limit.' : cloud ? 'The table closed or expired.' : 'The table closed or the server restarted.';
      const next = this.tableRecovery(table.host);
      void this.ask(full ? 'The table is full' : 'The table is gone', message + ' ' + next, [['on', 'Main menu']]).then(() => location.assign('/'));
    };
    table.onLink = up => {
      if (up) { this.seated(); return; }
      this.company.textContent = `Reconnecting to table ${table.code}. ${table.host ? 'Your story is saved here.' : 'Your own story is safe.'}`;
      this.company.hidden = false;
    };
  }
  private rise() { this.table?.leave(); this.table = null; this.company.hidden = true; }
  /** Shows what everybody at the table would pick, including anybody who got to this choice first. */
  private leaning() {
    if (!this.table) return;
    const { leans, players } = this.table.ledger;
    this.dialogue.leaning([...leans].map(([who, id]) => [players.find((p) => p.who === who)?.name ?? '', id]));
  }
  /** Somebody else at the table did something. */
  private heard(x: Note) {
    const was = this.company.textContent;
    this.seated();
    if (this.company.textContent !== was && this.screen.querySelector('.together button:enabled')) this.together();
    if (this.battle && (x.t === 'gone' || x.t === 'here' || x.t === 'hello')) this.hud.refresh();
    if (x.t === 'lean') this.leaning();
  }
  /** Says who else is here. */
  private seated() {
    const table = this.table!, { others } = table;
    this.company.textContent = others.length ? `With ${others.map((p) => (p.here ? p.name : `${p.name}, who’s stepped away`)).join(' and ')}` : `Table ${table.code}`;
    if (this.walk) {
      const votes = others.flatMap(p => {
        const id = table.ledger.leans.get(p.who), spot = id && this.spots.find(s => s.id === id);
        return spot ? [`${p.name} wants to go to ${spot.label}`] : [];
      });
      if (votes.length) this.company.textContent = votes.join(' · ');
    }
    this.company.hidden = !!this.battle;
  }

  sandbox(scroll?: SandboxScroll) {
    this.show(sandbox(this.setup, save.party.length, {
      back: () => void this.home(),
      practice: (draft, at) => { this.setup = draft; this.practice(at); },
      party: (draft, at) => { this.setup = draft; this.party(() => this.sandbox(at)); },
      fight: (s) => { this.setup = s; void this.replacing().then((yes) => { if (yes) void this.sandboxFight(); }); },
      wander: (s) => { this.setup = s; void this.replacing().then((yes) => { if (yes) void this.wander(); }); },
    }, scroll));
  }
  /** A new sandbox fight takes the place of a saved one. */
  private async replacing() {
    const saved = save.fights.sandbox;
    return !saved || this.sure('You left a fight unfinished', `${SCENES[saved.plan.scene]!.name} is still saved. Starting another replaces it.`, 'Start a new one');
  }
  party(back: () => void = () => void this.home()) {
    const edit = (slot: number, b: Build | null) => this.show(creator(b, async (made, changed) => {
      if (!made && changed && !(await this.sure('Throw this hero’s changes away?', 'Nothing you changed here has been saved.', 'Discard'))) return;
      if (made) { save.party[slot] = made; save.roster = [...save.roster.filter((x) => x.id !== made.id), made]; persist(); this.heroes = []; }
      this.party(back);
    }));
    this.show(party({ back, edit, changed: () => { persist(); this.heroes = []; } }));
  }

  private show(el: HTMLElement | null) {
    this.screen.replaceChildren(...(el ? [el] : []));
    this.exit.hidden = true;
    // Only the translucent title lets the map show through.
    this.stage.pause(!!el && !el.classList.contains('title'));
  }

  /** A question over the middle of the screen. */
  private ask(heading: string, text: string, answers: [string, string][], extra: HTMLElement | null = null): Promise<string> {
    return new Promise((resolve) => {
      const box = h('dialog', { class: 'modal', 'aria-label': heading },
        h('div', { class: 'panel' }, h('h2', {}, heading), h('p', {}, text), extra,
          h('div', { class: 'row' }, answers.map(([id, label], i) => h('button', {
            class: i ? '' : 'primary', 'data-answer': id, 'data-back': answers.length === 1 || ['stay', 'home', 'leave'].includes(id),
            onclick: () => { box.close(); box.remove(); resolve(id); },
          }, label)))));
      box.addEventListener('cancel', (ev) => {
        ev.preventDefault();
        box.querySelector<HTMLButtonElement>('[data-back]')?.click();
      });
      box.append(h('div', { class: 'over' }, jot(() => write(box, this.here()))));
      this.screen.append(box);
      box.showModal();
    });
  }

  // ---- notes ----

  private note(done?: () => void, run?: Run) { write(this.screen.parentElement!, this.here(run), done); }
  private notebook() { this.show(notebook({ begin: (done) => this.note(done), sure: (...x) => this.sure(...x), back: () => void this.home() })); }
  /** Where the player is and what's going on, for a note to remember. */
  private here(run?: Run): Setting {
    if (run) {
      const doing = run.found && !run.aboard?.way ? `Giving out ${BOONS[run.found]!.name}` : run.aboard ? passageOf(run).title : 'Choosing a ticket';
      return { where: `Last Train, ${STATIONS[run.cleared]}`, doing, party: run.riders.map((r) => r.build.name), picks: [], moment: { chapter: null, trail: null, fight: null } };
    }
    const { battle, world } = this, e = battle?.e, chapter = world && STORY.find((c) => c.id === save.chapter), place = this.scene.name;
    const where = chapter ? `${chapter.title}, ${chapter.place}` : battle ? `${this.venue === 'run' ? 'Last Train' : 'Sandbox'}, ${place}` : this.walk ? `Sandbox, ${place}` : 'Outside the story';
    const doing = e ? `Round ${e.round}${e.active ? `, ${e.active.name}’s turn` : ''}. Still up: ${e.creatures.filter(alive).map((c) => `${c.name} ${c.hp}/${c.maxHp}`).join(', ')}` : this.walk ? 'Walking around' : this.dialogue.said;
    return { where, doing, picks: chapter ? [...this.picks] : [], party: world || battle || this.walk ? this.heroes.map((c) => c.name) : [], moment: { chapter: chapter?.id ?? null, trail: chapter ? structuredClone(save.trail) : null, fight: battle ? structuredClone(battle.line.save()) : null } };
  }

  /** Asks before anything that can't be taken back. */
  private async sure(heading: string, text: string, go: string) { return (await this.ask(heading, text, [['stay', 'Never mind'], ['go', go]])) === 'go'; }

  // ---- places and people ----

  private async load(id: string, time?: TimeOfDay, dark = false) {
    this.scene = SCENES[id]!; this.time = time ?? this.scene.times[0]!;
    this.heroes = []; this.met = []; this.figures.clear();
    this.stage.pause(false);
    this.sound.scene(id, this.time); this.sound.mood('calm');
    await this.stage.load(this.scene, this.time, dark);
  }
  private async enter(who: Creature[], plan?: Formation) {
    const order = plan?.order ?? automatic(who);
    const preferred = plan ? positions(this.scene, plan) : [];
    const spots = seat(this.scene, 'party', who.map(() => 1), () => this.rng.next(), [], preferred);
    if (!plan) {
      const [foes] = seat(this.scene, 'foes', [1], () => 0.5), gap = (p: Pt) => Math.hypot(p.x - foes!.x, p.y - foes!.y);
      spots.sort((a, b) => gap(a) - gap(b));
    }
    for (const c of who) c.pos = spots[order.indexOf(c.id)]!;
    this.heroes = who;
    await this.add(who, 'foes');
  }
  private async add(who: Creature[], toward: 'party' | 'foes') {
    const [look] = seat(this.scene, toward, [1], () => 0.5);
    await Promise.all(who.map((c) => this.stage.addUnit(c)));
    for (const c of who) this.stage.units.get(c.id)?.actor.face((look!.x + 0.5) * 2, (look!.y + 0.5) * 2, true);
  }
  /** Everyone gets their Hit Points, spells, and lives back. */
  private async recover(at?: Pt[]) {
    const spots = at ?? this.heroes.map((c) => c.pos);
    for (const c of this.heroes) this.stage.removeUnit(c.id);
    this.heroes = this.heroes.map((c, i) => ({ ...rider(this.crew().find((r) => r.build.id === c.id)!), pos: spots[i]! }));
    await this.add(this.heroes, 'foes');
  }
  /** The story's party, with whatever they have picked up. */
  private crew(): (Rider & Ties)[] {
    const w = this.world!, love = w.sweetheart, you = w.you.id;
    return w.party().map((build) => { const sworn = love && w.along(love) ? (build.id === you ? love : build.id === love ? you : null) : null, bond = w.tie(build.id); return { build, state: {}, boons: w.tale.finds[build.id] ?? [], ...(sworn && { sworn }), ...(bond && { bond }), ...(build.id === you && w.teacher && { teacher: w.teacher }) }; });
  }
  /** Brings the people on the map in line with the party. Somebody who was standing there already joins from where they are. */
  private async gather() {
    const now = this.crew().map(rider), here = new Map(this.heroes.map((c) => [c.id, c]));
    for (const c of this.heroes) if (!now.some((x) => x.id === c.id)) this.stage.removeUnit(c.id);
    const spare = seat(this.scene, 'party', now.map(() => 1), () => this.rng.next(), [...this.heroes, ...this.met].map((c) => c.pos));
    const fresh = now.filter((c) => !here.has(c.id));
    this.heroes = now.map((c, i) => { const known = here.get(c.id), spot = this.figures.get(c.id); return known ?? { ...c, pos: spot ?? spare[i]! }; });
    for (const c of fresh) { this.stage.removeUnit(c.id); this.figures.delete(c.id); }
    await this.add(this.heroes.filter((c) => fresh.some((x) => x.id === c.id)), 'foes');
    for (const c of this.heroes) this.stage.hideRing(c.id);
  }

  /** Seats foes on their side of the map. Anyone already standing there stays where they are. */
  private placed(cast: Cast[]): Creature[] {
    const foes = spawnGroup(cast), here = this.met;
    this.met = [];
    const taken = [...this.heroes.map((c) => c.pos), ...this.figures.values()];
    for (const side of ['foe', 'party'] as const) {
      const group = foes.filter((f) => f.side === side);
      seat(this.scene, side === 'foe' ? 'foes' : 'party', group.map((f) => (f.size === 'large' ? 2 : 1)), () => this.rng.next(), taken).forEach((p, i) => { const at = foes.indexOf(group[i]!); group[i]!.pos = here[at]?.pos ?? p; taken.push(p); });
    }
    return foes;
  }
  private async meet(cast: Cast[]) {
    for (const c of this.met) this.stage.removeUnit(c.id);
    this.met = []; this.met = this.placed(cast); this.facing = cast;
    await this.add(this.met.filter((_, i) => punctual(cast[i]!)), 'party');
    for (const c of this.met) this.stage.hideRing(c.id);
    this.stage.survey(this.met[0]!.pos);
  }

  /** One fight in the current scene, with the party wherever it is standing. */
  private async fight(cast: Cast[], from: Venue, goal?: Goal, crew: (Rider & Ties)[] = save.party.map((build) => ({ build, state: {}, boons: [] })), twist: Twist | null = null, storyKey?: string): Promise<'party' | 'foe' | null> {
    const waiting = this.met.length > 0, foes = this.placed(cast);
    if (!waiting) for (const f of foes) this.stage.removeUnit(f.id);
    const ready = new Set([...this.heroes, ...foes].map((c) => c.id));
    for (const id of [...this.stage.units.keys()]) if (!ready.has(id)) this.stage.removeUnit(id);
    this.figures.clear();
    for (const c of [...this.heroes, ...foes]) this.stage.showRing(c.id);
    const plan: FightPlan = {
      ...(storyKey ? { storyKey } : {}), scene: this.scene.id, time: this.time, seed: Math.floor(this.rng.next() * 2 ** 31), challenge: from === 'run' ? save.run!.challenge : save.settings.challenge,
      party: this.heroes.map((c) => { const r = crew.find((x) => x.build.id === c.id)!; return { ...structuredClone(r), at: { ...c.pos } }; }), foes: foes.map((c, i) => ({ ...cast[i]!, at: { ...c.pos } })), ...(goal ? { goal } : {}), ...(twist ? { twist } : {}),
    };
    await this.add(foes.filter((c, i) => !this.stage.units.has(c.id) && punctual(cast[i]!)), 'party');
    return this.play(new Timeline(plan), from);
  }
  /** Plays a fight to the end, saving after every decision so closing the page never loses one. A fight the player walks out of stays saved. */
  private async play(line: Timeline, from: Venue, at: Seats | null = null): Promise<'party' | 'foe' | null> {
    this.venue = from;
    const keep = () => { save.fights[from] = line.save(); persist(); };
    keep();
    const seats = at ?? (from === 'story' && this.table ? await this.table.deal(line.save(), sinceLast(save.trail.entries)) : null);
    this.battle = new Battle(this.stage, this.hud, line, save.settings, this.sound, save.taught, keep, seats);
    this.company.hidden = true;
    const winner = await this.battle.run();
    if (this.again) {
      this.again = false;
      const restart = new Timeline(line.plan.drill || line.plan.rehearsal ? line.plan : { ...line.plan, seed: Math.floor(this.rng.next() * 2 ** 31), challenge: save.settings.challenge });
      await this.restage(restart);
      return this.play(restart, from);
    }
    if (winner) {
      this.fought = line;
      this.outcome = (winner === 'party' ? won : lost)(line.e);
      if (from === 'sandbox') {
        const mark = grade(save.marks, line);
        if (mark) this.outcome += ' ' + mark;
        delete save.fights[from];
        persist();
      }
    }
    this.heroes = line.heroes;
    this.rounds = this.battle.rounds; this.tallies = this.battle.tallies;
    this.battle = null;
    this.company.hidden = !this.table;
    return winner;
  }
  /** Rebuilds a saved fight on the current stage, whatever was standing there. */
  private async pickUp(saved: SavedFight, from: Venue): Promise<'party' | 'foe' | null> {
    const line = Timeline.resume(saved);
    await this.restage(line);
    if (saved.answers.length && !line.answers.length) await this.ask('This fight starts over', 'The game has been updated since you left, and the fight no longer adds up. Everyone is back where they began.', [['on', 'Fight']]);
    return this.play(line, from);
  }
  private async restage(line: Timeline) {
    for (const id of [...this.stage.units.keys()]) this.stage.removeUnit(id);
    this.heroes = line.heroes; this.met = []; this.figures.clear();
    await this.add(this.heroes, 'foes'); await this.add(line.e.creatures.filter((c) => !isHero(c)), 'party');
  }

  private scorecard(run?: Run): HTMLElement {
    const title = `${this.rounds} round${this.rounds === 1 ? '' : 's'}`;
    return ledger(run ? `${title} · After recovery` : title, this.heroes.map((c, i) => {
      const next = run && rider(run.riders[i]!);
      const gain = next ? next.hp - c.hp : 0;
      const note = next && [`${next.hp} / ${next.maxHp} HP`, gain > 0 && `+${gain} recovered`, next.wounded && `Wounded ${next.wounded}`].filter(Boolean).join(' · ');
      return { look: c.look, name: c.name, tally: this.tallies.get(c.id)!, note };
    }));
  }

  private async askToLeave() {
    if (this.table && !this.table.host) { if (await this.sure('Leave the table?', 'Your heroes go to the host, and the code still works if you want to come back.', 'Leave')) { this.quit?.(); this.battle?.abandon(); } return; }
    const { battle } = this, riding = !!save.run && battle?.line.plan === save.fights.run?.plan;
    const drill = battle?.line.drill;
    const reminder = battle?.line.plan.rehearsal ? 'Last Train practice. Your ride is already in the logbook. The Sandbox saves this fight after every move.' : drill ? `${drill.name}. ${drill.tip} ${battle.line.credit ? 'Win now to keep your star.' : 'For a star · ' + drill.extra}` : 'It’s saved after every move, so it will be here when you come back.';
    const x = await this.ask('Leave the fight?', reminder, [['stay', 'Keep fighting'], ['go', 'Save and leave'], riding ? ['quit', 'Give up the run'] : ['again', drill || battle?.line.plan.rehearsal ? 'Retry same opening' : 'Start the fight over']]);
    if (x === 'stay' || !battle || this.battle !== battle) return;
    if (x === 'again') this.again = true;
    if (x === 'go') this.quit?.();
    if (x === 'quit') { if (!(await this.sure('Give up the run?', 'The party goes home, and the next run starts from the first stop.', 'Give up')) || this.battle !== battle) return; this.disembark(); }
    battle.abandon();
  }

  private offerExit(label: string, go: () => void, ...more: HTMLElement[]) { this.exit.replaceChildren(h('button', { 'data-back': true, onclick: go }, label), ...more, jot(() => this.note())); this.exit.hidden = false; }

  private async curtain(over: string, line: string, during: () => Promise<void>) {
    this.veil.replaceChildren(h('p', {}, over), h('h1', {}, line));
    this.veil.hidden = false;
    this.sound.play('doors');
    try { await Promise.all([during(), new Promise((r) => setTimeout(r, 900))]); } finally { this.veil.hidden = true; }
  }

  // ---- sandbox ----

  private practice(scroll?: SandboxScroll) {
    this.show(school(save.marks, () => this.sandbox(scroll), d => void this.startDrill(d)));
  }
  private async fromOpening(plan: FightPlan) {
    const line = new Timeline(plan);
    await this.restage(line);
    return this.play(line, 'sandbox');
  }
  private async startDrill(d: Drill) {
    if (!await this.replacing()) return;
    const plan = drillPlan(d, save.party, save.settings.challenge);
    this.show(null);
    await this.curtain('Night School', d.name, () => this.load(plan.scene, plan.time));
    await this.brawl(() => this.fromOpening(plan));
  }
  private async sandboxFight(): Promise<void> {
    const { scene, time } = this.setup;
    this.show(null);
    await this.curtain(SCENES[scene]!.place, SCENES[scene]!.name, async () => { await this.load(scene, time); await this.enter(save.party.map(toCreature)); });
    await this.brawl();
  }
  private async resumeSandbox() {
    const saved = save.fights.sandbox!, { scene, time, foes, goal } = saved.plan;
    if (!saved.plan.drill && !saved.plan.rehearsal) this.setup = { scene, time, foes: foes.map((f) => f.id), goal: goal?.kind ?? 'slay' };
    this.show(null);
    await this.curtain(SCENES[scene]!.place, SCENES[scene]!.name, () => this.load(scene, time));
    await this.brawl(() => this.pickUp(saved, 'sandbox'));
  }
  private async brawl(fight = () => { const { foes, goal } = arrange(this.setup.foes, this.setup.goal); return this.fight(foes, 'sandbox', goal); }) {
    let winner = await fight();
    while (winner) {
      const { plan } = this.fought!;
      const options: [string, string][] = plan.rehearsal
        ? [['same', 'Retry same opening']]
        : plan.drill
        ? [['same', 'Retry same opening'], ['drills', 'Choose another drill']]
        : [['again', 'Fight it again'], ['same', 'Retry same opening']];
      const title = winner === 'party' ? 'The party stands' : 'The party falls';
      const next = await this.ask(plan.rehearsal ? 'Practice · ' + title : title, this.outcome, [...options, ['setup', 'Change the setup'], ['home', 'Main menu']], this.scorecard());;
      if (next === 'again') return this.sandboxFight();
      if (next === 'drills') return this.practice();
      if (next === 'home') return this.home();
      if (next !== 'same') break;
      winner = await this.fromOpening(plan);
    }
    this.sandbox();
  }
  private async wander() {
    const { scene, time, foes } = this.setup;
    this.show(null);
    await this.curtain(SCENES[scene]!.place, SCENES[scene]!.name, async () => { await this.load(scene, time); await this.enter(save.party.map(toCreature)); });
    const walk = new Explore(this.stage, buildGrid(this.scene), this.heroes);
    this.walk = walk;
    let fight = false;
    this.offerExit('Back to setup', () => walk.leave(), ...(foes.length ? [h('button', { class: 'primary', onclick: () => { fight = true; walk.leave(); } }, 'Start the fight')] : []));
    await walk.roam([]);
    this.walk = null;
    this.exit.hidden = true;
    if (fight) await this.brawl(); else this.sandbox();
  }

  // ---- the last train ----

  /** The map between fights, or straight back into the fight the page was closed on. */
  private line(train: Train = 'any', returning?: Ride) {
    const run = save.run ?? (returning && reboard(returning, save.party)) ?? (train === 'tonight' ? tonight(save.party, dateOf(new Date()), save.settings.challenge) : board(save.party, Math.floor(Math.random() * 2 ** 31), null, train === 'express', save.settings.challenge));
    if (save.fights.run) { void this.ride(run, run.at!); return; }
    this.show(line(run, {
      returning, rebook: ride => this.line('any', ride),
      invite: id => { invite(run, id); save.run = run; void this.savePlatform(); },
      note: () => this.note(undefined, run),
      choose: save.run ? null : (x) => this.line(x), rides: save.rides, finished: save.farthest >= STATIONS.length,
      back: () => void this.home(), ride: (stop) => void this.ride(run, stop),
      formation: () => void this.planRide(run),
      drink: (to) => { drink(run, to); void this.savePlatform(true); },
      give: (to) => { give(run, to); void this.savePlatform(); },
      settle: (way) => { settle(run, way); save.run = run; void this.savePlatform(); },
      carryOn: () => { run.aboard = null; void this.savePlatform(); },
      quit: save.run && (() => void this.sure('Give up the run?', 'The party goes home, and the next run starts from the first stop.', 'Give up').then((yes) => { if (yes) { this.disembark(); void this.home(); } })),
    }));
  }
  private async planRide(run: Run) {
    const draft = planner(run);
    const answer = await this.ask('Marching order', 'Choose where to step off at each stop.', [['apply', 'Set formation'], ['stay', 'Cancel']], draft.root).finally(draft.dispose);
    if (answer !== 'apply') return;
    const plan = draft.read();
    if (plan) run.formation = plan;
    else delete run.formation;
    save.run = run;
    await this.savePlatform(true);
    this.screen.querySelector<HTMLButtonElement>('.plan-order')?.focus({ preventScroll: true });
  }
  /** Do not offer the next decision while another tab still holds the save lock. */
  private async savePlatform(keepPlace = false) {
    const platform = this.screen.firstElementChild as HTMLElement;
    const { scrollTop } = platform;
    platform.inert = true;
    platform.setAttribute('aria-busy', 'true');
    await persist();
    if (platform !== this.screen.firstElementChild) return;
    this.line();
    if (keepPlace) this.screen.firstElementChild!.scrollTop = scrollTop;
  }
  /** Ends the ride and writes it in the logbook, unless it never left the platform. */
  private disembark(retired = false) {
    const run = save.run!;
    save.run = null; delete save.fights.run;
    if (run.cleared || run.at !== null) save.rides = [entry(run, run.day ?? dateOf(new Date()), retired), ...save.rides].slice(0, RIDES_KEPT);
    persist();
  }
  private async ride(run: Run, at: number) {
    const saved = save.fights.run, stop = departures(run)[at]!, scene = SCENES[saved?.plan.scene ?? stop.scene]!;
    run.at = at; save.run = run;
    this.show(null);
    const { foes, goal } = lineup(stop, run.express), twist = saved ? saved.plan.twist ?? null : stop.twist, final = stop.reward.kind === 'end';
    await this.curtain(`${STATIONS[run.cleared]!}${twist ? `. ${TWISTS[twist].name}` : ''}`, final ? 'The end of the line' : scene.name, async () => { await this.load(scene.id, saved?.plan.time ?? stop.time, twist === 'dark'); if (!saved) await this.enter(run.riders.map(rider), run.formation); });
    if (stop.doubles && !saved) {
      await this.meet(foes);
      await this.dialogue.say(null, ['The glass between the two trains slides open. Your reflection stays where it is.', 'It has a ticket too. Torn down the middle.']);
      await this.dialogue.say(this.met[0]!, ['What did they call you at home? Come closer. I want to hear if it’s the same.'], 'Stand beside your double. Under Skills, Speak your name takes two actions and ends the fight. You can also win by force.');
    }
    if (final && !saved) {
      await this.meet(foes);
      if (run.other) await this.dialogue.say(MOTORMAN, [`Which one of you is ${run.other}? Good. I’ve got a message for you.`, '“Made it home. They were still up.” That’s the whole thing. Came in on the other line.']);
      else if (run.been.includes('glass')) await this.dialogue.say(MOTORMAN, ['Mind your shoes. Some of that glass gets in the works and the clock runs backwards for a week.']);
      await this.dialogue.say(MOTORMAN, ['Tickets, please.', stop.cardReady ? 'Is that a card? I know that handwriting. I can’t take anything while I’m driving. You’ll have to catch me when I call the express.' : 'No? Five stops I’ve carried you, and not one of you asked who was driving.', 'This train has never once gone back empty. Take your seats.']);
    }
    const winner = await (saved ? this.pickUp(saved, 'run') : this.fight(foes, 'run', goal, run.riders, twist));
    if (!winner) { await this.home(); return; }
    const last = STATIONS[run.cleared]!;
    // Save the cleared fight and its reward in one revision.
    delete save.fights.run;
    reckon(run, this.tallies);
    const earned = winner === 'party' && clear(run, this.heroes, this.fought!.e.reunited);
    const { done, opened, star, farthest } = finishStop(run, this.heroes, winner, save.farthest);
    save.farthest = farthest;
    const retired = this.fought!.e.retired;
    if (done) this.disembark(retired); else persist();
    const { reward } = stop;
    if (!done) { await this.ask('The party stands', (stop.doubles ? this.outcome : reward.kind === 'boon' ? `${this.outcome} There’s something on the bench worth keeping.` : `${this.outcome} ${REWARDS[reward.kind][2]}`) + (earned ? ' Nobody went down, and that’s worth a Hero Point to anyone with room for one.' : '') + (stop.signer ? ' ' + stop.signer.line : ''), [['on', 'Back aboard']], this.scorecard(run)); this.line(); return; }
    if (final && winner === 'foe') await this.dialogue.say(MOTORMAN, ['Mind the gap.', 'Somebody has to ride back with me. Might as well be you.']);
    if (winner === 'party') {
      for (const c of this.heroes) if (!c.hp) this.stage.units.get(c.id)?.actor.getUp();
      this.stage.units.get('foe-0')?.actor.getUp();
      if (retired) {
        await this.dialogue.say(MOTORMAN, ['I thought they’d forgotten.', run.signatures?.length === 4 ? 'Even the whole choir. They did a number for me on my first day. I missed my stop.' : 'I’d better read the rest of these at home. It’s the print.']);
        await this.dialogue.say(null, ['He folds the card along its old crease and tucks it behind his badge.', 'At the foot of the escalator he stops, goes back and gets his lunch bag. Then he takes the stairs, two at a time.']);
        this.stage.removeUnit('foe-0');
      } else {
        await this.dialogue.say(MOTORMAN, ['Well. End of the line, then.', 'Somebody has to drive it back.']);
        this.stage.removeUnit('foe-0');
        await this.dialogue.say(null, [star ? `He’s gone before the echo is. ${star} picks the cap up off the platform, turns it over once, and hangs it on the gatepost.` : 'When you come to, he’s gone. His cap is hanging on the gatepost. Nobody remembers putting it there.', 'Behind you the train closes its doors by itself and goes home with nobody aboard.', 'A man with a radio is waiting at the gate. He looks at you, and at the cap, and at the stairs behind him, where something has started to knock. “Okay,” he says. “Is one of you the wizard?”']);
      }
    }
    if (run.passenger && winner === 'party') {
      const { name } = PASSENGERS[run.passenger.id];
      await this.dialogue.say(null, [`At Fort Totten, one last look back at ${name}.`, farewell(run.passenger)]);
    }
    const victory = winner === 'party';
    const heading = victory ? 'End of the line' : `Off the train at ${last}`;
    const note = victory
      ? (retired ? 'Six stops. Everyone got off, including the driver.' : 'Six stops, and everyone who got on got off. The train goes dark behind you.') + (opened ? ' The express runs for you now: harder stops, and a find at every one.' : '')
      : `${this.outcome} ${run.cleared} of ${STATIONS.length} stops cleared. ${run.passenger ? PASSENGERS[run.passenger.id].parting : 'The next train is always the last one.'}`;
    const options: [string, string][] = [['again', 'Ride again']];
    if (!victory) options.push(['practice', 'Practice this stop in Sandbox']);
    options.push(['home', 'Main menu']);
    const scores = ledger('The whole ride', run.riders.map(r => ({ look: r.build.look, name: r.build.name, tally: scoreOf(run, r.build.id), note: r.boons.map(b => BOONS[b]!.name).join(', ') })));
    for (;;) {
      const next = await this.ask(heading, note, options, scores);
      if (next === 'again') return this.line(trainOf(run));
      if (next !== 'practice') return this.home();
      if (!await this.replacing()) continue;
      // The logbook is settled. Only the opening travels to the Sandbox, never the ride.
      const plan: FightPlan = { ...structuredClone(this.fought!.plan), rehearsal: true };
      await this.curtain('Sandbox practice', last, () => this.load(plan.scene, plan.time, plan.twist === 'dark'));
      return this.brawl(() => this.fromOpening(plan));
    }
  }

  // ---- story ----

  /** Somebody new sets out. */
  private async begin(letter?: CarriedLetter) {
    if (STORY.some((c) => c.id === save.chapter) && !(await this.sure('Start the story over?', 'You’ll lose your place in it.', 'Start over'))) return;
    const begin = (you: Build) => { save.chapter = STORY[0]!.id; save.tale = newTale(you, letter); save.trail = { tale: structuredClone(save.tale), luck: [], entries: [] }; delete save.fights.story; persist(); void this.story(); };
    const choose = () => this.show(protagonist(save.roster, {
      back: () => letter ? this.mail(letter.id) : void this.home(), begin,
      make: () => this.show(creator(null, async (made, changed) => {
        if (!made && changed && !(await this.sure('Throw this hero’s changes away?', 'Nothing you changed here has been saved.', 'Discard'))) return;
        if (!made) { choose(); return; }
        save.roster = [...save.roster.filter((x) => x.id !== made.id), made]; persist(); begin(made);
      })),
    }));
    choose();
  }

  private async story() {
    this.show(null);
    let left = false;
    const leaving = new Promise<never>((_, no) => { this.quit = () => { left = true; this.walk?.leave(); this.dialogue.close(); no(new Left()); }; });
    leaving.catch(() => {});
    const d = this.director(leaving, () => left);
    try {
      for (let i = Math.max(0, STORY.findIndex((c) => c.id === save.chapter)); i < STORY.length; i++) {
        const chapter = STORY[i]!;
        if (save.chapter !== chapter.id) {
          save.chapter = chapter.id; save.trail = { tale: structuredClone(save.tale), luck: luckOf(save.trail.entries, save.trail.luck), entries: [] }; persist();
        }
        save.tale = structuredClone(save.trail.tale);
        this.world = new World(save.tale!);
        this.table?.send({ t: 'tale', chapter: chapter.id, trail: save.trail });
        await chapter.play(this.pickedUp(chapter, d), this.world);
      }
      this.table?.send({ t: 'tale', chapter: null, trail: save.trail });
      const { ending } = save.tale!;
      markEnding(save, save.tale!);
      save.chapter = null;
      await persist();
      const next = await this.ask('End of the line', `That was one way it could go. You’ve seen ${save.endings.length} of ${ENDINGS}.`, [['again', 'Be somebody else'], ['mail', 'Read your letter'], ['home', 'Main menu']]);
      this.quit = null; this.world = null; this.exit.hidden = true;
      if (next === 'mail') { this.mail(ending); return; }
      if (next === 'again') { await this.home(); await this.begin(); return; }
    } catch (e) { if (!(e instanceof Left)) throw e; }
    this.quit = null; this.world = null;
    this.exit.hidden = true;
    await this.home();
  }

  /** Each chapter's first scene arrives under its title. */
  private titled(chapter: Chapter, d: Director): Director {
    return {
      ...d, scene: (id, time, alone) => this.curtain(chapter.place, chapter.title, () => d.scene(id, time, alone)),
    };
  }

  /** Skips what the player has already seen of a chapter they left partway. */
  private pickedUp(chapter: Chapter, d: Director): Director {
    this.picks = [];
    this.reply = '';
    const replay = journaled(this.titled(chapter, d), save.trail.entries, {
      hero: (id) => this.heroes.find((c) => c.id === id) ?? toCreature(this.world!.party().find((b) => b.id === id) ?? this.world!.you),
      invalidated: () => { delete save.fights.story; persist(); },
      spots: () => this.heroes.map(c => ({ ...c.pos })),
      openChest: at => this.stage.openChest(at),
      wrote: async () => {
        const { entries } = save.trail, e = entries.at(-1)!;
        if (e.k === 'fight') delete save.fights.story;
        const pending = persist();
        if (this.table?.host) {
          const beats = beatsOf(entries), b = beats.at(-1);
          if (b?.e === e) this.table.send({ t: 'beat', n: beats.length - 1, ...b, ...(e.k === 'choose' && this.rolled ? { note: this.rolled } : {}) });
        }
        await pending;
      },
      restore: ({ id, time, alone, at, foes, crowd, opened }: Staged) => this.curtain(chapter.place, chapter.title, async () => {
        this.world!.hear();
        await d.scene(id, time, alone);
        for (const p of opened ?? []) this.stage.openChest(p);
        if (crowd) await d.crowd(crowd);
        at?.forEach((p, i) => { const c = this.heroes[i]; if (c) { c.pos = p; this.stage.place(c.id, p); } });
        if (at) this.stage.lookAtUnit(this.heroes[0]!.id);
        if (foes) await d.meet(foes);
      }),
    });
    // Observe both replayed and live choices. Only the journal advances the story.
    return {
      ...replay,
      choose: async (who, line, choices) => {
        const r = await replay.choose(who, line, choices);
        this.picks = [...this.picks, choices.find((c) => c.id === r.id)!.text].slice(-5);
        this.reply = '';
        return r;
      },
      say: async (who, ...lines) => {
        await replay.say(who, ...lines);
        this.reply = lines.at(-1) ?? '';
      },
    };
  }

  /** Checks passed in conversation come back as Hero Points in the next fight. The Warden's flasks are extra. */
  private earned(c: Creature): Partial<Carried> {
    const luck = luckOf(save.trail.entries, save.trail.luck).filter((id) => id === c.id).length;
    return { heroPoints: c.heroPoints + luck, ...(this.world!.has('flasks') ? { items: { ...c.items, 'healing-potion': (c.items['healing-potion'] ?? 0) + 1 } } : {}) };
  }

  private director(leaving: Promise<never>, left: () => boolean, following: { table: Table; telling: Telling } | null = null): Director {
    const orLeave = <T>(p: Promise<T>) => Promise.race([p, leaving]);
    let note: string | undefined;
    const noted = () => { const n = note; note = undefined; return n; };
    const over = (box: (done: () => void) => HTMLElement) => new Promise<void>((done) => { const el = box(() => { el.remove(); done(); }); this.screen.append(el); });
    const exit = () => this.offerExit('Leave story', () => this.quit?.(), h('button', { onclick: () => void over((done) => reckoning(this.world!, done, {
      choice: this.picks.at(-1), reply: this.dialogue.said || this.reply, lead: STORY.find((c) => c.id === save.chapter)?.lead?.(this.world!),
    })) }, 'The story so far'));
    const mine: Director = {
      scene: async (id, time, alone) => { await orLeave(this.load(id, time)); const all = this.crew().map(rider); await orLeave(this.enter(alone ? all.slice(0, 1) : all)); this.stage.lookAtUnit(this.heroes[0]!.id); exit(); },
      say: async (who, ...lines) => { await orLeave(this.dialogue.say(who, lines, noted(), this.world!.hear())); },
      choose: async (who, line, choices) => { const picking = this.dialogue.choose(who, line, choices, this.heroes, noted(), this.world!.hear()); this.leaning(); const r = await orLeave(picking); note = this.rolled = r.note; return r.chosen; },
      gather: () => orLeave(this.gather()),
      grow: async () => { let picks: Record<string, string> = {}; await orLeave(over((done) => growth(this.world!, (chosen) => { picks = chosen; done(); }))); return picks; },
      muster: async () => { let selection: Muster = { who: [] }; await orLeave(over((done) => muster(this.world!, (chosen) => { selection = chosen; done(); }))); return selection; },
      roam: async (spots) => {
        for (const id of [...this.figures.keys()]) if (!id.startsWith('extra-') && !spots.some((s) => s.id === id && s.look)) { this.stage.removeUnit(id); this.figures.delete(id); }
        this.walk = new Explore(this.stage, buildGrid(this.scene), this.heroes, [...this.met, ...[...this.figures].filter(([id]) => id.startsWith('extra-')).map(([, pos]) => ({ pos }))]);
        const heard = [noted(), ...this.world!.hear()].flatMap((x) => x ?? []), word = h('ul', { class: 'news word', role: 'status' }, heard.map((x) => h('li', {}, x)));
        if (heard.length) this.screen.append(word);
        this.spots = spots;
        if (this.table) this.seated();
        const walking = this.walk.roam(spots);
        for (const s of spots) if (s.look) this.figures.set(s.id, s.at);
        const id = await orLeave(walking);
        word.remove();
        this.walk = null;
        if (id === null) throw new Left();
        return id;
      },
      crowd: async (people) => {
        const grid = buildGrid(this.scene), free = (p: Pt) => grid.open(p) && ![...this.heroes, ...this.met].some((c) => c.pos.x === p.x && c.pos.y === p.y);
        for (const [i, { look, at, facing }] of people.entries()) if (free(at)) { await orLeave(this.stage.addFigure(`extra-${i}`, look, at, facing)); this.figures.set(`extra-${i}`, at); }
      },
      look: async (at, wide) => { this.stage.survey(at, wide); },
      meet: async (cast) => { await orLeave(this.meet(fit(cast, this.heroes.length, this.world!.tale.level))); },
      fight: async (cast, goal, twist, defeat): Promise<Fought> => {
        await this.gather();
        const start = this.heroes.map((c) => c.pos);
        const storyKey = JSON.stringify([save.chapter, this.scene.id, save.trail.entries.filter(e => e.k === 'fight').length, encounterKey(cast, goal, twist)]);
        const prior = save.fights.story?.plan;
        if (prior && (prior.storyKey ? prior.storyKey !== storyKey : prior.scene !== this.scene.id || prior.foes[0]?.id !== cast[0]?.id)) {
          delete save.fights.story;
          persist();
          await this.ask('The story has changed', 'Your chapter is saved. This encounter starts from the beginning.', [['on', 'Continue']]);
        }
        let foes = fit(cast, this.heroes.length, this.world!.tale.level), falls = 0;
        if (this.met.length && !foes.every((f, i) => JSON.stringify(f) === JSON.stringify(this.facing[i]))) await this.meet(foes);
        for (;;) {
          this.exit.hidden = true;
          const saved = save.fights.story, crew = this.crew(), winner = await (saved ? this.pickUp(saved, 'story') : this.fight(foes, 'story', goal, this.heroes.map((c) => ({ ...crew.find((r) => r.build.id === c.id)!, state: this.earned(c) })), twist, storyKey));
          if (left() || !winner) throw new Left();
          if (winner === 'party') {
            const { e, plan } = this.fought!, dead = e.creatures.filter((c) => !isHero(c) && c.hp <= 0), named = (c: Creature) => { const x = plan.foes[Number(c.id.slice(4))]!; return x.name ?? x.build?.name; };
            await this.recover(); exit();
            return { falls, defeated: dead.filter(c => c.side === 'foe').length, fallen: dead.flatMap((c) => named(c) ?? []), living: dead.filter((c) => c.traits.includes('humanoid') && !isUndead(c)).length };
          }
          falls++;
          const lighter = eased(foes, goal), next = await this.ask('The party falls', `${this.outcome} Then it’s a little while ago, and you’re on your feet, and nobody else seems to find that strange.`, [['again', 'Try again'], ...(defeat === 'let-go' ? [['yield', 'Let them go alive'] as [string, string]] : []), ...(lighter ? [['ease', 'Try with one fewer foe'] as [string, string]] : []), ...(save.settings.challenge === 'easy' ? [] : [['gentle', 'Play on Gentle'] as [string, string]]), ['leave', 'Main menu']], this.scorecard());
          delete save.fights.story; persist();
          if (next === 'leave') throw new Left();
          if (next === 'yield') {
            for (const c of this.fought!.e.creatures) if (!isHero(c)) this.stage.removeUnit(c.id);
            await this.recover(start);
            exit();
            return { yielded: true, falls, fallen: [], living: 0 };
          }
          if (next === 'ease') foes = lighter!;
          if (next === 'gentle') { save.settings.challenge = 'easy'; persist(); }
          await this.recover(start);
        }
      },
    };
    if (!following) return mine;

    const { table, telling } = following, nth = () => beatsOf(save.trail.entries).length;
    /** The host's next decision, or nothing ever again if they have gone off and started something else. */
    const next = <T>(find: () => T | undefined) => orLeave(table.until<T | 'moved'>(() => find() ?? (table.ledger.now === telling ? undefined : 'moved'))).then((x) => { if (x === 'moved') throw new Left(); return x as T; });
    const beat = async <K extends Beat['e']['k']>(k: K, n = nth()) => { const b = await next(() => telling.beats[n]); if (b.e.k !== k) throw new Left(); return b as Beat & { e: Extract<Beat['e'], { k: K }> }; };
    const lean = (id: string) => table.send({ t: 'lean', n: nth(), id, who: table.me });
    const waiting = async <T>(line: string, p: Promise<T>) => { this.dialogue.wait(line); try { return await p; } finally { this.dialogue.close(); } };
    return {
      ...mine,
      choose: async (who, line, choices) => {
        this.dialogue.follow(who, line, choices, this.heroes, noted(), this.world!.hear(), table.lead, lean);
        this.leaning();
        const { e, note: roll } = await beat('choose');
        await orLeave(this.dialogue.settle(e.id));
        note = roll;
        return { id: e.id, ...(e.passed === undefined ? {} : { passed: e.passed, by: this.heroes.find((c) => c.id === e.by)! }) };
      },
      roam: async (spots) => {
        const told = beat('roam');
        let over = false;
        const stop = () => { over = true; this.walk?.leave(); };
        void told.then(stop, stop);
        while (!over) { const id = await mine.roam(spots).catch((err: unknown) => { if (over) return null; throw err; }); if (id && !over) lean(id); }
        const { e } = await told;
        e.at.forEach((p, i) => { const c = this.heroes[i]; if (c) { c.pos = p; this.stage.place(c.id, p); } });
        return e.to;
      },
      grow: async () => (await waiting(`${table.lead} is choosing what everybody learned.`, beat('grow'))).e.picks,
      muster: async () => (await waiting(`${table.lead} is choosing who comes along.`, beat('muster'))).e,
      fight: async () => {
        const n = nth();
        let seen = 0;
        await this.gather();
        for (;;) {
          this.offerExit('Leave the table', () => this.quit?.());
          const x = await waiting(`${table.lead} is getting ready.`, next<Bout | Beat>(() => { const b = telling.bouts.filter((y) => y.n === n).at(-1); return b && b.f !== seen ? b : telling.beats[n]; }));
          if ('e' in x) {
            const { e } = await beat('fight', n);
            if (e.yielded) for (const c of this.fought?.e.creatures ?? []) if (!isHero(c)) this.stage.removeUnit(c.id);
            await this.recover(); exit();
            return fightResult(e);
          }
          if (!table.same) await this.mismatched();
          seen = x.f;
          this.exit.hidden = true;
          const line = new Timeline(x.saved.plan, [...x.answers]);
          await this.restage(line);
          const dropped = () => telling.bouts.filter((y) => y.n === n).at(-1)!.f !== x.f || (table.ledger.now !== telling && !telling.beats[n]);
          void table.until(() => (dropped() ? true : undefined)).then(() => { if (this.battle?.line === line) this.battle.abandon(); });
          await this.play(line, 'story', table.seats(x));
          if (left()) throw new Left();
        }
      },
    };
  }

  /** Two different builds could play the same fight two ways, so nobody goes on until they match. */
  private async mismatched(): Promise<never> {
    const x = await this.ask('Different copies of the game', 'You and your friend have different versions open, and a fight could go two ways at once. Reload this page. If you see this again, your friend needs to reload theirs.', [['reload', 'Reload'], ['leave', 'Leave the table']]);
    if (x === 'reload') { location.reload(); await new Promise(() => {}); }
    this.quit?.();
    throw new Left();
  }

  /** Follows somebody else's story, chapter by chapter, until it ends or the player gets up. */
  private async sitIn(table: Table) {
    this.show(null);
    lend();
    let left = false, last: Telling | undefined, fresh = true;
    try {
      for (;;) {
        const leaving = new Promise<never>((_, no) => { this.quit = () => { left = true; this.walk?.leave(); this.dialogue.close(); no(new Left()); }; });
        leaving.catch(() => {});
        this.offerExit('Leave the table', () => this.quit?.());
        const { tellings } = table.ledger, after = () => (last && !fresh ? tellings[tellings.indexOf(last) + 1] : tellings.at(-1));
        this.dialogue.wait(last ? `Waiting for ${table.lead} to go on.` : 'You’ve got a chair. The story starts when your friend starts it.');
        const telling = await Promise.race([table.until(() => { const t = after(); return !table.ready || t === last ? undefined : t; }), leaving]);
        this.dialogue.close();
        if (!table.same) await this.mismatched();
        const chapter = STORY.find((c) => c.id === telling.chapter);
        if (!chapter) break;
        const { trail } = telling;
        save.trail = structuredClone({ ...trail, entries: fresh ? caughtUp(telling) : trail.entries });
        save.chapter = chapter.id; save.tale = structuredClone(trail.tale);
        this.world = new World(save.tale!);
        last = telling; fresh = false;
        try { await chapter.play(this.pickedUp(chapter, this.director(leaving, () => left, { table, telling })), this.world); } catch (e) { if (!(e instanceof Left) || left) throw e; fresh = true; }
      }
      const guestTale = save.tale;
      reclaim();
      if (guestTale?.ending) { markEnding(save, guestTale); await persist(); }
      await this.ask('End of the line', `That was one way it could go. You’ve seen ${save.endings.length} of ${ENDINGS}.`, [['home', 'Main menu']]);
    } catch (e) { if (!(e instanceof Left)) throw e; } finally { reclaim(); }
    this.quit = null; this.world = null; this.exit.hidden = true;
    this.rise();
    await this.home();
  }
}
