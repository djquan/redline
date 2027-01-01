import { type Action, odds, strikeBlocked, strikePreview } from './actions';
import { type Mod, SAVE_NAMES, type Skill, signed } from './core';
import { type Attack, type Creature, alive, has } from './creature';
import type { Encounter, Flow, StrikeOptions } from './encounter';
import { bombPreview } from './bombs';
import { BELLWIRE } from './field-lessons';

// Creature levels −1 through 25, including the common level −1 foes in the first act.
const DC = [13, 14, 15, 16, 18, 19, 20, 22, 23, 24, 26, 27, 28, 30, 31, 32, 34, 35, 36, 38, 39, 40, 42, 44, 46, 48, 50];

function knowledgeSkill(c: Creature, target: Creature, modern: boolean): Skill {
  const traits = target.traits;
  if (traits.includes('undead') || (modern && traits.includes('fiend'))) return 'religion';
  if (traits.includes('humanoid')) return 'society';
  if (traits.includes('animal')) return 'nature';
  if (modern && traits.includes('construct')) return c.skills.crafting > c.skills.arcana ? 'crafting' : 'arcana';
  return 'occultism';
}

const studied = (target: Creature) => 'monster-hunter:' + target.id;

const modifierNotes = (used: Mod[]) => used.map(m => signed(m.value) + ' ' + m.label);

function identification(e: Encounter, c: Creature, target: Creature) {
  const modern = !!e.rules.monsterHunter;
  const skill = knowledgeSkill(c, target, modern);
  const dc = modern ? DC[target.level + 1]! : 14 + Math.max(0, target.level);
  const extra = modern ? e.outwit(c, target, true) : [];
  const mods = e.mods(c, 'skill', { skill, extra, roll: true, withoutGuidance: modern && !e.rules.guidance });
  const base = c.skills[skill], bonus = base + mods.total;
  const name = skill[0]!.toUpperCase() + skill.slice(1);
  return { name, dc, base, bonus, mods };
}

function forecast(e: Encounter, c: Creature, target: Creature) {
  if (c.used.has(studied(target))) return 'Marks prey again. Already studied this foe.';
  const { name, dc, bonus, mods } = identification(e, c, target);
  const notes = modifierNotes(mods.used);
  const [crit, hit] = odds(bonus, dc);
  const adjusted = notes.length ? ' (' + notes.join(', ') + ')' : '';
  return `Always marks. ${name} ${signed(bonus)}${adjusted} vs DC ${dc} · ${Math.round((crit + hit) * 100)}% to learn weakest save · ${Math.round(crit * 100)}% for +1 to your party’s next attack rolls against this foe.`;
}

function* identify(e: Encounter, c: Creature, target: Creature): Flow {
  const modern = e.rules.monsterHunter;
  if (modern) {
    if (c.used.has(studied(target))) return;
    c.used.add(studied(target));
  }
  const { name, dc, base, mods } = identification(e, c, target);
  const chosen = e.rules.guidance ? yield* e.chooseGuidance(c, name + ' to identify ' + target.name, base, mods, dc) : mods;
  const r = e.check(base + chosen.total, dc, modifierNotes(chosen.used), base);
  const weakest = (['fort', 'ref', 'will'] as const).reduce((a, b) => target.saves[b] < target.saves[a] ? b : a);
  const save = SAVE_NAMES[weakest];
  const detail = modern ? name + ' · ' + r.detail : r.detail;
  if (r.degree < 2) {
    yield e.log(`${c.name} can’t place ${target.name}`, 'info', detail);
    return;
  }
  if (modern) e.apply(target, { id: 'identified', source: target.id, name: 'Weak ' + save, about: save + ' is this foe’s weakest base save.' });
  const opening = r.degree === 3 ? ' · +1 each on the next attack roll against this foe' : '';
  const result = modern ? `${target.name} · Weak ${save}${opening}` : `${c.name} knows ${target.name}: ${save} is its worst save`;
  yield e.log(result, 'good', detail);
  yield e.float(target, r.degree === 3 ? 'Weakness spotted' : 'Weak ' + save, 'good');
  if (r.degree !== 3) return;
  for (const ally of [c, ...e.allies(c)]) {
    e.apply(ally, modern
      ? { id: 'monster-hunter', name: 'Monster Hunter · ' + target.name, source: target.id, good: true,
        mods: [{ stat: 'attack', type: 'circumstance', value: 1, label: 'monster hunter' }],
        about: '+1 circumstance bonus to your next attack roll against ' + target.name + '.' }
      : { id: 'guidance', name: 'Weakness spotted', source: c.id, good: true, mods: [{ stat: 'attack', type: 'circumstance', value: 1, label: 'monster hunter' }] });
  }
}

