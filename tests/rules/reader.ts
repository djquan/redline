import { workCar } from '../../src/story/work-car';
import { isMate } from '../../src/story/companions';
import { isCampDetail } from '../../src/world/camp';
import type { Twist } from '../../src/rules/twists';
import { toCreature } from '../../src/rules/character';
import { type Rng, SeededRng } from '../../src/rules/core';
import type { Goal } from '../../src/rules/encounter';
import type { Pt } from '../../src/rules/grid';
import type { Cast } from '../../src/rules/monster';
import { MONSTERS } from '../../src/rules/data/monsters';
import { PREMADES, randomBuild } from '../../src/rules/premades';
import type { Hotspot } from '../../src/game/explore';
import type { Arrival, Bystander, Choice, DefeatChoice, Director, Fought } from '../../src/story/director';
import { type Entry, journaled, luckOf } from '../../src/story/journal';
import { spoils } from '../../src/story/pack';
import { ACT_ONE, STORY } from '../../src/story/story';
import { MATES, type Mate, type Tale, World, buildOf, newTale } from '../../src/story/world';
import { SCENES, type TimeOfDay, buildGrid } from '../../src/world/scenes';

export interface Fight { chapter: string; scene: string; time: TimeOfDay; gatherAt?: Pt[]; foes: Cast[]; goal: Goal | undefined; twist: Twist | undefined; level: number }
export type Play = (fight: Fight, world: World, luck: string[], defeat?: DefeatChoice) => Fought | undefined;
/** What a reader leans towards. Anything the lean has no view on is decided at random. */
export type Lean = (choices: Choice[], w: World) => string | undefined;
export const kind: Lean = (cs) => cs.find((c) => ['back', 'keys', 'badge', 'talk', 'tell', 'hold', 'sorry', 'come', 'share'].includes(c.id) && !c.tone)?.id;
export const cruel: Lean = (cs) => cs.find((c) => ['yes', 'still'].includes(c.id) && cs.some((x) => x.id === 'lie'))?.id ?? cs.find((c) => ['help', 'read', 'all', 'do', 'seats'].includes(c.id))?.id;
export const flirty: Lean = (cs) => cs.find((c) => c.tone === 'flirt')?.id;

const NAMES = new Map(PREMADES.map((b) => [b.name, b.id as Mate]));
class Left extends Error {}

