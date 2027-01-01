import { averageOf, boosted, parseDice, rollDice } from './core';
import { type Attack, type Creature, alive, has } from './creature';
import type { Bomb } from './data/gear';
import type { DamagePart, Encounter, Flow, StrikeOptions } from './encounter';
import { aftermath, type Preview, strikePreview } from './actions';

export function bombAttack(e: Encounter, c: Creature, name: string, bomb: Bomb): Attack {
  return {
    id: 'bomb', name, bonus: c.bombBonus, type: bomb.type, traits: ['bomb', 'thrown'], melee: false,
    reach: 5, range: 20, ability: 'dex', hand: 'main', model: 'bomb',
    ...(e.rules.splash ? { bomb, dice: bomb.dice } : { dice: '1' }),
  };
}

export function splashTargets(e: Encounter, target: Creature) {
  return e.creatures.filter(x => x !== target && alive(x) && e.gap(x, target) <= 5 && (!e.rules.splash || e.sees(target, x)));
}

export function splashOil(e: Encounter, target: Creature, nearby: Creature[], bomb: Bomb) {
  if (bomb.type !== 'fire' || !e.spills.length) return [];
  return e.flash([target, ...nearby].flatMap(x => e.cells(x))).caught;
}

const splash = (bomb: Bomb) => ({ amount: bomb.splash, type: bomb.type, label: 'splash' });
export const splashDamage = (e: Encounter, x: Creature, bomb: Bomb) => e.soak(x, [splash(bomb)]).total;

const zeal = (c: Creature, b: Bomb) => has(c, 'burn-it') && b.type === 'fire' ? 1 : 0;

export function bombPersistent(c: Creature, bomb: Bomb, crit: boolean) {
  const base = boosted(bomb.persistent, { flat: zeal(c, bomb) });
  if (!crit) return base;
  const { count, bonus } = parseDice(base);
  return boosted(base, { dice: count, flat: bonus });
}

export function bombPreview(e: Encounter, c: Creature, attack: Attack, target: Creature, bomb: Bomb, options?: StrikeOptions): Preview {
  const p = strikePreview(e, c, attack, target, options);
  if (!e.rules.splash) {
    const of = (n: number) => e.soak(target, [{ amount: (averageOf(bomb.dice) + zeal(c, bomb)) * n + bomb.splash, type: bomb.type }]);
    const hit = of(1);
    return { ...p, damage: [hit.total, target.immune.includes('critical-hits') ? hit.total : of(2).total], adjustments: hit.adjustments, ...aftermath(e, target, [bomb.type]) };
  }
  const miss = splashDamage(e, target, bomb);
  const notes = ['Ordinary miss · ' + miss + ' to target only'];
  const guard = e.interception(c, target, false);
  if (guard) {
    notes.unshift(guard + ' stops a hit');
    p.damage = [0, 0];
    p.adjustments = [];
  } else if (!target.immune.includes(bomb.type) && p.damage?.[1]) {
    const hit = bombPersistent(c, bomb, false), crit = bombPersistent(c, bomb, true);
    const current = target.persistent[bomb.type];
    const better = (dice: string) => current && averageOf(current) >= averageOf(dice) ? current : dice;
    const normal = p.damage[0] ? better(hit) : current;
    const critical = !target.immune.includes('critical-hits') && better(crit) !== normal;
    const amounts = critical ? (normal ? normal + ' or ' : '') + better(crit) + ' on a crit' : normal;
    notes.push(`Persistent ${bomb.type} · ${amounts}`);
  }
  if (p.also && !guard) notes.push(p.also);
  const caught = splashOil(e, target, guard ? [] : splashTargets(e, target), bomb);
  if (caught.length) notes.push('Oil can burn ' + caught.map(x => x.name).join(', '));
  return { ...p, also: notes.join('. ') };
}

interface Hit { parts: DamagePart[]; crit: boolean }

/** A real hit breaks the flask on the target. An ordinary miss breaks it at their feet. */
export function* breakFlask(e: Encounter, c: Creature, target: Creature, bomb: Bomb, hit?: Hit): Flow<number> {
  const nearby = hit || !e.rules.splash ? splashTargets(e, target) : [];
  const cells = [target, ...nearby].flatMap(x => e.cells(x));
  yield { event: { t: 'splash', id: target.id, type: bomb.type, cells } };
  const dealt = hit ? yield* e.harm(target, hit.parts, c, { crit: hit.crit, strike: !!e.rules.splash })
    : yield* e.harm(target, [splash(bomb)], c);
  if (hit && e.rules.splash && dealt) {
    const dice = bombPersistent(c, bomb, hit.crit);
    if (e.persist(target, bomb.type, dice)) yield e.log(`${target.name} takes ${dice} persistent ${bomb.type} at turn end`, 'info');
  }
  for (const x of nearby) yield* e.harm(x, [splash(bomb)], c);
  return dealt;
}

export function* throwBomb(e: Encounter, c: Creature, target: Creature, attack: Attack, bomb: Bomb): Flow {
  if (e.rules.splash) {
    yield* e.strike(c, attack, target);
    return;
  }
  // Older throws rolled weapon bonuses first, then replaced the result with a separate damage roll.
  const r = yield* e.strike(c, attack, target, { hold: true });
  if (r.degree === 0) return;
  if (r.degree === 1) { yield* breakFlask(e, c, target, bomb); return; }
  if (yield* e.intercept(c, attack, target)) return;
  const crit = r.degree === 3;
  if (!target.immune.includes(bomb.type)) target.persistent[bomb.type] = bombPersistent(c, bomb, false);
  const amount = (rollDice(e.rng, bomb.dice) + zeal(c, bomb)) * (crit ? 2 : 1) + bomb.splash;
  yield* breakFlask(e, c, target, bomb, { crit, parts: [{ amount, type: bomb.type }] });
}
