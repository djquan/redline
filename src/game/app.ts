import { type Build, toCreature } from '../rules/character';
import { BOONS } from '../rules/boons';
import type { Carried } from '../rules/carry';
import { SeededRng } from '../rules/core';
import type { Creature } from '../rules/creature';
import type { Pt } from '../rules/grid';
import type { Goal } from '../rules/encounter';
import { arrange } from '../rules/goals';
import { type Cast, spawnGroup } from '../rules/monster';
import { Sound } from '../audio/sound';
import { Stage } from '../render/stage';
import type { Chapter, Director, Foes } from '../story/director';
import { journaled, luckOf } from '../story/journal';
import { OPENING } from '../story/opening';
import { line } from '../ui/line';
import { creator } from '../ui/creator';
import { credits } from '../ui/credits';
import { Dialogue } from '../ui/dialogue';
import { h } from '../ui/dom';
import { Hud } from '../ui/hud';
import { ledger } from '../ui/ledger';
import { party } from '../ui/party';
import { type Setup, sandbox } from '../ui/sandbox';
import { settings } from '../ui/settings';
import { title } from '../ui/title';
import { SCENES, type Scene, type TimeOfDay, buildGrid, seat } from '../world/scenes';
import { Battle } from './battle';
import { Explore } from './explore';
import { RIDES_KEPT, type Venue, persist, save } from './store';
import { type Rider, type Run, STATIONS, board, clear, dateOf, entry, give, over, reckon, rider, scoreOf, stops, tonight } from './run';
import type { Tally } from './tally';
import { type FightPlan, type SavedFight, Timeline } from './timeline';

class Left extends Error {}
const punctual = (x: string | Cast) => typeof x === 'string' || (x.round ?? 1) <= 1;

/** The same fight without its last ordinary foe. Null when there is nobody to spare. */
function eased(foes: Foes, goal?: Goal): Foes | null {
  const spare = foes.length - 1;
  return spare < 1 || (goal?.kind === 'leader' && goal.id === `foe-${spare}`) ? null : foes.slice(0, -1);
}

