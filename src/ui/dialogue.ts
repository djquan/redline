import { BOONS } from '../rules/boons';
import { STAMPS } from '../rules/stamps';
import { quality } from '../story/pack';
import type { Notice } from '../story/world';
import { findArt } from './findArt';
import { dishArt } from '../render/dish';
import { impression } from '../render/ink';
import type { Creature } from '../rules/creature';
import { type Rng, degreeOf, rollDie } from '../rules/core';
import { odds } from '../rules/actions';
import { bestAt } from '../game/aboard';
import type { Exchange } from '../story/history';
import type { Choice, Chosen, Prompt, Speaker } from '../story/director';
import { face, h, percent, signed } from './dom';
import { titleCase } from './sheet';

const TONES = { flirt: 'Flirt', blood: 'No taking this back' };
/** A thing to say or do, with who would roll for it and how likely it is to work. */
export function choice(c: Choice, party: Creature[], go: () => void, cost = ''): HTMLButtonElement {
  const by = c.check && bestAt(c, party), bonus = by ? by.skills[c.check!.skill] : 0, [crit, hit] = by ? odds(bonus, c.check!.dc) : [0, 0];
  const terms = by ? `${titleCase(c.check!.skill)}, ${by.name} ${signed(bonus)}, ${percent(crit + hit)}` : cost;
  const marks = [c.why, c.tone && TONES[c.tone], terms].filter(Boolean).join('. ');
  if (c.coin) return h('button', {
    'data-choice': c.id, 'aria-label': [c.text, c.why].filter(Boolean).join(' · '),
    class: c.why ? 'fare-coin suggested' : 'fare-coin', onclick: go,
  }, h('b', {}, String(c.coin)), c.why && h('em', {}, c.why));
  return h('button', { 'data-choice': c.id, class: c.tone ?? '', onclick: go },
    c.dish && dishArt(c.dish), marks && h('em', {}, c.stamp && impression(c.stamp), marks), h('span', {}, c.text));
}

/** How a roll went, with the arithmetic. */
export const rolled = (by: Creature, { skill, dc }: NonNullable<Choice['check']>, die: number, passed: boolean) => `${by.name} rolls ${titleCase(skill)}: ${die} ${signed(by.skills[skill])} = ${die + by.skills[skill]} against ${dc}. ${passed ? 'Success' : 'Failure'}.`;

type ViewFind = (id: string, source: HTMLButtonElement) => void;

function notice(entry: Notice, view?: ViewFind) {
  if (typeof entry === 'string') return h('li', {}, entry);
  if (entry.kind === 'battle') return h('li', { class: 'purse-gain' }, findArt('silver'), entry.text);
  const { id, stamp } = entry.item, { name, text } = BOONS[id]!;
  const tier = quality(id);
  return h('li', { class: 'drop', 'data-drop': id, 'data-tier': tier },
    view ? h('button', { class: 'view-drop', 'aria-label': 'View ' + name, onclick: (ev: MouseEvent) => {
      ev.stopPropagation();
      view(id, ev.currentTarget as HTMLButtonElement);
    } }, findArt(id)) : findArt(id), h('div', {},
      h('div', { class: 'drop-title' }, h('b', {}, name), h('small', {}, tier, view ? ' · View in Pack' : ' · Equip in Pack')),
      h('p', {}, text),
      stamp && h('p', { class: 'drop-stamp' }, impression(stamp), h('b', {}, STAMPS[stamp].name), ' · ', STAMPS[stamp].text)));
}

/** The conversation panel. The preview and roll both use the party member chosen by bestAt. */
export class Dialogue {
  viewFind?: ViewFind;
  readonly root = h('section', { class: 'dialogue', hidden: true, 'aria-live': 'polite' });
  // Measuring with the jump hidden changes the observed panel. Let the
  // resize delivery finish first, especially when a set hint wraps or shrinks.
  private readonly fitReplies = new ResizeObserver(() => requestAnimationFrame(() => {
    if (this.root.hidden) return;
    const jump = this.root.querySelector<HTMLButtonElement>('.show-replies');
    if (!jump) return;
    // On rotation the button itself can be the last thing keeping the panel too tall.
    jump.hidden = true;
    if (this.root.scrollHeight > this.root.clientHeight + 1) jump.hidden = false;
  }));
  constructor(private readonly rng: Rng) {}

  /** Only the line currently on screen belongs in the journal. */
  get current() {
    if (this.root.hidden) return;
    const line = this.root.querySelector('.words > p:not(.roll)')?.textContent;
    if (line) return { speaker: this.root.querySelector('h2')?.textContent ?? undefined, line };
  }
  get said() {
    const current = this.current;
    return current ? [current.speaker, current.line].filter(Boolean).join(': ') : '';
  }
  earlier?: Exchange;
  // The pack can change while an offer is on screen, including on another player's turn.
  private readonly gearHints = new Map<Text, () => string>();
  refreshGear() {
    for (const [label, read] of this.gearHints) label.data = read();
  }
  private replies(choices: Choice[], party: Creature[], pick: (c: Choice) => void) {
    this.gearHints.clear();
    return choices.map(c => {
      const button = choice(c, party, () => pick(c));
      if (c.gearHint) {
        const label = new Text(c.gearHint());
        this.gearHints.set(label, c.gearHint);
        button.prepend(h('em', {}, c.stamp && impression(c.stamp), label));
      }
      return button;
    });
  }

  close() { this.gearHints.clear(); this.fitReplies.disconnect(); this.root.hidden = true; this.earlier = undefined; }