export function hunterShot(e: Encounter, c: Creature, isPrey: (x: Creature) => boolean, weapon: Attack): Action {
  const modern = e.rules.huntersAim;
  const options: StrikeOptions = { huntersAim: modern,
    bonus: [{ stat: 'attack', type: 'circumstance', value: 2, label: 'hunter’s aim' }] };
  const bomb = weapon.bomb, prey = modern && e.enemies(c).find(isPrey);
  return {
    id: 'hunters-aim', name: 'Hunter’s Aim', cost: 2, group: 'class', provokes: true, huntersAim: modern,
    blocked: prey ? strikeBlocked(e, c, weapon, prey) : null,
    ...(bomb ? { bomb } : { attack: weapon }),
    desc: modern ? `Hunter’s Aim with ${weapon.name}. +2 circumstance to hit your prey. Ignore concealment and lesser cover. Hidden prey still need a flat check.`
      : 'A careful shot at your prey, with +2 to hit.',
    aim: { kind: 'creature', count: 1, why: x => !isPrey(x) ? 'Hunt it first' : strikeBlocked(e, c, weapon, x) },
    preview: x => bomb ? bombPreview(e, c, weapon, x, bomb, options) : strikePreview(e, c, weapon, x, options),
    *run(t) { yield* e.strike(c, weapon, e.get(t.creatures![0]!), options); },
  };
}

export function huntPrey(e: Encounter, c: Creature, isPrey: (x: Creature) => boolean): Action {
  const wire = has(c, BELLWIRE.id) && !c.used.has(BELLWIRE.id);
  const hunter = has(c, 'monster-hunter');
  const study = hunter && e.rules.monsterHunter;
  return {
    id: 'hunt-prey', name: 'Hunt Prey', cost: 1, group: 'class', blocked: null,
    desc: 'Name one foe as your prey. Your edge applies to it until you name another.' + (e.rules.seek ? ' +2 to Seek your prey.' : '') +
      (e.rules.rangeIncrements ? ' Ignore the second range increment’s −2.' : '') +
      (study ? ' Monster Hunter checks for a weak save once per foe.' : '') + (wire ? ' ' + BELLWIRE.text : ''),
    ...((wire || study) && { effect: (target: Creature) => [
      wire && 'Bellwire · −4 to next Strike. On a miss, prey takes 3d6 sonic.',
      study && forecast(e, c, target),
    ].filter(Boolean).join(' ') }),
    aim: { kind: 'creature', count: 1, why: x => x.side === c.side || !alive(x) ? 'Not prey' : isPrey(x) ? 'Already your prey' : e.sees(c, x) ? null : 'No line of sight' },
    *run(t) {
      const target = e.get(t.creatures![0]!);
      for (const y of e.creatures) e.drop(y, 'prey', c.id);
      e.apply(target, { id: 'prey', name: `${c.name}’s prey`, source: c.id });
      yield { event: { t: 'pose', id: c.id, pose: 'taunt' } };
      yield e.log(`${c.name} marks ${target.name} as prey`, 'turn');
      if (wire) {
        c.used.add(BELLWIRE.id);
        e.apply(target, { id: BELLWIRE.id, name: BELLWIRE.name, source: c.id, about: '−4 to next Strike. Takes 3d6 sonic damage on a miss.' });
        yield e.float(target, 'Bellwire −4', 'bad');
      }
      if (hunter) yield* identify(e, c, target);
    },
  };
}
