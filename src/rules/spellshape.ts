import type { Action } from './actions';
import type { Creature } from './creature';
import type { Spell, Target } from './data/spells';
import type { Encounter } from './encounter';

export type Shape = NonNullable<Creature['turn']['shape']>;

export const shapes = {
  reach: { feat: 'reach-spell', name: 'Reach Spell', desc: 'Cast next to add 30 feet of range. Touch becomes 30 feet.' },
  widen: { feat: 'widen-spell', name: 'Widen Spell', desc: 'Cast next. Add 5 feet to a cone or a 10-foot or larger burst. Cones over 15 feet gain 10. No spells with a duration.' },
};

export function shapedTarget(spell: Spell, target: Target, shape: Shape, modern = true): Target {
  if (shape === 'reach' && 'range' in target && (modern || target.kind !== 'fold')) {
    const touch = modern && target.kind === 'creature' && target.range === 5;
    return { ...target, range: touch ? 30 : target.range + 30 };
  }
  if (shape === 'widen' && (!modern || spell.id !== 'dizzying-colors')) {
    if (target.kind === 'cone') return { ...target, length: target.length + (modern && target.length > 15 ? 10 : 5) };
    if (target.kind === 'burst' && target.radius >= 10) return { ...target, radius: target.radius + 5 };
  }
  return target;
}

export function shapedSize(shape: Shape, target: Target) {
  if (target.kind === 'cone') return target.length + ' ft cone';
  if (shape === 'widen' && target.kind === 'burst') return target.radius + ' ft burst';
  return 'range' in target ? target.range + ' ft' : '';
}

export function shapedText(spell: Spell, desc: string, shape: Shape, from: Target, to: Target) {
  if (from.kind === 'cone' && to.kind === 'cone') return desc.replace(from.length + '-foot', to.length + '-foot');
  if (shape === 'widen' && from.kind === 'burst' && to.kind === 'burst') return desc.replace(from.radius + '-foot', to.radius + '-foot');
  if (spell.id === 'heal' || spell.id === 'harm') return desc.replace('Touch for 1 action, or reach 30', 'Reach 30 feet for 1 action, or 60');
  if (spell.id === 'runic-weapon') return desc.replace('Touch one weapon held by you or a friend', 'Pick one weapon held by you or a friend within 30 feet');
  if ('range' in to && 'range' in from) return 'Range ' + to.range + ' feet. ' + desc.replace(from.range + ' feet', to.range + ' feet');
  return desc;
}

export function shapeAction(e: Encounter, c: Creature, kind: Shape, ready: Set<string>): Action {
  const { name, desc } = shapes[kind], modern = e.rules.spellshape;
  const examples = [...ready].slice(0, 2).join(' · ') + (ready.size > 2 ? ' +' + (ready.size - 2) : '');
  const legacy = kind === 'reach' ? 'Your next spell this turn has +30 feet of range.' : 'Your next cone or large burst this turn covers 5 more feet.';
  return {
    id: 'shape:' + kind, name, cost: 1, group: modern ? 'spell' : 'class', aim: { kind: 'none' },
    ...(modern && { spellshape: kind, ...(kind === 'widen' && { manipulate: 'widens a spell' }) }),
    desc: modern ? desc + (examples ? ' ' + examples : '') : legacy,
    blocked: c.turn.shape ? 'Already shaping a spell' : c.turn.actions < 2 ? 'Needs an action left to cast'
      : modern && !ready.size ? 'No eligible spell fits the actions left' : null,
    *run() {
      c.turn.shape = kind;
      yield e.log(`${c.name} shapes the next spell: ${name}`, 'magic', modern ? desc : undefined);
    },
  };
}