  private show(who: Prompt | null, line: string, controls: HTMLElement[], note?: string, news: Notice[] = []) {
    const meter = who?.meter;
    this.root.className = `dialogue${who ? '' : ' narration'}${meter ? ' fare-game' : ''}`;
    const dial = meter && h('div', { class: 'cab-meter' },
      h('h2', {}, who.name), h('span', {}, 'Fare left ', h('b', {}, String(meter.due))),
      h('small', {}, meter.paid.map((n, i) => `${i % 2 ? 'Cab' : 'You'} ${n}`).join(' · ') || 'You go first'));
    const loot = news.some(n => typeof n !== 'string');
    const messages = news.filter(n => typeof n === 'string');
    const updates = loot
      ? h('ul', { class: 'news winnings' }, news.filter(n => typeof n !== 'string').map(n => notice(n, this.viewFind)),
          messages.length > 0 && h('li', { class: 'other-news' }, messages.map(message => h('span', {}, message))))
      : news.length > 0 && h('ul', { class: 'news' }, news.map(n => notice(n)));
    this.fitReplies.disconnect();
    const list = h('div', { class: 'choices' }, controls);
    const replies = controls.filter(el => el.hasAttribute('data-choice'));
    const name = who && h('h2', {}, who.name);
    let heading = dial ?? name;
    if (!meter && replies.length > 1) {
      const count = replies.length + (who ? ' replies' : ' choices');
      const jump = h('button', {
        class: 'show-replies', hidden: true, 'aria-label': 'Show ' + count,
        onclick: () => {
          this.root.scrollTop += list.getBoundingClientRect().top - this.root.getBoundingClientRect().top - 8;
          replies[0]!.focus({ preventScroll: true });
        },
      }, count, h('span', { 'aria-hidden': 'true' }, ' ↓'));
      heading = h('div', { class: 'reply-heading' }, name, jump);
      this.fitReplies.observe(this.root);
      this.fitReplies.observe(list);
    }
    this.root.replaceChildren(...(who?.look ? [face(who.look, {}, 'bust', who.name)] : []),
      h('div', { class: 'words' }, heading, note && h('p', { class: 'roll' }, note),
        !loot && updates, h('p', {}, line), loot && updates, list));
    this.root.hidden = false; this.root.onclick = null;
    // A hidden panel has no scroll box. Reset after showing it so a long
    // list of replies never carries its offset into the next question.
    this.root.scrollTop = 0;
    controls[0]?.focus({ preventScroll: true });
  }

  /** The click that picked the last answer is still on its way up when this opens, so only a later one moves on. */
  async say(who: Speaker | null, lines: string[], note?: string, news: Notice[] = [], onLine?: (line: number) => void) {
    for (const [i, line] of lines.entries()) {
      onLine?.(i + 1);
      this.earlier = i ? { speaker: who?.name, lines: lines.slice(0, i) } : undefined;
      await new Promise<void>(resolve => {
        const next = h('button', { class: 'next' }, 'Continue');
        this.show(who, line, [next], i ? undefined : note, i ? [] : news);
        const opened = performance.now();
        this.root.onclick = ev => {
          if (ev.timeStamp <= opened) return;
          // On short screens a tap turns the page before it dismisses unread lines or loot.
          const panel = this.root;
          const remaining = panel.scrollHeight - panel.clientHeight - panel.scrollTop;
          if (ev.target !== next && remaining > 1) {
            // Keep a line of overlap, but don't leave a sliver of padding for another tap.
            const step = Math.max(1, panel.clientHeight - 32);
            panel.scrollTop += remaining <= step + 12 ? remaining : step;
            return;
          }
          resolve();
        };
      });
    }
    this.close();
  }

  /** Somebody else is choosing. Tapping an option only tells them what you'd do. */
  follow(who: Prompt | null, line: string, choices: Choice[], party: Creature[], before: string | undefined, news: Notice[], lead: string, lean: (id: string) => void) {
    this.show(who, line, [...this.replies(choices, party, c => lean(c.id)), h('p', { class: 'note' }, `${lead} is choosing. Tap one to say what you’d do.`)], before, news);
  }
  /** Marks each option with whoever would pick it. */
  leaning(by: [name: string, id: string][]) {
    for (const b of this.root.querySelectorAll<HTMLElement>('[data-choice]')) {
      const names = by.filter(([, id]) => id === b.dataset.choice).map(([n]) => n);
      b.querySelector('.lean')?.remove();
      if (names.length) b.append(h('em', { class: 'lean' }, `${names.join(' and ')} would do this`));
    }
  }
  /** Shows what was picked for long enough to read it. */
  async settle(id: string) {
    for (const b of this.root.querySelectorAll<HTMLButtonElement>('[data-choice]')) { b.disabled = b.dataset.choice !== id; b.classList.toggle('picked', b.dataset.choice === id); }
    await new Promise((r) => setTimeout(r, 1300));
    this.close();
  }
  /** Something is happening on somebody else's screen. */
  wait(line: string) { this.show(null, line, []); }

  async choose(who: Prompt | null, line: string, choices: Choice[], party: Creature[], before?: string, news: Notice[] = []): Promise<{ chosen: Chosen; note?: string }> {
    const picked = await new Promise<Choice>((r) => this.show(who, line, this.replies(choices, party, r), before, news));
    this.close();
    if (!picked.check) return { chosen: { id: picked.id } };
    const by = bestAt(picked, party), die = rollDie(this.rng, 20), passed = degreeOf(die, die + by.skills[picked.check.skill], picked.check.dc) >= 2;
    return { chosen: { id: picked.id, passed, by }, note: `${rolled(by, picked.check, die, passed)}${passed ? ` ${by.name} gains a Hero Point.` : ''}` };
  }
}
