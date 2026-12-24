import type { Creature } from './creature';

/** What a hero brings from one fight into the next. */
export interface Carried { hp: number; wounded: number; heroPoints: number; items: Record<string, number>; shield: number; spent: string[]; slots: number; font: number; focus: number }
export const MOST_HERO_POINTS = 3;

export function carried(c: Creature): Carried {
  return {
    hp: c.dead ? 0 : c.hp, wounded: c.wounded, heroPoints: c.heroPoints, items: { ...c.items }, shield: (c.shield ?? c.altShield)?.hp ?? 0,
    spent: [...(c.caster?.spent ?? [])], slots: c.caster?.slots ?? 0, font: c.caster?.font?.left ?? 0, focus: c.caster?.focus ?? 0,
  };
}

/** Puts a hero back in the state it was in. Anything left out stays fresh. */
export function carry(c: Creature, s: Partial<Carried>): Creature {
  const shield = c.shield ?? c.altShield, { caster } = c;
  c.hp = Math.min(c.maxHp, s.hp ?? c.hp); c.wounded = s.wounded ?? c.wounded; c.heroPoints = Math.min(MOST_HERO_POINTS, s.heroPoints ?? c.heroPoints); c.items = { ...(s.items ?? c.items) };
  if (shield) shield.hp = s.shield ?? shield.hp;
  if (caster) { caster.spent = [...(s.spent ?? caster.spent)]; caster.slots = s.slots ?? caster.slots; caster.focus = s.focus ?? caster.focus; if (caster.font) caster.font.left = s.font ?? caster.font.left; }
  return c;
}

/** Return one casting, starting with the last prepared spell spent. */
export function restoreSpell(s: Carried, full: Creature['caster']) {
  if (!full) return;
  if (s.spent.length) s.spent.pop();
  else if (s.slots < full.slots) s.slots++;
  else if (full.font && s.font < full.font.left) s.font++;
}
