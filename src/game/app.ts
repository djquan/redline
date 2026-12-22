import { type Build, toCreature } from '../rules/character';
import { SeededRng } from '../rules/core';
import type { Creature } from '../rules/creature';
import type { Pt } from '../rules/grid';
import { spawnGroup } from '../rules/monster';
import { Sound } from '../audio/sound';
import { Stage } from '../render/stage';
import type { Chapter, Director } from '../story/director';
import { journaled } from '../story/journal';
import { OPENING } from '../story/opening';
import { creator } from '../ui/creator';
import { credits } from '../ui/credits';
import { Dialogue } from '../ui/dialogue';
import { face, h } from '../ui/dom';
import { Hud } from '../ui/hud';
import { party } from '../ui/party';
import { type Setup, sandbox } from '../ui/sandbox';
import { settings } from '../ui/settings';
import { title } from '../ui/title';
import { SCENES, type Scene, type TimeOfDay, buildGrid, seat } from '../world/scenes';
import { Battle } from './battle';
import { Explore } from './explore';
import { type Save, persist, save } from './store';
import { type FightPlan, Timeline } from './timeline';

class Left extends Error {}

/** Owns the stage and decides which screen, scene, or fight is showing. */
export class App {
  readonly stage: Stage;
  readonly sound = new Sound(save.settings.volume);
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
  private walk: Explore | null = null;
  private setup: Setup = { scene: 'metro', time: 'night', foes: ['plague-zombie', 'zombie-shambler', 'giant-rat', 'giant-rat'] };
  /** Rejects when the player walks out of the story, which unwinds the chapter that is running. */
  private quit: (() => void) | null = null;

  constructor(host: HTMLElement, ui: HTMLElement, seed: number) {
    this.rng = new SeededRng(seed);
    this.stage = new Stage(host, save.settings);
    this.dialogue = new Dialogue(this.rng);
    this.hud.onLook = (id) => this.stage.lookAtUnit(id);
    ui.append(this.hud.root, this.exit, this.dialogue.root, this.screen, this.veil);
  }

  // ---- screens ----

  async home() {
    this.show(title({ chapter: save.chapter ? OPENING.find((c) => c.id === save.chapter)?.title ?? null : null, fight: save.fight?.from === 'sandbox' ? SCENES[save.fight.plan.scene]!.name : null, resume: () => void this.resumeSandbox(), story: (fresh) => void this.story(fresh), sandbox: () => this.sandbox(), party: () => this.party(), settings: () => this.show(settings((v) => this.sound.setVolume(v), () => void this.home())), credits: () => this.show(credits(() => void this.home())) }));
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
    this.heroes = [];
    this.stage.pause(false);
    this.sound.scene(id, this.time);
    await this.stage.load(this.scene, this.time);
  }
  private async enter(who: Creature[]) {
    seat(this.scene, 'P', who.map(() => 1), () => this.rng.next()).forEach((p, i) => { who[i]!.pos = p; });
    this.heroes = who;
    await this.add(who, 'F');
  }
  private async add(who: Creature[], toward: 'P' | 'F') {
    const [look] = seat(this.scene, toward, [1], () => 0.5);
    await Promise.all(who.map((c) => this.stage.addUnit(c)));
    for (const c of who) this.stage.units.get(c.id)?.actor.face((look!.x + 0.5) * 2, (look!.y + 0.5) * 2, true);
  }
  /** Everyone gets their Hit Points, spells, and lives back. */
  private async recover(at?: Pt[]) {
    const spots = at ?? this.heroes.map((c) => c.pos);
    this.heroes = save.party.map(toCreature);
    this.heroes.forEach((c, i) => { c.pos = spots[i]!; this.stage.removeUnit(c.id); });
    await this.add(this.heroes, 'F');
  }

  /** One fight in the current scene, with the party wherever it is standing. */
  private async fight(foeIds: string[], from: 'sandbox' | 'story'): Promise<'party' | 'foe' | null> {
    const foes = spawnGroup(foeIds), fighting = new Set([...this.heroes, ...foes].map((c) => c.id));
    for (const id of [...this.stage.units.keys()]) if (!fighting.has(id) || foes.some((f) => f.id === id)) this.stage.removeUnit(id);
    seat(this.scene, 'F', foes.map((f) => (f.size === 'large' ? 2 : 1)), () => this.rng.next(), this.heroes.map((c) => c.pos)).forEach((p, i) => { foes[i]!.pos = p; });
    for (const c of this.heroes) this.stage.showRing(c.id);
    const plan: FightPlan = {
      scene: this.scene.id, time: this.time, seed: Math.floor(this.rng.next() * 2 ** 31),
      party: this.heroes.map((c) => ({ build: structuredClone(save.party.find((b) => b.id === c.id)!), at: { ...c.pos } })), foes: foes.map((c, i) => ({ id: foeIds[i]!, at: { ...c.pos } })),
    };
    await this.add(foes, 'P');
    return this.play(new Timeline(plan), from);
  }
  /** Plays a fight to the end, saving after every decision so closing the page never loses one. */
  private async play(line: Timeline, from: Exclude<Save['fight'], null>['from']): Promise<'party' | 'foe' | null> {
    const keep = () => { save.fight = { ...line.save(), from }; persist(); };
    keep();
    this.battle = new Battle(this.stage, this.hud, line, save.settings, this.sound, keep);
    const winner = await this.battle.run();
    save.fight = null; persist();
    this.heroes = line.heroes;
    this.report = winner && this.scorecard(this.battle);
    this.battle = null;
    return winner;
  }
  /** Rebuilds a saved fight on the current stage, whatever was standing there. */
  private async pickUp(saved: Exclude<Save['fight'], null>): Promise<'party' | 'foe' | null> {
    const line = Timeline.resume(saved);
    for (const id of [...this.stage.units.keys()]) this.stage.removeUnit(id);
    this.heroes = line.heroes;
    await this.add(this.heroes, 'F'); await this.add(line.e.creatures.filter((c) => c.side === 'foe'), 'P');
    return this.play(line, saved.from);
  }

