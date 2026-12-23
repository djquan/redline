import { type Build, toCreature } from '../rules/character';
import { BOONS } from '../rules/boons';
import type { Carried } from '../rules/carry';
import { SeededRng } from '../rules/core';
import { type Creature, type Ties, alive, isHero, isUndead } from '../rules/creature';
import type { Pt } from '../rules/grid';
import type { Encounter, Goal } from '../rules/encounter';
import { arrange } from '../rules/goals';
import { TWISTS, type Twist } from '../rules/twists';
import { type Cast, fit, spawnGroup } from '../rules/monster';
import { Sound } from '../audio/sound';
import { Stage } from '../render/stage';
import type { Chapter, Director, Fought } from '../story/director';
import { type Stage as Staged, journaled, luckOf } from '../story/journal';
import { ENDINGS, STORY } from '../story/story';
import { type Mate, World, newTale } from '../story/world';
import { REWARDS, line } from '../ui/line';
import { creator } from '../ui/creator';
import { growth, muster, protagonist, reckoning } from '../ui/camp';
import { credits } from '../ui/credits';
import { Dialogue } from '../ui/dialogue';
import { h } from '../ui/dom';
import { Hud } from '../ui/hud';
import { ledger } from '../ui/ledger';
import { party } from '../ui/party';
import { type Setup, sandbox } from '../ui/sandbox';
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
import { type Beat, type Bout, type Note, type Telling, type Seats, Table, beatsOf, caughtUp, pocketed, sinceLast } from './table';
import { MOTORMAN, type Rider, type Run, STATIONS, type Train, board, clear, dateOf, entry, give, lineup, over, reckon, rider, scoreOf, stops, tonight, trainOf } from './run';
import type { Tally } from './tally';
import { drink, settle } from './aboard';
import { type FightPlan, type SavedFight, Timeline } from './timeline';

