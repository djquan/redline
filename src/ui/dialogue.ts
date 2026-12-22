import type { Creature } from '../rules/creature';
import { type Rng, degreeOf, rollDie } from '../rules/core';
import { odds } from '../rules/actions';
import type { Choice, Chosen, Speaker } from '../story/director';
import { face, h, percent, signed } from './dom';
import { titleCase } from './sheet';

/** The conversation panel. Skill checks go to whoever in the party is best at them. */
export class Dialogue {
  readonly root = h('section', { class: 'dialogue', hidden: true, 'aria-live': 'polite' });
  constructor(private readonly rng: Rng) {}

  close() { this.root.hidden = true; }

  private show(who: Speaker | null, line: string, controls: HTMLElement[], note?: string) {
    this.root.className = `dialogue${who ? '' : ' narration'}`;
    this.root.replaceChildren(...(who?.look ? [face(who.look, {}, 'bust', who.name)] : []), h('div', { class: 'words' }, who && h('h2', {}, who.name), note && h('p', { class: 'roll' }, note), h('p', {}, line), h('div', { class: 'choices' }, controls)));
    this.root.hidden = false; this.root.onclick = null;
    controls[0]?.focus({ preventScroll: true });
  }

  async say(who: Speaker | null, lines: string[], note?: string) {
    for (const [i, line] of lines.entries()) await new Promise<void>((r) => { this.show(who, line, [h('button', { class: 'next' }, 'Continue')], i ? undefined : note); this.root.onclick = () => r(); });
    this.close();
  }

  async choose(who: Speaker | null, line: string, choices: Choice[], party: Creature[]): Promise<{ chosen: Chosen; note?: string }> {
    const best = (c: Choice) => party.reduce((a, b) => (b.skills[c.check!.skill] > a.skills[c.check!.skill] ? b : a));
    const picked = await new Promise<Choice>((r) => this.show(who, line, choices.map((c) => {
      const by = c.check && best(c), bonus = by ? by.skills[c.check!.skill] : 0, [crit, hit] = by ? odds(bonus, c.check!.dc) : [0, 0];
      return h('button', { 'data-choice': c.id, onclick: () => r(c) }, by && h('em', {}, `${titleCase(c.check!.skill)}, ${by.name} ${signed(bonus)}, ${percent(crit + hit)}`), h('span', {}, c.text));
    })));
    this.close();
    if (!picked.check) return { chosen: { id: picked.id } };
    const by = best(picked), die = rollDie(this.rng, 20), total = die + by.skills[picked.check.skill], passed = degreeOf(die, total, picked.check.dc) >= 2;
    return { chosen: { id: picked.id, passed, by }, note: `${by.name} rolls ${titleCase(picked.check.skill)}: ${die} ${signed(by.skills[picked.check.skill])} = ${total} against ${picked.check.dc}. ${passed ? `Success. ${by.name} gains a Hero Point.` : 'Failure.'}` };
  }
}