/** Reads the whole story one random way, noting everything that isn't right. With `quit`, it puts the book down that often and picks it up again. */
export async function read(seed: number, o: { afterActOne?: Tale; chapterLog?: (id: string, start: Tale, luck: string[], log: Entry[]) => void; play?: Play; fullCampaign?: boolean; through?: string; lootSeed?: number; letter?: Parameters<typeof newTale>[1]; cls?: string; ancestry?: string; bring?: Mate; lean?: Lean; visit?: (ids: string[]) => string | undefined; luck?: number; quit?: number } = {}) {
  const rng: Rng = new SeededRng(seed), quits: Rng = new SeededRng(seed + 1), luck = o.luck ?? 0.6;
  const problems: string[] = [], fights: Fight[] = [], lines: string[] = [], roll = () => rng.next();
  let carried: string[] = [];
  let tale = o.afterActOne ? structuredClone(o.afterActOne) : newTale(randomBuild('you', roll, { cls: o.cls, ancestry: o.ancestry }), o.letter);
  const chapters = o.afterActOne ? STORY.slice(ACT_ONE.length) : o.fullCampaign ? STORY : ACT_ONE;
  for (const chapter of chapters) {
    let world = new World(tale), met: Cast[] = [], scene = '', time: TimeOfDay = 'night';
    let bystanders: Bystander[] = [], markers: Hotspot[] = [];
    let gatherAt: Pt[] = [];
    let solo = false;
    const log: Entry[] = [], start = structuredClone(tale);
    const wrong = (what: string) => problems.push(`${chapter.id}: ${what}`);
    const clean = (l: string) => { if (!l.trim() || /undefined|\[object|NaN|null/.test(l)) wrong(l); };
    let steps = 0;
    const beat = () => {
      if (++steps > 1_000) throw new Error(`Seed ${seed} stalled in ${chapter.id} after ${JSON.stringify(log.at(-1))}`);
      if (o.quit && quits.next() < o.quit) throw new Left();
    };
    const speaks = (who: Parameters<Director['say']>[0]) => {
      const m = who && NAMES.get(who.name);
      if (!m && who?.look && who.name !== world.you.name && !who.name.endsWith(' · on the phone')) {
        const present = [...met, ...bystanders].some(p => p.name === who.name || p.look === who.look)
          || markers.some(p => p.look === who.look);
        if (!present) wrong(`${who.name} has a portrait but no one in ${scene} to speak the line`);
      }
      if (!m || who.look?.features.includes('glow')) return;
      const { standing } = world.bond(m);
      if (standing === 'dead' || standing === 'gone') wrong(`${who.name} speaks while ${standing}`);
      if (standing === 'camp' && scene !== 'siding' && scene !== 'tavern') wrong(`${who.name} speaks from camp`);
    };
    const enter = (id: string, t?: TimeOfDay, arrival?: Arrival) => {
      solo = arrival === 'solo';
      gatherAt = []; bystanders = []; markers = []; scene = id; met = [];
      const set = SCENES[id]!;
      time = t ?? set.times[0]!;
      if (!set.times.includes(time)) wrong(`${id} has no ${time}`);
      if (typeof arrival === 'object') {
        const grid = buildGrid(set);
        // The balance trials replay the encounter with all four party sizes.
        gatherAt = arrival.marks;
        if (gatherAt.some(p => !grid.open(p)) || new Set(gatherAt.map(p => p.x + ',' + p.y)).size < gatherAt.length) wrong('blocked arrival');
      }
    };
    const director: Director = {
      scene: async (id, t, arrival) => { beat(); enter(id, t, arrival); },
      say: async (who, ...said) => { beat(); speaks(who); said.forEach(clean); lines.push(...said); world.hear().forEach(clean); },
      choose: async (who, line, choices) => {
        beat(); speaks(who); clean(line); for (const c of choices) { clean(c.text); if (c.why) clean(c.why); }
        if (!choices.length || new Set(choices.map((c) => c.id)).size !== choices.length) wrong(`bad choices for ${line}`);
        // A full read includes every optional epilogue page. Listening
        // preferences shouldn't consume a roll from the next act.
        const want = o.lean?.(choices, world) ?? 'ledger-all', c = choices.find((x) => x.id === want) ?? choices[Math.floor(roll() * choices.length)]!;
        return c.check ? { id: c.id, passed: roll() < luck, by: toCreature(world.you) } : { id: c.id };
      },
      roam: async (spots) => {
        beat();
        markers = spots;
        const grid = buildGrid(SCENES[scene]!), near = (s: { x: number; y: number }) => grid.cells.some((_, i) => { const p = { x: i % grid.w, y: Math.floor(i / grid.w) }; return grid.open(p) && Math.max(Math.abs(p.x - s.x), Math.abs(p.y - s.y)) <= 1; });
        for (const s of spots) { if (!near(s.at)) wrong(`nobody can reach ${s.label}`); if (s.look && !grid.open(s.at)) wrong(`${s.label} is standing in something`); }
        const open = spots.filter((s) => !s.done);
        const want = o.visit?.(open.map(s => s.id));
        const spot = open.find(s => s.id === want) ?? open[Math.floor(roll() * open.length)]!;
        gatherAt = spot.gatherAt ?? [];
        return spot.id;
      },
      circleFire: async (first, second) => {
        if (scene !== 'siding' || first === second || !world.ours(first) || !world.ours(second)) wrong('missing cook at the fire');
      },
      regroup: async marks => {
        const grid = buildGrid(SCENES[scene]!);
        if (marks.length < (solo ? 1 : world.party().length) || new Set(marks.map(p => p.x + ',' + p.y)).size < marks.length ||
            marks.some(p => !grid.open(p) || bystanders.some(b => b.at.x === p.x && b.at.y === p.y))) wrong('blocked rendezvous');
        gatherAt = marks;
      },
      walk: async (who, through) => {
        const grid = buildGrid(SCENES[scene]!);
        const present = bystanders.some(p => p.id === who) || (isMate(who) && (scene === 'siding' ? world.ours(who) : world.along(who)));
        if (!present || !through.every(p => grid.open(p))) wrong('impossible walk');
        const at = through.at(-1);
        if (at) bystanders = bystanders.map(p => p.id === who ? { ...p, at } : p);
      },
      cue: async sound => {
        const places = { 'seat-taps': ['plover'], 'glass-taps': ['market'], 'all-clear': ['runout', 'zero'], 'two-rings': ['lock', 'window', 'yard', 'carriage'], ringback: ['window', 'first', 'distance', 'market', 'exchange'], service: ['window'], bell: ['market', 'tavern', 'tidecourt', 'ruin', 'mall', 'school', 'runout', 'zero', 'saucer', 'green', 'lock', 'kiln'], knock: ['tavern', 'ruin', 'georgetown', 'tidecourt', 'plover', 'depot'], watch: ['georgetown'], doors: ['crypt', 'siding', 'georgetown', 'metro', 'runout', 'zero'], answer: ['carriage'] };
        if (!places[sound].includes(scene) || (sound === 'answer' && !world.along('fizzwick'))) wrong('the wrong sound');
      },
      showObject: async item => {
        if (['town-hall', 'guest-book', 'motion-carried'].includes(item) && scene !== 'market') wrong('no hearing here');
        if (['stalled-train', 'pit-bridge', 'exit-lights', 'cross-pit', 'depot-case'].includes(item) && scene !== 'depot') wrong('no service walkway');
        if (item.startsWith('street-') && scene !== 'plover') wrong('not at the street brake');
        if (item.startsWith('loft-') && scene !== 'loft') wrong('no clock window here');
        if ((item.startsWith('birthday-') || item.startsWith('quoit-')) && scene !== 'birthday') wrong('no birthday here');
        if (item.startsWith('service-') && scene !== 'market') wrong('no market phone here');
        if ((item === 'market-lift' || item === 'schoolbag-may' || item === 'schoolbag-luz' || item === 'schoolbag-cart' || item === 'porter-case') && scene !== 'market') wrong('not at Union Market');
        if (item === 'schoolbag-sylvie' && scene !== 'market' && scene !== 'birthday') wrong('no school bag here');
        if ((item === 'flowers-case' || item === 'flowers-open') && scene !== 'runout') wrong('not at the school train');
        if ((item === 'call-lamps' || item === 'call-receiver') && scene !== 'exchange') wrong('not at the exchange');
        if (item.startsWith('welcome-') && scene !== 'kitchen' && scene !== 'loft') wrong('no welcome sign here');
        if (item === 'porter-cart' && scene !== 'glass') wrong('no porter here');
        if (item.startsWith('distance-') && scene !== 'distance') wrong('no dial here');
        if (item.startsWith('lock-') && scene !== 'lock') wrong('no lock chamber here');
        if ((item.startsWith('first-') || item.startsWith('spillway-')) && scene !== 'first') wrong('no front doors or call point here');
        if (item === 'home-board' && scene !== 'runout') wrong('no returning train here');
        if (item === 'school-minute' && scene !== 'school') wrong('no classroom clock here');
        if (item === 'zero-clear' && scene !== 'zero') wrong('no signal arm here');
        if (item.startsWith('fell-') && scene !== 'green') wrong('no rescue on the green here');
        if (item === 'mill-open' && scene !== 'lowfell') wrong('no floodgate here');
        if (scene !== 'runout' && (workCar(item) || ['brake-bank', 'last-brake', 'school-run', 'dashboard-pears', 'adult-board', 'board-lesson', 'board-relief'].includes(item))) wrong('not at the school train');
        if ((item === 'ink-gate' || item === 'press-stopped' || item === 'press-cracked') && scene !== 'composing') wrong('not at the print shop');
        if (['inside-handle', 'bell-extension', 'fast-mirror'].includes(item) && scene !== 'school') wrong('not in Room Nine');
        if ((item === 'supper-pot' || item === 'bread-pan') && scene !== 'siding') wrong('no cooking pot here');
        if ((item === 'pool-boat' || item === 'ghost-tower' || item === 'toll-door') && scene !== 'mall') wrong('no pool here');
        if ((item === 'lost-collar' || item === 'paper-boat') && scene !== 'metro') wrong('no platform bench here');
        if ((item === 'creek-crossing' || item === 'wolves-fed' || item === 'vreka-tree' || item === 'river-stone') && scene !== 'creek') wrong('not at Rock Creek');
        if ((item === 'portcullis' || item === 'caught-scarf' || item === 'bridge-torches') && scene !== 'bridge') wrong('not on the bridge');
        if ((item === 'dropped-permit' || item === 'lowered-bows') && scene !== 'georgetown') wrong('not on M Street');
        if (item === 'maren-shield' && scene !== 'tavern') wrong('no chair here');
        if (item === 'dreg-phone' && scene !== 'ruin') wrong('no Dreg here');
        if ((item === 'barley-bag' || item === 'barley-field') && scene !== 'siding') wrong('no furrow here');
        if (item === 'taxi-radio' && scene !== 'siding') wrong('no taxi here');
        if ((isCampDetail(item) || item === 'check-pockets' || item === 'siding-dawn' || item === 'siding-platform' || item === 'camp-cups' || item === 'bess-note' || item === 'spare-key') && scene !== 'siding') wrong('no camp here');
        if ((item === 'posted-bike' || item === 'posted-bell') && scene !== 'first') wrong('missing station office');
        if (item === 'on-air' && scene !== 'studio') wrong('no studio here');
        if (item === 'little-crown' && scene !== 'tavern' && scene !== 'hall') wrong('no crown here');
        if ((item === 'fanfare' || item === 'guarded-bow' || item === 'curtain-call') && scene !== 'hall') wrong('no coronation here');
        if (['sisters-aboard', 'play-lute', 'hold-doors', 'car-power', 'take-seat', 'all-seated', 'ten-minutes', 'operator', 'dean-cap'].includes(item) && scene !== 'carriage') wrong('not on the last car');
        if (['pocket-watch', 'other-platform', 'train-cars', 'train-doors', 'rescue-door', 'trapped-riders', 'platform-alert', 'crowded-windows'].includes(item) && scene !== 'metro') wrong('no train here');
        if ((item === 'unclaimed-minute' || item === 'unclaimed-sneaker' || item === 'watch-pane' || item === 'fox-drawer') && scene !== 'window') wrong('no lost property here');
      },
      lid: async at => {
        const prop = SCENES[scene]!.props.find(p => p.x === at.x && p.y === at.y);
        if (!prop || !['chest', 'chest-gold', 'bell-trunk'].includes(prop.prop)) wrong('no lid here');
      },
      ferry: async n => { if (!['mall', 'saucer'].includes(scene) || (n !== null && (n < 0 || n > 3))) wrong('invalid crossing'); },
      look: async () => {}, openExit: async () => { if (scene !== 'ruin' && scene !== 'metro' && scene !== 'crypt' && scene !== 'carriage' && scene !== 'lecture') wrong('no exit here'); }, signals: async () => { if (scene !== 'yard' && scene !== 'depot') wrong('no signals here'); }, departures: async () => { if (scene !== 'siding' && scene !== 'georgetown') wrong('no pylon here'); }, crowd: async people => { bystanders = people; }, gather: async () => { solo = false; }, meet: async (foes) => { met = foes; },
      fight: async (foes, goal, twist, defeat) => {
        beat();
        if (foes.some((f) => !met.some((m) => m.name === f.name && m.id === f.id)) && !foes.some((f) => f.build)) wrong(`${scene} fights someone nobody saw`);
        if (foes.some((f) => f.build && world.along(f.build.id as Mate))) wrong('somebody fights beside themself');
        const guests = foes.flatMap((f, i) => (f.guest ? [i] : []));
        if (foes[0]!.guest && goal?.kind === 'leader') wrong('the leader is a friend');
        if (goal?.kind === 'hold' && goal.guard && !guests.includes(Number(goal.guard.slice(4)))) wrong('nobody to guard');
        const fight = { chapter: chapter.id, scene, time, foes, goal, twist, level: world.tale.level, ...(gatherAt.length && { gatherAt }) };
        fights.push(fight);
        gatherAt = [];
        met = []; bystanders = []; markers = [];
        const played = o.play?.(fight, world, luckOf(log, carried), defeat);
        if (played) return played;
        const fallen = foes.filter((f, i) => (goal?.kind === 'leader' && i === 0) || (!(goal?.kind === 'hold' && goal.guard === `foe-${i}`) && roll() < (f.guest ? 0.4 : 0.8)));
        const defeated = fallen.filter(f => !f.guest).length;
        const loot = o.lootSeed === undefined || foes.some(f => f.build) ? undefined :
          spoils(new SeededRng((o.lootSeed + fights.length) ^ 0x71c4), world.tale, world.party(), defeated, chapter.id === 'thornwood' || chapter.id === 'crypt');
        return { falls: Math.floor(roll() * 3), defeated, ...(loot && { loot: { ...loot, scene } }), fallen: fallen.flatMap((f) => f.name ?? f.build?.name ?? []), living: fallen.filter((f) => f.build || (MONSTERS[f.id]!.traits.includes('humanoid') && !MONSTERS[f.id]!.traits.includes('undead'))).length };
      },
      grow: async () => { beat(); return Object.fromEntries([world.you, ...world.mates.map(buildOf)].flatMap((b) => { const offers = world.offers(b); if (offers.length < 2) wrong(`${b.name} has nothing to choose`); return offers.length ? [[b.id, offers[Math.floor(roll() * offers.length)]!.id]] : []; })); },
      muster: async () => {
        beat();
        const who = world.mates.filter(() => roll() < 0.7);
        if (o.bring && world.ours(o.bring) && !who.slice(0, 3).includes(o.bring)) who.unshift(o.bring);
        return { who: who.slice(0, 3) };
      },
    };
    for (;;) {
      try {
        await chapter.play(journaled(director, log, { hero: () => toCreature(world.you), spots: () => gatherAt, restore: async (s) => { enter(s.id, s.time, s.arrival); gatherAt = s.at ?? gatherAt; met = s.foes ?? []; bystanders = s.crowd ?? []; markers = s.spots ?? []; world.hear(); }, wrote: () => {} }), world);
        break;
      } catch (e) {
        if (!(e instanceof Left)) throw e;
        log.splice(0, log.length, ...(JSON.parse(JSON.stringify(log)) as Entry[]));
        world = new World(structuredClone(start));
      }
    }
    o.chapterLog?.(chapter.id, start, carried, log);
    if (o.play) carried = luckOf(log, carried);
    ({ tale } = world);
    if (world.beside.length > 3) wrong('too many along');
    if (tale.silver < 0) wrong('spent silver nobody had');
    if (MATES.filter((m) => tale.bonds[m].heart === 'together').length > 1) wrong('together with two people');
    for (const m of MATES) if (tale.bonds[m].standing === 'dead' !== tale.slain.includes(m)) wrong(`${buildOf(m).name} is only half dead`);
    if (o.through === chapter.id) break;
  }
  if (!tale.ending) problems.push('no ending');
  return { tale, problems, fights, lines };
}