class Left extends Error {}
/** What the party is told when a fight is won, depending on what it took to win. */
const won = ({ goal, creatures }: Encounter) => (goal.kind === 'leader' ? `${creatures.find((c) => c.id === goal.id)!.name} is down, and nobody else wants the job.` : goal.kind === 'hold' ? 'You’re still standing, and they’ve had enough.' : 'Nothing left in here wants to argue.');
/** Who beat the party, and how near it came. */
const lost = ({ creatures, goal }: Encounter) => {
  const leader = goal.kind === 'leader' && creatures.find((c) => c.id === goal.id);
  if (leader && alive(leader)) return `${leader.name} was still up, with ${leader.hp} of ${leader.maxHp} HP left.`;
  const [last, ...more] = creatures.filter((c) => c.side === 'foe' && alive(c)).sort((a, b) => a.hp - b.hp) as [Creature, ...Creature[]];
  return more.length ? `${more.length + 1} of them were still up. ${last.name} was the nearest to falling, with ${last.hp} HP left.` : `${last.name} was the last one up, with ${last.hp} HP left.`;
};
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
  private report: HTMLElement | null = null;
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
  /** The table this player is at, when they aren't playing alone. */
  private table: Table | null = null;
  private readonly company = h('p', { class: 'company', hidden: true });
  /** Rejects when the player walks out of the story, which unwinds the chapter that is running. */
  private quit: (() => void) | null = null;

  constructor(host: HTMLElement, ui: HTMLElement, seed: number) {
    this.rng = new SeededRng(seed);
    this.stage = new Stage(host, save.settings);
    this.dialogue = new Dialogue(this.rng);
    this.hud.onLook = (id) => this.stage.lookAtUnit(id);
    new ResizeObserver(() => {
      if (this.battle) return;
      const r = this.dialogue.root.getBoundingClientRect(), side = r.left > innerWidth / 3;
      this.stage.setInsets({ top: 0, left: 0, right: r.width && side ? innerWidth - r.left : 0, bottom: r.width && !side ? innerHeight - r.top : 0 });
    }).observe(this.dialogue.root);
    ui.append(this.hud.root, this.exit, this.company, this.dialogue.root, this.screen, this.veil, h('div', { class: 'over' }, jot(() => this.note())));
    offerNotes();
  }

  // ---- screens ----

  async home() {
    this.show(title({ chapter: save.chapter ? STORY.find((c) => c.id === save.chapter)?.title ?? null : null, endings: save.endings.length, fight: save.fights.sandbox ? SCENES[save.fights.sandbox.plan.scene]!.name : null, resume: () => void this.resumeSandbox(), story: (fresh) => void (fresh ? this.begin() : this.story()), line: save.run ? `${STATIONS[save.run.cleared]}, stop ${save.run.cleared + 1} of ${STATIONS.length}` : save.farthest ? `Six stops, one party. Best so far, ${save.farthest}` : 'Six stops, one party, no going back', together: () => this.together(), notes: () => this.notebook(), ride: () => this.line(), sandbox: () => this.sandbox(), party: () => this.party(), settings: () => this.show(settings(this.sound, () => void this.home())), credits: () => this.show(credits(() => void this.home())) }));
    if (this.scene.id !== 'rift' || !this.heroes.length) {
      await this.load('rift', 'night');
      await this.enter(save.party.map(toCreature));
    }
  }
  /** Starts the game where this tab left it: at a table, on the way to one, or at the front door. */
  async start(code: string | null) {
    const was = pocketed();
    if (was && (was.host || was.code === code || !code)) {
      const back = await Table.join(was.code, save.name).catch(() => null);
      if (back) { this.sit(back); if (!back.host) { await this.sitIn(back); return; } }
    }
    const home = this.home();
    if (code && !this.table) this.together(code);
    await home;
  }
  private together(code = '') {
    const { table } = this;
    const named = (name: string) => { save.name = name; persist(); };
    this.show(together({
      name: save.name, code, table, chapter: save.chapter ? STORY.find((c) => c.id === save.chapter)?.title ?? null : null,
      open: async (name) => { named(name); const made = await Table.open(name).catch(() => null); if (!made) return 'This copy of the game can’t open a table right now.'; this.sit(made); if (this.screen.querySelector('.together')) this.together(); return null; },
      join: async (at, name) => {
        named(name);
        const found = await Table.join(at, name).catch(() => null);
        if (!found) return 'There’s no table with that code. Codes stop working when the host has been gone for half a day.';
        this.sit(found); void this.sitIn(found); return null;
      },
      play: () => void (save.chapter ? this.story() : this.begin()), stop: () => { this.rise(); this.together(); }, back: () => void this.home(),
    }), true);
  }
  private sit(table: Table) {
    this.table = table;
    this.seated();
    table.onNote = (x) => this.heard(x);
    table.onLost = () => void this.ask('The table is gone', table.host ? 'The server it was on has restarted. Your story is saved up to your last move, and you can open another table.' : `${table.lead} closed it, or the server it was on restarted. Your own story is where you left it.`, [['on', 'Main menu']]).then(() => location.assign('/'));
    table.onLink = (up) => { if (up) this.seated(); else { this.company.textContent = 'Lost the connection. Trying again.'; this.company.hidden = false; } };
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
    const table = this.table!, { ledger } = table, name = (who: string) => ledger.players.find((p) => p.who === who)?.name ?? '';
    const was = this.company.textContent;
    this.seated();
    if (this.company.textContent !== was && this.screen.querySelector('.together button:enabled')) this.together();
    if (x.t === 'lean') this.leaning();
    if (x.t === 'lean' && this.walk && x.who !== table.me) this.company.textContent = `${name(x.who)} wants to go to ${this.spots.find((s) => s.id === x.id)?.label ?? 'something'}`;
  }
  /** Says who else is here. */
  private seated() {
    const table = this.table!, { others } = table;
    this.company.textContent = others.length ? `With ${others.map((p) => (p.here ? p.name : `${p.name}, who’s stepped away`)).join(' and ')}` : `Table ${table.code}`;
    this.company.hidden = !!this.battle;
  }

  sandbox() { this.show(sandbox(this.setup, save.party.length, { back: () => void this.home(), party: () => this.party(() => this.sandbox()), fight: (s) => { this.setup = s; void this.replacing().then((yes) => { if (yes) void this.sandboxFight(); }); }, wander: (s) => { this.setup = s; void this.replacing().then((yes) => { if (yes) void this.wander(); }); } })); }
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
    }), true);
    this.show(party({ back, edit, changed: () => { persist(); this.heroes = []; } }), true);
  }

  private show(el: HTMLElement | null, cover = false) {
    this.screen.replaceChildren(...(el ? [el] : []));
    this.exit.hidden = true;
    this.stage.pause(cover);
  }

  /** A question over the middle of the screen. */
  private ask(heading: string, text: string, answers: [string, string][], extra: HTMLElement | null = null): Promise<string> {
    return new Promise((resolve) => {
      const box = h('div', { class: 'modal', role: 'dialog', 'aria-label': heading }, h('div', { class: 'panel' }, h('h2', {}, heading), h('p', {}, text), extra, h('div', { class: 'row' }, answers.map(([id, label], i) => h('button', { class: i ? '' : 'primary', 'data-answer': id, 'data-back': answers.length === 1 || ['stay', 'home', 'leave'].includes(id), onclick: () => { box.remove(); resolve(id); } }, label)))));
      this.screen.append(box);
      box.querySelector('button')!.focus();
    });
  }

  // ---- notes ----

  private note(done?: () => void) { write(this.screen.parentElement!, this.here(), done); }
  private notebook() { this.show(notebook({ begin: (done) => this.note(done), sure: (...x) => this.sure(...x), back: () => void this.home() }), true); }
  /** Where the player is and what's going on, for a note to remember. */
  private here(): Setting {
    const { battle, world } = this, e = battle?.e, chapter = world && STORY.find((c) => c.id === save.chapter), place = this.scene.name;
    const where = chapter ? `${chapter.title}, ${chapter.place}` : battle ? `${this.venue === 'run' ? 'Last Train' : 'Sandbox'}, ${place}` : this.walk ? `Sandbox, ${place}` : 'Outside the story';
    const doing = e ? `Round ${e.round}${e.active ? `, ${e.active.name}’s turn` : ''}. Still up: ${e.creatures.filter(alive).map((c) => `${c.name} ${c.hp}/${c.maxHp}`).join(', ')}` : this.dialogue.said;
    return { where, doing, picks: chapter ? [...this.picks] : [], party: world || battle ? this.heroes.map((c) => c.name) : [], moment: { chapter: chapter?.id ?? null, trail: chapter ? structuredClone(save.trail) : null, fight: battle ? structuredClone(battle.line.save()) : null } };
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
  private async enter(who: Creature[]) {
    const [foes] = seat(this.scene, 'foes', [1], () => 0.5), gap = (p: Pt) => Math.hypot(p.x - foes!.x, p.y - foes!.y), sturdy = (c: Creature) => c.maxHp + c.ac * 2;
    const spots = seat(this.scene, 'party', who.map(() => 1), () => this.rng.next()).sort((a, b) => gap(a) - gap(b));
    [...who].sort((a, b) => sturdy(b) - sturdy(a)).forEach((c, i) => { c.pos = spots[i]!; });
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
    return w.party().map((build) => { const sworn = love && w.along(love) ? (build.id === you ? love : build.id === love ? you : null) : null, bond = w.tie(build.id); return { build, state: {}, boons: w.tale.finds[build.id] ?? [], ...(sworn && { sworn }), ...(bond && { bond }) }; });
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
  private async fight(cast: Cast[], from: Venue, goal?: Goal, crew: (Rider & Ties)[] = save.party.map((build) => ({ build, state: {}, boons: [] })), twist: Twist | null = null): Promise<'party' | 'foe' | null> {
    const waiting = this.met.length > 0, foes = this.placed(cast);
    if (!waiting) for (const f of foes) this.stage.removeUnit(f.id);
    const ready = new Set([...this.heroes, ...foes].map((c) => c.id));
    for (const id of [...this.stage.units.keys()]) if (!ready.has(id)) this.stage.removeUnit(id);
    this.figures.clear();
    for (const c of [...this.heroes, ...foes]) this.stage.showRing(c.id);
    const plan: FightPlan = {
      scene: this.scene.id, time: this.time, seed: Math.floor(this.rng.next() * 2 ** 31), challenge: from === 'run' ? save.run!.challenge : save.settings.challenge,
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
    if (this.again) { this.again = false; return this.play(new Timeline({ ...line.plan, seed: Math.floor(this.rng.next() * 2 ** 31), challenge: save.settings.challenge }), from); }
    if (winner) { if (from !== 'story') { delete save.fights[from]; persist(); } this.fought = line; this.outcome = (winner === 'party' ? won : lost)(line.e); }
    this.heroes = line.heroes;
    this.report = winner && this.scorecard(this.battle); this.tallies = this.battle.tallies;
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

  private scorecard(b: Battle): HTMLElement {
    return ledger(`${b.rounds} round${b.rounds === 1 ? '' : 's'}`, b.e.creatures.filter(isHero).map((c) => ({ look: c.look, name: c.name, tally: b.tallies.get(c.id)! })));
  }

  private async askToLeave() {
    if (this.table && !this.table.host) { if (await this.sure('Leave the table?', 'Your heroes go to the host, and the code still works if you want to come back.', 'Leave')) { this.quit?.(); this.battle?.abandon(); } return; }
    const { battle } = this, riding = !!save.run && battle?.line.plan === save.fights.run?.plan;
    const x = await this.ask('Leave the fight?', 'It’s saved after every move, so it will be here when you come back.', [['stay', 'Keep fighting'], ['go', 'Save and leave'], riding ? ['quit', 'Give up the run'] : ['again', 'Start the fight over']]);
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

  private async sandboxFight() {
    const { scene, time } = this.setup;
    this.show(null);
    await this.curtain(SCENES[scene]!.place, SCENES[scene]!.name, async () => { await this.load(scene, time); await this.enter(save.party.map(toCreature)); });
    await this.brawl();
  }
  private async resumeSandbox() {
    const saved = save.fights.sandbox!, { scene, time, foes, goal } = saved.plan;
    this.setup = { scene, time, foes: foes.map((f) => f.id), goal: goal?.kind ?? 'slay' };
    this.show(null);
    await this.curtain(SCENES[scene]!.place, SCENES[scene]!.name, () => this.load(scene, time));
    await this.brawl(() => this.pickUp(saved, 'sandbox'));
  }
  private async brawl(fight = () => { const { foes, goal } = arrange(this.setup.foes, this.setup.goal); return this.fight(foes, 'sandbox', goal); }) {
    const winner = await fight();
    if (!winner) { this.sandbox(); return; }
    const next = await this.ask(winner === 'party' ? 'The party stands' : 'The party falls', this.outcome, [['again', 'Fight it again'], ['setup', 'Change the setup'], ['home', 'Main menu']], this.report);
    if (next === 'again') await this.sandboxFight(); else if (next === 'setup') this.sandbox(); else await this.home();
  }
  private async wander() {
    const { scene, time, foes } = this.setup;
    this.show(null);
    await this.curtain(SCENES[scene]!.place, SCENES[scene]!.name, async () => { await this.load(scene, time); await this.enter(save.party.map(toCreature)); });
    const walk = new Explore(this.stage, buildGrid(this.scene), this.heroes);
    let fight = false;
    this.offerExit('Back to setup', () => walk.leave(), ...(foes.length ? [h('button', { class: 'primary', onclick: () => { fight = true; walk.leave(); } }, 'Start the fight')] : []));
    await walk.roam([]);
    this.exit.hidden = true;
    if (fight) await this.brawl(); else this.sandbox();
  }

  // ---- the last train ----

  /** The map between fights, or straight back into the fight the page was closed on. */
  private line(train: Train = 'any') {
    const run = save.run ?? (train === 'tonight' ? tonight(save.party, dateOf(new Date()), save.settings.challenge) : board(save.party, Math.floor(Math.random() * 2 ** 31), null, train === 'express', save.settings.challenge));
    if (save.fights.run) { void this.ride(run, run.at!); return; }
    this.show(line(run, {
      choose: save.run ? null : (x) => this.line(x), rides: save.rides, finished: save.farthest >= STATIONS.length,
      back: () => void this.home(), ride: (stop) => void this.ride(run, stop), drink: (to) => { const { scrollTop } = this.screen.firstElementChild!; drink(run, to); persist(); this.line(); this.screen.firstElementChild!.scrollTop = scrollTop; }, give: (to) => { give(run, to); persist(); this.line(); }, settle: (way) => { settle(run, way); save.run = run; persist(); this.line(); }, carryOn: () => { run.aboard = null; persist(); this.line(); },
      quit: save.run && (() => void this.sure('Give up the run?', 'The party goes home, and the next run starts from the first stop.', 'Give up').then((yes) => { if (yes) { this.disembark(); void this.home(); } })),
    }), true);
  }
  /** Ends the ride and writes it in the logbook, unless it never left the platform. */
  private disembark() {
    const run = save.run!;
    save.run = null; delete save.fights.run;
    if (run.cleared || run.at !== null) save.rides = [entry(run, run.day ?? dateOf(new Date())), ...save.rides].slice(0, RIDES_KEPT);
    persist();
  }
  private async ride(run: Run, at: number) {
    const saved = save.fights.run, stop = stops(run)[at]!, scene = SCENES[saved?.plan.scene ?? stop.scene]!;
    run.at = at; save.run = run;
    this.show(null);
    const { foes, goal } = lineup(stop, run.express), twist = saved ? saved.plan.twist ?? null : stop.twist, final = stop.reward.kind === 'end';
    await this.curtain(`${STATIONS[run.cleared]!}${twist ? `. ${TWISTS[twist].name}` : ''}`, final ? 'The end of the line' : scene.name, async () => { await this.load(scene.id, saved?.plan.time ?? stop.time, twist === 'dark'); if (!saved) await this.enter(run.riders.map(rider)); });
    if (final && !saved) {
      await this.meet(foes);
      await this.dialogue.say(MOTORMAN, ['Tickets, please.', 'No? Five stops I’ve carried you, and not one of you asked who was driving.', 'This train has never once gone back empty. Take your seats.']);
    }
    const winner = await (saved ? this.pickUp(saved, 'run') : this.fight(foes, 'run', goal, run.riders, twist));
    if (!winner) { await this.home(); return; }
    const last = STATIONS[run.cleared]!;
    reckon(run, this.tallies);
    const earned = winner === 'party' && clear(run, this.heroes);
    const opened = over(run) && save.farthest < STATIONS.length;
    save.farthest = Math.max(save.farthest, run.cleared);
    const done = winner === 'foe' || over(run);
    if (done) this.disembark(); else persist();
    const { reward } = stop;
    if (!done) { await this.ask('The party stands', (reward.kind === 'boon' ? `${this.outcome} There’s something on the bench worth keeping.` : `${this.outcome} ${REWARDS[reward.kind][2]}`) + (earned ? ' Nobody went down, and that’s worth a Hero Point to anyone with room for one.' : ''), [['on', 'Back aboard']], this.report); this.line(); return; }
    if (final && winner === 'foe') await this.dialogue.say(MOTORMAN, ['Mind the gap.', 'Somebody has to ride back with me. Might as well be you.']);
    if (winner === 'party') {
      for (const c of this.heroes) if (!c.hp) this.stage.units.get(c.id)?.actor.getUp();
      this.stage.units.get('foe-0')?.actor.getUp();
      const star = this.heroes.filter((c) => c.hp > 0).reduce((a, b) => (scoreOf(run, b.id).damage > scoreOf(run, a.id).damage ? b : a));
      await this.dialogue.say(MOTORMAN, ['Well. End of the line, then.', 'Somebody has to drive it back.']);
      this.stage.removeUnit('foe-0');
      await this.dialogue.say(null, [`He’s gone before the echo is. ${star.name} picks the cap up off the platform, turns it over once, and hangs it on the gatepost.`, 'Behind you the train closes its doors by itself and goes home with nobody aboard.', 'A man with a radio is waiting at the gate. He looks at you, and at the cap, and at the stairs behind him, where something has started to knock. “Okay,” he says. “Is one of you the wizard?”']);
    }
    const next = await this.ask(winner === 'party' ? 'End of the line' : `Off the train at ${last}`, winner === 'party' ? `Six stops, and everyone who got on got off. The train goes dark behind you.${opened ? ' The express runs for you now: harder stops, and a find at every one.' : ''}` : `${this.outcome} ${run.cleared} of ${STATIONS.length} stops cleared. The next train is always the last one.`, [['again', 'Ride again'], ['home', 'Main menu']], ledger('The whole ride', run.riders.map((r) => ({ look: r.build.look, name: r.build.name, tally: scoreOf(run, r.build.id), note: r.boons.map((b) => BOONS[b]!.name).join(', ') }))));
    if (next === 'again') this.line(trainOf(run)); else await this.home();
  }

  // ---- story ----

  /** Somebody new sets out. */
  private async begin() {
    if (STORY.some((c) => c.id === save.chapter) && !(await this.sure('Start the story over?', 'You’ll lose your place in it.', 'Start over'))) return;
    const begin = (you: Build) => { this.picks = []; save.chapter = STORY[0]!.id; save.tale = newTale(you); save.trail = { tale: structuredClone(save.tale), luck: [], entries: [] }; delete save.fights.story; persist(); void this.story(); };
    const choose = () => this.show(protagonist(save.roster, {
      back: () => void this.home(), begin,
      make: () => this.show(creator(null, async (made, changed) => {
        if (!made && changed && !(await this.sure('Throw this hero’s changes away?', 'Nothing you changed here has been saved.', 'Discard'))) return;
        if (!made) { choose(); return; }
        save.roster = [...save.roster.filter((x) => x.id !== made.id), made]; persist(); begin(made);
      }), true),
    }), true);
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
      if (ending && !save.endings.includes(ending)) save.endings.push(ending);
      save.chapter = null; persist();
      const next = await this.ask('End of the line', `That was one way it could go. You’ve seen ${save.endings.length} of ${ENDINGS}.`, [['again', 'Be somebody else'], ['home', 'Main menu']]);
      this.quit = null; this.world = null; this.exit.hidden = true;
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
      choose: async (who, line, choices) => { const r = await d.choose(who, line, choices); this.picks = [...this.picks, choices.find((c) => c.id === r.id)!.text].slice(-5); return r; },
    };
  }

  /** Skips what the player has already seen of a chapter they left partway. */
  private pickedUp(chapter: Chapter, d: Director): Director {
    return journaled(this.titled(chapter, d), save.trail.entries, {
      hero: (id) => this.heroes.find((c) => c.id === id) ?? toCreature(this.world!.party().find((b) => b.id === id) ?? this.world!.you),
      spots: () => this.heroes.map((c) => ({ ...c.pos })), wrote: () => { const { entries } = save.trail, e = entries.at(-1)!; if (e.k === 'fight') delete save.fights.story; persist(); const beats = beatsOf(entries), b = beats.at(-1); if (this.table?.host && b?.e === e) this.table.send({ t: 'beat', n: beats.length - 1, ...b, ...(e.k === 'choose' && this.rolled ? { note: this.rolled } : {}) }); },
      restore: ({ id, time, alone, at, foes, crowd }: Staged) => this.curtain(chapter.place, chapter.title, async () => {
        this.world!.hear();
        await d.scene(id, time, alone);
        if (crowd) await d.crowd(crowd);
        at?.forEach((p, i) => { const c = this.heroes[i]; if (c) { c.pos = p; this.stage.place(c.id, p); } });
        if (at) this.stage.lookAtUnit(this.heroes[0]!.id);
        if (foes) await d.meet(foes);
      }),
    });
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
    const exit = () => this.offerExit('Leave story', () => this.quit?.(), h('button', { onclick: () => void over((done) => reckoning(this.world!, done)) }, 'The story so far'));
    const mine: Director = {
      scene: async (id, time, alone) => { await orLeave(this.load(id, time)); const all = this.crew().map(rider); await orLeave(this.enter(alone ? all.slice(0, 1) : all)); this.stage.lookAtUnit(this.heroes[0]!.id); exit(); },
      say: async (who, ...lines) => { await orLeave(this.dialogue.say(who, lines, noted(), this.world!.hear())); },
      choose: async (who, line, choices) => { const picking = this.dialogue.choose(who, line, choices, this.heroes, noted(), this.world!.hear()); this.leaning(); const r = await orLeave(picking); note = this.rolled = r.note; return r.chosen; },
      gather: () => orLeave(this.gather()),
      grow: async () => { let picks: Record<string, string> = {}; await orLeave(over((done) => growth(this.world!, (chosen) => { picks = chosen; done(); }))); return picks; },
      muster: async () => { let who: Mate[] = []; await orLeave(over((done) => muster(this.world!, (chosen) => { who = chosen; done(); }))); return who; },
      roam: async (spots) => {
        for (const id of [...this.figures.keys()]) if (!id.startsWith('extra-') && !spots.some((s) => s.id === id && s.look)) { this.stage.removeUnit(id); this.figures.delete(id); }
        this.walk = new Explore(this.stage, buildGrid(this.scene), this.heroes, [...this.met, ...[...this.figures].filter(([id]) => id.startsWith('extra-')).map(([, pos]) => ({ pos }))]);
        const heard = [noted(), ...this.world!.hear()].flatMap((x) => x ?? []), word = h('ul', { class: 'news word', role: 'status' }, heard.map((x) => h('li', {}, x)));
        if (heard.length) this.screen.append(word);
        this.spots = spots;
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
      fight: async (cast, goal, twist): Promise<Fought> => {
        await this.gather();
        const start = this.heroes.map((c) => c.pos);
        let foes = fit(cast, this.heroes.length, this.world!.tale.level), falls = 0;
        if (this.met.length && !foes.every((f, i) => JSON.stringify(f) === JSON.stringify(this.facing[i]))) await this.meet(foes);
        for (;;) {
          this.exit.hidden = true;
          const saved = save.fights.story, crew = this.crew(), winner = await (saved ? this.pickUp(saved, 'story') : this.fight(foes, 'story', goal, this.heroes.map((c) => ({ ...crew.find((r) => r.build.id === c.id)!, state: this.earned(c) })), twist));
          if (left() || !winner) throw new Left();
          if (winner === 'party') {
            const { e, plan } = this.fought!, dead = e.creatures.filter((c) => !isHero(c) && c.hp <= 0), named = (c: Creature) => { const x = plan.foes[Number(c.id.slice(4))]!; return x.name ?? x.build?.name; };
            await this.recover(); exit();
            return { falls, fallen: dead.flatMap((c) => named(c) ?? []), living: dead.filter((c) => c.traits.includes('humanoid') && !isUndead(c)).length };
          }
          falls++;
          const lighter = eased(foes, goal), next = await this.ask('The party falls', `${this.outcome} Then it’s a little while ago, and you’re on your feet, and nobody else seems to find that strange.`, [['again', 'Try again'], ...(lighter ? [['ease', 'Try with one fewer foe'] as [string, string]] : []), ...(save.settings.challenge === 'easy' ? [] : [['gentle', 'Play on Gentle'] as [string, string]]), ['leave', 'Main menu']], this.report);
          delete save.fights.story; persist();
          if (next === 'leave') throw new Left();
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
      muster: async () => (await waiting(`${table.lead} is choosing who comes along.`, beat('muster'))).e.who,
      fight: async () => {
        const n = nth();
        let seen = 0;
        await this.gather();
        for (;;) {
          this.offerExit('Leave the table', () => this.quit?.());
          const x = await waiting(`${table.lead} is getting ready.`, next<Bout | Beat>(() => { const b = telling.bouts.filter((y) => y.n === n).at(-1); return b && b.f !== seen ? b : telling.beats[n]; }));
          if ('e' in x) { const { e } = await beat('fight', n); await this.recover(); exit(); return { falls: e.falls, fallen: e.fallen, living: e.living }; }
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
      const ending = save.tale?.ending;
      reclaim();
      if (ending && !save.endings.includes(ending)) { save.endings.push(ending); persist(); }
      await this.ask('End of the line', `That was one way it could go. You’ve seen ${save.endings.length} of ${ENDINGS}.`, [['home', 'Main menu']]);
    } catch (e) { if (!(e instanceof Left)) throw e; } finally { reclaim(); }
    this.quit = null; this.world = null; this.exit.hidden = true;
    this.rise();
    await this.home();
  }
}
