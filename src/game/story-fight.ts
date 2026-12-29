import { SeededRng } from '../rules/core';
import { isHero, isUndead, type Ties } from '../rules/creature';
import type { DefeatChoice, Fought } from '../story/director';
import { gear, spoils, supplies } from '../story/pack';
import type { World } from '../story/world';
import { rider, type Rider } from './run';
import type { Timeline } from './timeline';

type TravellingHero = Rider & Ties & { knotted?: true };

/** What each hero is wearing and who will come to their aid, both in the scene
 * and at initiative. Only bring expended resources and earned luck into a fight. */
export function storyCrew(w: World, luck?: readonly string[]): TravellingHero[] {
  const love = w.sweetheart, you = w.you.id;
  const party = w.party();
  return party.map(build => {
    const sworn = love && w.along(love) ? (build.id === you ? love : build.id === love ? you : null) : null;
    const bond = w.tie(build.id), guardedBy = w.guardedBy(build.id), cookWith = w.cookWith(build.id);
    const { fixed, worn, stamps } = gear(w.tale, build);
    const hero: TravellingHero = {
      build, state: {}, boons: [...fixed, ...worn], ...(Object.keys(stamps).length && { stamps }),
      ...(w.wearsKnot(build.id) && { knotted: true as const }), ...(guardedBy && { guardedBy }), ...(sworn && { sworn }),
      ...(bond && { bond }), ...(cookWith && { cookWith }), ...(build.id === you && w.teacher && { teacher: w.teacher }),
    };
    if (luck) {
      if (party.length === 1) hero.single = true;
      const c = rider(hero);
      hero.state.heroPoints = c.heroPoints + luck.filter(id => id === c.id).length;
      if (w.has('flasks')) hero.state.items = supplies(w.tale, c);
    }
    return hero;
  });
}

/** Count the creatures who actually fell. A win by objective can leave both
 * friends and hostiles alive, even if they were in the original cast. */
export function storyVictory(w: World, fight: Timeline, chapter: string | null, falls: number, defeat?: DefeatChoice): Fought {
  const { e, plan, report: { aid, caught, lifted } } = fight;
  const dead = e.creatures.filter(c => !isHero(c) && c.hp <= 0);
  const defeated = dead.filter(c => c.side === 'foe').length;
  const loot = defeat === 'let-go' ? null : spoils(new SeededRng(plan.seed ^ 0x71c4), w.tale, w.party(), defeated,
    chapter === 'thornwood' || chapter === 'crypt');
  const fallen = dead.flatMap(c => {
    const part = plan.foes[Number(c.id.slice(4))]!;
    return part.name ?? part.build?.name ?? [];
  });
  const hours = e.timeCards.report();
  const fetcher = e.tickets && e.creatures.find(c => e.tickets!.carried(c.id))?.name;
  return { falls, defeated, ...(lifted && defeat !== 'let-go' && { lifted }),
    ...(e.signaledMila && { signaledMila: true as const }),
    ...(e.paidWasher && { paidWasher: e.paidWasher }),
    ...(fetcher && { fetcher }), ...(e.trolley?.shared(e) && { trainedCrew: true as const }), ...(e.belt && { records: [...e.belt.rescued] }), ...(hours && { hours }), ...(caught && { caught }), ...(aid && { aid }), ...(loot && { loot: { ...loot, scene: plan.scene } }),
    fallen, living: dead.filter(c => c.traits.includes('humanoid') && !isUndead(c)).length };
}