  private scorecard(b: Battle): HTMLElement {
    const heroes = b.e.creatures.filter((c) => c.side === 'party');
    return h('div', { class: 'scorecard' }, h('p', { class: 'sub' }, `${b.rounds} round${b.rounds === 1 ? '' : 's'}`), h('table', {}, h('thead', {}, h('tr', {}, ['', 'Damage', 'Downed', 'Healed'].map((x) => h('th', {}, x)))),
      h('tbody', {}, heroes.map((c) => { const t = b.tallies.get(c.id)!; return h('tr', {}, h('th', {}, face(c.look), c.name), h('td', {}, t.damage), h('td', {}, t.downs), h('td', {}, t.healing)); }))));
  }

  private async askToLeave() {
    if (await this.ask('Leave the fight?', 'You’ll lose this fight’s progress. Closing the page doesn’t, so you can stop any time.', [['stay', 'Keep fighting'], ['go', 'Leave']]) === 'go') { this.quit?.(); this.battle?.abandon(); }
  }

  private offerExit(label: string, go: () => void, ...more: HTMLElement[]) { this.exit.replaceChildren(h('button', { onclick: go }, label), ...more); this.exit.hidden = false; }

  private async curtain(over: string, line: string, during: () => Promise<void>) {
    this.veil.replaceChildren(h('p', {}, over), h('h1', {}, line));
    this.veil.hidden = false;
    this.sound.play('doors');
    await Promise.all([during(), new Promise((r) => setTimeout(r, 900))]);
    this.veil.hidden = true;
  }

  // ---- sandbox ----

  private async sandboxFight() {
    const { scene, time, foes } = this.setup;
    this.show(null);
    await this.curtain(SCENES[scene]!.place, SCENES[scene]!.name, async () => { await this.load(scene, time); await this.enter(save.party.map(toCreature)); });
    await this.brawl(foes);
  }
  private async resumeSandbox() {
    const saved = save.fight!, { scene, time, foes } = saved.plan;
    this.setup = { scene, time, foes: foes.map((f) => f.id) };
    this.show(null);
    await this.curtain(SCENES[scene]!.place, SCENES[scene]!.name, () => this.load(scene, time));
    await this.brawl(this.setup.foes, () => this.pickUp(saved));
  }
  private async brawl(foes: string[], fight = () => this.fight(foes, 'sandbox')) {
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
    if (fight) await this.brawl(foes); else this.sandbox();
  }

  // ---- story ----

  private async story(fresh: boolean) {
    if (fresh || !save.chapter) { save.chapter = OPENING[0]!.id; save.flags = []; save.trail = { flags: [], entries: [] }; if (save.fight?.from === 'story') save.fight = null; persist(); }
    this.show(null);
    let left = false;
    const leaving = new Promise<never>((_, no) => { this.quit = () => { left = true; this.walk?.leave(); this.dialogue.close(); no(new Left()); }; });
    leaving.catch(() => {});
    const d = this.director(leaving, () => left);
    try {
      for (let i = Math.max(0, OPENING.findIndex((c) => c.id === save.chapter)); i < OPENING.length; i++) {
        const chapter = OPENING[i]!;
        if (save.chapter !== chapter.id) { save.chapter = chapter.id; save.trail = { flags: [...save.flags], entries: [] }; persist(); }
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
      restore: (id, time, at) => this.curtain(chapter.place, chapter.title, async () => { await d.scene(id, time); at?.forEach((p, i) => { const c = this.heroes[i]; if (c) { c.pos = p; this.stage.place(c.id, p); } }); if (at) this.stage.lookAtUnit(this.heroes[0]!.id); }),
    });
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
        this.walk = new Explore(this.stage, buildGrid(this.scene), this.heroes);
        const id = await orLeave(this.walk.roam(spots));
        this.walk = null;
        if (id === null) throw new Left();
        return id;
      },
      fight: async (foes) => {
        const start = this.heroes.map((c) => c.pos);
        for (;;) {
          this.exit.hidden = true;
          const saved = save.fight?.from === 'story' ? save.fight : null, winner = await (saved ? this.pickUp(saved) : this.fight(foes, 'story'));
          if (left() || !winner) throw new Left();
          if (winner === 'party') { await this.recover(); exit(); return; }
          if (await this.ask('The party falls', 'The story isn’t finished with them. Take the fight again from the start.', [['again', 'Try again'], ['leave', 'Main menu']], this.report) === 'leave') throw new Left();
          await this.recover(start);
        }
      },
      flag: (id) => { if (!save.flags.includes(id)) { save.flags.push(id); persist(); } },
      has: (id) => save.flags.includes(id),
    };
  }
}