/** Owns the stage and decides which screen, scene, or fight is showing. */
export class App {
  readonly stage: Stage;
  readonly sound = new Sound(save.settings.volume, save.settings.music);
  battle: Battle | null = null;
  heroes: Creature[] = [];
  private readonly rng: SeededRng;
  private readonly hud = new Hud(() => void this.askToLeave());
  private readonly dialogue: Dialogue;
  private readonly screen = h('div', { class: 'screens' });
  private readonly veil = h('div', { class: 'veil', hidden: true });
  private readonly exit = h('div', { class: 'exit', hidden: true });
  private scene: Scene = SCENES.rift!;
  private time: TimeOfDay = 'night';
  private report: HTMLElement | null = null;
  /** What each hero did in the last fight. */
  private tallies = new Map<string, Tally>();
  private walk: Explore | null = null;
  /** Foes already standing on the map, waiting for a fight to start. */
  private met: Creature[] = [];
  private setup: Setup = { scene: 'metro', time: 'night', foes: ['plague-zombie', 'zombie-shambler', 'giant-rat', 'giant-rat'], goal: 'slay' };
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
    ui.append(this.hud.root, this.exit, this.dialogue.root, this.screen, this.veil);
  }

  // ---- screens ----

  async home() {
    this.show(title({ chapter: save.chapter ? OPENING.find((c) => c.id === save.chapter)?.title ?? null : null, fight: save.fights.sandbox ? SCENES[save.fights.sandbox.plan.scene]!.name : null, resume: () => void this.resumeSandbox(), story: (fresh) => void this.story(fresh), line: save.run ? `${STATIONS[save.run.cleared]}, stop ${save.run.cleared + 1} of ${STATIONS.length}` : save.farthest ? `Six stops, one party. Best so far, ${save.farthest}` : 'Six stops, one party, no going back', ride: () => this.line(), sandbox: () => this.sandbox(), party: () => this.party(), settings: () => this.show(settings(this.sound, () => void this.home())), credits: () => this.show(credits(() => void this.home())) }));
    if (this.scene.id !== 'rift' || !this.heroes.length) {
      await this.load('rift', 'night');
      await this.enter(save.party.map(toCreature));
    }
  }
  sandbox() { this.show(sandbox(this.setup, save.party.length, { back: () => void this.home(), party: () => this.party(() => this.sandbox()), fight: (s) => { this.setup = s; void this.sandboxFight(); }, wander: (s) => { this.setup = s; void this.wander(); } })); }
  party(back: () => void = () => void this.home()) {
    const edit = (slot: number, b: Build | null) => this.show(creator(b, (made) => {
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
      const box = h('div', { class: 'modal', role: 'dialog', 'aria-label': heading }, h('div', { class: 'panel' }, h('h2', {}, heading), h('p', {}, text), extra, h('div', { class: 'row' }, answers.map(([id, label], i) => h('button', { class: i ? '' : 'primary', 'data-answer': id, onclick: () => { box.remove(); resolve(id); } }, label)))));
      this.screen.append(box);
      box.querySelector('button')!.focus();
    });
  }

  // ---- places and people ----

  private async load(id: string, time?: TimeOfDay) {
    this.scene = SCENES[id]!; this.time = time ?? this.scene.times[0]!;
    this.heroes = []; this.met = [];
    this.stage.pause(false);
    this.sound.scene(id, this.time); this.sound.mood('calm');
    await this.stage.load(this.scene, this.time);
  }
  private async enter(who: Creature[]) {
    seat(this.scene, 'party', who.map(() => 1), () => this.rng.next()).forEach((p, i) => { who[i]!.pos = p; });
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
    const spots = at ?? this.heroes.map((c) => c.pos), spare = seat(this.scene, 'party', save.party.map(() => 1), () => this.rng.next(), spots);
    for (const c of this.heroes) this.stage.removeUnit(c.id);
    this.heroes = save.party.map(toCreature);
    this.heroes.forEach((c, i) => { c.pos = spots[i] ?? spare[i]!; });
    await this.add(this.heroes, 'foes');
  }

  /** Seats foes on their side of the map. Anyone already standing there stays where they are. */
  private placed(cast: Foes): Creature[] {
    const foes = spawnGroup(cast), here = this.met;
    this.met = [];
    seat(this.scene, 'foes', foes.map((f) => (f.size === 'large' ? 2 : 1)), () => this.rng.next(), this.heroes.map((c) => c.pos)).forEach((p, i) => { foes[i]!.pos = here[i]?.pos ?? p; });
    return foes;
  }
  private async meet(cast: Foes) { this.met = this.placed(cast); await this.add(this.met.filter((_, i) => punctual(cast[i]!)), 'party'); for (const c of this.met) this.stage.hideRing(c.id); this.stage.survey(this.met[0]!.pos); }

  /** One fight in the current scene, with the party wherever it is standing. */
  private async fight(cast: Foes, from: Venue, goal?: Goal, crew: Rider[] = save.party.map((build) => ({ build, state: {}, boons: [] }))): Promise<'party' | 'foe' | null> {
    const waiting = this.met.length > 0, foes = this.placed(cast);
    if (!waiting) for (const f of foes) this.stage.removeUnit(f.id);
    const ready = new Set([...this.heroes, ...foes].map((c) => c.id));
    for (const id of [...this.stage.units.keys()]) if (!ready.has(id)) this.stage.removeUnit(id);
    for (const c of [...this.heroes, ...foes]) this.stage.showRing(c.id);
    const plan: FightPlan = {
      scene: this.scene.id, time: this.time, seed: Math.floor(this.rng.next() * 2 ** 31),
      party: this.heroes.map((c) => { const r = crew.find((x) => x.build.id === c.id)!; return { ...structuredClone(r), at: { ...c.pos } }; }), foes: foes.map((c, i) => { const x = cast[i]!; return { ...(typeof x === 'string' ? { id: x } : x), at: { ...c.pos } }; }), ...(goal ? { goal } : {}),
    };
    await this.add(foes.filter((c, i) => !this.stage.units.has(c.id) && punctual(cast[i]!)), 'party');
    return this.play(new Timeline(plan), from);
  }
  /** Plays a fight to the end, saving after every decision so closing the page never loses one. */
  private async play(line: Timeline, from: Venue): Promise<'party' | 'foe' | null> {
    const keep = () => { save.fights[from] = line.save(); persist(); };
    keep();
    this.battle = new Battle(this.stage, this.hud, line, save.settings, this.sound, save.taught, keep);
    const winner = await this.battle.run();
    delete save.fights[from]; persist();
    this.heroes = line.heroes;
    this.report = winner && this.scorecard(this.battle); this.tallies = this.battle.tallies;
    this.battle = null;
    return winner;
  }
  /** Rebuilds a saved fight on the current stage, whatever was standing there. */
  private async pickUp(saved: SavedFight, from: Venue): Promise<'party' | 'foe' | null> {
    const line = Timeline.resume(saved);
    for (const id of [...this.stage.units.keys()]) this.stage.removeUnit(id);
    this.heroes = line.heroes; this.met = [];
    await this.add(this.heroes, 'foes'); await this.add(line.e.creatures.filter((c) => c.side === 'foe'), 'party');
    return this.play(line, from);
  }

  private scorecard(b: Battle): HTMLElement {
    return ledger(`${b.rounds} round${b.rounds === 1 ? '' : 's'}`, b.e.creatures.filter((c) => c.side === 'party').map((c) => ({ look: c.look, name: c.name, tally: b.tallies.get(c.id)! })));
  }

  private async askToLeave() {
    if (await this.ask('Leave the fight?', 'You’ll lose this fight’s progress. Closing the page doesn’t, so you can stop any time.', [['stay', 'Keep fighting'], ['go', 'Leave']]) === 'go') { this.quit?.(); this.battle?.abandon(); }
  }

  private offerExit(label: string, go: () => void, ...more: HTMLElement[]) { this.exit.replaceChildren(h('button', { onclick: go }, label), ...more); this.exit.hidden = false; }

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
    const next = await this.ask(winner === 'party' ? 'The party stands' : 'The party falls', winner === 'party' ? 'Nothing left in here wants to argue.' : 'They fought well. The other side fought better.', [['again', 'Fight it again'], ['setup', 'Change the setup'], ['home', 'Main menu']], this.report);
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
  private line(daily = false) {
    const run = save.run ?? (daily ? tonight(save.party, dateOf(new Date())) : board(save.party, Math.floor(Math.random() * 2 ** 31)));
    if (save.fights.run) { void this.ride(run, run.at!); return; }
    this.show(line(run, {
      choose: save.run ? null : (x) => this.line(x), rides: save.rides,
      back: () => void this.home(), ride: (stop) => void this.ride(run, stop), give: (to) => { give(run, to); persist(); this.line(); },
      quit: save.run && (() => void this.ask('Give up the run?', 'The party goes home, and the next run starts from the first stop.', [['stay', 'Keep going'], ['quit', 'Give up']]).then((x) => { if (x === 'quit') { save.run = null; persist(); void this.home(); } })),
    }), true);
  }
  private async ride(run: Run, at: number) {
    const saved = save.fights.run, stop = stops(run)[at]!, scene = SCENES[stop.scene]!;
    run.at = at; save.run = run;
    this.show(null);
    await this.curtain(STATIONS[run.cleared]!, scene.name, async () => { await this.load(stop.scene, stop.time); if (!saved) await this.enter(run.riders.map(rider)); });
    const { foes, goal } = arrange(stop.foes, stop.goal), winner = await (saved ? this.pickUp(saved, 'run') : this.fight(foes, 'run', goal, run.riders));
    if (!winner) { this.line(); return; }
    const last = STATIONS[run.cleared]!;
    reckon(run, this.tallies);
    if (winner === 'party') clear(run, this.heroes);
    save.farthest = Math.max(save.farthest, run.cleared);
    const done = winner === 'foe' || over(run);
    if (done) { save.run = null; save.rides = [entry(run, run.day ?? dateOf(new Date())), ...save.rides].slice(0, RIDES_KEPT); }
    persist();
    if (!done) { await this.ask('The party stands', 'The doors are holding for you.', [['on', 'Back aboard']], this.report); this.line(); return; }
    const next = await this.ask(winner === 'party' ? 'End of the line' : `Off the train at ${last}`, winner === 'party' ? 'Six stops, and everyone who got on got off. The train goes dark behind you.' : `${run.cleared} of ${STATIONS.length} stops cleared. The next train is always the last one.`, [['again', 'Ride again'], ['home', 'Main menu']], ledger('The whole ride', run.riders.map((r) => ({ look: r.build.look, name: r.build.name, tally: scoreOf(run, r.build.id), note: r.boons.map((b) => BOONS[b]!.name).join(', ') }))));
    if (next === 'again') this.line(run.day !== null); else await this.home();
  }

  // ---- story ----

  private async story(fresh: boolean) {
    if (fresh || !save.chapter) { save.chapter = OPENING[0]!.id; save.flags = []; save.trail = { flags: [], luck: [], entries: [] }; delete save.fights.story; persist(); }
    this.show(null);
    let left = false;
    const leaving = new Promise<never>((_, no) => { this.quit = () => { left = true; this.walk?.leave(); this.dialogue.close(); no(new Left()); }; });
    leaving.catch(() => {});
    const d = this.director(leaving, () => left);
    try {
      for (let i = Math.max(0, OPENING.findIndex((c) => c.id === save.chapter)); i < OPENING.length; i++) {
        const chapter = OPENING[i]!;
        if (save.chapter !== chapter.id) {
          save.chapter = chapter.id; save.trail = { flags: [...save.flags], luck: luckOf(save.trail.entries, save.trail.luck), entries: [] }; persist();
        }
        save.flags = [...save.trail.flags];
        await chapter.play(this.pickedUp(chapter, d));
      }
      save.chapter = null; persist();
      await this.ask('End of the line, for now', 'The opening stops here. Your party is saved, and the sandbox has every place you passed through.', [['home', 'Main menu']]);
    } catch (e) { if (!(e instanceof Left)) throw e; }
    this.quit = null;
    this.exit.hidden = true;
    await this.home();
  }

  /** Each chapter's first scene arrives under its title. */
  private titled(chapter: Chapter, d: Director): Director {
    return { ...d, scene: (id, time) => this.curtain(chapter.place, chapter.title, () => d.scene(id, time)) };
  }

  /** Skips what the player has already seen of a chapter they left partway. */
  private pickedUp(chapter: Chapter, d: Director): Director {
    return journaled(this.titled(chapter, d), save.trail.entries, {
      heroes: () => (this.heroes.length ? this.heroes : save.party.map(toCreature)), wrote: persist,
      restore: (id, time, at, foes) => this.curtain(chapter.place, chapter.title, async () => { await d.scene(id, time); at?.forEach((p, i) => { const c = this.heroes[i]; if (c) { c.pos = p; this.stage.place(c.id, p); } }); if (at) this.stage.lookAtUnit(this.heroes[0]!.id); if (foes) await d.meet(foes); }),
    });
  }

  /** Checks passed in conversation come back as Hero Points in the next fight. The Warden's flasks are extra. */
  private earned(c: Creature): Partial<Carried> {
    const luck = luckOf(save.trail.entries, save.trail.luck).filter((id) => id === c.id).length;
    return { heroPoints: c.heroPoints + luck, ...(save.flags.includes('flasks') ? { items: { ...c.items, 'healing-potion': (c.items['healing-potion'] ?? 0) + 1 } } : {}) };
  }

  private director(leaving: Promise<never>, left: () => boolean): Director {
    const orLeave = <T>(p: Promise<T>) => Promise.race([p, leaving]);
    let note: string | undefined;
    const exit = () => this.offerExit('Leave story', () => this.quit?.());
    return {
      scene: async (id, time) => { await orLeave(this.load(id, time)); await orLeave(this.enter(save.party.map(toCreature))); exit(); },
      say: async (who, ...lines) => { const n = note; note = undefined; await orLeave(this.dialogue.say(who, lines, n)); },
      choose: async (who, line, choices) => { const r = await orLeave(this.dialogue.choose(who, line, choices, this.heroes)); note = r.note; return r.chosen; },
      roam: async (spots) => {
        this.walk = new Explore(this.stage, buildGrid(this.scene), this.heroes, this.met);
        const id = await orLeave(this.walk.roam(spots));
        this.walk = null;
        if (id === null) throw new Left();
        return id;
      },
      look: async (at, wide) => { this.stage.survey(at, wide); },
      meet: async (foes) => { await orLeave(this.meet(foes)); },
      fight: async (cast, goal) => {
        const start = this.heroes.map((c) => c.pos);
        let foes = cast;
        for (;;) {
          this.exit.hidden = true;
          const saved = save.fights.story, winner = await (saved ? this.pickUp(saved, 'story') : this.fight(foes, 'story', goal, this.heroes.map((c) => ({ build: save.party.find((b) => b.id === c.id)!, state: this.earned(c), boons: [] }))));
          if (left() || !winner) throw new Left();
          if (winner === 'party') { await this.recover(); exit(); return; }
          const lighter = eased(foes, goal), next = await this.ask('The party falls', 'The story isn’t finished with them. Take the fight again from the start.', [['again', 'Try again'], ...(lighter ? [['ease', 'Try with one fewer foe'] as [string, string]] : []), ['leave', 'Main menu']], this.report);
          if (next === 'leave') throw new Left();
          if (next === 'ease') foes = lighter!;
          await this.recover(start);
        }
      },
      flag: (id) => { if (!save.flags.includes(id)) { save.flags.push(id); persist(); } },
      has: (id) => save.flags.includes(id),
    };
  }
}
