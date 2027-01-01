import { RAIL_START, RAIL_END } from '../rules/trolley';
import { trainCrew } from '../story/driving';
import { instantPhoto } from '../render/instant';
import { isCampDetail } from '../world/camp';
import { cloud, unavailable } from './cloud';
import { type Build, toCreature } from '../rules/character';
import { BOONS } from '../rules/boons';
import { storyCrew, storyVictory } from './story-fight';
import { SeededRng } from '../rules/core';
import { type Creature, type Ties, alive, isHero, isUndead } from '../rules/creature';
import { same, type Pt } from '../rules/grid';
import type { Look } from '../rules/look';
import { won, lost } from './outcome';
import type { Goal } from '../rules/encounter';
import { arrange } from '../rules/goals';
import { TWISTS, type Twist } from '../rules/twists';
import { type Cast, fit, introduce, spawnGroup } from '../rules/monster';
import { Sound } from '../audio/sound';
import { Stage } from '../render/stage';
import { recipeFor } from '../story/recipes';
import { willing } from '../story/doors';
import { DEFEAT_CHOICES, isPloverMove, isBagLocation, isBlueMove, isGreenMove, isRoofMove, isSudsMove } from '../story/director';
import type { Chapter, Cut, Director, Fought, Prompt, Speaker, StoryObject } from '../story/director';
import { type Stage as Staged, encounterKey, fightResult, journaled, luckOf } from '../story/journal';
import { type CarriedLetter, type Channel, markEnding } from '../story/letters';
import { HOME_SERVICE } from '../story/home-service';
import { fileCard, type ReturnCard } from '../story/return-post';
import { fromEm } from '../ui/return-post';
import { tagline } from '../ui/sheet';
import { journeyTicket, letters } from '../ui/letters';
import { resumeChapter, STORY } from '../story/story';
import { DOORS } from '../story/finale';
import type { Muster } from '../story/director';
import { KEEPSAKES } from '../story/gifts';
import { World, newTale, MATES, buildOf } from '../story/world';
import { planner } from '../ui/formation';
import { REWARDS, line } from '../ui/line';
import { creator } from '../ui/creator';
import { pack } from '../ui/pack';
import { gear } from '../story/pack';
import { growth, muster, protagonist, reckoning } from '../ui/camp';
import type { Exchange } from '../story/history';
import { credits } from '../ui/credits';
import { Dialogue } from '../ui/dialogue';
import { h } from '../ui/dom';
import { Hud } from '../ui/hud';
import { JOBS, acceptJob, claimPay, jobNote, jobReport } from './jobs';
import { ledger } from '../ui/ledger';
import { party } from '../ui/party';
import { type Formation, automatic, positions } from './formation';
import { type Drill, drillPlan, grade } from './drills';
import { type SandboxScroll, type Setup, sandbox, school } from '../ui/sandbox';
import { settings } from '../ui/settings';
import { title } from '../ui/title';
import { together } from '../ui/together';
import { jot, notebook, offerNotes, write } from '../ui/notes';
import { SCENES, THORNWOOD_STEPS, type Scene, type TimeOfDay, buildGrid, seat } from '../world/scenes';
import { Battle } from './battle';
import { Explore, type Hotspot, occupiedBy } from './explore';
import type { Venue } from './saved';
import { collectRide } from './album';
import type { Setting } from './notes';
import { lend, persist, reclaim, save } from './store';
import { type Beat, type Bout, type Note, type Telling, type Seats, Table, beatsOf, caughtUp, forgetTable, pocketed, sinceLast } from './table';
import { takeFromLocker } from './locker';
import { MOTORMAN, type Ride, reboard, type Rider, type Run, STATIONS, type Train, board, clear, dateOf, entry, finishStop, give, lineup, reckon, rider, scoreOf, departures, tonight, trainOf, answerClaim, platformIndex, resumeLabel } from './run';
import { endOfLine, lastCall, terminus } from './terminus';
import type { Tally } from './tally';
import { invite, PASSENGERS, storyOf } from './passengers';
import { TITLES } from './returnTrips';
import { drink, passageOf, requestFind, settle } from './aboard';
import { FIGHT_RULES } from './fight-rules';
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
  private readonly figures = new Map<string, { at: Pt; look: Look; name?: string }>();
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
  /** The stage is showing the item itself before its owner puts it on. */
  private readonly onDisplay = new Map<string, string>();
  private setup: Setup = { scene: 'metro', time: 'night', foes: ['plague-zombie', 'zombie-shambler', 'giant-rat', 'giant-rat'], goal: 'slay' };
  /** What the player picked lately, for a note to remember. */
  private picks: string[] = [];
  private history: Exchange[] = [];
  /** The table this player is at, when they aren't playing alone. */
  private table: Table | null = null;
  private reading: { telling: Telling; pack?: ReturnType<typeof pack> } | null = null;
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
    const layout = new ResizeObserver(() => {
      if (this.battle) return;
      const r = this.dialogue.root.getBoundingClientRect(), side = r.left > innerWidth / 3;
      const bar = this.exit.getBoundingClientRect();
      const top = r.width && bar.left < (side ? r.left : innerWidth) / 2 + 110 ? bar.bottom : 0;
      this.stage.setInsets({ top, controls: r.width && bar.left < (side ? r.left : innerWidth) ? bar.bottom : 0, left: 0, right: r.width && side ? innerWidth - r.left : 0, bottom: r.width && !side ? innerHeight - r.top : 0 });
    });
    layout.observe(host);
    layout.observe(this.dialogue.root);
    layout.observe(this.exit);
    ui.append(this.hud.root, this.exit, this.company, this.dialogue.root, this.screen, this.veil, h('div', { class: 'over' }, jot(() => this.note())));
    offerNotes();
  }

  // ---- screens ----

  private mail(id?: string, reply?: Channel | 'enclosure' | 'card') {
    const depot = letters(save, () => void this.home(), id, letter => void this.begin(letter), save.chapter ? [] : save.chapters, reply === 'card');
    this.show(depot);
    if (reply === 'card') {
      const target = depot.querySelector<HTMLElement>('.night-mail summary');
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: 'start' });
    } else if (id) {
      const target = depot.querySelector<HTMLElement>(reply === 'enclosure' ? '.enclosure' : reply ? `[data-reply="${reply}"]` : 'article');
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: reply ? 'center' : 'start' });
    }
  }
  async home() {
    this.show(title({ chapter: resumeChapter(save)?.title ?? null, intermission: !save.chapter, endings: save.endings.length, cards: save.returns.length, letters: () => this.mail(), fight: save.fights.sandbox ? SCENES[save.fights.sandbox.plan.scene]!.name : null, resume: () => void this.resumeSandbox(), story: (fresh) => void (fresh ? this.begin() : this.story()), line: save.run ? resumeLabel(save.run) : save.farthest ? `Six stops, one party. Best so far, ${save.farthest}` : 'Six stops, one party, no going back', together: () => this.together(), notes: () => this.notebook(), ride: () => this.line(), sandbox: () => this.sandbox(), party: () => this.party(), settings: () => this.show(settings(this.sound, () => void this.home())), credits: () => this.show(credits(() => void this.home())) }));
    if (this.scene.id !== 'rift' || !this.heroes.length) {
      // Draw the title formation before Continue can advance the story RNG.
      const loading = this.load('rift', 'night');
      await this.enter(save.party.map(toCreature), { loading });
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
    const chapter = resumeChapter(save)?.title;
    if (!host) return 'Your own story is where you left it. Go to the main menu or ask the host for another code.';
    if (!chapter) return 'Open a new table to play again.';
    return `Open a new table to continue ${chapter} from your last saved move, or play on your own from the main menu.`;
  }

  private together(code = '', notice = '') {
    const { table } = this;
    const named = (name: string) => { save.name = name; persist(); };
    this.show(together({
      name: save.name, notice, code, table, chapter: resumeChapter(save)?.title ?? null,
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
      play: () => void (resumeChapter(save) ? this.story() : this.begin()), stop: () => { this.rise(); this.together(); }, back: () => void this.home(),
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
  private rise() {
    this.table?.leave(); this.table = null; this.company.hidden = true;
    // Once the guest leaves, reloading should no longer offer the old invitation.
    const url = new URL(location.href), fragment = new URLSearchParams(url.hash.slice(1));
    if (!url.searchParams.has('join') && !fragment.has('join')) return;
    url.searchParams.delete('join');
    if (fragment.has('join')) {
      fragment.delete('join');
      url.hash = fragment.toString();
    }
    history.replaceState(history.state, '', url);
  }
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
    if (x.t === 'gear' && this.reading && this.reading.telling === this.table?.ledger.now && this.world) {
      const equipped = this.reading.telling.trail.tale?.equipped;
      if (equipped === x.equipped) {
        this.world.tale.equipped = { ...equipped };
        this.dressStory();
        this.dialogue.refreshGear();
        this.reading.pack?.refresh();
      }
    }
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

  /** A question over the scene, optionally leaving a window for the actors. */
  private ask(heading: string, text: string, answers: [string, string][], extra: HTMLElement | null = null, framed = false): Promise<string> {
    return new Promise((resolve) => {
      const view = framed ? h('div', { class: 'cutaway', 'aria-hidden': true }) : null;
      const fit = () => {
        if (!view?.isConnected) return;
        const r = view.getBoundingClientRect();
        this.stage.setInsets({ top: r.top, left: r.left, right: innerWidth - r.right, bottom: innerHeight - r.bottom });
      };
      const resize = view && new ResizeObserver(fit);
      const contents = [h('h2', {}, heading), h('p', {}, text), extra];
      const recap = extra?.classList.contains('scorecard');
      const box = h('dialog', { class: 'modal', 'aria-label': heading }, view,
        h('div', { class: 'panel' }, recap ? h('div', { class: 'recap', role: 'region', 'aria-label': 'Battle report', tabIndex: 0, autofocus: true }, contents) : contents,
          h('div', { class: 'row' }, answers.map(([id, label], i) => h('button', {
            class: i ? '' : 'primary', 'data-answer': id, 'data-back': answers.length === 1 || ['stay', 'home', 'leave'].includes(id),
            onclick: () => {
              resize?.disconnect();
              if (view) this.stage.setInsets({ top: 0, left: 0, right: 0, bottom: 0 });
              box.close(); box.remove(); resolve(id);
            },
          }, label)))));
      box.addEventListener('cancel', (ev) => {
        ev.preventDefault();
        box.querySelector<HTMLButtonElement>('[data-back]')?.click();
      });
      box.append(h('div', { class: 'over' }, jot(() => write(box, this.here()))));
      this.screen.append(box);
      box.showModal();
      if (view) { resize?.observe(view); fit(); }
    });
  }

  // ---- notes ----

  private note(done?: () => void, run?: Run) { write(this.screen.parentElement!, this.here(run), done); }
  private notebook() { this.show(notebook({ begin: (done) => this.note(done), sure: (...x) => this.sure(...x), back: () => void this.home() })); }
  /** Where the player is and what's going on, for a note to remember. */
  private here(run?: Run): Setting {
    if (run) {
      const doing = run.found && !run.aboard?.way ? `Giving out ${BOONS[run.found]!.name}` : run.aboard ? passageOf(run).title : 'Choosing a ticket';
      return { where: `Last Train, ${STATIONS[platformIndex(run)]}`, doing, party: run.riders.map((r) => r.build.name), picks: [], moment: { chapter: null, trail: null, fight: null } };
    }
    const { battle, world } = this, e = battle?.e, chapter = world && STORY.find((c) => c.id === save.chapter), place = this.scene.name;
    const where = chapter ? `${chapter.title}, ${chapter.place}` : battle ? `${this.venue === 'run' ? 'Last Train' : 'Sandbox'}, ${place}` : this.walk ? `Sandbox, ${place}` : 'Outside the story';
    const doing = e ? `Round ${e.round}${e.active ? `, ${e.active.name}’s turn` : ''}. Still up: ${e.creatures.filter(alive).map((c) => `${c.name} ${c.hp}/${c.maxHp}`).join(', ')}` : this.walk ? 'Walking around' : this.dialogue.said;
    return { where, doing, picks: chapter ? [...this.picks] : [], party: world || battle || this.walk ? this.heroes.map((c) => c.name) : [], moment: { chapter: chapter?.id ?? null, trail: chapter ? structuredClone(save.trail) : null, fight: battle ? structuredClone(battle.line.save()) : null } };
  }

  /** Asks before anything that can't be taken back. */
  private async sure(heading: string, text: string, go: string) { return (await this.ask(heading, text, [['stay', 'Never mind'], ['go', go]])) === 'go'; }

  // ---- places and people ----

  private async load(place: string | Scene, time?: TimeOfDay, dark = false) {
    const id = typeof place === 'string' ? place : place.id;
    this.scene = typeof place === 'string' ? SCENES[id]! : place; this.time = time ?? this.scene.times[0]!;
    this.heroes = []; this.met = []; this.figures.clear(); this.fought = null;
    this.onDisplay.clear();
    this.stage.pause(false);
    this.sound.scene(id, this.time); this.sound.mood('calm');
    return this.stage.load(this.scene, this.time, dark);
  }
  private async enter(who: Creature[], { plan, loading, at }: { plan?: Formation; loading?: Promise<boolean>; at?: Pt[] } = {}) {
    const order = plan?.order ?? (at ? who.map(c => c.id) : automatic(who));
    const preferred = plan ? positions(this.scene, plan) : at ?? [];
    const spots = seat(this.scene, 'party', who.map(() => 1), () => this.rng.next(), [], preferred);
    if (!plan && !at) {
      const [foes] = seat(this.scene, 'foes', [1], () => 0.5), gap = (p: Pt) => Math.hypot(p.x - foes!.x, p.y - foes!.y);
      spots.sort((a, b) => gap(a) - gap(b));
    }
    for (const c of who) c.pos = spots[order.indexOf(c.id)]!;
    // A fast Continue can replace the title scene while its models load.
    if (loading && !(await loading)) return;
    this.heroes = who;
    await this.add(who, 'foes');
  }
  private async add(who: Creature[], toward: 'party' | 'foes') {
    const [look] = seat(this.scene, toward, [1], () => 0.5);
    const resting = this.world && (save.chapter === 'other-side' || ['tavern', 'siding', 'studio', 'window', 'carriage', 'birthday', 'market', 'exchange', 'loft', 'kitchen', 'first', 'glass', 'distance', 'tidecourt', 'orchard', 'kiln', 'annuity'].includes(this.scene.id));
    await Promise.all(who.map(async c => {
      const role = this.facing[this.met.indexOf(c)];
      const holding = role?.holding, target = role?.facing ?? look!;
      const unit = await this.stage.addUnit(c, holding ?? (resting && c.side === 'party' ? {} : undefined));
      // Continue can already have cast the same hero in another scene.
      unit?.actor.face((target.x + 0.5) * 2, (target.y + 0.5) * 2, true);
    }));
  }
  /** Everyone gets their Hit Points, spells, and lives back. */
  private async recover(at?: Pt[]) {
    if (this.stage.units.has('extra-pilot')) this.stage.removeUnit('extra-pilot');
    if (this.stage.units.has('extra-brakeman')) this.stage.removeUnit('extra-brakeman');
    // Liberated passengers and defeated guards must not still look like targets.
    this.stage.slicken([], []); this.stage.burn([]); this.stage.wire([]);
    if (!at && this.fought) {
      const { plan, e } = this.fought;
      for (const c of e.creatures) {
        this.stage.hideRing(c.id);
        if (c.side !== 'foe' || !alive(c)) continue;
        const role = plan.foes[Number(c.id.slice(4))];
        if (role?.name || role?.build) continue;
        if (plan.scene === 'crypt' && plan.goal?.kind === 'leader' && isUndead(c)) {
          this.stage.units.get(c.id)?.actor.fall();
        } else this.stage.removeUnit(c.id);
      }
    }
    const spots = at ?? this.heroes.map((c) => c.pos);
    for (const c of this.heroes) this.stage.removeUnit(c.id);
    const crew = storyCrew(this.world!);
    this.heroes = this.heroes.map((c, i) => ({ ...rider(crew.find((r) => r.build.id === c.id)!), pos: spots[i]! }));
    await this.add(this.heroes, 'foes');
  }
  /** Include the people staying at camp, and respect the same limits as
   * the equipment panel even while replaying an old assignment. */
  private dressStory() {
    const w = this.world;
    if (!w) return;
    const assigned = Object.values(w.tale.equipped ?? {});
    for (const build of [w.you, ...w.mates.map(buildOf)]) {
      const { id } = build;
      const { worn, stamps } = assigned.includes(id) ? gear(w.tale, w.grown(build)) : { worn: [], stamps: undefined };
      const finds = [...(w.tale.finds[id] ?? []), ...worn];
      if (w.wearsKnot(id)) finds.push('knots');
      const showing = this.onDisplay.get(id);
      this.stage.dress(id, showing ? finds.filter(find => find !== showing) : finds, stamps);
    }
  }

  /** Brings the people on the map in line with the party. Somebody who was standing there already joins from where they are. */
  private async gather() {
    this.dressStory();
    const now = storyCrew(this.world!).map(rider), here = new Map(this.heroes.map((c) => [c.id, c]));
    for (const c of this.heroes) if (!now.some((x) => x.id === c.id)) this.stage.removeUnit(c.id);
    const spare = seat(this.scene, 'party', now.map(() => 1), () => this.rng.next(), [...this.heroes, ...this.met].flatMap(occupiedBy));
    const fresh = now.filter((c) => !here.has(c.id));
    this.heroes = now.map((c, i) => { const known = here.get(c.id), spot = this.figures.get(c.id)?.at; return known ?? { ...c, pos: spot ?? spare[i]! }; });
    for (const c of fresh) { this.stage.removeUnit(c.id); this.figures.delete(c.id); }
    await this.add(this.heroes.filter((c) => fresh.some((x) => x.id === c.id)), 'foes');
    for (const c of this.heroes) this.stage.hideRing(c.id);
  }

  /** Seats foes on their side of the map. Anyone already standing there stays where they are. */
  private placed(cast: Cast[]): Creature[] {
    const foes = spawnGroup(cast), here = this.met;
    this.met = [];
    const taken = [...this.heroes.map((c) => c.pos), ...[...this.figures.values()].map(f => f.at)];
    for (const side of ['foe', 'party'] as const) {
      const group = foes.filter((f) => f.side === side);
      const assigned = group.map(c => cast[foes.indexOf(c)]!.at);
      seat(this.scene, side === 'foe' ? 'foes' : 'party', group.map((f) => (f.size === 'large' ? 2 : 1)), () => this.rng.next(), taken, { assigned }).forEach((p, i) => {
        const c = group[i]!;
        c.pos = here[foes.indexOf(c)]?.pos ?? p;
        taken.push(...occupiedBy(c));
      });
    }
    return foes;
  }
  private async meet(cast: Cast[]) {
    for (const [id, figure] of this.figures) if (cast.some(c => c.look === figure.look)) {
      this.stage.removeUnit(id); this.figures.delete(id);
    }
    for (const c of this.met) this.stage.removeUnit(c.id);
    this.met = []; this.facing = cast;
    if (!cast.length) return;
    this.met = this.placed(cast);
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
      sets: true, ...FIGHT_RULES, ...(storyKey ? { storyKey } : {}), scene: this.scene.id, time: this.time, seed: Math.floor(this.rng.next() * 2 ** 31), challenge: from === 'run' ? save.run!.challenge : save.settings.challenge,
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
    this.battle = new Battle(this.stage, this.hud, line, save.settings, this.sound, save.taught, keep, seats, from === 'run' ? save.run : null);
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
    const scores = ledger(run ? `${title} · After recovery` : title, this.heroes.map((c, i) => {
      const next = run && rider(run.riders[i]!);
      const gain = next ? next.hp - c.hp : 0;
      const note = next && [`${next.hp} / ${next.maxHp} HP`, gain > 0 && `+${gain} recovered`, next.wounded && `Wounded ${next.wounded}`].filter(Boolean).join(' · ');
      return { look: c.look, name: c.name, tally: this.tallies.get(c.id)!, note };
    }), this.fought!);
    const job = run?.job;
    if (job && run) {
      const note = jobReport(job, run.cleared, this.fought!.e.round);
      if (note) scores.append(h('p', { class: 'album-new' }, h('b', {}, JOBS[job.id].title, ' · '), note));
    }
    return scores;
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

  private async curtain(over: string, line: string, during: () => Promise<unknown>) {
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
    if (!saved.plan.drill && !saved.plan.rehearsal && goal?.kind !== 'trolley') this.setup = { scene, time, foes: foes.map((f) => f.id), goal: goal?.kind ?? 'slay' };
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
      const next = await this.ask(plan.rehearsal ? 'Practice · ' + title : title, this.outcome, [...options, ['setup', 'Change the setup'], ['home', 'Main menu']], this.scorecard());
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
      album: save.album, postcards: save.postcards,
      jobs: {
        accept: id => { if (acceptJob(run, id)) void this.savePlatform(true); },
        collect: to => { if (claimPay(run, to)) void this.savePlatform(true); },
      },
      borrow: loan => { if (takeFromLocker(run, loan)) void this.savePlatform(true); },
      request: id => {
        if (save.run || returning || !requestFind(run, save.album, id)) return;
        save.run = run;
        void this.savePlatform();
      },
      returning, rebook: ride => this.line('any', ride),
      answerClaim: answer => { answerClaim(run, answer); void this.savePlatform(true); },
      invite: (id, prior) => { invite(run, id, prior); save.run = run; void this.savePlatform(); },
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
    const added = run.cleared || run.at !== null ? collectRide(save, entry(run, run.day ?? dateOf(new Date()), retired)) : [];
    persist();
    return added;
  }
  private async ride(run: Run, at: number) {
    const saved = save.fights.run, stop = departures(run)[at]!, scene = SCENES[saved?.plan.scene ?? stop.scene]!;
    run.at = at; save.run = run;
    this.show(null);
    const { foes, goal } = lineup(stop, run.express), twist = saved ? saved.plan.twist ?? null : stop.twist, final = stop.reward.kind === 'end';
    await this.curtain(`${STATIONS[run.cleared]!}${twist ? `. ${TWISTS[twist].name}` : ''}`, final ? 'The end of the line' : scene.name, async () => {
      await this.load(final ? terminus() : scene, saved?.plan.time ?? stop.time, twist === 'dark');
      if (!saved) {
        for (const { build, boons } of run.riders) this.stage.dress(build.id, boons);
        await this.enter(run.riders.map(rider), { plan: run.formation });
      }
    });
    if (stop.doubles && !saved) {
      await this.meet(foes);
      const double = this.met[0]!;
      const shot = this.stage.reflection(run.riders[0]!.build.id, double.id);
      try {
        await this.dialogue.say(null, ['The glass between the two trains slides open. Your reflection stays where it is.', 'It has a ticket too. Torn down the middle.'], undefined, [], shot?.page);
        shot?.speak(double.name);
        await this.dialogue.say(double, ['What did they call you at home? Come closer. I want to hear if it’s the same.'], 'Stand beside your double. Under Skills, Speak your name takes two actions and ends the fight. You can also win by force.');
      } finally {
        shot?.dispose();
      }
    }
    if (final && !saved) {
      await this.meet(foes);
      await lastCall(this.stage, this.dialogue, run, !!stop.cardReady);
    }
    const winner = await (saved ? this.pickUp(saved, 'run') : this.fight(foes, 'run', goal, run.riders, twist));
    if (!winner) { await this.home(); return; }
    const last = STATIONS[run.cleared]!;
    // Save the cleared fight and its reward in one revision.
    delete save.fights.run;
    reckon(run, this.tallies);
    const earned = winner === 'party' && clear(run, this.heroes, this.fought!.e.reunited, { round: this.fought!.e.round, healed: this.fought!.report.healed });
    const { done, opened, star, farthest } = finishStop(run, this.heroes, winner, save.farthest);
    save.farthest = farthest;
    const retired = this.fought!.e.retired;
    const { passenger } = run;
    const firstHome = winner === 'party' && done && passenger && !passenger.previous &&
      !save.postcards.some(p => p.id === passenger.id && !p.previous);
    const added = done ? this.disembark(retired) : [];
    if (!done) persist();
    const { reward } = stop;
    if (!done) {
      const { reunited, creatures } = this.fought!.e;
      const riderId = stop.doubles && (reunited ?? this.heroes.find(alive)?.id);
      const echo = reunited ? creatures.find(c => c.echoOf === reunited) : undefined;
      const shot = riderId ? this.stage.halfTicket(riderId, echo?.id) : undefined;
      const find = stop.doubles ? '' : reward.kind === 'boon' ? ' There’s something on the bench worth keeping.' : ' ' + REWARDS[reward.kind][2];
      const point = earned ? ' Nobody went down, and that’s worth a Hero Point to anyone with room for one.' : '';
      try {
        await this.ask('The party stands', this.outcome + find + point + (stop.signer ? ' ' + stop.signer.line : ''), [['on', 'Back aboard']], this.scorecard(run), !!shot);
      } finally {
        shot?.dispose();
      }
      this.line();
      return;
    }
    if (final && winner === 'foe') {
      for (const id of this.stage.units.keys()) this.stage.hideRing(id);
      this.stage.converse('foe-0', run.riders[0]!.build.id, MOTORMAN.name);
      const shot = this.stage.driverShot('tickets');
      try {
        await this.dialogue.say(MOTORMAN, ['Mind the gap.', 'Somebody has to ride back with me. Might as well be you.'], undefined, [], shot?.page);
      } finally {
        shot?.dispose();
        this.stage.clearSpeaker();
      }
    }
    if (winner === 'party') await endOfLine(this.stage, this.dialogue, this.sound, run, this.heroes, retired, star);
    const victory = winner === 'party';
    const heading = victory ? 'End of the line' : `Off the train at ${last}`;
    const note = victory
      ? (retired ? 'Six stops. Everyone got off, including the driver.' : 'Six stops, and everyone who got on got off. The train goes dark behind you.') + (opened ? ' The express runs for you now: harder stops, and a find at every one.' : '')
      : `${this.outcome} ${run.cleared} of ${STATIONS.length} stops cleared. ${run.passenger ? storyOf(run.passenger).parting : 'The next train is always the last one.'}`;
    const options: [string, string][] = [['again', 'Ride again']];
    if (!victory) options.push(['practice', 'Practice this stop in Sandbox']);
    options.push(['home', 'Main menu']);
    const scores = ledger('The whole ride', run.riders.map(r => ({ look: r.build.look, name: r.build.name, tally: scoreOf(run, r.build.id), note: r.boons.map(b => BOONS[b]!.name).join(', ') })), this.fought!);
    if (run.job) scores.append(h('p', { class: 'album-new' }, jobNote(run.job, victory)));
    if (firstHome) scores.append(h('p', { class: 'album-new' },
      h('b', {}, 'New story · ', TITLES[passenger.id]), ' with ', PASSENGERS[passenger.id].name,
      '. Choose a travelling companion on Any train or Express.'));
    if (added.length) scores.append(h('p', { class: 'album-new' }, h('b', {}, 'New in Lost Property'), ' · ', added.map(id => BOONS[id]!.name).join(', ')));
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
    const begin = (you: Build) => { save.chapters = []; save.chapter = STORY[0]!.id; save.tale = newTale(you, letter); save.trail = { tale: structuredClone(save.tale), luck: [], entries: [] }; delete save.fights.story; persist(); void this.story(); };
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
      const from = resumeChapter(save);
      if (!from) throw new Left();
      for (let i = STORY.indexOf(from); i < STORY.length; i++) {
        const chapter = STORY[i]!;
        if (save.chapter !== chapter.id) {
          save.chapter = chapter.id; save.trail = { tale: structuredClone(save.tale), luck: luckOf(save.trail.entries, save.trail.luck), entries: [] }; persist();
        }
        save.tale = structuredClone(save.trail.tale);
        this.world = new World(save.tale!);
        this.table?.send({ t: 'tale', chapter: chapter.id, trail: save.trail });
        await chapter.play(this.pickedUp(chapter, d), this.world);
        save.chapters.push({ id: chapter.id, history: this.history });
        if (chapter === DOORS) {
          const delivery = markEnding(save, save.tale!);
          save.chapter = null;
          await persist();
          const enclosed = delivery?.enclosure && !delivery.first;
          const choices: [string, string][] = [['mail', enclosed ? 'Read the enclosure' : delivery && delivery.to !== delivery.passenger ? 'Read original letter' : 'Read your letter']];
          if (delivery?.reply) choices.push(['reply', 'Read your reply']);
          choices.push(['continue', 'Continue to Act II'], ['again', 'Be somebody else'], ['home', 'Main menu']);
          const next = await this.ask('End of the line', 'Act I is complete. You can return to this party from the main menu.', choices,
            delivery ? journeyTicket(delivery, save.endings.length) : null);
          if (next === 'continue') continue;
          this.table?.send({ t: 'tale', chapter: null, trail: save.trail });
          this.quit = null; this.world = null; this.exit.hidden = true;
          if (next === 'mail') { this.mail(delivery?.id, enclosed ? 'enclosure' : undefined); return; }
          if (next === 'reply' && delivery?.reply) { this.mail(delivery.reply.id, delivery.reply.channel); return; }
          await this.home();
          if (next === 'again') await this.begin();
          return;
        }
      }
      this.table?.send({ t: 'tale', chapter: null, trail: save.trail });
      this.world!.flag('network-complete');
      const card = fileCard(save, this.world!.tale);
      save.chapter = null;
      await persist();
      const more = await this.lastPost(card);
      if (more && card) {
        this.world = null;
        this.mail(card.end, 'card');
        return;
      }
    } catch (e) { if (!(e instanceof Left)) throw e; }
    this.quit = null; this.world = null;
    this.exit.hidden = true;
    await this.home();
  }

  private async lastPost(card?: ReturnCard) {
    this.quit = null; this.exit.hidden = true;
    const { level, you } = this.world!.tale;
    const line = 'Level ' + level + ' · ' + tagline(you) + (card ? '\nFiled in Dead Letters' : '');
    const choice = await this.ask('Journey complete', line, card ? [['post', 'Read the back'], ['home', 'Main menu']] : [['home', 'Main menu']],
      card ? fromEm(card) : null);
    return choice === 'post';
  }

  private storyObject(item: StoryObject, visible: boolean, animate = true) {
    const w = this.world!;
    if (isCampDetail(item)) this.stage.campDetail(item, visible, w.you.name);
    else if (visible && item === 'town-hall') this.stage.hearing(w.has('shift-laundry'), w.has('shift-exchange'));
    else if (visible && (item === 'board-lesson' || item === 'board-relief')) this.stage.boardTrain(trainCrew(w, item === 'board-lesson'));
    else if (item === 'bread-pan' || item === 'supper-pot') this.stage.cook(item, visible, recipeFor(w.tale)?.id);
    else if (item.startsWith('stamp-press:')) {
      const id = item.slice('stamp-press:'.length);
      this.stage.stampPress(id, visible, w.tale.pack?.find(f => f.id === id)?.stamp, animate);
    } else if (item === 'milo-paw' || item === 'milo-portrait' || item === 'milo-signed') {
      this.stage.miloReward(item === 'milo-paw' ? 'paw' : item === 'milo-signed' ? 'signed' : 'portrait', visible, w.you, animate);
    } else if (item === 'thornwood-spoils' || item === 'fare-spoils') {
      const source = item === 'thornwood-spoils' ? 'Thornwood chest' : 'Crypt chest';
      const parcel = w.tale.pack?.find(f => f.source === source);
      if (item === 'thornwood-spoils') {
        if (visible) this.onDisplay.set(w.you.id, 'boots');
        else this.onDisplay.delete(w.you.id);
        this.dressStory();
      }
      this.stage.showTreasure(visible, parcel && BOONS[parcel.id]?.name, animate, parcel?.stamp);
    } else if (item === 'hold-doors') this.stage.brace([w.you.id, ...willing(w).map(person => person.id)]);
    else if (visible && isPloverMove(item)) void this.stage.ploverMove(item, animate);
    else if (visible && item === 'market-lift') void this.stage.liftMarketTrain(animate);
    else if (isBagLocation(item)) void this.stage.schoolBag(item, visible, animate);
    else if (visible && isRoofMove(item)) void this.stage.roofMove(item, animate);
    else if (visible && (item === 'call-lamps' || item === 'call-receiver')) void this.stage.switchboard(item, animate);
    else if (visible && isSudsMove(item)) void this.stage.laundryMove(item, animate);
    else if (visible && isBlueMove(item)) void this.stage.courtMove(item, animate);
    else if (visible && isGreenMove(item)) void this.stage.orchardMove(item, animate);
    else this.stage.showObject(item, visible, w.you.id, animate);
  }

  /** Each chapter's first scene arrives under its title. */
  private titled(chapter: Chapter, d: Director): Director {
    return {
      ...d, scene: (id, time, arrival) => this.curtain(chapter.place, chapter.title, () => d.scene(id, time, arrival)),
    };
  }

  /** Skips what the player has already seen of a chapter they left partway. */
  private pickedUp(chapter: Chapter, d: Director): Director {
    this.picks = [];
    this.history = [];
    const replay = journaled(this.titled(chapter, d), save.trail.entries, {
      hero: (id) => this.heroes.find((c) => c.id === id) ?? toCreature(this.world!.party().find((b) => b.id === id) ?? this.world!.you),
      read: () => this.world!.notices(),
      invalidated: () => { delete save.fights.story; persist(); },
      spots: () => this.heroes.map(c => ({ ...c.pos })),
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
      restore: ({ id, time, arrival, at, foes, crowd, opened, spots, exitOpen, signals, ferry, departures, moved, objects }: Staged) => this.curtain(chapter.place, chapter.title, async () => {
        await d.scene(id, time, arrival);
        for (const p of opened ?? []) await this.stage.lid(p, true, false);
        if (exitOpen) await this.stage.openExit(false);
        if (ferry != null) await this.stage.ferry(ferry, false);
        if (signals) this.stage.showSignals(signals);
        if (departures) this.stage.departures(...departures);
        at?.forEach((p, i) => { const c = this.heroes[i]; if (c) { c.pos = p; this.stage.place(c.id, p); } });
        for (const [who, pos] of moved ?? []) {
          const hero = this.heroes.find(c => c.id === who);
          if (hero) { hero.pos = pos; this.stage.place(who, pos); }
        }
        for (const s of spots ?? []) {
          if (!s.look || this.heroes.some(c => c.id === s.id)) continue;
          await this.stage.addFigure(s.id, s.look, s.at, s.facing ?? this.heroes[0]!.pos);
          this.figures.set(s.id, { at: s.at, look: s.look });
        }
        if (crowd) await d.crowd(crowd);
        for (const [who, pos] of moved ?? []) {
          const visitor = this.figures.get(who);
          if (visitor) { visitor.at = pos; this.stage.place(who, pos); }
        }
        if (at) {
          this.stage.markLeader(this.heroes);
          this.stage.lookAtUnit(this.heroes[0]!.id);
        }
        if (foes) await d.meet(foes);
        // Some props are worn by a cast member who must already be on stage.
        for (const [item, visible] of objects ?? []) {
          if (item === 'train-doors' || item === 'rescue-door') await this.stage.trainDoors(visible, false, item === 'rescue-door' ? 'rescue' : 'train');
          else this.storyObject(item, visible, false);
        }
      }),
    });
    // Observe both replayed and live choices. Only the journal advances the story.
    return {
      ...replay,
      choose: async (who, line, choices) => {
        const r = await replay.choose(who, line, choices);
        const chosen = choices.find(c => c.id === r.id)!.text;
        this.picks = [...this.picks, chosen].slice(-5);
        const check = r.by ? r.by.name + (r.passed ? ' succeeded.' : ' failed.') : undefined;
        this.history.push({ speaker: who?.name, lines: [line], chosen, check });
        return r;
      },
      say: async (who, ...lines) => {
        await replay.say(who, ...lines);
        this.history.push({ speaker: who?.name, lines });
      },
    };
  }

  private director(leaving: Promise<never>, left: () => boolean, following: { table: Table; telling: Telling } | null = null): Director {
    const orLeave = <T>(p: Promise<T>) => Promise.race([p, leaving]);
    let note: string | undefined;
    const noted = () => { const n = note; note = undefined; return n; };
    const over = (box: (done: () => void) => HTMLElement) => new Promise<void>((done) => { const el = box(() => { el.remove(); done(); }); this.screen.append(el); });
    const recap = (done: () => void) => {
      const chapter = STORY.find(c => c.id === save.chapter);
      const last = this.history.at(-1);
      const reply = last && !last.chosen && last.lines.at(-1);
      return reckoning(this.world!, done, {
        scene: this.scene, chapter: chapter?.title, lead: chapter?.lead?.(this.world!, this.scene.id, !!this.walk),
        choice: this.picks.at(-1), reply: this.dialogue.current ?? (reply ? { speaker: last.speaker, line: reply } : undefined),
        past: save.chapters,
        history: this.dialogue.earlier ? [...this.history, this.dialogue.earlier] : this.history,
      }, jot(() => this.note()));
    };
    const assign = () => {
      this.dressStory();
      this.dialogue.refreshGear();
      // Only the assignment travels back to the chapter start, never the finds earned later.
      const equipped = { ...this.world!.tale.equipped };
      if (save.trail.tale) save.trail.tale.equipped = equipped;
      if (this.table?.host && save.chapter) this.table.send({ t: 'gear', chapter: save.chapter, equipped });
      void persist();
    };
    const inventory = (done: () => void) => {
      const reading = this.reading;
      const view = pack(this.world!, () => { if (reading) delete reading.pack; done(); }, following ? null : assign, jot(() => this.note()));
      if (reading) reading.pack = view;
      return view.root;
    };
    this.dialogue.viewFind = (id, source) => {
      const closed = over(inventory);
      const button = this.screen.querySelector<HTMLButtonElement>(`.pack [data-inspect="${id}"]`);
      button?.scrollIntoView({ block: 'center' });
      button?.focus({ preventScroll: true });
      void closed.then(() => source.focus({ preventScroll: true }));
    };
    const exit = () => this.offerExit('Leave story', () => this.quit?.(),
      h('button', { onclick: () => void over(recap) }, 'The story so far'),
      h('button', { class: 'open-pack', title: 'Inventory and character sheets', onclick: () => void over(inventory) }, 'Pack'));
    const findSpeaker = (who: Speaker) => {
      // A player can choose any name, including the name of the person addressing them.
      const player = this.world!.you.id;
      return this.heroes.find(c => c.id !== player && c.name === who.name)?.id
        ?? this.met.find(c => c.name === who.name)?.id
        ?? MATES.find(id => this.figures.has(id) && buildOf(id).name === who.name)
        ?? [...this.figures].find(([id, f]) => id !== player && (f.name === who.name || f.look === who.look))?.[0]
        ?? this.fought?.e.creatures.find(c => !isHero(c) && alive(c) && c.name === who.name)?.id;
    };
    const focusSpeaker = (who: (Prompt & { to?: Speaker }) | null) => {
      this.stage.clearSpeaker();
      if (!who) return;
      const id = findSpeaker(who);
      const listener = who.to && findSpeaker(who.to);
      if (id) this.stage.converse(id, listener ?? this.heroes[0]?.id ?? id, who.name, who.addressParty);
    };
    const stageChoice = (who: Prompt | null) => {
      focusSpeaker(who);
      const act = who?.acting && this.stage.perform(who.acting, this.world!.you.id);
      return () => {
        act?.dispose();
        this.stage.clearSpeaker();
      };
    };
    let nextCut: Cut | undefined;
    const mine: Director = {
      scene: async (id, time, arrival = 'party') => {
        await orLeave(this.load(id, time));
        this.dressStory();
        if (id === 'siding') this.stage.addressTrunk(this.world!.you.name);
        if (arrival !== 'none') {
          const all = storyCrew(this.world!).map(rider);
          const landing = typeof arrival === 'object' ? { at: arrival.marks }
            : arrival === 'solo' && this.scene.solo ? { at: [this.scene.solo] } : {};
          await orLeave(this.enter(arrival === 'solo' ? all.slice(0, 1) : all, landing));
          this.stage.lookAtUnit(this.heroes[0]!.id);
        }
        exit();
      },
      say: async (who, ...lines) => {
        focusSpeaker(who);
        const cut = nextCut;
        nextCut = undefined;
        const street = cut && 'shots' in cut ? await orLeave(this.stage.prepareStreet(this.world!.you)) : undefined;
        // The story grants the whole party's gifts together. Reveal them
        // on the bodies only once each pair has had their turn on camera.
        const morning = cut && 'keepsakes' in cut ? cut : undefined;
        if (morning) for (const m of morning.pending) this.onDisplay.set(m, KEEPSAKES[m]);
        this.dressStory();
        const gifts = morning && this.stage.presentKeepsakes(morning.keepsakes);
        const shot = cut && 'photograph' in cut ? { print: await orLeave(instantPhoto(cut.photograph, cut.location)) }
          : cut && 'acting' in cut ? cut.acting : who?.acting;
        const act = shot && this.stage.perform(shot, this.world!.you.id);
        let insert: { dispose(): void } | undefined;
        try {
          await orLeave(this.dialogue.say(who, lines, noted(), this.world!.notices(), line => {
            act?.page?.(line);
            if (!cut || 'keepsakes' in cut || 'acting' in cut || 'photograph' in cut) return;
            if ('shots' in cut) { street?.show(cut.shots[line - 1] ?? null); return; }
            // A one-page memory shares the narration’s save point.
            insert?.dispose();
            insert = cut.insert?.line === line ? this.stage.perform(cut.insert.shot, this.world!.you.id) : undefined;
            if (line !== cut.line) return;
            this.stage.survey(cut.at, cut.wide);
            if (cut.reveal) this.storyObject(cut.reveal, true);
          }));
        } finally {
          insert?.dispose();
          street?.dispose();
          act?.dispose();
          if (morning && gifts) {
            gifts.dispose();
            for (const m of morning.keepsakes) this.onDisplay.delete(m);
            this.dressStory();
          }
          this.stage.clearSpeaker();
        }
      },
      choose: async (who, line, choices) => {
        const end = stageChoice(who);
        try {
          const picking = this.dialogue.choose(who, line, choices, this.heroes, noted(), this.world!.notices());
          this.leaning();
          const r = await orLeave(picking);
          note = this.rolled = r.note;
          return r.chosen;
        } finally { end(); }
      },
      gather: () => orLeave(this.gather()),
      grow: async () => { let picks: Record<string, string> = {}; await orLeave(over((done) => growth(this.world!, (chosen) => { picks = chosen; done(); }))); return picks; },
      muster: async () => { let selection: Muster = { who: [] }; await orLeave(over((done) => muster(this.world!, (chosen) => { selection = chosen; done(); }))); return selection; },
      roam: async (spots) => {
        this.dressStory();
        spots = spots.map(s => {
          if (!s.actor) return s;
          const c = this.met.find(c => c.id === s.actor);
          const at = c?.pos ?? this.figures.get(s.actor)?.at;
          if (!at) return s;
          if (c?.size === 'large' && !s.footprint) return { ...s, at, footprint: occupiedBy(c) };
          return { ...s, at };
        });
        for (const id of [...this.figures.keys()]) if (!id.startsWith('extra-') && !spots.some((s) => s.id === id && s.look)) { this.stage.removeUnit(id); this.figures.delete(id); }
        this.walk = new Explore(this.stage, buildGrid(this.scene), this.heroes, [...this.met, ...[...this.figures].filter(([id]) => id.startsWith('extra-')).map(([, f]) => ({ pos: f.at }))]);
        const heard = [noted(), ...this.world!.hear()].flatMap((x) => x ?? []), word = h('ul', { class: 'news word', role: 'status' }, heard.map((x) => h('li', {}, x)));
        if (heard.length) this.screen.append(word);
        this.spots = spots;
        if (this.table) this.seated();
        const walking = this.walk.roam(spots);
        for (const s of spots) if (s.look) this.figures.set(s.id, { at: s.at, look: s.look });
        const id = await orLeave(walking);
        word.remove();
        this.walk = null;
        if (id === null) throw new Left();
        return id;
      },
      regroup: async marks => {
        const others = [...this.met, ...[...this.figures.values()].map(f => ({ pos: f.at }))];
        await orLeave(new Explore(this.stage, buildGrid(this.scene), this.heroes, others).regroup(marks));
      },
      walk: async (who, through) => {
        const hero = this.heroes.find(c => c.id === who);
        const visitor = this.figures.get(who);
        const lead = hero ?? (visitor && { id: who, pos: visitor.at });
        if (!lead) return;
        const others = [...this.met, ...[...this.figures.values()].filter(f => f !== visitor).map(f => ({ pos: f.at }))];
        const walkers = [lead, ...this.heroes.filter(c => c !== lead)];
        await orLeave(new Explore(this.stage, buildGrid(this.scene), walkers, others).follow(through, !!hero));
        if (visitor) visitor.at = lead.pos;
      },
      circleFire: async (first, second) => {
        const a = this.figures.get(first), b = this.figures.get(second);
        if (!a || !b) return;
        await orLeave(this.stage.passEachOther(first, second, true));
        [a.at, b.at] = [b.at, a.at];
      },
      showObject: async (item, visible, animate = true) => {
        if (animate && ((item === 'creek-crossing' && visible) || (item === 'vreka-tree' && !visible))) {
          await orLeave(this.stage.crossCreek(item === 'vreka-tree', true));
        } else if (animate && item === 'wolves-fed' && visible) {
          await orLeave(this.stage.feedPack(true));
        } else if (animate && item === 'portcullis' && visible) {
          await orLeave(this.stage.lowerGate(true));
        } else if (animate && visible && (item === 'stone-out' || item === 'stone-back')) {
          await orLeave(this.stage.skipStone(this.world!.you.id, item === 'stone-back', true));
        } else if (animate && item === 'toll-door') {
          await orLeave(this.stage.moveTollDoor(visible));
        } else if (animate && item === 'lock-closed') {
          this.sound.play('doors');
          await orLeave(this.stage.sealGate(visible, true));
        } else if (animate && item === 'first-open') {
          this.sound.play('doors');
          await orLeave(this.stage.openSix(visible, true));
        } else if (animate && visible && item === 'bells-through') {
          await orLeave(this.stage.throughNumberSix());
        } else if (animate && visible && isPloverMove(item)) {
          if (item === 'street-stop') this.sound.play('block');
          if (item === 'street-air') this.sound.play('doors');
          await orLeave(this.stage.ploverMove(item, true));
        } else if (animate && visible && item === 'market-lift') {
          this.sound.play('arrive');
          await orLeave(this.stage.liftMarketTrain(true));
        } else if (animate && isBagLocation(item)) {
          await orLeave(this.stage.schoolBag(item, visible, true));
        } else if (animate && visible && isRoofMove(item)) {
          if (item === 'roof-mild' || item === 'roof-hot') this.sound.play(item === 'roof-hot' ? 'three-bells' : 'bell');
          await orLeave(this.stage.roofMove(item, true));
        } else if (animate && visible && item === 'flowers-open') {
          await orLeave(this.stage.openFlowers(true));
        } else if (animate && visible && (item === 'call-lamps' || item === 'call-receiver')) {
          await orLeave(this.stage.switchboard(item, true));
        } else if (animate && visible && isSudsMove(item)) {
          if (item === 'eighth-train') this.sound.play('arrive');
          if (item === 'washer-quiet') this.sound.play('doors');
          await orLeave(this.stage.laundryMove(item, true));
        } else if (animate && visible && isBlueMove(item)) {
          await orLeave(this.stage.courtMove(item, true));
        } else if (animate && visible && isGreenMove(item)) {
          await orLeave(this.stage.orchardMove(item, true));
        } else if (animate && visible && item === 'motion-carried') {
          await orLeave(this.stage.carryVote(true));
        } else if (animate && visible && item.startsWith('quoit-')) {
          await orLeave(this.stage.pitchRing(item, true));
        } else if (animate && item === 'school-minute') {
          this.sound.play('watch');
          await orLeave(this.stage.firstMinute(visible, true));
        } else if (animate && item === 'zero-clear') {
          await orLeave(this.stage.lineClear(visible, true));
        } else if (animate && visible && (item === 'pit-bridge' || item === 'cross-pit')) {
          if (item === 'pit-bridge') this.sound.play('doors');
          await orLeave(this.stage.crossPit(item, true));
        } else if (animate && item === 'tram-stopped') {
          this.sound.play('doors');
          await orLeave(this.stage.stopTram(visible));
        } else if (animate && item === 'roof-brakes') {
          this.sound.play('block');
          await orLeave(this.stage.setBrakes(visible ? 4 : 0, true));
        } else if (animate && item === 'roof-passengers') {
          this.sound.play(visible ? 'arrive' : 'doors');
          await orLeave(this.stage.highTrain(visible, true));
        } else if (animate && item === 'roof-crossed') {
          this.sound.play('doors');
          await orLeave(this.stage.rollTrolley(visible ? RAIL_END : RAIL_START.x, true));
        } else if (animate && item === 'mill-open') {
          this.sound.play('doors');
          await orLeave(this.stage.millGate(visible, true));
        } else if (animate && item === 'school-run') {
          await orLeave(this.stage.schoolRun(visible, true));
        } else if (animate && item === 'distance-mic' && visible) {
          await orLeave(this.stage.raiseMicrophone());
        } else if (animate && item === 'train-cars') {
          await orLeave(this.stage.moveTrain(visible));
        } else if (item === 'train-doors' || item === 'rescue-door') {
          this.sound.play('doors');
          await orLeave(this.stage.trainDoors(visible, animate, item === 'rescue-door' ? 'rescue' : 'train'));
        } else if (item === 'car-power' && !visible) await orLeave(this.stage.blackout(animate));
        else this.storyObject(item, visible, animate);
      },
      lid: (at, open) => orLeave(this.stage.lid(at, open, true)),
      openExit: async () => {
        if (this.scene.id === 'ruin') {
          const walk = new Explore(this.stage, buildGrid(this.scene), this.heroes, this.met);
          await orLeave(walk.clearPath(THORNWOOD_STEPS));
        }
        await orLeave(this.stage.openExit(true));
      },
      cue: async sound => {
        if (sound === 'bell') this.stage.ringBell();
        if (sound === 'knock') this.stage.knock();
        if (sound === 'answer') this.sound.answerChime();
        else this.sound.play(sound);
      },
      ferry: count => orLeave(this.stage.ferry(count)),
      signals: async lamps => this.stage.showSignals(lamps),
      departures: async (name, stops) => this.stage.departures(name, stops),
      crowd: async (people) => {
        for (const id of [...this.figures.keys()]) if (id.startsWith('extra-')) {
          this.stage.removeUnit(id); this.figures.delete(id);
        }
        const grid = buildGrid(this.scene);
        const occupied = [...this.heroes, ...this.met].flatMap(occupiedBy);
        for (const [i, person] of people.entries()) {
          const { id: actor, name, look, at, facing, lift } = person;
          const id = actor ?? `extra-${i}`;
          if (this.heroes.some(c => c.id === id)) continue;
          if ([...this.figures.values()].some(f => f.look === look)) continue;
          if (name && !this.met.length) {
            const prior = this.fought?.e.creatures.find(c => !isHero(c) && c.name === name);
            if (prior) this.stage.removeUnit(prior.id);
          }
          const free = (p: Pt) => grid.open(p) && !occupied.some(q => same(p, q))
            && ![...this.figures].some(([other, f]) => other !== id && f.at.x === p.x && f.at.y === p.y);
          const onBench = person.seated && person.seated !== 'curb' && this.scene.props.some(p => p.prop === 'bench' && same(p, at));
          const spot = lift || onBench || free(at) ? at : (actor || name) && grid.cells.map((_, n) => ({ x: n % grid.w, y: Math.floor(n / grid.w) }))
            .filter(free).sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y))[0];
          if (!spot) continue;
          await orLeave(this.stage.addFigure(id, look, spot, facing, person));
          this.figures.set(id, { at: spot, look, ...(name && { name }) });
        }
      },
      look: async (at, wide, cut) => { nextCut = cut; this.stage.survey(at, wide); },
      meet: async (cast) => { await orLeave(this.meet(introduce(cast, this.heroes.length, this.world!.tale.level))); },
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
          // The player may have changed equipment since the party entered the scene.
          const saved = save.fights.story;
          const winner = saved ? await this.pickUp(saved, 'story') : await this.fight(foes, 'story', goal,
            storyCrew(this.world!, luckOf(save.trail.entries, save.trail.luck)), twist, storyKey);
          if (left() || !winner) throw new Left();
          if (winner === 'party') {
            const result = storyVictory(this.world!, this.fought!, save.chapter, falls, defeat);
            await this.recover(); exit();
            return result;
          }
          falls++;
          const choice = defeat && DEFEAT_CHOICES[defeat];
          const again = choice?.text ?? 'Then it’s a little while ago, and you’re on your feet, and nobody else seems to find that strange.';
          const lighter = eased(foes, goal), answers: [string, string][] = [['again', 'Try again']];
          if (choice) answers.push(['yield', choice.button]);
          if (this.world!.tale.pack?.length) answers.push(['gear', 'Change gear']);
          if (lighter) answers.push(['ease', 'Try with one fewer foe']);
          if (save.settings.challenge !== 'easy') answers.push(['gentle', 'Play on Gentle']);
          answers.push(['leave', 'Main menu']);
          const report = this.scorecard();
          let next: string;
          do {
            next = await this.ask('The party falls', `${this.outcome} ${again}`, answers, report);
            if (next === 'gear') await orLeave(over(inventory));
          } while (next === 'gear');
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
        const end = stageChoice(who);
        try {
          this.dialogue.follow(who, line, choices, this.heroes, noted(), this.world!.notices(), table.lead, lean);
          this.leaning();
          const { e, note: roll } = await beat('choose');
          await orLeave(this.dialogue.settle(e.id));
          note = roll;
          return { id: e.id, ...(e.passed === undefined ? {} : { passed: e.passed, by: this.heroes.find((c) => c.id === e.by)! }) };
        } finally { end(); }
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
    let delivery: ReturnType<typeof markEnding>;
    let card: ReturnCard | undefined;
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
        // A host can leave and start a different story without closing the table.
        const previous = STORY.findIndex(c => c.id === save.chapters.at(-1)?.id);
        if (last?.trail.tale?.you.id !== trail.tale?.you.id || previous >= STORY.indexOf(chapter)) save.chapters = [];
        save.trail = structuredClone({ ...trail, entries: fresh ? caughtUp(telling) : trail.entries });
        save.chapter = chapter.id; save.tale = structuredClone(trail.tale);
        this.world = new World(save.tale!);
        last = telling; fresh = false;
        this.reading = { telling };
        try {
          await chapter.play(this.pickedUp(chapter, this.director(leaving, () => left, { table, telling })), this.world);
          save.chapters.push({ id: chapter.id, history: this.history });
          if (chapter === DOORS) {
            // A guest can leave at intermission. Their own campaign stays in storage.
            delivery = markEnding(save, this.world.tale);
            if (delivery) await persist();
          } else if (chapter === HOME_SERVICE) {
            card = fileCard(save, this.world.tale);
            if (card) await persist();
          }
        } catch (e) { if (!(e instanceof Left) || left) throw e; fresh = true; }
        finally { this.reading = null; }
      }
      reclaim();
      if (card) {
        const more = await this.lastPost(card);
        this.world = null;
        this.rise();
        if (more) this.mail(card.end, 'card');
        else await this.home();
        return;
      }
      await this.ask('End of the line', delivery ? 'Your copy is in Dead Letters on the main menu.' : 'The journey is over.',
        [['home', 'Main menu']], delivery ? journeyTicket(delivery, save.endings.length) : null);
    } catch (e) { if (!(e instanceof Left)) throw e; } finally { reclaim(); }
    this.quit = null; this.world = null; this.exit.hidden = true;
    this.rise();
    await this.home();
  }
}
